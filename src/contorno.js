// Editar o contorno de um talhão já cadastrado: mover, criar e apagar pontos no mapa,
// trocar o desenho por outro arquivo KML/GeoJSON e baixar o contorno em KML.
// Usado no mapa do site (src/app.js) e no mapa do modo campo (src/campo.js).
window.Contorno = (function () {
  const I = () => window.INOVA;
  const esc = s => I().esc(s);
  const ha = v => I().fmtHa(v);
  let E = null; // edição aberta

  // ---------- Geometria ----------
  // polys: [[anel externo, buracos...], ...]; anel = [L.latLng...] sem repetir o primeiro ponto no fim
  function paraPolys(g) {
    if (!g) return [];
    const ps = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    return ps.map(p => p.map(r => { const a = r.map(([x, y]) => L.latLng(y, x)); if (a.length > 1 && a[0].equals(a[a.length - 1])) a.pop(); return a; }).filter(r => r.length >= 3)).filter(p => p.length);
  }
  const fecha = r => { const c = r.map(ll => [Math.round(ll.lng * 1e7) / 1e7, Math.round(ll.lat * 1e7) / 1e7]); c.push(c[0].slice()); return c; };
  function paraGeo(polys) {
    const ps = polys.filter(p => p[0] && p[0].length >= 3).map(p => p.filter(r => r.length >= 3).map(fecha));
    if (!ps.length) return null;
    return ps.length === 1 ? { type: 'Polygon', coordinates: ps[0] } : { type: 'MultiPolygon', coordinates: ps };
  }
  function areaAnel(r) { // hectares, área esférica aproximada (mesma conta da importação)
    const R = 6378137, rad = x => x * Math.PI / 180; let s = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += rad(b.lng - a.lng) * (2 + Math.sin(rad(a.lat)) + Math.sin(rad(b.lat))); }
    return Math.abs(s * R * R / 2) / 10000;
  }
  const areaPolys = polys => Math.round(polys.reduce((a, p) => a + (p[0] && p[0].length >= 3 ? areaAnel(p[0]) : 0) - p.slice(1).reduce((b, r) => b + areaAnel(r), 0), 0) * 100) / 100;
  const copia = polys => polys.map(p => p.map(r => r.map(ll => L.latLng(ll.lat, ll.lng))));
  const nPontos = polys => polys.reduce((a, p) => a + p.reduce((b, r) => b + r.length, 0), 0);

  // ---------- KML ----------
  function kml(t) {
    const polys = paraPolys(t.geometry), x = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
    const anel = r => fecha(r).map(c => c[0] + ',' + c[1] + ',0').join(' ');
    const pg = p => `<Polygon><outerBoundaryIs><LinearRing><coordinates>${anel(p[0])}</coordinates></LinearRing></outerBoundaryIs>${p.slice(1).map(r => `<innerBoundaryIs><LinearRing><coordinates>${anel(r)}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`;
    const f = I().get('fazendas', t.fazenda_id);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${x(f ? f.nome : 'INOVAAGRO')}</name>`
      + `<Style id="t"><LineStyle><color>ff43d2b1</color><width>2</width></LineStyle><PolyStyle><color>3343d2b1</color></PolyStyle></Style>`
      + `<Placemark><name>${x(t.nome)}</name><description>${x((f ? f.nome + ' · ' : '') + ha(t.area_ha) + ' ha')}</description><styleUrl>#t</styleUrl>`
      + (polys.length === 1 ? pg(polys[0]) : `<MultiGeometry>${polys.map(pg).join('')}</MultiGeometry>`)
      + `</Placemark></Document></kml>\n`;
  }
  function baixarKml(t) {
    if (!t || !t.geometry) { I().toast('Este talhão ainda não tem contorno.'); return; }
    const f = I().get('fazendas', t.fazenda_id), nome = ((f ? f.nome + ' - ' : '') + t.nome).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.kml';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([kml(t)], { type: 'application/vnd.google-earth.kml+xml' })); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ---------- Edição no mapa ----------
  const IC = {
    desfazer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    apagar: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    arquivo: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M12 11v6M9 14l3 3 3-3"/>',
    baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    ok: '<path d="m5 12 5 5 9-10"/>',
    somar: '<path d="M4 6l5-2 5 3-1 6-5 1-4-4z"/><path d="M18 13v8M14 17h8"/>',
  };
  const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

  function editar(map, t, opts = {}) {
    if (!I().podeEditar()) { I().toast('Seu acesso é só de consulta.'); return; }
    if (E) sair(false);
    const orig = paraPolys(t.geometry);
    E = { map, t, opts, polys: copia(orig), orig, desenhando: !orig.length, sel: null, hist: [], mudou: false, marcadores: [], areaOrig: num(t.area_ha) };
    const cont = map.getContainer();
    cont.classList.add('ct-on'); document.body.classList.add('ct-editando'); if (opts.celular) cont.classList.add('ct-cel');
    if (!map.getPane('ctPoly')) { map.createPane('ctPoly'); map.getPane('ctPoly').style.zIndex = 460; map.getPane('ctPoly').style.pointerEvents = 'none'; }
    if (!map.getPane('ctPts')) { map.createPane('ctPts'); map.getPane('ctPts').style.zIndex = 650; }
    E.rend = L.svg({ pane: 'ctPoly', padding: 0.5 });
    E.antigo = orig.length ? L.polygon(orig, { renderer: E.rend, color: '#ffffff', weight: 2, opacity: 0, dashArray: '5 6', fill: false, interactive: false }).addTo(map) : null;
    E.poly = L.polygon(E.polys, { renderer: E.rend, color: '#b1d243', weight: 3, fillColor: '#b1d243', fillOpacity: 0.22, interactive: false }).addTo(map);
    E.lyPts = L.layerGroup().addTo(map);
    // painel
    const bar = document.createElement('div');
    bar.className = 'ct-bar' + (opts.celular ? ' cel' : '');
    bar.innerHTML = `<div class="ct-h"><div class="ct-t"><span class="ct-eb">${orig.length ? 'Editando o contorno' : 'Desenhando o contorno'}</span><b>${esc(I().nomeTal ? I().nomeTal(t) : t.nome)}</b></div><div class="ct-area" aria-live="polite"></div></div>
      <p class="ct-dica"></p>
      <div class="ct-lista" hidden></div>
      <div class="ct-b">
        <button class="btn" data-ct="desfazer" title="Desfazer a última mudança">${ic('desfazer')}<span>Desfazer</span></button>
        <button class="btn" data-ct="apagar" title="Apagar o ponto escolhido">${ic('apagar')}<span>Apagar ponto</span></button>
        <button class="btn" data-ct="arquivo" title="Usar o desenho de um arquivo KML ou GeoJSON">${ic('arquivo')}<span>Trocar por arquivo</span></button>
        ${orig.length ? `<button class="btn" data-ct="somar" title="Juntar ao contorno atual o desenho de um arquivo KML ou GeoJSON, sem apagar o que já existe">${ic('somar')}<span>Somar arquivo</span></button>` : ''}
        ${orig.length ? `<button class="btn ct-so-pc" data-ct="baixar" title="Baixar o contorno atual em KML (abre no Google Earth)">${ic('baixar')}<span>Baixar KML</span></button>` : ''}
      </div>
      <label class="ct-chk"><input type="checkbox" data-ct-area checked><span></span></label>
      <div class="ct-f"><button class="btn" data-ct="cancelar">Cancelar</button><button class="btn primary" data-ct="salvar">${ic('ok')}<span>Salvar contorno</span></button></div>
      <input type="file" data-ct-arq accept=".kml,.geojson,.json,application/vnd.google-earth.kml+xml,application/geo+json" hidden>`;
    cont.appendChild(bar); E.bar = bar;
    L.DomEvent.disableClickPropagation(bar); L.DomEvent.disableScrollPropagation(bar);
    bar.addEventListener('click', clique);
    bar.addEventListener('change', mudou);
    E.onMapClick = e => { if (!E) return; if (E.desenhando) { guardar(); E.polys[0] = E.polys[0] || [[]]; E.polys[0][0].push(e.latlng); E.mudou = true; redesenhar(); } else if (E.sel) { E.sel = null; redesenhar(); } };
    E.onKey = e => { if (!E || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if ((e.key === 'Delete' || e.key === 'Backspace') && E.sel) { e.preventDefault(); apagar(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); desfazer(); } if (e.key === 'Escape') sair(false); };
    map.on('click', E.onMapClick); map.on('zoomend', redesenhar);
    document.addEventListener('keydown', E.onKey);
    E.hash = location.hash; E.onHash = () => { if (E && location.hash !== E.hash) sair(false); }; window.addEventListener('hashchange', E.onHash);
    if (E.desenhando) { E.polys = [[[]]]; map.doubleClickZoom.disable(); E.dz = true; }
    if (orig.length) map.fitBounds(E.poly.getBounds(), enq(opts));
    redesenhar();
  }
  // deixa o talhão fora de baixo do painel (em cima no computador, embaixo no celular)
  const enq = o => o.celular ? { paddingTopLeft: [24, 90], paddingBottomRight: [24, 330], maxZoom: 18 } : { paddingTopLeft: [60, 320], paddingBottomRight: [60, 50], maxZoom: 18 };
  const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };

  function guardar() { E.hist.push(copia(E.polys)); if (E.hist.length > 60) E.hist.shift(); }
  function desfazer() { if (!E || !E.hist.length) return; E.polys = E.hist.pop(); E.sel = null; E.mudou = true; redesenhar(); }
  function apagar() {
    if (!E || !E.sel) return;
    const { p, r, i } = E.sel, anel = E.polys[p][r];
    guardar();
    if (anel.length > 3) anel.splice(i, 1);
    else if (r > 0) E.polys[p].splice(r, 1); // buraco com 3 pontos: tira o buraco
    else if (E.polys.length > 1) E.polys.splice(p, 1); // parte com 3 pontos: tira a parte
    else { E.hist.pop(); I().toast('O contorno precisa de pelo menos 3 pontos.'); return; }
    E.sel = null; E.mudou = true; redesenhar();
  }

  function icone(cls, tam) { return L.divIcon({ className: 'ct-pt ' + cls, iconSize: [tam, tam], iconAnchor: [tam / 2, tam / 2], html: '<i></i>' }); }
  function redesenhar() {
    if (!E) return;
    const { map } = E, cel = E.opts.celular;
    E.poly.setLatLngs(E.polys);
    if (E.antigo) E.antigo.setStyle({ opacity: E.mudou ? 0.9 : 0 });
    E.lyPts.clearLayers();
    const total = nPontos(E.polys), muitos = total > 600, z = map.getZoom();
    // muitos pontos e zoom longe: mostra só o desenho; perto, mostra os pontos visíveis
    const vis = map.getBounds().pad(0.2), mostrar = !muitos || z >= 16;
    const tamV = cel ? 26 : 18, tamM = cel ? 22 : 14;
    if (mostrar) E.polys.forEach((poly, p) => poly.forEach((anel, r) => {
      anel.forEach((ll, i) => {
        if (muitos && !vis.contains(ll)) return;
        const s = E.sel && E.sel.p === p && E.sel.r === r && E.sel.i === i;
        const m = L.marker(ll, { icon: icone('v' + (s ? ' sel' : ''), tamV), draggable: true, pane: 'ctPts', keyboard: false, bubblingMouseEvents: false, zIndexOffset: s ? 1000 : 0 });
        m.on('dragstart', () => { guardar(); E.sel = { p, r, i }; });
        m.on('drag', e => { anel[i] = e.target.getLatLng(); E.poly.setLatLngs(E.polys); });
        m.on('dragend', () => { E.mudou = true; redesenhar(); });
        m.on('click', e => { L.DomEvent.stop(e); E.sel = s ? null : { p, r, i }; redesenhar(); });
        m.on('contextmenu', e => { L.DomEvent.stop(e); E.sel = { p, r, i }; apagar(); });
        m.addTo(E.lyPts);
      });
      if (anel.length < 3 && E.desenhando) return;
      anel.forEach((ll, i) => { // ponto do meio: arraste ou toque para criar um ponto novo
        const nx = anel[(i + 1) % anel.length]; if (!nx || anel.length < 2) return;
        const mid = L.latLng((ll.lat + nx.lat) / 2, (ll.lng + nx.lng) / 2);
        if (muitos && !vis.contains(mid)) return;
        if (map.latLngToContainerPoint(ll).distanceTo(map.latLngToContainerPoint(nx)) < (cel ? 46 : 30)) return;
        const m = L.marker(mid, { icon: icone('m', tamM), draggable: true, pane: 'ctPts', keyboard: false, bubblingMouseEvents: false, title: 'Arraste ou toque para criar um ponto' });
        let j = -1;
        m.on('dragstart', () => { guardar(); j = i + 1; anel.splice(j, 0, m.getLatLng()); E.sel = { p, r, i: j }; });
        m.on('drag', e => { anel[j] = e.target.getLatLng(); E.poly.setLatLngs(E.polys); });
        m.on('dragend', () => { E.mudou = true; redesenhar(); });
        m.on('click', e => { L.DomEvent.stop(e); guardar(); anel.splice(i + 1, 0, mid); E.sel = { p, r, i: i + 1 }; E.mudou = true; redesenhar(); });
        m.addTo(E.lyPts);
      });
    }));
    painel(total, mostrar);
  }
  function painel(total, mostrar) {
    const b = E.bar, a = areaPolys(E.polys), ok = E.polys[0] && E.polys[0][0] && E.polys[0][0].length >= 3, d = a - E.areaOrig;
    $('.ct-area', b).innerHTML = ok ? `<b class="num">${ha(a)} ha</b>${E.mudou && E.areaOrig && Math.abs(d) >= 0.01 ? `<span class="num ${d > 0 ? 'mais' : 'menos'}">${d > 0 ? '+' : '−'}${ha(Math.abs(d))} ha</span>` : ''}<small>${E.areaOrig ? 'antes ' + ha(E.areaOrig) + ' ha' : total + ' pontos'}</small>` : '<small>Sem área ainda</small>';
    const toque = E.opts.celular ? 'Toque' : 'Clique';
    $('.ct-dica', b).textContent = E.desenhando && !ok ? `${toque} no mapa, ponto por ponto, em volta do talhão. Com 3 pontos ou mais já dá para salvar.`
      : !mostrar ? 'Este contorno tem muitos pontos. Chegue mais perto (zoom) para ver e arrastar os pontos.'
      : E.sel ? `Ponto escolhido. Arraste para mudar o lugar ou use "Apagar ponto".`
      : E.desenhando ? `${toque} no mapa para continuar o desenho. Arraste os pontos brancos para ajustar.`
      : `Arraste os pontos brancos para mudar o contorno. ${toque} no "+" entre dois pontos para criar um ponto novo.`;
    $('[data-ct="desfazer"]', b).disabled = !E.hist.length;
    $('[data-ct="apagar"]', b).disabled = !E.sel;
    $('[data-ct="salvar"]', b).disabled = !ok || !E.mudou;
    const chk = $('.ct-chk', b), mudaArea = ok && E.mudou && Math.abs(a - E.areaOrig) >= 0.01;
    chk.hidden = !mudaArea;
    $('span', chk).innerHTML = `Atualizar a área do talhão para <b class="num">${ha(a)} ha</b>${E.areaOrig ? ` (hoje: ${ha(E.areaOrig)} ha)` : ''}`;
  }
  const $ = (s, el) => el.querySelector(s);

  function clique(e) {
    const b = e.target.closest('[data-ct]'); if (!b || !E) return;
    switch (b.dataset.ct) {
      case 'desfazer': desfazer(); break;
      case 'apagar': apagar(); break;
      case 'baixar': baixarKml(E.t); break;
      case 'arquivo': case 'somar': E.arqModo = b.dataset.ct; $('[data-ct-arq]', E.bar).click(); break;
      case 'cancelar':
        if (E.mudou && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Descartar mudanças?'; setTimeout(() => { if (E && b.isConnected) { delete b.dataset.sure; b.textContent = 'Cancelar'; } }, 3500); return; }
        sair(false); break;
      case 'salvar': salvar(b); break;
      case 'usar': usar(Number(b.dataset.i)); break;
      case 'lista-x': $('.ct-lista', E.bar).hidden = true; break;
    }
  }
  async function mudou(e) {
    if (!e.target.matches('[data-ct-arq]')) return;
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let lista = [];
    try { lista = I().lerContornos(await f.text(), f.name); } catch (err) { I().toast('Não consegui ler o arquivo. Confira se é KML ou GeoJSON.'); return; }
    if (!lista.length) { I().toast('Nenhum polígono encontrado no arquivo.'); return; }
    E.arq = lista;
    if (lista.length === 1) { usar(0); return; }
    // vários desenhos no arquivo: o de mesmo nome vem primeiro
    const alvo = String(E.t.nome || '').trim().toLowerCase();
    const ord = lista.map((c, i) => ({ c, i })).sort((a, b) => (String(b.c.nome).trim().toLowerCase() === alvo) - (String(a.c.nome).trim().toLowerCase() === alvo));
    const el = $('.ct-lista', E.bar); el.hidden = false;
    el.innerHTML = `<div class="ct-lh"><b>O arquivo tem ${lista.length} desenhos. ${E.arqModo === 'somar' ? 'Qual quer somar a este talhão?' : 'Qual é o deste talhão?'}</b><button class="ct-x" data-ct="lista-x" aria-label="Fechar">×</button></div>
      <div class="ct-li">${ord.map(({ c, i }) => `<button data-ct="usar" data-i="${i}"><span>${esc(c.nome || 'Sem nome')}${String(c.nome).trim().toLowerCase() === alvo ? ' <em>mesmo nome</em>' : ''}</span><span class="num">${ha(c.area)} ha</span></button>`).join('')}</div>`;
  }
  function usar(i) {
    const c = E.arq && E.arq[i]; if (!c) return;
    guardar();
    const novos = paraPolys(c.geometry), somar = E.arqModo === 'somar' && E.polys.some(p => p[0] && p[0].length >= 3);
    E.polys = somar ? E.polys.filter(p => p[0] && p[0].length >= 3).concat(novos) : novos; E.desenhando = false; E.sel = null; E.mudou = true;
    $('.ct-lista', E.bar).hidden = true;
    if (E.dz) { E.map.doubleClickZoom.enable(); E.dz = false; }
    E.map.fitBounds(L.polygon(E.polys).getBounds(), enq(E.opts));
    redesenhar();
    I().toast(somar ? 'Desenho somado ao contorno. Confira no mapa e toque em Salvar contorno.' : 'Desenho do arquivo carregado. Confira no mapa e toque em Salvar contorno.');
  }
  async function salvar(b) {
    const geometry = paraGeo(E.polys); if (!geometry) return;
    const atual = I().get('talhoes', E.t.id); if (!atual) { I().toast('Este talhão não existe mais.'); sair(false); return; }
    const rec = Object.assign({}, atual, { geometry });
    const chk = $('[data-ct-area]', E.bar);
    if (!$('.ct-chk', E.bar).hidden && chk.checked) rec.area_ha = areaPolys(E.polys);
    delete rec._prod;
    b.disabled = true;
    try { await I().Store.save('talhoes', rec); I().toast('Contorno salvo.'); sair(true); }
    catch (err) { b.disabled = false; }
  }
  function sair(salvou) {
    if (!E) return;
    const e = E; E = null;
    e.map.off('click', e.onMapClick); e.map.off('zoomend', redesenhar);
    document.removeEventListener('keydown', e.onKey); window.removeEventListener('hashchange', e.onHash);
    if (e.dz) e.map.doubleClickZoom.enable();
    [e.poly, e.antigo, e.lyPts].forEach(l => l && e.map.removeLayer(l));
    e.bar.remove(); e.map.getContainer().classList.remove('ct-on', 'ct-cel'); document.body.classList.remove('ct-editando');
    if (e.opts.aoSair) e.opts.aoSair(salvou, e.t);
  }

  return {
    editar, baixarKml, kml, sair: () => sair(false),
    editando: id => !!E && String(E.t.id) === String(id),
    get ativo() { return !!E; },
  };
})();
