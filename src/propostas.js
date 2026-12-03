/* INOVAAGRO — Orçamentos e propostas de trabalho (consultoria em cana-de-açúcar).
   Monta a proposta (cliente, fazendas, serviços por ha / mês / visita / valor único, prazo e pagamento),
   gera o PDF com a marca InovaAgro e a assinatura do responsável técnico, envia pelo WhatsApp e acompanha
   a situação (Rascunho, Enviada, Aceita, Recusada, Vencida). Aceita, vira contrato do Financeiro.
   Dados: tabela 'contas' (só o administrador lê e grava, ver supabase/04_financeiro.sql), marcados com kind: 'proposta'.
   Não precisa de SQL novo. */
window.Propostas = (function () {
  'use strict';
  const I = () => window.INOVA;
  const S = () => I().S;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => I().esc(s);
  const n = v => { const x = Number(v); return isFinite(x) ? x : 0; };
  const nn = v => v === '' || v == null || !isFinite(Number(String(v).replace(',', '.'))) ? null : Number(String(v).replace(',', '.'));
  const R$ = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dec = (v, d = 0) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const ha = v => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const fd = d => I().fmtDate(d);
  const hoje = () => I().today();
  const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const somaDias = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return x.toISOString().slice(0, 10); };
  const somaMeses = (d, k) => { const x = new Date(d + 'T12:00:00'); const dia = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + k); x.setDate(Math.min(dia, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x.toISOString().slice(0, 10); };
  const svg = (p, c = '') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = {
    mais: '<path d="M12 5v14M5 12h14"/>', voltar: '<path d="m15 5-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    pdf: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M9.5 13.5h5M9.5 17h5"/>',
    whats: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9.5 9.5c0 3 2 5 5 5l1-1.5-2-1-1 .8c-.8-.3-1.5-1-1.8-1.8l.8-1-1-2z"/>',
    ok: '<path d="m5 12 4.5 4.5L19 7"/>', copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    enviar: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>', contrato: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    proposta: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/><circle cx="9" cy="8" r=".6"/>',
  };

  // ---------- Dados ----------
  const souAdmin = () => !!I().ehAdmin && I().ehAdmin();
  const props = () => (S().data.contas || []).filter(c => c.kind === 'proposta');
  const UNID = [['ha', 'ha'], ['mês', 'mês'], ['visita', 'visita'], ['hora', 'hora'], ['diária', 'diária'], ['amostra', 'amostra'], ['unid.', 'unidade'], ['serviço', 'serviço'], ['tratamento', 'tratamento'], ['ensaio', 'ensaio'], ['parcela', 'parcela']];
  const COBR = ['Mensal', 'Única vez'];
  const STATUS = ['Rascunho', 'Enviada', 'Aceita', 'Recusada'];
  const ST_CLS = { Rascunho: '', Enviada: 'info', Aceita: 'ok', Recusada: 'bad', Vencida: 'warn' };
  // Serviços mais comuns da consultoria em cana (o preço fica em branco na primeira vez; depois o app lembra o último usado)
  const MODELOS = [
    { descricao: 'Consultoria técnica mensal (visitas quinzenais)', unidade: 'mês', cobranca: 'Mensal', qtd: 1 },
    { descricao: 'Monitoramento de pragas da cana (broca, cigarrinha e bicudo)', unidade: 'ha', cobranca: 'Mensal' },
    { descricao: 'Liberação de Cotesia flavipes', unidade: 'ha', cobranca: 'Única vez' },
    { descricao: 'Levantamento de broca (Diatraea) e intensidade de infestação', unidade: 'ha', cobranca: 'Única vez' },
    { descricao: 'Recomendação técnica e receituário agronômico', unidade: 'mês', cobranca: 'Mensal', qtd: 1 },
    { descricao: 'Avaliação de produtividade (TCH e ATR) por talhão', unidade: 'ha', cobranca: 'Única vez' },
    { descricao: 'Visita técnica avulsa', unidade: 'visita', cobranca: 'Única vez', qtd: 1 },
    { descricao: 'Relatório mensal ao cliente com mapas', unidade: 'mês', cobranca: 'Mensal', qtd: 1 },
  ];
  // Parte experimental (ensaios para empresas de insumos): protocolo cobrado por tratamento
  const MODELOS_EXP = [
    { descricao: 'Protocolo em cana-de-açúcar', unidade: 'tratamento', cobranca: 'Única vez' },
    { descricao: 'Ensaio de eficácia agronômica', unidade: 'tratamento', cobranca: 'Única vez' },
    { descricao: 'Avaliação de produtividade (TCH e ATR) por parcela', unidade: 'parcela', cobranca: 'Única vez' },
    { descricao: 'Análise tecnológica da cana (laboratório)', unidade: 'amostra', cobranca: 'Única vez' },
    { descricao: 'Avaliação adicional de fitotoxicidade', unidade: 'ensaio', cobranca: 'Única vez', qtd: 1 },
    { descricao: 'Laudo técnico adicional', unidade: 'serviço', cobranca: 'Única vez', qtd: 1 },
  ];
  const DELIN = ['Blocos casualizados (DBC)', 'Inteiramente casualizado (DIC)', 'Faixas', 'Parcelas subdivididas', 'Fatorial em DBC'];
  const PAG_EXP = '50% na assinatura do contrato e 50% na entrega do laudo.';
  const ehExp = p => p.tipo === 'Experimental';
  const tratLista = p => String(p.tratamentos || '').split('\n').map(x => x.trim()).filter(Boolean).map((x, i) => /^T\s*\d+/i.test(x) ? x : 'T' + (i + 1) + ' - ' + x);
  const delinCurto = d => /DBC/.test(d || '') ? 'blocos casualizados (DBC)' : /DIC/.test(d || '') ? 'delineamento inteiramente casualizado (DIC)' : String(d || '').toLowerCase();
  function detalheEnsaio(p) {
    const tr = tratLista(p), rep = Math.round(n(p.repeticoes));
    const L = [`Ensaio em ${delinCurto(p.delineamento || DELIN[0])}, com ${tr.length || '—'} tratamentos${rep ? ' e ' + rep + ' repetições' : ''}.`];
    if (tr.length) L.push('', ...tr);
    if (p.aplicacoes) L.push('', p.aplicacoes);
    if (p.avaliacoes) L.push('Avaliações: ' + p.avaliacoes);
    return L.join('\n');
  }
  const extenso = d => new Date((d || hoje()) + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const APRES = 'Apresentamos nossa proposta de assistência técnica para a sua lavoura de cana-de-açúcar. O trabalho reúne visitas de campo regulares, monitoramento de pragas com níveis de controle, recomendações técnicas e relatórios com mapas, para apoiar decisões rápidas e reduzir perdas de produtividade.';

  // Totais: mensal x prazo + valores únicos, com desconto (%) sobre tudo
  function totais(p) {
    const its = (p.itens || []).filter(i => i.descricao || n(i.valor_unit));
    const sub = i => n(i.qtd) * n(i.valor_unit);
    const mensalB = its.filter(i => i.cobranca === 'Mensal').reduce((a, i) => a + sub(i), 0);
    const unicaB = its.filter(i => i.cobranca !== 'Mensal').reduce((a, i) => a + sub(i), 0);
    const f = 1 - Math.min(100, Math.max(0, n(p.desconto))) / 100, prazo = Math.max(1, Math.round(n(p.prazo_meses) || 1));
    const mensal = mensalB * f, unica = unicaB * f, total = mensal * (mensalB ? prazo : 0) + unica;
    const area = n(p.area_ha);
    return { its, sub, mensalB, unicaB, mensal, unica, total, prazo, descV: (mensalB * (mensalB ? prazo : 0) + unicaB) - total, area, haMes: area && mensal ? mensal / area : 0 };
  }
  const validadeAte = p => somaDias(p.data || hoje(), Math.round(n(p.validade_dias) || 15));
  function situacao(p) {
    const st = p.status || 'Rascunho';
    if ((st === 'Enviada' || st === 'Rascunho') && validadeAte(p) < hoje()) return { l: 'Vencida', cls: 'warn', base: st };
    return { l: st, cls: ST_CLS[st] || '', base: st };
  }
  const cliente = p => (p.produtor_id && I().get('produtores', p.produtor_id)) || null;
  const nomeCli = p => (cliente(p) || {}).nome || p.cliente_nome || 'Cliente sem nome';
  const fazendasDe = p => (p.fazenda_ids || []).map(id => I().get('fazendas', id)).filter(Boolean);
  const areaFaz = id => (S().data.talhoes || []).filter(t => String(t.fazenda_id) === String(id)).reduce((a, t) => a + n(t.area_ha), 0);
  function proxNumero(data) {
    const ano = (data || hoje()).slice(0, 4);
    const mx = props().map(p => String(p.numero || '')).filter(x => x.startsWith(ano + '-')).map(x => parseInt(x.slice(5), 10) || 0);
    return ano + '-' + String((mx.length ? Math.max(...mx) : 0) + 1).padStart(3, '0');
  }
  // Último preço usado para cada serviço (para não digitar de novo)
  function ultimosPrecos() {
    const m = new Map();
    for (const p of props().slice().sort((a, b) => String(a.data || '').localeCompare(String(b.data || ''))))
      for (const i of p.itens || []) if (i.descricao && n(i.valor_unit)) m.set(norm(i.descricao), { valor_unit: n(i.valor_unit), unidade: i.unidade, cobranca: i.cobranca });
    return m;
  }
  function sugestoes() {
    const vistos = new Set(), out = [];
    for (const x of [...MODELOS.map(m => m.descricao), ...props().flatMap(p => (p.itens || []).map(i => i.descricao))]) { const k = norm(x); if (x && !vistos.has(k)) { vistos.add(k); out.push(x); } }
    return out;
  }

  // ---------- Estado da tela ----------
  const LS = 'inovaagro.propostas.v1';
  const P = { flt: 'todas', q: '' };
  try { Object.assign(P, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
  const salvarPref = () => { try { localStorage.setItem(LS, JSON.stringify({ flt: P.flt })); } catch (e) { } };

  let root = null;
  const ativo = () => root && root.isConnected && !root.hidden;
  function view() {
    root = document.getElementById('v-propostas');
    if (!root) { root = document.createElement('section'); root.className = 'view'; root.id = 'v-propostas'; root.hidden = true; const m = document.querySelector('main') || document.body; m.appendChild(root); }
    if (!root.dataset.ready) { root.dataset.ready = 1; root.addEventListener('click', clique); root.addEventListener('input', e => { if (e.target.matches('[data-pp-q]')) { P.q = e.target.value; renderLista(); } }); }
    render();
  }

  function render() {
    if (!root) return;
    if (!souAdmin()) { root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Orçamentos e propostas</h2><p>Esta parte é só do administrador, porque mostra valores dos clientes.</p></div></div></div>`; return; }
    const ls = props(), ano = hoje().slice(0, 4);
    const sit = ls.map(p => [p, situacao(p)]);
    const negoc = sit.filter(([, s]) => s.l === 'Enviada').map(([p]) => p);
    const aceitasAno = sit.filter(([p, s]) => s.l === 'Aceita' && String(p.aceita_em || p.data || '').startsWith(ano)).map(([p]) => p);
    const fech = sit.filter(([, s]) => s.l === 'Aceita' || s.l === 'Recusada');
    const taxa = fech.length ? sit.filter(([, s]) => s.l === 'Aceita').length / fech.length * 100 : null;
    const vencendo = negoc.filter(p => validadeAte(p) <= somaDias(hoje(), 3));
    root.innerHTML = `<div class="page pp">
      <div class="page-head"><div><h2>Orçamentos e propostas</h2><p>Monte a proposta de trabalho, gere o PDF com a sua marca e acompanhe até virar contrato.</p></div>
        <div class="head-acts"><button class="btn primary" data-pp="nova">${svg(IC.mais)}Nova proposta</button></div></div>
      <div class="tiles pp-tiles">
        <div class="tile"><span class="lbl">Em negociação</span><span class="val num">${I().fmtInt(negoc.length)}</span><span class="sub">${negoc.length ? R$(negoc.reduce((a, p) => a + totais(p).total, 0)) + ' em propostas enviadas' : 'nenhuma enviada esperando resposta'}</span></div>
        <div class="tile"><span class="lbl">Aceitas em ${ano}</span><span class="val num">${I().fmtInt(aceitasAno.length)}</span><span class="sub">${aceitasAno.length ? R$(aceitasAno.reduce((a, p) => a + totais(p).mensal, 0)) + ' por mês em contratos' : 'ainda nenhuma este ano'}</span></div>
        <div class="tile"><span class="lbl">Taxa de aceite</span><span class="val num">${taxa == null ? '—' : dec(taxa) + '%'}</span><span class="sub">${fech.length ? `${sit.filter(([, s]) => s.l === 'Aceita').length} aceita(s) de ${fech.length} respondida(s)` : 'aparece quando houver respostas'}</span></div>
        <div class="tile"><span class="lbl">Validade acabando</span><span class="val num ${vencendo.length ? 'pp-warn' : ''}">${I().fmtInt(vencendo.length)}</span><span class="sub">${vencendo.length ? 'enviadas que vencem em até 3 dias' : 'nenhuma perto de vencer'}</span></div>
      </div>
      <div class="pp-bar">
        <div class="chips" role="group" aria-label="Filtrar por situação">${[['todas', 'Todas'], ['Rascunho', 'Rascunhos'], ['Enviada', 'Enviadas'], ['Aceita', 'Aceitas'], ['Recusada', 'Recusadas'], ['Vencida', 'Vencidas']].map(([k, l]) => { const c = k === 'todas' ? ls.length : sit.filter(([, s]) => s.l === k).length; return `<button class="chip" data-pp="flt" data-k="${k}" aria-pressed="${P.flt === k}">${l} <span class="num">${c}</span></button>`; }).join('')}</div>
        <label class="pp-busca">${svg('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>')}<input type="search" data-pp-q placeholder="Buscar cliente, fazenda ou número" value="${esc(P.q)}" aria-label="Buscar proposta"></label>
      </div>
      <div id="pp-lista"></div>
    </div>`;
    renderLista();
  }

  function renderLista() {
    const box = root && $('#pp-lista', root); if (!box) return;
    const q = norm(P.q);
    const ls = props().map(p => [p, situacao(p)]).filter(([p, s]) => (P.flt === 'todas' || s.l === P.flt)
      && (!q || norm([p.numero, nomeCli(p), p.titulo, ...fazendasDe(p).map(f => f.nome)].join(' ')).includes(q)))
      .sort((a, b) => String(b[0].data || '').localeCompare(String(a[0].data || '')) || String(b[0].numero || '').localeCompare(String(a[0].numero || '')));
    if (!props().length) {
      box.innerHTML = `<div class="pp-vazio">${svg(IC.proposta)}<p><b>Nenhuma proposta ainda.</b><br>Monte a primeira em poucos minutos: escolha o cliente, os serviços e o prazo. O app soma tudo e gera o PDF pronto para enviar.</p><button class="btn primary" data-pp="nova">${svg(IC.mais)}Criar a primeira proposta</button></div>`;
      return;
    }
    if (!ls.length) { box.innerHTML = '<p class="muted pp-nada">Nenhuma proposta com esse filtro.</p>'; return; }
    box.innerHTML = `<div class="table-wrap pp-tab"><table><thead><tr><th>Nº</th><th>Cliente</th><th>Serviços</th><th class="r">Mensal</th><th class="r">Total</th><th>Validade</th><th>Situação</th><th aria-label="Ações"></th></tr></thead><tbody>
      ${ls.map(([p, s]) => { const t = totais(p), fz = fazendasDe(p);
        return `<tr class="click" data-pp="abrir" data-id="${esc(p.id)}">
          <td class="pp-num num">${esc(p.numero || '—')}<small>${fd(p.data)}</small></td>
          <td class="pp-cli"><b>${esc(nomeCli(p))}</b><small>${esc(fz.length ? [...new Set(fz.map(f => f.nome))].join(', ') : p.fazendas_txt || '')}${t.area ? ' · ' + ha(t.area) + ' ha' : ''}</small></td>
          <td class="pp-serv">${ehExp(p) ? '<span class="pp-tag">Experimental</span>' : ''}${esc(p.titulo || '')}<small>${esc(t.its.slice(0, 2).map(i => i.descricao).join(' · '))}${t.its.length > 2 ? ` e mais ${t.its.length - 2}` : ''}</small></td>
          <td class="r num">${t.mensal ? R$(t.mensal) : '—'}${t.mensal ? `<small>${t.prazo} meses</small>` : ''}</td>
          <td class="r num"><b>${R$(t.total)}</b></td>
          <td class="pp-val">${fd(validadeAte(p))}</td>
          <td><span class="pill ${s.cls}">${s.l}</span>${p.contrato_id ? '<small class="muted">virou contrato</small>' : ''}</td>
          <td class="pp-acts"><button class="icon-btn" data-pp="pdf" data-id="${esc(p.id)}" title="Baixar PDF" aria-label="Baixar PDF da proposta ${esc(p.numero || '')}">${svg(IC.pdf)}</button><button class="icon-btn" data-pp="whats" data-id="${esc(p.id)}" title="Enviar pelo WhatsApp" aria-label="Enviar pelo WhatsApp">${svg(IC.whats)}</button></td>
        </tr>`; }).join('')}
    </tbody></table></div>`;
  }

  async function clique(e) {
    const b = e.target.closest('[data-pp]'); if (!b) return;
    const a = b.dataset.pp, p = b.dataset.id && I().get('contas', b.dataset.id);
    if (a !== 'abrir') e.stopPropagation();
    switch (a) {
      case 'nova': editor(null); break;
      case 'abrir': if (p) editor(p); break;
      case 'flt': P.flt = b.dataset.k; salvarPref(); render(); break;
      case 'pdf': if (p) pdf(p); break;
      case 'whats': if (p) whats(p); break;
    }
  }

  // ---------- Editor ----------
  const campo = (l, input, cls = '') => `<label class="field ${cls}"><span>${l}</span>${input}</label>`;
  const opts = (lista, v) => lista.map(o => { const [val, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`; }).join('');

  function nova() {
    const soc = I().conf('sociedade') || {};
    return { kind: 'proposta', status: 'Rascunho', data: hoje(), validade_dias: 15, prazo_meses: 12, inicio: somaDias(hoje(), 15).slice(0, 8) + '01', dia: 10, forma: 'Pix', desconto: null,
      titulo: 'Assistência técnica em cana-de-açúcar', apresentacao: APRES, reajuste: 'Reajuste anual pelo IPCA', obs: '', fazenda_ids: [], itens: [], resp: soc.resp_tecnico || '', tipo: 'Consultoria' };
  }
  // Ao trocar para Experimental: preenche o que é comum num protocolo (sem apagar o que já foi digitado)
  function virarExp(p) {
    const vazio = !(p.itens || []).some(i => i.descricao || n(i.valor_unit));
    Object.assign(p, { tipo: 'Experimental' });
    if (!p.titulo || p.titulo === 'Assistência técnica em cana-de-açúcar') p.titulo = 'Proposta de trabalho – ensaio em cana-de-açúcar';
    if (p.apresentacao === APRES) p.apresentacao = '';
    if (!p.cultura) p.cultura = 'Cana-de-açúcar';
    if (!p.delineamento) p.delineamento = DELIN[0];
    if (p.repeticoes == null) p.repeticoes = 4;
    if (!p.tratamentos) p.tratamentos = 'T1 - Testemunha\nT2 - \nT3 - ';
    if (!p.pagamento_txt) p.pagamento_txt = PAG_EXP;
    if (p.reajuste === 'Reajuste anual pelo IPCA') p.reajuste = '';
    if (!p.laudo) p.laudo = 'Laudo técnico entregue até 30 dias após a última avaliação.';
    if (vazio) p.itens = [{ descricao: 'Protocolo em cana-de-açúcar', qtd: tratLista(p).length || null, unidade: 'tratamento', valor_unit: null, cobranca: 'Única vez' }];
  }
  function virarCons(p) {
    p.tipo = 'Consultoria';
    if (!p.titulo || /^Proposta de trabalho – ensaio/.test(p.titulo)) p.titulo = 'Assistência técnica em cana-de-açúcar';
    if (!p.apresentacao) p.apresentacao = APRES;
    if (p.pagamento_txt === PAG_EXP) p.pagamento_txt = '';
  }

  function editor(rec, base) {
    const novo = !rec;
    const p = JSON.parse(JSON.stringify(rec || base || nova()));
    if (!p.itens || !p.itens.length) p.itens = [{ descricao: '', qtd: 1, unidade: 'mês', valor_unit: null, cobranca: 'Mensal' }];
    const precos = ultimosPrecos();
    const bg = document.createElement('div'); bg.className = 'modal-bg pp-bg';
    const prods = () => S().data.produtores.slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    const acharProd = nome => prods().find(x => norm(x.nome) === norm(nome));
    const fazDoCli = () => p.produtor_id ? S().data.fazendas.filter(f => String(f.produtor_id) === String(p.produtor_id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) : [];
    const travada = () => p.status === 'Aceita';

    function htmlItens() {
      const t = totais(p);
      return p.itens.map((i, k) => `<div class="pp-it" data-k="${k}">
        <label class="pp-it-d"><span class="sr">Serviço</span><input type="text" name="descricao" list="pp-sug" value="${esc(i.descricao || '')}" placeholder="Serviço (ex.: Monitoramento de pragas)"></label>
        <label class="pp-it-q"><span>Qtd.</span><input name="qtd" type="number" inputmode="decimal" step="any" min="0" value="${i.qtd == null ? '' : esc(i.qtd)}"></label>
        <label class="pp-it-u"><span>Unidade</span><select name="unidade">${opts(UNID, i.unidade)}</select></label>
        <label class="pp-it-v"><span>Valor por ${esc(i.unidade || 'unid.')} (R$)</span><input name="valor_unit" type="number" inputmode="decimal" step="any" min="0" value="${i.valor_unit == null ? '' : esc(i.valor_unit)}" placeholder="0,00"></label>
        <label class="pp-it-c"><span>Cobrança</span><select name="cobranca">${opts(COBR, i.cobranca)}</select></label>
        <div class="pp-it-t"><span>Total</span><b class="num">${R$(t.sub(i))}</b><small>${i.cobranca === 'Mensal' ? 'por mês' : 'uma vez'}</small></div>
        <button type="button" class="icon-btn pp-it-x" data-ed="rm" data-k="${k}" aria-label="Tirar este serviço" title="Tirar">${svg(IC.x)}</button>
      </div>`).join('');
    }
    function htmlResumo() {
      const t = totais(p), s = situacao(p);
      return `<div class="pp-res-h"><span class="pill ${s.cls}">${s.l}</span><span class="muted">Nº ${esc(p.numero || proxNumero(p.data))}</span></div>
        <dl>
          ${ehExp(p) ? `<div><dt>Tratamentos</dt><dd class="num">${tratLista(p).length}${n(p.repeticoes) ? ' × ' + Math.round(n(p.repeticoes)) + ' rep.' : ''}</dd></div>` : ''}
          ${!ehExp(p) || t.mensal ? `<div><dt>Mensal</dt><dd class="num">${R$(t.mensal)}</dd></div>` : ''}
          ${t.mensal ? `<div><dt>Prazo</dt><dd class="num">${t.prazo} meses</dd></div>` : ''}
          <div><dt>${ehExp(p) ? 'Total' : 'Valores únicos'}</dt><dd class="num">${R$(t.unica)}</dd></div>
          ${t.descV > 0.004 ? `<div class="pp-desc"><dt>Desconto (${dec(n(p.desconto), n(p.desconto) % 1 ? 1 : 0)}%)</dt><dd class="num">− ${R$(t.descV)}</dd></div>` : ''}
        </dl>
        <div class="pp-total"><span>${ehExp(p) ? 'Valor líquido' : 'Investimento total'}</span><b class="num">${R$(t.total)}</b>${t.haMes ? `<small>${R$(t.haMes)} por ha ao mês · ${ha(t.area)} ha</small>` : t.area ? `<small>${ha(t.area)} ha atendidos</small>` : ''}</div>
        <p class="pp-val-l">Proposta válida até <b>${fd(validadeAte(p))}</b></p>`;
    }
    const modelos = () => ehExp(p) ? MODELOS_EXP : MODELOS;
    function secExp1() {
      const pr = p.produtor_id ? I().get('produtores', p.produtor_id) : null;
      return `<section><h3><i>1</i>Empresa contratante</h3><div class="pp-g">
        ${campo('Empresa (cliente)', `<input type="text" name="cliente_nome" list="pp-cli" value="${esc(pr ? pr.nome : p.cliente_nome || '')}" placeholder="Ex.: nome da empresa de insumos" autocomplete="off">`, 'full')}
        ${campo('Dados da empresa para o PDF', `<textarea name="cliente_dados" rows="3" placeholder="CNPJ, inscrição estadual e endereço completo">${esc(p.cliente_dados || '')}</textarea>`, 'full')}
        ${campo('Contato (nome)', `<input type="text" name="contato" value="${esc(p.contato || '')}" placeholder="Quem recebe a proposta">`)}
        ${campo('Telefone (WhatsApp)', `<input type="text" name="telefone" inputmode="tel" value="${esc(p.telefone || (pr && pr.telefone) || '')}" placeholder="(34) 99999-9999">`)}
      </div></section>
      <section><h3><i>2</i>Ensaio</h3><div class="pp-g pp-g3">
        ${campo('Objetivo do trabalho', `<textarea name="objetivo" rows="2" placeholder="Ex.: Avaliar a eficácia dos produtos da empresa na região de Campo Florido - MG">${esc(p.objetivo || '')}</textarea>`, 'full')}
        ${campo('Cultura', `<input type="text" name="cultura" value="${esc(p.cultura || '')}">`)}
        ${campo('Delineamento', `<select name="delineamento">${opts(DELIN, p.delineamento)}</select>`)}
        ${campo('Repetições', `<input name="repeticoes" type="number" inputmode="numeric" min="1" step="1" value="${p.repeticoes == null ? '' : esc(p.repeticoes)}">`)}
        ${campo(`Tratamentos <small class="muted">(um por linha · ${tratLista(p).length} no total)</small>`, `<textarea name="tratamentos" rows="6" class="pp-trat" placeholder="T1 - Testemunha&#10;T2 - Produto A / Produto A&#10;T3 - Produto A / Produto B">${esc(p.tratamentos || '')}</textarea>`, 'full')}
        ${campo('Aplicações', `<input type="text" name="aplicacoes" value="${esc(p.aplicacoes || '')}" placeholder="Ex.: Aplicação 1: 0 DAA | Aplicação 2: 30 DAA">`, 'full')}
        ${campo('Avaliações (opcional)', `<input type="text" name="avaliacoes" value="${esc(p.avaliacoes || '')}" placeholder="Ex.: controle aos 15, 30 e 60 DAA; fitotoxicidade; produtividade">`, 'full')}
        ${campo('Local do ensaio', `<input type="text" name="fazendas_txt" value="${esc(p.fazendas_txt || '')}" placeholder="Ex.: Fazenda Boa Vista, Campo Florido - MG">`, 'full')}
        ${campo('Entrega do laudo', `<input type="text" name="laudo" value="${esc(p.laudo || '')}" placeholder="Ex.: até 30 dias após a última avaliação">`, 'full')}
      </div><p class="pp-ajuda">O detalhe do protocolo (delineamento, tratamentos e aplicações) entra sozinho no PDF, ao lado do item cobrado por tratamento.</p></section>`;
    }
    function montar() {
      const fz = fazDoCli(), pr = p.produtor_id ? I().get('produtores', p.produtor_id) : null;
      const sel = new Set((p.fazenda_ids || []).map(String));
      return `<div class="modal pp-modal" role="dialog" aria-modal="true" aria-labelledby="pp-t">
        <header><h2 id="pp-t">${novo ? 'Nova proposta' : 'Proposta ' + esc(p.numero || '')}</h2><button class="x" data-close aria-label="Fechar">×</button></header>
        ${travada() ? `<div class="pp-lock">Esta proposta foi aceita${p.aceita_em ? ' em ' + fd(p.aceita_em) : ''} e virou contrato. Para mudar valores, altere o contrato em Financeiro → Contratos.</div>` : ''}
        <div class="pp-ed">
          <div class="pp-form">
            <div class="pp-tipo" role="radiogroup" aria-label="Tipo de proposta">${[['Consultoria', 'Consultoria e assistência técnica', 'Mensal, por ha ou por visita'], ['Experimental', 'Experimentação (ensaio)', 'Protocolo por tratamento, laudo']].map(([v, l, d]) => `<button type="button" role="radio" data-ed="tipo" data-v="${v}" aria-checked="${(p.tipo || 'Consultoria') === v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>
            ${ehExp(p) ? secExp1() : `<section><h3><i>1</i>Cliente</h3><div class="pp-g">
              ${campo('Cliente', `<input type="text" name="cliente_nome" list="pp-cli" value="${esc(pr ? pr.nome : p.cliente_nome || '')}" placeholder="Escolha ou escreva o nome" autocomplete="off">`, 'full')}
              ${campo('Telefone (WhatsApp)', `<input type="text" name="telefone" inputmode="tel" value="${esc(p.telefone || (pr && pr.telefone) || '')}" placeholder="(16) 99999-9999">`)}
              ${campo('Área atendida (ha)', `<input name="area_ha" type="number" inputmode="decimal" step="any" min="0" value="${p.area_ha == null ? '' : esc(p.area_ha)}" placeholder="Ex.: 850">`)}
              ${fz.length ? `<div class="field full"><span>Fazendas incluídas <small class="muted">(a área soma sozinha)</small></span><div class="pp-faz">${fz.map(f => `<label class="pp-fz ${sel.has(String(f.id)) ? 'on' : ''}"><input type="checkbox" name="faz" value="${esc(f.id)}" ${sel.has(String(f.id)) ? 'checked' : ''}><span>${esc(f.nome)}</span><small class="num">${ha(areaFaz(f.id))} ha</small></label>`).join('')}</div></div>`
                : campo(p.produtor_id ? 'Fazendas' : 'Fazendas (cliente novo: escreva o nome)', `<input type="text" name="fazendas_txt" value="${esc(p.fazendas_txt || '')}" placeholder="Ex.: Fazenda Santa Rita e Sítio Boa Vista">`, 'full')}
              ${!p.produtor_id && p.cliente_nome ? `<p class="full pp-ajuda">Cliente ainda não cadastrado. Se a proposta for aceita, o app cadastra ele em Produtores.</p>` : ''}
            </div></section>`}
            <section><h3><i>${ehExp(p) ? 3 : 2}</i>${ehExp(p) ? 'Itens e valores' : 'Serviços'}</h3>
              ${campo('Título da proposta', `<input type="text" name="titulo" value="${esc(p.titulo || '')}" placeholder="${ehExp(p) ? 'Ex.: Proposta de trabalho – Corteva' : 'Ex.: Assistência técnica em cana-de-açúcar'}">`, 'full pp-tit')}
              <div class="pp-modelos"><span>Toque para incluir:</span>${modelos().map((m, k) => `<button type="button" class="chip" data-ed="mod" data-k="${k}">${svg(IC.mais)}${esc(m.descricao.replace(/\s*\(.*\)$/, ''))}</button>`).join('')}</div>
              <div class="pp-itens">${htmlItens()}</div>
              <button type="button" class="btn small" data-ed="add">${svg(IC.mais)}Adicionar outro serviço</button>
            </section>
            ${ehExp(p) ? `<section><h3><i>4</i>Pagamento</h3><div class="pp-g pp-g3">
              ${campo('Condições de pagamento', `<input type="text" name="pagamento_txt" value="${esc(p.pagamento_txt || '')}" placeholder="${esc(PAG_EXP)}">`, 'full')}
              ${campo('Forma de pagamento', `<select name="forma">${opts(['Pix', 'Boleto', 'Transferência', 'Dinheiro', 'Cheque'], p.forma)}</select>`)}
              ${campo('Desconto (%)', `<input name="desconto" type="number" inputmode="decimal" min="0" max="100" step="any" value="${p.desconto == null ? '' : esc(p.desconto)}" placeholder="0">`)}
              ${campo('Validade da proposta (dias)', `<input name="validade_dias" type="number" inputmode="numeric" min="1" value="${esc(p.validade_dias ?? 15)}">`)}
            </div></section>` : `<section><h3><i>3</i>Prazo e pagamento</h3><div class="pp-g pp-g3">
              ${campo('Prazo do contrato (meses)', `<input name="prazo_meses" type="number" inputmode="numeric" min="1" step="1" value="${esc(p.prazo_meses ?? 12)}">`)}
              ${campo('Início previsto', `<input name="inicio" type="date" value="${esc(p.inicio || '')}">`)}
              ${campo('Dia do vencimento', `<input name="dia" type="number" inputmode="numeric" min="1" max="31" value="${esc(p.dia ?? 10)}">`)}
              ${campo('Forma de pagamento', `<select name="forma">${opts(['Pix', 'Boleto', 'Transferência', 'Dinheiro', 'Cheque'], p.forma)}</select>`)}
              ${campo('Desconto (%)', `<input name="desconto" type="number" inputmode="decimal" min="0" max="100" step="any" value="${p.desconto == null ? '' : esc(p.desconto)}" placeholder="0">`)}
              ${campo('Validade da proposta (dias)', `<input name="validade_dias" type="number" inputmode="numeric" min="1" value="${esc(p.validade_dias ?? 15)}">`)}
              ${campo('Reajuste', `<input type="text" name="reajuste" value="${esc(p.reajuste || '')}" placeholder="Ex.: Reajuste anual pelo IPCA">`, 'full')}
            </div></section>`}
            <section><h3><i>${ehExp(p) ? 5 : 4}</i>Textos do PDF</h3><div class="pp-g">
              ${campo(ehExp(p) ? 'Apresentação (opcional)' : 'Apresentação', `<textarea name="apresentacao" rows="3">${esc(p.apresentacao || '')}</textarea>`, 'full')}
              ${campo('Observações e condições', `<textarea name="obs" rows="3" placeholder="Ex.: Deslocamento incluso até 80 km da sede. Produtos e mão de obra de aplicação por conta do cliente.">${esc(p.obs || '')}</textarea>`, 'full')}
              ${campo('Data da proposta', `<input name="data" type="date" value="${esc(p.data || hoje())}">`)}
              ${campo('Responsável técnico', `<input type="text" name="resp" value="${esc(p.resp || '')}" placeholder="Nome que assina">`)}
            </div></section>
          </div>
          <aside class="pp-res" aria-live="polite">${htmlResumo()}</aside>
        </div>
        <datalist id="pp-cli">${prods().map(x => `<option value="${esc(x.nome)}"></option>`).join('')}</datalist>
        <datalist id="pp-sug">${sugestoes().map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>
        <footer>
          <div class="pp-f-l">${novo ? '' : `<button class="btn danger" data-ed="del">Excluir</button><button class="btn" data-ed="dup">${svg(IC.copia)}Duplicar</button>`}</div>
          <div class="right">
            <button class="btn" data-ed="pdf">${svg(IC.pdf)}PDF</button>
            <button class="btn" data-ed="whats">${svg(IC.whats)}WhatsApp</button>
            ${!travada() && p.status !== 'Recusada' && !novo ? `<button class="btn" data-ed="recusar">Recusada</button>` : ''}
            ${!travada() && !novo ? `<button class="btn ok" data-ed="aceitar">${svg(IC.ok)}Cliente aceitou</button>` : ''}
            ${travada() ? `<button class="btn" data-ed="contrato">${svg(IC.contrato)}Ver contrato</button>` : `<button class="btn primary" data-ed="salvar">Salvar</button>`}
          </div>
        </footer></div>`;
    }
    const ler = () => {
      const f = $('.pp-form', bg); if (!f) return;
      for (const el of $$('input[name],select[name],textarea[name]', f)) {
        if (el.closest('.pp-it') || el.name === 'faz') continue;
        p[el.name] = ['area_ha', 'prazo_meses', 'dia', 'desconto', 'validade_dias', 'repeticoes'].includes(el.name) ? nn(el.value) : el.value;
      }
      const fz = $$('input[name="faz"]', f); if (fz.length) p.fazenda_ids = fz.filter(x => x.checked).map(x => x.value);
      p.itens = $$('.pp-it', f).map(r => ({ descricao: $('[name=descricao]', r).value.trim(), qtd: nn($('[name=qtd]', r).value), unidade: $('[name=unidade]', r).value, valor_unit: nn($('[name=valor_unit]', r).value), cobranca: $('[name=cobranca]', r).value }));
      const pr = acharProd(p.cliente_nome);
      p.produtor_id = pr ? pr.id : null;
    };
    const desenhar = () => { const sc = $('.pp-form', bg)?.scrollTop || 0, ms = $('.pp-modal', bg)?.scrollTop || 0; bg.innerHTML = montar(); const f = $('.pp-form', bg); if (f) f.scrollTop = sc; const m = $('.pp-modal', bg); if (m) m.scrollTop = ms; if (travada()) for (const el of $$('.pp-form input,.pp-form select,.pp-form textarea,.pp-form button', bg)) el.disabled = true; };
    const atualizaResumo = () => { const t = totais(p); $$('.pp-it', bg).forEach((r, k) => { const i = p.itens[k]; if (!i) return; $('.pp-it-t b', r).textContent = R$(t.sub(i)); $('.pp-it-t small', r).textContent = i.cobranca === 'Mensal' ? 'por mês' : 'uma vez'; $('.pp-it-v span', r).textContent = `Valor por ${i.unidade || 'unid.'} (R$)`; }); $('.pp-res', bg).innerHTML = htmlResumo(); };
    const areaDasFaz = () => { const a = (p.fazenda_ids || []).reduce((s, id) => s + areaFaz(id), 0); return a ? Math.round(a * 10) / 10 : null; };
    desenhar(); document.body.appendChild(bg);

    bg.addEventListener('input', e => {
      if (!e.target.name) return;
      const antes = p.produtor_id;
      ler();
      if (e.target.name === 'cliente_nome' && (antes || null) !== (p.produtor_id || null)) {
        const pr = p.produtor_id && I().get('produtores', p.produtor_id);
        p.fazenda_ids = []; if (pr && pr.telefone && !p.telefone) p.telefone = pr.telefone;
        desenhar(); const i = $('[name=cliente_nome]', bg); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return;
      }
      if (e.target.name === 'descricao') { // serviço conhecido: preenche unidade, cobrança e último preço
        const r = e.target.closest('.pp-it'), k = +r.dataset.k, i = p.itens[k], m = [...MODELOS, ...MODELOS_EXP].find(x => norm(x.descricao) === norm(i.descricao)), u = precos.get(norm(i.descricao));
        if ((m || u) && !n(i.valor_unit)) { Object.assign(i, { unidade: (u || m).unidade, cobranca: (u || m).cobranca }, u ? { valor_unit: u.valor_unit } : {}); if (i.unidade === 'ha' && p.area_ha && (!i.qtd || i.qtd === 1)) i.qtd = p.area_ha; if (i.unidade === 'tratamento' && tratLista(p).length && (!i.qtd || i.qtd === 1)) i.qtd = tratLista(p).length; $('[name=unidade]', r).value = i.unidade; $('[name=cobranca]', r).value = i.cobranca; $('[name=qtd]', r).value = i.qtd ?? ''; if (u) $('[name=valor_unit]', r).value = i.valor_unit; }
      }
      if (e.target.name === 'tratamentos') { // itens por tratamento acompanham o número de tratamentos
        const nt = tratLista(p).length, ant = p._ntAnt;
        $$('.pp-it', bg).forEach((r, k) => { const i = p.itens[k]; if (i.unidade === 'tratamento' && nt && (!i.qtd || i.qtd === ant || ant == null)) { i.qtd = nt; $('[name=qtd]', r).value = nt; } });
        p._ntAnt = nt; const lb = e.target.closest('label'); if (lb) { const sm = $('span small', lb); if (sm) sm.textContent = `(um por linha · ${nt} no total)`; }
      }
      if (e.target.name === 'area_ha') { // serviços por ha acompanham a área
        $$('.pp-it', bg).forEach((r, k) => { const i = p.itens[k]; if (i.unidade === 'ha' && p.area_ha && (!i.qtd || i.qtd === p._areaAnt || i.qtd === 1)) { i.qtd = p.area_ha; $('[name=qtd]', r).value = p.area_ha; } });
        p._areaAnt = p.area_ha;
      }
      atualizaResumo();
    });
    bg.addEventListener('change', e => {
      if (e.target.name === 'faz') { ler(); const ant = p.area_ha; p.area_ha = areaDasFaz(); for (const i of p.itens) if (i.unidade === 'ha' && (!i.qtd || i.qtd === ant || i.qtd === 1)) i.qtd = p.area_ha; desenhar(); }
      else if (e.target.name === 'unidade') { ler(); const r = e.target.closest('.pp-it'), i = p.itens[+r.dataset.k]; if (i.unidade === 'ha' && p.area_ha && (!i.qtd || i.qtd === 1)) { i.qtd = p.area_ha; $('[name=qtd]', r).value = p.area_ha; } atualizaResumo(); }
    });
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) { bg.remove(); return; }
      const b = e.target.closest('[data-ed]'); if (!b) return;
      const a = b.dataset.ed;
      if (!travada()) ler();
      if (a === 'add') { p.itens.push({ descricao: '', qtd: 1, unidade: 'mês', valor_unit: null, cobranca: 'Mensal' }); desenhar(); const l = $$('.pp-it [name=descricao]', bg).pop(); if (l) l.focus(); return; }
      if (a === 'rm') { p.itens.splice(+b.dataset.k, 1); if (!p.itens.length) p.itens.push({ descricao: '', qtd: 1, unidade: 'mês', valor_unit: null, cobranca: 'Mensal' }); desenhar(); return; }
      if (a === 'tipo') { if (b.dataset.v === (p.tipo || 'Consultoria')) return; if (b.dataset.v === 'Experimental') virarExp(p); else virarCons(p); p._ntAnt = tratLista(p).length; desenhar(); return; }
      if (a === 'mod') {
        const m = modelos()[+b.dataset.k], u = precos.get(norm(m.descricao));
        const it = { descricao: m.descricao, unidade: (u || m).unidade, cobranca: (u || m).cobranca, qtd: m.unidade === 'ha' ? (p.area_ha || null) : m.unidade === 'tratamento' ? (tratLista(p).length || null) : (m.qtd || 1), valor_unit: u ? u.valor_unit : null };
        const vazio = p.itens.findIndex(i => !i.descricao && !n(i.valor_unit));
        if (vazio >= 0) p.itens[vazio] = it; else p.itens.push(it);
        desenhar(); const r = $$('.pp-it', bg)[vazio >= 0 ? vazio : p.itens.length - 1]; if (r) { const v = $('[name=valor_unit]', r); if (!it.valor_unit) v.focus(); r.classList.add('pp-novo'); }
        return;
      }
      if (a === 'del') { if (!confirm('Excluir esta proposta?')) return; await I().Store.remove('contas', rec.id).then(() => { I().toast('Proposta excluída.'); bg.remove(); }).catch(() => {}); return; }
      if (a === 'contrato') { bg.remove(); if (window.Financeiro) window.Financeiro.abrir('contratos'); return; }
      if (a === 'dup') { const c = Object.assign(JSON.parse(JSON.stringify(p)), { id: undefined, numero: undefined, status: 'Rascunho', data: hoje(), enviada_em: null, aceita_em: null, recusada_em: null, motivo: null, contrato_id: null }); delete c.id; delete c.numero; bg.remove(); editor(null, c); I().toast('Cópia criada. Ajuste e salve.'); return; }
      // As demais ações salvam antes
      const salvo = await salvar(); if (!salvo) return;
      if (a === 'salvar') { bg.remove(); I().toast(novo ? 'Proposta ' + salvo.numero + ' salva. Gere o PDF ou envie pelo WhatsApp.' : 'Proposta salva.'); return; }
      if (a === 'pdf') { await pdf(salvo); await marcarEnviada(salvo, 'pdf'); return; }
      if (a === 'whats') { whats(salvo); return; }
      if (a === 'recusar') { const mot = prompt('Motivo da recusa (opcional). Ex.: preço, já tem consultor, adiou para a próxima safra:', p.motivo || ''); if (mot === null) return; await I().Store.save('contas', Object.assign({}, salvo, { status: 'Recusada', recusada_em: hoje(), motivo: mot || null })); bg.remove(); I().toast('Proposta marcada como recusada.'); return; }
      if (a === 'aceitar') { bg.remove(); aceitar(salvo); return; }
    });
    async function salvar() {
      if (travada()) return I().get('contas', p.id) || p;
      if (!p.cliente_nome || !p.cliente_nome.trim()) { I().toast('Escreva o nome do cliente.'); $('[name=cliente_nome]', bg)?.focus(); return null; }
      const its = p.itens.filter(i => i.descricao || n(i.valor_unit));
      if (!its.length) { I().toast('Inclua pelo menos um serviço.'); return null; }
      if (its.some(i => !i.descricao)) { I().toast('Escreva o nome de cada serviço.'); return null; }
      const o = Object.assign({}, rec || {}, p, { kind: 'proposta', id: p.id || I().newId(), itens: its, numero: p.numero || proxNumero(p.data), status: p.status || 'Rascunho' });
      if (p.produtor_id) o.cliente_nome = (I().get('produtores', p.produtor_id) || {}).nome || p.cliente_nome;
      delete o._areaAnt; delete o._ntAnt;
      try { await I().Store.save('contas', o); } catch (er) { return null; }
      Object.assign(p, { id: o.id, numero: o.numero }); rec = o;
      return o;
    }
  }
  async function marcarEnviada(p, como) {
    const x = I().get('contas', p.id) || p;
    if ((x.status || 'Rascunho') === 'Rascunho') {
      await I().Store.save('contas', Object.assign({}, x, { status: 'Enviada', enviada_em: hoje(), enviada_por: como }));
      I().toast(`Proposta ${x.numero} marcada como enviada.`);
    }
  }

  // ---------- Aceite: vira contrato ----------
  function aceitar(p) {
    const t = totais(p), pr = cliente(p);
    const ini = p.inicio && p.inicio >= hoje().slice(0, 8) + '01' ? p.inicio : hoje();
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal pp-ac" role="dialog" aria-modal="true" aria-labelledby="pp-ac-t"><header><h2 id="pp-ac-t">Cliente aceitou a proposta ${esc(p.numero)}</h2><button class="x" data-close aria-label="Fechar">×</button></header>
      <form novalidate>
        <div class="full pp-ac-r"><span class="pp-ac-i">${svg(IC.ok)}</span><p><b>${esc(nomeCli(p))}</b><br>${ehExp(p) && !t.mensal ? `Valor do ensaio: ${R$(t.unica)}` : `${t.mensal ? `${R$(t.mensal)} por mês durante ${t.prazo} meses` : 'Sem valor mensal'}${t.unica ? ` · ${R$(t.unica)} em valores únicos` : ''}`}</p></div>
        ${!pr ? `<p class="full pp-ajuda">"${esc(p.cliente_nome)}" ainda não está em Produtores. O app vai cadastrar com o nome e o telefone da proposta.</p>` : ''}
        ${t.mensal ? `<label class="field"><span>Início do contrato</span><input type="date" name="inicio" value="${esc(ini)}"></label>
        <label class="field"><span>Dia do vencimento</span><input type="number" name="dia" min="1" max="31" value="${esc(p.dia || 10)}"></label>
        <p class="full pp-ajuda">O contrato vai para Financeiro → Contratos e o app passa a criar sozinho a cobrança de cada mês em Contas a receber.</p>` : ''}
        ${t.unica ? `<label class="field"><span>Parcelas</span><select name="parcelas">${ehExp(p) ? `<option value="laudo" selected>50% assinatura + 50% laudo</option>` : ''}${[1, 2, 3, 4, 5, 6].map(k => `<option value="${k}">${k === 1 ? 'À vista' : k + 'x de ' + R$(t.unica / k)}</option>`).join('')}</select></label>
        <label class="field"><span>${ehExp(p) ? 'Vencimento (assinatura)' : 'Vencimento dos valores únicos'}</span><input type="date" name="venc_unica" value="${esc(somaDias(hoje(), ehExp(p) ? 7 : 15))}"></label>
        ${ehExp(p) ? `<label class="field pp-laudo"><span>Previsão de entrega do laudo</span><input type="date" name="venc_laudo" value="${esc(somaDias(hoje(), 180))}"></label><p class="full pp-ajuda">As duas metades entram em Contas a receber. Se a data do laudo mudar, é só ajustar a conta lá.</p>` : ''}` : ''}
      </form>
      <footer><div class="right"><button class="btn" data-close>Cancelar</button><button class="btn primary" data-ok>${t.mensal ? 'Criar contrato' : 'Lançar a receber'}</button></div></footer></div>`;
    document.body.appendChild(bg);
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) return bg.remove();
      if (!e.target.closest('[data-ok]')) return;
      const f = $('form', bg).elements, b = e.target.closest('[data-ok]'); b.disabled = true;
      try {
        let pid = p.produtor_id;
        if (!pid || !I().get('produtores', pid)) { const np = { id: I().newId(), nome: p.cliente_nome.trim(), telefone: p.telefone || null, obs: (ehExp(p) ? 'Empresa de experimentação. ' + (p.cliente_dados || '') + ' ' : '') + 'Cadastrado pela proposta ' + p.numero }; await I().Store.save('produtores', np); pid = np.id; }
        let ctrId = null;
        if (t.mensal) {
          const inicio = f.inicio.value || hoje(), dia = Math.min(31, Math.max(1, Math.round(n(f.dia.value) || 10)));
          const k = { id: I().newId(), kind: 'contrato', produtor_id: pid, fazenda_id: (p.fazenda_ids || [])[0] || null, descricao: p.titulo || 'Honorários de consultoria', valor: Math.round(t.mensal * 100) / 100, dia, inicio, fim: somaDias(somaMeses(inicio, t.prazo), -1), forma: p.forma || null, obs: 'Gerado da proposta Nº ' + p.numero + (p.reajuste ? '. ' + p.reajuste : ''), status: 'Ativo', gerar_desde: inicio.slice(0, 7), proposta_id: p.id };
          await I().Store.save('contas', k); ctrId = k.id;
        }
        if (t.unica) {
          const lau = f.parcelas.value === 'laudo', pc = lau ? 2 : Math.max(1, n(f.parcelas.value) || 1), v0 = f.venc_unica.value || hoje(), parte = Math.round(t.unica / pc * 100) / 100;
          const cat = ehExp(p) ? 'Experimentação / ensaios' : 'Honorários de consultoria', rot = i => lau ? (i ? '50% na entrega do laudo' : '50% na assinatura') : 'valores únicos';
          const venc = i => lau ? (i ? (f.venc_laudo.value || somaDias(v0, 180)) : v0) : somaMeses(v0, i);
          if (lau || ehExp(p)) for (let i = 0; i < pc; i++) await I().Store.save('contas', { id: I().newId(), tipo: 'Receber', categoria: cat, descricao: (p.titulo || 'Ensaio') + ' — proposta ' + p.numero + ' (' + rot(i) + ')', valor: i === pc - 1 ? Math.round((t.unica - parte * (pc - 1)) * 100) / 100 : parte, vencimento: venc(i), produtor_id: pid, fazenda_id: null, forma: p.forma || null, parcela: pc > 1 ? (i + 1) + '/' + pc : null, proposta_id: p.id });
          else for (let i = 0; i < pc; i++) await I().Store.save('contas', { id: I().newId(), tipo: 'Receber', categoria: 'Honorários de consultoria', descricao: (p.titulo || 'Serviços') + ' — proposta ' + p.numero + ' (valores únicos)', valor: i === pc - 1 ? Math.round((t.unica - parte * (pc - 1)) * 100) / 100 : parte, vencimento: somaMeses(v0, i), produtor_id: pid, fazenda_id: (p.fazenda_ids || [])[0] || null, forma: p.forma || null, parcela: pc > 1 ? (i + 1) + '/' + pc : null, proposta_id: p.id });
        }
        await I().Store.save('contas', Object.assign({}, I().get('contas', p.id) || p, { status: 'Aceita', aceita_em: hoje(), produtor_id: pid, contrato_id: ctrId }));
        bg.remove();
        I().toast(ctrId ? 'Pronto! Contrato criado em Financeiro → Contratos.' : 'Pronto! Valores lançados em Contas a receber.');
      } catch (er) { console.warn(er); b.disabled = false; }
    });
  }

  // ---------- WhatsApp ----------
  function whats(p) {
    const t = totais(p), soc = I().conf('sociedade') || {};
    const L = ehExp(p) ? [`Olá${p.contato ? ', ' + p.contato.split(' ')[0] : ''}! Segue a nossa proposta de trabalho Nº ${p.numero} para ${nomeCli(p)}.`, p.objetivo ? 'Objetivo: ' + p.objetivo : '', `Ensaio em ${delinCurto(p.delineamento)}, ${tratLista(p).length} tratamentos${n(p.repeticoes) ? ' e ' + Math.round(n(p.repeticoes)) + ' repetições' : ''}.`, ''].filter((x, i, a) => x || i === a.length - 1)
      : [`Olá${nomeCli(p) ? ', ' + nomeCli(p).split(' ')[0] : ''}! Segue a nossa proposta Nº ${p.numero} — ${p.titulo || 'assistência técnica'}.`, ''];
    for (const i of t.its) L.push(`• ${ehExp(p) ? dec(i.qtd) + ' ' + i.unidade + (n(i.qtd) > 1 ? 's' : '') + ' — ' : ''}${i.descricao}: ${R$(t.sub(i) * (1 - n(p.desconto) / 100))}${i.cobranca === 'Mensal' ? '/mês' : ''}`);
    L.push('');
    if (t.mensal) L.push(`Mensal: ${R$(t.mensal)} por ${t.prazo} meses`);
    if (t.unica && !ehExp(p)) L.push(`Valores únicos: ${R$(t.unica)}`);
    L.push(`*${ehExp(p) ? 'Valor total' : 'Investimento total'}: ${R$(t.total)}*`, ...(ehExp(p) && p.pagamento_txt ? ['Pagamento: ' + p.pagamento_txt] : []), `Validade: até ${fd(validadeAte(p))}`, '', 'O PDF completo vai em seguida. Fico à disposição!', '— ' + [p.resp || soc.resp_tecnico, soc.nome || 'InovaAgro'].filter(Boolean).join(' · '));
    const fone = (p.telefone || (cliente(p) || {}).telefone || '').replace(/\D/g, '').replace(/^0+/, '');
    const a = document.createElement('a'); a.href = 'https://wa.me/' + (fone && fone.length <= 11 ? '55' + fone : fone) + '?text=' + encodeURIComponent(L.join('\n')); a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    marcarEnviada(p, 'whatsapp');
  }

  // ---------- PDF ----------
  async function pdf(p) {
    try { await I().loadLib('jspdf'); await I().loadLib('autotable'); } catch (e) { I().toast('Não foi possível carregar o gerador de PDF. Verifique a internet.'); return; }
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const VERDE = [79, 122, 58], VERDE2 = [135, 180, 75], CLARO = [241, 246, 236], TINTA = [32, 30, 30], CINZA = [110, 110, 104], LINHA = [226, 228, 220], W = 210, M = 16;
    const SOC = I().conf('sociedade') || {}, t = totais(p), fz = fazendasDe(p), f = 1 - Math.min(100, Math.max(0, n(p.desconto))) / 100;
    // Cabeçalho
    doc.setFillColor(...VERDE); doc.rect(0, 0, W, 3, 'F');
    const lg = I().imgDataUrl('.login-logo.logo-claro');
    if (lg) doc.addImage(lg.url, 'PNG', M, 11, 42, 42 * lg.h / lg.w); else { doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...VERDE); doc.text('InovaAgro', M, 20); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...VERDE); doc.text(ehExp(p) ? 'PROPOSTA DE TRABALHO' : 'PROPOSTA COMERCIAL', W - M, 15, { align: 'right' });
    doc.setFontSize(17); doc.setTextColor(...TINTA); doc.text('Nº ' + (p.numero || ''), W - M, 22.5, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text(fd(p.data) + ' · válida até ' + fd(validadeAte(p)), W - M, 27.5, { align: 'right' });
    let y = 40;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.setTextColor(...TINTA);
    const tl = doc.splitTextToSize(p.titulo || (ehExp(p) ? 'Proposta de trabalho – ' + nomeCli(p) : 'Proposta de prestação de serviços'), W - 2 * M); doc.text(tl, M, y); y += tl.length * 7.5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...CINZA); doc.text(ehExp(p) ? 'Experimentação agrícola' + (p.cultura ? ' · ' + p.cultura : '') : 'Proposta de prestação de serviços técnicos', M, y - 1.5); y += 5;
    // Para / De
    const CW = (W - 2 * M - 6) / 2;
    const cx = [['PARA', ehExp(p) ? [nomeCli(p), ...String(p.cliente_dados || '').split('\n').map(x => x.trim()).filter(Boolean), [p.contato && 'A/C ' + p.contato, p.telefone].filter(Boolean).join(' · ')].filter(Boolean) : [nomeCli(p), fz.length ? [...new Set(fz.map(x => x.nome))].join(', ') : p.fazendas_txt, t.area ? ha(t.area) + ' ha atendidos' : '', p.telefone || (cliente(p) || {}).telefone].filter(Boolean)],
      ['DE', [SOC.nome || 'InovaAgro Consultoria Agrícola', [SOC.cnpj && 'CNPJ ' + SOC.cnpj, SOC.ie && 'IE ' + SOC.ie].filter(Boolean).join(' · '), [SOC.endereco, SOC.cidade].filter(Boolean).join(' · '), [SOC.telefone, SOC.email].filter(Boolean).join(' · '), (p.resp || SOC.resp_tecnico) ? 'Resp. técnico: ' + (p.resp || SOC.resp_tecnico) + (SOC.crea ? ' · ' + SOC.crea : '') : ''].filter(Boolean)]];
    const hBox = Math.max(...cx.map(([, l]) => l.reduce((a, s, i) => a + doc.splitTextToSize(s, CW - 10).length * (i ? 4.3 : 5), 0))) + 13;
    cx.forEach(([rot, l], k) => {
      const x = M + k * (CW + 6);
      doc.setFillColor(...(k ? [248, 248, 246] : CLARO)); doc.roundedRect(x, y, CW, hBox, 2.5, 2.5, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(...VERDE); doc.setCharSpace(0.5); doc.text(rot, x + 5, y + 6.5); doc.setCharSpace(0);
      let yy = y + 12;
      l.forEach((s, i) => { doc.setFont('helvetica', i ? 'normal' : 'bold'); doc.setFontSize(i ? 8.5 : 10.5); doc.setTextColor(...(i ? CINZA : TINTA)); const ln = doc.splitTextToSize(s, CW - 10); doc.text(ln, x + 5, yy); yy += ln.length * (i ? 4.3 : 5); });
    });
    y += hBox + 8;
    const tit = s => { if (y > 262) { doc.addPage(); y = 20; } doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(...TINTA); doc.text(s, M, y); doc.setDrawColor(...VERDE2); doc.setLineWidth(0.6); doc.line(M, y + 2, M + 12, y + 2); y += 7.5; };
    const par = (s, tam = 9.5) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(tam); doc.setTextColor(...TINTA); const ln = doc.splitTextToSize(s, W - 2 * M); doc.setLineHeightFactor(1.45); doc.text(ln, M, y); doc.setLineHeightFactor(1.15); y += ln.length * (tam * 0.515) + 6; };
    if (ehExp(p) && p.objetivo) { tit('Objetivo do trabalho'); par(p.objetivo); }
    if (p.apresentacao) { tit('Apresentação'); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA); const ln = doc.splitTextToSize(p.apresentacao, W - 2 * M); doc.setLineHeightFactor(1.45); doc.text(ln, M, y); doc.setLineHeightFactor(1.15); y += ln.length * 4.9 + 6; }
    // Escopo
    tit(ehExp(p) ? 'Protocolo e valores' : 'Escopo e valores');
    const un = i => (i.unidade || '').replace('unid.', 'unid.');
    const pl = (q, u) => u + (n(q) > 1 && /[aeiouo]$/.test(u) ? 's' : '');
    if (ehExp(p)) {
      let det = false;
      doc.autoTable({ startY: y, margin: { left: M, right: M }, head: [['Qtd.', 'Produto / serviço', 'Detalhe do item', 'Valor', 'Total']],
        body: t.its.map(i => [dec(i.qtd, n(i.qtd) % 1 ? 1 : 0) + '\n' + pl(i.qtd, un(i)), i.descricao, i.detalhe || (i.unidade === 'tratamento' && !det ? (det = true, detalheEnsaio(p)) : ''), R$(i.valor_unit) + '\npor ' + un(i), R$(t.sub(i) * f)]),
        theme: 'plain', headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold', fontSize: 8.5, cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 } },
        styles: { fontSize: 8.6, textColor: TINTA, cellPadding: { top: 3, bottom: 3, left: 3, right: 3 }, lineColor: LINHA, lineWidth: { bottom: 0.2 }, valign: 'top' },
        columnStyles: { 0: { cellWidth: 25, halign: 'center' }, 1: { cellWidth: 38, fontStyle: 'bold' }, 2: { cellWidth: 'auto', fontSize: 8.2 }, 3: { halign: 'right', cellWidth: 28 }, 4: { halign: 'right', fontStyle: 'bold', cellWidth: 28 } } });
    } else doc.autoTable({ startY: y, margin: { left: M, right: M }, head: [['Serviço', 'Qtd.', 'Valor unitário', 'Cobrança', 'Total']],
      body: t.its.map(i => [i.descricao, dec(i.qtd, n(i.qtd) % 1 ? 1 : 0) + ' ' + un(i), R$(i.valor_unit) + ' / ' + un(i), i.cobranca === 'Mensal' ? 'Mensal' : 'Única vez', R$(t.sub(i) * f) + (i.cobranca === 'Mensal' ? ' /mês' : '')]),
      theme: 'plain', headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold', fontSize: 8.5, cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 } },
      styles: { fontSize: 8.8, textColor: TINTA, cellPadding: { top: 3, bottom: 3, left: 3, right: 3 }, lineColor: LINHA, lineWidth: { bottom: 0.2 } },
      columnStyles: { 0: { cellWidth: 'auto' }, 1: { halign: 'right', cellWidth: 24 }, 2: { halign: 'right', cellWidth: 32 }, 3: { cellWidth: 22, textColor: CINZA }, 4: { halign: 'right', fontStyle: 'bold', cellWidth: 32 } } });
    y = doc.lastAutoTable.finalY + 5;
    // Caixa do investimento
    const linhas = ehExp(p) ? [['Total', R$(t.mensal * (t.mensal ? t.prazo : 0) + t.unica + t.descV)], t.descV > 0.004 && ['Desconto aplicado (' + dec(n(p.desconto), n(p.desconto) % 1 ? 1 : 0) + '%)', '- ' + R$(t.descV)]].filter(Boolean) : [t.mensal && ['Valor mensal', R$(t.mensal) + ' × ' + t.prazo + ' meses'], t.unica && ['Valores únicos', R$(t.unica)], t.descV > 0.004 && ['Desconto aplicado (' + dec(n(p.desconto), n(p.desconto) % 1 ? 1 : 0) + '%)', '- ' + R$(t.descV)]].filter(Boolean);
    const hI = 21 + linhas.length * 5.5;
    if (y + hI > 280) { doc.addPage(); y = 20; }
    const xI = W - M - 92;
    doc.setFillColor(...CLARO); doc.roundedRect(xI, y, 92, hI, 2.5, 2.5, 'F'); doc.setFillColor(...VERDE); doc.rect(xI, y, 1.4, hI, 'F');
    let yi = y + 7;
    doc.setFontSize(8.8);
    for (const [a, b] of linhas) { doc.setFont('helvetica', 'normal'); doc.setTextColor(...CINZA); doc.text(a, xI + 6, yi); doc.setTextColor(...TINTA); doc.text(b, W - M - 5, yi, { align: 'right' }); yi += 5.5; }
    doc.setDrawColor(...LINHA); doc.setLineWidth(0.3); doc.line(xI + 6, yi - 2, W - M - 5, yi - 2);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...VERDE); doc.text(ehExp(p) ? 'VALOR LÍQUIDO' : 'INVESTIMENTO TOTAL', xI + 6, yi + 4); doc.setFontSize(15); doc.setTextColor(...TINTA); doc.text(R$(t.total), W - M - 5, yi + 5, { align: 'right' });
    if (t.haMes) { doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.text('equivale a ' + R$(t.haMes) + ' por hectare ao mês', W - M - 5, yi + 10, { align: 'right' }); }
    // O que está incluído (à esquerda da caixa)
    const condExp = ehExp(p) ? [p.fazendas_txt && ['Local', p.fazendas_txt], ['Delineamento', delinCurto(p.delineamento).replace(/^./, c => c.toUpperCase()) + ', ' + tratLista(p).length + ' tratamentos' + (n(p.repeticoes) ? ' e ' + Math.round(n(p.repeticoes)) + ' repetições' : '')], ['Pagamento', (p.pagamento_txt || PAG_EXP) + (p.forma ? ' Forma: ' + p.forma + '.' : '')], p.laudo && ['Entrega', p.laudo], ['Validade', 'até ' + fd(validadeAte(p))]].filter(Boolean) : null;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...TINTA); doc.text(ehExp(p) ? 'Condições' : 'Como funciona', M, y + 5);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...CINZA);
    const como = ehExp(p) ? condExp.map(([k, v]) => k + ': ' + v) : [t.mensal ? 'Cobrança mensal' + (p.dia ? ', todo dia ' + p.dia : '') + (p.forma ? ', por ' + p.forma.toLowerCase() : '') + '.' : null, t.unica ? 'Valores únicos cobrados na execução do serviço.' : null, 'Relatórios e recomendações enviados pelo aplicativo INOVAAGRO.'].filter(Boolean);
    let yc = y + 10.5; for (const s of como) { const ln = doc.splitTextToSize(s, xI - M - 10); doc.setFillColor(...VERDE2); doc.circle(M + 1.2, yc - 1.1, 0.8, 'F'); doc.text(ln, M + 4, yc); yc += ln.length * 4.2 + 1.2; }
    y = Math.max(y + hI, yc) + 7;
    if (ehExp(p)) { // experimental: as condições já foram ao lado do valor; aqui só observações, local/data e assinaturas
      if (p.obs) { if (y + 50 > 282) { doc.addPage(); y = 22; } tit('Observações'); par(p.obs, 9); }
      if (y + 27 > 284) { doc.addPage(); y = 30; }
    } else {
    // Condições (com as assinaturas): se não couberem juntas, vão inteiras para a página seguinte
    if (y + (ehExp(p) ? 64 : 58) + (p.obs ? doc.splitTextToSize(p.obs, W - 2 * M - 32).length * 4 : 0) > 282) { doc.addPage(); y = 22; }
    tit('Condições');
    const cond = [['Vigência', t.mensal ? t.prazo + ' meses' + (p.inicio ? ', a partir de ' + fd(p.inicio) : '') : 'Conforme execução dos serviços'], ['Pagamento', [p.forma, t.mensal && p.dia ? 'vencimento todo dia ' + p.dia : ''].filter(Boolean).join(', ') || '—'], p.reajuste && ['Reajuste', p.reajuste], ['Validade', 'Esta proposta vale até ' + fd(validadeAte(p))], p.obs && ['Observações', p.obs]].filter(Boolean);
    doc.autoTable({ startY: y, margin: { left: M, right: M }, body: cond, theme: 'plain', styles: { fontSize: 9, textColor: TINTA, cellPadding: { top: 1.3, bottom: 1.3, left: 0, right: 2 } }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30, textColor: CINZA } } });
    y = doc.lastAutoTable.finalY + 7;
    }
    // Local e data por extenso
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...TINTA);
    doc.text([String(SOC.cidade || '').split(/[\/-]/)[0].trim(), extenso(p.data)].filter(Boolean).join(', ') + '.', W - M, y, { align: 'right' });
    y += 15;
    // Assinaturas
    if (y > 272) { doc.addPage(); y = 40; }
    const SW = (W - 2 * M - 20) / 2;
    doc.setDrawColor(150); doc.setLineWidth(0.3); doc.line(M, y, M + SW, y); doc.line(M + SW + 20, y, W - M, y);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.8); doc.setTextColor(...TINTA);
    doc.text(p.resp || SOC.resp_tecnico || 'Responsável técnico', M, y + 4.5); doc.text(nomeCli(p), M + SW + 20, y + 4.5);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.8); doc.setTextColor(...CINZA);
    doc.text([SOC.crea, SOC.nome || 'InovaAgro'].filter(Boolean).join(' · '), M, y + 8.5); doc.text('De acordo em ____/____/________', M + SW + 20, y + 8.5);
    // Rodapé
    const np = doc.getNumberOfPages();
    for (let i = 1; i <= np; i++) { doc.setPage(i); doc.setDrawColor(...LINHA); doc.setLineWidth(0.3); doc.line(M, 285, W - M, 285); doc.setFontSize(7); doc.setTextColor(150); doc.text([SOC.nome || 'InovaAgro Consultoria Agrícola', SOC.site, SOC.telefone].filter(Boolean).join(' · '), M, 289.5); doc.text('Proposta ' + (p.numero || '') + ' · ' + i + '/' + np, W - M, 289.5, { align: 'right' }); }
    doc.save(('proposta-' + (p.numero || '') + '-' + nomeCli(p)).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').toLowerCase() + '.pdf');
  }

  // ---------- Avisos (Notificações): validade acabando ----------
  function avisos() {
    if (!window.INOVA || !S().data.contas || !souAdmin()) return [];
    const out = [];
    for (const p of props()) {
      if ((p.status || 'Rascunho') !== 'Enviada') continue;
      const ate = validadeAte(p), dias = Math.round((new Date(ate + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 864e5);
      if (dias <= 3 && dias >= -7) out.push({ id: 'prop-' + p.id + '-' + (dias < 0 ? 'v' : dias), tipo: 'atividades', data: hoje(), cor: dias < 0 ? '#d03b3b' : '#ec835a', t: dias < 0 ? `Proposta ${p.numero} venceu sem resposta: ${nomeCli(p)}` : `Proposta ${p.numero} vence ${dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : 'em ' + dias + ' dias'}: ${nomeCli(p)}`, d: 'Ligue para o cliente ou renove a validade · ' + R$(totais(p).total), go: 'prop:' + p.id });
    }
    return out;
  }
  function abrir(id) {
    const p = id && I().get('contas', id);
    if (location.hash === '#campo') { celular(); if (p) setTimeout(() => editor(p), 50); return; }
    if (location.hash !== '#propostas') location.hash = 'propostas'; else render();
    if (p) setTimeout(() => editor(p), 80);
  }

  // ---------- No celular (modo campo): mesma tela em tela cheia ----------
  let cel = null, celPai = null;
  function celular() {
    view(); const sec = root; if (!sec) return;
    if (!cel) { cel = document.createElement('div'); cel.className = 'fin-cel pp-cel'; document.body.appendChild(cel); cel.addEventListener('click', e => { if (e.target.closest('[data-pp-fechar]')) fecharCelular(); }); }
    cel.innerHTML = `<header class="fin-cel-h"><button class="icon-btn" data-pp-fechar aria-label="Voltar">${svg(IC.voltar)}</button><h1>Propostas</h1><span></span></header>`;
    celPai = sec.parentNode; cel.appendChild(sec); sec.hidden = false; cel.hidden = false;
    document.body.classList.add('fin-cel-on'); render();
  }
  function fecharCelular() {
    if (root && celPai) { root.hidden = true; celPai.appendChild(root); }
    if (cel) cel.hidden = true; document.body.classList.remove('fin-cel-on');
  }

  if (window.INOVA) {
    I().VIEWS.propostas = view;
    document.addEventListener('inova:dados', () => { if (ativo() && !document.querySelector('.pp-bg')) render(); });
  }
  return { view, avisos, abrir, celular, fecharCelular, pdf, totais, situacao };
})();
