/* INOVAAGRO — Assinatura padrão do responsável técnico.
   Cadastrada uma vez em Administração → Sociedade (desenhando na tela ou com a foto de uma assinatura no papel)
   e colocada sozinha nos PDFs das propostas. Fica na tabela config, registro id 'assinatura' (imagem PNG pequena).
   A foto é limpa no aparelho: fundo branco vira transparente, a tinta fica escura e as sobras são cortadas. */
window.Assinatura = (function () {
  'use strict';
  const I = () => window.INOVA;
  const $ = (s, el = document) => el.querySelector(s);
  const ID = 'assinatura';
  const atual = () => (I().get('config', ID) || {}).img || '';
  const podeEditar = () => I().ehAdmin();

  // Recorta o desenho (pixels com tinta), deixa fundo transparente e limita o tamanho
  function limpar(src, ehFoto) {
    const w = src.width, h = src.height, cx = src.getContext('2d');
    const d = cx.getImageData(0, 0, w, h), px = d.data;
    let lum = null;
    if (ehFoto) { // limiar automático: média do papel menos uma margem
      let s = 0, k = 0; for (let i = 0; i < px.length; i += 16) { s += (px[i] + px[i + 1] + px[i + 2]) / 3; k++; }
      lum = Math.min(200, s / k - 45);
    }
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let a;
      if (ehFoto) { const l = (px[i] + px[i + 1] + px[i + 2]) / 3; a = l < lum ? Math.min(255, Math.round((lum - l) / Math.max(20, lum * 0.35) * 255)) : 0; px[i] = 18; px[i + 1] = 32; px[i + 2] = 72; px[i + 3] = a; }
      else a = px[i + 3];
      if (a > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return '';
    cx.putImageData(d, 0, 0);
    const pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, esc = Math.min(1, 600 / cw, 220 / ch);
    const out = document.createElement('canvas'); out.width = Math.round(cw * esc); out.height = Math.round(ch * esc);
    out.getContext('2d').drawImage(src, x0, y0, cw, ch, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  }

  function editor() {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal as-modal" role="dialog" aria-modal="true" aria-labelledby="as-t"><header><h2 id="as-t">Assinatura padrão</h2><button class="x" data-close aria-label="Fechar">×</button></header>
      <div class="as-corpo">
        <div class="as-abas" role="tablist"><button type="button" class="on" data-aba="des">Desenhar na tela</button><button type="button" data-aba="foto">Usar foto da assinatura</button></div>
        <div class="as-area" data-p="des"><canvas class="as-tela" aria-label="Assine aqui com o dedo ou o mouse"></canvas><span class="as-linha"></span><span class="as-dica">Assine aqui com o dedo ou o mouse</span></div>
        <div class="as-area as-foto" data-p="foto" hidden><label class="as-envio"><input type="file" accept="image/*" hidden><b>Escolher foto</b><span>Assine numa folha branca com caneta azul ou preta e tire uma foto bem de perto, com boa luz.</span></label><img alt="Prévia da assinatura" hidden></div>
        <p class="as-ajuda">A assinatura sai sozinha no PDF das propostas, em cima da linha do responsável técnico.</p>
      </div>
      <footer><button class="btn" data-limpar>Limpar</button><div class="right"><button class="btn" data-close>Cancelar</button><button class="btn primary" data-ok>Salvar assinatura</button></div></footer></div>`;
    document.body.appendChild(bg);
    const cv = $('.as-tela', bg), ctx = cv.getContext('2d');
    let aba = 'des', riscou = false, foto = '';
    const ajustar = () => { const r = cv.getBoundingClientRect(), k = 2; cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#122048'; };
    requestAnimationFrame(ajustar);
    let ult = null, larg = 2.4;
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); ult = pt(e); larg = 2.4; riscou = true; $('.as-dica', bg).hidden = true; ctx.beginPath(); ctx.arc(ult.x, ult.y, 1.1, 0, Math.PI * 2); ctx.fillStyle = '#122048'; ctx.fill(); });
    cv.addEventListener('pointermove', e => {
      if (!ult) return; const p = pt(e), dist = Math.hypot(p.x - ult.x, p.y - ult.y), vel = dist / Math.max(1, p.t - ult.t);
      larg = larg * 0.7 + Math.max(1.1, Math.min(3.2, 3.4 - vel * 1.6)) * 0.3; // traço mais fino quando rápido, como caneta
      ctx.lineWidth = larg; ctx.beginPath(); ctx.moveTo(ult.x, ult.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ult = p;
    });
    const fim = () => { ult = null; }; cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    $('input[type=file]', bg).addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => {
        const esc = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); foto = limpar(c, true);
        const pv = $('.as-foto img', bg); if (foto) { pv.src = foto; pv.hidden = false; } else I().toast('Não encontrei a assinatura na foto. Tente com mais luz e mais de perto.');
      };
      img.src = url;
    });
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) return bg.remove();
      const a = e.target.closest('[data-aba]');
      if (a) { aba = a.dataset.aba; bg.querySelectorAll('[data-aba]').forEach(b => b.classList.toggle('on', b === a)); bg.querySelectorAll('[data-p]').forEach(p => { p.hidden = p.dataset.p !== aba; }); if (aba === 'des') requestAnimationFrame(ajustar); return; }
      if (e.target.closest('[data-limpar]')) { if (aba === 'des') { ctx.clearRect(0, 0, cv.width, cv.height); riscou = false; $('.as-dica', bg).hidden = false; } else { foto = ''; const pv = $('.as-foto img', bg); pv.hidden = true; $('input[type=file]', bg).value = ''; } return; }
      if (!e.target.closest('[data-ok]')) return;
      const img = aba === 'des' ? (riscou ? limpar(cv, false) : '') : foto;
      if (!img) return I().toast(aba === 'des' ? 'Assine no quadro antes de salvar.' : 'Escolha a foto da assinatura.');
      const b = e.target.closest('[data-ok]'); b.disabled = true;
      try { await I().Store.save('config', { id: ID, img, atualizado: I().today() }); bg.remove(); I().toast('Assinatura salva. Ela já sai no PDF das propostas.'); atualizarCard(); }
      catch (er) { b.disabled = false; I().toast('Não consegui salvar: ' + (er.message || er)); }
    });
  }

  async function remover() {
    if (!atual()) return;
    try { await I().Store.save('config', { id: ID, img: '', atualizado: I().today() }); I().toast('Assinatura removida dos PDFs.'); atualizarCard(); }
    catch (er) { I().toast('Não consegui remover: ' + (er.message || er)); }
  }

  // Quadro na tela Sociedade
  function card() {
    const img = atual(), ed = podeEditar();
    return `<section class="card-box as-card" data-as-card><div class="as-cab"><div><h3>Assinatura padrão</h3><p>${img ? 'Sai sozinha no PDF das propostas, em cima do nome do responsável técnico.' : 'Cadastre uma vez e ela sai sozinha no PDF das propostas.'}</p></div>
      ${ed ? `<div class="as-bts">${img ? '<button class="btn small" data-as="remover">Remover</button>' : ''}<button class="btn small ${img ? '' : 'primary'}" data-as="editar">${img ? 'Trocar' : 'Cadastrar assinatura'}</button></div>` : ''}</div>
      ${img ? `<div class="as-ver"><img src="${img}" alt="Assinatura cadastrada"></div>` : ''}</section>`;
  }
  function atualizarCard() { const c = document.querySelector('[data-as-card]'); if (c) c.outerHTML = card(); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-as]'); if (!b) return; if (b.dataset.as === 'editar') editor(); else if (b.dataset.as === 'remover') remover(); });

  return { card, img: atual, editor };
})();
