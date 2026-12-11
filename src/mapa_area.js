// ---------- Mapa da área: talhões escolhidos (tela e PDF) sobre imagem de satélite ou em desenho simples ----------
// Sem internet (ou escolhendo "Desenho"), volta para o desenho próprio, que não depende de nada de fora.
(function () {
  const I = () => window.INOVA;
  const k = v => String(v ?? '');
  const aneis = g => !g ? [] : g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [];
  const poligonos = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];

  // Fundo: satélite (Esri World Imagery, o mesmo do mapa principal, e aproveita as fazendas baixadas para usar sem internet) ou desenho
  const SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
  const LS = 'inovaagro.mapaArea.fundo';
  const usaSat = () => { try { return localStorage.getItem(LS) !== 'desenho'; } catch (e) { return true; } };
  const aplicaFundo = () => document.documentElement.classList.toggle('ma-desenho', !usaSat());
  aplicaFundo();
  // Quadradinhos de imagem que cobrem o mapa. dens = pixels de imagem por unidade do desenho (2 na tela de alta definição)
  function ladrilhos(Q, W, H, dens) {
    const z = Math.max(3, Math.min(18, Math.ceil(Math.log2(360 * Q.kx * Q.s * dens / 256)))), n = 2 ** z;
    const tx = lo => (lo + 180) / 360 * n, ty = la => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n; };
    const lo = x => x / n * 360 - 180, la = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const [a, d] = Q.inv(0, 0), [c, b] = Q.inv(W, H), out = [];
    for (let x = Math.floor(tx(a)); x <= Math.floor(tx(c)); x++) for (let y = Math.floor(ty(d)); y <= Math.floor(ty(b)); y++) {
      if (y < 0 || y >= n) continue;
      const [x0, y0] = Q.P([lo(x), la(y)]), [x1, y1] = Q.P([lo(x + 1), la(y + 1)]);
      out.push({ url: SAT + z + '/' + y + '/' + (((x % n) + n) % n), x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    }
    return out;
  }

  // Talhões escolhidos + os demais talhões da(s) mesma(s) fazenda(s), para dar contexto
  function montar(ids, fazIds) {
    const N = I(); if (!N) return null;
    const alvos = (ids || []).map(id => N.get('talhoes', id)).filter(t => t && t.geometry && aneis(t.geometry).length);
    if (!alvos.length && fazIds && fazIds.length) {
      // fazenda escolhida sem talhão marcado: mostra a fazenda toda, para tocar e incluir
      const viz = []; for (const f of fazIds) for (const t of N.S.talPorFaz.get(k(f)) || []) if (t.geometry && aneis(t.geometry).length) viz.push(t);
      return viz.length ? { alvos: [], viz, set: new Set(), quadro: viz } : null;
    }
    if (!alvos.length) return null;
    const set = new Set(alvos.map(t => k(t.id))), fazs = new Set(alvos.map(t => k(t.fazenda_id)));
    const viz = []; for (const f of fazs) for (const t of N.S.talPorFaz.get(f) || []) if (!set.has(k(t.id)) && t.geometry) viz.push(t);
    return { alvos, viz, set };
  }
  // Enquadramento: os talhões escolhidos com uma folga em volta, na proporção da caixa
  function quadro(alvos, w, h, extra, folga) {
    let a = 180, b = 90, c = -180, d = -90;
    const add = (lo, la) => { a = Math.min(a, lo); c = Math.max(c, lo); b = Math.min(b, la); d = Math.max(d, la); };
    for (const t of alvos) for (const r of aneis(t.geometry)) for (const [lo, la] of r) add(lo, la);
    for (const p of extra || []) add(p.lng, p.lat);
    const kx = Math.cos((b + d) / 2 * Math.PI / 180);
    let cw = (c - a) * kx, ch = d - b; const f = folga ?? 0.18;
    cw = cw * (1 + 2 * f) + 0.0008; ch = ch * (1 + 2 * f) + 0.0008;
    if (cw / ch > w / h) ch = cw * h / w; else cw = ch * w / h;
    const cx = (a + c) / 2, cy = (b + d) / 2, s = w / cw;
    const P = ([lo, la]) => [w / 2 + (lo - cx) * kx * s, h / 2 - (la - cy) * s];
    const inv = (x, y) => [cx + (x - w / 2) / (kx * s), cy - (y - h / 2) / s];
    const mPorUnid = 111320 / s; // metros por unidade do desenho (mm no PDF, px na tela)
    return { P, inv, s, kx, mPorUnid };
  }
  // Ponto bom para o nome: o lugar mais "de dentro" do maior polígono do talhão
  function pontoNome(t, P) {
    let melhor = null, mArea = -1;
    for (const pg of poligonos(t.geometry)) { const r = pg[0].map(P); let ar = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) ar += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); ar = Math.abs(ar / 2); if (ar > mArea) { mArea = ar; melhor = pg.map(x => x.map(P)); } }
    if (!melhor) return null;
    const ext = melhor[0]; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of ext) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const dentro = (x, y) => { let n = false; for (const r of melhor) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) n = !n; } return n; };
    const distBorda = (x, y) => { let m = Infinity; for (const r of melhor) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0; m = Math.min(m, Math.hypot(x - ax - u * dx, y - ay - u * dy)); } return m; };
    let best = [(x0 + x1) / 2, (y0 + y1) / 2], bd = dentro(...best) ? distBorda(...best) : -1; const G = 14;
    for (let i = 1; i < G; i++) for (let j = 1; j < G; j++) { const x = x0 + (x1 - x0) * i / G, y = y0 + (y1 - y0) * j / G; if (!dentro(x, y)) continue; const dd = distBorda(x, y); if (dd > bd) { bd = dd; best = [x, y]; } }
    return { x: best[0], y: best[1], folga: bd, larg: x1 - x0, area: mArea };
  }
  // Um nome só por talhão: quando há dois talhões com o mesmo nome (ex.: um pedaço separado), escreve só no maior
  function rotulos(alvos, P) {
    const por = new Map();
    for (const t of alvos) { const p = pontoNome(t, P); if (!p) continue; const nm = curto(t), ch = nm.trim().toLowerCase(), ant = por.get(ch); if (!ant || p.area > ant.p.area) por.set(ch, { t, p, nm }); }
    return [...por.values()];
  }
  // Régua de escala com número "redondo"
  function escala(mPorUnid, maxUnid) {
    const alvo = mPorUnid * maxUnid, p = Math.pow(10, Math.floor(Math.log10(alvo)));
    const m = [5, 2, 1].map(f => f * p).find(v => v <= alvo) || p;
    return { unid: m / mPorUnid, txt: m >= 1000 ? (m / 1000).toLocaleString('pt-BR') + ' km' : m + ' m' };
  }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const curto = t => String(t.nome || '').replace(/^talh[aã]o\s*/i, '') || '—';

  // ---- Tela: SVG que segue o tema (claro/escuro). Talhões clicáveis quando opts.clicavel ----
  function svg(ids, opts = {}) {
    const g = montar(ids, opts.fazIds); if (!g) return '';
    const W = opts.largura || 640, H = opts.alto || 300, Q = quadro(g.quadro || g.alvos, W, H, opts.pontos, g.quadro ? 0.06 : undefined), sat = usaSat();
    const path = t => aneis(t.geometry).map(r => 'M' + r.map(P => Q.P(P).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('');
    const viz = g.viz.map(t => `<path class="ma-viz" d="${path(t)}"${opts.clicavel ? ` data-ma-tal="${esc(t.id)}"><title>${esc(t.nome)} · toque para incluir</title></path>` : '/>'}`).join('');
    const alv = g.alvos.map(t => `<path class="ma-alvo" d="${path(t)}"${opts.clicavel ? ` data-ma-tal="${esc(t.id)}"><title>${esc(t.nome)} · toque para tirar</title></path>` : '/>'}`).join('');
    const nomes = rotulos(g.alvos, Q.P).map(({ p, nm }) => { const fs = Math.max(10, Math.min(13, p.folga * 0.9)); return `<text class="ma-nome" x="${p.x.toFixed(1)}" y="${(p.y + fs * 0.35).toFixed(1)}" font-size="${fs.toFixed(1)}">${esc(nm)}</text>`; }).join('');
    const lad = sat ? ladrilhos(Q, W, H, 2) : [];
    const img = lad.map(l => `<image class="ma-tile" href="${l.url}" x="${(l.x - 0.3).toFixed(1)}" y="${(l.y - 0.3).toFixed(1)}" width="${(l.w + 0.6).toFixed(1)}" height="${(l.h + 0.6).toFixed(1)}" preserveAspectRatio="none"/>`).join('');
    const pts = (opts.pontos || []).map(p => { const [x, y] = Q.P([p.lng, p.lat]); return `<circle class="ma-pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }).join('');
    const e = escala(Q.mPorUnid, 110);
    const extra = `<g class="ma-esc" transform="translate(14 ${H - 16})"><rect class="ma-esc-bg" x="-7" y="-10" width="${(e.unid + 20 + e.txt.length * 6.2).toFixed(1)}" height="20" rx="10"/><rect x="0" y="-3" width="${e.unid.toFixed(1)}" height="5" rx="1"/><text x="${(e.unid + 6).toFixed(1)}" y="3">${e.txt}</text></g>${sat ? `<text class="ma-cred" x="${W - 8}" y="${H - 7}">Imagem: Esri</text>` : ''}
      <g class="ma-norte" transform="translate(${W - 24} 26)"><circle r="14"/><path d="M0,-9 L5,5 L0,2 L-5,5Z"/><text y="-17">N</text></g>`;
    const id = 'ma' + Math.random().toString(36).slice(2, 7);
    const dados = esc(JSON.stringify({ ids: ids || [], o: { largura: opts.largura, alto: opts.alto, clicavel: opts.clicavel, fazIds: opts.fazIds, pontos: opts.pontos } }));
    return `<svg class="ma-svg${opts.clicavel ? ' ma-clic' : ''}${sat ? ' ma-sat' : ''}" data-ma="${dados}" data-ma-n="${lad.length}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa da área: ${esc(g.alvos.map(t => t.nome).join(', '))}" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs><g clip-path="url(#${id})"><rect class="ma-fundo" width="${W}" height="${H}"/>${img ? `<g class="ma-img">${img}</g>` : ''}${viz}${alv}${nomes}${pts}</g>${extra}</svg>`;
  }
  // Escolha do fundo (vale para todos os mapas da área e para o PDF)
  const botaoFundo = () => `<span class="ma-fsel" role="group" aria-label="Fundo do mapa"><button type="button" data-ma-fundo="sat">Satélite</button><button type="button" data-ma-fundo="desenho">Desenho</button></span>`;
  function trocaFundo(v) {
    try { localStorage.setItem(LS, v); } catch (e) {}
    aplicaFundo();
    for (const el of document.querySelectorAll('svg.ma-svg[data-ma]')) { try { const d = JSON.parse(el.getAttribute('data-ma')); const novo = svg(d.ids, d.o); if (novo) el.outerHTML = novo; } catch (e) {} }
  }
  if (!window.__maFundo) {
    window.__maFundo = 1;
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ma-fundo]'); if (!b) return; e.preventDefault(); e.stopPropagation(); trocaFundo(b.dataset.maFundo); }, true);
    // Sem internet a imagem não vem: passado de um terço de falhas, o mapa volta para o desenho
    document.addEventListener('error', e => { const t = e.target; if (!t || !t.classList || !t.classList.contains('ma-tile')) return; const s = t.ownerSVGElement; t.remove(); if (!s) return; s.__erros = (s.__erros || 0) + 1; if (s.__erros >= Math.max(1, (+s.dataset.maN || 1) / 3)) s.classList.add('ma-sem-img'); }, true);
  }
  // Caixa completa (cabeçalho + mapa + legenda) para a tela
  function caixa(ids, opts = {}) {
    const g = montar(ids, opts.fazIds), N = I();
    if (!g) return opts.vazio === false ? '' : `<div class="ma-box ma-vazio"><span>${opts.semTalhao || 'Marque os talhões para ver o mapa da área.'}</span></div>`;
    const area = g.alvos.reduce((a, t) => a + (+t.area_ha || 0), 0), semGeo = (ids || []).length - g.alvos.length;
    return `<div class="ma-box${opts.compacto ? ' ma-compacto' : ''}"><div class="ma-h"><b>${opts.titulo || 'Mapa da área'}</b>${botaoFundo()}<span>${g.quadro ? 'nenhum talhão marcado' : g.alvos.length + ' talhão(ões) · ' + N.fmtHa(area) + ' ha'}</span></div>${svg(ids, opts)}<div class="ma-leg"><span><i class="ma-l-alvo"></i>${opts.legAlvo || 'Área da recomendação'}</span><span><i class="ma-l-viz"></i>Demais talhões da fazenda</span>${opts.pontos && opts.pontos.length ? '<span><i class="ma-l-pt"></i>Pontos da visita</span>' : ''}${opts.clicavel ? '<em>Toque no talhão para marcar ou desmarcar</em>' : ''}${semGeo > 0 ? `<em>${semGeo} talhão(ões) sem contorno no mapa</em>` : ''}</div></div>`;
  }

  // Várias fazendas: um mapa por fazenda, lado a lado (fazendas costumam ficar longe uma da outra)
  function caixas(ids, opts = {}) {
    const N = I(), fz = (opts.fazIds || []).map(k);
    const porF = new Map(fz.map(f => [f, []]));
    for (const id of ids || []) { const t = N.get('talhoes', id); if (!t) continue; const f = k(t.fazenda_id); if (!porF.has(f)) porF.set(f, []); porF.get(f).push(id); }
    if (porF.size <= 1) { const f = [...porF.keys()][0]; return caixa(ids, Object.assign({}, opts, { fazIds: !(ids || []).length && f ? [f] : null, semTalhao: f && !(ids || []).length ? 'Marque os talhões desta fazenda.' : opts.semTalhao })); }
    const alvos = (ids || []).map(id => N.get('talhoes', id)).filter(Boolean), area = alvos.reduce((a, t) => a + (+t.area_ha || 0), 0);
    const um = [...porF.entries()].map(([f, tids]) => {
      const fa = N.get('fazendas', f), nm = esc(fa ? fa.nome : 'Fazenda');
      if (!tids.length) { const m = svg([], Object.assign({}, opts, { fazIds: [f], largura: 420, alto: 240 })); return `<div class="ma-fz ma-fz-vazia"><div class="ma-fz-h"><b title="${nm}">${nm}</b><span>nenhum talhão marcado</span></div>${m || '<div class="ma-vazio"><span>Fazenda sem contorno no mapa.</span></div>'}${m && opts.clicavel ? '<em class="ma-fz-dica">Toque nos talhões para incluir</em>' : ''}</div>`; }
      const ar = tids.reduce((a, id) => a + (+(N.get('talhoes', id) || {}).area_ha || 0), 0), m = svg(tids, Object.assign({}, opts, { largura: 420, alto: 240 }));
      return `<div class="ma-fz"><div class="ma-fz-h"><b title="${nm}">${nm}</b><span>${tids.length} talhão(ões) · ${N.fmtHa(ar)} ha</span></div>${m || '<div class="ma-vazio"><span>Talhões sem contorno no mapa.</span></div>'}</div>`;
    }).join('');
    return `<div class="ma-box ma-multi"><div class="ma-h"><b>${opts.titulo || 'Mapa da área'}</b>${botaoFundo()}<span>${porF.size} fazendas · ${alvos.length} talhão(ões) · ${N.fmtHa(area)} ha</span></div><div class="ma-grade">${um}</div><div class="ma-leg"><span><i class="ma-l-alvo"></i>${opts.legAlvo || 'Área da recomendação'}</span><span><i class="ma-l-viz"></i>Demais talhões da fazenda</span>${opts.clicavel ? '<em>Toque no talhão para marcar ou desmarcar</em>' : ''}</div></div>`;
  }

  // ---- PDF: imagem de satélite montada antes (precisa esperar a internet). Sem imagem, o PDF sai com o desenho ----
  const carrega = url => new Promise((ok, falha) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = falha; im.src = url; });
  async function fundoPdf(ids, w, h, opts = {}) {
    if (!usaSat()) return null;
    const g = montar(ids); if (!g || !g.alvos.length) return null;
    const K = 9, W = Math.round(w * K), H = Math.round(h * K), Q = quadro(g.alvos, W, H, opts.pontos, opts.folga), lad = ladrilhos(Q, W, H, 1);
    if (!lad.length || lad.length > 120) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
    cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, H);
    let ok = 0, fim = false;
    // "?pdf=1": cópia própria com permissão de leitura (as imagens guardadas para o mapa não servem para o PDF)
    await Promise.race([Promise.all(lad.map(l => carrega(l.url + '?pdf=1').then(im => { if (!fim) { cx.drawImage(im, l.x - 0.5, l.y - 0.5, l.w + 1, l.h + 1); ok++; } }).catch(() => {}))), new Promise(r => setTimeout(r, 10000))]);
    fim = true;
    if (ok < lad.length * 0.75) return null;
    // véu verde da marca por cima da imagem (fica igual à tela)
    // imagem em verde bem clarinho (igual à tela): tons de cinza misturados a um verde claro
    try {
      const d = cx.getImageData(0, 0, W, H), a = d.data, B = [238, 246, 228];
      for (let i = 0; i < a.length; i += 4) { const g = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 255, m = 0.81 + 0.19 * g; a[i] = B[0] * m; a[i + 1] = B[1] * m; a[i + 2] = B[2] * m; }
      cx.putImageData(d, 0, 0);
      return cv.toDataURL('image/jpeg', 0.86);
    } catch (e) { return null; }
  }

  // ---- PDF (jsPDF): mesmo desenho, em mm, recortado dentro do retângulo ----
  function pdf(doc, x, y, w, h, ids, opts = {}) {
    const g = montar(ids); if (!g) return false;
    const Q = quadro(g.alvos, w, h, opts.pontos, opts.folga), P = p => { const [a, b] = Q.P(p); return [x + a, y + b]; };
    const x2 = x + w, y2 = y + h;
    const corta = (pts, dentro, cruza) => { const out = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dp = dentro(p), dq = dentro(q); if (dp) out.push(p); if (dp !== dq) out.push(cruza(p, q)); } return out; };
    const emX = (p, q, v) => [v, p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0])], emY = (p, q, v) => [p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]), v];
    const recorta = pts => {
      pts = corta(pts, p => p[0] >= x, (p, q) => emX(p, q, x)); if (pts.length < 3) return pts;
      pts = corta(pts, p => p[0] <= x2, (p, q) => emX(p, q, x2)); if (pts.length < 3) return pts;
      pts = corta(pts, p => p[1] >= y, (p, q) => emY(p, q, y)); if (pts.length < 3) return pts;
      return corta(pts, p => p[1] <= y2, (p, q) => emY(p, q, y2));
    };
    const poli = (r, st) => { const pts = recorta(r.map(P)); if (pts.length < 3) return; const dl = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]); doc.lines(dl, pts[0][0], pts[0][1], [1, 1], st, true); };
    const sat = !!opts.fundo, opac = v => { try { doc.setGState(new doc.GState({ opacity: v })); return true; } catch (e) { return false; } };
    if (sat) {
      doc.addImage(opts.fundo, 'JPEG', x, y, w, h, undefined, 'FAST');
      doc.setDrawColor(120, 150, 100); doc.setLineWidth(0.3); for (const v of g.viz) for (const r of aneis(v.geometry)) poli(r, 'S');
      if (opac(0.5)) { doc.setFillColor(94, 129, 69); for (const t of g.alvos) for (const r of aneis(t.geometry)) poli(r, 'F'); opac(1); }
      doc.setDrawColor(79, 122, 58); doc.setLineWidth(0.7); for (const t of g.alvos) for (const r of aneis(t.geometry)) poli(r, 'S');
      doc.setDrawColor(222, 226, 216); doc.setLineWidth(0.2); doc.roundedRect(x, y, w, h, 2, 2, 'S');
    } else {
      doc.setFillColor(244, 246, 240); doc.setDrawColor(222, 226, 216); doc.setLineWidth(0.2); doc.roundedRect(x, y, w, h, 2, 2, 'FD');
      for (const v of g.viz) { doc.setFillColor(255, 255, 255); doc.setDrawColor(196, 201, 190); doc.setLineWidth(0.2); for (const r of aneis(v.geometry)) poli(r, 'FD'); }
      doc.setFillColor(205, 225, 184); doc.setDrawColor(79, 122, 58); doc.setLineWidth(0.6); for (const t of g.alvos) for (const r of aneis(t.geometry)) poli(r, 'FD');
    }
    // nomes dos talhões escolhidos, em etiqueta branca
    doc.setFont('helvetica', 'bold');
    for (const { p, nm } of rotulos(g.alvos, P)) {
      if (p.x < x + 3 || p.x > x2 - 3 || p.y < y + 3 || p.y > y2 - 3) continue;
      const fs = Math.max(6, Math.min(8, p.folga * 2.4)); doc.setFontSize(fs);
      const tw = doc.getTextWidth(nm) + 2.4, th = fs * 0.42 + 1.4;
      doc.setFillColor(255, 255, 255); doc.setDrawColor(79, 122, 58); doc.setLineWidth(0.25); doc.roundedRect(p.x - tw / 2, p.y - th / 2, tw, th, 0.9, 0.9, 'FD');
      doc.setTextColor(47, 78, 33); doc.text(nm, p.x, p.y + fs * 0.13, { align: 'center' });
    }
    // pontos da visita (numerados; pontos muito próximos viram um marcador só)
    const grupos = [];
    (opts.pontos || []).forEach((p, i) => { const [px, py] = P([p.lng, p.lat]); if (px < x || px > x2 || py < y || py > y2) return; const n = p.n || i + 1; const g2 = grupos.find(q => Math.hypot(q.x - px, q.y - py) < 4); if (g2) g2.ns.push(n); else grupos.push({ x: px, y: py, ns: [n] }); });
    doc.setFontSize(6); doc.setFont('helvetica', 'bold');
    for (const q of grupos) {
      const txt = q.ns.join(', '), rw = Math.max(4.4, doc.getTextWidth(txt) + 2.6);
      doc.setFillColor(250, 178, 25); doc.setDrawColor(255); doc.setLineWidth(0.4);
      if (q.ns.length === 1) doc.circle(q.x, q.y, 2.2, 'FD'); else doc.roundedRect(q.x - rw / 2, q.y - 2.2, rw, 4.4, 2.2, 2.2, 'FD');
      doc.setTextColor(32, 30, 30); doc.text(txt, q.x, q.y + 0.8, { align: 'center' });
    }
    // norte e escala
    const nx = x2 - 8, ny = y + 9; doc.setFillColor(255, 255, 255); doc.setDrawColor(210); doc.setLineWidth(0.2); doc.circle(nx, ny, 4.2, 'FD');
    doc.setFillColor(60, 60, 60); doc.triangle(nx, ny - 3, nx + 1.8, ny + 2, nx - 1.8, ny + 2, 'F');
    doc.setFontSize(6); doc.setTextColor(60); doc.text('N', nx, ny - 4.9, { align: 'center' });
    const e = escala(Q.mPorUnid, Math.min(30, w / 4)), ex = x + 4, ey = y2 - 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setFillColor(255, 255, 255); doc.setDrawColor(225); doc.roundedRect(ex - 1.5, ey - 3.2, e.unid + doc.getTextWidth(e.txt) + 5, 6, 1, 1, 'FD');
    doc.setFillColor(60, 60, 60); doc.rect(ex, ey - 0.8, e.unid, 1.4, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.text(e.txt, ex + e.unid + 1.8, ey + 0.6);
    // legenda
    let leg = opts.legenda || 'Área da aplicação em verde · demais talhões da fazenda em branco';
    doc.setFontSize(7);
    if (sat) {
      leg = leg.replace(/em branco/gi, 'só contornados') + ' · Imagem: Esri';
      const lw = doc.getTextWidth(leg) + 4; doc.setFillColor(255, 255, 255); doc.setDrawColor(225); doc.setLineWidth(0.2); doc.roundedRect(x2 - 2 - lw + 1, y2 - 5.6, lw, 4.4, 1, 1, 'FD');
      doc.setTextColor(90);
    } else doc.setTextColor(120);
    doc.text(leg, x2 - 2, y2 - 2.5, { align: 'right' });
    return true;
  }
  window.MapaArea = { svg, caixa, caixas, pdf, fundoPdf, montar, usaSat };
})();
