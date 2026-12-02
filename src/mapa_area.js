// ---------- Mapa da área: desenho dos talhões escolhidos (tela e PDF), sem depender de internet ----------
(function () {
  const I = () => window.INOVA;
  const k = v => String(v ?? '');
  const aneis = g => !g ? [] : g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [];
  const poligonos = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];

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
    const mPorUnid = 111320 / s; // metros por unidade do desenho (mm no PDF, px na tela)
    return { P, s, mPorUnid };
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
    return { x: best[0], y: best[1], folga: bd, larg: x1 - x0 };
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
    const W = opts.largura || 640, H = opts.alto || 300, Q = quadro(g.quadro || g.alvos, W, H, opts.pontos, g.quadro ? 0.06 : undefined);
    const path = t => aneis(t.geometry).map(r => 'M' + r.map(P => Q.P(P).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('');
    const viz = g.viz.map(t => `<path class="ma-viz" d="${path(t)}"${opts.clicavel ? ` data-ma-tal="${esc(t.id)}"><title>${esc(t.nome)} · toque para incluir</title></path>` : '/>'}`).join('');
    const alv = g.alvos.map(t => `<path class="ma-alvo" d="${path(t)}"${opts.clicavel ? ` data-ma-tal="${esc(t.id)}"><title>${esc(t.nome)} · toque para tirar</title></path>` : '/>'}`).join('');
    const nomes = g.alvos.map(t => { const p = pontoNome(t, Q.P); if (!p) return ''; const nm = curto(t), fs = Math.max(10, Math.min(13, p.folga * 0.9)); return `<text class="ma-nome" x="${p.x.toFixed(1)}" y="${(p.y + fs * 0.35).toFixed(1)}" font-size="${fs.toFixed(1)}">${esc(nm)}</text>`; }).join('');
    const pts = (opts.pontos || []).map(p => { const [x, y] = Q.P([p.lng, p.lat]); return `<circle class="ma-pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }).join('');
    const e = escala(Q.mPorUnid, 110);
    const extra = `<g class="ma-esc" transform="translate(14 ${H - 16})"><rect x="0" y="-3" width="${e.unid.toFixed(1)}" height="5" rx="1"/><text x="${(e.unid + 6).toFixed(1)}" y="3">${e.txt}</text></g>
      <g class="ma-norte" transform="translate(${W - 24} 26)"><circle r="14"/><path d="M0,-9 L5,5 L0,2 L-5,5Z"/><text y="-17">N</text></g>`;
    const id = 'ma' + Math.random().toString(36).slice(2, 7);
    return `<svg class="ma-svg${opts.clicavel ? ' ma-clic' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa da área: ${esc(g.alvos.map(t => t.nome).join(', '))}" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs><g clip-path="url(#${id})"><rect class="ma-fundo" width="${W}" height="${H}"/>${viz}${alv}${nomes}${pts}</g>${extra}</svg>`;
  }
  // Caixa completa (cabeçalho + mapa + legenda) para a tela
  function caixa(ids, opts = {}) {
    const g = montar(ids, opts.fazIds), N = I();
    if (!g) return opts.vazio === false ? '' : `<div class="ma-box ma-vazio"><span>${opts.semTalhao || 'Marque os talhões para ver o mapa da área.'}</span></div>`;
    const area = g.alvos.reduce((a, t) => a + (+t.area_ha || 0), 0), semGeo = (ids || []).length - g.alvos.length;
    return `<div class="ma-box${opts.compacto ? ' ma-compacto' : ''}"><div class="ma-h"><b>${opts.titulo || 'Mapa da área'}</b><span>${g.quadro ? 'nenhum talhão marcado' : g.alvos.length + ' talhão(ões) · ' + N.fmtHa(area) + ' ha'}</span></div>${svg(ids, opts)}<div class="ma-leg"><span><i class="ma-l-alvo"></i>${opts.legAlvo || 'Área da recomendação'}</span><span><i class="ma-l-viz"></i>Demais talhões da fazenda</span>${opts.pontos && opts.pontos.length ? '<span><i class="ma-l-pt"></i>Pontos da visita</span>' : ''}${opts.clicavel ? '<em>Toque no talhão para marcar ou desmarcar</em>' : ''}${semGeo > 0 ? `<em>${semGeo} talhão(ões) sem contorno no mapa</em>` : ''}</div></div>`;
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
    return `<div class="ma-box ma-multi"><div class="ma-h"><b>${opts.titulo || 'Mapa da área'}</b><span>${porF.size} fazendas · ${alvos.length} talhão(ões) · ${N.fmtHa(area)} ha</span></div><div class="ma-grade">${um}</div><div class="ma-leg"><span><i class="ma-l-alvo"></i>${opts.legAlvo || 'Área da recomendação'}</span><span><i class="ma-l-viz"></i>Demais talhões da fazenda</span>${opts.clicavel ? '<em>Toque no talhão para marcar ou desmarcar</em>' : ''}</div></div>`;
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
    doc.setFillColor(244, 246, 240); doc.setDrawColor(222, 226, 216); doc.setLineWidth(0.2); doc.roundedRect(x, y, w, h, 2, 2, 'FD');
    for (const v of g.viz) { doc.setFillColor(255, 255, 255); doc.setDrawColor(196, 201, 190); doc.setLineWidth(0.2); for (const r of aneis(v.geometry)) poli(r, 'FD'); }
    doc.setFillColor(205, 225, 184); doc.setDrawColor(79, 122, 58); doc.setLineWidth(0.6); for (const t of g.alvos) for (const r of aneis(t.geometry)) poli(r, 'FD');
    // nomes dos talhões escolhidos, em etiqueta branca
    doc.setFont('helvetica', 'bold');
    for (const t of g.alvos) {
      const p = pontoNome(t, P); if (!p || p.x < x + 3 || p.x > x2 - 3 || p.y < y + 3 || p.y > y2 - 3) continue;
      const nm = curto(t), fs = Math.max(6, Math.min(8, p.folga * 2.4)); doc.setFontSize(fs);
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
    doc.setFontSize(7); doc.setTextColor(120);
    doc.text(opts.legenda || 'Área da aplicação em verde · demais talhões da fazenda em branco', x2 - 2, y2 - 2.5, { align: 'right' });
    return true;
  }
  window.MapaArea = { svg, caixa, caixas, pdf, montar };
})();
