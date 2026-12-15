// TrabaPro · extras: Certificado de Casta, descarga de foto, consanguinidad,
// modo sol, respaldo a WhatsApp y control Pro.
// Se carga después del script principal de index.html y usa sus funciones y datos globales.
(() => {
  const pro = () => db.lic.activa;
  const W = 900, H = 1200;

  // ---- Modo sol / alto contraste ----
  const css = document.createElement('style');
  css.textContent = `
    html.sol body{background:#fff!important;color:#000!important}
    html.sol .card{background:#fff!important;border:2px solid #111!important}
    html.sol .inp{background:#fff!important;color:#000!important;border:2px solid #111!important}
    html.sol header,html.sol nav{background:#fff!important;border-color:#111!important}
    html.sol .text-zinc-400,html.sol .text-zinc-500{color:#333!important}
    html.sol .text-zinc-100,html.sol .text-zinc-300{color:#000!important}
    html.sol .gold{color:#7a5f00!important}
  `;
  document.head.appendChild(css);
  const manifest = document.querySelector('link[rel=manifest]');
  if (manifest) manifest.href = 'manifest.json';
  const btnSol = document.createElement('button');
  btnSol.textContent = '☀️';
  btnSol.title = 'Modo sol / alto contraste';
  btnSol.className = 'ml-2 px-2 py-1 rounded-lg bg-zinc-800 text-lg';
  btnSol.onclick = () => {
    const on = document.documentElement.classList.toggle('sol');
    localStorage.setItem('trabapro_sol', on ? '1' : '0');
  };
  document.querySelector('header > div').appendChild(btnSol);
  if (localStorage.getItem('trabapro_sol') === '1') document.documentElement.classList.add('sol');

  // ---- Descarga de archivos ----
  const descargar = (blob, nombre) => {
    const u = URL.createObjectURL(blob);
    const l = document.createElement('a');
    l.href = u; l.download = nombre; l.click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  window.descargarFoto = async id => {
    const a = ave(id);
    const blob = await (await fetch(a.foto)).blob();
    const ext = blob.type.includes('svg') ? 'svg' : blob.type.includes('png') ? 'png' : 'jpg';
    descargar(blob, `${a.placa.replace(/[^\w-]/g, '_')}.${ext}`);
    toast('📷 Foto descargada');
  };

  // ---- Pedigrí: sangre estimada por línea (cada generación pesa la mitad) ----
  const mezcla = (p, m) => {
    const c = {};
    for (const k in p) c[k] = (c[k] || 0) + p[k] / 2;
    for (const k in m) c[k] = (c[k] || 0) + m[k] / 2;
    return c;
  };
  const comp = (v, d) => {
    if (!v) return {'Sin registrar': 1};
    const x = ave(v);
    if (!x) return {[v]: 1};
    if (d === 0 || (!x.padre && !x.madre)) return {[x.linea || 'Sin línea']: 1};
    return mezcla(comp(x.padre, d - 1), comp(x.madre, d - 1));
  };
  const sangre = a => mezcla(comp(a.padre, 1), comp(a.madre, 1));
  const sangreTxt = a => Object.entries(sangre(a))
    .sort((x, y) => y[1] - x[1]).slice(0, 4)
    .map(([k, v]) => `${k} ${Math.round(v * 100)}%`);

  // ---- Consanguinidad: ancestros comunes en 2 generaciones ----
  const resolver = v => { const f = db.aves.find(z => z.id === v || z.placa === v); return f ? f.id : ''; };
  const linaje = id => {
    const x = id && ave(id);
    if (!x) return [];
    const s = [x.id];
    [x.padre, x.madre].forEach(p => {
      const y = p && ave(p);
      if (!y) return;
      s.push(y.id);
      [y.padre, y.madre].forEach(q => { if (q && ave(q)) s.push(ave(q).id); });
    });
    return s;
  };
  const avisaConsang = () => {
    const pa = resolver($('f_padre').value.trim()), ma = resolver($('f_madre').value.trim());
    const lm = linaje(ma);
    const comunes = linaje(pa).filter(i => lm.includes(i));
    let box = $('consang');
    if (!box) { box = document.createElement('div'); box.id = 'consang'; $('f_madre').after(box); }
    box.innerHTML = comunes.length
      ? `<div class="rounded-xl bg-yellow-400 text-black font-bold p-3 text-sm">⚠️ Alerta de Consanguinidad: Ejemplares emparentados (${comunes.map(nom).map(E).join(', ')})</div>`
      : '';
  };
  const formOriginal = formAve;
  formAve = function (a) {
    formOriginal(a);
    ['f_padre', 'f_madre'].forEach(id => $(id).addEventListener('input', avisaConsang));
    avisaConsang();
  };

  // ---- Certificado de Casta (canvas 900x1200, listo para WhatsApp) ----
  const cargar = src => new Promise(res => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
  async function dibujar(a, marca) {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#15151a'); bg.addColorStop(1, '#0a0a0c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d4af37'; g.lineWidth = 8; g.strokeRect(30, 30, 840, 1140);
    g.strokeStyle = '#7f1d1d'; g.lineWidth = 3; g.strokeRect(50, 50, 800, 1100);

    g.textAlign = 'center';
    g.fillStyle = '#d4af37';
    g.font = 'bold 30px sans-serif'; g.fillText((db.traba || 'Mi Traba').toUpperCase(), 450, 110);
    g.font = 'bold 56px serif'; g.fillText('CERTIFICADO DE CASTA', 450, 185);

    const im = await cargar(a.foto);
    g.save(); g.beginPath(); g.arc(450, 340, 120, 0, Math.PI * 2); g.clip();
    if (im) g.drawImage(im, 330, 220, 240, 240);
    else { g.fillStyle = '#2a2a2f'; g.fillRect(330, 220, 240, 240); }
    g.restore();
    g.beginPath(); g.arc(450, 340, 120, 0, Math.PI * 2);
    g.strokeStyle = '#d4af37'; g.lineWidth = 6; g.stroke();

    g.fillStyle = '#f4f4f5'; g.font = 'bold 54px sans-serif'; g.fillText(a.nombre, 450, 515);
    g.font = '28px sans-serif'; g.fillStyle = '#a1a1aa';
    g.fillText(`Placa ${a.placa} · ${a.sexo} · ${a.color} · ${a.cresta}`, 450, 560);
    g.fillText(`Edad: ${edad(a.nac)} · Línea: ${a.linea || '—'}`, 450, 600);

    // Árbol de 3 generaciones
    const caja = (x, y, v, dorado) => {
      const x0 = v && ave(v);
      const t1 = x0 ? x0.nombre : (v || '—');
      const t2 = x0 ? x0.placa : (v ? 'externo' : '');
      g.fillStyle = '#1f1f24'; g.fillRect(x, y, 200, 64);
      g.strokeStyle = dorado ? '#d4af37' : '#3f3f46'; g.lineWidth = 2; g.strokeRect(x, y, 200, 64);
      g.textAlign = 'center';
      g.fillStyle = '#f4f4f5'; g.font = 'bold 22px sans-serif'; g.fillText(t1.slice(0, 16), x + 100, y + 28);
      g.fillStyle = '#a1a1aa'; g.font = '18px sans-serif'; g.fillText(t2.slice(0, 24), x + 100, y + 52);
    };
    const P = ave(a.padre), M = ave(a.madre);
    g.fillStyle = '#d4af37'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center';
    g.fillText('Abuelos', 170, 625); g.fillText('Padres', 400, 625); g.fillText('Ejemplar', 630, 625);
    caja(70, 640, P?.padre); caja(70, 720, P?.madre); caja(70, 800, M?.padre); caja(70, 880, M?.madre);
    caja(300, 680, a.padre); caja(300, 840, a.madre);
    caja(530, 760, a.id, true);

    // Sangre estimada
    g.fillStyle = '#d4af37'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center';
    g.fillText('Sangre estimada (pedigrí)', 450, 985);
    g.fillStyle = '#f4f4f5'; g.font = '24px sans-serif';
    sangreTxt(a).forEach((t, i) => g.fillText(t, 450, 1020 + i * 30));

    // Sello y folio
    const folio = `CC-${chk(a.id + a.placa)}${chk(a.placa + hoy())}`;
    g.beginPath(); g.arc(150, 1090, 46, 0, Math.PI * 2); g.fillStyle = '#d4af37'; g.fill();
    g.beginPath(); g.arc(150, 1090, 38, 0, Math.PI * 2); g.strokeStyle = '#8a6d00'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#0a0a0c'; g.font = 'bold 12px sans-serif';
    g.fillText('AUTÉNTICO', 150, 1086); g.fillText('TRABAPRO', 150, 1104);
    g.textAlign = 'right'; g.fillStyle = '#a1a1aa'; g.font = '22px sans-serif';
    g.fillText(`Folio: ${folio}`, 820, 1088);
    g.fillText(`Emitido: ${hoy()}`, 820, 1120);

    if (marca) {
      g.save();
      g.globalAlpha = 0.22; g.fillStyle = '#d4af37'; g.font = 'bold 64px sans-serif';
      g.textAlign = 'center'; g.translate(450, 600); g.rotate(-Math.PI / 6);
      g.fillText('VISTA PREVIA', 0, 0); g.fillText('ACTIVA TRABAPRO PRO', 0, 90);
      g.restore();
    }
    return cv;
  }

  let lastCv = null, lastName = '';
  window.certificado = async id => {
    const a = ave(id);
    if (!a) return;
    const cv = await dibujar(a, !pro());
    lastCv = cv;
    lastName = `certificado-${a.placa.replace(/[^\w-]/g, '_')}.png`;
    modal(`<h3 class="text-xl font-black gold mb-2">Certificado de Casta</h3>
      <div id="cert"></div>
      ${pro()
        ? `<button class="btn w-full mt-3" onclick="compartir()">⬇️ Descargar / 📲 Compartir por WhatsApp</button>`
        : `<p class="text-sm text-zinc-400 my-2">Vista previa con marca de agua. El plan Free no descarga certificados.</p>
           <button class="btn w-full" onclick="closeM();paywall()">Activar TrabaPro Pro</button>`}
      <button class="w-full text-zinc-400 mt-2" onclick="closeM()">Cerrar</button>`);
    cv.className = 'w-full rounded-xl';
    $('cert').appendChild(cv);
  };
  window.compartir = () => lastCv.toBlob(async blob => {
    const file = new File([blob], lastName, {type: 'image/png'});
    if (navigator.canShare && navigator.canShare({files: [file]})) {
      try { await navigator.share({files: [file], title: 'Certificado de casta'}); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    descargar(blob, lastName);
    toast('💾 Descargado. Adjúntalo en WhatsApp');
    window.open('https://wa.me/?text=' + encodeURIComponent('Te comparto el certificado de casta de mi ejemplar.'), '_blank');
  }, 'image/png');

  // ---- Vista de ficha: botones nuevos ----
  const vistaOriginal = vistaAve;
  vistaAve = function (a) {
    return vistaOriginal(a) + `
    <div class="grid grid-cols-2 gap-3">
      <button class="btn bg-zinc-700" onclick="descargarFoto('${a.id}')">📷 Descargar foto</button>
      <button class="btn" onclick="certificado('${a.id}')">🏅 Certificado de casta${pro() ? '' : ' 🔒'}</button>
    </div>
    <div class="card p-4"><h3 class="font-bold gold mb-2">Sangre estimada (pedigrí)</h3>
      ${sangreTxt(a).map(t => `<p class="text-sm">${E(t)}</p>`).join('')}</div>`;
  };

  // ---- Control Pro: exportar y respaldo ----
  const exportarOriginal = exportar;
  exportar = () => (pro() ? exportarOriginal() : paywall());

  const miOriginal = miTrabaHTML;
  miTrabaHTML = () => miOriginal() + `
    <button class="btn w-full bg-green-700" onclick="backupWA()">📲 Enviar copia de seguridad a mi WhatsApp</button>`;
  window.backupWA = () => {
    if (!pro()) return paywall();
    exportar();
    setTimeout(() => window.open('https://wa.me/?text=' + encodeURIComponent(
      'Copia de seguridad de TrabaPro. Adjunta el archivo que acaba de descargarse y envíatelo a ti mismo.'), '_blank'), 600);
  };
})();
