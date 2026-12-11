/* INOVAAGRO — gestão agrícola. Dados base importados do SIMA + alterações salvas (Supabase, nuvem do Claude ou navegador).
   Telas: Painel, Mapa, cadastros, Monitoramentos, Ordens, Relatórios (PDF/Excel) e Equipe (usuários e permissões). */
(function () {
  'use strict';

  // ---------- Configuração dos cadastros ----------
  const CULTURAS = ['Soja', 'Milho', 'Milho safrinha', 'Sorgo', 'Feijão', 'Algodão', 'Cana-de-açúcar', 'Café', 'Trigo', 'Pastagem', 'Pousio', 'Outra'];
  const STATUS = ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'];
  const STATUS_CLS = { 'Planejada': 'info', 'Em andamento': 'warn', 'Concluída': 'ok', 'Cancelada': '' };
  const NIVEL_CLS = { 'Baixo': 'ok', 'Médio': 'warn', 'Alto': 'bad' };
  const KINDS_BASE = ['produtores', 'fazendas', 'talhoes', 'safras', 'monitoramentos', 'ordens'];
  const KINDS_NOVOS = ['insumos', 'maquinas', 'aplicadores', 'depositos', 'silobolsas', 'avancos', 'controles', 'armadilhas', 'pluviometros', 'chuvas', 'etiquetas', 'config', 'tipos_trabalho'];
  const KINDS_FIN = ['veiculos', 'despesas', 'contas']; // módulo financeiro (src/financeiro.js)
  const KINDS_AGENDA = ['agenda']; // agenda da equipe (src/agenda.js)
  const KINDS_VIGOR = ['vigor']; // vigor dos talhões por satélite (src/vigor.js)
  const KINDS = [...KINDS_BASE, ...KINDS_NOVOS, ...KINDS_FIN, ...KINDS_AGENDA, ...KINDS_VIGOR];
  const NOME = { produtores: 'produtor', fazendas: 'fazenda', talhoes: 'talhão', safras: 'plantio', monitoramentos: 'monitoramento', ordens: 'ordem de trabalho',
    insumos: 'insumo', maquinas: 'máquina', aplicadores: 'aplicador', depositos: 'depósito', silobolsas: 'silobolsa', avancos: 'avanço', controles: 'controle', armadilhas: 'armadilha', pluviometros: 'pluviômetro', chuvas: 'registro de chuva', etiquetas: 'etiqueta', config: 'cadastro', tipos_trabalho: 'tipo de trabalho' };
  const NOVA = { ordens: 1, fazendas: 1, safras: 0, tipos_trabalho: 0, maquinas: 1, silobolsas: 1, armadilhas: 1, etiquetas: 1 };
  const EPOCAS = ['Safra', 'Safrinha', 'Inverno', 'Cana planta', 'Cana soca', 'Perene', 'Outra'];
  const ORD_TIPOS = ['Pulverização', 'Plantio', 'Colheita', 'Fertilização', 'Tratos culturais', 'Preparo de solo', 'Outro']; // substantivos femininos: "Nova máquina"
  const SIMNAO = ['Sim', 'Não'];
  const PAPEIS = {
    admin: { l: 'Administrador', d: 'Vê e edita tudo, cadastra e remove pessoas da equipe.' },
    editor: { l: 'Técnico', d: 'Vê tudo e pode cadastrar e editar fazendas, talhões, safras, monitoramentos e ordens.' },
    leitura: { l: 'Consulta', d: 'Só visualiza: mapa, painel, cadastros e relatórios. Não altera nada.' },
  };

  const FIELDS = {
    produtores: [
      { k: 'nome', l: 'Nome', req: 1, full: 1 },
      { k: 'documento', l: 'CPF / CNPJ' },
      { k: 'telefone', l: 'Telefone' },
      { k: 'email', l: 'E-mail', full: 1 },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    fazendas: [
      { k: 'nome', l: 'Nome da fazenda', req: 1, full: 1 },
      { k: 'produtor_id', l: 'Produtor', t: 'produtor', req: 1, full: 1 },
      { k: 'codigo', l: 'Código' },
      { k: 'municipio', l: 'Município - UF' },
      { k: 'area_ha', l: 'Área total (ha)', t: 'number' },
      { k: 'inscricao', l: 'Inscrição / CAR' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    talhoes: [
      { k: 'nome', l: 'Nome do talhão', req: 1 },
      { k: 'area_ha', l: 'Área (ha)', t: 'number' },
      { k: 'fazenda_id', l: 'Fazenda', t: 'fazenda', req: 1, full: 1 },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    safras: [
      { k: 'safra', l: 'Safra', req: 1, ph: '2025/26' },
      { k: 'cultura', l: 'Cultura', t: 'select', opts: CULTURAS, req: 1 },
      { k: 'epoca', l: 'Época de plantio', t: 'select', opts: EPOCAS },
      { k: 'talhao_id', l: 'Talhão', t: 'talhao', req: 1, full: 1 },
      { k: 'variedade', l: 'Variedade / híbrido' },
      { k: 'data_plantio', l: 'Plantio', t: 'date' },
      { k: 'data_colheita', l: 'Colheita', t: 'date' },
      { k: 'produtividade', l: 'Produtividade / TCH (t/ha)', t: 'number' },
      { k: 'atr', l: 'ATR (kg/t)', t: 'number' },
      { k: 'data_plantio_programada', l: 'Plantio programado', t: 'date' },
      { k: 'espacamento_cm', l: 'Espaçamento (cm)', t: 'number' },
      { k: 'produtividade_objetivo', l: 'Produtividade objetivo (t/ha)', t: 'number' },
      { k: 'prod_estimada', l: 'Produtividade estimada para a colheita (t/ha)', t: 'number' },
      { k: 'colheita_prevista', l: 'Colheita prevista', t: 'date' },
      { k: 'area_ha', l: 'Área plantada (ha)', t: 'number' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    monitoramentos: [
      { k: 'data', l: 'Data', t: 'date', req: 1 },
      { k: 'responsavel', l: 'Responsável' },
      { k: 'talhao_id', l: 'Talhão ou fazenda inteira', t: 'talhaoFaz', req: 1, full: 1 },
      { k: 'tipo', l: 'Tipo', t: 'select', opts: ['Praga', 'Doença', 'Planta daninha', 'Estádio fenológico', 'Falha de estande', 'Outro'], req: 1 },
      { k: 'alvo', l: 'Praga / doença / alvo', ph: 'Ex.: cigarrinha-das-raízes' },
      { k: 'nivel', l: 'Nível', t: 'select', opts: ['Baixo', 'Médio', 'Alto'] },
      { k: 'estadio', l: 'Estádio da cultura', ph: 'Ex.: Perfilhamento' },
      { k: 'estado_talhao', l: 'Condição do talhão', t: 'select', opts: ['Excelente', 'Muito bom', 'Bom', 'Regular', 'Ruim'] },
      { k: 'estado_hidrico', l: 'Estado hídrico', t: 'select', opts: ['Muito seco', 'Seco', 'Adequado', 'Úmido', 'Muito úmido'] },
      { k: 'produtividade_estimada', l: 'Produtividade estimada', t: 'number' },
      { k: 'semaforo', l: 'Semáforo da visita', t: 'select', opts: ['Verde', 'Amarelo', 'Vermelho'] },
      { k: 'etiquetas', l: 'Etiquetas', t: 'tags', full: 1 },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    ordens: [
      { k: 'titulo', l: 'Título', req: 1, full: 1, ph: 'Ex.: Pulverização herbicida' },
      { k: 'tipo', l: 'Tipo', t: 'select', get opts() { return tiposOrdem(); }, req: 1 },
      { k: 'status', l: 'Situação', t: 'select', opts: STATUS, req: 1 },
      { k: 'fazenda_ids', l: 'Fazendas', t: 'fazendas', req: 1, full: 1 },
      { k: 'talhao_ids', l: 'Talhões', t: 'talhoes', full: 1, porFaz: 1 },
      { k: 'talhoes_detalhe', l: 'Execução por talhão', t: 'exec', full: 1 },
      { k: 'data_prevista', l: 'Data prevista', t: 'date' },
      { k: 'data_conclusao', l: 'Data de conclusão', t: 'date' },
      { k: 'responsavel', l: 'Responsável / operador' },
      { k: 'aplicador_id', l: 'Aplicador', t: 'ref', kind: 'aplicadores' },
      { k: 'maquina_id', l: 'Máquina', t: 'ref', kind: 'maquinas' },
      { k: 'vazao_l_ha', l: 'Vazão (L/ha)', t: 'number' },
      { k: 'temperatura_c', l: 'Temperatura (°C)', t: 'cond', op: '<' },
      { k: 'umidade_pct', l: 'Umidade (%)', t: 'cond', op: '>' },
      { k: 'vento_kmh', l: 'Vento (km/h)', t: 'cond', op: '<' },
      { k: 'direcao_vento', l: 'Direção do vento', t: 'select', opts: ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'] },
      { k: 'carencia_dias', l: 'Carência (dias)', t: 'number' },
      { k: 'bico', l: 'Bico' },
      { k: 'produtos', l: 'Produtos', t: 'produtos', full: 1 },
      { k: 'insumos', l: 'Outras anotações de insumos', t: 'textarea', full: 1, ph: 'Produto - dose/ha' },
      { k: 'etiquetas', l: 'Etiquetas', t: 'tags', full: 1 },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    tipos_trabalho: [
      { k: 'nome', l: 'Nome do tipo de trabalho', req: 1, full: 1, ph: 'Ex.: Aplicação aérea, Quebra-lombo, Sulcação' },
      { k: 'grupo', l: 'Aparece em', t: 'select', opts: Object.values({ a: 'Aplicações', b: 'Plantio', c: 'Colheita', d: 'Fertilização', e: 'Tratos culturais', f: 'Outros' }), req: 1 },
      { k: 'ativo', l: 'Ativo?', t: 'select', opts: ['Sim', 'Não'] },
      { k: 'obs', l: 'Descrição', t: 'textarea', full: 1 },
    ],
    etiquetas: [
      { k: 'nome', l: 'Nome da etiqueta', req: 1, full: 1, ph: 'Ex.: Reaplicar, Urgente, Ataque de broca' },
      { k: 'cor', l: 'Cor', t: 'select', opts: ['Azul', 'Laranja', 'Verde', 'Amarelo', 'Rosa', 'Roxo', 'Vermelho', 'Cinza'] },
      { k: 'uso', l: 'Usar em', t: 'select', opts: ['Visitas e ordens', 'Só visitas', 'Só ordens'] },
      { k: 'obs', l: 'Descrição', t: 'textarea', full: 1 },
    ],
    insumos: [
      { k: 'nome', l: 'Nome comercial', req: 1, full: 1 },
      { k: 'classe', l: 'Classe', t: 'select', opts: ['Herbicida', 'Inseticida', 'Fungicida', 'Acaricida', 'Fertilizante', 'Adjuvante', 'Regulador fisiológico', 'Maturador', 'Biológico', 'Variedade/híbrido (semente)', 'Outro'] },
      { k: 'unidade', l: 'Unidade', t: 'select', opts: ['Lt/ha', 'Kg/ha', 'Ml/ha', 'Gr/ha', 't/ha'] },
      { k: 'fabricante', l: 'Fabricante' },
      { k: 'codigo', l: 'Código' },
      { k: 'principio_ativo', l: 'Princípio ativo', full: 1 },
      { k: 'formulacao', l: 'Formulação', ph: 'Ex.: SC - Suspensão concentrada' },
      { k: 'preco', l: 'Preço (R$ por L, kg ou t)', t: 'number' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    maquinas: [
      { k: 'nome', l: 'Nome / identificação', req: 1, full: 1, ph: 'Ex.: Uniporte 01' },
      { k: 'tipo', l: 'Tipo', t: 'select', opts: ['Pulverizador', 'Trator', 'Colhedora', 'Plantadora', 'Caminhão', 'Avião', 'Drone', 'Implemento', 'Outro'], req: 1 },
      { k: 'propriedade', l: 'Propriedade', t: 'select', opts: ['Própria', 'Terceiro'] },
      { k: 'marca', l: 'Marca' }, { k: 'modelo', l: 'Modelo' },
      { k: 'ano', l: 'Ano', t: 'number' }, { k: 'placa', l: 'Placa / chassi' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    aplicadores: [
      { k: 'nome', l: 'Nome', req: 1, full: 1 },
      { k: 'documento', l: 'CPF / CNPJ' }, { k: 'telefone', l: 'Telefone' },
      { k: 'empresa', l: 'Empresa' }, { k: 'registro', l: 'Registro / habilitação' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    depositos: [
      { k: 'nome', l: 'Nome', req: 1, full: 1 },
      { k: 'fazenda_id', l: 'Fazenda', t: 'fazenda', full: 1 },
      { k: 'tipo', l: 'Tipo', t: 'select', opts: ['Insumos', 'Grãos', 'Combustível', 'Peças', 'Outro'] },
      { k: 'capacidade', l: 'Capacidade' },
      { k: 'endereco', l: 'Endereço / localização', full: 1 },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    silobolsas: [
      { k: 'codigo', l: 'Código', req: 1 },
      { k: 'situacao', l: 'Situação', t: 'select', opts: ['Cheia', 'Em extração', 'Extraída', 'Rebolsada'], req: 1 },
      { k: 'fazenda_id', l: 'Fazenda', t: 'fazenda', full: 1 },
      { k: 'produto', l: 'Produto', t: 'select', opts: CULTURAS },
      { k: 'safra', l: 'Safra', ph: '2025/26' },
      { k: 'toneladas', l: 'Toneladas', t: 'number' },
      { k: 'comprimento_m', l: 'Comprimento (m)', t: 'number' },
      { k: 'data_enchimento', l: 'Enchimento', t: 'date' },
      { k: 'data_extracao', l: 'Extração', t: 'date' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
      { k: 'monitoramentos', l: 'Monitoramentos', t: 'silo', full: 1 },
    ],
    avancos: [
      { k: 'tipo', l: 'Tipo', t: 'select', opts: ['Plantio', 'Colheita'], req: 1 },
      { k: 'data', l: 'Data', t: 'date', req: 1 },
      { k: 'talhao_id', l: 'Talhão', t: 'talhao', req: 1, full: 1 },
      { k: 'safra', l: 'Safra', ph: '2025/26' },
      { k: 'area_ha', l: 'Área realizada (ha)', t: 'number' },
      { k: 'produtividade', l: 'Produtividade (t/ha)', t: 'number' },
      { k: 'finalizado', l: 'Talhão finalizado?', t: 'select', opts: SIMNAO },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    controles: [
      { k: 'tipo', l: 'Tipo de controle', t: 'select', opts: ['Perda na colheita', 'Falhas de plantio', 'Gemas por metro', 'Estande de plantas', 'Qualidade de plantio', 'Adubação', 'Outro'], req: 1 },
      { k: 'data', l: 'Data', t: 'date', req: 1 },
      { k: 'talhao_id', l: 'Talhão', t: 'talhao', req: 1, full: 1 },
      { k: 'calc', l: 'Pontos amostrais', t: 'calc', full: 1 },
      { k: 'valor', l: 'Resultado', t: 'number' },
      { k: 'unidade', l: 'Unidade', ph: 'Ex.: t/ha, gemas/m, %' },
      { k: 'responsavel', l: 'Responsável' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    armadilhas: [
      { k: 'nome', l: 'Nome / código', req: 1 },
      { k: 'tipo', l: 'Tipo', t: 'select', opts: ['Feromônio', 'Luminosa', 'Adesiva', 'Outra'] },
      { k: 'fazenda_id', l: 'Fazenda', t: 'fazenda', full: 1 },
      { k: 'praga_alvo', l: 'Praga alvo', ph: 'Ex.: broca-da-cana' },
      { k: 'ultima_contagem', l: 'Última contagem', t: 'number' },
      { k: 'data_contagem', l: 'Data da contagem', t: 'date' },
      { k: 'lat', l: 'Latitude', t: 'number' }, { k: 'lng', l: 'Longitude', t: 'number' },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    pluviometros: [
      { k: 'nome', l: 'Nome', req: 1 },
      { k: 'automatico', l: 'Automático?', t: 'select', opts: SIMNAO },
      { k: 'fazenda_id', l: 'Fazenda', t: 'fazenda', full: 1 },
      { k: 'lat', l: 'Latitude', t: 'number' }, { k: 'lng', l: 'Longitude', t: 'number' },
      { k: 'raio_ha', l: 'Área de cobertura (ha)', t: 'number' },
      { k: 'raio_km', l: 'Raio de abrangência (km)', t: 'number', ph: 'Padrão: 5 km' },
      { k: 'talhao_ids', l: 'Talhões atendidos (se vazio, usa o raio)', t: 'talhoes', full: 1 },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
    chuvas: [
      { k: 'data', l: 'Data', t: 'date', req: 1 },
      { k: 'pluviometro_id', l: 'Pluviômetro', t: 'ref', kind: 'pluviometros', req: 1 },
      { k: 'mm', l: 'Chuva (mm)', t: 'number', req: 1 },
      { k: 'granizo', l: 'Granizo', t: 'select', opts: SIMNAO },
      { k: 'geada', l: 'Geada', t: 'select', opts: SIMNAO },
      { k: 'vento_forte', l: 'Dano por vento', t: 'select', opts: SIMNAO },
      { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
    ],
  };
  // Liberação de Cotesia: fica na tabela de controles, com campos próprios
  const COT = 'Liberação de Cotesia';
  const COT_FIELDS = [
    { k: 'tipo', l: 'Tipo', t: 'select', opts: [COT], req: 1 },
    { k: 'data', l: 'Data da liberação', t: 'date', req: 1 },
    { k: 'fazenda_nome', l: 'Fazenda', t: 'fazlivre', req: 1, ph: 'Escolha da lista ou escreva' },
    { k: 'talhao_nome', l: 'Talhão', t: 'tallivre', ph: 'Escolha ou escreva (opcional)' },
    { k: 'area_ha', l: 'Área liberada (ha)', t: 'number', req: 1 },
    { k: 'embalagem', l: 'Liberado em', t: 'select', opts: ['Tubete', 'Copo'], req: 1 },
    { k: 'copos', l: 'Quantidade liberada (tubetes ou copos)', t: 'number', req: 1 },
    { k: 'vespas_copo', l: 'Vespas por tubete ou copo', t: 'number', ph: 'Ex.: 1500' },
    { k: 'lote', l: 'Lote / fornecedor' },
    { k: 'responsavel', l: 'Responsável' },
    { k: 'obs', l: 'Observações', t: 'textarea', full: 1 },
  ];

  // Registros antigos (sem "Liberado em") eram em copos
  const embCot = r => r.embalagem || 'Copo';
  const semAc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const fazPorNome = n => { const x = semAc(n); return x ? S.data.fazendas.find(f => semAc(f.nome) === x) || null : null; };
  const talDaFazPorNome = (fz, n) => { const x = semAc(n); return fz && x ? (S.talPorFaz.get(key(fz.id)) || []).find(t => semAc(t.nome) === x || semAc(nomeTal(t)) === x) || null : null; };
  // Fazenda e talhão da liberação: do cadastro ou escritos à mão
  const cotTal = r => { const t = get('talhoes', r.talhao_id); return t ? t.nome : r.talhao_nome || ''; };
  const cotFaz = r => { const t = get('talhoes', r.talhao_id), f = get('fazendas', t ? t.fazenda_id : r.fazenda_id); return f ? f.nome : r.fazenda_nome || ''; };
  const qtdCot = r => embCot(r) === 'Tubete' ? (num(r.copos) === 1 ? 'tubete' : 'tubetes') : (num(r.copos) === 1 ? 'copo' : 'copos');

  // ---------- Estado ----------
  const S = {
    base: Object.fromEntries(KINDS.map(k => [k, []])),
    over: Object.fromEntries(KINDS.map(k => [k, {}])),
    data: {}, idx: {},
    sel: { produtor: null, fazenda: null, talhao: null },
    colorBy: 'atividade', base_map: 'sat', ocultos: new Set(),
    papel: 'admin', equipePendente: false,
  };

  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtHa = n => n == null || n === '' ? '—' : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtHa0 = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const fmtInt = n => Number(n || 0).toLocaleString('pt-BR');
  const fmtDate = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '—';
  // data de hoje no fuso do aparelho (antes era a data de Londres: depois das 21h no Brasil já virava o dia seguinte)
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const diasDesde = d => d ? Math.round((new Date(today() + 'T12:00:00').getTime() - new Date(d.slice(0, 10) + 'T12:00:00').getTime()) / 864e5) : 1e9;
  const key = id => String(id);
  const newId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const podeEditar = () => S.papel !== 'leitura';
  const num = v => Number(v) || 0;

  // Cores: categorias em ordem fixa (validadas para daltonismo); situação usa cores de status reservadas.
  const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];
  const OUTROS = '#9a9a8a';
  const CULT_COLOR = { 'Soja': '#1baf7a', 'Milho': '#eda100', 'Milho safrinha': '#eb6834', 'Sorgo': '#e34948', 'Feijão': '#6250d6', 'Algodão': '#e87ba4', 'Cana-de-açúcar': '#b1d243', 'Café': '#8a5a2b', 'Trigo': '#d9c27a', 'Pastagem': '#008300', 'Pousio': OUTROS, 'Outra': '#2a78d6' };
  const SIT = {
    atrasada: { l: 'Ordem atrasada', c: '#d03b3b', cls: 'bad' },
    alerta: { l: 'Alerta no monitoramento', c: '#ec835a', cls: 'warn' },
    programada: { l: 'Ordem programada', c: '#2a78d6', cls: 'info' },
    emdia: { l: 'Em dia', c: '#0ca30c', cls: 'ok' },
    semplantio: { l: 'Sem plantio cadastrado', c: OUTROS, cls: '' },
  };
  const COND = { 'Excelente': '#0ca30c', 'Muito bom': '#6cc04a', 'Bom': '#c7d93a', 'Regular': '#fab219', 'Ruim': '#d03b3b' };

  function rebuild() {
    for (const k of KINDS) {
      const m = new Map();
      for (const r of S.base[k]) m.set(key(r.id), r);
      for (const [id, r] of Object.entries(S.over[k])) {
        if (r._del) m.delete(id); else m.set(id, Object.assign({}, m.get(id) || {}, r));
      }
      S.data[k] = [...m.values()];
      S.idx[k] = m;
    }
    const by = (arr, f) => { const m = new Map(); for (const r of arr) { const v = key(r[f]); if (!m.has(v)) m.set(v, []); m.get(v).push(r); } return m; };
    S.fazPorProd = by(S.data.fazendas, 'produtor_id');
    S.talPorFaz = by(S.data.talhoes, 'fazenda_id');
    S.safPorTal = by(S.data.safras, 'talhao_id');
    // Visita da fazenda inteira (sem talhão) conta como visita em cada talhão da fazenda
    S.monPorTal = new Map();
    for (const m of S.data.monitoramentos) for (const id of talsMon(m)) { const k = key(id); if (!S.monPorTal.has(k)) S.monPorTal.set(k, []); S.monPorTal.get(k).push(m); }
    S.ordPorFaz = new Map();
    for (const o of S.data.ordens) for (const f of fazIdsOrdem(o)) { if (!S.ordPorFaz.has(f)) S.ordPorFaz.set(f, []); S.ordPorFaz.get(f).push(o); }
    S.ordPorTal = new Map();
    for (const o of S.data.ordens) for (const id of (o.talhao_ids || [])) { const k = key(id); if (!S.ordPorTal.has(k)) S.ordPorTal.set(k, []); S.ordPorTal.get(k).push(o); }
    for (const t of S.data.talhoes) { const f = get('fazendas', t.fazenda_id); t._prod = f ? f.produtor_id : t.produtor_id; }
    S.data.produtores.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    S.colors = new Map(S.data.produtores.map((p, i) => [key(p.id), i < SERIES.length ? SERIES[i] : OUTROS]));
    // variedades: cor pela ordem de área (maior primeiro)
    const va = new Map();
    for (const t of S.data.talhoes) { const c = culturaAtual(t); if (c && c.variedade) va.set(c.variedade, (va.get(c.variedade) || 0) + num(t.area_ha)); }
    S.varColors = new Map([...va.entries()].sort((a, b) => b[1] - a[1]).map(([v], i) => [v, i < SERIES.length - 1 ? SERIES[i] : OUTROS]));
    updateBadges();
    document.dispatchEvent(new Event('inova:dados'));
  }
  const get = (k, id) => id == null ? null : S.idx[k]?.get(key(id)) || null;
  const nomeTal = t => t ? (/^\d+$/.test(t.nome) ? 'Talhão ' + t.nome : t.nome) : '—';
  // ---------- Visita de um talhão ou da fazenda inteira ----------
  // A visita da fazenda inteira guarda fazenda_id e fica sem talhao_id (fazenda_inteira: true).
  const fazInteira = m => !!m && !m.talhao_id && m.fazenda_id != null && m.fazenda_id !== '';
  const fazMon = m => { if (!m) return null; const t = m.talhao_id ? get('talhoes', m.talhao_id) : null; return t ? t.fazenda_id : (m.fazenda_id ?? null); };
  const talsMon = m => fazInteira(m) ? (S.talPorFaz.get(key(m.fazenda_id)) || []).map(t => t.id) : m && m.talhao_id != null ? [m.talhao_id] : [];
  const monEm = (m, tset) => fazInteira(m) ? talsMon(m).some(id => tset.has(key(id))) : tset.has(key(m.talhao_id));
  const nomeTalMon = m => fazInteira(m) ? 'Fazenda inteira' : nomeTal(get('talhoes', m.talhao_id));
  const areaMon = m => fazInteira(m) ? (S.talPorFaz.get(key(m.fazenda_id)) || []).reduce((a, t) => a + num(t.area_ha), 0) : num(get('talhoes', m.talhao_id)?.area_ha);
  // Talhão onde caiu um ponto da visita da fazenda inteira (guardado no ponto ou achado pelo GPS)
  function dentroGeo(g, lng, lat) {
    const polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const anel = r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; } return c; };
    return polys.some(p => p[0] && anel(p[0]) && !p.slice(1).some(anel));
  }
  const talDoPonto = (m, p) => { if (!p) return null; if (p.talhao_id) return get('talhoes', p.talhao_id); if (!fazInteira(m) || p.lat == null || p.lng == null) return null; return (S.talPorFaz.get(key(m.fazenda_id)) || []).find(t => t.geometry && dentroGeo(t.geometry, +p.lng, +p.lat)) || null; };
  const lugarMon = m => { const f = get('fazendas', fazMon(m)); return fazInteira(m) ? (f ? f.nome + ' · fazenda inteira' : 'Fazenda inteira') : nomeTal(get('talhoes', m.talhao_id)) + (f ? ' · ' + f.nome : ''); };
  const culturaAtual = (t, safra) => {
    const s = (S.safPorTal.get(key(t.id)) || []).filter(x => !safra || x.safra === safra).sort((a, b) => (b.safra || '').localeCompare(a.safra || '') || (b.data_plantio || '').localeCompare(a.data_plantio || ''));
    return s[0] || null;
  };
  const ultimoMon = t => { let best = null; for (const m of S.monPorTal.get(key(t.id)) || []) if (!best || (m.data || '') > (best.data || '')) best = m; return best; };
  const pendente = o => !o.status || o.status === 'Planejada' || o.status === 'Em andamento';
  const atrasada = o => pendente(o) && o.data_prevista && o.data_prevista < today();
  function situacao(t) {
    const ords = (S.ordPorTal.get(key(t.id)) || []).filter(pendente);
    if (ords.some(atrasada)) return 'atrasada';
    const m = ultimoMon(t);
    if (m && (m.nivel === 'Alto' || m.nivel === 'Médio') && diasDesde(m.data) <= 60) return 'alerta';
    if (ords.length) return 'programada';
    if (!culturaAtual(t)) return 'semplantio';
    return 'emdia';
  }
  const condicao = t => { let best = null; for (const m of S.monPorTal.get(key(t.id)) || []) if (m.estado_talhao && (!best || (m.data || '') > (best.data || ''))) best = m; return best ? best.estado_talhao : null; };
  function grupoTal(t) {
    switch (S.colorBy) {
      case 'cultura': { const c = culturaAtual(t); return c ? [c.cultura, CULT_COLOR[c.cultura] || OUTROS] : ['Sem plantio cadastrado', OUTROS]; }
      case 'variedade': { const c = culturaAtual(t); const v = c && c.variedade; return v ? [S.varColors.get(v) === OUTROS ? 'Outras variedades' : v, S.varColors.get(v) || OUTROS] : ['Sem variedade', OUTROS]; }
      case 'situacao': { const s = SIT[situacao(t)]; return [s.l, s.c]; }
      case 'condicao': { const c = condicao(t); return c ? [c, COND[c] || OUTROS] : ['Sem monitoramento', OUTROS]; }
      case 'atividade': { const a = ATV[atividade(t)]; return [a.l, a.c]; }
      case 'vigor': return window.Vigor ? window.Vigor.grupo(t) : ['Sem leitura de vigor', OUTROS];
      default: { const p = get('produtores', t._prod); return [p ? p.nome : 'Sem produtor', S.colors.get(key(t._prod)) || OUTROS]; }
    }
  }
  const corTal = t => grupoTal(t)[1];

  // ---------- Armazenamento ----------
  const LS = 'gleba.alteracoes.v1';
  const Store = {
    mode: 'local', db: null,
    async init() {
      if (SB.on) { this.mode = 'supabase'; setSync(); return; }
      try {
        if (window.claude && window.claude.use) {
          const db = await Promise.race([window.claude.use('db'), new Promise(r => setTimeout(() => r(null), 8000))]);
          if (db) { this.db = db; this.mode = 'nuvem'; this.subscribe(); }
        }
      } catch (e) { this.db = null; }
      if (!this.db) {
        try { const o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o) for (const k of KINDS) S.over[k] = o[k] || {}; } catch (e) { }
      }
      setSync();
    },
    subscribe() {
      for (const k of KINDS) {
        this.db.collection(k).onSnapshot(snap => {
          const m = {}; for (const d of snap.docs) m[d.id] = d.data();
          S.over[k] = m; rebuild(); refresh();
        }, err => { console.warn('db', k, err); });
      }
    },
    async save(k, obj) {
      if (!podeEditar()) { toast('Seu acesso é só de consulta.'); throw new Error('somente leitura'); }
      S.version = (S.version || 0) + 1;
      obj = Object.assign({}, obj, { atualizado_em: new Date().toISOString() });
      if (!obj.criado_por && !obj._del && !get(k, obj.id)) { obj.criado_por = SB.user ? SB.user.email : 'local'; obj.criado_em = obj.atualizado_em; }
      delete obj._prod;
      if (this.mode === 'supabase') {
        // Grava primeiro no aparelho (fila) e depois tenta enviar; sem internet fica na fila.
        await Off.enfileirar(k, obj);
        if (obj._del) S.base[k] = S.base[k].filter(r => key(r.id) !== key(obj.id));
        else { const i = S.base[k].findIndex(r => key(r.id) === key(obj.id)); if (i >= 0) S.base[k][i] = obj; else S.base[k].push(obj); }
        rebuild(); refresh(); sincronizar(true); return;
      }
      S.over[k][key(obj.id)] = obj; rebuild(); refresh();
      if (this.db) {
        try { await this.db.collection(k).doc(key(obj.id)).set(obj); }
        catch (e) { toast(e.code === 'invalid_argument' ? 'Você não tem permissão para alterar estes dados.' : 'Não foi possível salvar. Tente de novo.'); throw e; }
      } else this.persist();
    },
    async remove(k, id) { return this.save(k, { id, _del: true }); },
    // Grava vários registros de uma vez (aprovação em lote): uma só atualização de tela e um só envio
    async saveMany(k, objs, prog) {
      if (!podeEditar()) { toast('Seu acesso é só de consulta.'); throw new Error('somente leitura'); }
      const agora = new Date().toISOString(); let feitos = 0;
      for (let obj of objs) {
        obj = Object.assign({}, obj, { atualizado_em: agora }); delete obj._prod;
        if (this.mode === 'supabase') {
          await Off.enfileirar(k, obj);
          const i = S.base[k].findIndex(r => key(r.id) === key(obj.id)); if (i >= 0) S.base[k][i] = obj; else S.base[k].push(obj);
        } else {
          S.over[k][key(obj.id)] = obj;
          if (this.db) await this.db.collection(k).doc(key(obj.id)).set(obj);
        }
        feitos++; if (prog) prog(feitos, objs.length);
      }
      S.version = (S.version || 0) + 1; rebuild(); refresh();
      if (this.mode === 'supabase') sincronizar(true); else if (!this.db) this.persist();
      return feitos;
    },
    persist() { try { localStorage.setItem(LS, JSON.stringify(S.over)); } catch (e) { toast('O navegador não deixou salvar os dados localmente.'); } },
  };
  function setSync() {
    const el = $('#sync');
    $('span', el).textContent = Store.mode === 'supabase' ? syncTexto() : Store.mode === 'nuvem' ? 'Salvo na nuvem' : 'Salvo neste navegador';
    el.dataset.mode = Store.mode === 'local' ? 'local' : Store.mode === 'supabase' && (!navigator.onLine || Sync.pend) ? 'offline' : 'nuvem';
    el.title = Sync.pend ? Sync.pend + ' alteração(ões) esperando internet para enviar' : '';
    $('#acct').hidden = Store.mode !== 'supabase';
    if (SB.user) { const nm = nomeDe(SB.user.email); $('#who-av').textContent = nm !== SB.user.email ? nm.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') : SB.user.email.slice(0, 2).toUpperCase(); $('#who-email').textContent = nm; $('#who-email').title = SB.user.email; $('#who-papel').textContent = PAPEIS[S.papel]?.l || S.papel; }
    document.dispatchEvent(new Event('inova:sync'));
  }
  // Nomes da equipe (e-mail -> nome), para mostrar "Leandro Nascimento" no lugar do e-mail
  S.nomes = (() => { try { return JSON.parse(localStorage.getItem('inovaagro.nomes') || '{}'); } catch (e) { return {}; } })();
  function nomeDe(em) { if (!em) return ''; const k = String(em).toLowerCase(); return (S.nomes || {})[k] || em; }
  async function carregarNomes() {
    if (!SB.cli || !SB.user) return;
    let l = null;
    const r = await SB.cli.rpc('nomes_equipe'); // função do supabase/04_financeiro.sql (todos da equipe podem ler os nomes)
    if (!r.error) l = r.data; else { try { l = await SB.membros(); } catch (e) { } }
    if (!l) return;
    const m = {}; for (const x of l) if (x.email && x.nome) m[String(x.email).toLowerCase()] = x.nome;
    S.nomes = m; try { localStorage.setItem('inovaagro.nomes', JSON.stringify(m)); } catch (e) { }
    setSync();
  }
  function setPapel(p) { S.papel = PAPEIS[p] ? p : 'editor'; document.body.dataset.papel = S.papel; renderNav(); setSync(); }

  // ---------- Modo offline (celular no campo) ----------
  const Off = window.GlebaOffline;
  const Sync = { pend: 0, rodando: false, offline: false };
  function syncTexto() {
    if (Sync.rodando) return 'Enviando…';
    if (!navigator.onLine || Sync.offline) return Sync.pend ? 'Sem internet · ' + Sync.pend + ' para enviar' : 'Sem internet';
    if (Sync.pend) return Sync.pend + ' para enviar';
    return SB.user ? nomeDe(SB.user.email) : 'Online';
  }
  async function sincronizar(avisar) {
    if (Store.mode !== 'supabase' || Sync.rodando) return;
    let fila = await Off.fila(); Sync.pend = fila.length;
    if (!fila.length || !navigator.onLine) { setSync(); if (fila.length && avisar) toast('Salvo no aparelho. Será enviado quando a internet voltar.'); return; }
    Sync.rodando = true; setSync();
    let falhou = false;
    try {
      if (!(await SB.session().catch(() => null))) { falhou = true; if (avisar !== false) toast('Entre de novo no app para enviar as alterações salvas no aparelho.'); return; }
      for (const it of fila) {
        if (it.k === 'agenda' && S.faltaAgenda) continue; // tabela ainda não criada: fica guardado no aparelho
        if (it.k === 'vigor' && S.faltaVigor) continue; // idem (supabase/07_vigor.sql)
        try { if (it.del) await SB.del(it.k, it.id); else await SB.upsert(it.k, [it.obj]); await Off.tirar(it); }
        catch (e) {
          if (Off.erroDeRede(e)) { falhou = true; break; }
          await Off.tirar(it);
          toast(/permission|policy|JWT|RLS/i.test(e.message || '') ? 'Você não tem permissão para alterar estes dados.' : 'Uma alteração não foi aceita pelo servidor: ' + (e.message || e));
        }
      }
      Sync.offline = falhou && !SB.user;
    } finally {
      Sync.rodando = false; Sync.pend = (await Off.fila()).length; setSync();
      if (!falhou && Sync.pend > (S.faltaAgenda || S.faltaVigor ? (await Off.fila()).filter(it => (it.k === 'agenda' && S.faltaAgenda) || (it.k === 'vigor' && S.faltaVigor)).length : 0)) setTimeout(() => sincronizar(false), 300); // alterações feitas durante o envio
      if (falhou && avisar) toast('Salvo no aparelho. Será enviado quando a internet voltar.');
    }
  }
  window.addEventListener('online', () => { Sync.offline = false; setSync(); sincronizar(false); });
  window.addEventListener('offline', setSync);
  setInterval(() => { if (Sync.pend) sincronizar(false); }, 60000);
  async function abrirSemInternet() {
    const c = await Off.lerCopia();
    if (!c) return false;
    for (const k of KINDS) { S.base[k] = c.base[k] || []; S.over[k] = {}; }
    Off.aplicar(S.base, await Off.fila());
    SB.user = SB.user || { email: c.email }; Sync.offline = true;
    usarPapelSalvo();
    $('#login').hidden = true;
    return true;
  }
  function usarPapelSalvo() { let p = null; try { p = localStorage.getItem('inovaagro.papel'); } catch (e) { } S.papel = PAPEIS[p] ? p : 'leitura'; document.body.dataset.papel = S.papel; }
  async function sair() {
    const n = (await Off.fila()).length;
    if (n && !confirm(n + ' alteração(ões) ainda não foram enviadas e serão perdidas se você sair agora. Sair mesmo assim?')) return;
    await Off.limpar().catch(() => {});
    try { localStorage.removeItem('inovaagro.papel'); } catch (e) { }
    SB.cli.auth.signOut().finally(() => location.reload());
  }

  // ---------- Supabase (versão hospedada: banco + login) ----------
  const CFG = window.GLEBA_CONFIG || {};
  const SB = {
    on: !!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase),
    cli: null, user: null,
    init() { this.cli = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey); },
    async session() { const { data } = await this.cli.auth.getSession(); this.user = data.session ? data.session.user : null; return this.user; },
    async loadAll() {
      for (const k of KINDS) {
        const rows = []; let from = 0;
        for (;;) {
          const { data, error } = await this.cli.from(k).select('id,dados').range(from, from + 999);
          if (error && KINDS_AGENDA.includes(k) && !Off.erroDeRede(error)) { S.faltaAgenda = true; break; } // banco ainda sem a agenda (supabase/06_agenda.sql)
          if (error && KINDS_VIGOR.includes(k) && !Off.erroDeRede(error)) { S.faltaVigor = true; break; } // banco ainda sem o vigor (supabase/07_vigor.sql)
          if (error && KINDS_FIN.includes(k) && !Off.erroDeRede(error)) { S.faltaFin = true; break; } // banco ainda sem o módulo financeiro
          if (error && KINDS_NOVOS.includes(k) && !Off.erroDeRede(error)) { S.faltaTabela = true; break; } // banco ainda sem a atualização
          if (error) throw error;
          if (!data) break;
          rows.push(...data.map(r => Object.assign({}, r.dados, { id: r.dados && r.dados.id != null ? r.dados.id : r.id })));
          if (data.length < 1000) break; from += 1000;
        }
        S.base[k] = rows; S.over[k] = {};
      }
      Off.salvarCopia(S.base, this.user && this.user.email).catch(() => {});
      Off.aplicar(S.base, await Off.fila());
    },
    async upsert(k, list) {
      for (let i = 0; i < list.length; i += 200) {
        const chunk = list.slice(i, i + 200).map(o => ({ id: key(o.id), dados: o }));
        const { error } = await this.cli.from(k).upsert(chunk);
        if (error) throw error;
      }
    },
    async del(k, id) { const { error } = await this.cli.from(k).delete().eq('id', key(id)); if (error) throw error; },
    // Equipe
    async meuPapel() { const r = await this.cli.rpc('meu_papel'); if (r.error) throw r.error; return r.data; },
    async membros() { let r = await this.cli.from('membros').select('email,nome,papel,ativo,criado_em,fazendas').order('email'); if (r.error) { r = await this.cli.from('membros').select('email,nome,papel,ativo,criado_em').order('email'); if (!r.error) S.faltaFazPerm = true; } if (r.error) throw r.error; return r.data; },
    async addMembro(m) { const { error } = await this.cli.from('membros').insert(m); if (error) throw error; },
    async updMembro(email, patch) { const { error } = await this.cli.from('membros').update(patch).eq('email', email); if (error) throw error; },
    async delMembro(email) { const { error } = await this.cli.from('membros').delete().eq('email', email); if (error) throw error; },
  };
  function showLogin(msg) {
    const el = $('#login'); el.hidden = false; $('#loading').hidden = true;
    $('#login-msg').textContent = msg || '';
  }
  async function doLogin(e) {
    e.preventDefault();
    const email = $('#lg-email').value.trim(), senha = $('#lg-senha').value;
    const criar = e.submitter && e.submitter.dataset.criar;
    $('#login-msg').textContent = 'Entrando…';
    const r = criar ? await SB.cli.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.origin + location.pathname } })
                    : await SB.cli.auth.signInWithPassword({ email, password: senha });
    if (r.error) { $('#login-msg').textContent = /Invalid login/i.test(r.error.message) ? 'E-mail ou senha incorretos.' : /registered/i.test(r.error.message) ? 'Este e-mail já tem cadastro. Use "Entrar".' : /least/i.test(r.error.message) ? 'A senha precisa ter pelo menos 6 caracteres.' : 'Não foi possível entrar: ' + r.error.message; return; }
    if (criar && !r.data.session) { $('#login-msg').textContent = 'Conta criada. Abra o e-mail de confirmação que enviamos e depois clique em Entrar.'; return; }
    location.reload();
  }
  async function importarArquivo(file) {
    let json; try { json = JSON.parse(await file.text()); } catch (e) { toast('Arquivo inválido: escolha o JSON exportado.'); return; }
    const kinds = KINDS.filter(k => Array.isArray(json[k]));
    if (!kinds.length) { toast('Este arquivo não tem dados do aplicativo.'); return; }
    try {
      let n = 0;
      for (const k of kinds) { toast('Importando ' + k + '…'); await SB.upsert(k, json[k].map(r => { const atual = S.idx[k] && S.idx[k].get(key(r.id)); const c = Object.assign({}, r, atual || {}); delete c._prod; return c; })); n += json[k].length; } // o que já foi editado no site prevalece
      toast(fmtInt(n) + ' registros importados.'); setTimeout(() => location.reload(), 1200);
    } catch (e) { toast('Falhou ao importar: ' + (e.message || e)); }
  }

  // ---------- Carregar dados base ----------
  async function loadBase() {
    if (SB.on) return;
    const pre = window.GLEBA_DATA || {};
    await Promise.all(KINDS.map(async k => {
      if (pre[k]) { S.base[k] = pre[k]; return; }
      try { const r = await fetch('data/' + k + '.json'); if (r.ok) S.base[k] = await r.json(); } catch (e) { }
    }));
  }

  // ---------- Menu e roteamento ----------
  const IC = {
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    cotesia: '<ellipse cx="12" cy="14.5" rx="3" ry="5"/><circle cx="12" cy="7" r="2"/><path d="M9.5 11.5 4 8.5M14.5 11.5l5.5-3M9 15H5M15 15h4M12 19.5V22"/>',
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    produtores: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    fazendas: '<path d="M3 21V10l9-6 9 6v11"/><path d="M9 21v-6h6v6"/>',
    talhoes: '<path d="M4 7l7-4 9 5-2 11-10 2-4-6z"/><path d="M11 3l-1 18"/>',
    safras: '<path d="M12 21V11"/><path d="M12 11c0-4 3-7 8-7 0 5-3 7-8 7z"/><path d="M12 14c0-3-2-5-7-5 0 4 2 5 7 5z"/>',
    monitoramentos: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
    ordens: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    relatorios: '<path d="M6 3h9l4 4v14H6z"/><path d="M10 17v-3M13 17v-6M16 17v-4"/>',
    equipe: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c3 0 5.5 1.6 5.5 4.9"/>',
    insumos: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 14h9"/>',
    maquinas: '<circle cx="7" cy="17" r="3"/><circle cx="18" cy="18" r="2"/><path d="M4 14V8h7l2 6M13 14h7v4M9 8V5h3"/>',
    aplicadores: '<circle cx="10" cy="7" r="3.5"/><path d="M3.5 20c0-3.5 3-5.5 6.5-5.5 1.5 0 2.8.3 3.9.9"/><path d="m16 18 2 2 4-4"/>',
    avancos: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    controles: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8.5 12 2.5 2.5 5-5"/>',
    armadilhas: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".5"/>',
    clima: '<path d="M7 15a4 4 0 1 1 1.6-7.7A5 5 0 0 1 18 9a3 3 0 0 1 0 6z"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/>',
    pluviometros: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    depositos: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 17h10"/>',
    silobolsas: '<rect x="2" y="8" width="20" height="8" rx="4"/><path d="M7 8v8M12 8v8M17 8v8"/>',
    pdf: '<path d="M6 3h9l4 4v14H6z"/><path d="M12 10v7M9 14l3 3 3-3"/>',
    xls: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',
    feed: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
    notificacoes: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    planejamento: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3M13 15h3"/>',
    etiquetas: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
    importar: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
    aplicacao: '<path d="M4 6h10l3 3v3H4z"/><path d="M6 15v1M10 15v2M14 15v1M8 18v1M12 18v2"/>',
    colheita: '<path d="M12 21V8"/><path d="M12 8c-3 0-5-2-5-5 3 0 5 2 5 5zM12 8c3 0 5-2 5-5-3 0-5 2-5 5zM12 13c-3 0-5-2-5-5M12 13c3 0 5-2 5-5"/>',
    tratos: '<path d="M4 20l7-7M14 4l6 6-5 5-6-6z"/>',
    analise: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    relsis: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    tipos_trabalho: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',
    sociedade: '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-5h6v5M8 8h2M14 8h2M8 12h2M14 12h2"/>',
    configuracao: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    harvest: '<path d="M3 20h18"/><path d="M7 20V10M12 20V6M17 20v-8"/><path d="m5 8 3-3 3 3"/>',
    satelite: '<rect x="9" y="9" width="6" height="6" rx="1" transform="rotate(45 12 12)"/><path d="M4 4l4 4M16 16l4 4M5 13l-2 2 6 6 2-2M13 5l2-2 6 6-2 2"/>',
    custos: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.1 0 2.9 6 1.6 6 4.4 0 1.2-1.3 2-3 2-1.4 0-2.6-.6-3.1-1.6M12 6.5V8M12 16.5V18"/>',
    comparar: '<path d="M4 20V9M9 20V4M15 20v-8M20 20V7"/><path d="M2 20h20"/>',
    whats: '<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a4.5 4.5 0 0 1-2.3-2.3l.8-1-1-2z"/>',
    sugestao: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17.5h2"/>',
    propostas: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/>',
    financeiro: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/><circle cx="16.5" cy="15" r="1.2"/>',
    produtividade: '<path d="M5 21c1-6 2-11 7-17"/><path d="M12 4c2 4 2 8 0 11M8 10c2 .5 3.5 2 4 4M16 8c-2 .5-3.5 2-4 4"/><path d="M3 21h18"/>',
    linhatempo: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="6" cy="19" r="2"/><path d="M6 7v3M6 14v3M11 5h9M11 12h9M11 19h6"/>',
    relmensal: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M4 9h16M9 2v4M15 2v4M8 13h3M8 17h6"/>',
    backup: '<path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z"/><path d="M4 7v10c0 1.7 3.6 3 8 3M20 7v4"/><path d="M4 12c0 1.7 3.6 3 8 3"/><path d="M17 14v7M14 18l3 3 3-3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    computador: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  };
  const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC[ORD_ICON[n]] || IC.ordens}</svg>`;
  const ORD_ICON = { 'ord-aplicacoes': 'aplicacao', 'ord-plantio': 'safras', 'ord-colheita': 'colheita', 'ord-fertilizacao': 'insumos', 'ord-tratos': 'tratos', 'ord-outros': 'ordens' };
  const NAV = [
    ['painel', 'Início'], ['feed', 'Feed'], ['notificacoes', 'Notificações'], ['mapa', 'Mapa'],
    'Administração', ['produtores', 'Produtores'], ['fazendas', 'Fazendas'], ['talhoes', 'Talhões'], ['planejamento', 'Planejamento da cultura'], ['safras', 'Safras'], ['etiquetas', 'Etiquetas'], ['tipos_trabalho', 'Tipos de trabalho'], ['aplicadores', 'Empreiteiros'], ['maquinas', 'Máquinas'], ['insumos', 'Insumos'], ['equipe', 'Usuários e permissões'], ['importar', 'Importar / Exportar'], ['backup', 'Backup dos dados'], ['sociedade', 'Sociedade'], ['configuracao', 'Configuração'],
    'Atividades', ['agenda', 'Agenda da equipe'], ['monitoramentos', 'Visitas'], ['ord-aplicacoes', 'Aplicações'], ['ord-plantio', 'Plantio'], ['ord-colheita', 'Colheita'], ['ord-fertilizacao', 'Fertilização'], ['ord-tratos', 'Tratos culturais'], ['ord-outros', 'Outros'], ['ordens', 'Todas as ordens'], ['avancos', 'Avanços de plantio e colheita'], ['controles', 'Controles de campo'], ['cotesia', 'Liberação de Cotesia'], ['armadilhas', 'Armadilhas'],
    'Análise', ['analise', 'Painéis de análise'], ['relsis', 'Relatórios do sistema'], ['relatorios', 'Relatório por fazenda (PDF)'], ['custos', 'Custos por talhão'], ['comparar', 'Comparar safras'], ['produtividade', 'Produtividade da cana'], ['linhatempo', 'Histórico do talhão'], ['relmensal', 'Relatório mensal do cliente'],
    'Clima', ['clima', 'Chuvas e previsão'], ['pluviometros', 'Pluviômetros'],
    'Imagens satelitais', ['satelite', 'Vigor dos talhões e NDVI'],
    'Harvest', ['harvest', 'Previsão de colheita'],
    'Silo bag', ['silobolsas', 'Silobolsas'], ['depositos', 'Depósitos'],
    'Financeiro', ['financeiro', 'Despesas e veículos'], ['propostas', 'Orçamentos e propostas'],
  ];
  const TITULO = Object.fromEntries(NAV.filter(Array.isArray));
  const GRUPO = {}; { let g = ''; for (const n of NAV) if (Array.isArray(n)) GRUPO[n[0]] = g; else g = n; }
  const NAV_CT = ['produtores', 'fazendas', 'talhoes'];
  const mostraEquipe = () => S.papel === 'admin' || S.equipePendente;
  const soAdmin = { equipe: 1, importar: 1, backup: 1, propostas: 1 };
  function renderNav() {
    $('#nav-links').innerHTML = NAV.map(n => {
      if (!Array.isArray(n)) return `<div class="grp">${n}</div>`;
      if (soAdmin[n[0]] && !mostraEquipe()) return '';
      return `<a href="#${n[0]}" data-nav="${n[0]}">${icon(n[0])}<span>${n[1]}</span>${NAV_CT.includes(n[0]) && S.data[n[0]] ? `<span class="ct num">${fmtInt(S.data[n[0]].length)}</span>` : ''}${n[0] === 'agenda' ? '<span class="badge" id="badge-agenda" hidden></span>' : n[0] === 'ordens' ? '<span class="badge" id="badge-ordens" hidden></span>' : n[0] === 'notificacoes' ? '<span class="badge" id="badge-not" hidden></span>' : ''}</a>`;
    }).join('');
    markNav(); updateBadges(); filtraNav();
  }
  function filtraNav() {
    const norm = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const q = norm($('#nav-q')?.value || '');
    let grp = null, vis = 0;
    const fecha = () => { if (grp) grp.hidden = !vis; };
    for (const el of $('#nav-links').children) {
      if (el.classList.contains('grp')) { fecha(); grp = el; vis = 0; continue; }
      const ok = !q || norm(el.textContent).includes(q) || norm(GRUPO[el.dataset.nav] || '').includes(q);
      el.hidden = !ok; if (ok) vis++;
    }
    fecha(); setaNav();
  }
  // Mostra "Mais opções abaixo" no pé do menu enquanto houver itens escondidos lá embaixo
  function setaNav() {
    const n = $('#nav-links'), b = $('#nav-mais'); if (!n || !b) return;
    b.hidden = n.scrollHeight - n.scrollTop - n.clientHeight < 8;
  }
  function markNav() { document.querySelectorAll('#nav-links a').forEach(a => { if (a.dataset.nav === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
  function updateBadges() {
    const b = $('#badge-ordens'); if (!b || !S.data.ordens) return;
    const n = S.data.ordens.filter(atrasada).length;
    b.hidden = !n; b.textContent = n; b.title = n + ' ordens atrasadas';
    const ba = $('#badge-agenda'); if (ba && window.Agenda) { const na = window.Agenda.contar(); ba.hidden = !na; ba.textContent = na; ba.title = na + ' visitas atrasadas na agenda'; }
    const nn = notificacoes().filter(x => !NOT.lidas.has(x.id)).length;
    for (const el of document.querySelectorAll('#badge-not, #badge-bell')) { el.hidden = !nn; el.textContent = nn > 99 ? '99+' : nn; }
  }
  const VIEWS = { painel: viewPainel, mapa: viewMapa, produtores: viewProdutores, fazendas: viewFazendas, talhoes: viewTalhoes, safras: viewSafras, monitoramentos: viewMonitoramentos, ordens: viewOrdens, relatorios: viewRelatorios, equipe: viewEquipe, clima: viewClima, feed: viewFeed, notificacoes: viewNotificacoes, planejamento: viewPlanejamento, importar: viewImportar, analise: viewAnalise, relsis: viewRelSis, sociedade: viewSociedade, configuracao: viewConfiguracao, harvest: viewHarvest, satelite: viewSatelite, custos: viewCustos, comparar: viewComparar };
  for (const k of KINDS_NOVOS) if (k !== 'chuvas' && k !== 'config') VIEWS[k] = () => viewModulo(k);
  // Modo campo (celular): tela própria em src/campo.js
  VIEWS.cotesia = viewCotesia;
  VIEWS.campo = first => window.Campo && window.Campo.view(first); TITULO.campo = 'Campo';
  let current = null;
  function route() {
    const v = (location.hash || (matchMedia('(max-width: 760px)').matches ? '#campo' : '#painel')).slice(1);
    let name = VIEWS[v] ? v : 'painel';
    if (soAdmin[name] && !mostraEquipe()) name = 'painel';
    document.querySelectorAll('.view').forEach(el => el.hidden = el.id !== 'v-' + name);
    current = name; markNav();
    $('#page-title').textContent = TITULO[name] || 'INOVAAGRO';
    $('#page-grp').textContent = GRUPO[name] || 'Geral';
    document.title = (TITULO[name] ? TITULO[name] + ' · ' : '') + 'INOVAAGRO';
    document.body.classList.remove('nav-open');
    VIEWS[name](true);
    if (window.Acab) window.Acab.entrou(name);
  }
  function refresh() { if (current) VIEWS[current](false); }

  // ---------- Painel ----------
  function barras(items, opt = {}) {
    const max = Math.max(...items.map(i => i.v), 0) || 1;
    return `<div class="bars">${items.map(i => `<div class="bar ${i.go ? 'click' : ''}" ${i.go ? `data-go="${esc(i.go)}"` : ''} title="${esc(i.n)}: ${esc(i.tip || i.lbl)}">
      <span class="name">${i.c ? `<i class="dot" style="background:${i.c}"></i>` : ''}${esc(i.n)}</span>
      <span class="track"><span class="fill" style="width:${(i.v / max * 100).toFixed(1)}%;${i.c && opt.colorFill ? 'background:' + i.c : ''}"></span></span>
      <span class="v">${i.lbl}</span></div>`).join('') || '<p class="empty">Sem dados.</p>'}</div>`;
  }
  const safrasLista = () => [...new Set(S.data.safras.map(s => s.safra).filter(Boolean))].sort().reverse();
  // ---------- Mapa ----------
  let layerPts, layerPluv;
  let map, layerTal, layerFaz, layerLbl, layersById = new Map(), mapReady = false, baseLayers = {};
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  function initMap() {
    if (mapReady || !window.L) return;
    mapReady = true;
    map = L.map('map', { zoomControl: false, preferCanvas: true, attributionControl: true });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
    const img = L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagem: Esri, Maxar' });
    // Nomes de cidades e estradas ficam numa camada própria, por cima das cores dos talhões (antes ficavam por baixo e sumiam).
    map.createPane('ref'); map.getPane('ref').style.zIndex = 450; map.getPane('ref').style.pointerEvents = 'none';
    const nomes = L.tileLayer(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, pane: 'ref' });
    const estradas = L.tileLayer(ESRI + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, pane: 'ref' });
    const ruas = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
    baseLayers = { sat: [img], hib: [img, estradas, nomes], ruas: [ruas] };
    let tileErrors = 0, tileOk = 0;
    img.on('tileerror', () => {
      if (!navigator.onLine) { const n = $('#mapnote'); n.textContent = 'Sem internet: a imagem de satélite aparece só nas áreas guardadas com "Salvar mapa offline". Os contornos dos talhões aparecem sempre.'; n.hidden = false; return; }
      if (++tileErrors > 3 && !tileOk) $('#mapnote').hidden = false;
    });
    img.on('tileload', () => { tileOk++; $('#mapnote').hidden = true; });
    setBase(S.base_map);
    window.addEventListener('online', () => { $('#mapnote').hidden = true; });
    layerTal = L.featureGroup().addTo(map);
    layerFaz = L.featureGroup().addTo(map);
    layerLbl = L.layerGroup().addTo(map);
    layerPts = L.layerGroup();
    layerPluv = L.layerGroup().addTo(map);
    S.nomesTal = (() => { try { return localStorage.getItem('inovaagro.nomesTal') !== '0'; } catch (e) { return true; } })();
    map.on('zoomend', syncFazMarkers);
    map.on('moveend', syncLabels);
    map.on('click', () => { if (window.Contorno && Contorno.ativo) return; if (S.sel.talhao) { S.sel.talhao = null; drawSheet(); styleAll(); renderTree(); } });
    $('#color-by').value = S.colorBy;
    $('#tg-pontos').addEventListener('change', e => { if (e.target.checked) layerPts.addTo(map); else map.removeLayer(layerPts); });
    $('#tg-nomes').checked = S.nomesTal;
    $('#tg-nomes').addEventListener('change', e => { S.nomesTal = e.target.checked; try { localStorage.setItem('inovaagro.nomesTal', S.nomesTal ? '1' : '0'); } catch (er) { } syncLabels(); });
  }
  function setBase(b, manual) {
    S.base_map = b;
    for (const ls of Object.values(baseLayers)) for (const l of ls) if (map.hasLayer(l)) map.removeLayer(l);
    for (const l of baseLayers[b]) { l.addTo(map); if (l.options.pane !== 'ref') l.bringToBack(); }
    // "Satélite + nomes" também liga os nomes dos talhões e das fazendas
    if (manual && b === 'hib' && !S.nomesTal) { S.nomesTal = true; try { localStorage.setItem('inovaagro.nomesTal', '1'); } catch (e) { } const c = $('#tg-nomes'); if (c) c.checked = true; syncLabels(); }
    document.querySelectorAll('[data-base]').forEach(x => x.setAttribute('aria-pressed', x.dataset.base === b));
  }
  function drawLayers() {
    layerTal.clearLayers(); layerFaz.clearLayers(); layersById.clear();
    for (const t of S.data.talhoes) {
      if (!t.geometry || (window.Contorno && Contorno.editando(t.id))) continue;
      const lyr = L.geoJSON(t.geometry, { style: () => styleFor(t) });
      lyr.on('click', e => { if (window.Contorno && Contorno.ativo) return; L.DomEvent.stopPropagation(e); selectTalhao(t.id, false); });
      lyr.bindTooltip(() => `<b>${esc(nomeTal(t))}</b> · ${fmtHa(t.area_ha)} ha<br><span style="font-weight:400">${esc(grupoTal(t)[0])}</span>`, { sticky: true, className: 'lbl' });
      lyr.addTo(layerTal); layersById.set(key(t.id), lyr);
    }
    for (const f of S.data.fazendas) {
      const c = fazCenter(f); if (!c) continue;
      const ts = S.talPorFaz.get(key(f.id)) || [], g = new Map();
      for (const t of ts) { const [n, cor] = grupoTal(t); g.set(cor, (g.get(cor) || 0) + (num(t.area_ha) || 1)); }
      // fazenda ganha a cor do grupo com mais área (por situação: a pior situação presente)
      let cor = S.colors.get(key(f.produtor_id)) || OUTROS;
      if (S.colorBy === 'situacao') { for (const k of Object.keys(SIT)) if (g.has(SIT[k].c)) { cor = SIT[k].c; break; } }
      else if (S.colorBy === 'atividade') { for (const k of Object.keys(ATV)) if (g.has(ATV[k].c)) { cor = ATV[k].c; break; } }
      else if (S.colorBy !== 'produtor' && g.size) cor = [...g.entries()].sort((a, b) => b[1] - a[1])[0][0];
      L.circleMarker(c, { radius: 7, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1 })
        .bindTooltip(esc(f.nome) + ' · ' + fmtHa0(areaTal(ts)) + ' ha', { className: 'lbl' })
        .on('click', () => selectFazenda(f.id, true)).addTo(layerFaz);
    }
    syncFazMarkers(); syncLabels();
    drawPontos();
    drawLegend();
  }
  const ICO_FOTO = L => L.divIcon({ className: '', iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="pin-foto" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg></div>' });
  function drawPontos() {
    if (!layerPts) return;
    layerPts.clearLayers(); layerPluv.clearLayers();
    const ico = ICO_FOTO(L);
    for (const m of S.data.monitoramentos) for (const p of m.pontos || []) {
      if (p.lat == null) continue;
      const t = get('talhoes', m.talhao_id || p.talhao_id);
      L.marker([p.lat, p.lng], { icon: ico, keyboard: false }).bindPopup(`<div class="pop"><b>${esc(fmtDate(m.data))} · ${esc(t ? nomeTal(t) : nomeTalMon(m))}</b>${p.foto ? `<a href="${esc(p.foto)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(p.foto)}" alt=""></a>` : ''}${p.obs ? `<p>${esc(p.obs)}</p>` : ''}<button class="btn small" data-edit="monitoramentos:${esc(m.id)}">Abrir monitoramento</button></div>`, { maxWidth: 260 }).addTo(layerPts);
    }
    for (const pv of S.data.pluviometros) {
      if (pv.lat == null) continue;
      const ch = S.data.chuvas.filter(c => key(c.pluviometro_id) === key(pv.id)).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
      L.circleMarker([pv.lat, pv.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#2a78d6', fillOpacity: 1 }).bindTooltip(`Pluviômetro ${esc(pv.nome)}${ch[0] ? ` · última chuva ${fmtDate(ch[0].data)}: ${esc(ch[0].mm)} mm` : ''}`, { className: 'lbl' }).addTo(layerPluv);
    }
    const n = layerPts.getLayers().length; const b = $('#tg-pontos'); if (b) b.closest('label').hidden = !n;
  }
  function fazCenter(f) {
    const b = boundsOf(S.talPorFaz.get(key(f.id)) || []);
    if (b) return b.getCenter();
    return f.lat != null && f.lng != null ? L.latLng(f.lat, f.lng) : null;
  }
  function boundsOf(ts) {
    let b = null;
    for (const t of ts) { const l = layersById.get(key(t.id)); if (l) { const lb = l.getBounds(); b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast()); } }
    return b;
  }
  function syncFazMarkers() { if (!map || !map._loaded) return; const show = map.getZoom() < 12; if (show && !map.hasLayer(layerFaz)) map.addLayer(layerFaz); if (!show && map.hasLayer(layerFaz)) map.removeLayer(layerFaz); }
  // Nomes no mapa: fazendas de longe (zoom 10 a 13) e talhões de perto (zoom 14 em diante).
  // Nomes que ficariam um em cima do outro são pulados, para continuar dando para ler.
  function syncLabels() {
    if (!map || !layerLbl || !map._loaded) return;
    layerLbl.clearLayers();
    const z = map.getZoom();
    if (!S.nomesTal || z < 10) return;
    const vb = map.getBounds().pad(0.1), usados = [];
    const cabe = (c, txt, h) => {
      const p = map.latLngToContainerPoint(c), w = txt.length * 6.6 + 10, r = [p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2];
      if (usados.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) return false;
      usados.push(r); return true;
    };
    const por = (txt, cls, c) => L.marker(c, { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: null, html: `<div class="${cls}">${esc(txt)}</div>` }) }).addTo(layerLbl);
    if (z < 14) {
      for (const f of S.data.fazendas) {
        const c = fazCenter(f); if (!c || !vb.contains(c)) continue;
        const ts = S.talPorFaz.get(key(f.id)) || []; if (!ts.length || ts.every(t => !inSel(t))) continue;
        if (cabe(c, f.nome || '', 30)) por(f.nome || '', 'faz-lbl', c);
      }
      return;
    }
    const ts = S.data.talhoes.map(t => [t, layersById.get(key(t.id))]).filter(([t, l]) => l && !S.ocultos.has(grupoTal(t)[0]))
      .map(([t, l]) => [t, l.getBounds()]).filter(([, b]) => vb.contains(b.getCenter()))
      .sort((a, b) => (inSel(b[0]) - inSel(a[0])) || (b[1].getNorth() - b[1].getSouth()) * (b[1].getEast() - b[1].getWest()) - (a[1].getNorth() - a[1].getSouth()) * (a[1].getEast() - a[1].getWest()));
    let n = 0;
    for (const [t, b] of ts) {
      if (n >= 300) break;
      const c = b.getCenter();
      if (cabe(c, String(t.nome || ''), 16)) { por(t.nome || '', 'tal-lbl' + (inSel(t) ? '' : ' fora'), c); n++; }
    }
  }
  function inSel(t) {
    if (S.sel.fazenda) return key(t.fazenda_id) === key(S.sel.fazenda);
    if (S.sel.produtor) return key(t._prod) === key(S.sel.produtor);
    return true;
  }
  function styleFor(t) {
    const sel = key(t.id) === key(S.sel.talhao), on = inSel(t), [gn, c] = grupoTal(t);
    if (S.ocultos.has(gn) && !sel) return { opacity: 0, fillOpacity: 0, weight: 0 };
    return { color: sel ? '#ffffff' : c, weight: sel ? 3 : 1.5, fillColor: c, fillOpacity: sel ? 0.6 : on ? 0.38 : 0.08, opacity: on ? 1 : 0.35 };
  }
  function styleAll() { for (const t of S.data.talhoes) { const l = layersById.get(key(t.id)); if (l) l.setStyle(styleFor(t)); } syncLabels(); }
  function fitSel() {
    let ts = S.data.talhoes.filter(inSel);
    if (S.sel.talhao) ts = [get('talhoes', S.sel.talhao)].filter(Boolean);
    const b = boundsOf(ts);
    if (b) map.fitBounds(b, { padding: [30, 30], maxZoom: 17 });
  }
  function drawLegend() {
    const g = new Map();
    for (const t of S.data.talhoes) { if (!inSel(t)) continue; const [n, c] = grupoTal(t); const x = g.get(n) || { c, n: 0, a: 0 }; x.n++; x.a += num(t.area_ha); g.set(n, x); }
    let items = [...g.entries()];
    if (S.colorBy === 'atividade') items.sort((a, b) => Object.values(ATV).findIndex(s => s.l === a[0]) - Object.values(ATV).findIndex(s => s.l === b[0]));
    else if (S.colorBy === 'situacao') items.sort((a, b) => Object.values(SIT).findIndex(s => s.l === a[0]) - Object.values(SIT).findIndex(s => s.l === b[0]));
    else if (S.colorBy === 'condicao') { const ord = [...Object.keys(COND), 'Sem monitoramento']; items.sort((a, b) => ord.indexOf(a[0]) - ord.indexOf(b[0])); }
    else if (S.colorBy === 'produtor') items.sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
    else if (S.colorBy === 'vigor' && window.Vigor) { const ord = [...window.Vigor.CL.map(c => c.l).reverse(), window.Vigor.SEM.l]; items.sort((a, b) => ord.indexOf(a[0]) - ord.indexOf(b[0])); }
    else items.sort((a, b) => (a[1].c === OUTROS) - (b[1].c === OUTROS) || b[1].a - a[1].a);
    $('#legend').innerHTML = items.map(([n, x]) => `<div class="li ${S.ocultos.has(n) ? 'off' : ''}" role="button" tabindex="0" data-leg="${esc(n)}" aria-pressed="${!S.ocultos.has(n)}" title="Clique para mostrar ou esconder · ${esc(n)}: ${fmtInt(x.n)} talhões, ${fmtHa(x.a)} ha"><i class="dot" style="background:${x.c}"></i><span class="grow">${esc(n)}</span><span class="num">${fmtHa0(x.a)} ha</span></div>`).join('') || '<span class="muted">Nenhum talhão.</span>';
    const vb = $('#vg-mapa');
    if (vb && window.Vigor) { vb.hidden = S.colorBy !== 'vigor'; if (!vb.hidden) { if (S.sel.fazenda) window.Vigor.montar(vb, S.sel.fazenda, { cls: 'vg-compacto', max: 4, agendar: true }); else { delete vb.dataset.vgPan; vb.innerHTML = '<p class="vg-dica">Clique numa fazenda no mapa ou na lista para ver e atualizar o vigor dos talhões.</p>'; } } }
  }

  function selectProdutor(id) { S.sel = { produtor: id, fazenda: null, talhao: null }; afterSel(true); }
  function selectFazenda(id, fit) { const f = get('fazendas', id); S.sel = { produtor: f ? f.produtor_id : null, fazenda: id, talhao: null }; afterSel(fit); }
  function selectTalhao(id, fit) { const t = get('talhoes', id); if (!t) return; S.sel = { produtor: t._prod, fazenda: t.fazenda_id, talhao: id }; afterSel(fit); }
  function afterSel(fit) {
    if (location.hash !== '#mapa') { location.hash = 'mapa'; setTimeout(() => { styleAll(); drawLegend(); fitSel(); }, 50); }
    styleAll(); drawLegend(); renderTree(); drawSheet(); if (fit) fitSel();
  }

  function renderKpis() {
    const area = S.data.talhoes.reduce((s, t) => s + num(t.area_ha), 0);
    $('#kpis').innerHTML = [[S.data.produtores.length, 'Produtores'], [S.data.fazendas.length, 'Fazendas'], [S.data.talhoes.length, 'Talhões'], [Math.round(area), 'Hectares']]
      .map(([n, l]) => `<div class="kpi"><b>${fmtInt(n)}</b><span>${l}</span></div>`).join('');
  }
  const CHEV = '<svg class="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  function renderTree() {
    const q = ($('#q-mapa').value || '').trim().toLowerCase();
    const m = s => !q || String(s || '').toLowerCase().includes(q);
    let html = '';
    for (const p of S.data.produtores) {
      const fz = (S.fazPorProd.get(key(p.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      const pOpen = q || key(S.sel.produtor) === key(p.id);
      let inner = '', any = m(p.nome);
      for (const f of fz) {
        const ts = (S.talPorFaz.get(key(f.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
        const fm = m(f.nome) || m(f.codigo);
        const tsShow = q && !fm && !m(p.nome) ? ts.filter(t => m(t.nome)) : ts;
        if (q && !fm && !m(p.nome) && !tsShow.length) continue;
        any = true;
        const area = ts.reduce((s, t) => s + num(t.area_ha), 0);
        const fOpen = (q && tsShow.length && !fm) || key(S.sel.fazenda) === key(f.id);
        inner += `<details class="f" ${fOpen ? 'open' : ''}><summary data-f="${esc(f.id)}" class="${key(S.sel.fazenda) === key(f.id) && !S.sel.talhao ? 'sel' : ''}">${CHEV}<span class="grow">${esc(f.nome)}</span><span class="muted num">${fmtHa(area)} ha</span></summary>`
          + tsShow.map(t => `<div class="t ${key(S.sel.talhao) === key(t.id) ? 'sel' : ''}" data-t="${esc(t.id)}"><i class="dot" style="background:${corTal(t)}"></i><span class="grow">${esc(nomeTal(t))}</span><span class="num">${fmtHa(t.area_ha)}</span></div>`).join('')
          + '</details>';
      }
      if (!any) continue;
      html += `<details class="p" ${pOpen ? 'open' : ''}><summary data-p="${esc(p.id)}" class="${key(S.sel.produtor) === key(p.id) && !S.sel.fazenda ? 'sel' : ''}">${CHEV}<i class="dot" style="background:${S.colors.get(key(p.id))}"></i><span class="grow">${esc(p.nome)}</span><span class="muted num">${fz.length}</span></summary>${inner}</details>`;
    }
    $('#tree').innerHTML = html || '<p class="empty" style="padding:12px 16px">Nada encontrado.</p>';
  }
  function drawSheet() {
    const el = $('#sheet');
    const t = get('talhoes', S.sel.talhao);
    if (!t) { el.hidden = true; return; }
    const f = get('fazendas', t.fazenda_id), p = get('produtores', t._prod);
    const saf = (S.safPorTal.get(key(t.id)) || []).slice().sort((a, b) => (b.safra || '').localeCompare(a.safra || ''));
    const mon = (S.monPorTal.get(key(t.id)) || []).slice().sort((a, b) => (b.data || '').localeCompare(a.data || '')).slice(0, 6);
    const ords = (S.ordPorTal.get(key(t.id)) || []).slice().sort((a, b) => (b.data_prevista || '').localeCompare(a.data_prevista || '')).slice(0, 6);
    const sit = SIT[situacao(t)], cond = condicao(t);
    el.hidden = false;
    el.innerHTML = `<header><div class="row"><div><div class="eyebrow">${esc(f ? f.nome : '')}</div><h2>${esc(nomeTal(t))}</h2></div><button class="x" data-act="close" aria-label="Fechar">×</button></div>
        <div><span class="pill ${sit.cls}"><i class="dot" style="background:${sit.c}"></i>${esc(sit.l)}</span></div></header>
      <div class="body">
        <dl class="facts"><dt>Área</dt><dd class="num">${fmtHa(t.area_ha)} ha</dd><dt>Produtor</dt><dd>${esc(p ? p.nome : '—')}</dd>
        <dt>Cultura atual</dt><dd>${saf[0] ? esc(saf[0].cultura + (saf[0].variedade ? ' · ' + saf[0].variedade : '') + ' · ' + saf[0].safra) : '<span class="muted">Sem plantio cadastrado</span>'}</dd>
        <dt>Condição</dt><dd>${cond ? `<i class="dot" style="background:${COND[cond] || OUTROS}"></i> ${esc(cond)}` : '<span class="muted">Sem monitoramento</span>'}</dd>
        ${t.obs ? `<dt>Obs.</dt><dd>${esc(t.obs)}</dd>` : ''}<dt>Código SIMA</dt><dd class="num muted">${/^\d+$/.test(key(t.id)) ? esc(t.id) : '—'}</dd></dl>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn small primary" data-act="hist">Histórico do talhão</button><button class="btn small" data-act="ndvi">NDVI</button><button class="btn small so-edita" data-act="edit-tal">Editar talhão</button><button class="btn small so-edita" data-act="contorno">${t.geometry ? 'Editar contorno' : 'Desenhar contorno'}</button>${t.geometry ? '<button class="btn small" data-act="kml">Baixar KML</button>' : ''}</div>
        ${window.Vigor && window.Vigor.info(t).v ? `<section class="mini"><div class="sec-title">Vigor por satélite <button class="btn small" data-act="ndvi">Ver imagens</button></div>${window.Vigor.blocoTalhao(t)}</section>` : ''}
        <section class="mini"><div class="sec-title">Safras <button class="btn small so-edita" data-act="new-saf">+ Plantio</button></div>
          ${saf.length ? saf.map(s => `<div class="it" data-edit="safras:${esc(s.id)}"><div class="top"><b>${esc(s.cultura)}</b><span class="muted">${esc(s.safra)}</span></div><span class="muted">${esc(s.variedade || '')}${s.data_plantio ? ' · plantio ' + fmtDate(s.data_plantio) : ''}${s.produtividade ? ' · ' + esc(s.produtividade) : ''}</span></div>`).join('') : '<p class="empty">Nenhum plantio cadastrado.</p>'}</section>
        <section class="mini"><div class="sec-title">Monitoramentos <button class="btn small so-edita" data-act="new-mon">+ Registrar</button></div>
          ${mon.length ? mon.map(m => `<div class="it" data-edit="monitoramentos:${esc(m.id)}"><div class="top"><b>${esc(m.alvo || m.tipo)}${fazInteira(m) ? ' <span class="pill faz-int">Fazenda inteira</span>' : ''}</b><span class="muted">${fmtDate(m.data)}</span></div><span>${m.nivel ? `<span class="pill ${NIVEL_CLS[m.nivel] || ''}">${esc(m.nivel)}</span> ` : ''}<span class="muted">${esc(m.tipo || '')}${m.estadio ? ' · ' + esc(m.estadio) : ''}</span></span></div>`).join('') : '<p class="empty">Nenhum monitoramento.</p>'}</section>
        <section class="mini"><div class="sec-title">Ordens de trabalho <button class="btn small so-edita" data-act="new-ord">+ Nova</button></div>
          ${ords.length ? ords.map(o => `<div class="it" data-edit="ordens:${esc(o.id)}"><div class="top"><b>${esc(o.titulo)}</b>${atrasada(o) ? '<span class="pill bad">Atrasada</span>' : `<span class="pill ${STATUS_CLS[o.status] || ''}">${esc(o.status)}</span>`}</div><span class="muted">${esc(o.tipo || '')} · ${fmtDate(o.data_prevista)}</span></div>`).join('') : '<p class="empty">Nenhuma ordem.</p>'}</section>
      </div>`;
  }

  function viewMapa(entering) {
    initMap();
    renderKpis(); renderTree(); drawSheet();
    if (!map) return;
    if (entering || !S._drawn || S._drawnVersion !== S.version) {
      setTimeout(() => {
        map.invalidateSize();
        drawLayers();
        if (!S._drawn) { const b = boundsOf(S.data.talhoes); if (b) map.fitBounds(b, { padding: [20, 20] }); else map.setView([-19.76, -48.57], 9); }
        else if (entering && (S.sel.talhao || S.sel.fazenda)) fitSel();
        S._drawn = true; S._drawnVersion = S.version;
      }, 0);
    }
  }

  // ---------- Tabelas ----------
  function tablePage(id, opts) {
    const root = $('#v-' + id);
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>${opts.title}</h2><p>${opts.sub}</p></div><div class="head-acts">${opts.extra || ''}<button class="btn primary" data-new="${opts.kind}">+ ${NOVA[opts.kind] ? 'Nova' : 'Novo'} ${esc(NOME[opts.kind])}</button></div></div>
        ${KINDS_NOVOS.includes(opts.kind) && S.faltaTabela ? avisoBanco() : ''}
        <div class="toolbar"><input type="search" id="q-${id}" placeholder="Buscar…" aria-label="Buscar">${opts.filter ? `<select id="f-${id}" aria-label="Filtrar">${opts.filter()}</select>` : ''}<span class="count" id="c-${id}"></span></div>
        <div class="table-wrap"><table><thead><tr>${opts.cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.l}</th>`).join('')}</tr></thead><tbody id="tb-${id}"></tbody></table></div></div>`;
      $('#q-' + id, root).addEventListener('input', () => fill());
      if (opts.filter) $('#f-' + id, root).addEventListener('change', () => fill());
    } else if (opts.filter) {
      const s = $('#f-' + id, root), v = s.value; s.innerHTML = opts.filter(); s.value = v;
    }
    function fill() {
      const q = $('#q-' + id, root).value.trim().toLowerCase();
      const fv = opts.filter ? $('#f-' + id, root).value : '';
      let rows = opts.rows().filter(r => (!q || opts.text(r).toLowerCase().includes(q)) && (!fv || opts.match(r, fv)));
      $('#c-' + id, root).textContent = fmtInt(rows.length) + ' ' + (rows.length === 1 ? 'registro' : 'registros');
      const lim = rows.slice(0, 500);
      $('#tb-' + id, root).innerHTML = lim.map(r => `<tr data-row="${esc(r.id)}">${opts.cols.map(c => `<td class="${c.r ? 'r' : ''}">${c.v(r)}</td>`).join('')}</tr>`).join('')
        + (rows.length > 500 ? `<tr><td colspan="${opts.cols.length}" class="muted">Mostrando 500 de ${fmtInt(rows.length)}. Use a busca para refinar.</td></tr>` : '')
        + (rows.length ? '' : `<tr><td colspan="${opts.cols.length}" class="muted">Nenhum registro.</td></tr>`);
      $('#tb-' + id, root).onclick = e => { const tr = e.target.closest('tr[data-row]'); if (tr && !e.target.closest('button')) opts.click(tr.dataset.row); };
    }
    fill();
  }
  const prodOpts = () => '<option value="">Todos os produtores</option>' + S.data.produtores.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('');
  const areaTal = ts => ts.reduce((s, t) => s + num(t.area_ha), 0);

  function viewProdutores() {
    tablePage('produtores', {
      kind: 'produtores', title: 'Produtores', sub: 'Clientes e proprietários das fazendas.',
      rows: () => S.data.produtores, text: r => r.nome + ' ' + (r.documento || ''),
      cols: [
        { l: 'Nome', v: r => `<i class="dot" style="background:${S.colors.get(key(r.id))};margin-right:6px"></i>${esc(r.nome)}` },
        { l: 'CPF / CNPJ', v: r => esc(r.documento || '—') },
        { l: 'Fazendas', r: 1, v: r => fmtInt((S.fazPorProd.get(key(r.id)) || []).length) },
        { l: 'Talhões', r: 1, v: r => fmtInt((S.fazPorProd.get(key(r.id)) || []).reduce((s, f) => s + (S.talPorFaz.get(key(f.id)) || []).length, 0)) },
        { l: 'Área (ha)', r: 1, v: r => fmtHa((S.fazPorProd.get(key(r.id)) || []).reduce((s, f) => s + areaTal(S.talPorFaz.get(key(f.id)) || []), 0)) },
      ],
      click: id => openForm('produtores', get('produtores', id)),
    });
  }
  function viewFazendas() {
    tablePage('fazendas', {
      kind: 'fazendas', title: 'Fazendas', sub: 'Propriedades e seus talhões. Clique para ver ou editar.',
      rows: () => S.data.fazendas.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      text: r => r.nome + ' ' + (r.codigo || '') + ' ' + (r.municipio || '') + ' ' + (get('produtores', r.produtor_id)?.nome || ''),
      filter: prodOpts, match: (r, v) => key(r.produtor_id) === v,
      cols: [
        { l: 'Código', v: r => esc(r.codigo || '—') },
        { l: 'Fazenda', v: r => esc(r.nome) },
        { l: 'Produtor', v: r => esc(get('produtores', r.produtor_id)?.nome || '—') },
        { l: 'Município', v: r => esc(r.municipio || '—') },
        { l: 'Talhões', r: 1, v: r => fmtInt((S.talPorFaz.get(key(r.id)) || []).length) },
        { l: 'Área (ha)', r: 1, v: r => fmtHa(areaTal(S.talPorFaz.get(key(r.id)) || []) || r.area_ha) },
        { l: '', v: r => `<button class="btn small" data-map-faz="${esc(r.id)}">Ver no mapa</button> <button class="btn small" data-rep-faz="${esc(r.id)}">Relatório</button>` },
      ],
      click: id => openForm('fazendas', get('fazendas', id)),
    });
  }
  function viewTalhoes() {
    tablePage('talhoes', {
      kind: 'talhoes', title: 'Talhões', sub: 'Áreas de plantio com contorno no mapa.', extra: '<button class="btn so-edita" data-kml>Adicionar talhões (KML)</button> ',
      rows: () => S.data.talhoes.slice().sort((a, b) => (get('fazendas', a.fazenda_id)?.nome || '').localeCompare(get('fazendas', b.fazenda_id)?.nome || '', 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true })),
      text: r => r.nome + ' ' + (get('fazendas', r.fazenda_id)?.nome || '') + ' ' + (get('produtores', r._prod)?.nome || ''),
      filter: () => '<option value="">Todas as situações</option>' + Object.entries(SIT).map(([k, s]) => `<option value="${k}">${esc(s.l)}</option>`).join(''),
      match: (r, v) => situacao(r) === v,
      cols: [
        { l: 'Talhão', v: r => esc(nomeTal(r)) },
        { l: 'Fazenda', v: r => esc(get('fazendas', r.fazenda_id)?.nome || '—') },
        { l: 'Produtor', v: r => esc(get('produtores', r._prod)?.nome || '—') },
        { l: 'Cultura atual', v: r => { const c = culturaAtual(r); return c ? esc(c.cultura + (c.variedade ? ' · ' + c.variedade : '') + ' · ' + c.safra) : '<span class="muted">—</span>'; } },
        { l: 'Situação', v: r => { const s = SIT[situacao(r)]; return `<span class="pill ${s.cls}">${esc(s.l)}</span>`; } },
        { l: 'Área (ha)', r: 1, v: r => fmtHa(r.area_ha) },
      ],
      click: id => { const t = get('talhoes', id); if (t && t.geometry) { location.hash = 'mapa'; setTimeout(() => selectTalhao(id, true), 60); } else openForm('talhoes', t); },
    });
  }
  function viewSafras() {
    tablePage('safras', {
      kind: 'safras', title: 'Safras', sub: 'O que foi plantado em cada talhão, por safra.',
      rows: () => S.data.safras.slice().sort((a, b) => (b.safra || '').localeCompare(a.safra || '')),
      text: r => [r.safra, r.cultura, r.variedade, nomeTal(get('talhoes', r.talhao_id)), get('fazendas', get('talhoes', r.talhao_id)?.fazenda_id)?.nome].join(' '),
      filter: () => '<option value="">Todas as safras</option>' + safrasLista().map(s => `<option>${esc(s)}</option>`).join(''),
      match: (r, v) => r.safra === v,
      cols: [
        { l: 'Safra', v: r => esc(r.safra) },
        { l: 'Cultura', v: r => `<i class="dot" style="background:${CULT_COLOR[r.cultura] || OUTROS};margin-right:6px"></i>${esc(r.cultura)}` },
        { l: 'Variedade', v: r => esc(r.variedade || '—') },
        { l: 'Talhão', v: r => esc(nomeTal(get('talhoes', r.talhao_id))) },
        { l: 'Fazenda', v: r => esc(get('fazendas', get('talhoes', r.talhao_id)?.fazenda_id)?.nome || '—') },
        { l: 'Plantio', v: r => fmtDate(r.data_plantio) },
        { l: 'Colheita', v: r => fmtDate(r.data_colheita) },
        { l: 'Área (ha)', r: 1, v: r => fmtHa(r.area_ha ?? get('talhoes', r.talhao_id)?.area_ha) },
      ],
      click: id => openForm('safras', get('safras', id)),
    });
  }
  function viewMonitoramentos() {
    tablePage('monitoramentos', {
      kind: 'monitoramentos', title: 'Visitas (monitoramentos)', sub: 'Visitas de campo: pragas, doenças, estádio e condição da cultura. Para ver com fotos, use o Feed.',
      rows: () => S.data.monitoramentos.slice().sort((a, b) => (b.data || '').localeCompare(a.data || '')),
      text: r => [r.tipo, r.alvo, r.responsavel, r.obs, nomeTalMon(r), get('fazendas', fazMon(r))?.nome].join(' '),
      filter: () => '<option value="">Todos os níveis</option><option>Alto</option><option>Médio</option><option>Baixo</option>',
      match: (r, v) => r.nivel === v,
      cols: [
        { l: 'Data', v: r => fmtDate(r.data) },
        { l: 'Talhão', v: r => fazInteira(r) ? '<span class="pill faz-int">Fazenda inteira</span>' : esc(nomeTal(get('talhoes', r.talhao_id))) },
        { l: 'Fazenda', v: r => esc(get('fazendas', fazMon(r))?.nome || '—') },
        { l: 'Tipo', v: r => esc(r.tipo || '—') },
        { l: 'Alvo', v: r => esc(r.alvo || '—') },
        { l: 'Nível', v: r => r.nivel ? `<span class="pill ${NIVEL_CLS[r.nivel] || ''}">${esc(r.nivel)}</span>` : '—' },
        { l: 'Condição', v: r => r.estado_talhao ? `<i class="dot" style="background:${COND[r.estado_talhao] || OUTROS};margin-right:6px"></i>${esc(r.estado_talhao)}` : '—' },
        { l: 'Responsável', v: r => esc(nomeDe(r.responsavel) || '—') },
      ],
      click: id => openForm('monitoramentos', get('monitoramentos', id)),
    });
  }
  const ORD_GRP = {
    aplicacoes: { l: 'Aplicações', s: 'Pulverizações e aplicações de defensivos: receita, produtos, doses e condições.', tipos: ['Pulverização', 'Aplicação'], novo: 'Pulverização' },
    plantio: { l: 'Plantio', s: 'Ordens de plantio: semente, variedade, densidade e área.', tipos: ['Plantio'], novo: 'Plantio' },
    colheita: { l: 'Colheita', s: 'Ordens de colheita por talhão.', tipos: ['Colheita'], novo: 'Colheita' },
    fertilizacao: { l: 'Fertilização', s: 'Adubações de base, cobertura e foliares.', tipos: ['Fertilização', 'Adubação'], novo: 'Fertilização' },
    tratos: { l: 'Tratos culturais', s: 'Preparo de solo, cultivo, roçada e demais tratos.', tipos: ['Tratos culturais', 'Preparo de solo'], novo: 'Tratos culturais' },
    outros: { l: 'Outros', s: 'Demais operações de campo.', tipos: null, novo: 'Outro' },
  };
  const grupoOrdem = o => { for (const [g, x] of Object.entries(ORD_GRP)) if (x.tipos && x.tipos.includes(o.tipo)) return g; const tt = (S.data.tipos_trabalho || []).find(t => t.nome === o.tipo); if (tt) { const g = Object.keys(GRP_TIPO).find(k => GRP_TIPO[k] === tt.grupo); if (g) return g; } return 'outros'; };
  function viewOrdens(id = 'ordens', grp = null) {
    if (typeof id !== 'string') id = 'ordens';
    const root = $('#v-' + id), G = grp ? ORD_GRP[grp] : null;
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>${G ? esc(G.l) : 'Ordens de trabalho'}</h2><p>${G ? esc(G.s) : 'Todas as operações, por situação. Atrasadas ficam marcadas em vermelho.'}</p></div><button class="btn primary" data-new-ord="${G ? esc(G.novo) : ''}">+ Nova ordem</button></div>
        <div class="toolbar"><input type="search" class="q" placeholder="Buscar por título, produto, fazenda…" aria-label="Buscar ordens"><select class="fp" aria-label="Filtrar por produtor"></select><select class="fs" aria-label="Safra"></select><label class="chk"><input type="checkbox" class="sa"> Só atrasadas</label><span class="count"></span>${podeEditar() ? '<button type="button" class="btn ol-bt" data-ol="on">' + icon('check') + ' Selecionar várias</button>' : ''}</div>
        <div class="tiles mini-tiles"></div><div class="ol-barra" hidden></div><div class="board"></div></div>`;
      root.addEventListener('input', e => { if (!e.target.closest('.ol-modal')) viewOrdens(id, grp); });
      root.addEventListener('change', e => { if (!e.target.closest('.ol-modal')) viewOrdens(id, grp); });
      root.addEventListener('click', e => loteClique(e, root, id, grp));
    }
    const s = $('.fp', root), v = s.value; s.innerHTML = prodOpts(); s.value = v;
    const fs = $('.fs', root), vs = fs.value; fs.innerHTML = '<option value="">Todas as safras</option>' + safrasLista().map(x => `<option>${esc(x)}</option>`).join(''); fs.value = vs;
    const q = $('.q', root).value.trim().toLowerCase(), soAtr = $('.sa', root).checked;
    const rows = S.data.ordens.filter(o => {
      if (grp && grupoOrdem(o) !== grp) return false;
      const fs = fazIdsOrdem(o).map(id => get('fazendas', id)).filter(Boolean), f = { nome: fs.map(x => x.nome).join(' ') };
      if (s.value && !fs.some(x => key(x.produtor_id) === s.value)) return false;
      if (soAtr && !atrasada(o)) return false;
      if (fs.value && !(o.talhao_ids || []).some(t => (S.safPorTal.get(key(t)) || []).some(x => x.safra === fs.value))) return false;
      return !q || [o.titulo, o.tipo, o.responsavel, o.insumos, f?.nome, (o.produtos || []).map(p => p.produto).join(' ')].join(' ').toLowerCase().includes(q);
    }).sort((a, b) => (a.data_prevista || '9').localeCompare(b.data_prevista || '9'));
    $('.count', root).textContent = fmtInt(rows.length) + (rows.length === 1 ? ' ordem' : ' ordens');
    const LT = lote(id); LT.rows = rows; root.classList.toggle('ol-on', LT.on);
    const areaO = o => num(o.area_ha) || areaTal((o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean));
    const pend = rows.filter(pendente), conc = rows.filter(o => o.status === 'Concluída');
    $('.mini-tiles', root).innerHTML = [['Emitidas, a confirmar', fmtInt(pend.length), fmtHa0(pend.reduce((a, o) => a + areaO(o), 0)) + ' ha'], ['Atrasadas', fmtInt(pend.filter(atrasada).length), 'data prevista vencida', pend.some(atrasada)], ['Executadas', fmtInt(conc.length), fmtHa0(conc.reduce((a, o) => a + areaO(o), 0)) + ' ha']]
      .map(([l, val, sub, al]) => `<div class="tile ${al ? 'alert' : ''}"><span class="lbl">${l}</span><span class="val">${val}</span><span class="sub">${sub}</span></div>`).join('');
    $('.board', root).innerHTML = STATUS.map(st => {
      let it = rows.filter(o => (o.status || 'Planejada') === st);
      if (st === 'Concluída' || st === 'Cancelada') it = it.reverse();
      const todasCol = it.length && it.every(o => LT.sel.has(key(o.id)));
      return `<div class="col"><h3>${esc(st === 'Planejada' ? 'Emitida / planejada' : st)} <span class="muted num">${it.length}</span></h3>${LT.on && it.length ? `<button type="button" class="ol-col ${todasCol ? 'on' : ''}" data-ol-col="${esc(st)}"><span class="ol-ck"></span>${todasCol ? 'Desmarcar a coluna' : 'Selecionar a coluna (' + it.length + ')'}</button>` : ''}${it.slice(0, 200).map(o => {
        const nf = fazIdsOrdem(o).length; const ts = (o.talhao_ids || []).map(id => get('talhoes', id)).filter(Boolean);
        const sel = LT.on && LT.sel.has(key(o.id));
        return `<div class="card ${atrasada(o) ? 'late' : ''} ${sel ? 'ol-sel' : ''}" data-edit="ordens:${esc(o.id)}"${LT.on ? ` data-ol-id="${esc(key(o.id))}"` : ''}>${LT.on ? '<span class="ol-ck" aria-hidden="true"></span>' : ''}<b>${esc(o.titulo)}</b><small>${esc(o.tipo || '')} · ${atrasada(o) ? '<b style="color:var(--bad)">atrasada</b> · ' : ''}${fmtDate(o.data_prevista)}</small><small>${nf > 1 ? `<span class="pill info ord-nfaz">${nf} fazendas</span> ` : ''}${esc(fazNomesOrdem(o, 2))}${ts.length ? ' · ' + ts.length + (ts.length === 1 ? ' talhão' : ' talhões') + ' · ' + fmtHa(areaO(o)) + ' ha' : ''}</small>${tagsHtml(o.etiquetas)}${window.Tempo ? window.Tempo.tagOrdem(o) : ''}</div>`;
      }).join('') || '<p class="empty">Nenhuma.</p>'}</div>`;
    }).join('');
    loteBarra(root, id);
  }

  // ---------- Ordens: selecionar várias e aprovar de uma vez ----------
  const LOTES = {};
  const lote = id => LOTES[id] || (LOTES[id] = { on: false, sel: new Set(), rows: [], desfazer: null });
  function loteBarra(root, id) {
    const LT = lote(id), b = $('.ol-barra', root), bt = $('[data-ol="on"]', root); if (!b) return;
    if (bt) bt.classList.toggle('primary', LT.on);
    if (!LT.on && !LT.desfazer) { b.hidden = true; b.innerHTML = ''; return; }
    b.hidden = false;
    if (!LT.on) { b.innerHTML = `<div class="ol-info"><b>${esc(LT.desfazer.msg)}</b></div><div class="ol-acoes"><button type="button" class="btn" data-ol="desfazer">Desfazer</button><button type="button" class="btn" data-ol="fechar-aviso">OK</button></div>`; return; }
    const vis = new Map(LT.rows.map(o => [key(o.id), o]));
    for (const k of [...LT.sel]) if (!vis.has(k)) LT.sel.delete(k); // seleção acompanha os filtros
    const sel = [...LT.sel].map(k => vis.get(k)), n = sel.length;
    const ha = sel.reduce((a, o) => a + (num(o.area_ha) || areaTal((o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean))), 0);
    const pend = LT.rows.filter(pendente).length;
    b.innerHTML = `<div class="ol-info"><b>${n ? fmtInt(n) + (n === 1 ? ' ordem selecionada' : ' ordens selecionadas') : 'Toque nas ordens para selecionar'}</b><span>${n ? fmtHa0(ha) + ' ha' : 'ou use “Selecionar a coluna”'}${pend && n < pend ? ` · <button type="button" class="ol-link" data-ol="pend">selecionar todas as ${fmtInt(pend)} a confirmar</button>` : ''}${n ? ' · <button type="button" class="ol-link" data-ol="limpar">limpar</button>' : ''}</span></div>
      <div class="ol-acoes"><button type="button" class="btn" data-ol="off">Sair</button><button type="button" class="btn" data-ol="acao:Em andamento" ${n ? '' : 'disabled'}>Em andamento</button><button type="button" class="btn" data-ol="acao:Cancelada" ${n ? '' : 'disabled'}>Cancelar</button><button type="button" class="btn primary" data-ol="acao:Concluída" ${n ? '' : 'disabled'}>${icon('check')} Aprovar${n ? ' ' + fmtInt(n) : ''}</button></div>`;
  }
  function loteClique(e, root, id, grp) {
    const LT = lote(id), re = () => viewOrdens(id, grp);
    const c = LT.on && e.target.closest('[data-ol-id]');
    if (c) { e.preventDefault(); e.stopPropagation(); const k = c.dataset.olId; if (LT.sel.has(k)) LT.sel.delete(k); else LT.sel.add(k); return re(); }
    const col = e.target.closest('[data-ol-col]');
    if (col) { e.stopPropagation(); const it = LT.rows.filter(o => (o.status || 'Planejada') === col.dataset.olCol).map(o => key(o.id)); const todas = it.every(k => LT.sel.has(k)); it.forEach(k => todas ? LT.sel.delete(k) : LT.sel.add(k)); return re(); }
    const b = e.target.closest('[data-ol]'); if (!b) return;
    e.stopPropagation(); const a = b.dataset.ol;
    if (a === 'on') { LT.on = !LT.on; LT.sel.clear(); LT.desfazer = null; return re(); }
    if (a === 'off') { LT.on = false; LT.sel.clear(); return re(); }
    if (a === 'limpar') { LT.sel.clear(); return re(); }
    if (a === 'pend') { LT.rows.filter(pendente).forEach(o => LT.sel.add(key(o.id))); return re(); }
    if (a === 'fechar-aviso') { LT.desfazer = null; return re(); }
    if (a === 'desfazer') return loteDesfazer(LT, re);
    if (a.startsWith('acao:')) return loteConfirmar(LT, a.slice(5), re);
  }
  function loteConfirmar(LT, st, re) {
    const ords = LT.rows.filter(o => LT.sel.has(key(o.id))), n = ords.length; if (!n) return;
    const TXT = { 'Concluída': ['Aprovar ' + fmtInt(n) + (n === 1 ? ' ordem' : ' ordens'), 'Ficam como <b>Concluída</b> (executadas) e saem das atrasadas.', 'Aprovar'], 'Em andamento': ['Marcar ' + fmtInt(n) + ' em andamento', 'Ficam como <b>Em andamento</b>.', 'Marcar em andamento'], 'Cancelada': ['Cancelar ' + fmtInt(n) + (n === 1 ? ' ordem' : ' ordens'), 'Ficam como <b>Cancelada</b>. Nada é apagado.', 'Cancelar ordens'] }[st];
    const jaSt = ords.filter(o => (o.status || 'Planejada') === st).length;
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ol-modal" role="dialog" aria-modal="true" aria-labelledby="ol-t"><header><h2 id="ol-t">${TXT[0]}</h2><button class="x" data-close aria-label="Fechar">×</button></header>
      <div class="ol-corpo"><p>${TXT[1]}${jaSt ? ` ${fmtInt(jaSt)} já ${jaSt === 1 ? 'estava' : 'estavam'} assim e não ${jaSt === 1 ? 'muda' : 'mudam'}.` : ''}</p>
      ${st === 'Concluída' ? `<fieldset class="ol-data"><legend>Data de conclusão</legend>
        <label><input type="radio" name="ol-d" value="prev" checked> <span><b>Data prevista de cada ordem</b><small>Bom para ordens antigas que já foram feitas</small></span></label>
        <label><input type="radio" name="ol-d" value="hoje"> <span><b>Hoje</b><small>${fmtDate(today())}</small></span></label>
        <label><input type="radio" name="ol-d" value="dia"> <span><b>Outra data</b><input type="date" name="ol-dia" value="${today()}"></span></label>
        <p class="ol-nota">Ordens que já têm data de conclusão mantêm a delas.</p></fieldset>` : ''}
      <p class="ol-nota">Depois dá para desfazer pelo botão que aparece no topo da lista.</p><div class="ol-prog" hidden><span></span></div></div>
      <footer><div class="right"><button class="btn" data-close>Voltar</button><button class="btn primary" data-ok>${TXT[2]}</button></div></footer></div>`;
    document.body.appendChild(bg);
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) return bg.remove();
      if (e.target.closest('input[name=ol-dia]')) { $('input[value=dia]', bg).checked = true; return; }
      const ok = e.target.closest('[data-ok]'); if (!ok) return;
      ok.disabled = true;
      const modo = ($('input[name=ol-d]:checked', bg) || {}).value, dia = ($('input[name=ol-dia]', bg) || {}).value || today();
      const muda = ords.filter(o => (o.status || 'Planejada') !== st);
      const antes = muda.map(o => Object.assign({}, o));
      const novos = muda.map(o => { const x = Object.assign({}, o, { status: st }); if (st === 'Concluída' && !x.data_conclusao) x.data_conclusao = modo === 'prev' ? (o.data_prevista || today()) : modo === 'dia' ? dia : today(); return x; });
      const pg = $('.ol-prog', bg); pg.hidden = false;
      try {
        await Store.saveMany('ordens', novos, (k, t) => { $('span', pg).style.width = Math.round(k / t * 100) + '%'; });
        bg.remove();
        LT.on = false; LT.sel.clear();
        LT.desfazer = { antes, msg: fmtInt(novos.length) + (novos.length === 1 ? ' ordem ' : ' ordens ') + ({ 'Concluída': novos.length === 1 ? 'aprovada.' : 'aprovadas.', 'Em andamento': 'em andamento.', 'Cancelada': novos.length === 1 ? 'cancelada.' : 'canceladas.' })[st] };
        re(); toast(LT.desfazer.msg);
      } catch (er) { ok.disabled = false; pg.hidden = true; toast('Não consegui salvar: ' + (er.message || er)); }
    });
  }
  async function loteDesfazer(LT, re) {
    const d = LT.desfazer; if (!d) return;
    try { await Store.saveMany('ordens', d.antes); LT.desfazer = null; re(); toast('Pronto, as ordens voltaram como estavam.'); }
    catch (er) { toast('Não consegui desfazer: ' + (er.message || er)); }
  }

  // ---------- Módulos (cadastros do SIMA) ----------
  const nomeRef = (k, id) => { const r = get(k, id); return r ? (r.nome || r.codigo || r.titulo || key(r.id)) : '—'; };
  const fazNome = id => esc(get('fazendas', id)?.nome || '—');
  // Ordem com várias fazendas: "fazenda_ids" guarda todas; "fazenda_id" fica com a principal (compatibilidade)
  function fazIdsOrdem(o) {
    const out = [], add = id => { if (id == null || id === '') return; const k2 = key(id); if (!out.includes(k2)) out.push(k2); };
    (Array.isArray(o.fazenda_ids) ? o.fazenda_ids : []).forEach(add); add(o.fazenda_id);
    for (const id of o.talhao_ids || []) { const t = get('talhoes', id); if (t) add(t.fazenda_id); }
    return out;
  }
  const ordNaFaz = (o, fset) => fazIdsOrdem(o).some(id => fset.has(id));
  function fazNomesOrdem(o, max) {
    const ns = fazIdsOrdem(o).map(id => get('fazendas', id)?.nome).filter(Boolean);
    if (!ns.length) return '—'; if (!max || ns.length <= max) return ns.join(', ');
    return ns.slice(0, max).join(', ') + ' e mais ' + (ns.length - max);
  }
  const talNome = id => { const t = get('talhoes', id); return t ? esc(nomeTal(t)) + ' <span class="muted">· ' + fazNome(t.fazenda_id) + '</span>' : '—'; };
  const MOD = {
    insumos: { t: 'Insumos', s: 'Catálogo de produtos usados nas ordens: herbicidas, inseticidas, fertilizantes, variedades.', sort: 'nome',
      cols: [['nome', 'Produto'], ['classe', 'Classe'], ['fabricante', 'Fabricante'], ['unidade', 'Unidade'], ['principio_ativo', 'Princípio ativo'], [r => fmtInt(S.data.ordens.filter(o => (o.produtos || []).some(p => p.produto === r.nome)).length), 'Usado em ordens', 1]], filtro: 'classe' },
    maquinas: { t: 'Máquinas', s: 'Pulverizadores, tratores, colhedoras e demais equipamentos, próprios ou de terceiros.', sort: 'nome',
      cols: [['nome', 'Máquina'], ['tipo', 'Tipo'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['ano', 'Ano', 1], ['propriedade', 'Propriedade']], filtro: 'tipo' },
    aplicadores: { t: 'Empreiteiros e aplicadores', s: 'Empresas contratadas e operadores que executam as operações de campo.', sort: 'nome',
      cols: [['nome', 'Nome'], ['empresa', 'Empresa'], ['telefone', 'Telefone'], ['registro', 'Registro']] },
    depositos: { t: 'Depósitos', s: 'Armazéns de insumos, grãos e combustível.', sort: 'nome',
      cols: [['nome', 'Depósito'], ['tipo', 'Tipo'], [r => fazNome(r.fazenda_id), 'Fazenda'], ['capacidade', 'Capacidade']] },
    silobolsas: { t: 'Silobolsas', s: 'Grãos armazenados em silobolsa: enchimento, extração e situação.', sort: 'codigo',
      cols: [['codigo', 'Código'], [r => r.situacao ? `<span class="pill ${{ Cheia: 'info', 'Em extração': 'warn', Extraída: 'ok' }[r.situacao] || ''}">${esc(r.situacao)}</span>` : '—', 'Situação'], ['produto', 'Produto'], ['safra', 'Safra'], [r => fazNome(r.fazenda_id), 'Fazenda'], [r => fmtHa(r.toneladas), 't', 1], [r => { const m = ultSilo(r); return m ? `${fmtDate(m.data)} <span class="pill ${{ Bom: 'ok', 'Pequenos furos': 'warn', Danificado: 'bad', Rompido: 'bad' }[m.estado] || ''}">${esc(m.estado)}</span>` : '<span class="muted">nunca</span>'; }, 'Último monitoramento'], ['data_enchimento', 'Enchimento', 0, 'd'], ['data_extracao', 'Extração', 0, 'd']], filtro: 'situacao' },
    avancos: { t: 'Avanços de plantio e colheita', s: 'Área plantada e colhida por talhão, com produtividade.', sort: '-data',
      cols: [['data', 'Data', 0, 'd'], [r => `<span class="pill ${r.tipo === 'Colheita' ? 'warn' : 'ok'}">${esc(r.tipo || '')}</span>`, 'Tipo'], [r => talNome(r.talhao_id), 'Talhão'], ['safra', 'Safra'], [r => fmtHa(r.area_ha), 'Área (ha)', 1], [r => r.produtividade == null ? '—' : fmtHa(r.produtividade), 't/ha', 1], ['finalizado', 'Finalizado']], filtro: 'tipo' },
    controles: { t: 'Controles', s: 'Perda na colheita, falhas de plantio (Stolf), gemas por metro e estande de plantas, com cálculo automático a partir dos pontos amostrais.', sort: '-data',
      cols: [['data', 'Data', 0, 'd'], ['tipo', 'Tipo'], [r => talNome(r.talhao_id), 'Talhão'], [r => r.valor == null ? '—' : esc(String(r.valor).replace('.', ',')) + ' ' + esc(r.unidade || ''), 'Resultado', 1], [r => ctrlClasse(r), 'Classificação'], [r => r.calc && r.calc.pontos ? fmtInt(r.calc.pontos.length) : '—', 'Pontos', 1], ['responsavel', 'Responsável']], filtro: 'tipo' },
    armadilhas: { t: 'Armadilhas', s: 'Armadilhas de pragas e a última contagem.', sort: 'nome',
      cols: [['nome', 'Armadilha'], ['tipo', 'Tipo'], ['praga_alvo', 'Praga alvo'], [r => fazNome(r.fazenda_id), 'Fazenda'], ['ultima_contagem', 'Última contagem', 1], ['data_contagem', 'Data', 0, 'd']] },
    tipos_trabalho: { t: 'Tipos de trabalho', s: 'Tipos de operação usados nas ordens. Os tipos padrão já existem; cadastre aqui os seus e escolha em qual aba eles aparecem.', sort: 'nome',
      cols: [['nome', 'Tipo'], ['grupo', 'Aparece em'], [r => r.ativo === 'Não' ? '<span class="pill">Inativo</span>' : '<span class="pill ok">Ativo</span>', 'Situação'], [r => fmtInt(S.data.ordens.filter(o => o.tipo === r.nome).length), 'Ordens', 1], ['obs', 'Descrição']], filtro: 'grupo' },
    etiquetas: { t: 'Etiquetas', s: 'Marcadores para organizar e filtrar visitas e ordens (ex.: Urgente, Reaplicar).', sort: 'nome',
      cols: [[r => `<span class="tag" style="--tag:${TAG_COR[r.cor] || OUTROS}">${esc(r.nome)}</span>`, 'Etiqueta'], ['uso', 'Usar em'], [r => fmtInt(S.data.monitoramentos.filter(m => (m.etiquetas || []).includes(r.nome)).length + S.data.ordens.filter(m => (m.etiquetas || []).includes(r.nome)).length), 'Usada em', 1], ['obs', 'Descrição']] },
    pluviometros: { t: 'Pluviômetros', s: 'Pontos de medição de chuva. Os registros ficam em Chuvas e previsão.', sort: 'nome',
      cols: [['nome', 'Pluviômetro'], [r => fazNome(r.fazenda_id), 'Fazenda'], [r => r.raio_ha ? fmtHa0(r.raio_ha) + ' ha' : '—', 'Cobertura'], [r => { const c = S.data.chuvas.filter(x => key(x.pluviometro_id) === key(r.id)); return fmtInt(c.length) + ' registros · ' + fmtHa0(c.reduce((a, x) => a + num(x.mm), 0)) + ' mm'; }, 'Chuvas'], ['automatico', 'Automático']] },
  };
  function viewModulo(k) {
    const m = MOD[k];
    const cell = c => r => typeof c[0] === 'function' ? c[0](r) : c[3] === 'd' ? fmtDate(r[c[0]]) : esc(r[c[0]] ?? '—');
    tablePage(k, {
      kind: k, title: m.t, sub: m.s,
      rows: () => S.data[k].slice().sort((a, b) => m.sort[0] === '-' ? String(b[m.sort.slice(1)] || '').localeCompare(String(a[m.sort.slice(1)] || '')) : String(a[m.sort] || '').localeCompare(String(b[m.sort] || ''), 'pt-BR', { numeric: true })),
      text: r => Object.values(r).filter(v => typeof v === 'string' || typeof v === 'number').join(' '),
      filter: m.filtro ? () => `<option value="">${esc((FIELDS[k].find(f => f.k === m.filtro) || {}).l || 'Todos')}: todos</option>` + [...new Set(S.data[k].map(r => r[m.filtro]).filter(Boolean))].sort().map(v => `<option>${esc(v)}</option>`).join('') : null,
      match: (r, v) => r[m.filtro] === v,
      cols: m.cols.map(c => ({ l: c[1], r: c[2], v: cell(c) })),
      click: id => openForm(k, get(k, id)),
    });
  }
  // ---------- Liberação de Cotesia: solturas por talhão e população de broca antes e depois ----------
  function viewCotesia() {
    const root = $('#v-cotesia');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Liberação de Cotesia</h2><p>Solturas de Cotesia flavipes por talhão, comparadas com a população de broca (lagartas ≥ 1,5 cm por ha) no levantamento antes e depois.</p></div><button class="btn primary" data-new-cot>+ Nova liberação</button></div>
        <div class="kpis cot-kpis" id="cot-kpis"></div>
        <div class="toolbar"><select id="cot-faz" aria-label="Fazenda"></select><span class="count" id="cot-c"></span></div>
        <div class="table-wrap"><table><thead><tr><th>Data</th><th>Talhão</th><th>Fazenda</th><th class="r">Área (ha)</th><th class="r">Tubetes / copos</th><th class="r">Vespas/ha</th><th class="r">Broca antes</th><th class="r">Broca depois</th><th class="r">Variação</th></tr></thead><tbody id="cot-tb"></tbody></table></div>
        <p class="muted" style="font-size:12.5px">Antes: levantamento mais recente até 45 dias antes da liberação. Depois: primeiro levantamento entre 15 e 90 dias depois. Valores em lagartas ≥ 1,5 cm por ha (média das amostras da visita).</p></div>`;
      $('#cot-faz', root).addEventListener('change', () => VIEWS.cotesia());
      $('#cot-tb', root).addEventListener('click', e => { const tr = e.target.closest('tr[data-row]'); if (tr) openForm('controles', get('controles', tr.dataset.row)); });
      root.addEventListener('click', e => { if (e.target.closest('[data-new-cot]')) openForm('controles', null, { tipo: COT, embalagem: 'Tubete', data: today() }); });
    }
    const sel = $('#cot-faz', root), fv = sel.value;
    const rels = S.data.controles.filter(c => c.tipo === COT);
    const fzs = [...new Set(rels.map(cotFaz).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    sel.innerHTML = '<option value="">Todas as fazendas</option>' + fzs.map(f => `<option value="${esc(f)}" ${f === fv ? 'selected' : ''}>${esc(f)}</option>`).join('');
    const lst = rels.filter(r => !fv || cotFaz(r) === fv).sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
    const C = window.CANA, f0 = v => v == null ? '—' : fmtInt(Math.round(v));
    let area = 0, copos = 0, tubetes = 0; const reds = [];
    $('#cot-tb', root).innerHTML = lst.map(r => {
      const e = C ? C.eficiencia(r, S.data.monitoramentos) : {};
      area += num(r.area_ha); if (embCot(r) === 'Tubete') tubetes += num(r.copos); else copos += num(r.copos); if (e.red != null) reds.push(e.red);
      const vh = C ? C.vespasHa(r) : null;
      const varTxt = e.red == null ? '<span class="muted">sem dados</span>' : `<span class="pill ${e.red > 0 ? 'ok' : e.red < 0 ? 'bad' : ''}">${e.red > 0 ? '−' : e.red < 0 ? '+' : ''}${fmtInt(Math.abs(Math.round(e.red)))}%</span>`;
      return `<tr data-row="${esc(r.id)}"><td>${fmtDate(r.data)}</td><td>${esc(cotTal(r) || '—')}</td><td>${esc(cotFaz(r) || '—')}</td><td class="r">${fmtHa(r.area_ha)}</td><td class="r">${r.copos == null ? '—' : fmtInt(r.copos) + ' ' + qtdCot(r)}</td><td class="r">${f0(vh)}</td><td class="r">${e.antes ? f0(e.antes.valor) + `<br><small class="muted">${fmtDate(e.antes.data)}</small>` : '—'}</td><td class="r">${e.depois ? f0(e.depois.valor) + `<br><small class="muted">${fmtDate(e.depois.data)}</small>` : '—'}</td><td class="r">${varTxt}</td></tr>`;
    }).join('') || '<tr><td colspan="9" class="muted">Nenhuma liberação registrada. Use "+ Nova liberação" aqui ou "Liberação de Cotesia" no app do celular.</td></tr>';
    $('#cot-c', root).textContent = fmtInt(lst.length) + (lst.length === 1 ? ' liberação' : ' liberações');
    const med = reds.length ? reds.reduce((a, b) => a + b, 0) / reds.length : null;
    $('#cot-kpis', root).innerHTML = [[fmtInt(lst.length), 'Liberações'], [fmtHa(area), 'Hectares liberados'], [fmtInt(tubetes), 'Tubetes'], ...(copos ? [[fmtInt(copos), 'Copos']] : []), [med == null ? '—' : (med > 0 ? '−' : '+') + fmtInt(Math.abs(Math.round(med))) + '%', 'Variação média da broca']].map(([n, l]) => `<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join('');
  }

  function avisoBanco() {
    return `<div class="note"><b>Esta tela precisa de uma atualização do banco de dados.</b> Faça uma vez só:
      <ol><li>Clique em <b>Copiar comando</b>.</li><li>Abra o <a href="https://supabase.com/dashboard/project/xiffptiwszrtdfekqaxd/sql/new" target="_blank" rel="noopener">editor SQL do Supabase</a>.</li><li>Cole (Ctrl+V) e clique em <b>Run</b>.</li><li>Volte aqui e recarregue a página (F5).</li></ol>
      <p style="margin:8px 0 0"><button class="btn primary" data-act="copiar-sql">Copiar comando</button></p></div>`;
  }

  // ---------- Clima: chuvas registradas + previsão e histórico (Open-Meteo, sem chave) ----------
  const CL = { faz: '', cache: {} };
  function centroFaz(f) {
    let n = 0, la = 0, lo = 0;
    for (const t of S.talPorFaz.get(key(f.id)) || []) {
      const g = t.geometry; if (!g) continue;
      const ring = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null; if (!ring) continue;
      for (const c of ring) { lo += c[0]; la += c[1]; n++; }
    }
    if (n) return [la / n, lo / n];
    return f.lat != null && f.lng != null ? [num(f.lat), num(f.lng)] : null;
  }
  async function previsao(f) {
    const c = centroFaz(f); if (!c) return null;
    const k = c.map(x => x.toFixed(3)).join(',');
    if (CL.cache[k]) return CL.cache[k];
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${c[0].toFixed(4)}&longitude=${c[1].toFixed(4)}&daily=precipitation_sum,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_probability_max&past_days=30&forecast_days=7&timezone=America%2FSao_Paulo`;
    const r = await fetch(u); if (!r.ok) throw new Error('clima ' + r.status);
    return CL.cache[k] = await r.json();
  }
  function viewClima() {
    const root = $('#v-clima');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Chuvas e previsão</h2><p>Previsão do tempo por fazenda, melhores horas para aplicar e chuva medida nos pluviômetros.</p></div><button class="btn primary" data-new="chuvas">+ Registrar chuva</button></div>
        <div id="cl-aviso"></div>
        <section class="card-box"><h3>Previsão do tempo e janela de aplicação <small>fonte: Open-Meteo</small></h3>
          <div class="toolbar"><select id="cl-faz" aria-label="Fazenda"></select></div><div id="cl-prev"><p class="muted">Escolha uma fazenda.</p></div></section>
        <section class="card-box"><h3>Chuvas registradas <small id="cl-tot"></small></h3><div class="table-wrap"><table><thead><tr><th>Data</th><th>Pluviômetro</th><th class="r">mm</th><th>Granizo</th><th>Geada</th><th>Vento</th><th>Observações</th></tr></thead><tbody id="cl-tb"></tbody></table></div></section>
        <section class="card-box"><h3>Chuva acumulada por talhão <small id="cl-acu-s"></small></h3><p class="muted" style="margin:0;font-size:13px">Cada talhão usa o pluviômetro que o atende (escolhido no cadastro do pluviômetro), ou o mais próximo dentro do raio, ou o da mesma fazenda.</p><div class="table-wrap"><table><thead><tr><th>Talhão</th><th>Pluviômetro</th><th class="r">7 dias</th><th class="r">30 dias</th><th class="r">Na safra atual</th><th>Último registro</th></tr></thead><tbody id="cl-acu"></tbody></table></div></section></div>`;
      $('#cl-faz').addEventListener('change', e => { CL.faz = e.target.value; desenharPrev(); acumulados(); });
      $('#cl-tb').addEventListener('click', e => { const tr = e.target.closest('tr[data-row]'); if (tr) openForm('chuvas', get('chuvas', tr.dataset.row)); });
    }
    $('#cl-aviso').innerHTML = S.faltaTabela ? avisoBanco() : '';
    const fz = S.data.fazendas.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!CL.faz && fz[0]) CL.faz = key((S.sel.fazenda && get('fazendas', S.sel.fazenda)) ? S.sel.fazenda : fz[0].id);
    $('#cl-faz').innerHTML = fz.map(f => `<option value="${esc(f.id)}">${esc(f.nome)}</option>`).join(''); $('#cl-faz').value = CL.faz;
    const ch = S.data.chuvas.slice().sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    $('#cl-tot').textContent = fmtInt(ch.length) + ' registros · ' + fmtHa0(ch.reduce((a, x) => a + num(x.mm), 0)) + ' mm no total';
    const sn = v => v === 'Sim' ? '<span class="pill warn">Sim</span>' : '<span class="muted">Não</span>';
    $('#cl-tb').innerHTML = ch.map(c => `<tr data-row="${esc(c.id)}"><td>${fmtDate(c.data)}</td><td>${esc(nomePluv(c))}</td><td class="r">${esc(String(c.mm ?? '—').replace('.', ','))}</td><td>${sn(c.granizo)}</td><td>${sn(c.geada)}</td><td>${sn(c.vento_forte)}</td><td class="wrap">${esc(c.obs || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Nenhum registro de chuva.</td></tr>';
    desenharPrev(); acumulados();
  }
  function distKm(a, b) { const R = 6371, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dg = r(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  function pluvDoTalhao(t) {
    const pv = S.data.pluviometros, k = key(t.id);
    const exp = pv.find(p => (p.talhao_ids || []).some(x => key(x) === k)); if (exp) return exp;
    const c = centroTal(t);
    if (c) { let best = null, bd = 1e9; for (const p of pv) { if (p.lat == null || p.lng == null) continue; const d = distKm(c, [num(p.lat), num(p.lng)]); if (d <= (num(p.raio_km) || 5) && d < bd) { bd = d; best = p; } } if (best) return best; }
    return pv.find(p => key(p.fazenda_id) === key(t.fazenda_id)) || null;
  }
  function acumulados() {
    const tb = $('#cl-acu'); if (!tb) return;
    const ts = (S.talPorFaz.get(CL.faz) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
    const soma = (cs, f) => cs.filter(f).reduce((a, c) => a + num(c.mm), 0), mm = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mm';
    let semPv = 0;
    tb.innerHTML = ts.map(t => {
      const p = pluvDoTalhao(t); if (!p) { semPv++; return `<tr><td>${esc(nomeTal(t))}</td><td class="muted" colspan="5">Sem pluviômetro</td></tr>`; }
      const cs = S.data.chuvas.filter(c => key(c.pluviometro_id) === key(p.id)), cult = culturaAtual(t), ini = cult?.data_plantio || '';
      const ult = cs.map(c => c.data).sort().pop();
      return `<tr><td>${esc(nomeTal(t))}</td><td>${esc(p.nome)}</td><td class="r">${mm(soma(cs, c => diasDesde(c.data) <= 7))}</td><td class="r">${mm(soma(cs, c => diasDesde(c.data) <= 30))}</td><td class="r">${ini ? mm(soma(cs, c => (c.data || '') >= ini)) : '<span class="muted">sem plantio</span>'}</td><td>${ult ? fmtDate(ult) : '—'}</td></tr>`;
    }).join('') || '<tr><td colspan="6" class="muted">Fazenda sem talhões.</td></tr>';
    $('#cl-acu-s').textContent = fmtInt(ts.length) + ' talhões' + (semPv ? ' · ' + fmtInt(semPv) + ' sem pluviômetro' : '');
  }
  function alertasClima(fut) {
    const out = [], dd = t => new Date(t + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' });
    for (const x of fut) {
      if (x.min != null && x.min <= 3) out.push(['bad', 'Risco de geada', dd(x.t) + ': mínima de ' + Math.round(x.min) + ' °C']);
      if (num(x.mm) >= 30) out.push(['warn', 'Chuva forte', dd(x.t) + ': ' + Math.round(x.mm) + ' mm previstos']);
      if (num(x.vento) >= 40) out.push(['warn', 'Vento forte', dd(x.t) + ': até ' + Math.round(x.vento) + ' km/h']);
      if (x.max != null && x.max >= 36) out.push(['warn', 'Calor extremo', dd(x.t) + ': máxima de ' + Math.round(x.max) + ' °C']);
    }
    const seco = fut.filter(x => num(x.mm) < 1).length;
    if (fut.length >= 7 && seco === fut.length) out.push(['info', 'Sem chuva prevista', 'nenhum dia com chuva nos próximos ' + fut.length + ' dias']);
    const apl = fut.filter(x => num(x.mm) < 1 && num(x.vento) < 15).length;
    return `<div class="alertas">${out.length ? out.map(([c, t, d]) => `<span class="pill ${c}"><b>${t}</b> · ${esc(d)}</span>`).join('') : '<span class="pill ok">Sem alertas de clima para os próximos dias</span>'}<span class="muted" style="font-size:12.5px">${apl} dia(s) bons para pulverizar (sem chuva e vento abaixo de 15 km/h)</span></div>`;
  }
  async function desenharPrev() {
    const el = $('#cl-prev'), f = get('fazendas', CL.faz); if (!el || !f) return;
    if (window.Tempo) return window.Tempo.render(el, f); // previsão hora a hora e janela de aplicação (src/tempo.js)
    el.innerHTML = '<p class="muted">Carregando previsão…</p>';
    let d; try { d = await previsao(f); } catch (e) { el.innerHTML = '<p class="muted">Não foi possível carregar a previsão agora. Verifique a internet.</p>'; return; }
    if (!d || !d.daily) { el.innerHTML = '<p class="muted">Esta fazenda não tem localização (contorno de talhão ou coordenada).</p>'; return; }
    const D = d.daily, hoje = today(), dias = D.time.map((t, i) => ({ t, mm: D.precipitation_sum[i], max: D.temperature_2m_max[i], min: D.temperature_2m_min[i], vento: D.wind_speed_10m_max[i], prob: D.precipitation_probability_max?.[i] }));
    const fut = dias.filter(x => x.t >= hoje), pas = dias.filter(x => x.t < hoje);
    const tot30 = pas.reduce((a, x) => a + num(x.mm), 0), max = Math.max(1, ...pas.map(x => num(x.mm)));
    const dsem = t => new Date(t + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    el.innerHTML = alertasClima(fut) + `<div class="prev">${fut.map(x => `<div class="dia"><b>${esc(dsem(x.t))}</b><span class="mm">${num(x.mm).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm</span><span class="muted">${x.prob != null ? x.prob + '% chance' : ''}</span><span>${Math.round(x.min)}° / ${Math.round(x.max)}°</span><span class="muted">vento ${Math.round(x.vento)} km/h</span></div>`).join('')}</div>
      <h4 style="margin:6px 0 0;font-size:13px">Chuva nos últimos 30 dias: <span class="num">${tot30.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm</span> <span class="muted" style="font-weight:400">(estimativa por satélite/modelo)</span></h4>
      <div class="hist" role="img" aria-label="Chuva diária nos últimos 30 dias">${pas.map(x => `<span title="${fmtDate(x.t)}: ${num(x.mm).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm" style="height:${Math.max(2, num(x.mm) / max * 100)}%"></span>`).join('')}</div>`;
  }

  // ---------- Relatórios ----------
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
  const LIBS = { jspdf: CDN + 'jspdf/2.5.1/jspdf.umd.min.js', autotable: CDN + 'jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js', xlsx: CDN + 'xlsx/0.18.5/xlsx.full.min.js' };
  const libP = {};
  function loadLib(n) {
    return libP[n] = libP[n] || new Promise((ok, fail) => { const s = document.createElement('script'); s.src = LIBS[n]; s.onload = ok; s.onerror = () => { delete libP[n]; fail(new Error('Não carregou ' + n)); }; document.head.appendChild(s); });
  }
  const R = { prod: '', fazs: [], safra: '', de: '', ate: '', secs: { tal: true, ord: true, mon: true } };
  function repData() {
    let fazs = R.fazs.length ? R.fazs.map(id => get('fazendas', id)).filter(Boolean) : R.prod ? (S.fazPorProd.get(R.prod) || []) : S.data.fazendas;
    fazs = fazs.slice().sort((a, b) => (get('produtores', a.produtor_id)?.nome || '').localeCompare(get('produtores', b.produtor_id)?.nome || '', 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'));
    const noPeriodo = d => (!R.de || (d || '') >= R.de) && (!R.ate || (d || '') <= R.ate);
    const out = [], tot = { faz: 0, tal: 0, area: 0, pend: 0, atr: 0, conc: 0, mon: 0 };
    for (const f of fazs) {
      const p = get('produtores', f.produtor_id);
      const ts = (S.talPorFaz.get(key(f.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
      const tset = new Set(ts.map(t => key(t.id)));
      const tal = ts.map(t => {
        const c = culturaAtual(t, R.safra), m = ultimoMon(t), sit = SIT[situacao(t)], cnd = condicao(t);
        return { talhao: nomeTal(t), area: num(t.area_ha) || null, cultura: c?.cultura || '', variedade: c?.variedade || '', safra: c?.safra || '', plantio: c?.data_plantio || '', condicao: cnd || '', ult_mon: m?.data || '', situacao: sit.l };
      });
      const ords = (S.ordPorFaz.get(key(f.id)) || []).filter(o => noPeriodo(o.data_prevista)).sort((a, b) => (a.data_prevista || '').localeCompare(b.data_prevista || '')).map(o => { const multi = fazIdsOrdem(o).length > 1, tsF = (o.talhao_ids || []).map(id => get('talhoes', id)).filter(t => t && (!multi || key(t.fazenda_id) === key(f.id))); return {
        titulo: o.titulo || '', tipo: o.tipo || '', situacao: atrasada(o) ? 'Atrasada' : (o.status || 'Planejada'), prevista: o.data_prevista || '', conclusao: o.data_conclusao || '',
        area: (multi ? areaTal(tsF) : num(o.area_ha) || areaTal(tsF)) || null,
        talhoes: tsF.map(t => t.nome).join(', '),
        produtos: (o.produtos && o.produtos.length ? o.produtos.map(x => `${x.produto} ${x.dose != null ? String(x.dose).replace('.', ',') : ''} ${x.unidade || ''}`.replace(/\s+/g, ' ').trim()) : String(o.insumos || '').split(/\r?\n/).filter(Boolean)).join('; '),
        responsavel: o.responsavel || '', obs: o.obs || '', _o: o,
      }; });
      const mons = S.data.monitoramentos.filter(m => monEm(m, tset) && noPeriodo(m.data)).sort((a, b) => (b.data || '').localeCompare(a.data || '')).map(m => ({
        data: m.data || '', talhao: nomeTalMon(m), tipo: m.tipo || '', alvo: m.alvo || '', nivel: m.nivel || '', estadio: m.estadio || '', condicao: m.estado_talhao || '', responsavel: m.responsavel || '', obs: m.obs || '',
      }));
      const area = ts.reduce((s, t) => s + num(t.area_ha), 0);
      tot.faz++; tot.tal += ts.length; tot.area += area; tot.mon += mons.length;
      for (const o of ords) { if (pendente(o._o)) tot.pend++; if (atrasada(o._o)) tot.atr++; if (o._o.status === 'Concluída') tot.conc++; }
      out.push({ f, p, area, tal, ords, mons });
    }
    return { fazendas: out, tot };
  }
  const repTitulo = () => R.fazs.length === 1 ? (get('fazendas', R.fazs[0])?.nome || 'Fazenda') : R.fazs.length > 1 ? (R.prod ? (get('produtores', R.prod)?.nome || 'Produtor') + ' · ' : '') + R.fazs.length + ' fazendas' : R.prod ? (get('produtores', R.prod)?.nome || 'Produtor') : 'Todas as fazendas';
  const repFazNomes = () => R.fazs.length > 1 ? R.fazs.map(id => get('fazendas', id)?.nome).filter(Boolean).join(', ') : '';
  const repFiltro = () => [R.safra ? 'Safra ' + R.safra : 'Safra mais recente', R.de || R.ate ? 'Período ' + (R.de ? fmtDate(R.de) : 'início') + ' a ' + (R.ate ? fmtDate(R.ate) : 'hoje') : 'Todo o período'].join(' · ');
  const COLS = {
    tal: [['talhao', 'Talhão'], ['area', 'Área (ha)', 'ha'], ['cultura', 'Cultura'], ['variedade', 'Variedade'], ['safra', 'Safra'], ['plantio', 'Plantio', 'd'], ['condicao', 'Condição'], ['ult_mon', 'Últ. monitoramento', 'd'], ['situacao', 'Situação']],
    ord: [['titulo', 'Ordem'], ['tipo', 'Tipo'], ['situacao', 'Situação'], ['prevista', 'Prevista', 'd'], ['conclusao', 'Conclusão', 'd'], ['area', 'Área (ha)', 'ha'], ['talhoes', 'Talhões', 'w'], ['produtos', 'Produtos e doses', 'w']],
    mon: [['data', 'Data', 'd'], ['talhao', 'Talhão'], ['tipo', 'Tipo'], ['alvo', 'Alvo'], ['nivel', 'Nível'], ['estadio', 'Estádio'], ['condicao', 'Condição'], ['responsavel', 'Responsável'], ['obs', 'Observações', 'w']],
  };
  const SEC_NOME = { tal: 'Talhões', ord: 'Ordens de trabalho', mon: 'Monitoramentos' };
  const cellTxt = (c, v) => c[2] === 'd' ? (v ? fmtDate(v) : '') : c[2] === 'ha' ? (v == null ? '' : fmtHa(v)) : String(v ?? '');
  function viewRelatorios() {
    const root = $('#v-relatorios');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head no-print"><div><h2>Relatórios</h2><p>Escolha o produtor e uma ou mais fazendas e baixe em PDF ou Excel.</p></div>
          <div class="rep-actions"><button class="btn primary" data-rep="pdf">${icon('pdf')}Baixar PDF</button><button class="btn" data-rep="xlsx">${icon('xls')}Baixar Excel</button><button class="btn" data-rep="print">${icon('print')}Imprimir</button></div></div>
        <div class="card-box no-print"><div class="rep-controls">
          <label class="field"><span>Produtor</span><select id="r-prod"></select></label>
          <div class="field ef-field"><span>Fazendas</span><div id="r-faz"></div></div>
          <label class="field"><span>Safra (talhões)</span><select id="r-safra"></select></label>
          <label class="field"><span>Ordens e monitoramentos de</span><input type="date" id="r-de"></label>
          <label class="field"><span>até</span><input type="date" id="r-ate"></label>
        </div><div id="r-faz-chips"></div><div class="rep-checks"><span class="muted">Incluir:</span>${Object.entries(SEC_NOME).map(([k, l]) => `<label><input type="checkbox" data-sec="${k}" checked> ${l}</label>`).join('')}</div></div>
        <div id="r-prev"></div></div>`;
      root.addEventListener('change', e => {
        if (e.target.id === 'r-prod') { R.prod = e.target.value; R.fazs = []; }
        else if (e.target.id === 'r-safra') R.safra = e.target.value;
        else if (e.target.id === 'r-de') R.de = e.target.value;
        else if (e.target.id === 'r-ate') R.ate = e.target.value;
        else if (e.target.dataset.sec) R.secs[e.target.dataset.sec] = e.target.checked;
        viewRelatorios();
      });
      root.addEventListener('click', async e => {
        const b = e.target.closest('[data-rep]'); if (!b) return;
        if (b.dataset.rep === 'print') { window.print(); return; }
        const txt = b.innerHTML; b.disabled = true; b.textContent = 'Gerando…';
        try { if (b.dataset.rep === 'pdf') await gerarPDF(); else await gerarExcel(); }
        catch (err) { console.error(err); toast('Não foi possível gerar o arquivo. Verifique a internet e tente de novo.'); }
        finally { b.disabled = false; b.innerHTML = txt; }
      });
    }
    $('#r-prod').innerHTML = prodOpts(); $('#r-prod').value = R.prod;
    const fz = (R.prod ? (S.fazPorProd.get(R.prod) || []) : S.data.fazendas).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    R.fazs = R.fazs.filter(id => fz.some(f => key(f.id) === id));
    window.EscFaz.montar($('#r-faz'), { fazs: fz, sel: R.fazs, chips: $('#r-faz-chips'), mudar: ids => { R.fazs = ids; viewRelatorios(); } });
    $('#r-safra').innerHTML = '<option value="">Mais recente de cada talhão</option>' + safrasLista().map(s => `<option>${esc(s)}</option>`).join(''); $('#r-safra').value = R.safra;
    $('#r-de').value = R.de; $('#r-ate').value = R.ate;
    const D = repData(), t = D.tot;
    const logo = $('.login-logo.logo-claro')?.getAttribute('src') || '';
    const MAX = 25;
    $('#r-prev').innerHTML = `<article class="report">
      <div class="rep-head"><img src="${esc(logo)}" alt="InovaAgro"><div class="t"><b>${esc(repTitulo())}</b><span class="muted">${repFazNomes() ? esc(repFazNomes()) + '<br>' : ''}${esc(repFiltro())} · emitido em ${fmtDate(today())}</span></div></div>
      <div class="rep-sum">${[[t.faz, 'Fazendas'], [t.tal, 'Talhões'], [fmtHa0(t.area), 'Hectares'], [t.pend, 'Ordens pendentes'], [t.atr, 'Ordens atrasadas'], [t.mon, 'Monitoramentos']].map(([v, l]) => `<div><b>${typeof v === 'number' ? fmtInt(v) : v}</b><span>${l}</span></div>`).join('')}</div>
      ${D.fazendas.slice(0, MAX).map(x => `<section class="faz"><h3>${esc(x.f.nome)}</h3><span class="muted">${esc(x.p?.nome || '')}${x.f.municipio ? ' · ' + esc(x.f.municipio) : ''}${x.f.codigo ? ' · código ' + esc(x.f.codigo) : ''} · ${fmtInt(x.tal.length)} talhões · ${fmtHa(x.area)} ha</span>
        ${Object.keys(SEC_NOME).filter(k => R.secs[k]).map(k => { const rows = k === 'tal' ? x.tal : k === 'ord' ? x.ords : x.mons; return `<h4>${SEC_NOME[k]} (${rows.length})</h4>` + (rows.length ? `<div class="table-wrap"><table><thead><tr>${COLS[k].map(c => `<th class="${c[2] === 'ha' ? 'r' : ''}">${c[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${COLS[k].map(c => `<td class="${c[2] === 'ha' ? 'r' : c[2] === 'w' ? 'wrap' : ''}">${esc(cellTxt(c, r[c[0]]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nenhum registro.</p>'); }).join('')}
      </section>`).join('')}
      ${D.fazendas.length > MAX ? `<p class="muted">Prévia mostra ${MAX} de ${fmtInt(D.fazendas.length)} fazendas. O PDF e o Excel trazem todas.</p>` : ''}
      ${D.fazendas.length ? '' : '<p class="empty">Nenhuma fazenda encontrada.</p>'}
    </article>`;
  }
  function imgDataUrl(sel) {
    const img = $(sel); if (!img || !img.complete || !img.naturalWidth) return null;
    try { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); return { url: c.toDataURL('image/png'), w: img.naturalWidth, h: img.naturalHeight }; } catch (e) { return null; }
  }
  const nomeArq = ext => ('relatorio-' + repTitulo() + '-' + today()).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').toLowerCase() + '.' + ext;
  async function gerarPDF() {
    await loadLib('jspdf'); await loadLib('autotable');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 12;
    const VERDE = [94, 129, 69], LIMA = [177, 210, 67], TINTA = [32, 30, 30], CINZA = [100, 106, 95];
    const D = repData(), t = D.tot;
    const logo = imgDataUrl('.login-logo.logo-claro');
    if (logo) doc.addImage(logo.url, 'PNG', M, M, 60, 60 * logo.h / logo.w);
    else { doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...VERDE); doc.text('InovaAgro', M, M + 8); }
    doc.setTextColor(...TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
    doc.text(repTitulo(), W - M, M + 5, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...CINZA);
    doc.text(repFiltro() + ' · emitido em ' + fmtDate(today()), W - M, M + 10, { align: 'right' });
    if (repFazNomes()) { doc.setFontSize(8); const ln = doc.splitTextToSize('Fazendas: ' + repFazNomes(), W - 2 * M - 70); doc.text(ln.length > 1 ? ln[0].replace(/,?\s*\S*$/, '') + '…' : ln[0], W - M, M + 14, { align: 'right' }); }
    doc.setDrawColor(...VERDE); doc.setLineWidth(0.8); doc.line(M, M + 16, W - M, M + 16);
    // resumo
    const sum = [[t.faz, 'Fazendas'], [t.tal, 'Talhões'], [fmtHa0(t.area), 'Hectares'], [t.pend, 'Ordens pendentes'], [t.atr, 'Ordens atrasadas'], [t.mon, 'Monitoramentos']];
    const bw = (W - 2 * M - 5 * 4) / 6;
    sum.forEach(([v, l], i) => {
      const x = M + i * (bw + 4), y = M + 19;
      doc.setFillColor(237, 241, 230); doc.roundedRect(x, y, bw, 15, 2, 2, 'F');
      doc.setFillColor(...(i === 4 && t.atr ? [208, 59, 59] : LIMA)); doc.rect(x, y, 1.2, 15, 'F');
      doc.setTextColor(...TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(typeof v === 'number' ? fmtInt(v) : v, x + 4, y + 7);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.text(l.toUpperCase(), x + 4, y + 12);
    });
    let y = M + 42;
    const secs = Object.keys(SEC_NOME).filter(k => R.secs[k]);
    for (const x of D.fazendas) {
      if (y > H - 40) { doc.addPage(); y = M + 4; }
      doc.setTextColor(...VERDE); doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.text(x.f.nome, M, y);
      doc.setTextColor(...CINZA); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
      doc.text([x.p?.nome, x.f.municipio, x.f.codigo ? 'código ' + x.f.codigo : '', fmtInt(x.tal.length) + ' talhões', fmtHa(x.area) + ' ha'].filter(Boolean).join(' · '), M, y + 5);
      y += 8;
      for (const k of secs) {
        const rows = k === 'tal' ? x.tal : k === 'ord' ? x.ords : x.mons;
        if (y > H - 30) { doc.addPage(); y = M + 4; }
        doc.setTextColor(...TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text(`${SEC_NOME[k]} (${rows.length})`, M, y + 3);
        y += 5;
        if (!rows.length) { doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text('Nenhum registro.', M, y + 3); y += 7; continue; }
        doc.autoTable({
          startY: y, margin: { left: M, right: M, top: M + 4, bottom: 14 },
          head: [COLS[k].map(c => c[1])], body: rows.map(r => COLS[k].map(c => cellTxt(c, r[c[0]]))),
          styles: { fontSize: 7.5, cellPadding: 1.4, textColor: TINTA, lineColor: [217, 223, 208], lineWidth: 0.1, overflow: 'linebreak' },
          headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [246, 248, 242] },
          columnStyles: Object.fromEntries(COLS[k].map((c, i) => [i, c[2] === 'ha' ? { halign: 'right' } : c[2] === 'w' ? { cellWidth: k === 'ord' ? 70 : 60 } : {}])),
          didParseCell: d => { if (d.section === 'body' && d.cell.raw === 'Atrasada') { d.cell.styles.textColor = [176, 38, 30]; d.cell.styles.fontStyle = 'bold'; } },
        });
        y = doc.lastAutoTable.finalY + 6;
      }
      y += 4;
    }
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.setFont('helvetica', 'normal');
      doc.setFillColor(...LIMA); doc.rect(0, H - 3, W, 3, 'F');
      doc.text('InovaAgro Consultoria Agrícola · ' + repTitulo(), M, H - 6);
      doc.text('Página ' + i + ' de ' + n, W - M, H - 6, { align: 'right' });
    }
    doc.save(nomeArq('pdf'));
    toast('PDF gerado.');
  }
  async function gerarExcel() {
    await loadLib('xlsx');
    const X = window.XLSX, wb = X.utils.book_new(), D = repData();
    const base = x => ({ 'Produtor': x.p?.nome || '', 'Fazenda': x.f.nome, 'Código': x.f.codigo || '' });
    const conv = (c, v) => c[2] === 'd' ? (v ? fmtDate(v) : '') : c[2] === 'ha' ? (v == null ? null : Math.round(v * 100) / 100) : v;
    const resumo = D.fazendas.map(x => Object.assign(base(x), { 'Município': x.f.municipio || '', 'Talhões': x.tal.length, 'Área (ha)': Math.round(x.area * 100) / 100, 'Ordens pendentes': x.ords.filter(o => pendente(o._o)).length, 'Ordens atrasadas': x.ords.filter(o => atrasada(o._o)).length, 'Monitoramentos': x.mons.length }));
    const addSheet = (nome, rows) => { const ws = X.utils.json_to_sheet(rows.length ? rows : [{ 'Sem registros': '' }]); const keys = Object.keys(rows[0] || {}); ws['!cols'] = keys.map(k => ({ wch: Math.min(60, Math.max(k.length + 2, ...rows.slice(0, 200).map(r => String(r[k] ?? '').length + 1))) })); X.utils.book_append_sheet(wb, ws, nome); };
    addSheet('Resumo', resumo);
    for (const k of Object.keys(SEC_NOME).filter(k => R.secs[k])) {
      const rows = [];
      for (const x of D.fazendas) for (const r of (k === 'tal' ? x.tal : k === 'ord' ? x.ords : x.mons)) rows.push(Object.assign(base(x), Object.fromEntries(COLS[k].map(c => [c[1], conv(c, r[c[0]])]))));
      addSheet(SEC_NOME[k].replace('Ordens de trabalho', 'Ordens'), rows);
    }
    X.writeFile(wb, nomeArq('xlsx'));
    toast('Planilha gerada.');
  }

  // ---------- Equipe e permissões ----------
  const SQL_EQUIPE = /*SQL_EQUIPE*/'';
  const E = { lista: null, erro: null, carregando: false };
  async function carregarEquipe() {
    E.carregando = true;
    try { E.lista = await SB.membros(); E.erro = null; } catch (e) { E.erro = e; E.lista = null; }
    E.carregando = false; if (current === 'equipe') viewEquipe();
  }
  function viewEquipe(entering) {
    const root = $('#v-equipe');
    const head = `<div class="page-head"><div><h2>Equipe e permissões</h2><p>Quem pode entrar no sistema e o que cada pessoa pode fazer.</p></div></div>`;
    const roles = `<div class="roles">${Object.entries(PAPEIS).map(([k, p]) => `<div><b>${p.l}</b><span class="muted">${p.d}</span></div>`).join('')}</div>`;
    if (!SB.on) { root.innerHTML = `<div class="page">${head}${roles}<p class="note">O cadastro da equipe funciona na versão online do sistema, com login.</p></div>`; return; }
    if (entering && !E.carregando) { carregarEquipe(); }
    if (S.equipePendente || (E.erro && !E.lista)) {
      root.innerHTML = `<div class="page">${head}<div class="note"><b>Falta um passo para ativar esta tela.</b> É preciso atualizar o banco de dados uma única vez:
        <ol><li>Clique em <b>Copiar comando</b> aqui embaixo.</li><li>Abra o <a href="https://supabase.com/dashboard/project/xiffptiwszrtdfekqaxd/sql/new" target="_blank" rel="noopener">editor SQL do Supabase</a> (entre com sua conta).</li><li>Cole o comando na área de texto (Ctrl+V) e clique em <b>Run</b>.</li><li>Volte aqui e recarregue a página (F5).</li></ol>
        <p style="margin:8px 0 0"><button class="btn primary" data-act="copiar-sql">Copiar comando</button></p></div>${roles}</div>`;
      return;
    }
    if (!E.lista) { root.innerHTML = `<div class="page">${head}<p class="muted">Carregando equipe…</p></div>`; return; }
    const eu = (SB.user?.email || '').toLowerCase();
    root.innerHTML = `<div class="page">${head}${roles}
      <section class="card-box"><h3>Adicionar pessoa</h3>
        <form class="team-add" id="team-add"><label class="field"><span>E-mail</span><input type="email" name="email" required placeholder="nome@empresa.com"></label>
          <label class="field"><span>Nome</span><input type="text" name="nome" placeholder="Ex.: João (técnico)"></label>
          <label class="field"><span>Permissão</span><select name="papel">${Object.entries(PAPEIS).map(([k, p]) => `<option value="${k}" ${k === 'editor' ? 'selected' : ''}>${p.l}</option>`).join('')}</select></label>
          <button class="btn primary" type="submit">Adicionar</button></form>
        <p class="muted" style="margin:0;font-size:13px">Depois de adicionar, envie o endereço do sistema para a pessoa. No primeiro acesso ela digita este e-mail, escolhe uma senha e clica em <b>Primeiro acesso: criar minha senha</b>.</p></section>
      <div class="table-wrap"><table><thead><tr><th>E-mail</th><th>Nome</th><th>Permissão</th><th>Fazendas que vê</th><th>Acesso</th><th></th></tr></thead><tbody>
        ${E.lista.map(m => { const self = m.email.toLowerCase() === eu; return `<tr data-email="${esc(m.email)}"><td>${esc(m.email)}${self ? ' <span class="pill info">você</span>' : ''}</td><td><input type="text" class="team-nome" data-m="nome" value="${esc(m.nome || '')}" placeholder="Escreva o nome" aria-label="Nome de ${esc(m.email)}"></td>
          <td><select data-m="papel" ${self ? 'disabled title="Você não pode mudar a própria permissão"' : ''}>${Object.entries(PAPEIS).map(([k, p]) => `<option value="${k}" ${m.papel === k ? 'selected' : ''}>${p.l}</option>`).join('')}${PAPEIS[m.papel] ? '' : `<option selected>${esc(m.papel)}</option>`}</select></td>
          <td>${m.papel === 'admin' ? '<span class="muted">Todas (administrador)</span>' : `<button class="btn small" data-m="faz" ${S.faltaFazPerm ? 'disabled title="Rode a atualização do banco para liberar"' : ''}>${(m.fazendas || []).length ? fmtInt(m.fazendas.length) + ' fazenda(s)' : 'Todas'}</button>`}</td>
          <td>${m.ativo === false ? '<span class="pill">Bloqueado</span>' : '<span class="pill ok">Ativo</span>'}</td>
          <td>${self ? '' : `<button class="btn small" data-m="ativo">${m.ativo === false ? 'Liberar' : 'Bloquear'}</button> <button class="btn small danger" data-m="del">Remover</button>`}</td></tr>`; }).join('')}
      </tbody></table></div></div>`;
    $('#team-add').addEventListener('submit', async e => {
      e.preventDefault(); const fd = new FormData(e.target);
      const email = String(fd.get('email') || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('Digite um e-mail válido.'); return; }
      if (E.lista.some(m => m.email.toLowerCase() === email)) { toast('Este e-mail já está na equipe.'); return; }
      try { await SB.addMembro({ email, nome: String(fd.get('nome') || '').trim() || null, papel: fd.get('papel') }); toast('Pessoa adicionada.'); carregarEquipe(); }
      catch (err) { toast('Não foi possível adicionar: ' + (err.message || err)); }
    });
  }
  function escolherFazendas(m) {
    const sel = new Set((m.fazendas || []).map(String)), bg = document.createElement('div'); bg.className = 'modal-bg';
    const grupos = S.data.produtores.slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')).map(p => [p, (S.fazPorProd.get(key(p.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))]).filter(x => x[1].length);
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="fz-t"><header><h2 id="fz-t">Fazendas de ${esc(m.nome || m.email)}</h2><button class="x" data-close aria-label="Fechar">×</button></header>
      <div style="padding:12px 18px;display:grid;gap:10px"><p class="muted" style="margin:0;font-size:13px">Marque as fazendas que esta pessoa pode ver e editar. Sem nenhuma marcada, ela vê todas. A regra vale no banco de dados, não só na tela.</p>
      <input type="search" placeholder="Buscar fazenda…" data-fz-q aria-label="Buscar fazenda">
      <div class="fz-list">${grupos.map(([p, fs]) => `<details open><summary><label><input type="checkbox" data-fz-prod="${esc(p.id)}"> <b>${esc(p.nome)}</b> <span class="muted">(${fs.length})</span></label></summary>${fs.map(f => `<label class="fz-it"><input type="checkbox" data-fz="${esc(f.id)}" data-prod="${esc(p.id)}" ${sel.has(key(f.id)) ? 'checked' : ''}> ${esc(f.nome)}</label>`).join('')}</details>`).join('')}</div></div>
      <footer><button class="btn" data-fz-todas>Liberar todas</button><div class="right"><button class="btn" data-close>Cancelar</button><button class="btn primary" data-fz-save>Salvar</button></div></footer></div>`;
    document.body.appendChild(bg);
    const sync = () => bg.querySelectorAll('[data-fz-prod]').forEach(c => { const its = [...bg.querySelectorAll(`[data-fz][data-prod="${c.dataset.fzProd}"]`)]; c.checked = its.every(i => i.checked); c.indeterminate = !c.checked && its.some(i => i.checked); });
    sync();
    bg.addEventListener('change', e => { const c = e.target.closest('[data-fz-prod]'); if (c) bg.querySelectorAll(`[data-fz][data-prod="${c.dataset.fzProd}"]`).forEach(i => i.checked = c.checked); sync(); });
    bg.addEventListener('input', e => { if (!e.target.matches('[data-fz-q]')) return; const q = e.target.value.toLowerCase(); bg.querySelectorAll('.fz-it').forEach(l => l.hidden = q && !l.textContent.toLowerCase().includes(q)); });
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) return bg.remove();
      const todas = e.target.closest('[data-fz-todas]'), salvar = e.target.closest('[data-fz-save]'); if (!todas && !salvar) return;
      const lista = todas ? null : [...bg.querySelectorAll('[data-fz]:checked')].map(i => i.dataset.fz);
      try { await SB.updMembro(m.email, { fazendas: lista && lista.length ? lista : null }); toast(lista && lista.length ? 'Acesso limitado a ' + lista.length + ' fazenda(s).' : 'Acesso a todas as fazendas.'); bg.remove(); carregarEquipe(); }
      catch (err) { toast('Não foi possível salvar: ' + (err.message || err)); }
    });
  }
  async function acaoEquipe(e) {
    const tr = e.target.closest('tr[data-email]'); if (!tr) return;
    const email = tr.dataset.email, m = E.lista.find(x => x.email === email), el = e.target.closest('[data-m]'); if (!el || !m) return;
    try {
      if (el.dataset.m === 'nome') { if (e.type !== 'change') return; const nome = el.value.trim(); await SB.updMembro(email, { nome: nome || null }); m.nome = nome; toast('Nome salvo.'); carregarNomes().catch(() => {}); return; }
      if (el.dataset.m === 'papel' && e.type === 'change') { await SB.updMembro(email, { papel: el.value }); toast('Permissão alterada.'); }
      else if (el.dataset.m === 'faz' && e.type === 'click') { escolherFazendas(m); return; }
      else if (el.dataset.m === 'ativo' && e.type === 'click') { await SB.updMembro(email, { ativo: m.ativo === false }); toast(m.ativo === false ? 'Acesso liberado.' : 'Acesso bloqueado.'); }
      else if (el.dataset.m === 'del' && e.type === 'click') { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Confirmar'; return; } await SB.delMembro(email); toast('Removido da equipe.'); }
      else return;
    } catch (err) { toast(/ultimo|último/i.test(err.message || '') ? 'Precisa existir pelo menos um administrador ativo.' : 'Não foi possível alterar: ' + (err.message || err)); }
    carregarEquipe();
  }

  // ---------- Formulários ----------
  function fazOptions(sel) {
    return '<option value="">Selecione…</option>' + S.data.produtores.map(p => `<optgroup label="${esc(p.nome)}">${(S.fazPorProd.get(key(p.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(f => `<option value="${esc(f.id)}" ${key(f.id) === key(sel) ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</optgroup>`).join('');
  }
  function talOptions(sel, comFaz) {
    return '<option value="">Selecione…</option>' + S.data.fazendas.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(f => {
      const ts = (S.talPorFaz.get(key(f.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
      const fi = comFaz ? `<option value="faz:${esc(f.id)}" ${'faz:' + key(f.id) === String(sel) ? 'selected' : ''}>▣ Fazenda inteira (${esc(f.nome)}) · ${fmtInt(ts.length)} talhões · ${fmtHa(ts.reduce((a, t) => a + num(t.area_ha), 0))} ha</option>` : '';
      return ts.length || comFaz ? `<optgroup label="${esc(f.nome)}">${fi}${ts.map(t => `<option value="${esc(t.id)}" ${key(t.id) === key(sel) ? 'selected' : ''}>${esc(nomeTal(t))} · ${fmtHa(t.area_ha)} ha</option>`).join('')}</optgroup>` : '';
    }).join('');
  }
  function talChecks(fazId, sel) {
    const ts = (S.talPorFaz.get(key(fazId)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
    const set = new Set((sel || []).map(key));
    for (const id of set) { const t = get('talhoes', id); if (t && key(t.fazenda_id) !== key(fazId)) ts.push(Object.assign({}, t, { nome: nomeTal(t) + ' (' + (get('fazendas', t.fazenda_id)?.nome || '') + ')' })); }
    return ts.length ? ts.map(t => `<label><input type="checkbox" name="talhao_ids" value="${esc(t.id)}" ${set.has(key(t.id)) ? 'checked' : ''}>${esc(nomeTal(t))}</label>`).join('') : '<span class="muted">Escolha a fazenda primeiro.</span>';
  }
  // Talhões agrupados por fazenda (ordem com uma ou várias fazendas)
  function talChecksFazs(fids, sel) {
    if (!fids.length) return '<span class="muted tg-vazio">Escolha uma ou mais fazendas para ver os talhões.</span>';
    const set = new Set((sel || []).map(key));
    return fids.map(fid => {
      const f = get('fazendas', fid), ts = (S.talPorFaz.get(key(fid)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
      return `<div class="ofz-g" data-tg="${esc(key(fid))}"><div class="tg-h"><span class="tg-n"><b>${esc(f?.nome || 'Fazenda')}</b><small data-tg-cont></small></span>${ts.length ? '<button type="button" class="tg-todos" data-tg-todos></button>' : ''}</div><div class="checks tg-checks">${ts.length ? ts.map(t => `<label><input type="checkbox" name="talhao_ids" value="${esc(t.id)}" ${set.has(key(t.id)) ? 'checked' : ''}>${esc(nomeTal(t))}</label>`).join('') : '<span class="muted">Fazenda sem talhões cadastrados.</span>'}</div></div>`;
    }).join('');
  }
  function tgContar(box) {
    for (const g of box.querySelectorAll('.ofz-g')) {
      const all = [...g.querySelectorAll('input[name="talhao_ids"]')], on = all.filter(i => i.checked), ha = on.reduce((a, i) => a + num(get('talhoes', i.value)?.area_ha), 0);
      const c = $('[data-tg-cont]', g); if (c) c.textContent = all.length ? `${on.length} de ${all.length} talhões${on.length ? ' · ' + fmtHa(ha) + ' ha' : ''}` : '';
      const b = $('[data-tg-todos]', g); if (b) b.textContent = on.length === all.length ? 'Desmarcar todos' : 'Marcar todos';
      g.classList.toggle('ofz-g-on', on.length > 0);
    }
  }
  // Condições da aplicação com sinal: temperatura < 30, umidade > 55, vento < 10
  const COND_OPS = [['<', 'menor que'], ['≤', 'até'], ['=', 'igual a'], ['≥', 'pelo menos'], ['>', 'maior que']];
  const COND_ANTIGO = { temperatura_c: '', umidade_pct: '>', vento_kmh: '' }; // como as ordens antigas eram mostradas
  function condTxt(o, k, un, pdf) { const v = o[k]; if (v == null || v === '') return ''; let op = o[k + '_op'] ?? COND_ANTIGO[k] ?? ''; if (pdf) op = op.replace('≤', '<=').replace('≥', '>='); return (op ? op + ' ' : '') + Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + un; }
  function fieldHtml(f, v) {
    const id = 'fld-' + f.k, req = f.req ? ' required' : '', ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
    let input;
    switch (f.t) {
      case 'textarea': input = `<textarea id="${id}" name="${f.k}"${ph}${req}>${esc(v)}</textarea>`; break;
      case 'number': input = `<input type="number" step="any" id="${id}" name="${f.k}" value="${esc(v)}"${req}>`; break;
      case 'cond': { const op = f.opAtual || f.op; input = `<span class="cond-in"><select name="${f.k}_op" aria-label="${esc(f.l)}: menor ou maior">${COND_OPS.map(([o, d]) => `<option value="${o}" ${o === op ? 'selected' : ''} title="${d}">${o}</option>`).join('')}</select><input type="number" step="any" inputmode="decimal" id="${id}" name="${f.k}" value="${esc(v)}" placeholder="${f.op === '>' ? 'mínimo' : 'máximo'}"${req}></span>`; break; }
      case 'date': input = `<input type="date" id="${id}" name="${f.k}" value="${esc(v)}"${req}>`; break;
      case 'select': input = `<select id="${id}" name="${f.k}"${req}><option value="">Selecione…</option>${f.opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}${v && !f.opts.includes(v) ? `<option selected>${esc(v)}</option>` : ''}</select>`; break;
      case 'produtor': input = `<select id="${id}" name="${f.k}"${req}><option value="">Selecione…</option>${S.data.produtores.map(p => `<option value="${esc(p.id)}" ${key(p.id) === key(v) ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>`; break;
      case 'fazenda': input = `<select id="${id}" name="${f.k}"${req}>${fazOptions(v)}</select>`; break;
      case 'talhao': input = `<select id="${id}" name="${f.k}"${req}>${talOptions(v)}</select>`; break;
      case 'talhaoFaz': input = `<select id="${id}" name="${f.k}"${req}>${talOptions(v, true)}</select><small class="muted fld-dica">Escolha um talhão ou, no começo de cada fazenda, <b>Fazenda inteira</b> para registrar a visita na fazenda toda.</small>`; break;
      case 'fazlivre': input = `<input type="text" list="dl-${id}" id="${id}" name="${f.k}" value="${esc(v)}" autocomplete="off"${ph}${req}><datalist id="dl-${id}">${S.data.fazendas.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(x => `<option value="${esc(x.nome)}"></option>`).join('')}</datalist>`; break;
      case 'tallivre': input = `<input type="text" list="dl-${id}" id="${id}" name="${f.k}" value="${esc(v)}" autocomplete="off"${ph}${req}><datalist id="dl-${id}"></datalist>`; break;
      case 'ref': input = `<select id="${id}" name="${f.k}"${req}><option value="">Selecione…</option>${(S.data[f.kind] || []).slice().sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR')).map(r => `<option value="${esc(r.id)}" ${key(r.id) === key(v) ? 'selected' : ''}>${esc(r.nome || r.codigo || r.id)}</option>`).join('')}</select>`; break;
      case 'tags': { const sel = new Set(v || []); const tg = S.data.etiquetas.slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')); return `<div class="field full" style="display:grid;gap:4px"><span style="font-size:13px;font-weight:500;color:var(--muted)">${f.l}</span><div class="tagpick">${tg.map(t => `<label class="tag" style="--tag:${TAG_COR[t.cor] || OUTROS}"><input type="checkbox" name="${f.k}" value="${esc(t.nome)}" ${sel.has(t.nome) ? 'checked' : ''}> ${esc(t.nome)}</label>`).join('') || '<span class="muted" style="font-size:13px">Nenhuma etiqueta cadastrada. Crie em Administração → Etiquetas.</span>'}</div></div>`; }
      case 'produtos': return produtosHtml(v);
      case 'exec': return '<div class="field full exec-ed" data-exec></div>';
      case 'silo': return siloHtml(v);
      case 'calc': return '<div class="field full ctrl-ed" data-ctrl></div>';
      case 'fazendas': return `<div class="field full ofz"><span class="ofz-l">${f.l}${f.req ? ' <b>*</b>' : ''} <small>uma ou mais</small></span><div class="ofz-campo"></div><div class="ofz-chips"></div><input type="hidden" id="${id}" name="${f.k}" value="${esc((v || []).join(','))}"></div>`;
      case 'talhoes': return `<div class="field full" style="display:grid;gap:4px"><span style="font-size:13px;font-weight:500;color:var(--muted)">${f.l}</span><div class="${f.porFaz ? 'tgs' : 'checks'}" id="${id}">${v}</div></div>`;
      default: input = `<input type="text" id="${id}" name="${f.k}" value="${esc(v)}"${ph}${req}>`;
    }
    return `<label class="field ${f.full ? 'full' : ''}"><span>${f.l}${f.req ? ' <b>*</b>' : ''}</span>${input}</label>`;
  }
  function detalhes(kind, r) {
    const rows = [];
    if (kind === 'monitoramentos') {
      if (r.estado_hidrico) rows.push(['Estado hídrico', esc(r.estado_hidrico)]);
      if (r.produtividade_estimada) rows.push(['Produtividade estimada', esc(r.produtividade_estimada.toLocaleString('pt-BR'))]);
      if (r.amostras) rows.push(['Amostras', esc(r.amostras)]);
      if (r.pontos_gps) rows.push(['Pontos GPS / fotos', esc(r.pontos_gps) + ' / ' + esc(r.fotos || 0)]);
      if (r.resultados) rows.push(['Resultados', r.resultados.map(x => `${esc(x.alvo)}${x.cientifico ? ` <i class="muted">(${esc(x.cientifico)})</i>` : ''}: <b class="num">${esc(String(x.valor ?? '—').replace('.', ','))}</b> <span class="muted">${esc(x.medida || '')}</span>${x.nivel ? ` <span class="pill ${NIVEL_CLS[x.nivel] || ''}">${esc(x.nivel)}</span>` : ''}`).join('<br>')]);
    }
    if (kind === 'ordens' && r.produtos) {
      if (r.area_ha) rows.push(['Área da ordem', fmtHa(r.area_ha) + ' ha']);
      if (r.produtos.some(p => p.total != null || p.aplicado_total != null)) rows.push(['Produtos', '<div style="overflow-x:auto"><table style="font-size:12px"><thead><tr><th>Produto</th><th>Classe</th><th class="r">Dose</th><th class="r">Total</th><th class="r">Aplicado</th></tr></thead><tbody>' + r.produtos.map(p => `<tr><td>${esc(p.produto)}</td><td>${esc(p.classe || '')}</td><td class="r">${esc(String(p.dose ?? '—').replace('.', ','))} ${esc(p.unidade || '')}</td><td class="r">${esc(String(p.total ?? '—').replace('.', ','))} ${esc(p.unidade_total || '')}</td><td class="r">${p.aplicado_total != null ? esc(String(p.aplicado_total).replace('.', ',')) + ' ' + esc(p.unidade_total || '') : '—'}</td></tr>`).join('') + '</tbody></table></div>']);
    }
    if (kind === 'monitoramentos' && r.amostras_detalhe) rows.push(['Amostras', tabela(['Amostra', 'Alvo', 'Medida', 'Valor', 'Nível'], r.amostras_detalhe.map(a => [a.amostra, esc(a.alvo || ''), esc(a.medida || ''), esc(String(a.valor ?? '—').replace('.', ',')), a.nivel ? `<span class="pill ${NIVEL_CLS[a.nivel] || ''}">${esc(a.nivel)}</span>` : '']))]);
    if (kind === 'ordens') {
      const cond = [['Vazão', r.vazao_l_ha, ' L/ha'], ['Temperatura', r.temperatura_c, ' °C'], ['Umidade', r.umidade_pct, '%'], ['Vento', r.vento_kmh, ' km/h']].filter(x => x[1] != null);
      if (r.data_confirmacao) rows.push(['Confirmada em', fmtDate(r.data_confirmacao)]);
      if (r.talhoes_detalhe && !FIELDS.ordens.some(f => f.t === 'exec')) rows.push(['Área por talhão', tabela(['Talhão', 'Planejada (ha)', 'Aplicada (ha)'], r.talhoes_detalhe.map(x => [esc(nomeTal(get('talhoes', x.talhao_id))), fmtHa(x.area_planejada), x.area_aplicada != null ? fmtHa(x.area_aplicada) : '—']))]);
      if (r.aplicacoes) rows.push(['Aplicado no campo', tabela(['Data', 'Talhão', 'Produto', 'Dose', 'Área (ha)', 'Total'], r.aplicacoes.map(a => [fmtDate(a.data), esc(nomeTal(get('talhoes', a.talhao_id))), esc(a.produto || ''), esc(String(a.dose ?? '—').replace('.', ',')) + ' ' + esc(a.unidade || ''), fmtHa(a.area), esc(String(a.total ?? '—').replace('.', ',')) + ' ' + esc(a.unidade_total || '')]))]);
    }
    let fotos = '';
    if (kind === 'monitoramentos' && r.pontos) fotos = `<div style="padding:12px 18px 0;display:grid;gap:8px"><div class="sec-title">Pontos e fotos do campo (${r.pontos.length})${r.pontos.some(p => p.lat) ? `<button class="btn small" data-mapa-mon="${esc(r.id)}">Ver no mapa</button>` : ''}</div><div class="fotos">${r.pontos.map(p => `<figure>${p.foto ? `<a href="${esc(p.foto)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(p.foto)}" alt="Foto do monitoramento ${esc(fmtDate(p.data))}"></a>` : (p.midia_id && (p.tipo === 'foto' || !p.tipo) ? '<div class="semfoto">Foto ainda não enviada pelo celular</div>' : '<div class="semfoto">Ponto GPS sem foto</div>')}<figcaption>${fazInteira(r) && talDoPonto(r, p) ? `<b>${esc(nomeTal(talDoPonto(r, p)))}</b><br>` : ''}${p.obs ? esc(p.obs) + '<br>' : ''}<span class="muted">${p.data ? esc(fmtDate(p.data) + ' ' + p.data.slice(11, 16)) : ''}${p.lat ? ` · ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` : ''}</span></figcaption></figure>`).join('')}</div></div>`;
    fotos = blocoRecomendacao(kind, r) + fotos;
    if (!rows.length) return fotos;
    return fotos + `<div style="padding:12px 18px 0;display:grid;gap:8px"><div class="sec-title">Detalhes importados do SIMA</div><dl class="facts" style="font-size:13px">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`;
  }
  // Recomendação técnica feita na visita (celular) e vínculo visita -> ordem de aplicação
  const fmtDose = v => v == null || v === '' ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  function blocoRecomendacao(kind, r) {
    if (kind === 'ordens' && r.origem_visita) { const m = get('monitoramentos', r.origem_visita); return `<div class="rec-orig"><span>${icon('sugestao')}</span><p>Ordem gerada a partir da recomendação da visita ${m ? `de <b>${fmtDate(m.data)}</b> em <b>${esc(lugarMon(m))}</b>${m.responsavel ? ' (' + esc(nomeDeEmail(m.responsavel)) + ')' : ''}` : '(visita excluída)'}.</p>${m ? `<button class="btn small" data-abrir-visita="${esc(m.id)}">Abrir visita</button>` : ''}</div>`; }
    const rc = kind === 'monitoramentos' && r.recomendacao; if (!rc || !(rc.produtos || []).length) return '';
    const tals = (rc.talhao_ids && rc.talhao_ids.length ? rc.talhao_ids : talsMon(r)).map(id => get('talhoes', id)).filter(Boolean), area = tals.reduce((a, t) => a + num(t.area_ha), 0), o = r.ordem_id && get('ordens', r.ordem_id);
    return `<div class="rec-box"><div class="rec-h"><div><b>Recomendação técnica</b><span>${fmtInt(tals.length)} talhão(ões) · ${fmtHa(area)} ha${rc.prazo ? ' · aplicar até ' + fmtDate(rc.prazo) : ''}</span></div>${o ? `<span class="pill ok">Ordem gerada · ${esc(o.status || 'Planejada')}</span>` : '<span class="pill warn">Aguardando ordem</span>'}</div>
      <table class="rec-t"><thead><tr><th>Produto</th><th class="r">Dose/ha</th><th class="r">Total</th></tr></thead><tbody>${rc.produtos.map(p => `<tr><td>${esc(p.produto)}${p.classe ? `<small>${esc(p.classe)}</small>` : ''}</td><td class="r num">${fmtDose(p.dose)} ${esc(p.unidade || '')}</td><td class="r num">${p.dose != null && area ? fmtDose(Math.round(num(p.dose) * area * 100) / 100) + ' ' + esc(String(p.unidade || '').split('/')[0]) : '—'}</td></tr>`).join('')}</tbody></table>
      <p class="rec-tal">${tals.map(t => esc(nomeTal(t))).join(', ')}${rc.obs ? `<br><span class="muted">${esc(rc.obs)}</span>` : ''}</p>${window.MapaArea ? MapaArea.caixa(tals.map(t => t.id), { vazio: false, titulo: 'Mapa da área recomendada', alto: 260 }) : ''}</div>`;
  }
  // Fazendas e talhões como estão na tela (antes de salvar)
  function ordemDaTela(form) {
    const fz = form.elements.fazenda_ids, out = {}; if (!fz || fz.type !== 'hidden') return out;
    out.fazenda_ids = fz.value.split(',').filter(Boolean); if (out.fazenda_ids.length) out.fazenda_id = out.fazenda_ids[0];
    out.talhao_ids = [...form.querySelectorAll('input[name="talhao_ids"]:checked')].map(i => get('talhoes', i.value)?.id ?? i.value);
    return out;
  }
  const nomeDeEmail = em => (typeof nomeDe === 'function' ? nomeDe(em) : em) || em;
  const tabela = (h, rows) => `<div style="overflow-x:auto"><table style="font-size:12px"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function openForm(kind, rec, defaults, ov) {
    const isNew = !rec;
    if (isNew && !podeEditar()) { toast('Seu acesso é só de consulta.'); return; }
    rec = Object.assign({}, defaults || {}, rec || {});
    if (kind === 'controles' && rec.tipo === COT) {
      if (!isNew && !rec.embalagem) rec.embalagem = 'Copo';
      if (rec.fazenda_nome == null) rec.fazenda_nome = cotFaz(rec) || null;
      if (rec.talhao_nome == null) rec.talhao_nome = cotTal(rec) || null;
    }
    const fields = (ov && ov.fields) || (kind === 'controles' && rec.tipo === COT ? COT_FIELDS : FIELDS[kind]);
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${(kind === 'monitoramentos' && rec.pontos) || kind === 'controles' || kind === 'ordens' || kind === 'silobolsas' ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mtitle"><header><h2 id="mtitle">${kind === 'controles' && rec.tipo === COT ? (isNew ? 'Nova liberação de Cotesia' : 'Liberação de Cotesia') : `${isNew ? (NOVA[kind] ? 'Nova ' : 'Novo ') : podeEditar() ? 'Editar ' : ''}${esc(NOME[kind])}`}</h2><button class="x" data-close aria-label="Fechar">×</button></header>
      <form novalidate>${fields.map(f => fieldHtml(f.t === 'cond' ? Object.assign({}, f, { opAtual: rec[f.k + '_op'] || (rec[f.k] != null && COND_ANTIGO[f.k]) || f.op }) : f, f.t === 'talhoes' ? (f.porFaz ? talChecksFazs(fazIdsOrdem(rec), rec.talhao_ids) : talChecks(rec.fazenda_id, rec.talhao_ids)) : f.t === 'fazendas' ? fazIdsOrdem(rec) : f.t === 'talhaoFaz' ? (fazInteira(rec) ? 'faz:' + rec.fazenda_id : rec.talhao_id) : rec[f.k])).join('')}</form>
      ${detalhes(kind, rec)}
      <footer>${isNew ? '' : '<button class="btn danger" data-del>Excluir</button>'}${kind === 'talhoes' && !isNew ? `${podeEditar() ? `<button class="btn" data-contorno>${rec.geometry ? 'Editar contorno no mapa' : 'Desenhar contorno no mapa'}</button>` : ''}${rec.geometry ? '<button class="btn" data-kml-baixar>Baixar KML</button>' : ''}` : ''}${kind === 'ordens' && !isNew ? `<button class="btn" data-receita>${icon('pdf')} Receita PDF</button>` : ''}${kind === 'ordens' ? `<button class="btn" data-wa-ordem>${icon('whats')} WhatsApp</button>` : ''}${kind === 'monitoramentos' && !isNew ? `<button class="btn" data-visita-pdf>${icon('pdf')} Relatório PDF</button><button class="btn" data-wa-visita>${icon('whats')} WhatsApp</button>${podeEditar() || rec.ordem_id ? `<button class="btn" data-mon-ordem>${icon('sugestao')} ${rec.ordem_id && get('ordens', rec.ordem_id) ? 'Ver ordem gerada' : rec.recomendacao && (rec.recomendacao.produtos || []).length ? 'Gerar ordem da recomendação' : 'Criar ordem'}</button>` : ''}` : ''}<div class="right"><button class="btn" data-close>${podeEditar() ? 'Cancelar' : 'Fechar'}</button><button class="btn primary" data-save>Salvar</button></div></footer></div>`;
    document.body.appendChild(bg);
    const form = $('form', bg);
    const fzl = $('#fld-fazenda_nome', bg), tll = $('#fld-talhao_nome', bg);
    if (fzl && tll) {
      // Talhões da fazenda escolhida aparecem como opção; fazenda ou talhão fora do cadastro pode ser escrito
      const listaTal = () => { const fz = fazPorNome(fzl.value); $('#dl-fld-talhao_nome', bg).innerHTML = fz ? (S.talPorFaz.get(key(fz.id)) || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true })).map(t => `<option value="${esc(t.nome)}">${t.area_ha != null ? fmtHa(t.area_ha) + ' ha' : ''}</option>`).join('') : ''; };
      listaTal(); fzl.addEventListener('input', listaTal); fzl.addEventListener('change', listaTal);
      tll.addEventListener('change', () => { const t = talDaFazPorNome(fazPorNome(fzl.value), tll.value), a = form.elements.area_ha; if (t && t.area_ha != null && a && !a.value) a.value = +(+t.area_ha).toFixed(2); });
    }
    const fz = $('#fld-fazenda_id', bg) || $('#fld-fazenda_ids', bg), chk = $('#fld-talhao_ids', bg);
    if (fz && chk && fz.type !== 'hidden') fz.addEventListener('change', () => { chk.innerHTML = talChecks(fz.value, []); });
    // Várias fazendas: escolher as fazendas e, de cada uma, os talhões
    if (fz && chk && fz.type === 'hidden') {
      const campo = $('.ofz-campo', bg), chips = $('.ofz-chips', bg), edit = podeEditar();
      const montarFaz = () => {
        const ids = fz.value.split(',').filter(Boolean);
        if (!edit) { campo.innerHTML = `<div class="ofz-ro">${ids.map(id => `<span class="ef-chip">${esc(get('fazendas', id)?.nome || 'Fazenda')}</span>`).join('') || '—'}</div>`; return; }
        window.EscFaz.montar(campo, { fazs: S.data.fazendas, sel: ids, chips, modo: 'escolher', mudar: novo => {
          const marcados = [...chk.querySelectorAll('input[name="talhao_ids"]:checked')].map(i => i.value);
          fz.value = novo.join(','); chk.innerHTML = talChecksFazs(novo, marcados); tgContar(chk); montarFaz();
          fz.dispatchEvent(new Event('change', { bubbles: true }));
        } });
      };
      montarFaz(); tgContar(chk);
      chk.addEventListener('change', () => tgContar(chk));
      chk.addEventListener('click', e => {
        const b = e.target.closest('[data-tg-todos]'); if (!b || !edit) return;
        const g = b.closest('.ofz-g'), all = [...g.querySelectorAll('input[name="talhao_ids"]')], marcar = !all.every(i => i.checked);
        all.forEach(i => { i.checked = marcar; }); all[0] && all[0].dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
    if (kind === 'ordens' && chk && window.MapaArea) {
      const cx = chk.closest('.field'); cx.insertAdjacentHTML('afterend', '<div class="field full ordem-mapa"></div>');
      const box = $('.ordem-mapa', bg), edit = podeEditar();
      const desenha = () => { box.innerHTML = MapaArea.caixas([...chk.querySelectorAll('input:checked')].map(i => i.value), { titulo: 'Mapa da área de aplicação', legAlvo: 'Talhões da ordem', clicavel: edit, alto: 280, fazIds: fz && fz.type === 'hidden' ? fz.value.split(',').filter(Boolean) : null, semTalhao: 'Escolha as fazendas e marque os talhões para ver o mapa da área.' }); };
      desenha(); form.addEventListener('change', e => { if (e.target.name === 'talhao_ids' || e.target === fz) desenha(); });
      box.addEventListener('click', e => { const p = e.target.closest('[data-ma-tal]'); if (!p || !edit) return; const i = [...chk.querySelectorAll('input[name="talhao_ids"]')].find(x => key(x.value) === key(p.dataset.maTal)); if (i) { i.checked = !i.checked; i.dispatchEvent(new Event('change', { bubbles: true })); } });
    }
    const close = () => bg.remove();
    if (kind === 'ordens') prodEditor(bg, rec);
    if (kind === 'controles') ctrlEditor(bg, rec);
    if (kind === 'ordens') execEditor(bg, rec);
    if (kind === 'silobolsas') siloEditor(bg);
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) return close();
      if (e.target.closest('[data-wa-ordem]')) { const o = Object.assign({}, rec, { titulo: form.elements.titulo?.value || rec.titulo, data_prevista: form.elements.data_prevista?.value || rec.data_prevista }, ordemDaTela(form)); if (podeEditar()) o.produtos = lerProdutos(bg, rec.produtos); abrirWhats(textoOrdem(o), prodDaFaz(fazIdsOrdem(o)[0])?.telefone); return; }
      if (e.target.closest('[data-wa-visita]')) { abrirWhats(textoVisita(rec), prodDaFaz(fazMon(rec))?.telefone); return; }
      if (e.target.closest('[data-visita-pdf]')) { visitaPDF(rec); return; }
      if (e.target.closest('[data-contorno]')) { close(); editarContorno(get('talhoes', rec.id)); return; }
      if (e.target.closest('[data-kml-baixar]')) { if (window.Contorno) Contorno.baixarKml(get('talhoes', rec.id)); return; }
      if (e.target.closest('[data-mon-ordem]')) { ordemDaVisita(rec); return; }
      if (e.target.closest('[data-abrir-visita]')) { const mv = get('monitoramentos', e.target.closest('[data-abrir-visita]').dataset.abrirVisita); if (mv) { close(); openForm('monitoramentos', mv); } return; }
      if (e.target.closest('[data-sug-abrir]')) { abrirSugestao(bg); return; }
      if (e.target.closest('[data-receita]')) { const o = Object.assign({}, rec, ordemDaTela(form)); if (podeEditar()) o.produtos = lerProdutos(bg, rec.produtos); receitaPDF(o); return; }
      if (e.target.closest('[data-del]') && kind === 'pluviometros') { if (await excluirPluv(rec)) close(); return; }
      if (e.target.closest('[data-del]')) {
        const b = e.target.closest('[data-del]');
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmar exclusão'; return; }
        try { await Store.remove(kind, rec.id); toast('Excluído.'); close(); if (kind === 'talhoes' && key(S.sel.talhao) === key(rec.id)) { S.sel.talhao = null; drawSheet(); } } catch (e) { }
        return;
      }
      if (e.target.closest('[data-save]')) {
        e.preventDefault();
        const out = { id: isNew ? newId() : rec.id };
        if (!isNew) { Object.assign(out, get(kind, rec.id) || {}); delete out._prod; }
        let missing = null;
        for (const f of fields) {
          if (f.t === 'silo') { out[f.k] = lerSilo(bg); continue; }
          if (f.t === 'exec') { const ex = bg._lerExec ? bg._lerExec() : null; out[f.k] = ex; if (ex && ex.length) { const ap = ex.reduce((a, x) => a + num(x.area_aplicada), 0), pl = ex.reduce((a, x) => a + num(x.area_planejada), 0); if (pl) out.area_ha = Math.round(pl * 100) / 100; out.area_aplicada_ha = Math.round(ap * 100) / 100; } continue; }
          if (f.t === 'calc') { const c = bg._lerCalc && bg._lerCalc(); out.calc = c ? c.calc : null; out.classificacao = c && c.r ? c.r.classe || null : null; continue; }
          if (f.t === 'produtos') { out[f.k] = lerProdutos(bg, rec.produtos); continue; }
          if (f.t === 'tags') { out[f.k] = [...form.querySelectorAll(`input[name="${f.k}"]:checked`)].map(i => i.value); continue; }
          if (f.t === 'fazendas') { const ids = form.elements[f.k].value.split(',').filter(Boolean).map(id => get('fazendas', id)?.id ?? id); if (f.req && !ids.length) { missing = missing || f; continue; } out[f.k] = ids; out.fazenda_id = ids.find(id => key(id) === key(rec.fazenda_id)) ?? ids[0] ?? null; continue; }
          if (f.t === 'talhoes') { out[f.k] = [...form.querySelectorAll('input[name="talhao_ids"]:checked')].map(i => { const t = get('talhoes', i.value); return t ? t.id : i.value; }); continue; }
          let v = form.elements[f.k].value.trim();
          if (f.req && !v) { missing = missing || f; continue; }
          if (f.t === 'cond') { out[f.k + '_op'] = v === '' ? null : form.elements[f.k + '_op'].value; v = v === '' ? null : Number(v); }
          else if (f.t === 'number') v = v === '' ? null : Number(v);
          else if (f.t === 'talhaoFaz') {
            if (v.startsWith('faz:')) { const fz = get('fazendas', v.slice(4)); out.fazenda_id = fz ? fz.id : v.slice(4); out.fazenda_inteira = true; v = null; }
            else { const r = get('talhoes', v); v = r ? r.id : (v || null); out.fazenda_id = r ? r.fazenda_id : (out.fazenda_id ?? null); delete out.fazenda_inteira; }
          }
          else if (['produtor', 'fazenda', 'talhao', 'ref'].includes(f.t)) { const k2 = f.t === 'ref' ? f.kind : { produtor: 'produtores', fazenda: 'fazendas', talhao: 'talhoes' }[f.t]; const r = get(k2, v); v = r ? r.id : (v || null); }
          else v = v || null;
          out[f.k] = v;
        }
        if (missing) { toast(missing.t === 'fazendas' ? 'Escolha pelo menos uma fazenda.' : 'Preencha: ' + missing.l); const el = missing.t === 'fazendas' ? $('.ef-campo', bg) : form.elements[missing.k]; el && el.focus(); return; }
        if (kind === 'controles' && out.tipo === COT) {
          const fzc = fazPorNome(out.fazenda_nome), tlc = talDaFazPorNome(fzc, out.talhao_nome);
          if (fzc) out.fazenda_nome = fzc.nome;
          out.fazenda_id = fzc ? fzc.id : null;
          if (tlc) out.talhao_nome = tlc.nome;
          out.talhao_id = tlc ? tlc.id : null;
        }
        if (kind === 'controles' && out.tipo === COT && window.CANA) { const vh = window.CANA.vespasHa(out); out.valor = vh; out.unidade = vh == null ? null : 'vespas/ha'; }
        if (isNew && rec.origem_visita) out.origem_visita = rec.origem_visita;
        try { await Store.save(kind, out); toast(isNew ? 'Cadastrado.' : 'Alterações salvas.'); close(); if (isNew && out.origem_visita) { const mv = get('monitoramentos', out.origem_visita); if (mv && !mv.ordem_id) await Store.save('monitoramentos', Object.assign({}, mv, { ordem_id: out.id })); } } catch (e) { }
      }
    });
    setTimeout(() => { const first = form.querySelector('input,select,textarea'); if (first && podeEditar()) first.focus(); }, 20);
  }

  // ---------- Controles de campo com cálculo (perda na colheita, falhas, gemas, estande) ----------
  const CTRL = {
    'Perda na colheita': {
      d: 'Recolha a cana deixada no chão em cada ponto amostral (área em m²) e pese por tipo. O resultado sai em t/ha e em % da produtividade.',
      cols: [['area', 'Área (m²)', 10], ['inteira', 'Cana inteira (kg)'], ['toletes', 'Toletes (kg)'], ['pedacos', 'Pedaços / lascas (kg)'], ['ponteiro', 'Ponteiro preso (kg)']],
      params: [['prod', 'Produtividade estimada (t/ha)']],
      calc: (ps, pr) => { const a = ps.reduce((s, p) => s + num(p.area), 0), kg = ps.reduce((s, p) => s + num(p.inteira) + num(p.toletes) + num(p.pedacos) + num(p.ponteiro), 0); if (!a) return null; const t = kg / a * 10, pc = num(pr.prod) ? t / num(pr.prod) * 100 : null; return { valor: Math.round(t * 100) / 100, unidade: 't/ha', extra: pc != null ? fmt1(pc) + '% da produtividade' : 'informe a produtividade para ver a %', classe: pc == null ? '' : pc <= 2.5 ? 'Baixa' : pc <= 4.5 ? 'Média' : 'Alta' }; },
      cls: { Baixa: 'ok', Média: 'warn', Alta: 'bad' },
    },
    'Falhas de plantio': {
      d: 'Método Stolf: em cada ponto, meça o comprimento de linha avaliado e some as falhas maiores que 0,5 m.',
      cols: [['metros', 'Metros avaliados', 50], ['falhas', 'Soma das falhas > 0,5 m (m)']],
      params: [],
      calc: ps => { const m = ps.reduce((s, p) => s + num(p.metros), 0), f = ps.reduce((s, p) => s + num(p.falhas), 0); if (!m) return null; const pc = f / m * 100; return { valor: Math.round(pc * 10) / 10, unidade: '% de falhas', extra: fmt1(m) + ' m avaliados', classe: pc <= 10 ? 'Excelente' : pc <= 20 ? 'Normal' : pc <= 35 ? 'Subnormal' : pc <= 50 ? 'Ruim' : 'Péssimo' }; },
      cls: { Excelente: 'ok', Normal: 'ok', Subnormal: 'warn', Ruim: 'bad', Péssimo: 'bad' },
    },
    'Gemas por metro': {
      d: 'Qualidade do plantio: conte as gemas viáveis e os toletes em cada trecho de sulco.',
      cols: [['metros', 'Metros de sulco', 2], ['gemas', 'Gemas viáveis'], ['toletes', 'Toletes']],
      params: [],
      calc: ps => { const m = ps.reduce((s, p) => s + num(p.metros), 0), g = ps.reduce((s, p) => s + num(p.gemas), 0), t = ps.reduce((s, p) => s + num(p.toletes), 0); if (!m) return null; const gm = g / m; return { valor: Math.round(gm * 10) / 10, unidade: 'gemas/m', extra: fmt1(t / m) + ' toletes/m', classe: gm >= 12 && gm <= 18 ? 'Adequado' : gm < 12 ? 'Abaixo' : 'Acima' }; },
      cls: { Adequado: 'ok', Abaixo: 'bad', Acima: 'warn' },
    },
    'Estande de plantas': {
      d: 'Conte as plantas em um trecho de linha em cada ponto. Informe o espaçamento entre linhas para calcular plantas por hectare.',
      cols: [['metros', 'Metros de linha', 5], ['plantas', 'Plantas']],
      params: [['esp', 'Espaçamento entre linhas (m)'], ['meta', 'Meta (plantas/ha)']],
      calc: (ps, pr) => { const m = ps.reduce((s, p) => s + num(p.metros), 0), n = ps.reduce((s, p) => s + num(p.plantas), 0); if (!m) return null; const pm = n / m, ha = num(pr.esp) ? pm * 10000 / num(pr.esp) : null, pc = ha && num(pr.meta) ? ha / num(pr.meta) * 100 : null; return { valor: ha ? Math.round(ha) : Math.round(pm * 10) / 10, unidade: ha ? 'plantas/ha' : 'plantas/m', extra: fmt1(pm) + ' plantas/m' + (pc ? ' · ' + fmt1(pc) + '% da meta' : ''), classe: pc == null ? '' : pc >= 90 ? 'Adequado' : pc >= 80 ? 'Atenção' : 'Abaixo' }; },
      cls: { Adequado: 'ok', Atenção: 'warn', Abaixo: 'bad' },
    },
  };
  const fmt1 = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  function ctrlEditor(bg, rec) {
    const box = $('[data-ctrl]', bg), sel = $('#fld-tipo', bg); if (!box || !sel) return;
    let calc = Object.assign({ pontos: [], params: {} }, rec.calc || {});
    const render = () => {
      const C = CTRL[sel.value];
      if (!C) { box.innerHTML = '<span class="muted" style="font-size:13px">Para este tipo, preencha o resultado direto nos campos abaixo.</span>'; return; }
      if (!calc.pontos.length) calc.pontos = [{}, {}, {}];
      box.innerHTML = `<span style="font-size:13px;font-weight:500;color:var(--muted)">Pontos amostrais</span><p class="muted" style="margin:0;font-size:12.5px">${esc(C.d)}</p>
        ${C.params.length ? `<div class="ctrl-par">${C.params.map(([k, l]) => `<label class="field"><span>${l}</span><input type="number" step="any" data-par="${k}" value="${esc(calc.params[k] ?? '')}"></label>`).join('')}</div>` : ''}
        <div class="table-wrap"><table class="prod-t ctrl-t"><thead><tr><th>#</th>${C.cols.map(c => `<th class="r">${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${calc.pontos.map((p, i) => `<tr><td class="ord-n">${i + 1}</td>${C.cols.map(c => `<td><input type="number" step="any" class="r" data-pc="${c[0]}" value="${esc(p[c[0]] ?? (c[2] ?? ''))}" aria-label="${c[1]} ponto ${i + 1}"></td>`).join('')}<td><button type="button" class="btn small danger" data-pt-del aria-label="Remover ponto">×</button></td></tr>`).join('')}</tbody></table></div>
        <div class="ctrl-res"><button type="button" class="btn small" data-pt-add>+ Ponto</button><div id="ctrl-out" aria-live="polite"></div></div>`;
      atualiza();
    };
    const ler = () => { const C = CTRL[sel.value]; if (!C) return calc; calc.params = Object.fromEntries([...box.querySelectorAll('[data-par]')].map(i => [i.dataset.par, i.value === '' ? null : Number(i.value)])); calc.pontos = [...box.querySelectorAll('tbody tr')].map(tr => Object.fromEntries([...tr.querySelectorAll('[data-pc]')].map(i => [i.dataset.pc, i.value === '' ? null : Number(i.value)]))); return calc; };
    const atualiza = () => {
      const C = CTRL[sel.value], out = $('#ctrl-out', box); if (!C || !out) return;
      ler(); const r = C.calc(calc.pontos, calc.params);
      out.innerHTML = r ? `<b class="num">${esc(String(r.valor).replace('.', ','))} ${esc(r.unidade)}</b> ${r.classe ? `<span class="pill ${C.cls[r.classe] || ''}">${esc(r.classe)}</span>` : ''}<br><span class="muted">${esc(r.extra || '')}</span>` : '<span class="muted">Preencha os pontos para ver o resultado.</span>';
      if (r) { const v = $('#fld-valor', bg), u = $('#fld-unidade', bg); if (v) v.value = r.valor; if (u) u.value = r.unidade; }
    };
    sel.addEventListener('change', () => { calc = { pontos: [], params: {} }; render(); });
    box.addEventListener('input', atualiza);
    box.addEventListener('click', e => {
      if (e.target.closest('[data-pt-add]')) { ler(); calc.pontos.push({}); render(); $('tbody tr:last-child input', box)?.focus(); }
      const d = e.target.closest('[data-pt-del]'); if (d) { d.closest('tr').remove(); ler(); render(); }
    });
    bg._lerCalc = () => { const C = CTRL[sel.value]; if (!C) return null; ler(); const pts = calc.pontos.filter(p => Object.values(p).some(v => v != null)); const r = C.calc(pts, calc.params); return { calc: { pontos: pts, params: calc.params }, r }; };
    render();
  }
  const ctrlClasse = r => { const C = CTRL[r.tipo]; return r.classificacao ? `<span class="pill ${(C && C.cls[r.classificacao]) || ''}">${esc(r.classificacao)}</span>` : '—'; };

  // ---------- Atividade dos últimos 15 dias (cor do talhão como no painel inicial) ----------
  const ATV = {
    vermelho: { l: 'Visita em vermelho', c: '#d03b3b' },
    amarelo: { l: 'Visita em amarelo', c: '#eda100' },
    verde: { l: 'Visita em verde', c: '#0ca30c' },
    emitida: { l: 'Ordem emitida, a confirmar', c: '#7a4fd0' },
    executada: { l: 'Ordem executada', c: '#2a78d6' },
    semativ: { l: 'Sem atividade em 15 dias', c: '#9a9a8a' },
    semsafra: { l: 'Sem safra ativa', c: '#e9e9df' },
  };
  const semaforo = m => {
    const v = (m.semaforo || '').toLowerCase();
    if (ATV[v]) return v;
    if (m.nivel === 'Alto' || m.estado_talhao === 'Ruim') return 'vermelho';
    if (m.nivel === 'Médio' || m.estado_talhao === 'Regular') return 'amarelo';
    return 'verde';
  };
  const dataOrdem = o => (o.status === 'Concluída' ? (o.data_conclusao || o.data_confirmacao || o.data_prevista) : (o.data_emissao || o.data_prevista)) || '';
  const safraAtiva = t => { const c = culturaAtual(t); return c && !c.data_colheita ? c : null; };
  function atividade(t) {
    let best = null, bd = '';
    for (const m of S.monPorTal.get(key(t.id)) || []) if (m.data && diasDesde(m.data) <= diasAtv() && diasDesde(m.data) >= 0 && m.data > bd) { bd = m.data; best = semaforo(m); }
    for (const o of S.ordPorTal.get(key(t.id)) || []) {
      if (o.status === 'Cancelada') continue;
      const d = dataOrdem(o); if (!d || Math.abs(diasDesde(d)) > diasAtv()) continue;
      if (d.slice(0, 10) >= bd.slice(0, 10)) { bd = d; best = o.status === 'Concluída' ? 'executada' : 'emitida'; }
    }
    return best || (safraAtiva(t) ? 'semativ' : 'semsafra');
  }
  const TAG_COR = { Azul: '#2a78d6', Laranja: '#eb6834', Verde: '#1baf7a', Amarelo: '#eda100', Rosa: '#e87ba4', Roxo: '#6250d6', Vermelho: '#e34948', Cinza: '#9a9a8a' };
  const tagsHtml = arr => arr && arr.length ? `<span class="tags">${arr.map(n => { const t = S.data.etiquetas.find(x => x.nome === n); return `<span class="tag" style="--tag:${TAG_COR[t?.cor] || OUTROS}">${esc(n)}</span>`; }).join('')}</span>` : '';
  const iniciais = n => String(n || '?').replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '?';
  const fotosMon = m => (m.pontos || []).filter(p => p.foto);
  const eu = () => SB.user ? SB.user.email : 'local';

  // ---------- Início (painel) ----------
  const PN = { safra: '', prod: '', map: null, layer: null, faz: null, ocultos: new Set() };
  function ring(pct, cor) {
    const p = Math.max(0, Math.min(100, pct || 0));
    return `<div class="ring" style="--p:${p};--c:${cor}" role="img" aria-label="${p.toFixed(0)}%"><span>${p.toFixed(0)}%</span></div>`;
  }
  function viewPainel() {
    const root = $('#v-painel');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Início</h2><p id="pn-sub">Resumo das fazendas, safras e operações.</p></div>
        <div class="toolbar"><select id="pn-prod" aria-label="Produtor"></select></div></div>
        <div class="chips" id="pn-safras" role="group" aria-label="Safra"></div>
        <div id="pn-hoje"></div>
        <div class="cards4" id="pn-cards"></div>
        <section class="card-box pn-mapbox"><h3>Talhões com atividade nos últimos 15 dias <small><a href="#mapa" data-pn-mapa>abrir mapa completo</a></small></h3>
          <div class="pn-map-wrap"><div id="pn-map" role="application" aria-label="Mapa de atividade dos talhões"></div><div class="pn-filtros" id="pn-filtros"></div></div></section>
        <div class="tiles" id="pn-tiles"></div>
        <div class="grid2" id="pn-grid"></div></div>`;
      $('#pn-prod').addEventListener('change', e => { PN.prod = e.target.value; viewPainel(); });
      root.addEventListener('click', e => {
        const c = e.target.closest('[data-pn-safra]'); if (c) { PN.safra = c.dataset.pnSafra; viewPainel(); return; }
        const fl = e.target.closest('[data-pn-f]'); if (fl) { const k = fl.dataset.pnF; if (PN.ocultos.has(k)) PN.ocultos.delete(k); else PN.ocultos.add(k); desenharPnMapa(); return; }
        if (e.target.closest('[data-pn-mapa]')) { S.colorBy = 'atividade'; $('#color-by').value = 'atividade'; S.ocultos.clear(); return; }
        const g = e.target.closest('[data-go]'); if (!g) return;
        const [a, b] = g.dataset.go.split(':');
        if (a === 'cor') { S.colorBy = b; $('#color-by').value = b; S.ocultos.clear(); location.hash = 'mapa'; }
        else if (a === 'faz') { location.hash = 'mapa'; setTimeout(() => selectFazenda(b, true), 80); }
        else if (a === 'prod') { location.hash = 'mapa'; setTimeout(() => selectProdutor(b), 80); }
        else if (a === 'tal') { location.hash = 'mapa'; setTimeout(() => selectTalhao(b, true), 80); }
      });
    }
    if (window.Acab) window.Acab.resumoSite($('#pn-hoje'));
    const sp = $('#pn-prod'); sp.innerHTML = prodOpts(); sp.value = PN.prod;
    const sl = safrasLista(); if (!sl.includes(PN.safra)) PN.safra = sl.includes(conf('preferencias').safra_padrao) ? conf('preferencias').safra_padrao : sl[0] || '';
    $('#pn-safras').innerHTML = '<span class="muted">Safra:</span>' + sl.slice(0, 6).map(x => `<button class="chip" data-pn-safra="${esc(x)}" aria-pressed="${x === PN.safra}">${esc(x)}</button>`).join('');
    const prod = PN.prod, safra = PN.safra;
    const fazs = prod ? (S.fazPorProd.get(prod) || []) : S.data.fazendas;
    const fset = new Set(fazs.map(f => key(f.id)));
    const tals = S.data.talhoes.filter(t => fset.has(key(t.fazenda_id)));
    const tset = new Set(tals.map(t => key(t.id)));
    const area = areaTal(tals);
    $('#pn-sub').textContent = (prod ? 'Produtor: ' + (get('produtores', prod)?.nome || '') : 'Todos os produtores') + ' · ' + fmtInt(fazs.length) + ' fazendas · ' + fmtInt(tals.length) + ' talhões · ' + fmtHa0(area) + ' ha';

    // cartões no estilo do painel inicial
    const safT = S.data.safras.filter(s => s.safra === safra && tset.has(key(s.talhao_id)));
    const aS = s => num(s.area_ha) || num(get('talhoes', s.talhao_id)?.area_ha);
    const av = S.data.avancos.filter(a => a.safra === safra && tset.has(key(a.talhao_id)));
    const avTal = (tipo, t) => av.filter(a => a.tipo === tipo && key(a.talhao_id) === key(t)).reduce((x, a) => x + num(a.area_ha), 0);
    const plan = safT.reduce((a, s) => a + aS(s), 0);
    const plantada = safT.reduce((a, s) => a + (s.data_plantio && s.data_plantio <= today() ? aS(s) : Math.min(aS(s), avTal('Plantio', s.talhao_id))), 0);
    const colhida = safT.reduce((a, s) => a + (s.data_colheita && s.data_colheita <= today() ? aS(s) : Math.min(aS(s), avTal('Colheita', s.talhao_id))), 0);
    const prodS = safT.filter(s => num(s.produtividade) > 0), prodA = av.filter(a => a.tipo === 'Colheita' && num(a.produtividade) > 0);
    let pTot = 0, pArea = 0; for (const s of prodS) { pTot += num(s.produtividade) * aS(s); pArea += aS(s); } if (!pArea) for (const a of prodA) { pTot += num(a.produtividade) * num(a.area_ha); pArea += num(a.area_ha); }
    const alerta = tals.map(t => [t, atividade(t)]).filter(([, a]) => a === 'vermelho' || a === 'amarelo');
    const semDado = msg => `<div class="vazio"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>${msg}</span></div>`;
    $('#pn-cards').innerHTML = `
      <section class="card-box c4"><h3>Avanço do plantio <small>${esc(safra || '—')}</small></h3>${plan ? `<div class="c4-body">${ring(plantada / plan * 100, '#5e8145')}<div><b class="num">${fmtHa0(plantada)} ha</b><span class="muted">de ${fmtHa0(plan)} ha planejados</span><span class="muted">${fmtInt(safT.length)} talhões na safra</span></div></div>` : semDado('Nenhum talhão planejado nesta safra')}</section>
      <section class="card-box c4"><h3>Talhões com alerta <small>últimos 15 dias</small></h3>${alerta.length ? `<div class="c4-list">${alerta.slice(0, 5).map(([t, a]) => `<button class="lnk" data-go="tal:${esc(t.id)}"><i class="dot" style="background:${ATV[a].c}"></i>${esc(nomeTal(t))} <span class="muted">· ${esc(get('fazendas', t.fazenda_id)?.nome || '')}</span></button>`).join('')}${alerta.length > 5 ? `<span class="muted">e mais ${alerta.length - 5}</span>` : ''}</div>` : `<div class="vazio ok"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg><span>Nenhum talhão em alerta</span></div>`}</section>
      <section class="card-box c4"><h3>Produtividade parcial <small>${esc(safra || '—')}</small></h3>${pArea ? `<div class="c4-big"><b class="num">${(pTot / pArea).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b><span>t/ha em média</span><span class="muted">${fmtHa0(pArea)} ha com rendimento informado</span></div>` : semDado('Ainda sem dados de rendimento')}</section>
      <section class="card-box c4"><h3>Avanço da colheita <small>${esc(safra || '—')}</small></h3>${plan ? `<div class="c4-body">${ring(colhida / plan * 100, '#eda100')}<div><b class="num">${fmtHa0(colhida)} ha</b><span class="muted">colhidos de ${fmtHa0(plan)} ha</span><span class="muted">${fmtHa0(Math.max(0, plan - colhida))} ha a colher</span></div></div>` : semDado('Nenhum dado de colheita nesta safra')}</section>`;

    // mapa de atividade
    PN.tals = tals;
    setTimeout(desenharPnMapa, 0);

    // resumo e gráficos
    const ords = S.data.ordens.filter(o => ordNaFaz(o, fset));
    const pend = ords.filter(pendente), atr = pend.filter(atrasada);
    const mons = S.data.monitoramentos.filter(m => monEm(m, tset));
    const mon30 = mons.filter(m => diasDesde(m.data) <= 30);
    $('#pn-tiles').innerHTML = [
      ['Ordens pendentes', fmtInt(pend.length), atr.length ? fmtInt(atr.length) + ' atrasadas' : 'Nenhuma atrasada', atr.length, '#ordens'],
      ['Visitas', fmtInt(mon30.length), 'nos últimos 30 dias · ' + fmtInt(mons.length) + ' no total', 0, '#feed'],
      ['Chuva registrada', fmtHa0(S.data.chuvas.filter(c => diasDesde(c.data) <= 30).reduce((a, c) => a + num(c.mm), 0)) + ' mm', 'últimos 30 dias · ' + fmtInt(S.data.chuvas.length) + ' registros', 0, '#clima'],
      ['Área da safra ' + (safra || '—'), fmtHa0(plan) + ' ha', fmtInt(safT.length) + ' talhões', 0, '#safras'],
    ].map(([l, v, s, alert, href]) => `<a class="tile ${alert ? 'alert' : ''}" href="${href}"><span class="lbl">${esc(l)}</span><span class="val">${v}</span><span class="sub">${esc(s)}</span></a>`).join('');
    const vmap = new Map();
    for (const s of safT) { const k = s.variedade || ((s.cultura || 'Plantio') + ' (sem variedade)'); vmap.set(k, (vmap.get(k) || 0) + aS(s)); }
    const vItems = [...vmap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n, v]) => ({ n, v, lbl: fmtHa0(v) + ' ha' }));
    const sc = {}; for (const t of tals) { const s = situacao(t); sc[s] = sc[s] || { n: 0, a: 0 }; sc[s].n++; sc[s].a += num(t.area_ha); }
    const sItems = Object.keys(SIT).filter(k => sc[k]).map(k => ({ n: SIT[k].l, c: SIT[k].c, v: sc[k].n, lbl: fmtInt(sc[k].n) + ' · ' + fmtHa0(sc[k].a) + ' ha', go: 'cor:situacao' }));
    const cc = {}; for (const t of tals) { const c = condicao(t) || 'Sem monitoramento'; cc[c] = (cc[c] || 0) + num(t.area_ha); }
    const cItems = [...Object.keys(COND), 'Sem monitoramento'].filter(k => cc[k]).map(k => ({ n: k, c: COND[k] || OUTROS, v: cc[k], lbl: fmtHa0(cc[k]) + ' ha', go: 'cor:condicao' }));
    let aItems;
    if (prod) aItems = fazs.map(f => ({ n: f.nome, v: areaTal(S.talPorFaz.get(key(f.id)) || []), go: 'faz:' + f.id })).sort((a, b) => b.v - a.v).slice(0, 10);
    else aItems = S.data.produtores.map(p => ({ n: p.nome, c: S.colors.get(key(p.id)), v: (S.fazPorProd.get(key(p.id)) || []).reduce((s, f) => s + areaTal(S.talPorFaz.get(key(f.id)) || []), 0), go: 'prod:' + p.id })).sort((a, b) => b.v - a.v);
    aItems.forEach(i => i.lbl = fmtHa0(i.v) + ' ha');
    const pendList = pend.slice().sort((a, b) => (atrasada(b) - atrasada(a)) || (a.data_prevista || '9').localeCompare(b.data_prevista || '9')).slice(0, 6);
    $('#pn-grid').innerHTML = `
      <section class="card-box"><h3>Situação dos talhões <small>clique para ver no mapa</small></h3>${barras(sItems, { colorFill: 1 })}</section>
      <section class="card-box"><h3>Área por variedade <small>safra ${esc(safra || '—')}</small></h3>${barras(vItems)}</section>
      <section class="card-box"><h3>Ordens pendentes <small><a href="#ordens">ver todas</a></small></h3><div class="list">${pendList.map(o => {
        return `<div class="row" data-edit="ordens:${esc(o.id)}"><b>${esc(o.titulo)}</b>${atrasada(o) ? '<span class="pill bad">Atrasada</span>' : `<span class="pill ${STATUS_CLS[o.status] || ''}">${esc(o.status || 'Planejada')}</span>`}<small>${esc(fazNomesOrdem(o, 2))} · prevista ${fmtDate(o.data_prevista)}</small></div>`;
      }).join('') || '<p class="empty">Nenhuma ordem pendente.</p>'}</div></section>
      <section class="card-box"><h3>${prod ? 'Área por fazenda' : 'Área por produtor'}</h3>${barras(aItems)}</section>
      <section class="card-box"><h3>Condição dos talhões <small>última visita, em hectares</small></h3>${barras(cItems, { colorFill: 1 })}</section>`;
  }
  function desenharPnMapa() {
    const el = $('#pn-map'); if (!el || !window.L || el.offsetParent === null) return;
    if (!PN.map) {
      PN.map = L.map(el, { zoomControl: true, preferCanvas: true, attributionControl: true, scrollWheelZoom: false });
      L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagem: Esri, Maxar' }).addTo(PN.map);
      PN.layer = L.featureGroup().addTo(PN.map); PN.faz = L.featureGroup().addTo(PN.map);
      PN.map.on('zoomend', () => { const z = PN.map.getZoom() < 12; if (z !== PN.map.hasLayer(PN.faz)) z ? PN.faz.addTo(PN.map) : PN.map.removeLayer(PN.faz); });
      PN.fit = true;
    }
    PN.map.invalidateSize();
    PN.layer.clearLayers(); PN.faz.clearLayers();
    const cont = {}, porFaz = new Map();
    for (const t of PN.tals || []) {
      const a = atividade(t); cont[a] = (cont[a] || 0) + 1;
      if (!t.geometry || PN.ocultos.has(a)) continue;
      const l = L.geoJSON(t.geometry, { style: { color: ATV[a].c, weight: 1.2, fillColor: ATV[a].c, fillOpacity: a === 'semsafra' ? 0.25 : 0.55 } });
      l.bindTooltip(`<b>${esc(nomeTal(t))}</b> · ${esc(get('fazendas', t.fazenda_id)?.nome || '')}<br><span style="font-weight:400">${esc(ATV[a].l)}</span>`, { sticky: true, className: 'lbl' });
      l.on('click', () => { location.hash = 'mapa'; setTimeout(() => selectTalhao(t.id, true), 80); });
      l.addTo(PN.layer);
      const k = key(t.fazenda_id); if (!porFaz.has(k)) porFaz.set(k, []); porFaz.get(k).push([t, a, l]);
    }
    for (const [fid, arr] of porFaz) {
      let b = null; for (const [, , l] of arr) { const lb = l.getBounds(); b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast()); }
      let pior = 'semsafra'; for (const k of Object.keys(ATV)) if (arr.some(x => x[1] === k)) { pior = k; break; }
      L.marker(b.getCenter(), { icon: L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 17], html: `<div class="cluster" style="--c:${ATV[pior].c}">${arr.length}</div>` }) })
        .bindTooltip(esc(get('fazendas', fid)?.nome || '') + ' · ' + arr.length + ' talhões', { className: 'lbl' })
        .on('click', () => PN.map.fitBounds(b, { padding: [20, 20] })).addTo(PN.faz);
    }
    if (PN.map.getZoom() >= 12 && PN.map.hasLayer(PN.faz)) PN.map.removeLayer(PN.faz);
    $('#pn-filtros').innerHTML = '<b>Filtros</b>' + Object.entries(ATV).map(([k, a]) => `<label class="pf"><input type="checkbox" data-pn-f="${k}" ${PN.ocultos.has(k) ? '' : 'checked'}><i class="dot" style="background:${a.c}"></i><span>${esc(a.l)}</span><span class="num muted">${fmtInt(cont[k] || 0)}</span></label>`).join('');
    if (PN.fit || PN.lastProd !== PN.prod) { const b = PN.layer.getLayers().length ? PN.layer.getBounds() : null; if (b && b.isValid()) PN.map.fitBounds(b, { padding: [16, 16] }); else PN.map.setView([-19.76, -48.57], 8); PN.fit = false; PN.lastProd = PN.prod; }
  }

  // ---------- Feed (mural das visitas) ----------
  const FD = { aba: 'mural', lim: 15, f: { prod: '', faz: '', cult: '', de: '', ate: '', tag: '' }, idx: {} };
  function viewFeed() {
    const root = $('#v-feed');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page feed-page"><details class="card-box filtros" open><summary><h3>Filtrar atividades por</h3><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg></summary>
          <div class="fgrid"><label class="field"><span>Produtor</span><select id="fd-prod"></select></label><label class="field"><span>Fazenda</span><select id="fd-faz"></select></label><label class="field"><span>Cultura</span><select id="fd-cult"></select></label>
          <label class="field"><span>De</span><input type="date" id="fd-de"></label><label class="field"><span>Até</span><input type="date" id="fd-ate"></label><label class="field"><span>Etiqueta</span><select id="fd-tag"></select></label></div></details>
        <div class="tabs" role="tablist"><button role="tab" data-fd-aba="mural">Mural</button><button role="tab" data-fd-aba="minhas">Minhas publicações</button></div>
        <div id="fd-list" class="feed"></div><div id="fd-more" style="text-align:center"></div></div>`;
      root.addEventListener('change', e => {
        const id = e.target.id; if (!id || !id.startsWith('fd-')) return;
        FD.f[id.slice(3)] = e.target.value; if (id === 'fd-prod') FD.f.faz = ''; FD.lim = 15; viewFeed();
      });
      root.addEventListener('click', feedClick);
      root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.cmt-in')) { e.preventDefault(); comentar(e.target); } });
    }
    const f = FD.f;
    $('#fd-prod').innerHTML = prodOpts(); $('#fd-prod').value = f.prod;
    const fz = (f.prod ? (S.fazPorProd.get(f.prod) || []) : S.data.fazendas).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    $('#fd-faz').innerHTML = '<option value="">Todas as fazendas</option>' + fz.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join(''); $('#fd-faz').value = f.faz;
    $('#fd-cult').innerHTML = '<option value="">Todas as culturas</option>' + [...new Set(S.data.safras.map(s => s.cultura).filter(Boolean))].sort().map(c => `<option>${esc(c)}</option>`).join(''); $('#fd-cult').value = f.cult;
    $('#fd-tag').innerHTML = '<option value="">Todas as etiquetas</option>' + S.data.etiquetas.map(t => `<option>${esc(t.nome)}</option>`).join(''); $('#fd-tag').value = f.tag;
    $('#fd-de').value = f.de; $('#fd-ate').value = f.ate;
    root.querySelectorAll('[data-fd-aba]').forEach(b => b.setAttribute('aria-selected', b.dataset.fdAba === FD.aba));
    const fset = f.faz ? new Set([key(f.faz)]) : f.prod ? new Set(fz.map(x => key(x.id))) : null;
    const rows = S.data.monitoramentos.filter(m => {
      const t = get('talhoes', m.talhao_id);
      if (fset && !fset.has(key(fazMon(m)))) return false;
      if (f.de && (m.data || '') < f.de) return false;
      if (f.ate && (m.data || '').slice(0, 10) > f.ate) return false;
      if (f.tag && !(m.etiquetas || []).includes(f.tag)) return false;
      if (f.cult) { const ts = t ? [t] : talsMon(m).map(id => get('talhoes', id)).filter(Boolean); if (!ts.some(x => culturaNaData(x, m.data)?.cultura === f.cult)) return false; }
      if (FD.aba === 'minhas' && m.criado_por !== eu() && (m.responsavel || '').toLowerCase() !== eu().toLowerCase()) return false;
      return true;
    }).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    $('#fd-list').innerHTML = rows.slice(0, FD.lim).map(cardFeed).join('') || `<div class="card-box vazio"><span>${FD.aba === 'minhas' ? 'Você ainda não publicou visitas.' : 'Nenhuma visita encontrada com esses filtros.'}</span></div>`;
    $('#fd-more').innerHTML = rows.length > FD.lim ? `<button class="btn" data-fd-more>Ver mais visitas (${fmtInt(rows.length - FD.lim)} restantes)</button>` : '';
  }
  function culturaNaData(t, d) {
    const s = (S.safPorTal.get(key(t.id)) || []).slice().sort((a, b) => (b.safra || '').localeCompare(a.safra || ''));
    return s.find(x => (!x.data_plantio || x.data_plantio <= (d || '9')) && (!x.data_colheita || x.data_colheita >= (d || ''))) || s[0] || null;
  }
  function cardFeed(m) {
    const t = get('talhoes', m.talhao_id), fz = get('fazendas', fazMon(m)), p = fz && get('produtores', fz.produtor_id);
    const c = t && culturaNaData(t, m.data), sem = semaforo(m), fotos = fotosMon(m), i = FD.idx[m.id] || 0;
    const autor = nomeDe(m.responsavel) || (m.criado_por && m.criado_por !== 'local' ? nomeDe(m.criado_por) : 'Equipe InovaAgro');
    const cur = m.curtidas || {}, up = Object.values(cur).filter(v => v > 0).length, down = Object.values(cur).filter(v => v < 0).length, meu = cur[eu()] || 0;
    const cm = m.comentarios || [];
    return `<article class="card-box post" data-mon="${esc(m.id)}">
      <header class="post-h"><span class="avatar" aria-hidden="true">${esc(iniciais(autor))}</span><div><small class="muted">${fmtDate(m.data)}${m.data && m.data.length > 10 ? ' ' + esc(m.data.slice(11, 16)) : ''}</small><b>${esc(autor)}</b> <span class="muted">· ${esc(p?.nome || '')} | ${esc(fz?.nome || '')}</span></div></header>
      <div class="post-b">
        <div class="carrossel">${fotos.length ? `<img loading="lazy" src="${esc(fotos[i % fotos.length].foto)}" alt="Foto da visita em ${esc(nomeTalMon(m))}" data-zoom="${esc(fotos[i % fotos.length].foto)}">${fotos.length > 1 ? `<button class="nav-f prev" data-fd-foto="-1" aria-label="Foto anterior">‹</button><button class="nav-f next" data-fd-foto="1" aria-label="Próxima foto">›</button><div class="dots">${fotos.map((_, k) => `<i class="${k === i % fotos.length ? 'on' : ''}"></i>`).join('')}</div>` : ''}` : `<div class="semfoto"><svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg><span>Visita sem fotos</span></div>`}</div>
        <div class="post-info"><div class="post-t"><h3>Visita <span>· ${esc(nomeTalMon(m))}</span></h3><span class="sem" style="--c:${ATV[sem].c}" title="Semáforo: ${esc(sem)}"></span></div>
          <dl class="facts"><dt>Safra</dt><dd>${c ? esc([c.cultura, c.safra, c.epoca].filter(Boolean).join(' | ')) : '—'}</dd>
          <dt>Pontos registrados</dt><dd>${(m.pontos || []).length ? `${fmtInt((m.pontos || []).length)} ${fotos.length ? `· ${fotos.length} foto${fotos.length > 1 ? 's' : ''}` : ''} ${(m.pontos || []).some(x => x.lat != null) ? `<button class="lnk" data-mapa-mon="${esc(m.id)}">ver no mapa</button>` : ''}` : '—'}</dd>
          <dt>Estado geral</dt><dd>${m.estado_talhao ? `<i class="dot" style="background:${COND[m.estado_talhao] || OUTROS}"></i> ${esc(m.estado_talhao)}` : '—'}</dd>
          <dt>Estádio fenológico</dt><dd>${m.estadio ? `<span class="chip">${esc(m.estadio)}</span>` : '—'}</dd>
          ${m.alvo || m.resultados ? `<dt>Adversidades</dt><dd>${m.resultados ? m.resultados.map(x => `${esc(x.alvo)}${x.nivel ? ` <span class="pill ${NIVEL_CLS[x.nivel] || ''}">${esc(x.nivel)}</span>` : ''}`).join(', ') : esc(m.alvo)}</dd>` : ''}
          <dt>Etiquetas</dt><dd>${tagsHtml(m.etiquetas) || '—'}</dd>
          <dt>Notas</dt><dd>${esc(m.obs || '—')}</dd></dl>
          <div><button class="btn small" data-edit="monitoramentos:${esc(m.id)}">Abrir visita</button></div></div>
      </div>
      <footer class="post-f"><button class="react ${meu > 0 ? 'on' : ''}" data-fd-reac="1" aria-label="Curtir">${ICR.up}<span>${up}</span></button><button class="react ${meu < 0 ? 'on' : ''}" data-fd-reac="-1" aria-label="Não curtir">${ICR.down}<span>${down}</span></button><button class="react" data-fd-cmt aria-label="Comentários">${ICR.cmt}<span>${cm.length}</span></button></footer>
      <div class="cmts" ${FD.aberto === m.id || cm.length ? '' : 'hidden'}>${cm.map(x => `<div class="cmt"><span class="avatar sm">${esc(iniciais(nomeDe(x.autor)))}</span><div><b>${esc(nomeDe(x.autor))}</b> <small class="muted">${fmtDate(x.data)}</small><p>${esc(x.texto)}</p></div></div>`).join('')}
        ${podeEditar() ? `<div class="cmt-new"><input type="text" class="cmt-in" placeholder="Escreva um comentário e tecle Enter" aria-label="Comentário"><button class="btn small" data-fd-send>Enviar</button></div>` : ''}</div>
    </article>`;
  }
  const ICR = {
    up: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 10v10H4V10zM7 10l4-7c1.5 0 2.5 1 2.2 2.6L12.6 9H19a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 20H7"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 14V4H4v10zM7 14l4 7c1.5 0 2.5-1 2.2-2.6L12.6 15H19a2 2 0 0 0 2-2.3l-1.3-7A2 2 0 0 0 17.7 4H7"/></svg>',
    cmt: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  };
  async function feedClick(e) {
    const ab = e.target.closest('[data-fd-aba]'); if (ab) { FD.aba = ab.dataset.fdAba; FD.lim = 15; viewFeed(); return; }
    if (e.target.closest('[data-fd-more]')) { FD.lim += 15; viewFeed(); return; }
    const post = e.target.closest('[data-mon]'); if (!post) return;
    const m = get('monitoramentos', post.dataset.mon); if (!m) return;
    const fo = e.target.closest('[data-fd-foto]'); if (fo) { const n = fotosMon(m).length; FD.idx[m.id] = ((FD.idx[m.id] || 0) + Number(fo.dataset.fdFoto) + n) % n; post.outerHTML = cardFeed(m); return; }
    const z = e.target.closest('[data-zoom]'); if (z) { verFoto(z.dataset.zoom); return; }
    if (e.target.closest('[data-fd-cmt]')) { FD.aberto = m.id; const c = $('.cmts', post); c.hidden = false; const i = $('.cmt-in', c); if (i) i.focus(); return; }
    if (e.target.closest('[data-fd-send]')) { comentar($('.cmt-in', post)); return; }
    const r = e.target.closest('[data-fd-reac]'); if (r) {
      if (!podeEditar()) { toast('Seu acesso é só de consulta.'); return; }
      const v = Number(r.dataset.fdReac), cur = Object.assign({}, m.curtidas || {});
      if (cur[eu()] === v) delete cur[eu()]; else cur[eu()] = v;
      try { await Store.save('monitoramentos', Object.assign({}, m, { curtidas: cur })); } catch (err) { }
    }
  }
  async function comentar(inp) {
    if (!inp) return; const txt = inp.value.trim(); if (!txt) return;
    const post = inp.closest('[data-mon]'), m = get('monitoramentos', post.dataset.mon);
    const autor = SB.user ? SB.user.email : 'Você';
    FD.aberto = m.id;
    try { await Store.save('monitoramentos', Object.assign({}, m, { comentarios: [...(m.comentarios || []), { autor, data: new Date().toISOString(), texto: txt }] })); toast('Comentário publicado.'); } catch (err) { }
  }
  function verFoto(src) {
    const bg = document.createElement('div'); bg.className = 'modal-bg foto-bg';
    bg.innerHTML = `<figure class="foto-full"><img src="${esc(src)}" alt="Foto da visita"><figcaption><a href="${esc(src)}" target="_blank" rel="noopener">Abrir em tamanho original</a> · <button class="lnk" data-close>Fechar</button></figcaption></figure>`;
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) bg.remove(); });
    document.body.appendChild(bg);
  }

  // ---------- Notificações ----------
  const NOT = { aba: 'todas', lidas: new Set() };
  try { NOT.lidas = new Set(JSON.parse(localStorage.getItem('inovaagro.notif.lidas') || '[]')); } catch (e) { }
  function notificacoes() {
    if (!S.data.monitoramentos) return [];
    const out = [];
    for (const m of S.data.monitoramentos) {
      const lugar = lugarMon(m);
      const sem = semaforo(m);
      if (diasDesde(m.data) <= 30 && (sem === 'vermelho' || sem === 'amarelo')) out.push({ id: 'mon-' + m.id, tipo: 'feed', data: m.data, cor: ATV[sem].c, t: `Visita em ${sem} em ${lugar}`, d: m.alvo || m.estadio || m.obs || '', go: 'monitoramentos:' + m.id });
      for (const c of m.comentarios || []) if (c.autor !== eu() && diasDesde(c.data) <= 60) out.push({ id: 'cmt-' + m.id + '-' + c.data, tipo: 'feed', data: c.data, cor: '#2a78d6', t: `${nomeDe(c.autor)} comentou a visita em ${lugar}`, d: c.texto, go: 'monitoramentos:' + m.id });
    }
    for (const o of S.data.ordens) {
      const f = fazNomesOrdem(o, 2);
      if (atrasada(o)) out.push({ id: 'atr-' + o.id, tipo: 'atividades', data: o.data_prevista, cor: '#d03b3b', t: `Ordem atrasada: ${o.titulo}`, d: `${f} · prevista para ${fmtDate(o.data_prevista)}`, go: 'ordens:' + o.id });
      else if (o.status === 'Concluída' && diasDesde(o.data_conclusao) <= 15) out.push({ id: 'exe-' + o.id, tipo: 'atividades', data: o.data_conclusao, cor: '#2a78d6', t: `Ordem executada: ${o.titulo}`, d: f, go: 'ordens:' + o.id });
      else if (pendente(o) && o.data_emissao && diasDesde(o.data_emissao) <= 15) out.push({ id: 'emi-' + o.id, tipo: 'atividades', data: o.data_emissao, cor: '#7a4fd0', t: `Nova ordem emitida: ${o.titulo}`, d: f, go: 'ordens:' + o.id });
    }
    for (const sb of S.data.silobolsas || []) { if (sb.situacao === 'Extraída') continue; const m = ultSilo(sb); if (m && (m.estado === 'Danificado' || m.estado === 'Rompido')) out.push({ id: 'sb-' + sb.id + m.data, tipo: 'atividades', data: m.data, cor: '#d03b3b', t: 'Silobolsa ' + (sb.codigo || '') + ': ' + m.estado.toLowerCase(), d: fazNome(sb.fazenda_id), go: 'silobolsas:' + sb.id }); else if (!m || diasDesde(m.data) > 30) out.push({ id: 'sbm-' + sb.id + (m ? m.data : ''), tipo: 'atividades', data: m ? m.data : sb.data_enchimento || today(), cor: '#eda100', t: 'Silobolsa ' + (sb.codigo || '') + ' sem monitoramento há mais de 30 dias', d: fazNome(sb.fazenda_id), go: 'silobolsas:' + sb.id }); }
    for (const c of S.data.chuvas) { const ev = [c.granizo === 'Sim' && 'granizo', c.geada === 'Sim' && 'geada', c.vento_forte === 'Sim' && 'dano por vento'].filter(Boolean); if (ev.length && diasDesde(c.data) <= 15) out.push({ id: 'cev-' + c.id, tipo: 'atividades', data: c.data, cor: '#d03b3b', t: 'Alerta de clima: ' + ev.join(', '), d: nomePluv(c), go: 'chuvas:' + c.id }); }
    for (const c of S.data.chuvas) if (diasDesde(c.data) <= 7) out.push({ id: 'chu-' + c.id, tipo: 'atividades', data: c.data, cor: '#2a78d6', t: `Chuva registrada: ${String(c.mm).replace('.', ',')} mm`, d: nomePluv(c), go: 'chuvas:' + c.id });
    if (window.Financeiro) try { out.push(...window.Financeiro.avisos()); } catch (e) { console.warn(e); } // despesas, orçamento e contas
    if (window.Propostas) try { out.push(...window.Propostas.avisos()); } catch (e) { console.warn(e); } // propostas com validade acabando
    if (window.Agenda) try { out.push(...window.Agenda.avisos()); } catch (e) { console.warn(e); } // visitas agendadas atrasadas e de hoje
    if (window.Tempo) try { out.push(...window.Tempo.avisos()); } catch (e) { console.warn(e); } // chuva e vento nas aplicações previstas
    return out.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  }
  function viewNotificacoes() {
    const root = $('#v-notificacoes');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Notificações</h2><p>Alertas das visitas, comentários e ordens dos últimos dias.</p></div><div class="head-acts"><button class="btn" data-not-wa>${icon('whats')} Enviar no WhatsApp</button><button class="btn" data-not-lidas>Marcar todas como lidas</button></div></div>
        <div class="tabs" role="tablist"><button role="tab" data-not-aba="todas">Todas</button><button role="tab" data-not-aba="feed">Feed</button><button role="tab" data-not-aba="atividades">Atividades</button></div><div id="not-list" class="notifs"></div></div>`;
      root.addEventListener('click', e => {
        const a = e.target.closest('[data-not-aba]'); if (a) { NOT.aba = a.dataset.notAba; viewNotificacoes(); return; }
        if (e.target.closest('[data-not-wa]')) { const l = notificacoes().filter(n => (NOT.aba === 'todas' || n.tipo === NOT.aba) && !NOT.lidas.has(n.id)); abrirWhats(textoAlertas(l.length ? l : notificacoes().slice(0, 20))); return; }
        if (e.target.closest('[data-not-lidas]')) { for (const n of notificacoes()) NOT.lidas.add(n.id); salvarLidas(); viewNotificacoes(); updateBadges(); return; }
        const it = e.target.closest('[data-not]'); if (it) { NOT.lidas.add(it.dataset.not); salvarLidas(); updateBadges(); it.classList.remove('nova'); }
      });
    }
    root.querySelectorAll('[data-not-aba]').forEach(b => b.setAttribute('aria-selected', b.dataset.notAba === NOT.aba));
    const lst = notificacoes().filter(n => NOT.aba === 'todas' || n.tipo === NOT.aba).slice(0, 200);
    $('#not-list').innerHTML = lst.map(n => `<button class="notif ${NOT.lidas.has(n.id) ? '' : 'nova'}" data-not="${esc(n.id)}" data-edit="${esc(n.go)}"><i class="dot" style="background:${n.cor}"></i><span><b>${esc(n.t)}</b><small class="muted">${esc(n.d)}</small></span><small class="muted num">${fmtDate(n.data)}</small></button>`).join('')
      || `<div class="card-box vazio"><svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${IC.notificacoes}</svg><span>Você ainda não tem notificações para consultar.</span></div>`;
  }
  const salvarLidas = () => { try { localStorage.setItem('inovaagro.notif.lidas', JSON.stringify([...NOT.lidas].slice(-3000))); } catch (e) { } };

  // ---------- Histórico do talhão ----------
  function historico(t) {
    if (!t) return;
    const ev = [];
    for (const s of S.safPorTal.get(key(t.id)) || []) {
      if (s.data_plantio) ev.push({ d: s.data_plantio, safra: s.safra, ic: 'safras', c: '#1baf7a', t: 'Plantio · ' + [s.cultura, s.variedade].filter(Boolean).join(' · '), s: s.area_ha ? fmtHa(s.area_ha) + ' ha' : '', go: 'safras:' + s.id });
      if (s.data_colheita) ev.push({ d: s.data_colheita, safra: s.safra, ic: 'colheita', c: '#eda100', t: 'Colheita · ' + (s.cultura || ''), s: s.produtividade ? 'produtividade ' + esc(s.produtividade) : '', go: 'safras:' + s.id });
      if (!s.data_plantio && !s.data_colheita) ev.push({ d: s.data_plantio_programada || '', safra: s.safra, ic: 'planejamento', c: '#9a9a8a', t: 'Planejado · ' + [s.cultura, s.epoca].filter(Boolean).join(' · '), s: '', go: 'safras:' + s.id });
    }
    for (const m of S.monPorTal.get(key(t.id)) || []) { const sm = semaforo(m); ev.push({ d: m.data, ic: 'monitoramentos', c: ATV[sm].c, t: 'Visita' + (m.alvo ? ' · ' + m.alvo : m.estadio ? ' · ' + m.estadio : ''), s: [m.estado_talhao, fotosMon(m).length ? fotosMon(m).length + ' fotos' : ''].filter(Boolean).join(' · '), go: 'monitoramentos:' + m.id }); }
    for (const o of S.ordPorTal.get(key(t.id)) || []) ev.push({ d: o.status === 'Concluída' ? (o.data_conclusao || o.data_prevista) : o.data_prevista, ic: 'ordens', c: o.status === 'Concluída' ? '#2a78d6' : atrasada(o) ? '#d03b3b' : '#7a4fd0', t: (o.tipo || 'Ordem') + ' · ' + o.titulo, s: (o.status || 'Planejada') + ((o.produtos || []).length ? ' · ' + o.produtos.map(p => p.produto).join(', ') : ''), go: 'ordens:' + o.id });
    for (const a of S.data.avancos.filter(x => key(x.talhao_id) === key(t.id))) ev.push({ d: a.data, ic: 'avancos', c: '#1baf7a', t: 'Avanço de ' + (a.tipo || '').toLowerCase(), s: fmtHa(a.area_ha) + ' ha', go: 'avancos:' + a.id });
    for (const c of S.data.controles.filter(x => key(x.talhao_id) === key(t.id))) ev.push({ d: c.data, ic: 'controles', c: '#6250d6', t: 'Controle · ' + c.tipo, s: c.valor != null ? c.valor + ' ' + (c.unidade || '') : '', go: 'controles:' + c.id });
    ev.sort((a, b) => (b.d || '').localeCompare(a.d || ''));
    let grp = null, html = '';
    for (const e of ev) {
      const g = e.d ? e.d.slice(0, 4) : 'Sem data';
      if (g !== grp) { html += `<h4 class="tl-g">${esc(g)}</h4>`; grp = g; }
      html += `<button class="tl-it" data-edit="${esc(e.go)}"><span class="tl-ic" style="--c:${e.c}">${icon(e.ic)}</span><span><b>${esc(e.t)}</b><small class="muted">${esc(e.s || '')}</small></span><small class="muted num">${fmtDate(e.d)}</small></button>`;
    }
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal wide" role="dialog" aria-modal="true" aria-labelledby="htitle"><header><div><div class="eyebrow">${esc(get('fazendas', t.fazenda_id)?.nome || '')} · ${fmtHa(t.area_ha)} ha</div><h2 id="htitle">Histórico do ${esc(nomeTal(t))}</h2></div><button class="x" data-close aria-label="Fechar">×</button></header>
      <div class="tl">${html || '<p class="empty">Nenhuma atividade registrada neste talhão.</p>'}</div></div>`;
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) bg.remove(); else if (e.target.closest('[data-edit]')) bg.remove(); });
    document.body.appendChild(bg);
  }

  // ---------- Planejamento da cultura ----------
  const PL = { sel: new Set(), q: '', cultura: 'Cana-de-açúcar', epoca: 'Cana soca', ciclo: '', obj: '' };
  function cicloAtual() { const y = new Date().getFullYear(), m = new Date().getMonth(); const a = m >= 6 ? y : y - 1; return a + '/' + String(a + 1).slice(2); }
  function viewPlanejamento() {
    const root = $('#v-planejamento');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      PL.ciclo = PL.ciclo || cicloAtual();
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Planejamento da cultura</h2><p>Defina cultura, época e ciclo e aplique a vários talhões de uma vez. Cada talhão escolhido ganha uma safra planejada.</p></div></div>
        <div class="pl-grid"><section class="card-box"><h3>1. O que vai ser plantado</h3>
          <label class="field"><span>Cultura</span><select id="pl-cultura">${CULTURAS.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
          <label class="field"><span>Época de plantio</span><select id="pl-epoca">${EPOCAS.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
          <label class="field"><span>Ciclo (ano)</span><input type="text" id="pl-ciclo" placeholder="2026/27"></label>
          <label class="field"><span>Produtividade objetivo (t/ha)</span><input type="number" id="pl-obj" inputmode="decimal"></label>
          <div class="pl-res" id="pl-res"></div>
          <button class="btn primary big so-edita" data-pl-criar>Criar planejamento</button></section>
        <section class="card-box"><h3>2. Em quais talhões <small id="pl-cnt"></small></h3>
          <div class="toolbar"><input type="search" id="pl-q" placeholder="Buscar produtor, fazenda ou talhão" aria-label="Buscar talhões"><button class="btn small" data-pl-todos>Marcar todos os visíveis</button><button class="btn small" data-pl-nenhum>Limpar</button></div>
          <div class="pl-tree" id="pl-tree"></div></section></div>
        <section class="card-box"><h3>Planejamentos existentes</h3><div class="table-wrap"><table><thead><tr><th>Ciclo</th><th>Cultura</th><th>Época</th><th class="r">Talhões</th><th class="r">Área (ha)</th><th class="r">Plantados</th><th class="r">Colhidos</th></tr></thead><tbody id="pl-tb"></tbody></table></div></section></div>`;
      root.addEventListener('input', e => { if (e.target.id === 'pl-q') { PL.q = e.target.value; arvorePl(); } else if (e.target.id && e.target.id.startsWith('pl-')) PL[e.target.id.slice(3)] = e.target.value; resumoPl(); });
      root.addEventListener('change', e => {
        if (e.target.id && e.target.id.startsWith('pl-')) { PL[e.target.id.slice(3)] = e.target.value; resumoPl(); return; }
        const c = e.target.closest('[data-pl]'); if (!c) return;
        const ids = c.dataset.pl.split(','); for (const id of ids) if (c.checked) PL.sel.add(id); else PL.sel.delete(id);
        arvorePl(); resumoPl();
      });
      root.addEventListener('click', async e => {
        if (e.target.closest('[data-pl-todos]')) { for (const t of talVisPl()) PL.sel.add(key(t.id)); arvorePl(); resumoPl(); }
        if (e.target.closest('[data-pl-nenhum]')) { PL.sel.clear(); arvorePl(); resumoPl(); }
        const tr = e.target.closest('tr[data-pl-g]'); if (tr) { const [ci, cu, ep] = JSON.parse(tr.dataset.plG); location.hash = 'safras'; setTimeout(() => { const q = $('#q-safras'); if (q) { q.value = cu; q.dispatchEvent(new Event('input')); } const f = $('#f-safras'); if (f) { f.value = ci; f.dispatchEvent(new Event('change')); } }, 80); }
        if (e.target.closest('[data-pl-criar]')) {
          if (!podeEditar()) { toast('Seu acesso é só de consulta.'); return; }
          if (!PL.ciclo.trim()) { toast('Preencha o ciclo, por exemplo 2026/27.'); return; }
          if (!PL.sel.size) { toast('Marque pelo menos um talhão.'); return; }
          const ja = new Set(S.data.safras.filter(s => s.safra === PL.ciclo.trim() && s.cultura === PL.cultura && (s.epoca || '') === PL.epoca).map(s => key(s.talhao_id)));
          const novos = [...PL.sel].filter(id => !ja.has(id)).map(id => { const t = get('talhoes', id); return { id: newId(), safra: PL.ciclo.trim(), cultura: PL.cultura, epoca: PL.epoca, talhao_id: t.id, area_ha: num(t.area_ha) || null, produtividade_objetivo: PL.obj ? Number(PL.obj) : null, planejado: true }; });
          if (!novos.length) { toast('Esses talhões já têm esse planejamento.'); return; }
          const b = e.target.closest('[data-pl-criar]'); b.disabled = true; b.textContent = 'Salvando…';
          try {
            if (Store.mode === 'supabase') { await SB.upsert('safras', novos); S.base.safras.push(...novos); S.version++; rebuild(); refresh(); }
            else for (const n of novos) await Store.save('safras', n);
            toast(fmtInt(novos.length) + ' talhões planejados.'); PL.sel.clear(); viewPlanejamento();
          } catch (err) { toast('Não foi possível salvar o planejamento.'); }
          b.disabled = false; b.textContent = 'Criar planejamento';
        }
      });
    }
    for (const k of ['cultura', 'epoca', 'ciclo', 'obj']) $('#pl-' + k).value = PL[k];
    $('#pl-q').value = PL.q;
    arvorePl(); resumoPl();
    const g = new Map();
    for (const s of S.data.safras) { const k = JSON.stringify([s.safra || '', s.cultura || '', s.epoca || '']); const x = g.get(k) || { n: 0, a: 0, p: 0, c: 0 }; x.n++; x.a += num(s.area_ha) || num(get('talhoes', s.talhao_id)?.area_ha); if (s.data_plantio) x.p++; if (s.data_colheita) x.c++; g.set(k, x); }
    $('#pl-tb').innerHTML = [...g.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([k, x]) => { const [ci, cu, ep] = JSON.parse(k); return `<tr data-pl-g="${esc(k)}"><td>${esc(ci)}</td><td><i class="dot" style="background:${CULT_COLOR[cu] || OUTROS};margin-right:6px"></i>${esc(cu)}</td><td>${esc(ep || '—')}</td><td class="r">${fmtInt(x.n)}</td><td class="r">${fmtHa(x.a)}</td><td class="r">${fmtInt(x.p)}</td><td class="r">${fmtInt(x.c)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted">Nenhum planejamento.</td></tr>';
  }
  function talVisPl() {
    const q = PL.q.trim().toLowerCase();
    return S.data.talhoes.filter(t => { if (!q) return true; const f = get('fazendas', t.fazenda_id), p = get('produtores', t._prod); return [t.nome, f?.nome, p?.nome].join(' ').toLowerCase().includes(q); });
  }
  function arvorePl() {
    const vis = talVisPl(), byF = new Map();
    for (const t of vis) { const k = key(t.fazenda_id); if (!byF.has(k)) byF.set(k, []); byF.get(k).push(t); }
    let html = '';
    for (const p of S.data.produtores) {
      const fz = (S.fazPorProd.get(key(p.id)) || []).filter(f => byF.has(key(f.id))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      if (!fz.length) continue;
      const allP = fz.flatMap(f => byF.get(key(f.id)).map(t => key(t.id)));
      const nP = allP.filter(id => PL.sel.has(id)).length;
      html += `<details ${PL.q ? 'open' : ''}><summary><label class="ck"><input type="checkbox" data-pl="${allP.join(',')}" ${nP === allP.length ? 'checked' : ''} ${nP && nP < allP.length ? 'data-mixed' : ''}> <b>${esc(p.nome)}</b></label><span class="muted num">${nP ? fmtInt(nP) + '/' : ''}${fmtInt(allP.length)}</span></summary>`;
      for (const f of fz) {
        const ts = byF.get(key(f.id)).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true })), ids = ts.map(t => key(t.id)), nF = ids.filter(id => PL.sel.has(id)).length;
        html += `<details class="f" ${PL.q ? 'open' : ''}><summary><label class="ck"><input type="checkbox" data-pl="${ids.join(',')}" ${nF === ids.length ? 'checked' : ''} ${nF && nF < ids.length ? 'data-mixed' : ''}> ${esc(f.nome)}</label><span class="muted num">${fmtHa(areaTal(ts))} ha</span></summary><div class="pl-tal">${ts.map(t => { const c = culturaAtual(t); return `<label class="ck"><input type="checkbox" data-pl="${esc(t.id)}" ${PL.sel.has(key(t.id)) ? 'checked' : ''}> ${esc(nomeTal(t))} <span class="muted">${fmtHa(t.area_ha)} ha${c ? ' · ' + esc(c.cultura + ' ' + c.safra) : ''}</span></label>`; }).join('')}</div></details>`;
      }
      html += '</details>';
    }
    $('#pl-tree').innerHTML = html || '<p class="empty">Nenhum talhão encontrado.</p>';
    $('#pl-tree').querySelectorAll('[data-mixed]').forEach(i => i.indeterminate = true);
  }
  function resumoPl() {
    const ts = [...PL.sel].map(id => get('talhoes', id)).filter(Boolean);
    $('#pl-cnt').textContent = ts.length ? fmtInt(ts.length) + ' talhões marcados' : '';
    $('#pl-res').innerHTML = ts.length ? `<b>${esc(PL.cultura)} · ${esc(PL.epoca)} · ${esc(PL.ciclo || '—')}</b><span>${fmtInt(ts.length)} talhões · ${fmtHa(areaTal(ts))} ha</span>` : '<span class="muted">Marque os talhões ao lado.</span>';
  }

  // ---------- Importar / Exportar ----------
  function viewImportar() {
    const root = $('#v-importar');
    if (root.dataset.ready) return;
    root.dataset.ready = 1;
    root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Importar / Exportar</h2><p>Leve os dados para planilhas ou carregue um arquivo exportado do SIMA.</p></div></div>
      <div class="grid2"><section class="card-box"><h3>Exportar</h3><p class="muted" style="margin:0">Baixe todos os cadastros e atividades.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-exp="xlsx">${icon('xls')} Planilha Excel (uma aba por cadastro)</button><button class="btn" data-act="export">${icon('importar')} Arquivo de dados (JSON)</button></div></section>
      <section class="card-box"><h3>Importar</h3><p class="muted" style="margin:0">Carregue o arquivo de dados (JSON). O que já foi editado no site é mantido.</p>
        <div><button class="btn primary" data-act="import">Escolher arquivo…</button></div></section></div></div>`;
    root.addEventListener('click', async e => {
      if (!e.target.closest('[data-exp="xlsx"]')) return;
      try {
        await loadLib('xlsx');
        const wb = XLSX.utils.book_new();
        const plano = r => { const o = {}; for (const [k, v] of Object.entries(r)) { if (k.startsWith('_') || k === 'geometry') continue; o[k] = v != null && typeof v === 'object' ? JSON.stringify(v) : v; } return o; };
        for (const k of KINDS) if (S.data[k].length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(S.data[k].map(plano)), (TITULO[k] || k).slice(0, 31));
        const name = 'inovaagro-cadastros-' + today() + '.xlsx';
        const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
        if (dl) await dl.save({ filename: name, data: new Uint8Array(buf) });
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = name; a.click(); }
      } catch (err) { toast('Não foi possível gerar a planilha. Verifique a internet.'); }
    });
  }

  // ---------- Análise (painéis) ----------
  const AN = { aba: 'estrutura', prod: '', safra: '' };
  function colunas(items, unid) {
    // gráfico de colunas simples em SVG (uma série), escala única
    if (!items.length || !items.some(i => i.v)) return '<p class="empty">Nenhum registro neste período.</p>';
    const W = Math.max(320, items.length * 46), H = 180, pad = 26, max = Math.max(...items.map(i => i.v), 0) || 1, bw = Math.min(30, (W - pad) / items.length - 8);
    const step = (W - pad) / items.length;
    return `<div class="svg-wrap"><svg viewBox="0 0 ${W} ${H + 34}" width="100%" style="min-width:${Math.min(W, 420)}px;height:auto" role="img" aria-label="Gráfico de colunas">
      <line x1="${pad}" y1="${H}" x2="${W}" y2="${H}" stroke="var(--line)"/>
      ${items.map((it, i) => { const h = it.v / max * (H - 20), x = pad + i * step + (step - bw) / 2; return `<g><title>${esc(it.n)}: ${esc(it.lbl || fmtHa0(it.v))} ${unid || ''}</title><path d="M${x},${H} v${-Math.max(h, 1) + 4} a4,4 0 0 1 4,-4 h${bw - 8} a4,4 0 0 1 4,4 v${Math.max(h, 1) - 4} z" fill="${it.c || 'var(--brand)'}"/>${it.v ? `<text x="${x + bw / 2}" y="${H - h - 5}" text-anchor="middle" font-size="10" fill="var(--muted)">${esc(it.lbl || fmtHa0(it.v))}</text>` : ''}<text x="${x + bw / 2}" y="${H + 14}" text-anchor="middle" font-size="10" fill="var(--muted)">${esc(it.n)}</text></g>`; }).join('')}
    </svg></div>`;
  }
  const mesLbl = ym => { const [y, m] = ym.split('-'); return ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(m) - 1] + '/' + y.slice(2); };
  function ultimosMeses(n, datas) {
    // termina no mês atual; se não houver registro no período, termina no mês do último registro
    const out = [], hoje = new Date(); let d = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const ult = (datas || []).filter(Boolean).sort().pop(); if (ult) { const u = new Date(ult.slice(0, 7) + '-01T12:00'); const lim = new Date(d.getFullYear(), d.getMonth() - n + 1, 1); if (u < lim) d = new Date(u.getFullYear(), u.getMonth(), 1); } for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); } return out; }
  function viewAnalise() {
    const root = $('#v-analise');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Análise</h2><p>Painéis de estrutura de plantio, visitas, aplicações e chuvas.</p></div><div class="toolbar"><select id="an-prod" aria-label="Produtor"></select><select id="an-safra" aria-label="Safra"></select></div></div>
        <div class="tabs" role="tablist"><button role="tab" data-an="estrutura">Estrutura de plantio</button><button role="tab" data-an="visitas">Visitas</button><button role="tab" data-an="aplicacoes">Aplicações</button><button role="tab" data-an="chuvas">Chuvas</button></div>
        <div id="an-body" class="an-body"></div></div>`;
      root.addEventListener('click', e => { const t = e.target.closest('[data-an]'); if (t) { AN.aba = t.dataset.an; viewAnalise(); } });
      root.addEventListener('change', e => { if (e.target.id === 'an-prod') AN.prod = e.target.value; if (e.target.id === 'an-safra') AN.safra = e.target.value; viewAnalise(); });
    }
    root.querySelectorAll('[data-an]').forEach(b => b.setAttribute('aria-selected', b.dataset.an === AN.aba));
    $('#an-prod').innerHTML = prodOpts(); $('#an-prod').value = AN.prod;
    const sl = safrasLista(); if (!sl.includes(AN.safra)) AN.safra = sl.includes(conf('preferencias').safra_padrao) ? conf('preferencias').safra_padrao : sl[0] || '';
    $('#an-safra').innerHTML = sl.map(s => `<option>${esc(s)}</option>`).join(''); $('#an-safra').value = AN.safra;
    const fazs = AN.prod ? (S.fazPorProd.get(AN.prod) || []) : S.data.fazendas, fset = new Set(fazs.map(f => key(f.id)));
    const tals = S.data.talhoes.filter(t => fset.has(key(t.fazenda_id))), tset = new Set(tals.map(t => key(t.id)));
    const aS = s => num(s.area_ha) || num(get('talhoes', s.talhao_id)?.area_ha);
    const box = (t, sub, html, cls = '') => `<section class="card-box ${cls}"><h3>${t}${sub ? ` <small>${sub}</small>` : ''}</h3>${html}</section>`;
    let html = '';
    if (AN.aba === 'estrutura') {
      const saf = S.data.safras.filter(s => s.safra === AN.safra && tset.has(key(s.talhao_id)));
      const plan = saf.reduce((a, s) => a + aS(s), 0), plant = saf.filter(s => s.data_plantio).reduce((a, s) => a + aS(s), 0), colh = saf.filter(s => s.data_colheita).reduce((a, s) => a + aS(s), 0);
      const semSafra = tals.filter(t => !saf.some(s => key(s.talhao_id) === key(t.id)));
      const by = f => { const m = new Map(); for (const s of saf) { const k = f(s) || 'Não informado'; m.set(k, (m.get(k) || 0) + aS(s)); } return [...m.entries()].sort((a, b) => b[1] - a[1]); };
      const cult = by(s => s.cultura).map(([n, v]) => ({ n, v, c: CULT_COLOR[n] || OUTROS, lbl: fmtHa0(v) + ' ha' }));
      const vari = by(s => s.variedade).slice(0, 12).map(([n, v]) => ({ n, v, lbl: fmtHa0(v) + ' ha' }));
      const epo = by(s => s.epoca).map(([n, v]) => ({ n, v, lbl: fmtHa0(v) + ' ha' }));
      const porFaz = fazs.map(f => { const ts = new Set((S.talPorFaz.get(key(f.id)) || []).map(t => key(t.id))); const ss = saf.filter(s => ts.has(key(s.talhao_id))); return [f, ss.reduce((a, s) => a + aS(s), 0), ss.filter(s => s.data_plantio).reduce((a, s) => a + aS(s), 0), ss.filter(s => s.data_colheita).reduce((a, s) => a + aS(s), 0)]; }).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
      html = `<div class="tiles">${[['Área planejada', fmtHa0(plan) + ' ha', fmtInt(saf.length) + ' talhões'], ['Plantada', fmtHa0(plant) + ' ha', plan ? Math.round(plant / plan * 100) + '% do planejado' : '—'], ['Colhida', fmtHa0(colh) + ' ha', plan ? Math.round(colh / plan * 100) + '% do planejado' : '—'], ['Sem safra ' + AN.safra, fmtInt(semSafra.length) + ' talhões', fmtHa0(areaTal(semSafra)) + ' ha', semSafra.length]].map(([l, v, s, al]) => `<div class="tile ${al ? 'alert' : ''}"><span class="lbl">${l}</span><span class="val">${v}</span><span class="sub">${s}</span></div>`).join('')}</div>
        <div class="grid2">${box('Área por cultura', AN.safra, barras(cult, { colorFill: 1 }))}${box('Área por variedade', 'maiores 12', barras(vari))}${box('Área por época de plantio', '', barras(epo))}
        ${box('Planejado, plantado e colhido por fazenda', 'hectares', tabela(['Fazenda', 'Planejado', 'Plantado', 'Colhido', '% plantado'], porFaz.map(([f, a, p, c]) => [esc(f.nome), fmtHa(a), fmtHa(p), fmtHa(c), a ? Math.round(p / a * 100) + '%' : '—'])), 'span2')}</div>`;
    } else if (AN.aba === 'visitas') {
      const mons = S.data.monitoramentos.filter(m => monEm(m, tset));
      const ult = new Map(); for (const m of mons) for (const id of talsMon(m)) { const k = key(id); if (!ult.has(k) || (m.data || '') > ult.get(k)) ult.set(k, m.data || ''); }
      const faixas = [['Até 7 dias', 0, 7, '#0ca30c'], ['8 a 15 dias', 8, 15, '#6cc04a'], ['16 a 30 dias', 16, 30, '#eda100'], ['31 a 60 dias', 31, 60, '#ec835a'], ['Mais de 60 dias', 61, 1e8, '#d03b3b']];
      const fx = faixas.map(([n, a, b, c]) => { const ts = tals.filter(t => ult.has(key(t.id)) && diasDesde(ult.get(key(t.id))) >= a && diasDesde(ult.get(key(t.id))) <= b); return { n, c, v: areaTal(ts), lbl: fmtInt(ts.length) + ' talhões · ' + fmtHa0(areaTal(ts)) + ' ha' }; });
      const nunca = tals.filter(t => !ult.has(key(t.id))); fx.push({ n: 'Nunca visitados', c: OUTROS, v: areaTal(nunca), lbl: fmtInt(nunca.length) + ' talhões · ' + fmtHa0(areaTal(nunca)) + ' ha' });
      const a30 = areaTal(tals.filter(t => ult.has(key(t.id)) && diasDesde(ult.get(key(t.id))) <= 30)), area = areaTal(tals);
      const meses = ultimosMeses(12, mons.map(m => m.data)), pm = meses.map(ym => ({ n: mesLbl(ym), v: mons.filter(m => (m.data || '').startsWith(ym)).length })); pm.forEach(x => x.lbl = fmtInt(x.v));
      const adv = new Map(); for (const m of mons) for (const r of m.resultados || [{ alvo: m.alvo, nivel: m.nivel }]) { if (!r.alvo) continue; const x = adv.get(r.alvo) || { n: 0, alto: 0 }; x.n++; if (r.nivel === 'Alto' || r.nivel === 'Médio') x.alto++; adv.set(r.alvo, x); }
      const advI = [...adv.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10).map(([n, x]) => ({ n, v: x.n, lbl: fmtInt(x.n) + ' registros' + (x.alto ? ' · ' + x.alto + ' em alerta' : '') }));
      const resp = new Map(); for (const m of mons) { const k = m.responsavel || 'Sem responsável'; resp.set(k, (resp.get(k) || 0) + 1); }
      html = `<div class="tiles">${[['Área visitada em 30 dias', area ? Math.round(a30 / area * 100) + '%' : '—', fmtHa0(a30) + ' de ' + fmtHa0(area) + ' ha'], ['Visitas', fmtInt(mons.length), fmtInt(mons.filter(m => diasDesde(m.data) <= 30).length) + ' nos últimos 30 dias'], ['Talhões nunca visitados', fmtInt(nunca.length), fmtHa0(areaTal(nunca)) + ' ha', nunca.length]].map(([l, v, s, al]) => `<div class="tile ${al ? 'alert' : ''}"><span class="lbl">${l}</span><span class="val">${v}</span><span class="sub">${s}</span></div>`).join('')}</div>
        <div class="grid2">${box('Área por dias desde a última visita', 'hectares', barras(fx, { colorFill: 1 }))}${box('Visitas por mês', '12 meses até ' + mesLbl(meses[11]), colunas(pm, 'visitas'))}${box('Adversidades mais registradas', '', barras(advI))}${box('Visitas por responsável', '', barras([...resp.entries()].sort((a, b) => b[1] - a[1]).map(([n, v]) => ({ n, v, lbl: fmtInt(v) }))))}</div>`;
    } else if (AN.aba === 'aplicacoes') {
      const ords = S.data.ordens.filter(o => ordNaFaz(o, fset) && (!AN.safra || (o.talhao_ids || []).some(t => (S.safPorTal.get(key(t)) || []).some(s => s.safra === AN.safra))));
      const areaO = o => num(o.area_ha) || areaTal((o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean));
      const tp = new Map(); for (const o of ords) { const k = o.tipo || 'Outro'; const x = tp.get(k) || { n: 0, a: 0 }; x.n++; x.a += areaO(o); tp.set(k, x); }
      const st = STATUS.map(s => { const os = ords.filter(o => (o.status || 'Planejada') === s); return { n: s, v: os.length, c: { Planejada: '#7a4fd0', 'Em andamento': '#eda100', Concluída: '#2a78d6', Cancelada: OUTROS }[s], lbl: fmtInt(os.length) + ' · ' + fmtHa0(os.reduce((a, o) => a + areaO(o), 0)) + ' ha' }; });
      const pr = new Map(); for (const o of ords) for (const p of o.produtos || []) { const x = pr.get(p.produto) || { n: 0, tot: 0, u: p.unidade_total || '', cl: p.classe || '' }; x.n++; x.tot += num(p.aplicado_total ?? p.total); pr.set(p.produto, x); }
      const cls = new Map(); for (const [, x] of pr) cls.set(x.cl || 'Outros', (cls.get(x.cl || 'Outros') || 0) + x.n);
      const meses = ultimosMeses(12, ords.filter(o => o.status === 'Concluída').map(o => o.data_conclusao)), am = meses.map(ym => { const v = ords.filter(o => o.status === 'Concluída' && (o.data_conclusao || '').startsWith(ym)).reduce((a, o) => a + areaO(o), 0); return { n: mesLbl(ym), v, lbl: fmtHa0(v) }; });
      html = `<div class="grid2">${box('Ordens por situação', '', barras(st, { colorFill: 1 }))}${box('Ordens por tipo', '', barras([...tp.entries()].sort((a, b) => b[1].a - a[1].a).map(([n, x]) => ({ n, v: x.a, lbl: fmtInt(x.n) + ' ordens · ' + fmtHa0(x.a) + ' ha' }))))}
        ${box('Área executada por mês', 'hectares, 12 meses até ' + mesLbl(meses[11]), colunas(am, 'ha'))}${box('Produtos por classe', 'vezes usados', barras([...cls.entries()].sort((a, b) => b[1] - a[1]).map(([n, v]) => ({ n, v, lbl: fmtInt(v) }))))}
        ${box('Produtos mais usados', '', tabela(['Produto', 'Classe', 'Ordens', 'Total aplicado'], [...pr.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 25).map(([n, x]) => [esc(n), esc(x.cl), fmtInt(x.n), x.tot.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' ' + esc(x.u)])), 'span2')}</div>`;
    } else {
      const meses = ultimosMeses(12, S.data.chuvas.map(c => c.data)), pvs = S.data.pluviometros;
      const cm = meses.map(ym => { const v = S.data.chuvas.filter(c => (c.data || '').startsWith(ym)).reduce((a, c) => a + num(c.mm), 0); return { n: mesLbl(ym), v, c: '#2a78d6', lbl: fmtHa0(v) }; });
      html = `<div class="grid2">${box('Chuva registrada por mês', 'mm, todos os pluviômetros', colunas(cm, 'mm'))}${box('Acumulado por pluviômetro', '', tabela(['Pluviômetro', 'Fazenda', 'Registros', 'Últimos 30 dias', 'Total'], pvs.map(p => { const c = S.data.chuvas.filter(x => key(x.pluviometro_id) === key(p.id)); return [esc(p.nome), fazNome(p.fazenda_id), fmtInt(c.length), fmtHa0(c.filter(x => diasDesde(x.data) <= 30).reduce((a, x) => a + num(x.mm), 0)) + ' mm', fmtHa0(c.reduce((a, x) => a + num(x.mm), 0)) + ' mm']; })))}</div>
        <p class="muted">Para a previsão do tempo e a chuva estimada por satélite de cada fazenda, abra <a href="#clima">Chuvas e previsão</a>.</p>`;
    }
    $('#an-body').innerHTML = html;
  }

  // ---------- Relatórios do sistema (planilhas) ----------
  const RS = { rel: 'freq_talhao', prod: '', safra: '', de: '', ate: '', ocultas: {} };
  const centroTal = t => { const g = t.geometry; const ring = g && (g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null); if (!ring) return null; let a = 0, b = 0; for (const c of ring) { a += c[1]; b += c[0]; } return [a / ring.length, b / ring.length]; };
  const RELS = {
    freq_talhao: { t: 'Frequência de visitas por talhão', d: 'Talhões sem visita recente, frequência média e responsáveis.', run(F) {
      return F.tals.map(t => { const ms = (S.monPorTal.get(key(t.id)) || []).filter(m => F.periodo(m.data)).sort((a, b) => (a.data || '').localeCompare(b.data || '')); const gaps = ms.slice(1).map((m, i) => diasDesde(ms[i].data) - diasDesde(m.data)); const c = culturaAtual(t);
        return { Fazenda: get('fazendas', t.fazenda_id)?.nome, Talhão: nomeTal(t), 'Área (ha)': num(t.area_ha), Safra: c?.safra || '', Cultura: c?.cultura || '', Visitas: ms.length, 'Frequência média (dias)': gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null, 'Última visita': ms.length ? fmtDate(ms[ms.length - 1].data) : 'Nunca', 'Dias desde a última': ms.length ? diasDesde(ms[ms.length - 1].data) : null, Responsáveis: [...new Set(ms.map(m => m.responsavel).filter(Boolean))].join(', ') }; })
        .sort((a, b) => (b['Dias desde a última'] ?? 1e9) - (a['Dias desde a última'] ?? 1e9)); } },
    freq_usuario: { t: 'Frequência de visitas por usuário', d: 'Regularidade de cada técnico: visitas, talhões e dias entre visitas.', run(F) {
      const by = new Map(); for (const m of S.data.monitoramentos) { if (!monEm(m, F.tset) || !F.periodo(m.data)) continue; const k = m.responsavel || m.criado_por || 'Sem responsável'; if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
      return [...by.entries()].map(([u, ms]) => { const pt = new Map(); for (const m of ms) { const k = fazInteira(m) ? 'faz:' + key(m.fazenda_id) : key(m.talhao_id); if (!pt.has(k)) pt.set(k, []); pt.get(k).push(m.data); } const gaps = []; for (const ds of pt.values()) { ds.sort(); for (let i = 1; i < ds.length; i++) gaps.push(diasDesde(ds[i - 1]) - diasDesde(ds[i])); }
        return { Usuário: u, Visitas: ms.length, 'Talhões visitados': pt.size, 'Frequência mínima (dias)': gaps.length ? Math.min(...gaps) : null, 'Frequência máxima (dias)': gaps.length ? Math.max(...gaps) : null, 'Frequência média (dias)': gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null, 'Última visita': fmtDate(ms.map(m => m.data).sort().pop()) }; }).sort((a, b) => b.Visitas - a.Visitas); } },
    ordens_abertas: { t: 'Ordens abertas e dias desde a emissão', d: 'Ordens emitidas que ainda não foram confirmadas.', run(F) {
      return F.ords.filter(pendente).map(o => { const d = o.data_emissao || o.data_prevista; return { Ordem: o.titulo, Tipo: o.tipo, Situação: o.status || 'Planejada', Fazenda: fazNomesOrdem(o), Talhões: (o.talhao_ids || []).length, 'Área sem confirmação (ha)': num(o.area_ha) || areaTal((o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean)), 'Emitida em': fmtDate(d), 'Dias desde a emissão': diasDesde(d), 'Data prevista': fmtDate(o.data_prevista), Atrasada: atrasada(o) ? 'Sim' : 'Não', Responsável: o.responsavel || '' }; }).sort((a, b) => b['Dias desde a emissão'] - a['Dias desde a emissão']); } },
    safra: { t: 'Relatório de safra', d: 'Datas planejadas e reais, produtividade objetivo e final, dias desde o plantio e chuva acumulada.', run(F) {
      return S.data.safras.filter(s => F.tset.has(key(s.talhao_id)) && (!F.safra || s.safra === F.safra)).map(s => { const t = get('talhoes', s.talhao_id), f = get('fazendas', t?.fazenda_id); const pv = S.data.pluviometros.filter(p => key(p.fazenda_id) === key(f?.id)).map(p => key(p.id));
        const chuva = s.data_plantio ? S.data.chuvas.filter(c => pv.includes(key(c.pluviometro_id)) && c.data >= s.data_plantio && (!s.data_colheita || c.data <= s.data_colheita)).reduce((a, c) => a + num(c.mm), 0) : null;
        return { Fazenda: f?.nome, Talhão: nomeTal(t), Safra: s.safra, Cultura: s.cultura, Época: s.epoca || '', Variedade: s.variedade || '', 'Área (ha)': num(s.area_ha) || num(t?.area_ha), 'Plantio programado': fmtDate(s.data_plantio_programada), Plantio: fmtDate(s.data_plantio), Colheita: fmtDate(s.data_colheita), 'Dias desde o plantio': s.data_plantio && !s.data_colheita ? diasDesde(s.data_plantio) : null, 'Produtividade objetivo': s.produtividade_objetivo ?? null, 'Produtividade final': s.produtividade ?? null, 'Chuva acumulada (mm)': chuva }; }); } },
    insumos_talhao: { t: 'Ordens com insumos por talhão', d: 'Cada insumo de cada ordem: dose recomendada e executada, áreas e datas.', run(F) {
      const out = [];
      for (const o of F.ords) { const ts = (o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean);
        for (const t of ts) for (const p of o.produtos || []) { const ap = (o.aplicacoes || []).find(a => key(a.talhao_id) === key(t.id) && a.produto === p.produto);
          out.push({ Ordem: o.titulo, Tipo: o.tipo, Situação: o.status, Fazenda: get('fazendas', t.fazenda_id)?.nome, Talhão: nomeTal(t), 'Área do talhão (ha)': num(t.area_ha), Insumo: p.produto, Classe: p.classe || '', 'Dose recomendada': p.dose ?? null, 'Dose executada': ap ? ap.dose ?? null : p.dose_exec ?? null, Unidade: p.unidade || '', 'Área aplicada (ha)': ap ? ap.area ?? null : null, 'Emitida em': fmtDate(o.data_emissao || o.data_prevista), 'Executada em': fmtDate(ap?.data || o.data_conclusao), Responsável: o.responsavel || '' }); } }
      return out; } },
    ordens_talhao: { t: 'Ordens por talhão (sem insumos)', d: 'Quais operações foram feitas em cada talhão.', run(F) {
      const out = []; for (const o of F.ords) for (const t of (o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean)) out.push({ Ordem: o.titulo, Tipo: o.tipo, Situação: o.status, Fazenda: get('fazendas', t.fazenda_id)?.nome, Talhão: nomeTal(t), 'Área (ha)': num(t.area_ha), Prevista: fmtDate(o.data_prevista), Concluída: fmtDate(o.data_conclusao), Responsável: o.responsavel || '', Empreiteiro: nomeRef('aplicadores', o.aplicador_id) === '—' ? '' : nomeRef('aplicadores', o.aplicador_id), Máquina: nomeRef('maquinas', o.maquina_id) === '—' ? '' : nomeRef('maquinas', o.maquina_id) });
      return out; } },
    area_empreiteiro: { t: 'Área trabalhada por empreiteiro', d: 'Área recomendada e executada por empreiteiro e máquina, para pagamentos.', run(F) {
      const m = new Map(); for (const o of F.ords) { const k = [nomeRef('aplicadores', o.aplicador_id), nomeRef('maquinas', o.maquina_id)].join('|'); const x = m.get(k) || { rec: 0, exe: 0, n: 0 }; const a = num(o.area_ha) || areaTal((o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean)); x.n++; x.rec += a; if (o.status === 'Concluída') x.exe += (o.talhoes_detalhe ? o.talhoes_detalhe.reduce((s, d) => s + num(d.area_aplicada ?? d.area_planejada), 0) : a); m.set(k, x); }
      return [...m.entries()].map(([k, x]) => { const [e, mq] = k.split('|'); return { Empreiteiro: e === '—' ? 'Não informado' : e, Máquina: mq === '—' ? 'Não informada' : mq, Ordens: x.n, 'Área recomendada (ha)': Math.round(x.rec * 100) / 100, 'Área executada (ha)': Math.round(x.exe * 100) / 100 }; }); } },
    avanco_plantio: { t: 'Avanço de plantio', d: 'Área planejada e plantada por talhão, com percentual.', run(F) { return avancoRel(F, 'Plantio'); } },
    avanco_colheita: { t: 'Avanço de colheita', d: 'Área plantada e colhida por talhão, toneladas e produtividade.', run(F) { return avancoRel(F, 'Colheita'); } },
    scouting: { t: 'Exportação detalhada de visitas', d: 'Uma linha por adversidade registrada em cada visita.', run(F) {
      const out = []; for (const m of S.data.monitoramentos) { if (!monEm(m, F.tset) || !F.periodo(m.data)) continue; const t = get('talhoes', m.talhao_id), c = t ? culturaNaData(t, m.data) : null;
        const base = { Código: m.id, Data: fmtDate(m.data), Fazenda: get('fazendas', fazMon(m))?.nome, Talhão: nomeTalMon(m), Cultura: c?.cultura || '', Safra: c?.safra || '', 'Estado do talhão': m.estado_talhao || '', 'Estado hídrico': m.estado_hidrico || '', 'Estádio fenológico': m.estadio || '', 'Rendimento estimado': m.produtividade_estimada ?? null, Responsável: m.responsavel || '' };
        const rs = m.resultados && m.resultados.length ? m.resultados : [{ alvo: m.alvo, nivel: m.nivel }];
        for (const r of rs) out.push(Object.assign({}, base, { Adversidade: r.alvo || '', 'Nome científico': r.cientifico || '', Medida: r.medida || '', Valor: r.valor ?? null, Severidade: r.nivel || '' })); }
      return out.sort((a, b) => b.Código - a.Código); } },
    coordenadas: { t: 'Coordenadas dos talhões', d: 'Latitude e longitude do centro de cada talhão.', run(F) {
      return F.tals.map(t => { const c = centroTal(t); return { Produtor: get('produtores', t._prod)?.nome, Fazenda: get('fazendas', t.fazenda_id)?.nome, Talhão: nomeTal(t), 'Área (ha)': num(t.area_ha), Latitude: c ? Math.round(c[0] * 1e6) / 1e6 : null, Longitude: c ? Math.round(c[1] * 1e6) / 1e6 : null }; }); } },
  };
  function avancoRel(F, tipo) {
    return S.data.safras.filter(s => F.tset.has(key(s.talhao_id)) && (!F.safra || s.safra === F.safra)).map(s => {
      const t = get('talhoes', s.talhao_id), area = num(s.area_ha) || num(t?.area_ha);
      const av = S.data.avancos.filter(a => a.tipo === tipo && key(a.talhao_id) === key(s.talhao_id) && (!a.safra || a.safra === s.safra));
      const feito = Math.min(area, av.reduce((x, a) => x + num(a.area_ha), 0) || ((tipo === 'Plantio' ? s.data_plantio : s.data_colheita) ? area : 0));
      const r = { Fazenda: get('fazendas', t?.fazenda_id)?.nome, Talhão: nomeTal(t), Safra: s.safra, Cultura: s.cultura, [tipo === 'Plantio' ? 'Área planejada (ha)' : 'Área plantada (ha)']: area, [tipo === 'Plantio' ? 'Área plantada (ha)' : 'Área colhida (ha)']: feito, '%': area ? Math.round(feito / area * 100) : 0, Data: fmtDate(tipo === 'Plantio' ? s.data_plantio : s.data_colheita) };
      if (tipo === 'Colheita') { r['Produtividade (t/ha)'] = s.produtividade ?? (av.find(a => a.produtividade)?.produtividade ?? null); r['Toneladas'] = r['Produtividade (t/ha)'] ? Math.round(r['Produtividade (t/ha)'] * feito * 10) / 10 : null; }
      return r;
    });
  }
  function filtrosRS() {
    const fazs = RS.prod ? (S.fazPorProd.get(RS.prod) || []) : S.data.fazendas, fset = new Set(fazs.map(f => key(f.id)));
    const tals = S.data.talhoes.filter(t => fset.has(key(t.fazenda_id)));
    const periodo = d => (!RS.de || (d || '') >= RS.de) && (!RS.ate || (d || '').slice(0, 10) <= RS.ate);
    const ords = S.data.ordens.filter(o => ordNaFaz(o, fset) && periodo(o.data_prevista || o.data_conclusao));
    return { fazs, tals, tset: new Set(tals.map(t => key(t.id))), ords, periodo, safra: RS.safra };
  }
  function viewRelSis() {
    const root = $('#v-relsis');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Relatórios do sistema</h2><p>Planilhas para análise: escolha o relatório, filtre, escolha as colunas e baixe em Excel.</p></div><button class="btn primary" data-rs-xlsx>${icon('xls')} Baixar Excel</button></div>
        <div class="rs-grid"><nav class="card-box rs-list" id="rs-list" aria-label="Relatórios"></nav>
        <div class="rs-main"><div class="card-box"><div class="rep-controls"><label class="field"><span>Produtor</span><select id="rs-prod"></select></label><label class="field"><span>Safra</span><select id="rs-safra"></select></label><label class="field"><span>De</span><input type="date" id="rs-de"></label><label class="field"><span>Até</span><input type="date" id="rs-ate"></label></div>
          <details class="rs-cols"><summary>${icon('xls')} Escolher colunas</summary><div id="rs-cols" class="rep-checks"></div></details></div>
          <div class="card-box"><h3 id="rs-t"></h3><p class="muted" id="rs-d" style="margin:0"></p><div class="table-wrap" id="rs-tab"></div></div></div></div></div>`;
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-rs]'); if (b) { RS.rel = b.dataset.rs; viewRelSis(); return; }
        if (e.target.closest('[data-rs-xlsx]')) baixarRelSis();
      });
      root.addEventListener('change', e => {
        const id = e.target.id; if (id && id.startsWith('rs-')) { RS[id.slice(3)] = e.target.value; viewRelSis(); return; }
        const c = e.target.closest('[data-rs-col]'); if (c) { const o = RS.ocultas[RS.rel] = RS.ocultas[RS.rel] || new Set(); if (c.checked) o.delete(c.dataset.rsCol); else o.add(c.dataset.rsCol); viewRelSis(); }
      });
    }
    $('#rs-list').innerHTML = Object.entries(RELS).map(([k, r]) => `<button class="rs-it" data-rs="${k}" aria-current="${k === RS.rel}">${esc(r.t)}</button>`).join('');
    $('#rs-prod').innerHTML = prodOpts(); $('#rs-prod').value = RS.prod;
    $('#rs-safra').innerHTML = '<option value="">Todas</option>' + safrasLista().map(s => `<option>${esc(s)}</option>`).join(''); $('#rs-safra').value = RS.safra;
    $('#rs-de').value = RS.de; $('#rs-ate').value = RS.ate;
    const R0 = RELS[RS.rel], rows = R0.run(filtrosRS()), cols = Object.keys(rows[0] || {}), oc = RS.ocultas[RS.rel] || new Set(), vis = cols.filter(c => !oc.has(c));
    RS.rows = rows; RS.vis = vis;
    $('#rs-t').innerHTML = esc(R0.t) + ` <small>${fmtInt(rows.length)} linhas</small>`; $('#rs-d').textContent = R0.d;
    $('#rs-cols').innerHTML = cols.map(c => `<label><input type="checkbox" data-rs-col="${esc(c)}" ${oc.has(c) ? '' : 'checked'}> ${esc(c)}</label>`).join('');
    const fmt = v => typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : esc(v ?? '—');
    $('#rs-tab').innerHTML = rows.length ? `<table><thead><tr>${vis.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 300).map(r => `<tr>${vis.map(c => `<td class="${typeof r[c] === 'number' ? 'r' : ''}">${fmt(r[c])}</td>`).join('')}</tr>`).join('')}${rows.length > 300 ? `<tr><td colspan="${vis.length}" class="muted">Mostrando 300 de ${fmtInt(rows.length)} linhas. O Excel traz todas.</td></tr>` : ''}</tbody></table>` : '<p class="empty" style="padding:12px">Nenhum dado com esses filtros.</p>';
  }
  async function baixarRelSis() {
    try {
      await loadLib('xlsx');
      const X = window.XLSX, wb = X.utils.book_new(), rows = RS.rows.map(r => Object.fromEntries(RS.vis.map(c => [c, r[c]])));
      const ws = X.utils.json_to_sheet(rows.length ? rows : [{ 'Sem registros': '' }]);
      ws['!cols'] = RS.vis.map(k => ({ wch: Math.min(50, Math.max(k.length + 2, ...rows.slice(0, 200).map(r => String(r[k] ?? '').length + 1))) }));
      X.utils.book_append_sheet(wb, ws, RELS[RS.rel].t.slice(0, 31));
      X.writeFile(wb, 'inovaagro-' + RS.rel.replace(/_/g, '-') + '-' + today() + '.xlsx');
      toast('Planilha gerada.');
    } catch (e) { toast('Não foi possível gerar a planilha. Verifique a internet.'); }
  }

  // ---------- Ordem: produtos com dose recomendada e executada, ordem no tanque, receita em PDF ----------
  function produtosHtml(list) {
    const ins = S.data.insumos.slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    return `<div class="field full prod-ed"><span style="font-size:13px;font-weight:500;color:var(--muted)">Produtos (na ordem de carga do tanque)</span>
      <datalist id="dl-insumos">${ins.map(i => `<option value="${esc(i.nome)}">${esc(i.classe || '')}</option>`).join('')}</datalist>
      <div class="table-wrap"><table class="prod-t"><thead><tr><th>#</th><th>Produto</th><th class="r">Dose recomendada</th><th>Unidade</th><th class="r">Dose executada</th><th></th></tr></thead><tbody>${(list || []).map(prodRow).join('')}</tbody></table></div>
      <div class="head-acts"><button type="button" class="btn small" data-prod-add>+ Produto</button><button type="button" class="btn small" data-sug-abrir>${icon('sugestao')} Sugerir produtos</button></div></div>`;
  }
  const prodRow = (p = {}) => `<tr><td class="ord-n"></td><td><input type="text" list="dl-insumos" class="p-prod" value="${esc(p.produto || '')}" aria-label="Produto"></td><td><input type="number" step="any" class="p-dose r" value="${p.dose ?? ''}" aria-label="Dose recomendada"></td><td><select class="p-un" aria-label="Unidade">${['Lt/ha', 'Kg/ha', 'Ml/ha', 'Gr/ha', 't/ha', 'Sementes/m'].map(u => `<option ${u === (p.unidade || 'Lt/ha') ? 'selected' : ''}>${u}</option>`).join('')}</select></td><td><input type="number" step="any" class="p-exec r" value="${p.dose_exec ?? ''}" aria-label="Dose executada"></td><td class="nowrap"><button type="button" class="btn small" data-prod-up aria-label="Subir">↑</button><button type="button" class="btn small" data-prod-down aria-label="Descer">↓</button><button type="button" class="btn small danger" data-prod-del aria-label="Remover">×</button></td></tr>`;
  function prodEditor(bg, rec) {
    const tb = $('.prod-ed .prod-t tbody', bg); if (!tb) return;
    const num_ = () => tb.querySelectorAll('tr').forEach((tr, i) => $('.ord-n', tr).textContent = i + 1);
    num_();
    bg.addEventListener('click', e => {
      if (e.target.closest('[data-prod-add]')) { tb.insertAdjacentHTML('beforeend', prodRow()); num_(); $('tr:last-child .p-prod', tb).focus(); }
      const tr = e.target.closest('.prod-ed .prod-t tr'); if (!tr) return;
      if (e.target.closest('[data-prod-del]')) tr.remove();
      if (e.target.closest('[data-prod-up]') && tr.previousElementSibling) tr.parentNode.insertBefore(tr, tr.previousElementSibling);
      if (e.target.closest('[data-prod-down]') && tr.nextElementSibling) tr.parentNode.insertBefore(tr.nextElementSibling, tr);
      num_();
    });
    bg.addEventListener('change', e => { const i = e.target.closest('.p-prod'); if (!i) return; const ins = S.data.insumos.find(x => x.nome === i.value); if (ins && ins.unidade) { const s = $('.p-un', i.closest('tr')); s.value = ins.unidade; } });
  }
  function lerProdutos(bg, antigos) {
    return [...bg.querySelectorAll('.prod-ed .prod-t tbody tr')].map(tr => {
      const nome = $('.p-prod', tr).value.trim(); if (!nome) return null;
      const old = (antigos || []).find(p => p.produto === nome) || {}, ins = S.data.insumos.find(x => x.nome === nome);
      const d = $('.p-dose', tr).value, x = $('.p-exec', tr).value;
      return Object.assign({}, old, { produto: nome, classe: old.classe || ins?.classe || '', dose: d === '' ? null : Number(d), unidade: $('.p-un', tr).value, dose_exec: x === '' ? null : Number(x) });
    }).filter(Boolean);
  }
  const CLASSE_SIG = { Inseticida: ['IN', [208, 59, 59]], Fungicida: ['FU', [42, 120, 214]], Herbicida: ['HE', [237, 161, 0]], Acaricida: ['AC', [190, 80, 160]], Nematicida: ['NE', [122, 79, 208]], Fertilizante: ['FER', [94, 129, 69]], Adjuvante: ['AD', [110, 110, 100]], 'Regulador fisiológico': ['RE', [20, 140, 140]], Maturador: ['MA', [160, 110, 40]], Biológico: ['BIO', [60, 160, 90]], Bioestimulante: ['BIO', [60, 160, 90]] };
  const sigClasse = c => CLASSE_SIG[c] || (c ? [String(c).slice(0, 3).toUpperCase(), [120, 120, 110]] : ['', [150, 150, 140]]);
  async function receitaPDF(o) {
    try { await loadLib('jspdf'); await loadLib('autotable'); } catch (e) { toast('Não foi possível carregar o gerador de PDF. Verifique a internet.'); return; }
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const VERDE = [94, 129, 69], TINTA = [60, 60, 60], CINZA = [120, 120, 115], W = 210, M = 12, COL = (W - 2 * M - 8) / 2, X2 = M + COL + 8;
    const fids = fazIdsOrdem(o), ordF = new Map(fids.map((id, i) => [id, i]));
    const prodsF = [...new Set(fids.map(id => key(get('fazendas', id)?.produtor_id)))].map(id => get('produtores', id)).filter(Boolean), p = { nome: prodsF.map(x => x.nome).join(', ') };
    const ts = (o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean).sort((a, b) => (ordF.get(key(a.fazenda_id)) ?? 99) - (ordF.get(key(b.fazenda_id)) ?? 99));
    const det = new Map((o.talhoes_detalhe || []).map(x => [key(x.talhao_id), x]));
    const areaT = t => num(det.get(key(t.id))?.area_planejada) || num(t.area_ha);
    const area = num(o.area_ha) || ts.reduce((a, t) => a + areaT(t), 0);
    const n2 = v => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
    // Cabeçalho
    const lg = imgDataUrl('.login-logo.logo-claro');
    if (lg) doc.addImage(lg.url, 'PNG', M, 10, 48, 48 * lg.h / lg.w);
    else { doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...VERDE); doc.text('InovaAgro', M, 18); }
    const SOC = conf('sociedade'); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...TINTA); doc.text(SOC.nome || 'Inova Agro', M, 29); if (SOC.cnpj || SOC.telefone) { doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.text([SOC.cnpj && 'CNPJ ' + SOC.cnpj, SOC.telefone].filter(Boolean).join(' · '), M, 32.3); }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(12.5); doc.setTextColor(...TINTA);
    doc.text(doc.splitTextToSize('Ordem de ' + (o.tipo === 'Pulverização' || !o.tipo ? 'Aplicação' : o.tipo) + ' · ' + (o.titulo || ''), 82), 66, 17);
    doc.setFontSize(8); doc.setTextColor(...CINZA);
    doc.text('Usuário: ' + (SB.user?.email || '—'), 152, 13); doc.text('Data: ' + fmtDate(today()), 152, 17);
    doc.setDrawColor(225); doc.setLineWidth(0.2); doc.line(0, 35.5, W, 35.5);
    const headSt = { fillColor: VERDE, textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 };
    // Dados gerais
    const gerais = [['Nome da aplicação', o.titulo], ['Dia da emissão', fmtDate(o.data_emissao || o.criado_em || o.data_prevista)], ['Data prevista', fmtDate(o.data_prevista)], ['Estado', o.status || 'Planejada'], ['Aplicador', o.aplicador_id ? nomeRef('aplicadores', o.aplicador_id) : ''], ['Máquina', o.maquina_id ? nomeRef('maquinas', o.maquina_id) : ''], ['Bico', o.bico], ['Tipo de trabalho', o.tipo], ['Responsável', o.responsavel], ['Etiquetas', (o.etiquetas || []).join(', ')], ['Observações', o.obs]].map(([a, b]) => [a + ':', b || '']);
    doc.autoTable({ startY: 40, margin: { left: M }, tableWidth: COL, head: [[{ content: 'Dados gerais', colSpan: 2 }]], body: gerais, theme: 'plain', headStyles: headSt, styles: { fontSize: 8.5, cellPadding: { top: 1.6, bottom: 1.6, left: 2.5, right: 1.5 }, textColor: TINTA }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 34 } } });
    const yG = doc.lastAutoTable.finalY;
    const cond = [['Taxa:', (o.vazao_l_ha ?? 0) + ' L/ha', 'Umidade:', condTxt(o, 'umidade_pct', ' %', 1) || '—'], ['Temperatura:', condTxt(o, 'temperatura_c', ' °C', 1) || '—', 'Carência:', (o.carencia_dias ?? 0) + ' dias'], ['Direção do vento:', o.direcao_vento || '', 'Vel. do vento:', condTxt(o, 'vento_kmh', ' km/h', 1) || '—']];
    doc.autoTable({ startY: 40, margin: { left: X2 }, tableWidth: COL, head: [[{ content: 'Condições recomendadas', colSpan: 4 }]], body: cond, theme: 'plain', headStyles: headSt, styles: { fontSize: 8.5, cellPadding: 1.8, textColor: TINTA }, columnStyles: { 0: { fontStyle: 'bold', halign: 'right', cellWidth: 29 }, 1: { cellWidth: 15 }, 2: { fontStyle: 'bold', halign: 'right', cellWidth: 23 } } });
    let y = Math.max(yG, doc.lastAutoTable.finalY) + 8;
    // Talhões e insumos: lado a lado; com várias fazendas ou muitos talhões, um embaixo do outro
    const tabTal = (x0, y0, wid, larga) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...TINTA); doc.text('Talhões', x0, y0);
    doc.setFontSize(8); doc.text(prodsF.length > 1 ? 'Produtores:' : 'Produtor:', x0 + 15, y0); doc.setFont('helvetica', 'normal'); doc.text(doc.splitTextToSize(p?.nome || '—', wid - (prodsF.length > 1 ? 33 : 30))[0], x0 + (prodsF.length > 1 ? 32 : 29), y0);
    const tbody = ts.map(t => { const c = culturaAtual(t); return [get('fazendas', t.fazenda_id)?.nome || '', [nomeTal(t), c ? (c.cultura || '') : '', c ? 'Safra ' + (c.safra || '') : ''].filter(Boolean).join('\n'), n2(areaT(t))]; });
    if (larga) { tabTalLarga(x0, y0, wid); return; }
    doc.autoTable({ startY: y0 + 2.5, margin: { left: x0 }, tableWidth: wid, head: [['Fazenda', 'Talhão', 'Superfície (ha)']], body: tbody.length ? tbody : [['—', 'Nenhum talhão', '']], foot: [['', 'Total:', n2(area)]], theme: 'striped', headStyles: { fillColor: VERDE, textColor: 255, fontSize: 8.5 }, footStyles: { fillColor: [245, 245, 240], textColor: TINTA, fontStyle: 'bold', halign: 'right' }, alternateRowStyles: { fillColor: [247, 248, 244] }, styles: { fontSize: 8, textColor: TINTA, cellPadding: 2 }, columnStyles: { 2: { halign: 'center', fontStyle: 'bold', cellWidth: 26 } } });
    };
    const tabTalLarga = (x0, y0, wid) => {
      const multi = fids.length > 1, body = [];
      for (const fid of fids) {
        const tf = ts.filter(t => key(t.fazenda_id) === fid); if (!tf.length) continue;
        tf.forEach(t => { const c = culturaAtual(t); body.push([get('fazendas', fid)?.nome || '', nomeTal(t), c ? [c.cultura, c.safra && 'safra ' + c.safra].filter(Boolean).join(' · ') : '', n2(areaT(t))]); });
        if (multi) body.push([{ content: 'Subtotal ' + (get('fazendas', fid)?.nome || '') + ' · ' + tf.length + ' talhão(ões)', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: [236, 242, 230] } }, { content: n2(tf.reduce((a, t) => a + areaT(t), 0)), styles: { fontStyle: 'bold', fillColor: [236, 242, 230] } }]);
      }
      doc.autoTable({ startY: y0 + 2.5, margin: { left: x0 }, tableWidth: wid, head: [['Fazenda', 'Talhão', 'Cultura · safra', 'Superfície (ha)']], body: body.length ? body : [['—', 'Nenhum talhão', '', '']], foot: [[{ content: (multi ? fids.length + ' fazendas · ' : '') + ts.length + ' talhão(ões) · Total:', colSpan: 3 }, n2(area)]], theme: 'striped', headStyles: { fillColor: VERDE, textColor: 255, fontSize: 8.5 }, footStyles: { fillColor: [245, 245, 240], textColor: TINTA, fontStyle: 'bold', halign: 'right' }, alternateRowStyles: { fillColor: [247, 248, 244] }, styles: { fontSize: 8, textColor: TINTA, cellPadding: 1.6 }, columnStyles: { 0: { cellWidth: 52 }, 1: { cellWidth: 40 }, 3: { halign: 'center', fontStyle: 'bold', cellWidth: 28 } } });
    };
    const tabIns = (x0, y0, wid) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Insumos', x0, y0);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.text('na ordem de carga do tanque', x0 + 16, y0);
    const prods = o.produtos || [], temExec = prods.some(x => x.dose_exec != null);
    const pinfo = prods.map(x => { const ins = S.data.insumos.find(i => i.nome === x.produto) || {}; return { x, cl: x.classe || ins.classe || '', sub: [ins.principio_ativo, ins.formulacao].filter(Boolean).join(' - ') }; });
    const un = x => String(x.unidade || '').replace(/\s*\/\s*/, ' / ');
    const body = pinfo.map(({ x, sub }) => {
      const tot = x.dose != null ? Math.round(x.dose * area * 100) / 100 : null;
      const row = [x.produto + (sub ? '\n' + sub : ''), n2(x.dose), un(x), tot != null ? n2(tot) + ' ' + String(x.unidade || '').split('/')[0].trim() : ''];
      if (temExec) row.push(x.dose_exec != null ? n2(x.dose_exec) : '');
      return row;
    });
    const head = ['Insumo', 'Dose', 'Unidade', 'Qtd. total']; if (temExec) head.push('Executada');
    doc.autoTable({ startY: y0 + 2.5, margin: { left: x0 }, tableWidth: wid, head: [head], body: body.length ? body : [['Nenhum insumo informado', '', '', '']], theme: 'striped', headStyles: { fillColor: VERDE, textColor: 255, fontSize: 8.5 }, alternateRowStyles: { fillColor: [247, 248, 244] }, styles: { fontSize: 7, textColor: TINTA, cellPadding: { top: 2, bottom: 2, left: 1.5, right: 1.5 }, valign: 'middle' },
      columnStyles: { 0: { cellPadding: { top: 2, bottom: 2, left: 12, right: 1.5 } }, 1: { halign: 'center', fontStyle: 'bold', cellWidth: 11 }, 2: { halign: 'center', fontStyle: 'bold', cellWidth: 15 }, 3: { halign: 'center', fontStyle: 'bold', cellWidth: 17 }, 4: { halign: 'center', cellWidth: 14 } },
      willDrawCell: d => { if (d.section === 'body' && d.column.index === 0 && pinfo[d.row.index]) d.cell.text = []; },
      didDrawCell: d => {
        if (d.section !== 'body' || d.column.index !== 0) return; const pi = pinfo[d.row.index]; if (!pi) return;
        const [sg, cor] = sigClasse(pi.cl), c = d.cell;
        if (sg) { doc.setFillColor(...cor); doc.rect(c.x + 1.5, c.y + 2, 9, 4.2, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); doc.text(sg, c.x + 6, c.y + 4.9, { align: 'center' }); }
        doc.setTextColor(...TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5);
        const larg = c.width - 13.5, nome = doc.splitTextToSize(pi.x.produto, larg); doc.text(nome, c.x + 12, c.y + 4.6);
        if (pi.sub) { doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(...CINZA); doc.text(doc.splitTextToSize(pi.sub, larg), c.x + 12, c.y + 4.6 + nome.length * 3.2); }
      } });
    };
    if (fids.length > 1 || ts.length > 8) { tabIns(M, y, W - 2 * M); y = doc.lastAutoTable.finalY + 9; if (y > 250) { doc.addPage(); y = 18; } tabTal(M, y, W - 2 * M, true); y = doc.lastAutoTable.finalY + 9; }
    else { tabTal(M, y, COL, false); const yT = doc.lastAutoTable.finalY; tabIns(X2, y, COL); y = Math.max(yT, doc.lastAutoTable.finalY) + 9; }
    const grpF = fids.map(fid => ({ f: get('fazendas', fid), ts: ts.filter(t => key(t.fazenda_id) === fid) })).filter(g => g.ts.length && window.MapaArea && MapaArea.montar(g.ts.map(t => t.id)));
    if (grpF.length > 1) {
      // Um mapa por fazenda, dois por linha
      const GW = (W - 2 * M - 6) / 2, GH = 70;
      if (262 - y < GH + 16) { doc.addPage(); y = 18; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...TINTA); doc.text('Mapa da área de aplicação', M, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.text(grpF.length + ' fazendas · ' + ts.length + ' talhão(ões) · ' + n2(area) + ' ha', W - M, y, { align: 'right' });
      y += 4;
      if (MapaArea.usaSat()) toast('Buscando a imagem de satélite…');
      const fundos = await Promise.all(grpF.map(g => MapaArea.fundoPdf(g.ts.map(t => t.id), GW, GH)));
      grpF.forEach((g, i) => {
        const col = i % 2; if (col === 0 && i > 0) y += GH + 9; if (col === 0 && y + GH + 6 > 280) { doc.addPage(); y = 18; }
        const gx = M + col * (GW + 6);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(...TINTA); doc.text(doc.splitTextToSize(g.f?.nome || 'Fazenda', GW - 30)[0], gx, y + 3);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...CINZA); doc.text(g.ts.length + ' talhão(ões) · ' + n2(g.ts.reduce((a, t) => a + areaT(t), 0)) + ' ha', gx + GW, y + 3, { align: 'right' });
        MapaArea.pdf(doc, gx, y + 5, GW, GH, g.ts.map(t => t.id), { legenda: 'Verde: talhões da ordem', fundo: fundos[i] });
      });
      y += GH + 7;
    } else if (window.MapaArea && MapaArea.montar(o.talhao_ids)) {
      const livre = 262 - y - 9; let MH = Math.min(92, livre); if (livre < 52) { doc.addPage(); y = 18; MH = 110; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...TINTA); doc.text('Mapa da área de aplicação', M, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.text(ts.length + ' talhão(ões) · ' + n2(area) + ' ha', W - M, y, { align: 'right' });
      if (MapaArea.usaSat()) toast('Buscando a imagem de satélite…');
      const fundo = await MapaArea.fundoPdf(o.talhao_ids, W - 2 * M, MH);
      if (MapaArea.pdf(doc, M, y + 2.5, W - 2 * M, MH, o.talhao_ids, { legenda: 'Talhões da ordem em verde · demais talhões da fazenda em branco', fundo })) y += MH + 2.5;
    }
    y += 6;
    const temAss = !!(window.Assinatura && Assinatura.img()); if (temAss) y += 6;
    if (y > 262) { doc.addPage(); y = 30; }
    assinarPDF(doc, M, y + 10, 80);
    doc.setDrawColor(150); doc.setLineWidth(0.3); doc.line(M, y + 10, M + 80, y + 10); doc.line(W - M - 80, y + 10, W - M, y + 10);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...CINZA); doc.text(SOC.resp_tecnico ? SOC.resp_tecnico + (SOC.crea ? ' · ' + SOC.crea : '') : 'Responsável técnico', M, y + 14); if (SOC.resp_tecnico) doc.text('Responsável técnico', M, y + 18); const prefR = conf('preferencias'); if (prefR.rodape_receita) { doc.setFontSize(7.5); doc.text(doc.splitTextToSize(prefR.rodape_receita, W - 2 * M), M, y + 26); doc.setFontSize(8); } doc.text('Operador / aplicador', W - M - 80, y + 14);
    const np = doc.getNumberOfPages();
    for (let i = 1; i <= np; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(150); doc.text('Gerado pelo INOVAAGRO em ' + new Date().toLocaleString('pt-BR'), M, 290); doc.text(i + ' / ' + np, W - M, 290, { align: 'right' }); }
    doc.save('ordem-' + String(o.titulo || o.id).replace(/[^\w-]+/g, '-') + '.pdf');
  }



  // ---------- WhatsApp: links wa.me (abre o WhatsApp com a mensagem pronta, sem custo) ----------
  function foneWa(f) { let d = String(f || '').replace(/\D/g, '').replace(/^0+/, ''); if (d && d.length <= 11) d = '55' + d; return d; }
  function abrirWhats(texto, fone) {
    const a = document.createElement('a'); a.href = 'https://wa.me/' + foneWa(fone) + '?text=' + encodeURIComponent(texto); a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }
  const prodDaFaz = fid => { const f = get('fazendas', fid); return f ? get('produtores', f.produtor_id) : null; };
  const n3 = v => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const assinatura = () => { const s = conf('sociedade'); return '— ' + [s.resp_tecnico, s.nome || 'InovaAgro'].filter(Boolean).join(' · '); };
  function textoOrdem(o) {
    const fids = fazIdsOrdem(o), ts = (o.talhao_ids || []).map(t => get('talhoes', t)).filter(Boolean);
    const L = [`*${o.tipo === 'Pulverização' || !o.tipo ? 'Ordem de aplicação' : 'Ordem de ' + o.tipo}: ${o.titulo || ''}*`];
    if (fids.length > 1) { L.push(`Fazendas (${fids.length}):`); for (const fid of fids) { const tf = ts.filter(t => key(t.fazenda_id) === fid); L.push(`• ${get('fazendas', fid)?.nome || '—'}${tf.length ? ': ' + tf.map(nomeTal).join(', ') + ` (${fmtHa(areaTal(tf))} ha)` : ''}`); } }
    else { L.push(`Fazenda: ${get('fazendas', fids[0])?.nome || '—'}`); if (ts.length) L.push('Talhões: ' + ts.map(nomeTal).join(', ')); }
    if (num(o.area_ha)) L.push('Área: ' + fmtHa(o.area_ha) + ' ha');
    if (o.data_prevista) L.push('Data prevista: ' + fmtDate(o.data_prevista));
    const ps = o.produtos || [];
    if (ps.length) { L.push('', '*Produtos (na ordem do tanque):*'); ps.forEach((p, i) => L.push(`${i + 1}. ${p.produto} — ${n3(p.dose)} ${p.unidade || ''}${num(o.area_ha) && p.dose != null ? ` (total ${n3(Math.round(p.dose * o.area_ha * 100) / 100)} ${String(p.unidade || '').split('/')[0]})` : ''}`)); }
    else if (o.insumos) L.push('', o.insumos);
    const c = [o.vazao_l_ha != null && `vazão ${n3(o.vazao_l_ha)} L/ha`, condTxt(o, 'temperatura_c', ' °C') && 'temperatura ' + condTxt(o, 'temperatura_c', ' °C'), condTxt(o, 'umidade_pct', '%') && 'umidade ' + condTxt(o, 'umidade_pct', '%'), condTxt(o, 'vento_kmh', ' km/h') && 'vento ' + condTxt(o, 'vento_kmh', ' km/h'), o.carencia_dias != null && `carência ${o.carencia_dias} dias`, o.bico && `bico ${o.bico}`].filter(Boolean);
    if (c.length) L.push('', 'Condições: ' + c.join(' · '));
    if (o.obs) L.push('', o.obs);
    L.push('', assinatura());
    return L.join('\n');
  }
  function textoVisita(m) {
    const t = get('talhoes', m.talhao_id), f = get('fazendas', fazMon(m)), ar = areaMon(m);
    const L = [`*Visita técnica · ${fmtDate(m.data)}*`, 'Fazenda: ' + (f?.nome || '—'), fazInteira(m) ? `Área: fazenda inteira (${fmtInt(talsMon(m).length)} talhões${ar ? ' · ' + fmtHa(ar) + ' ha' : ''})` : 'Talhão: ' + nomeTal(t) + (t && num(t.area_ha) ? ` (${fmtHa(t.area_ha)} ha)` : '')];
    for (const [l, v] of [['Avaliação', m.tipo], ['Alvo', m.alvo], ['Nível', m.nivel], ['Estádio', m.estadio], ['Condição do talhão', m.estado_talhao], ['Estado hídrico', m.estado_hidrico], ['Semáforo', m.semaforo]]) if (v) L.push(l + ': ' + v);
    for (const r of m.resultados || []) L.push(`• ${r.alvo}: ${String(r.valor ?? '—').replace('.', ',')} ${r.medida || ''}${r.nivel ? ' (' + r.nivel + ')' : ''}`);
    if (m.obs) L.push('', m.obs);
    const nf = (m.pontos || []).filter(p => p.foto).length; if (nf) L.push('', nf + (nf > 1 ? ' fotos estão' : ' foto está') + ' no relatório em PDF.');
    L.push('', '— ' + (m.responsavel || conf('sociedade').resp_tecnico || 'InovaAgro'));
    return L.join('\n');
  }
  function textoAlertas(lst) {
    const L = ['*Alertas InovaAgro · ' + fmtDate(today()) + '*', ''];
    lst.slice(0, 20).forEach(n => L.push('• ' + n.t + (n.d ? ' — ' + n.d : '')));
    if (lst.length > 20) L.push('… e mais ' + (lst.length - 20) + ' alertas.');
    L.push('', assinatura());
    return L.join('\n');
  }

  // ---------- Custos por talhão ----------
  const CU = { prod: '', safra: '', so: false, aba: 'talhoes' };
  const fmtR = (v, d = 0) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: d, maximumFractionDigits: d });
  const fatorUn = u => /^(ml|gr)/i.test(u || '') ? 0.001 : 1;
  const baseUn = u => { const b = String(u || '').split('/')[0].trim().toLowerCase(); return b === 'lt' || b === 'ml' ? 'L' : b === 'kg' || b === 'gr' ? 'kg' : b === 't' ? 't' : b || 'un'; };
  const insPorNome = nome => S.data.insumos.find(x => (x.nome || '').trim().toLowerCase() === String(nome || '').trim().toLowerCase());
  const precoIns = nome => num(insPorNome(nome)?.preco);
  const custoOp = tipo => num((conf('custos').op || {})[tipo || 'Pulverização']);
  const dataCusto = o => (o.status === 'Concluída' && o.data_conclusao) || o.data_prevista || o.data_conclusao || o.data_emissao || '';
  // safra pela data: "2025/26" vai de abril/2025 a março/2026 (ano agrícola da cana)
  function safraPorData(d) { if (!d) return ''; const y = +d.slice(0, 4), m = +d.slice(5, 7), a = m >= 4 ? y : y - 1; return a + '/' + String(a + 1).slice(2); }
  function custosOrdem(o) {
    const det = new Map((o.talhoes_detalhe || []).map(x => [key(x.talhao_id), x]));
    const ids = o.talhao_ids && o.talhao_ids.length ? o.talhao_ids : (o.talhoes_detalhe || []).map(x => x.talhao_id);
    return ids.map(tid => {
      const t = get('talhoes', tid), d = det.get(key(tid));
      const area = (o.status === 'Concluída' && num(d?.area_aplicada)) || num(d?.area_planejada) || num(t?.area_ha);
      let ins = 0; const sem = [];
      for (const p of o.produtos || []) { const dose = p.dose_exec ?? p.dose; if (dose == null) continue; const pr = precoIns(p.produto); if (!pr) { sem.push(p.produto); continue; } ins += dose * fatorUn(p.unidade) * area * pr; }
      return { tid: key(tid), t, area, ins, op: custoOp(o.tipo) * area, sem };
    });
  }
  function ordensCusto(prod, safra, so) {
    const fset = prod ? new Set((S.fazPorProd.get(prod) || []).map(f => key(f.id))) : null;
    return S.data.ordens.filter(o => o.status !== 'Cancelada' && (!so || o.status === 'Concluída') && (!fset || ordNaFaz(o, fset)) && (!safra || safraPorData(dataCusto(o)) === safra));
  }
  function viewCustos() {
    const root = $('#v-custos');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Custos por talhão</h2><p>Soma dos insumos e das operações das ordens. A safra de cada ordem vem da data (abril a março).</p></div>
        <div class="head-acts"><select id="cu-prod" aria-label="Produtor"></select><select id="cu-safra" aria-label="Safra"></select><label class="chk"><input type="checkbox" id="cu-so"> Só concluídas</label><button class="btn" data-cu-xls>${icon('xls')} Excel</button></div></div>
        <div class="tabs" role="tablist"><button role="tab" data-cu="talhoes">Por talhão</button><button role="tab" data-cu="ordens">Por ordem</button><button role="tab" data-cu="precos">Preços</button></div>
        <div id="cu-body" class="an-body"></div></div>`;
      root.addEventListener('click', e => {
        const t = e.target.closest('[data-cu]'); if (t) { CU.aba = t.dataset.cu; viewCustos(); return; }
        if (e.target.closest('[data-cu-xls]')) { baixarCustos(); return; }
        if (e.target.closest('[data-cu-salvar]')) { salvarPrecos(root); return; }
        const r = e.target.closest('tr[data-cu-ord]'); if (r) { const o = get('ordens', r.dataset.cuOrd); if (o) openForm('ordens', o); }
      });
      root.addEventListener('change', e => { if (e.target.id === 'cu-prod') CU.prod = e.target.value; else if (e.target.id === 'cu-safra') CU.safra = e.target.value; else if (e.target.id === 'cu-so') CU.so = e.target.checked; else return; viewCustos(); });
    }
    root.querySelectorAll('[data-cu]').forEach(b => b.setAttribute('aria-selected', b.dataset.cu === CU.aba));
    $('#cu-prod').innerHTML = prodOpts(); $('#cu-prod').value = CU.prod;
    const sl = [...new Set([...safrasLista(), ...S.data.ordens.map(o => safraPorData(dataCusto(o))).filter(Boolean)])].sort().reverse();
    if (CU.safra === '' && !root.dataset.safraOk) { root.dataset.safraOk = 1; const p = conf('preferencias').safra_padrao; CU.safra = sl.includes(p) ? p : ''; }
    $('#cu-safra').innerHTML = '<option value="">Todas as safras</option>' + sl.map(s => `<option>${esc(s)}</option>`).join(''); $('#cu-safra').value = CU.safra;
    $('#cu-so').checked = CU.so;
    const ords = ordensCusto(CU.prod, CU.safra, CU.so);
    const porTal = new Map(), linhasOrd = [], semPreco = new Set();
    for (const o of ords) {
      const cs = custosOrdem(o); let ti = 0, to = 0, ta = 0;
      for (const c of cs) {
        c.sem.forEach(s => semPreco.add(s)); ti += c.ins; to += c.op; ta += c.area;
        const x = porTal.get(c.tid) || { t: c.t, tid: c.tid, area: num(c.t?.area_ha), n: 0, ins: 0, op: 0 }; x.n++; x.ins += c.ins; x.op += c.op; porTal.set(c.tid, x);
      }
      linhasOrd.push({ o, area: ta, ins: ti, op: to });
    }
    const tals = [...porTal.values()].map(x => Object.assign(x, { tot: x.ins + x.op })).sort((a, b) => b.tot - a.tot);
    const totI = tals.reduce((a, x) => a + x.ins, 0), totO = tals.reduce((a, x) => a + x.op, 0), areaT = tals.reduce((a, x) => a + x.area, 0);
    CU.tals = tals; CU.ords = linhasOrd;
    const aviso = semPreco.size ? `<div class="note">${fmtInt(semPreco.size)} produto${semPreco.size > 1 ? 's' : ''} sem preço ainda. Sem preço o custo fica menor que o real. <button class="lnk" data-cu="precos"><b>Informar preços</b></button></div>` : '';
    const semOp = !Object.keys(conf('custos').op || {}).length ? '<p class="muted" style="margin:0;font-size:12.5px">Dica: informe também o custo por hectare de cada operação (pulverização, plantio…) na aba Preços.</p>' : '';
    let html = '';
    if (CU.aba === 'precos') html = precosHtml(ords);
    else {
      html = `${aviso}<div class="tiles">${[['Custo total', fmtR(totI + totO), fmtInt(ords.length) + ' ordens'], ['Insumos', fmtR(totI), totI + totO ? Math.round(totI / (totI + totO) * 100) + '% do total' : '—'], ['Operações', fmtR(totO), totI + totO ? Math.round(totO / (totI + totO) * 100) + '% do total' : '—'], ['Custo médio', areaT ? fmtR((totI + totO) / areaT) + '/ha' : '—', fmtHa0(areaT) + ' ha em ' + fmtInt(tals.length) + ' talhões']].map(([l, v, s]) => `<div class="tile"><span class="lbl">${l}</span><span class="val num">${v}</span><span class="sub">${s}</span></div>`).join('')}</div>${semOp}`;
      if (CU.aba === 'talhoes') {
        const max = Math.max(...tals.map(x => x.area ? x.tot / x.area : 0), 1);
        html += `<div class="table-wrap"><table><thead><tr><th>Talhão</th><th class="r">Área (ha)</th><th class="r">Ordens</th><th class="r">Insumos</th><th class="r">Operações</th><th class="r">Total</th><th>Custo por hectare</th></tr></thead><tbody>${tals.slice(0, 500).map(x => { const ha = x.area ? x.tot / x.area : 0; return `<tr><td>${esc(nomeTal(x.t))}<br><small class="muted">${esc(get('fazendas', x.t?.fazenda_id)?.nome || '')}</small></td><td class="r">${fmtHa(x.area)}</td><td class="r">${fmtInt(x.n)}</td><td class="r">${fmtR(x.ins)}</td><td class="r">${fmtR(x.op)}</td><td class="r"><b>${fmtR(x.tot)}</b></td><td><span class="cu-ha"><span class="num">${x.area ? fmtR(ha) : '—'}</span><i><b style="width:${(ha / max * 100).toFixed(1)}%"></b></i></span></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Nenhuma ordem neste filtro.</td></tr>'}</tbody></table></div>`;
      } else {
        html += `<div class="table-wrap"><table><thead><tr><th>Ordem</th><th>Data</th><th>Situação</th><th class="r">Área (ha)</th><th class="r">Insumos</th><th class="r">Operação</th><th class="r">Total</th><th class="r">R$/ha</th></tr></thead><tbody>${linhasOrd.sort((a, b) => dataCusto(b.o).localeCompare(dataCusto(a.o))).map(x => `<tr class="click" data-cu-ord="${esc(x.o.id)}"><td>${esc(x.o.titulo || '')}<br><small class="muted">${esc(x.o.tipo || '')} · ${esc(fazNomesOrdem(x.o, 2))}</small></td><td>${fmtDate(dataCusto(x.o))}</td><td><span class="pill ${STATUS_CLS[x.o.status] || ''}">${esc(x.o.status || 'Planejada')}</span></td><td class="r">${fmtHa(x.area)}</td><td class="r">${fmtR(x.ins)}</td><td class="r">${fmtR(x.op)}</td><td class="r"><b>${fmtR(x.ins + x.op)}</b></td><td class="r">${x.area ? fmtR((x.ins + x.op) / x.area) : '—'}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">Nenhuma ordem neste filtro.</td></tr>'}</tbody></table></div>`;
      }
    }
    $('#cu-body').innerHTML = html;
  }
  function precosHtml(ords) {
    const usados = new Map();
    for (const o of S.data.ordens) for (const p of o.produtos || []) { const k = (p.produto || '').trim(); if (!k) continue; const u = usados.get(k.toLowerCase()) || { nome: k, un: p.unidade, n: 0 }; u.n++; usados.set(k.toLowerCase(), u); }
    for (const i of S.data.insumos) if (num(i.preco) && !usados.has((i.nome || '').toLowerCase())) usados.set((i.nome || '').toLowerCase(), { nome: i.nome, un: i.unidade, n: 0 });
    const lst = [...usados.values()].sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt-BR'));
    const ed = podeEditar(), ops = conf('custos').op || {};
    const tipos = [...new Set([...tiposOrdem(), ...S.data.ordens.map(o => o.tipo).filter(Boolean)])];
    return `<p class="muted" style="margin:0">Preço de cada produto por litro, quilo ou tonelada (conforme a unidade da dose) e custo por hectare de cada operação (máquina, mão de obra, combustível). ${ed ? '' : 'Seu acesso é só de consulta.'}</p>
      <div class="grid2 cu-precos"><section class="card-box"><h3>Produtos <small>${fmtInt(lst.length)} usados nas ordens</small></h3><div class="table-wrap"><table><thead><tr><th>Produto</th><th class="r">Usos</th><th class="r">Preço (R$)</th></tr></thead><tbody>${lst.map(u => `<tr><td>${esc(u.nome)}<br><small class="muted">${esc(insPorNome(u.nome)?.classe || '')}</small></td><td class="r">${fmtInt(u.n)}</td><td class="r"><span class="cu-in"><input type="number" step="0.01" min="0" data-preco-ins="${esc(u.nome)}" data-un="${esc(u.un || '')}" value="${precoIns(u.nome) || ''}" ${ed ? '' : 'disabled'} aria-label="Preço de ${esc(u.nome)}"><small>/${baseUn(u.un)}</small></span></td></tr>`).join('')}</tbody></table></div></section>
      <section class="card-box"><h3>Operações <small>custo por hectare</small></h3><div class="table-wrap"><table><thead><tr><th>Tipo de trabalho</th><th class="r">R$ por ha</th></tr></thead><tbody>${tipos.map(t => `<tr><td>${esc(t)}</td><td class="r"><span class="cu-in"><input type="number" step="0.01" min="0" data-preco-op="${esc(t)}" value="${ops[t] ?? ''}" ${ed ? '' : 'disabled'} aria-label="Custo por hectare de ${esc(t)}"><small>/ha</small></span></td></tr>`).join('')}</tbody></table></div></section></div>
      ${ed ? '<div><button class="btn primary" data-cu-salvar>Salvar preços</button></div>' : ''}`;
  }
  async function salvarPrecos(root) {
    if (!podeEditar()) return;
    let n = 0;
    try {
      // lê tudo antes de salvar: cada gravação redesenha a tela
      const vals = [...root.querySelectorAll('[data-preco-ins]')].map(i => ({ nome: i.dataset.precoIns, un: i.dataset.un, v: i.value === '' ? null : Number(i.value) }));
      const op = {}; for (const inp of root.querySelectorAll('[data-preco-op]')) if (inp.value !== '') op[inp.dataset.precoOp] = Number(inp.value);
      for (const inp of vals) {
        const v = inp.v, nome = inp.nome, ins = insPorNome(nome);
        if ((ins ? (ins.preco ?? null) : null) === v || (!ins && v == null)) continue;
        await Store.save('insumos', ins ? Object.assign({}, ins, { preco: v }) : { id: newId(), nome, unidade: inp.un || null, preco: v }); n++;
      }
      if (JSON.stringify(op) !== JSON.stringify(conf('custos').op || {})) { await Store.save('config', Object.assign({ id: 'custos' }, conf('custos'), { op })); n++; }
      toast(n ? 'Preços salvos.' : 'Nada mudou.'); CU.aba = 'talhoes'; viewCustos();
    } catch (e) { }
  }
  async function baixarCustos() {
    try {
      await loadLib('xlsx'); const X = window.XLSX, wb = X.utils.book_new();
      const r2 = v => Math.round(v * 100) / 100;
      X.utils.book_append_sheet(wb, X.utils.json_to_sheet((CU.tals || []).map(x => ({ Fazenda: get('fazendas', x.t?.fazenda_id)?.nome || '', 'Talhão': nomeTal(x.t), 'Área (ha)': r2(x.area), Ordens: x.n, 'Insumos (R$)': r2(x.ins), 'Operações (R$)': r2(x.op), 'Total (R$)': r2(x.tot), 'R$/ha': x.area ? r2(x.tot / x.area) : null }))), 'Por talhão');
      X.utils.book_append_sheet(wb, X.utils.json_to_sheet((CU.ords || []).map(x => ({ Ordem: x.o.titulo, Tipo: x.o.tipo, Fazenda: fazNomesOrdem(x.o), Data: fmtDate(dataCusto(x.o)), 'Situação': x.o.status, 'Área (ha)': r2(x.area), 'Insumos (R$)': r2(x.ins), 'Operação (R$)': r2(x.op), 'Total (R$)': r2(x.ins + x.op) }))), 'Por ordem');
      X.writeFile(wb, 'inovaagro-custos-' + (CU.safra || 'todas').replace('/', '-') + '-' + today() + '.xlsx'); toast('Planilha gerada.');
    } catch (e) { toast('Não foi possível gerar a planilha. Verifique a internet.'); }
  }

  // ---------- Comparação de safras ----------
  const CP = { prod: '', a: '', b: '', por: 'talhao' };
  function viewComparar() {
    const root = $('#v-comparar');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Comparar safras</h2><p>Produtividade, área e custo de duas safras lado a lado.</p></div>
        <div class="head-acts"><select id="cp-prod" aria-label="Produtor"></select><select id="cp-a" aria-label="Safra base"></select><span class="muted">×</span><select id="cp-b" aria-label="Safra comparada"></select><button class="btn" data-cp-xls>${icon('xls')} Excel</button></div></div>
        <div class="tabs" role="tablist"><button role="tab" data-cp="talhao">Por talhão</button><button role="tab" data-cp="variedade">Por variedade</button><button role="tab" data-cp="fazenda">Por fazenda</button></div>
        <div id="cp-body" class="an-body"></div></div>`;
      root.addEventListener('click', e => { const t = e.target.closest('[data-cp]'); if (t) { CP.por = t.dataset.cp; viewComparar(); return; } if (e.target.closest('[data-cp-xls]')) baixarComparar(); });
      root.addEventListener('change', e => { if (e.target.id === 'cp-prod') CP.prod = e.target.value; if (e.target.id === 'cp-a') CP.a = e.target.value; if (e.target.id === 'cp-b') CP.b = e.target.value; viewComparar(); });
    }
    root.querySelectorAll('[data-cp]').forEach(b => b.setAttribute('aria-selected', b.dataset.cp === CP.por));
    $('#cp-prod').innerHTML = prodOpts(); $('#cp-prod').value = CP.prod;
    const sl = safrasLista();
    if (!sl.includes(CP.b)) CP.b = sl[0] || ''; if (!sl.includes(CP.a) || CP.a === CP.b) CP.a = sl.find(s => s !== CP.b) || CP.b;
    for (const id of ['a', 'b']) { $('#cp-' + id).innerHTML = sl.map(s => `<option>${esc(s)}</option>`).join(''); $('#cp-' + id).value = CP[id]; }
    const fset = CP.prod ? new Set((S.fazPorProd.get(CP.prod) || []).map(f => key(f.id))) : null;
    const colh = new Map(); for (const a of S.data.avancos) if (a.tipo === 'Colheita' && num(a.produtividade) > 0) { const k = a.safra + '|' + key(a.talhao_id); const x = colh.get(k) || [0, 0]; x[0] += num(a.produtividade) * (num(a.area_ha) || 1); x[1] += num(a.area_ha) || 1; colh.set(k, x); }
    const prodS = s => { if (num(s.produtividade)) return [num(s.produtividade), 0]; const c = colh.get(s.safra + '|' + key(s.talhao_id)); if (c) return [c[0] / c[1], 0]; if (num(s.prod_estimada)) return [num(s.prod_estimada), 1]; return [0, 0]; };
    const custoTal = new Map(); for (const sf of [CP.a, CP.b]) for (const o of ordensCusto(CP.prod, sf, false)) for (const c of custosOrdem(o)) { const k = sf + '|' + c.tid; custoTal.set(k, (custoTal.get(k) || 0) + c.ins + c.op); }
    const grp = s => { const t = get('talhoes', s.talhao_id); return CP.por === 'talhao' ? [key(s.talhao_id), nomeTal(t), get('fazendas', t?.fazenda_id)?.nome || ''] : CP.por === 'variedade' ? [s.variedade || 'Não informada', s.variedade || 'Não informada', s.cultura || ''] : [key(t?.fazenda_id), get('fazendas', t?.fazenda_id)?.nome || '—', '']; };
    const G = new Map(), tot = { a: { ar: 0, pa: 0, pp: 0, cu: 0, est: 0 }, b: { ar: 0, pa: 0, pp: 0, cu: 0, est: 0 } };
    for (const s of S.data.safras) {
      const lado = s.safra === CP.a ? 'a' : s.safra === CP.b ? 'b' : null; if (!lado) continue;
      const t = get('talhoes', s.talhao_id); if (!t || (fset && !fset.has(key(t.fazenda_id)))) continue;
      const [k, n, sub] = grp(s), g = G.get(k) || { n, sub, a: { ar: 0, pa: 0, pp: 0, cu: 0, est: 0 }, b: { ar: 0, pa: 0, pp: 0, cu: 0, est: 0 } };
      const ar = num(s.area_ha) || num(t.area_ha), [p, est] = prodS(s), cu = custoTal.get(s.safra + '|' + key(s.talhao_id)) || 0;
      for (const x of [g[lado], tot[lado]]) { x.ar += ar; x.cu += cu; if (p) { x.pa += ar; x.pp += p * ar; x.est += est; } }
      G.set(k, g);
    }
    const pm = x => x.pa ? x.pp / x.pa : null, cha = x => x.ar && x.cu ? x.cu / x.ar : null;
    const varP = (a, b) => a && b ? (b - a) / a * 100 : null;
    const fP = v => v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    const delta = v => v == null ? '<span class="muted">—</span>' : `<span class="chip-d ${v >= 0 ? 'up' : 'dn'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span>`;
    const rows = [...G.values()].map(g => Object.assign(g, { pA: pm(g.a), pB: pm(g.b), v: varP(pm(g.a), pm(g.b)) })).sort((x, y) => (y.a.ar + y.b.ar) - (x.a.ar + x.b.ar));
    CP.rows = rows;
    const tA = pm(tot.a), tB = pm(tot.b), est = tot.a.est + tot.b.est;
    const top = rows.filter(r => r.pA || r.pB).slice(0, 12), mx = Math.max(...top.map(r => Math.max(r.pA || 0, r.pB || 0)), 1);
    $('#cp-body').innerHTML = `<div class="tiles">${[[`Produtividade ${CP.a}`, fP(tA), 't/ha'], [`Produtividade ${CP.b}`, fP(tB), 't/ha'], ['Variação', tA && tB ? (tB >= tA ? '+' : '') + fP((tB - tA) / tA * 100) + '%' : '—', CP.b + ' sobre ' + CP.a], [`Custo/ha ${CP.a} → ${CP.b}`, (cha(tot.a) ? fmtR(cha(tot.a)) : '—') + ' → ' + (cha(tot.b) ? fmtR(cha(tot.b)) : '—'), 'insumos + operações']].map(([l, v, s]) => `<div class="tile"><span class="lbl">${esc(l)}</span><span class="val num">${v}</span><span class="sub">${esc(s)}</span></div>`).join('')}</div>
      ${!tA && !tB ? '<div class="note">Ainda não há produtividade registrada nessas safras. Ela aparece aqui quando a produtividade for lançada no plantio (Safras), nos avanços de colheita ou como produtividade estimada.</div>' : ''}
      ${est ? '<p class="muted" style="margin:0;font-size:12.5px">Onde a colheita ainda não tem produtividade registrada, uso a produtividade estimada da safra (marcada com *).</p>' : ''}
      ${top.length ? `<section class="card-box"><h3>Produtividade (t/ha) <small class="cp-leg"><i class="a"></i>${esc(CP.a)} <i class="b"></i>${esc(CP.b)}</small></h3><div class="cp-bars">${top.map(r => `<div class="cp-r"><span class="cp-n" title="${esc(r.n)}">${esc(r.n)}</span><span class="cp-t"><i class="a" style="width:${((r.pA || 0) / mx * 100).toFixed(1)}%" title="${esc(CP.a)}: ${fP(r.pA)} t/ha"></i><i class="b" style="width:${((r.pB || 0) / mx * 100).toFixed(1)}%" title="${esc(CP.b)}: ${fP(r.pB)} t/ha"></i></span><span class="cp-v num">${fP(r.pA)} → ${fP(r.pB)}</span></div>`).join('')}</div></section>` : ''}
      <div class="table-wrap"><table><thead><tr><th>${CP.por === 'talhao' ? 'Talhão' : CP.por === 'variedade' ? 'Variedade' : 'Fazenda'}</th><th class="r">Área ${esc(CP.a)}</th><th class="r">Área ${esc(CP.b)}</th><th class="r">t/ha ${esc(CP.a)}</th><th class="r">t/ha ${esc(CP.b)}</th><th>Variação</th><th class="r">R$/ha ${esc(CP.a)}</th><th class="r">R$/ha ${esc(CP.b)}</th></tr></thead><tbody>${rows.slice(0, 500).map(r => `<tr><td>${esc(r.n)}${r.sub ? `<br><small class="muted">${esc(r.sub)}</small>` : ''}</td><td class="r">${r.a.ar ? fmtHa(r.a.ar) : '—'}</td><td class="r">${r.b.ar ? fmtHa(r.b.ar) : '—'}</td><td class="r">${fP(r.pA)}${r.a.est ? '*' : ''}</td><td class="r">${fP(r.pB)}${r.b.est ? '*' : ''}</td><td>${delta(r.v)}</td><td class="r">${cha(r.a) ? fmtR(cha(r.a)) : '—'}</td><td class="r">${cha(r.b) ? fmtR(cha(r.b)) : '—'}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">Nenhuma safra para comparar.</td></tr>'}</tbody></table></div>`;
  }
  async function baixarComparar() {
    try {
      await loadLib('xlsx'); const X = window.XLSX, wb = X.utils.book_new(), r1 = v => v == null ? null : Math.round(v * 10) / 10;
      X.utils.book_append_sheet(wb, X.utils.json_to_sheet((CP.rows || []).map(r => ({ Nome: r.n, Detalhe: r.sub, ['Área ' + CP.a]: r1(r.a.ar), ['Área ' + CP.b]: r1(r.b.ar), ['t/ha ' + CP.a]: r1(r.pA), ['t/ha ' + CP.b]: r1(r.pB), 'Variação %': r1(r.v), ['R$/ha ' + CP.a]: r.a.ar && r.a.cu ? r1(r.a.cu / r.a.ar) : null, ['R$/ha ' + CP.b]: r.b.ar && r.b.cu ? r1(r.b.cu / r.b.ar) : null }))), 'Comparação');
      X.writeFile(wb, 'inovaagro-comparar-' + CP.a.replace('/', '-') + '-x-' + CP.b.replace('/', '-') + '.xlsx'); toast('Planilha gerada.');
    } catch (e) { toast('Não foi possível gerar a planilha. Verifique a internet.'); }
  }

  // ---------- Recomendação assistida (a partir das visitas e do histórico de ordens) ----------
  const normTxt = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const CLASSE_ALVO = { Praga: 'Inseticida', 'Doença': 'Fungicida', 'Planta daninha': 'Herbicida' };
  function alvosConhecidos() { const s = new Set(); for (const m of S.data.monitoramentos) for (const a of String(m.alvo || '').split(/,\s*/)) if (a.trim()) s.add(a.trim()); for (const m of S.data.monitoramentos) for (const r of m.resultados || []) if (r.alvo) s.add(r.alvo); return [...s].sort((a, b) => a.localeCompare(b, 'pt-BR')); }
  function sugerirProdutos(alvo, estadio, talIds) {
    const toks = String(alvo || '').split(/,\s*/).map(normTxt).filter(Boolean), est = normTxt(estadio);
    const casa = m => { const tx = normTxt(m.alvo) + ' ' + (m.resultados || []).map(r => normTxt(r.alvo)).join(' '); return toks.some(t => tx.includes(t)); };
    const mons = toks.length ? S.data.monitoramentos.filter(casa) : [];
    const sc = new Map(), add = (p, w, motivo) => { if (!p.produto) return; const k = normTxt(p.produto); const x = sc.get(k) || { produto: p.produto, classe: p.classe || insPorNome(p.produto)?.classe || '', doses: [], un: {}, w: 0, n: 0, motivo }; x.w += w; x.n++; if (p.dose != null) x.doses.push(num(p.dose)); x.un[p.unidade || ''] = (x.un[p.unidade || ''] || 0) + 1; if (w >= 1) x.motivo = motivo; sc.set(k, x); };
    const tsel = new Set((talIds || []).map(key));
    for (const m of mons) {
      const w = (est && normTxt(m.estadio).includes(est) ? 2 : 1) * (talsMon(m).some(id => tsel.has(key(id))) ? 1.5 : 1), d0 = m.data || '', d1 = d0 ? new Date(new Date(d0).getTime() + 30 * 864e5).toISOString().slice(0, 10) : '';
      for (const o of (m.talhao_id ? S.ordPorTal.get(key(m.talhao_id)) : S.ordPorFaz.get(key(fazMon(m)))) || []) { const d = o.data_prevista || o.data_conclusao || ''; if (d >= d0 && d <= d1) for (const p of o.produtos || []) add(p, w, 'usado até 30 dias depois de visitas com ' + alvo); }
    }
    const tipos = mons.map(m => m.tipo).filter(Boolean), cls = CLASSE_ALVO[tipos.sort((a, b) => tipos.filter(x => x === b).length - tipos.filter(x => x === a).length)[0]];
    if (sc.size < 3) for (const o of S.data.ordens) for (const p of o.produtos || []) { const c = p.classe || insPorNome(p.produto)?.classe; if (cls ? c === cls : ['Inseticida', 'Fungicida', 'Herbicida'].includes(c)) add(p, 0.1, 'mais usado entre os ' + (cls ? cls.toLowerCase() + 's' : 'defensivos')); }
    if (cls) for (const x of sc.values()) if (x.classe !== cls) x.w *= ['Inseticida', 'Fungicida', 'Herbicida', 'Acaricida', 'Nematicida'].includes(x.classe) ? 0.15 : 0.5;
    const med = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    return { mons: mons.length, cls, lista: [...sc.values()].sort((a, b) => b.w - a.w).slice(0, 8).map(x => ({ produto: x.produto, classe: x.classe, dose: med(x.doses), unidade: Object.entries(x.un).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Lt/ha', n: x.n, motivo: x.motivo })) };
  }
  function abrirSugestao(bg, alvo, estadio) {
    const ed = $('.prod-ed', bg); if (!ed) return;
    let box = $('.sug-box', bg);
    if (!box) { ed.insertAdjacentHTML('beforeend', `<div class="sug-box card-box"><h3>Recomendação assistida <small>baseada nas suas visitas e ordens</small></h3><div class="sug-f"><label class="field"><span>Praga, doença ou alvo</span><input type="text" class="sug-alvo" list="dl-alvos" placeholder="Ex.: Cigarrinha das raízes"></label><label class="field"><span>Estádio (opcional)</span><input type="text" class="sug-est" placeholder="Ex.: Perfilhamento"></label><button type="button" class="btn" data-sug-ir>Buscar</button></div><datalist id="dl-alvos">${alvosConhecidos().map(a => `<option value="${esc(a)}">`).join('')}</datalist><div class="sug-res"></div></div>`); box = $('.sug-box', bg); }
    const talSel = () => [...bg.querySelectorAll('input[name="talhao_ids"]:checked')].map(i => i.value);
    if (alvo == null) { const ult = talSel().flatMap(t => S.monPorTal.get(key(t)) || []).filter(m => m.alvo).sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0]; if (ult) { alvo = ult.alvo; estadio = estadio || ult.estadio; } }
    if (alvo) $('.sug-alvo', box).value = alvo; if (estadio) $('.sug-est', box).value = estadio;
    const rodar = () => {
      const a = $('.sug-alvo', box).value.trim(); if (!a) { $('.sug-res', box).innerHTML = '<p class="muted" style="margin:0">Informe o alvo para ver sugestões.</p>'; return; }
      const r = sugerirProdutos(a, $('.sug-est', box).value, talSel());
      $('.sug-res', box).innerHTML = r.lista.length ? `<p class="muted" style="margin:0 0 6px;font-size:12.5px">${r.mons ? `${fmtInt(r.mons)} visita${r.mons > 1 ? 's' : ''} com esse alvo no histórico.` : 'Nenhuma visita com esse alvo; mostrando os produtos mais usados da classe.'}</p><div class="table-wrap"><table><thead><tr><th></th><th>Produto</th><th>Classe</th><th class="r">Dose sugerida</th><th>Por quê</th></tr></thead><tbody>${r.lista.map((x, i) => `<tr><td><input type="checkbox" data-sug="${i}" ${i < 2 ? 'checked' : ''} aria-label="Usar ${esc(x.produto)}"></td><td><b>${esc(x.produto)}</b></td><td>${esc(x.classe || '—')}</td><td class="r">${x.dose != null ? n3(x.dose) + ' ' + esc(x.unidade) : '—'}</td><td class="muted" style="white-space:normal;font-size:12px">${esc(x.motivo)} · ${fmtInt(x.n)}×</td></tr>`).join('')}</tbody></table></div><div class="sug-acts"><button type="button" class="btn primary small" data-sug-add>Adicionar marcados à ordem</button><small class="muted">Sugestão do histórico. Confira a bula e o receituário agronômico antes de aplicar.</small></div>` : '<p class="muted" style="margin:0">Sem histórico para esse alvo ainda.</p>';
      box._lista = r.lista;
    };
    if (!box._ok) {
      box._ok = 1;
      box.addEventListener('click', e => {
        if (e.target.closest('[data-sug-ir]')) rodar();
        if (e.target.closest('[data-sug-add]')) {
          const tb = $('.prod-ed .prod-t tbody', bg); let n = 0;
          for (const c of box.querySelectorAll('[data-sug]:checked')) { const x = box._lista[+c.dataset.sug]; if ([...tb.querySelectorAll('.p-prod')].some(i => normTxt(i.value) === normTxt(x.produto))) continue; tb.insertAdjacentHTML('beforeend', prodRow({ produto: x.produto, dose: x.dose, unidade: x.unidade })); n++; }
          tb.querySelectorAll('tr').forEach((tr, i) => $('.ord-n', tr).textContent = i + 1);
          toast(n ? n + ' produto(s) adicionado(s). Confira as doses.' : 'Esses produtos já estão na ordem.');
        }
      });
      box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.sug-alvo, .sug-est')) { e.preventDefault(); rodar(); } });
    }
    rodar(); box.scrollIntoView({ block: 'nearest' });
  }
  function ordemDaVisita(m) {
    const t = get('talhoes', m.talhao_id), fv = fazMon(m); if (!t && fv == null) return;
    if (m.ordem_id && get('ordens', m.ordem_id)) { document.querySelectorAll('.modal-bg').forEach(x => x.remove()); openForm('ordens', get('ordens', m.ordem_id)); return; }
    document.querySelectorAll('.modal-bg').forEach(x => x.remove());
    const pref = conf('preferencias'), rc = m.recomendacao && (m.recomendacao.produtos || []).length ? m.recomendacao : null;
    const ids = rc && rc.talhao_ids && rc.talhao_ids.length ? rc.talhao_ids : t ? [t.id] : [];
    openForm('ordens', null, { titulo: 'Aplicação · ' + (m.alvo || (t ? nomeTal(t) : get('fazendas', fv)?.nome || 'Fazenda')), tipo: rc?.tipo || 'Pulverização', status: 'Planejada', fazenda_id: t ? t.fazenda_id : fv, fazenda_ids: [t ? t.fazenda_id : fv], talhao_ids: ids, data_prevista: rc?.prazo || today(), vazao_l_ha: pref.vazao_padrao ?? null, carencia_dias: pref.carencia_padrao ?? null, produtos: rc ? rc.produtos.map(p => ({ produto: p.produto, dose: p.dose, unidade: p.unidade, classe: p.classe })) : undefined, origem_visita: m.id,
      obs: [m.alvo ? `Recomendação a partir da visita de ${fmtDate(m.data)} (${m.alvo}${m.nivel ? ', nível ' + m.nivel.toLowerCase() : ''}).` : `Recomendação a partir da visita de ${fmtDate(m.data)}.`, rc?.obs || ''].filter(Boolean).join('\n') });
    const bg = [...document.querySelectorAll('.modal-bg')].pop(); if (bg && !rc) abrirSugestao(bg, m.alvo || '', m.estadio || '');
  }

  // ---------- Relatório de visita em PDF (fotos e mapa do talhão) ----------
  // Converte a foto em JPEG reduzido para o PDF. Busca sempre uma cópia nova com permissão (CORS):
  // a cópia que o navegador guardou ao mostrar a miniatura na tela não pode ser lida e fazia a foto sumir do PDF.
  async function fotoBlobData(blob) {
    let src = null, w = 0, h = 0, url = null;
    try { src = await createImageBitmap(blob); w = src.width; h = src.height; }
    catch (e) { try { url = URL.createObjectURL(blob); src = await imgCarregar(url, false); w = src.naturalWidth; h = src.naturalHeight; } catch (e2) { src = null; } }
    if (url) URL.revokeObjectURL(url);
    return src && w ? fotoCanvas(src, w, h) : null;
  }
  function fotoCanvas(src, w, h) {
    const sc = Math.min(1, 1100 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * sc); c.height = Math.round(h * sc); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/jpeg', 0.82), w: c.width, h: c.height };
  }
  const imgCarregar = (url, cors) => new Promise((ok, falha) => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = falha; im.src = url; });
  async function fotoData(url) {
    if (!url) return null;
    const nova = url + (url.includes('?') ? '&' : '?') + 'pdf=' + Date.now();
    try { const r = await fetch(nova, { mode: 'cors', cache: 'no-store' }); if (r.ok) { const d = await fotoBlobData(await r.blob()); if (d) return d; } } catch (e) { }
    try { const im = await imgCarregar(nova, true); return fotoCanvas(im, im.naturalWidth, im.naturalHeight); } catch (e) { return null; }
  }
  // Procura no armazenamento a foto de um ponto que ficou sem endereço (enviada depois que a visita foi salva).
  async function fotoNoArmazenamento(mid) {
    if (!mid || Store.mode !== 'supabase' || !SB.cli || !navigator.onLine) return null;
    const ano = new Date().getFullYear();
    for (const y of [ano, ano - 1]) {
      try { const { data } = await SB.cli.storage.from('campo').list(String(y), { search: mid, limit: 5 }); const a = (data || []).find(x => x.name && x.name.startsWith(mid + '.')); if (a) return SB.cli.storage.from('campo').getPublicUrl(y + '/' + a.name).data.publicUrl; } catch (e) { }
    }
    return null;
  }
  // Fotos dos pontos da visita: endereço salvo, arquivo ainda no aparelho ou procura no armazenamento.
  // Quando acha o endereço que faltava, grava na visita para as próximas vezes.
  async function fotosDaVisita(m) {
    const lista = (m.pontos || []).map((q, i) => Object.assign({ n: i + 1 }, q)).filter(q => q.foto || (q.midia_id && (q.tipo === 'foto' || !q.tipo)));
    const achados = {};
    const imgs = await Promise.all(lista.slice(0, 24).map(async q => {
      if (q.foto) { const d = await fotoData(q.foto); if (d) return d; }
      if (q.midia_id) {
        const it = await Off.lerMidia(q.midia_id).catch(() => null);
        if (it && it.blob) { const d = await fotoBlobData(it.blob); if (d) return d; }
        if (!q.foto) { const url = await fotoNoArmazenamento(q.midia_id); if (url) { achados[q.midia_id] = url; q.foto = url; return fotoData(url); } }
      }
      return null;
    }));
    if (Object.keys(achados).length && podeEditar()) {
      const novo = JSON.parse(JSON.stringify(get('monitoramentos', m.id) || m));
      novo.pontos = (novo.pontos || []).map(p => achados[p.midia_id] && !p.foto ? Object.assign(p, { foto: achados[p.midia_id] }) : p);
      Store.save('monitoramentos', novo).catch(() => {});
    }
    return { lista, imgs };
  }
  async function mapaPDF(doc, x, y, w, h, ids, pontos, legenda) {
    if (!window.MapaArea) return false;
    const fundo = await MapaArea.fundoPdf(ids, w, h, { pontos, folga: 0.25 });
    return MapaArea.pdf(doc, x, y, w, h, ids, { pontos, folga: 0.25, fundo, legenda: legenda || 'Talhão em verde · pontos da visita numerados · demais talhões da fazenda em branco' });
  }
  async function visitaPDF(m) {
    try { await loadLib('jspdf'); await loadLib('autotable'); } catch (e) { toast('Não foi possível carregar o gerador de PDF. Verifique a internet.'); return; }
    toast('Montando o relatório…');
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const VERDE = [79, 122, 58], TINTA = [40, 40, 42], CINZA = [120, 120, 115], W = 210, M = 14;
    const t = get('talhoes', m.talhao_id), f = get('fazendas', fazMon(m)), p = f && get('produtores', f.produtor_id), sf = t && culturaAtual(t), SOC = conf('sociedade');
    const inteira = fazInteira(m), talsF = inteira ? talsMon(m).map(id => get('talhoes', id)).filter(Boolean) : [];
    const cultF = () => { const c = new Map(); for (const x of talsF) { const s = culturaAtual(x); if (s && s.cultura) c.set(s.cultura, (c.get(s.cultura) || 0) + num(x.area_ha)); } const l = [...c.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]); return l.length ? l.slice(0, 2).join(', ') : '—'; };
    const lg = imgDataUrl('.login-logo.logo-claro');
    if (lg) doc.addImage(lg.url, 'PNG', M, 10, 44, 44 * lg.h / lg.w); else { doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...VERDE); doc.text('InovaAgro', M, 18); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...TINTA); doc.text('Relatório de visita técnica', W - M, 17, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...CINZA); doc.text((SOC.nome || 'InovaAgro Consultoria Agrícola') + ' · visita de ' + fmtDate(m.data), W - M, 22.5, { align: 'right' });
    doc.setDrawColor(...VERDE); doc.setLineWidth(0.6); doc.line(M, 29, W - M, 29);
    const st = { theme: 'plain', styles: { fontSize: 9, textColor: TINTA, cellPadding: { top: 1.4, bottom: 1.4, left: 2, right: 2 } }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 34, textColor: CINZA } } };
    const COL = (W - 2 * M - 6) / 2;
    const ident = [['Produtor', p?.nome || '—'], ['Fazenda', f?.nome || '—'], inteira ? ['Área visitada', 'Fazenda inteira · ' + fmtInt(talsF.length) + ' talhões' + (areaMon(m) ? ' · ' + fmtHa(areaMon(m)) + ' ha' : '')] : ['Talhão', nomeTal(t) + (t && num(t.area_ha) ? ' · ' + fmtHa(t.area_ha) + ' ha' : '')], ['Cultura', inteira ? cultF() : sf ? [sf.cultura, sf.variedade, sf.safra && 'safra ' + sf.safra].filter(Boolean).join(' · ') : '—'], ['Data da visita', fmtDate(m.data)], ['Responsável', m.responsavel || SOC.resp_tecnico || '—']];
    doc.autoTable(Object.assign({ startY: 34, margin: { left: M }, tableWidth: COL, body: ident }, st));
    const y1 = doc.lastAutoTable.finalY;
    const aval = [['Avaliação', m.tipo], ['Alvo', m.alvo], ['Nível', m.nivel], ['Estádio', m.estadio], ['Condição', m.estado_talhao], ['Estado hídrico', m.estado_hidrico], ['Semáforo', m.semaforo || (s => s[0].toUpperCase() + s.slice(1))(semaforo(m))], ['Produtividade est.', m.produtividade_estimada ? n3(m.produtividade_estimada) : '']].filter(x => x[1]);
    const SEM = { verde: [12, 163, 12], Verde: [12, 163, 12], amarelo: [237, 161, 0], Amarelo: [237, 161, 0], vermelho: [208, 59, 59], Vermelho: [208, 59, 59] };
    doc.autoTable(Object.assign({ startY: 34, margin: { left: M + COL + 6 }, tableWidth: COL, body: aval.length ? aval : [['Avaliação', '—']], didDrawCell: d => { if (d.section === 'body' && d.column.index === 1 && aval[d.row.index]?.[0] === 'Semáforo') { const c = SEM[aval[d.row.index][1]]; if (c) { doc.setFillColor(...c); doc.circle(d.cell.x + d.cell.width - 4, d.cell.y + d.cell.height / 2, 1.6, 'F'); } } } }, st));
    let y = Math.max(y1, doc.lastAutoTable.finalY) + 6;
    const head = { fillColor: VERDE, textColor: 255, fontStyle: 'bold', fontSize: 8.5 };
    const res = (m.resultados || []).map(r => [r.alvo + (r.cientifico ? ' (' + r.cientifico + ')' : ''), String(r.valor ?? '—').replace('.', ','), r.medida || '', r.nivel || '']);
    if (res.length) { doc.autoTable({ startY: y, margin: { left: M, right: M }, head: [['Resultado', 'Valor', 'Medida', 'Nível']], body: res, theme: 'striped', headStyles: head, styles: { fontSize: 8.5, textColor: TINTA } }); y = doc.lastAutoTable.finalY + 6; }
    if (m.amostras_detalhe && m.amostras_detalhe.length) { doc.autoTable({ startY: y, margin: { left: M, right: M }, head: [['Amostra', 'Alvo', 'Medida', 'Valor', 'Nível']], body: m.amostras_detalhe.map(a => [a.amostra, a.alvo || '', a.medida || '', String(a.valor ?? '—').replace('.', ','), a.nivel || '']), theme: 'striped', headStyles: head, styles: { fontSize: 8, textColor: TINTA } }); y = doc.lastAutoTable.finalY + 6; }
    const tit = (s) => { if (y > 270) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...TINTA); doc.text(s, M, y); y += 5; };
    if (m.obs) { tit('Observações e recomendações'); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA); const ln = doc.splitTextToSize(m.obs, W - 2 * M); for (const l of ln) { if (y > 280) { doc.addPage(); y = 18; } doc.text(l, M, y); y += 4.6; } y += 4; }
    const rcv = m.recomendacao && (m.recomendacao.produtos || []).length ? m.recomendacao : null;
    if (rcv) {
      const tl = (rcv.talhao_ids && rcv.talhao_ids.length ? rcv.talhao_ids : talsMon(m)).map(id => get('talhoes', id)).filter(Boolean), ar = tl.reduce((a, x) => a + num(x.area_ha), 0);
      tit('Recomendação técnica'); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...TINTA);
      const ln = doc.splitTextToSize('Aplicar em: ' + tl.map(nomeTal).join(', ') + ' (' + fmtHa(ar) + ' ha)' + (rcv.prazo ? ' · até ' + fmtDate(rcv.prazo) : ''), W - 2 * M); doc.text(ln, M, y + 1); y += ln.length * 4.2 + 1;
      doc.autoTable({ startY: y, margin: { left: M, right: M }, head: [['Produto', 'Classe', 'Dose por ha', 'Quantidade total']], body: rcv.produtos.map(p => [p.produto, p.classe || '', fmtDose(p.dose) + ' ' + (p.unidade || ''), p.dose != null && ar ? fmtDose(Math.round(num(p.dose) * ar * 100) / 100) + ' ' + String(p.unidade || '').split('/')[0] : '—']), theme: 'striped', headStyles: head, styles: { fontSize: 8.5, textColor: TINTA } });
      y = doc.lastAutoTable.finalY + 4;
      if (rcv.obs) { const l2 = doc.splitTextToSize(rcv.obs, W - 2 * M); doc.setFontSize(9); doc.text(l2, M, y + 2); y += l2.length * 4.2 + 3; }
    }
    const pts = (m.pontos || []).map((q, i) => ({ lat: q.lat == null ? null : num(q.lat), lng: q.lng == null ? null : num(q.lng), n: i + 1 })).filter(q => q.lat != null && q.lng != null && (q.lat || q.lng)); // mantém o número do ponto igual ao das fotos
    const idsRec = rcv ? [...new Set([...(rcv.talhao_ids || []), ...(m.talhao_id ? [m.talhao_id] : [])].map(key))] : null;
    if (idsRec) y += 4;
    if (inteira && !idsRec) { if (talsF.some(x => x.geometry)) { if (y > 190) { doc.addPage(); y = 18; } tit('Mapa da fazenda'); if (await mapaPDF(doc, M, y, W - 2 * M, 76, talsF.map(x => x.id), pts, 'Fazenda inteira em verde · pontos da visita numerados')) y += 82; } }
    else if ((t || inteira) && ((t && t.geometry) || idsRec)) { if (y > 190) { doc.addPage(); y = 18; } tit(idsRec && (idsRec.length > 1 || inteira) ? 'Mapa da área recomendada' : 'Mapa do talhão'); if (await mapaPDF(doc, M, y, W - 2 * M, 76, idsRec || [t.id], pts, idsRec && (idsRec.length > 1 || inteira) ? 'Área recomendada em verde · pontos da visita numerados · demais talhões da fazenda em branco' : null)) y += 82; }
    if (inteira && (m.pontos || []).length) {
      // visita da fazenda inteira: cada ponto com o talhão onde foi marcado
      if (y > 250) { doc.addPage(); y = 18; } tit('Pontos da visita por talhão');
      doc.autoTable({ startY: y, margin: { left: M, right: M }, head: [['Ponto', 'Talhão', 'Tipo', 'Anotação', 'Data']], body: m.pontos.map((q, i) => { const tq = talDoPonto(m, q); return [String(i + 1), tq ? nomeTal(tq) : q.lat != null ? 'Fora dos talhões' : 'Sem GPS', ({ foto: 'Foto', anexo: 'Anexo', video: 'Vídeo', audio: 'Áudio', nota: 'Anotação' })[q.tipo] || 'Ponto', q.obs || '', q.data ? fmtDate(q.data) + (q.data.length > 10 ? ' ' + q.data.slice(11, 16) : '') : '']; }), theme: 'striped', headStyles: head, styles: { fontSize: 8.5, textColor: TINTA }, columnStyles: { 0: { cellWidth: 14 }, 1: { cellWidth: 30 }, 2: { cellWidth: 20 }, 4: { cellWidth: 28 } } });
      y = doc.lastAutoTable.finalY + 6;
    }
    const { lista: fotos, imgs } = await fotosDaVisita(m);
    if (fotos.length) {
      if (y > 225) { doc.addPage(); y = 18; } tit(`Fotos do campo (${fotos.length})`);
      const FW = (W - 2 * M - 6) / 2; let col = 0, rowH = 0, links = [];
      fotos.slice(0, 24).forEach((q, i) => {
        const im = imgs[i]; if (!im) { links.push(q); return; }
        const fh = Math.min(FW * im.h / im.w, 85);
        if (y + fh + 10 > 285) { doc.addPage(); y = 18; col = 0; rowH = 0; }
        const fx = M + col * (FW + 6), fw = fh * im.w / im.h;
        doc.addImage(im.url, 'JPEG', fx + (FW - fw) / 2, y, fw, fh);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA);
        doc.text(doc.splitTextToSize(['Ponto ' + q.n, inteira && talDoPonto(m, q) ? nomeTal(talDoPonto(m, q)) : '', q.data ? fmtDate(q.data) : '', q.obs || ''].filter(Boolean).join(' · '), FW)[0], fx, y + fh + 4);
        rowH = Math.max(rowH, fh + 8); col++; if (col === 2) { col = 0; y += rowH; rowH = 0; }
      });
      if (col) y += rowH;
      const falta = links.concat(fotos.slice(24)).filter(q => !q.foto).length; links = links.concat(fotos.slice(24)).filter(q => q.foto);
      if (falta) { y += 2; if (y > 280) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text(doc.splitTextToSize(falta + (falta > 1 ? ' fotos ainda não foram enviadas' : ' foto ainda não foi enviada') + ' pelo celular que fez a visita. Abra o app nesse celular com internet e gere o relatório de novo.', W - 2 * M), M, y); doc.setFont('helvetica', 'normal'); y += 9; }
      if (links.length) { y += 2; doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text('Fotos disponíveis on-line (clique para abrir):', M, y); y += 4.5; doc.setTextColor(42, 120, 214); for (const q of links) { if (y > 285) { doc.addPage(); y = 18; } doc.textWithLink('Foto do ponto ' + q.n + (q.data ? ' · ' + fmtDate(q.data) : ''), M, y, { url: q.foto }); y += 4.5; } }
    }
    const np = doc.getNumberOfPages();
    for (let i = 1; i <= np; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(150); doc.text('Gerado pelo INOVAAGRO em ' + new Date().toLocaleString('pt-BR'), M, 291); doc.text(i + ' / ' + np, W - M, 291, { align: 'right' }); }
    doc.save('visita-' + ((inteira ? (f?.nome || 'fazenda') + '-fazenda-inteira' : nomeTal(t)) + '-' + (m.data || '')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').toLowerCase() + '.pdf');
  }

  // Assinatura padrão (Administração → Sociedade) em cima da linha de assinatura: x = início da linha, yL = altura da linha, w = largura
  function assinarPDF(doc, x, yL, w) {
    const img = window.Assinatura ? Assinatura.img() : ''; if (!img) return false;
    try { const p = doc.getImageProperties(img), h = Math.min(15, (w - 4) * p.height / p.width), iw = h * p.width / p.height; doc.addImage(img, 'PNG', x + Math.max(0, (w - iw) / 2 - 6), yL - h + 1, iw, h); return true; } catch (e) { return false; }
  }
  // ---------- Sociedade e Configuração (registro único na tabela config) ----------
  const CFG_FIELDS = {
    sociedade: [
      { k: 'nome', l: 'Nome da empresa', req: 1, full: 1, ph: 'Ex.: Inova Agro Consultoria Agrícola' },
      { k: 'cnpj', l: 'CNPJ / CPF' }, { k: 'ie', l: 'Inscrição estadual' },
      { k: 'endereco', l: 'Endereço', full: 1 }, { k: 'cidade', l: 'Cidade / UF' }, { k: 'telefone', l: 'Telefone' },
      { k: 'email', l: 'E-mail de contato' }, { k: 'site', l: 'Site' },
      { k: 'resp_tecnico', l: 'Responsável técnico (assina as receitas)' }, { k: 'crea', l: 'CREA / registro' },
    ],
    preferencias: [
      { k: 'safra_padrao', l: 'Safra atual (padrão nas telas)', ph: 'Ex.: 2025/26' },
      { k: 'dias_atividade', l: 'Dias de atividade no mapa do Início', t: 'number', ph: '15' },
      { k: 'cultura_padrao', l: 'Cultura principal', ph: 'Ex.: Cana-de-açúcar' },
      { k: 'vazao_padrao', l: 'Vazão padrão das aplicações (L/ha)', t: 'number' },
      { k: 'carencia_padrao', l: 'Carência padrão (dias)', t: 'number' },
      { k: 'rodape_receita', l: 'Texto no rodapé da receita', t: 'textarea', full: 1, ph: 'Ex.: Use EPI. Respeite o período de carência e a bula do produto.' },
    ],
  };
  const conf = id => get('config', id) || {};
  const diasAtv = () => num(conf('preferencias').dias_atividade) || 15;
  function viewCfg(id) {
    const root = $('#v-' + (id === 'sociedade' ? 'sociedade' : 'configuracao')), r = conf(id), F = CFG_FIELDS[id];
    const tit = id === 'sociedade' ? ['Sociedade', 'Dados da sua empresa. Aparecem no cabeçalho e na assinatura das receitas e relatórios.'] : ['Configuração', 'Preferências gerais do sistema.'];
    root.innerHTML = `<div class="page"><div class="page-head"><div><h2>${tit[0]}</h2><p>${tit[1]}</p></div>${podeEditar() && (S.papel === 'admin' || Store.mode !== 'supabase') ? `<button class="btn primary" data-cfg-edit="${id}">Editar</button>` : ''}</div>
      ${S.faltaTabela ? avisoBanco() : ''}
      <section class="card-box"><dl class="facts">${F.map(f => `<dt>${f.l}</dt><dd>${r[f.k] != null && r[f.k] !== '' ? esc(String(r[f.k])) : '<span class="muted">—</span>'}</dd>`).join('')}</dl></section>
      ${id === 'sociedade' && window.Assinatura ? Assinatura.card() : ''}
      ${id === 'sociedade' ? '<p class="muted" style="font-size:13px">O logotipo usado nos PDFs é o mesmo do sistema.</p>' : ''}</div>`;
  }
  function viewSociedade() { viewCfg('sociedade'); }
  function viewConfiguracao() { viewCfg('preferencias'); }

  // ---------- Tipos de trabalho ----------
  const GRP_TIPO = { aplicacoes: 'Aplicações', plantio: 'Plantio', colheita: 'Colheita', fertilizacao: 'Fertilização', tratos: 'Tratos culturais', outros: 'Outros' };
  const tiposOrdem = () => [...new Set([...ORD_TIPOS, ...(S.data.tipos_trabalho || []).filter(t => t.ativo !== 'Não').map(t => t.nome).filter(Boolean)])];

  // ---------- Execução da ordem por talhão (área planejada x aplicada) ----------
  function execEditor(bg, rec) {
    const box = $('[data-exec]', bg); if (!box) return;
    const atual = new Map((rec.talhoes_detalhe || []).map(x => [key(x.talhao_id), Object.assign({}, x)]));
    const marcados = () => [...bg.querySelectorAll('input[name="talhao_ids"]:checked')].map(i => i.value);
    const lerTela = () => box.querySelectorAll('tr[data-tid]').forEach(tr => { const x = atual.get(tr.dataset.tid) || { talhao_id: tr.dataset.tid }; const v = n => { const i = $(`[data-ex="${n}"]`, tr); return i.value === '' ? null : i.type === 'number' ? Number(i.value) : i.value; }; x.area_planejada = v('plan'); x.area_aplicada = v('apl'); x.data = v('data'); atual.set(tr.dataset.tid, x); });
    const render = () => {
      const ids = marcados();
      if (!ids.length) { box.innerHTML = '<span class="muted" style="font-size:13px">Marque os talhões da ordem para registrar a execução.</span>'; return; }
      let tp = 0, ta = 0;
      const linhas = ids.map(id => { const t = get('talhoes', id), x = atual.get(key(id)) || {}; const plan = x.area_planejada ?? num(t?.area_ha); tp += num(plan); ta += num(x.area_aplicada); const pc = plan ? Math.round(num(x.area_aplicada) / plan * 100) : 0;
        return `<tr data-tid="${esc(key(id))}"><td>${esc(t ? nomeTal(t) : id)}</td><td><input type="number" step="any" class="r" data-ex="plan" value="${plan ?? ''}" aria-label="Área planejada"></td><td><input type="number" step="any" class="r" data-ex="apl" value="${x.area_aplicada ?? ''}" aria-label="Área aplicada"></td><td><input type="date" data-ex="data" value="${esc(x.data || '')}" aria-label="Data da aplicação"></td><td class="r"><span class="pill ${pc >= 100 ? 'ok' : pc > 0 ? 'warn' : ''}">${pc}%</span></td></tr>`; }).join('');
      box.innerHTML = `<div class="sec-row"><span style="font-size:13px;font-weight:500;color:var(--muted)">Execução por talhão</span><button type="button" class="btn small" data-ex-tudo>Aplicado 100% hoje</button></div>
        <div class="table-wrap"><table class="prod-t exec-t"><thead><tr><th>Talhão</th><th class="r">Planejada (ha)</th><th class="r">Aplicada (ha)</th><th>Data</th><th class="r">Feito</th></tr></thead><tbody>${linhas}</tbody>
        <tfoot><tr><td><b>Total</b></td><td class="r"><b>${fmtHa(tp)}</b></td><td class="r"><b>${fmtHa(ta)}</b></td><td></td><td class="r"><b>${tp ? Math.round(ta / tp * 100) : 0}%</b></td></tr></tfoot></table></div>`;
    };
    bg.addEventListener('change', e => { if (e.target.name === 'talhao_ids' || e.target.id === 'fld-fazenda_id' || e.target.id === 'fld-fazenda_ids') { lerTela(); setTimeout(render); } else if (e.target.closest('[data-exec]')) { lerTela(); render(); } });
    box.addEventListener('click', e => {
      if (!e.target.closest('[data-ex-tudo]')) return; lerTela();
      for (const id of marcados()) { const x = atual.get(key(id)) || { talhao_id: id }; const t = get('talhoes', id); x.area_planejada = x.area_planejada ?? num(t?.area_ha); x.area_aplicada = x.area_planejada; x.data = x.data || today(); atual.set(key(id), x); }
      render(); const st = $('#fld-status', bg), dc = $('#fld-data_conclusao', bg); if (st) st.value = 'Concluída'; if (dc && !dc.value) dc.value = today();
      toast('Execução marcada. Clique em Salvar para gravar.');
    });
    bg._lerExec = () => { if (!box.querySelector('tr[data-tid]')) return rec.talhoes_detalhe || null; lerTela(); const ids = new Set(marcados().map(key)); return [...atual.values()].filter(x => ids.has(key(x.talhao_id))).map(x => Object.assign(x, { talhao_id: get('talhoes', x.talhao_id)?.id ?? x.talhao_id })); };
    render();
  }

  // ---------- Harvest: previsão de colheita ----------
  const CANA_CORTE = [120, 100, 90, 82, 76, 70]; // t/ha de referência por corte (1º ao 6º ou mais)
  const PROD_REF = { Soja: [3.6, 'sc', 60], Milho: [9, 'sc', 60], 'Milho safrinha': [6, 'sc', 60], Sorgo: [4.5, 'sc', 60], Feijão: [2.2, 'sc', 60], Trigo: [3.2, 'sc', 60], Algodão: [4.5, '@', 15], Café: [1.8, 'sc', 60] };
  const CICLO_DIAS = { Soja: 120, Milho: 140, 'Milho safrinha': 130, Sorgo: 120, Feijão: 90, Trigo: 120, Algodão: 180 };
  const addMeses = (d, m) => { const x = new Date(d + 'T12:00:00'); x.setMonth(x.getMonth() + m); return x.toISOString().slice(0, 10); };
  const addDias = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  function previsaoTal(t, safra) {
    const s = culturaAtual(t, safra); if (!s || s.data_colheita) return null;
    const area = num(s.area_ha) || num(t.area_ha), cult = s.cultura || '', plantio = s.data_plantio || s.data_plantio_programada || null;
    let data = s.colheita_prevista || null, prod = num(s.prod_estimada) || null, fonte = s.prod_estimada ? 'Informada' : '', corte = null, idade = null;
    if (plantio) idade = Math.max(0, Math.round(diasDesde(plantio) / 30.4));
    if (cult === 'Cana-de-açúcar') {
      const hist = (S.safPorTal.get(key(t.id)) || []).map(x => x.data_colheita).filter(Boolean).sort();
      if (plantio) corte = Math.max(1, Math.floor((diasDesde(plantio) - 30) / 365) + (diasDesde(plantio) >= 540 ? 0 : 1));
      if (!data) { let d = hist.length ? addMeses(hist[hist.length - 1], 12) : plantio ? addMeses(plantio, 18) : null; while (d && d < addMeses(today(), -6)) d = addMeses(d, 12); data = d; }
      if (!prod) { const m = (S.monPorTal.get(key(t.id)) || []).filter(x => num(x.produtividade_estimada) >= 20 && num(x.produtividade_estimada) <= 250).sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0]; if (m) { prod = num(m.produtividade_estimada); fonte = 'Visita ' + fmtDate(m.data); } }
      if (!prod && num(s.produtividade_objetivo)) { prod = num(s.produtividade_objetivo); fonte = 'Objetivo da safra'; }
      if (!prod) { prod = CANA_CORTE[Math.min(CANA_CORTE.length, corte || 1) - 1]; fonte = 'Referência do ' + (corte || 1) + 'º corte'; }
    } else {
      if (!data && plantio && CICLO_DIAS[cult]) data = addDias(plantio, CICLO_DIAS[cult]);
      if (!prod && num(s.produtividade_objetivo)) { prod = num(s.produtividade_objetivo); fonte = 'Objetivo da safra'; }
      if (!prod && PROD_REF[cult]) { prod = PROD_REF[cult][0]; fonte = 'Referência da cultura'; }
    }
    return { t, s, plantio, area, cult, data, prod, fonte, corte, idade, producao: prod ? Math.round(prod * area * 10) / 10 : null };
  }
  const HV = { prod: '', safra: '', ordem: 'data' };
  function viewHarvest() {
    const root = $('#v-harvest');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Previsão de colheita</h2><p>Quando colher e quanto deve render cada talhão. Usa a produtividade informada na safra, a estimada nas visitas ou uma referência por corte e cultura. Clique no talhão para ajustar.</p></div><div class="head-acts"><select id="hv-prod" aria-label="Produtor"></select><select id="hv-safra" aria-label="Safra"></select><button class="btn" data-hv-xlsx>${icon('xls')} Excel</button></div></div>
        <div id="hv-tiles" class="tiles"></div>
        <div class="grid2"><section class="card-box"><h3>Área a colher por mês <small>hectares</small></h3><div id="hv-mes"></div></section><section class="card-box"><h3>Produção estimada por cultura</h3><div id="hv-cult"></div></section></div>
        <section class="card-box"><h3>Talhões a colher <small id="hv-n"></small></h3><div class="table-wrap"><table><thead><tr><th>Talhão</th><th>Fazenda</th><th>Cultura / variedade</th><th class="r">Área (ha)</th><th class="r">Idade</th><th>Colheita prevista</th><th class="r">Produtividade</th><th class="r">Produção (t)</th><th>Base da estimativa</th></tr></thead><tbody id="hv-tb"></tbody></table></div></section></div>`;
      root.addEventListener('change', e => { if (e.target.id === 'hv-prod') HV.prod = e.target.value; if (e.target.id === 'hv-safra') HV.safra = e.target.value; viewHarvest(); });
      root.addEventListener('click', e => { const tr = e.target.closest('tr[data-hv]'); if (tr) { const s = get('safras', tr.dataset.hv); if (s) openForm('safras', s); } if (e.target.closest('[data-hv-xlsx]')) baixarHarvest(); });
    }
    $('#hv-prod').innerHTML = prodOpts(); $('#hv-prod').value = HV.prod;
    const sl = safrasLista(); if (!sl.includes(HV.safra)) HV.safra = sl.includes(conf('preferencias').safra_padrao) ? conf('preferencias').safra_padrao : sl[0] || '';
    $('#hv-safra').innerHTML = sl.map(s => `<option>${esc(s)}</option>`).join(''); $('#hv-safra').value = HV.safra;
    const fazs = HV.prod ? (S.fazPorProd.get(HV.prod) || []) : S.data.fazendas, fset = new Set(fazs.map(f => key(f.id)));
    const L = S.data.talhoes.filter(t => fset.has(key(t.fazenda_id))).map(t => previsaoTal(t, HV.safra)).filter(Boolean).sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
    HV.lista = L;
    const area = L.reduce((a, x) => a + x.area, 0), prodT = L.reduce((a, x) => a + num(x.producao), 0), d30 = L.filter(x => x.data && x.data >= today() && x.data <= addDias(today(), 30)), pass = L.filter(x => x.data && x.data < today());
    const tile = (l, v, s, al) => `<div class="tile ${al ? 'alert' : ''}"><span class="lbl">${l}</span><span class="val">${v}</span><span class="sub">${s}</span></div>`;
    $('#hv-tiles').innerHTML = tile('Área a colher', fmtHa0(area) + ' ha', fmtInt(L.length) + ' talhões') + tile('Produção estimada', fmtHa0(prodT) + ' t', area ? 'média de ' + fmt1(prodT / area) + ' t/ha' : '—') + tile('Colher nos próximos 30 dias', fmtHa0(d30.reduce((a, x) => a + x.area, 0)) + ' ha', fmtInt(d30.length) + ' talhões') + tile('Passou da data prevista', fmtInt(pass.length) + ' talhões', fmtHa0(pass.reduce((a, x) => a + x.area, 0)) + ' ha sem colheita registrada', pass.length);
    const meses = [...new Set(L.map(x => (x.data || '').slice(0, 7)).filter(Boolean))].sort().slice(0, 14);
    $('#hv-mes').innerHTML = colunas(meses.map(ym => { const v = L.filter(x => (x.data || '').startsWith(ym)).reduce((a, x) => a + x.area, 0); return { n: mesLbl(ym), v, lbl: fmtHa0(v) }; }), 'ha');
    const pc = new Map(); for (const x of L) pc.set(x.cult, (pc.get(x.cult) || 0) + num(x.producao));
    $('#hv-cult').innerHTML = barras([...pc.entries()].sort((a, b) => b[1] - a[1]).map(([n, v]) => ({ n, v, c: CULT_COLOR[n] || OUTROS, lbl: fmtHa0(v) + ' t' })), { colorFill: 1 });
    $('#hv-n').textContent = fmtInt(L.length) + ' talhões';
    $('#hv-tb').innerHTML = L.slice(0, 500).map(x => { const atr = x.data && x.data < today(); return `<tr data-hv="${esc(x.s.id)}" class="click"><td>${esc(nomeTal(x.t))}</td><td>${esc(get('fazendas', x.t.fazenda_id)?.nome || '—')}</td><td>${esc(x.cult)}${x.s.variedade ? ' · ' + esc(x.s.variedade) : ''}${x.corte ? ` <span class="muted">${x.corte}º corte</span>` : ''}</td><td class="r">${fmtHa(x.area)}</td><td class="r">${x.idade != null ? x.idade + ' meses' : '—'}</td><td>${x.data ? (atr ? `<span class="pill bad">${fmtDate(x.data)}</span>` : fmtDate(x.data)) : '<span class="muted">—</span>'}</td><td class="r">${x.prod ? fmt1(x.prod) + (x.cult === 'Cana-de-açúcar' || !PROD_REF[x.cult] ? ' t/ha' : ' t/ha') : '—'}</td><td class="r">${x.producao != null ? fmtHa0(x.producao) : '—'}</td><td class="muted">${esc(x.fonte)}</td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">Nenhum talhão com safra a colher.</td></tr>';
  }
  async function baixarHarvest() {
    try { await loadLib('xlsx'); } catch (e) { toast('Não foi possível gerar a planilha. Verifique a internet.'); return; }
    const X = window.XLSX, wb = X.utils.book_new();
    const rows = (HV.lista || []).map(x => ({ Produtor: get('produtores', x.t._prod)?.nome || '', Fazenda: get('fazendas', x.t.fazenda_id)?.nome || '', Talhão: nomeTal(x.t), Cultura: x.cult, Variedade: x.s.variedade || '', Corte: x.corte || '', 'Área (ha)': Math.round(x.area * 100) / 100, Plantio: x.plantio ? fmtDate(x.plantio) : '', 'Idade (meses)': x.idade, 'Colheita prevista': x.data ? fmtDate(x.data) : '', 'Produtividade (t/ha)': x.prod, 'Produção (t)': x.producao, 'Base da estimativa': x.fonte }));
    X.utils.book_append_sheet(wb, X.utils.json_to_sheet(rows.length ? rows : [{ 'Sem registros': '' }]), 'Previsão de colheita');
    X.writeFile(wb, 'inovaagro-previsao-colheita-' + today() + '.xlsx'); toast('Planilha gerada.');
  }

  // ---------- Silo bag: monitoramento da bolsa ----------
  const SILO_EST = ['Bom', 'Pequenos furos', 'Danificado', 'Rompido'];
  function siloHtml(list) {
    return `<div class="field full prod-ed silo-ed"><span style="font-size:13px;font-weight:500;color:var(--muted)">Monitoramentos da bolsa</span>
      <div class="table-wrap"><table class="prod-t silo-t"><thead><tr><th>Data</th><th>Estado da bolsa</th><th class="r">Umidade (%)</th><th class="r">Temperatura (°C)</th><th class="r">CO₂ (%)</th><th>Observação</th><th></th></tr></thead><tbody>${(list || []).map(siloRow).join('')}</tbody></table></div>
      <div><button type="button" class="btn small" data-silo-add>+ Monitoramento</button></div></div>`;
  }
  const siloRow = (m = {}) => `<tr><td><input type="date" class="s-data" value="${esc(m.data || '')}" aria-label="Data"></td><td><select class="s-est" aria-label="Estado">${SILO_EST.map(x => `<option ${x === (m.estado || 'Bom') ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td><input type="number" step="any" class="s-um r" value="${m.umidade ?? ''}" aria-label="Umidade"></td><td><input type="number" step="any" class="s-temp r" value="${m.temperatura ?? ''}" aria-label="Temperatura"></td><td><input type="number" step="any" class="s-co2 r" value="${m.co2 ?? ''}" aria-label="CO2"></td><td><input type="text" class="s-obs" value="${esc(m.obs || '')}" aria-label="Observação"></td><td><button type="button" class="btn small danger" data-silo-del aria-label="Remover">×</button></td></tr>`;
  function siloEditor(bg) {
    const tb = $('.silo-t tbody', bg); if (!tb) return;
    bg.addEventListener('click', e => {
      if (e.target.closest('[data-silo-add]')) { tb.insertAdjacentHTML('afterbegin', siloRow({ data: today() })); }
      const d = e.target.closest('[data-silo-del]'); if (d) d.closest('tr').remove();
    });
  }
  const lerSilo = bg => [...bg.querySelectorAll('.silo-t tbody tr')].map(tr => { const v = c => $(c, tr).value; const n = c => v(c) === '' ? null : Number(v(c)); return { data: v('.s-data') || null, estado: v('.s-est'), umidade: n('.s-um'), temperatura: n('.s-temp'), co2: n('.s-co2'), obs: v('.s-obs').trim() || null }; }).filter(m => m.data).sort((a, b) => b.data.localeCompare(a.data));
  const ultSilo = r => (r.monitoramentos || []).slice().sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0] || null;

  // ---------- Imagens satelitais: NDVI do Sentinel-2 (Microsoft Planetary Computer, sem cadastro) ----------
  const PC = 'https://planetarycomputer.microsoft.com/api/';
  const SAT = { faz: '', tal: null, cenas: [], cena: null, modo: 'ndvi', map: null, lyr: null, linhas: null, carregando: false, chave: '' };
  function bboxGeoms(gs) { let a = 180, b = 90, c = -180, d = -90; const walk = x => { if (typeof x[0] === 'number') { a = Math.min(a, x[0]); b = Math.min(b, x[1]); c = Math.max(c, x[0]); d = Math.max(d, x[1]); } else x.forEach(walk); }; gs.forEach(g => g && walk(g.coordinates)); return a <= c ? [a, b, c, d] : null; }
  const tileSat = (id, modo) => PC + 'data/v1/item/tiles/WebMercatorQuad/{z}/{x}/{y}@1x?collection=sentinel-2-l2a&item=' + encodeURIComponent(id) + (modo === 'cor'
    ? '&assets=visual&asset_bidx=visual%7C1%2C2%2C3&nodata=0'
    : '&expression=' + encodeURIComponent('(B08-B04)/(B08+B04)') + '&asset_as_band=True&rescale=-0.1%2C0.9&colormap_name=rdylgn&nodata=0');
  async function buscarCenas(bb) {
    const r = await fetch(PC + 'stac/v1/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ collections: ['sentinel-2-l2a'], bbox: bb, datetime: addMeses(today(), -6) + 'T00:00:00Z/' + today() + 'T23:59:59Z', query: { 'eo:cloud_cover': { lt: 40 } }, sortby: [{ field: 'datetime', direction: 'desc' }], limit: 40 }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(), vistos = new Set();
    return (j.features || []).map(f => ({ id: f.id, data: (f.properties.datetime || '').slice(0, 10), nuvem: Math.round(f.properties['eo:cloud_cover'] ?? 0) })).filter(c => { if (vistos.has(c.data)) return false; vistos.add(c.data); return true; });
  }
  function viewSatelite() {
    const root = $('#v-satelite');
    if (!root.dataset.ready) {
      root.dataset.ready = 1;
      root.innerHTML = `<div class="page"><div class="page-head"><div><h2>Imagens satelitais</h2><p>Índice de vegetação (NDVI) e cor real das imagens Sentinel-2 dos últimos 6 meses. Verde forte é lavoura vigorosa; amarelo e vermelho mostram falhas, estresse ou solo exposto.</p></div><div class="head-acts"><select id="sat-faz" aria-label="Fazenda"></select></div></div>
        <div class="sat-grid"><div class="sat-col"><section class="card-box vg-sat" id="vg-sat"></section><section class="card-box sat-lista"><h3>Datas disponíveis <small>menos nuvem = melhor</small></h3><div class="seg" role="group" aria-label="Tipo de imagem"><button data-sat-modo="vigor" title="Imagem do último cálculo de vigor, só dentro dos talhões">Vigor</button><button data-sat-modo="ndvi">NDVI</button><button data-sat-modo="cor">Cor real</button></div><div id="sat-cenas"></div></section></div>
        <section class="card-box sat-mapa"><div id="sat-map" role="region" aria-label="Mapa com imagem de satélite"></div><div class="ndvi-leg"><span>Solo / falha</span><i></i><span>Vegetação vigorosa</span></div><p class="muted" id="sat-info" style="margin:0;font-size:12.5px"></p></section></div></div>`;
      root.addEventListener('change', e => { if (e.target.id === 'sat-faz') { SAT.faz = e.target.value; SAT.tal = null; viewSatelite(); } });
      root.addEventListener('click', e => { const c = e.target.closest('[data-cena]'); if (c) { SAT.cena = SAT.cenas.find(x => x.id === c.dataset.cena); desenharSat(); } const m = e.target.closest('[data-sat-modo]'); if (m) { SAT.modo = m.dataset.satModo; SAT.modoEscolhido = true; desenharSat(); } });
    }
    const fz = S.data.fazendas.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!SAT.faz && fz[0]) SAT.faz = key(S.sel.fazenda && get('fazendas', S.sel.fazenda) ? S.sel.fazenda : fz[0].id);
    $('#sat-faz').innerHTML = fz.map(f => `<option value="${esc(f.id)}">${esc(f.nome)}</option>`).join(''); $('#sat-faz').value = SAT.faz;
    if (!SAT.map) {
      SAT.map = L.map('sat-map', { zoomControl: true, attributionControl: true });
      L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagem: Esri, Maxar · Sentinel-2: ESA/Copernicus via Microsoft Planetary Computer' }).addTo(SAT.map);
    }
    setTimeout(() => SAT.map.invalidateSize(), 50);
    const ts = S.talPorFaz.get(SAT.faz) || [], bb = bboxGeoms(ts.map(t => t.geometry));
    if (SAT.linhas) SAT.linhas.remove();
    const VG = window.Vigor;
    SAT.linhas = L.featureGroup(ts.filter(t => t.geometry).map(t => { const sel = key(t.id) === key(SAT.tal), vi = VG && VG.info(t); return L.geoJSON(t.geometry, { style: { color: sel ? '#ffd400' : vi && vi.v ? vi.cl.c : '#ffffff', weight: sel ? 3.5 : vi && vi.alerta ? 3 : vi && vi.v ? 2.2 : 1.5, fill: false, dashArray: vi && vi.alerta && !sel ? '6 4' : null } }).bindTooltip(esc(nomeTal(t)) + (vi && vi.v ? ` · NDVI ${VG.f2(vi.v.ndvi)}${vi.alerta ? ' · precisa de visita' : ''}` : ''), { sticky: true }).on('click', () => { SAT.tal = key(t.id); viewSatelite(); }); })).addTo(SAT.map);
    if (VG) { VG.montar($('#vg-sat'), SAT.faz, { agendar: true, max: 8 }); const fk = SAT.faz; VG.imagem(fk).then(img => { if (SAT.faz !== fk) return; SAT.vgImgDados = img; if (img && !SAT.modoEscolhido) SAT.modo = 'vigor'; desenharSat(); }); }
    if (!bb) { $('#sat-cenas').innerHTML = '<p class="muted">Esta fazenda não tem contorno de talhão. Adicione o contorno em Talhões → Adicionar talhões (KML).</p>'; return; }
    const alvo = SAT.tal && get('talhoes', SAT.tal);
    if (alvo && alvo.geometry) SAT.map.fitBounds(L.geoJSON(alvo.geometry).getBounds(), { maxZoom: 16 }); else SAT.map.fitBounds([[bb[1], bb[0]], [bb[3], bb[2]]], { maxZoom: 16 });
    const chave = bb.map(x => x.toFixed(3)).join(',');
    if (SAT.chave === chave) { desenharSat(); return; }
    SAT.chave = chave; SAT.cenas = []; SAT.cena = null;
    $('#sat-cenas').innerHTML = '<p class="muted">Buscando imagens…</p>';
    buscarCenas(bb).then(cs => { if (SAT.chave !== chave) return; SAT.cenas = cs; SAT.cena = cs.find(c => c.nuvem <= 10) || cs[0] || null; desenharSat(); })
      .catch(() => { if (SAT.chave === chave) { SAT.chave = ''; $('#sat-cenas').innerHTML = '<p class="muted">Não foi possível buscar as imagens agora. Verifique a internet e tente de novo.</p>'; } });
  }
  function desenharSat() {
    document.querySelectorAll('[data-sat-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.satModo === SAT.modo));
    $('#sat-cenas').innerHTML = SAT.cenas.length ? `<div class="cenas">${SAT.cenas.map(c => `<button class="cena" data-cena="${esc(c.id)}" aria-pressed="${SAT.cena && c.id === SAT.cena.id}"><b>${fmtDate(c.data)}</b><span class="pill ${c.nuvem <= 10 ? 'ok' : c.nuvem <= 25 ? 'warn' : 'bad'}">${c.nuvem}% nuvem</span></button>`).join('')}</div>` : '<p class="muted">Nenhuma imagem com pouca nuvem nos últimos 6 meses.</p>';
    if (SAT.lyr) { SAT.lyr.remove(); SAT.lyr = null; }
    const vgBtn = document.querySelector('[data-sat-modo="vigor"]'); if (vgBtn) vgBtn.hidden = !SAT.vgImgDados;
    if (SAT.modo === 'vigor' && !SAT.vgImgDados) SAT.modo = 'ndvi';
    $('.ndvi-leg').hidden = SAT.modo === 'cor';
    if (SAT.modo === 'vigor') {
      const img = SAT.vgImgDados;
      SAT.lyr = L.imageOverlay(img.url, img.bounds, { opacity: 0.92, className: 'vg-img' }).addTo(SAT.map);
      SAT.linhas && SAT.linhas.bringToFront();
      $('#sat-info').textContent = 'Vigor calculado na imagem de ' + fmtDate(img.data) + ' (Sentinel-2, 20 m por ponto). Cinza: nuvem ou sem dado. Para outra data, use NDVI ou Cor real.';
      return;
    }
    if (!SAT.cena) return;
    SAT.lyr = L.tileLayer(tileSat(SAT.cena.id, SAT.modo), { maxZoom: 18, maxNativeZoom: 15, opacity: 0.85, crossOrigin: true }).addTo(SAT.map);
    SAT.lyr.on('tileerror', () => { $('#sat-info').textContent = 'Algumas partes da imagem não carregaram. Tente outra data.'; });
    SAT.linhas && SAT.linhas.bringToFront();
    $('#sat-info').textContent = (SAT.modo === 'ndvi' ? 'NDVI' : 'Cor real') + ' de ' + fmtDate(SAT.cena.data) + ' · resolução de 10 m · ' + SAT.cena.nuvem + '% de nuvem na cena.';
  }

  // ---------- Contorno dos talhões: importar KML ou GeoJSON ----------
  function areaGeo(ring) {
    // área esférica aproximada em hectares (anel em [lng, lat])
    const R = 6378137, r = x => x * Math.PI / 180; let s = 0;
    for (let i = 0; i < ring.length - 1; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[i + 1]; s += r(x2 - x1) * (2 + Math.sin(r(y1)) + Math.sin(r(y2))); }
    return Math.abs(s * R * R / 2) / 10000;
  }
  function lerContornos(txt, nomeArq) {
    const out = [];
    if (/\.(geo)?json$/i.test(nomeArq) || txt.trim().startsWith('{')) {
      const gj = JSON.parse(txt), fs = gj.type === 'FeatureCollection' ? gj.features : gj.type === 'Feature' ? [gj] : [{ geometry: gj, properties: {} }];
      for (const f of fs) { const g = f.geometry; if (!g || !/Polygon/.test(g.type)) continue; const p = f.properties || {}; out.push({ nome: String(p.name || p.nome || p.NAME || p.Name || p.talhao || ''), geometry: g }); }
    } else {
      const doc = new DOMParser().parseFromString(txt, 'application/xml');
      for (const pm of doc.getElementsByTagName('Placemark')) {
        const nome = pm.getElementsByTagName('name')[0]?.textContent?.trim() || '';
        const polys = [...pm.getElementsByTagName('Polygon')].map(pg => { const ob = pg.getElementsByTagName('outerBoundaryIs')[0] || pg; const c = ob.getElementsByTagName('coordinates')[0]; return c ? [c.textContent.trim().split(/\s+/).map(s => s.split(',').slice(0, 2).map(Number)).filter(x => x.length === 2 && x.every(isFinite))] : null; }).filter(p => p && p[0].length >= 4);
        if (!polys.length) continue;
        out.push({ nome, geometry: polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys } });
      }
    }
    for (const c of out) { const rings = c.geometry.type === 'Polygon' ? [c.geometry.coordinates[0]] : c.geometry.coordinates.map(p => p[0]); c.area = Math.round(rings.reduce((a, r) => a + areaGeo(r), 0) * 100) / 100; }
    return out;
  }
  // Editar o contorno de um talhão já cadastrado (src/contorno.js): abre o mapa já no talhão
  function editarContorno(t) {
    if (!t || !window.Contorno) return;
    if (!podeEditar()) { toast('Seu acesso é só de consulta.'); return; }
    const ir = () => {
      S.sel = { produtor: t._prod, fazenda: t.fazenda_id, talhao: t.id }; drawSheet(); renderTree();
      if (!t.geometry) { const b = boundsOf(S.talPorFaz.get(key(t.fazenda_id)) || []); if (b) map.fitBounds(b, { padding: [40, 40], maxZoom: 17 }); }
      Contorno.editar(map, t, { aoSair: () => { drawLayers(); styleAll(); drawSheet(); } });
      drawLayers(); styleAll();
    };
    if (location.hash !== '#mapa') { location.hash = 'mapa'; setTimeout(ir, 250); } else ir();
  }
  // Juntar dois contornos num só (o talhão passa a ter mais de uma parte)
  function somarGeo(a, b) {
    const ps = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const t = ps(a).concat(ps(b));
    return t.length === 1 ? { type: 'Polygon', coordinates: t[0] } : { type: 'MultiPolygon', coordinates: t };
  }
  const areaGeom = g => { const ps = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; return Math.round(ps.reduce((a, p) => a + areaGeo(p[0]) - p.slice(1).reduce((b, r) => b + areaGeo(r), 0), 0) * 100) / 100; };
  // Adicionar talhões por arquivo KML/GeoJSON: nada do que já está cadastrado é apagado
  function importarContornos(fazId) {
    if (!podeEditar()) { toast('Seu acesso é só de consulta.'); return; }
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    const fz = S.data.fazendas.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const fsel = key(fazId || S.sel.fazenda || '');
    bg.innerHTML = `<div class="modal wide kml-mod" role="dialog" aria-modal="true" aria-labelledby="kml-t"><header><h2 id="kml-t">Adicionar talhões por arquivo (KML)</h2><button class="x" data-close aria-label="Fechar">×</button></header>
      <div class="kml-b"><p class="kml-aviso"><b>Os talhões já cadastrados continuam como estão.</b> Cada desenho do arquivo vira um talhão novo nesta fazenda. Se algum desenho tiver o mesmo nome de um talhão que já existe, você escolhe o que fazer com ele.</p>
        <div class="grid2" style="gap:12px"><label class="field"><span>Fazenda</span><select id="kml-faz">${fz.map(f => `<option value="${esc(f.id)}" ${key(f.id) === fsel ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>
        <label class="field"><span>Arquivo (.kml ou .geojson)</span><input type="file" id="kml-arq" accept=".kml,.geojson,.json,application/vnd.google-earth.kml+xml,application/geo+json"></label></div>
        <div class="kml-mapa" hidden><div id="kml-map"></div><div class="kml-leg"><span><i class="novo"></i>Do arquivo</span><span><i class="ja"></i>Já cadastrados</span></div></div>
        <div id="kml-prev"></div></div>
      <footer><span class="kml-resumo muted"></span><div class="right"><button class="btn" data-close>Cancelar</button><button class="btn primary" data-kml-ok disabled>Adicionar</button></div></footer></div>`;
    document.body.appendChild(bg);
    let lista = [], mm = null, lyJa = null, lyNovo = null;
    const OPC = { novo: 'Criar talhão novo', somar: 'Somar ao contorno de ', trocar: 'Substituir o contorno de ' };
    const mapa = () => {
      const box = $('.kml-mapa', bg); if (!window.L || !lista.length) { box.hidden = true; return; }
      box.hidden = false;
      if (!mm) {
        mm = L.map($('#kml-map', bg), { zoomControl: true, attributionControl: false, preferCanvas: true });
        L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(mm);
        lyJa = L.featureGroup().addTo(mm); lyNovo = L.featureGroup().addTo(mm);
      }
      lyJa.clearLayers(); lyNovo.clearLayers();
      for (const t of S.talPorFaz.get(key($('#kml-faz', bg).value)) || []) if (t.geometry) L.geoJSON(t.geometry, { style: { color: '#ffffff', weight: 1.5, fillColor: '#ffffff', fillOpacity: 0.12 }, interactive: false }).addTo(lyJa);
      lista.forEach(c => { if (!c.off) L.geoJSON(c.geometry, { style: { color: '#b1d243', weight: 2.5, fillColor: '#b1d243', fillOpacity: 0.35 } }).bindTooltip(esc(c.nome) + ' · ' + fmtHa(c.area) + ' ha', { sticky: true, className: 'lbl' }).addTo(lyNovo); });
      setTimeout(() => { mm.invalidateSize(); const b = lyNovo.getLayers().length ? lyNovo.getBounds() : lyJa.getLayers().length ? lyJa.getBounds() : null; if (b) mm.fitBounds(b.pad(0.25), { maxZoom: 17 }); }, 30);
    };
    const prev = () => {
      const fid = $('#kml-faz', bg).value, ts = S.talPorFaz.get(key(fid)) || [];
      for (const c of lista) { const n = c.nome.trim().toLowerCase(); c.alvo = ts.find(t => [t.nome, nomeTal(t)].some(x => String(x || '').trim().toLowerCase() === n)) || null; if (!c.alvo || !c.acao) c.acao = 'novo'; }
      $('#kml-prev', bg).innerHTML = lista.length ? `<div class="table-wrap"><table><thead><tr><th><input type="checkbox" data-kml-all ${lista.every(c => !c.off) ? 'checked' : ''} aria-label="Todos"></th><th>Nome do talhão</th><th class="r">Área (ha)</th><th>O que acontece</th></tr></thead><tbody>${lista.map((c, i) => `<tr class="${c.off ? 'off' : ''}"><td><input type="checkbox" data-kml="${i}" ${c.off ? '' : 'checked'}></td><td><input type="text" data-kml-nome="${i}" value="${esc(c.nome)}" aria-label="Nome do talhão" style="width:100%"></td><td class="r num">${fmtHa(c.area)}</td><td>${c.alvo ? `<select data-kml-acao="${i}" aria-label="O que fazer">${Object.entries(OPC).map(([k, l]) => `<option value="${k}" ${c.acao === k ? 'selected' : ''}>${esc(l + (k === 'novo' ? '' : c.alvo.nome))}</option>`).join('')}</select>${c.acao === 'novo' ? '<small class="kml-dup">Já existe um talhão com este nome. Os dois ficam cadastrados.</small>' : c.acao === 'somar' ? `<small class="kml-dup">O talhão fica com ${fmtHa(num(c.alvo.area_ha) + c.area)} ha.</small>` : ''}` : '<span class="pill ok">Cria talhão novo</span>'}</td></tr>`).join('')}</tbody></table></div>` : '';
      const on = lista.filter(c => !c.off), nn = on.filter(c => c.acao === 'novo').length;
      $('.kml-resumo', bg).textContent = on.length ? [nn ? nn + (nn > 1 ? ' talhões novos' : ' talhão novo') : '', on.length - nn ? (on.length - nn) + ' contorno(s) alterado(s)' : ''].filter(Boolean).join(' · ') + ' · ' + fmtHa(on.reduce((a, c) => a + c.area, 0)) + ' ha' : '';
      $('[data-kml-ok]', bg).disabled = !on.length;
      mapa();
    };
    bg.addEventListener('change', async e => {
      if (e.target.id === 'kml-arq') { const f = e.target.files[0]; if (!f) return; try { lista = lerContornos(await f.text(), f.name); if (!lista.length) toast('Nenhum polígono encontrado no arquivo.'); lista.forEach((c, i) => { if (!c.nome) c.nome = 'Talhão ' + (i + 1); }); } catch (err) { toast('Não consegui ler o arquivo. Confira se é KML ou GeoJSON.'); lista = []; } prev(); }
      if (e.target.id === 'kml-faz') prev();
      if (e.target.matches('[data-kml]')) { lista[e.target.dataset.kml].off = !e.target.checked; prev(); }
      if (e.target.matches('[data-kml-all]')) { lista.forEach(c => c.off = !e.target.checked); prev(); }
      if (e.target.matches('[data-kml-nome]')) { lista[e.target.dataset.kmlNome].nome = e.target.value.trim(); lista[e.target.dataset.kmlNome].acao = null; prev(); }
      if (e.target.matches('[data-kml-acao]')) { lista[e.target.dataset.kmlAcao].acao = e.target.value; prev(); }
    });
    const fechar = () => { if (mm) mm.remove(); bg.remove(); };
    bg.addEventListener('click', async e => {
      if (e.target === bg || e.target.closest('[data-close]')) return fechar();
      const ok = e.target.closest('[data-kml-ok]'); if (!ok) return;
      const fid = $('#kml-faz', bg).value, faz = get('fazendas', fid); let n = 0; const ids = [];
      ok.disabled = true;
      try {
        for (const c of lista.filter(x => !x.off)) {
          let rec;
          if (c.alvo && c.acao === 'trocar') rec = Object.assign({}, get('talhoes', c.alvo.id), { geometry: c.geometry, area_ha: c.area });
          else if (c.alvo && c.acao === 'somar') { const at = get('talhoes', c.alvo.id), g = somarGeo(at.geometry, c.geometry); rec = Object.assign({}, at, { geometry: g, area_ha: at.geometry ? Math.round((num(at.area_ha) + c.area) * 100) / 100 : c.area }); }
          else rec = { id: newId(), nome: c.nome || 'Talhão novo', fazenda_id: faz.id, area_ha: c.area, geometry: c.geometry };
          delete rec._prod; await Store.save('talhoes', rec); ids.push(rec.id); n++;
        }
        toast(n === 1 ? 'Pronto: 1 talhão adicionado.' : 'Pronto: ' + n + ' talhões adicionados.'); fechar();
        // mostra no mapa o que entrou
        location.hash = 'mapa';
        setTimeout(() => { if (ids.length === 1) selectTalhao(ids[0], true); else { S.sel = { produtor: faz.produtor_id, fazenda: faz.id, talhao: null }; afterSel(false); const b = boundsOf(ids.map(id => get('talhoes', id)).filter(Boolean)); if (b) map.fitBounds(b, { padding: [40, 40], maxZoom: 17 }); } }, 400);
      } catch (err) { ok.disabled = false; toast('Erro ao salvar: ' + (err.message || err)); }
    });
  }

  // ---------- Exportar ----------
  async function exportar() {
    const all = { gerado_em: new Date().toISOString() };
    for (const k of KINDS) all[k] = S.data[k].map(r => { const c = Object.assign({}, r); delete c._prod; return c; });
    const json = JSON.stringify(all);
    const name = 'inovaagro-dados-' + today() + '.json';
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data: json }); return; }
    } catch (e) { if (e && e.code) { toast('Download cancelado.'); return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click();
  }

  // ---------- Celular: localização, mapa offline e instalação ----------
  let gpsLayer = null, gpsWatch = null;
  function minhaLocalizacao() {
    if (!navigator.geolocation) { toast('Este aparelho não informa a localização.'); return; }
    if (gpsWatch != null) { navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; if (gpsLayer) map.removeLayer(gpsLayer); gpsLayer = null; toast('Localização desligada.'); return; }
    toast('Procurando sua localização…');
    let primeira = true;
    gpsWatch = navigator.geolocation.watchPosition(p => {
      const ll = [p.coords.latitude, p.coords.longitude];
      if (!gpsLayer) gpsLayer = L.layerGroup([L.circle(ll, { radius: p.coords.accuracy, color: '#3b8ee8', weight: 1, fillOpacity: 0.12 }), L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: '#3b8ee8', fillOpacity: 1 })]).addTo(map);
      else gpsLayer.eachLayer(l => { l.setLatLng(ll); if (l.setRadius && l instanceof L.Circle) l.setRadius(p.coords.accuracy); });
      if (primeira) { primeira = false; map.setView(ll, Math.max(map.getZoom(), 16)); const t = talhaoEm(ll); if (t) selectTalhao(t.id, false); }
    }, e => { toast(e.code === 1 ? 'Permita o acesso à localização nas configurações do celular.' : 'Não foi possível achar sua localização.'); gpsWatch = null; }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  }
  function talhaoEm(ll) {
    const [y, x] = ll;
    const dentro = ring => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    for (const t of S.data.talhoes) {
      const g = t.geometry; if (!g) continue;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      if (polys.some(pl => dentro(pl[0]))) return t;
    }
    return null;
  }
  // Baixa as imagens de satélite da área visível para usar sem internet (ficam no cache do app).
  async function baixarMapa() {
    if (!('caches' in window)) { toast('Este navegador não guarda mapas offline.'); return; }
    if (!navigator.onLine) { toast('Conecte na internet para baixar o mapa.'); return; }
    const b = map.getBounds(), z0 = Math.max(map.getZoom(), 10), urls = [];
    const tile = (lat, lng, z) => { const n = 2 ** z, x = Math.floor((lng + 180) / 360 * n), r = lat * Math.PI / 180; return [x, Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
    for (let z = z0; z <= Math.min(z0 + 4, 18); z++) {
      const [x1, y1] = tile(b.getNorth(), b.getWest(), z), [x2, y2] = tile(b.getSouth(), b.getEast(), z);
      if ((x2 - x1 + 1) * (y2 - y1 + 1) + urls.length > 3000) break;
      for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) urls.push(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`);
    }
    const cache = await caches.open('inovaagro-mapa');
    let feitos = 0, erros = 0;
    toast('Baixando mapa: 0 de ' + urls.length);
    for (let i = 0; i < urls.length; i += 8) {
      await Promise.all(urls.slice(i, i + 8).map(async u => {
        try { if (!(await cache.match(u))) { const r = await fetch(u, { mode: 'no-cors' }); await cache.put(u, r); } } catch (e) { erros++; }
        feitos++;
      }));
      toast('Baixando mapa: ' + feitos + ' de ' + urls.length);
    }
    toast(erros ? 'Mapa baixado com ' + erros + ' falhas. Tente de novo para completar.' : 'Mapa desta área salvo para usar sem internet.');
  }
  let pedidoInstalar = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; const b = $('#btn-instalar'); if (b) b.hidden = false; });
  window.addEventListener('appinstalled', () => { const b = $('#btn-instalar'); if (b) b.hidden = true; toast('App instalado.'); });
  const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!instalado() && /iphone|ipad|ipod/i.test(navigator.userAgent)) setTimeout(() => { const b = $('#btn-instalar'); if (b) b.hidden = false; }, 0);
  function instalarApp() {
    if (pedidoInstalar) { pedidoInstalar.prompt(); pedidoInstalar = null; return; }
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-label="Instalar o app"><header><h2>Instalar o INOVAAGRO no celular</h2></header><div style="padding:4px 18px;line-height:1.55">
      <p><b>iPhone (Safari):</b> toque no botão <b>Compartilhar</b> (quadrado com seta para cima), depois em <b>Adicionar à Tela de Início</b> e em <b>Adicionar</b>.</p>
      <p><b>Android (Chrome):</b> toque nos <b>três pontinhos</b> no canto de cima e em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).</p>
      <p class="muted">Depois de instalado, abra o app uma vez com internet para ele guardar os dados no celular.</p></div>
      <footer><div class="right"><button class="btn primary" type="button" data-fechar>Entendi</button></div></footer></div>`;
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-fechar]')) bg.remove(); });
    document.body.appendChild(bg);
  }

  // ---------- Diversos ----------
  let toastT;
  function toast(msg) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => el.remove(), 2800); }

  document.addEventListener('click', e => {
    const lg = e.target.closest('[data-leg]'); if (lg) { const n = lg.dataset.leg; if (S.ocultos.has(n)) S.ocultos.delete(n); else S.ocultos.add(n); styleAll(); drawLegend(); return; }
    if (e.target.closest('[data-kml]')) { importarContornos(S.sel.fazenda); return; }
    const ce = e.target.closest('[data-cfg-edit]'); if (ce) { const id = ce.dataset.cfgEdit; openForm('config', Object.assign({ id }, conf(id)), null, { fields: CFG_FIELDS[id] }); return; }
    const no = e.target.closest('[data-new-ord]'); if (no) { openForm('ordens', null, { status: 'Planejada', tipo: no.dataset.newOrd || undefined, data_prevista: today(), data_emissao: today(), vazao_l_ha: conf('preferencias').vazao_padrao ?? undefined, carencia_dias: conf('preferencias').carencia_padrao ?? undefined }); return; }
    const n = e.target.closest('[data-new]'); if (n) { openForm(n.dataset.new, null, n.dataset.new === 'monitoramentos' ? { data: today() } : n.dataset.new === 'ordens' ? { status: 'Planejada' } : {}); return; }
    const ed = e.target.closest('[data-edit]'); if (ed) { const [k, id] = ed.dataset.edit.split(':'); if (k === 'fin') { if (window.Financeiro) window.Financeiro.abrir(id); return; } if (k === 'agd') { if (window.Agenda) window.Agenda.abrir(id); return; } if (k === 'prop') { if (window.Propostas) window.Propostas.abrir(id); return; } if (k === 'tp') { if (window.Tempo) window.Tempo.abrir(id); return; } openForm(k, get(k, id)); return; }
    const mf = e.target.closest('[data-map-faz]'); if (mf) { e.stopPropagation(); location.hash = 'mapa'; setTimeout(() => selectFazenda(mf.dataset.mapFaz, true), 60); return; }
    const rf = e.target.closest('[data-rep-faz]'); if (rf) { const f = get('fazendas', rf.dataset.repFaz); R.prod = key(f?.produtor_id || ''); R.fazs = [key(rf.dataset.repFaz)]; location.hash = 'relatorios'; return; }
    const bs = e.target.closest('[data-base]'); if (bs) { setBase(bs.dataset.base, true); return; }
    const mm = e.target.closest('[data-mapa-mon]'); if (mm) { const m = get('monitoramentos', mm.dataset.mapaMon); document.querySelectorAll('.modal-bg').forEach(x => x.remove()); location.hash = 'mapa'; setTimeout(() => { $('#tg-pontos').checked = true; layerPts.addTo(map); const pts = (m.pontos || []).filter(p => p.lat != null); if (pts.length) map.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])).pad(0.6), { maxZoom: 17 }); if (m.talhao_id) { S.sel = { produtor: get('talhoes', m.talhao_id)?._prod, fazenda: get('talhoes', m.talhao_id)?.fazenda_id, talhao: m.talhao_id }; styleAll(); drawSheet(); renderTree(); } }, 150); return; }
    if (e.target.closest('#v-equipe')) acaoEquipe(e);
    if (e.target.closest('#nav-links a')) document.body.classList.remove('nav-open');
    const act = e.target.closest('[data-act]');
    if (act) {
      const t = get('talhoes', S.sel.talhao);
      switch (act.dataset.act) {
        case 'hist': historico(t); break;
        case 'ndvi': SAT.faz = key(t.fazenda_id); SAT.tal = key(t.id); location.hash = 'satelite'; break;
        case 'close': S.sel.talhao = null; drawSheet(); styleAll(); renderTree(); break;
        case 'edit-tal': openForm('talhoes', t); break;
        case 'contorno': editarContorno(t); break;
        case 'kml': if (window.Contorno) Contorno.baixarKml(t); break;
        case 'new-saf': openForm('safras', null, { talhao_id: t.id }); break;
        case 'new-mon': openForm('monitoramentos', null, { talhao_id: t.id, data: today() }); break;
        case 'new-ord': openForm('ordens', null, { fazenda_id: t.fazenda_id, talhao_ids: [t.id], status: 'Planejada', data_prevista: today() }); break;
        case 'fit-all': S.sel = { produtor: null, fazenda: null, talhao: null }; afterSel(false); { const b = boundsOf(S.data.talhoes); if (b) map.fitBounds(b, { padding: [20, 20] }); } break;
        case 'export': exportar(); break;
        case 'gps': minhaLocalizacao(); break;
        case 'baixar-mapa': baixarMapa(); break;
        case 'instalar': instalarApp(); break;
        case 'import': $('#imp-file').click(); break;
        case 'logout': sair(); break;
        case 'offline': abrirSemInternet().then(ok => ok ? boot() : toast('Ainda não há dados salvos neste aparelho. Entre uma vez com internet.')); break;
        case 'nav-open': document.body.classList.add('nav-open'); break;
        case 'nav-close': document.body.classList.remove('nav-open'); break;
        case 'copiar-sql': (navigator.clipboard ? navigator.clipboard.writeText(SQL_EQUIPE) : Promise.reject()).then(() => toast('Comando copiado. Agora cole no editor SQL do Supabase.'), () => { const ta = document.createElement('textarea'); ta.value = SQL_EQUIPE; ta.style.cssText = 'width:100%;height:240px'; act.after(ta); ta.select(); toast('Selecione o texto abaixo e copie com Ctrl+C.'); }); break;
      }
      return;
    }
    const tr = e.target.closest('#tree');
    if (tr) {
      const t = e.target.closest('[data-t]'); if (t) { selectTalhao(t.dataset.t, true); return; }
      const f = e.target.closest('summary[data-f]'); if (f) { setTimeout(() => selectFazenda(f.dataset.f, true), 0); return; }
      const p = e.target.closest('summary[data-p]'); if (p) { setTimeout(() => selectProdutor(p.dataset.p), 0); return; }
    }
  });
  document.addEventListener('change', e => { if (e.target.closest('#v-equipe')) acaoEquipe(e); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $('.modal-bg'); if (m) m.remove(); document.body.classList.remove('nav-open'); } });
  $('#q-mapa').addEventListener('input', renderTree);
  $('#nav-q').addEventListener('input', filtraNav);
  $('#nav-links').addEventListener('scroll', setaNav, { passive: true });
  window.addEventListener('resize', setaNav);
  $('#nav-mais').addEventListener('click', () => { const n = $('#nav-links'); n.scrollBy({ top: n.clientHeight * 0.7, behavior: 'smooth' }); });
  $('#nav-q').addEventListener('keydown', e => { if (e.key === 'Enter') { const a = [...$('#nav-links').querySelectorAll('a')].find(x => !x.hidden); if (a) { location.hash = a.dataset.nav; e.target.value = ''; filtraNav(); e.target.blur(); } } });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (window.Acab) window.Acab.buscar(); else { document.body.classList.add('nav-open'); $('#nav-q').focus(); } } });
  $('#color-by').addEventListener('change', e => { S.colorBy = e.target.value; S.ocultos.clear(); styleAll(); drawLegend(); renderTree(); if (map) drawLayers(); });
  window.addEventListener('hashchange', route);

  $('#login-form').addEventListener('submit', doLogin);
  $('#imp-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) importarArquivo(f); e.target.value = ''; });
  (async function start() {
    document.body.dataset.papel = S.papel;
    if (SB.on) {
      SB.init();
      const temCopia = !!(await Off.lerCopia());
      $('#login-offline').hidden = !temCopia;
      const user = await SB.session().catch(() => null);
      if (!user) {
        // Sem internet e com dados já salvos no aparelho: abre direto com a cópia local.
        if (temCopia && !navigator.onLine && await abrirSemInternet()) return boot();
        showLogin(temCopia && !navigator.onLine ? 'Sem internet.' : ''); return;
      }
      try { await SB.loadAll(); }
      catch (e) {
        if (Off.erroDeRede(e) && await abrirSemInternet()) return boot();
        showLogin('Não foi possível carregar os dados: ' + (e.message || e)); return;
      }
      const ok = await SB.cli.rpc('sou_membro');
      if (ok.error && Off.erroDeRede(ok.error)) { /* caiu a internet: segue com o que já carregou */ }
      else if (ok.error || !ok.data) { await Off.limpar().catch(() => {}); showLogin('O e-mail ' + SB.user.email + ' ainda não tem acesso ou está bloqueado. Peça ao administrador para liberar.'); $('#login-out').hidden = false; return; }
      carregarNomes().catch(() => {});
      try { const pp = await SB.meuPapel() || 'leitura'; setPapel(pp); try { localStorage.setItem('inovaagro.papel', pp); } catch (e) { } }
      catch (e) { if (Off.erroDeRede(e)) usarPapelSalvo(); else { S.equipePendente = true; setPapel('editor'); } } // sem internet / banco ainda sem a atualização de permissões
      if (!S.base.produtores.length) setTimeout(() => toast('Banco vazio. Use "Importar dados" para carregar o arquivo exportado.'), 800);
    }
    boot();
  })();
  async function boot() {
    await loadBase();
    for (const g of Object.keys(ORD_GRP)) VIEWS['ord-' + g] = () => viewOrdens('ord-' + g, g);
    for (const k of Object.keys(VIEWS)) if (!document.getElementById('v-' + k)) { const sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-' + k; sec.hidden = true; $('main').appendChild(sec); }
    S.version = 0;
    rebuild();
    renderNav();
    route();
    $('#loading').hidden = true;
    await Store.init();
    rebuild(); renderNav(); refresh();
    if (SB.on) sincronizar(false);
    document.dispatchEvent(new Event('inova:pronto'));
  }
  // Excluir pluviômetro: pergunta o que fazer com as chuvas registradas nele.
  function excluirPluv(p) {
    if (!p) return Promise.resolve(false);
    if (!podeEditar()) { toast('Você não tem permissão para excluir.'); return Promise.resolve(false); }
    const ch = S.data.chuvas.filter(c => key(c.pluviometro_id) === key(p.id));
    const n = ch.length, mm = ch.reduce((a, c) => a + num(c.mm), 0);
    return new Promise(res => {
      const bg = document.createElement('div'); bg.className = 'modal-bg pluv-del';
      bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="pdt"><header><h2 id="pdt">Excluir pluviômetro</h2><button class="icon-btn" data-x aria-label="Fechar">✕</button></header>
        <div class="pluv-del-b"><p>Excluir <b>${esc(p.nome || 'pluviômetro')}</b>${p.fazenda_id ? ' da fazenda ' + esc(nomeRef('fazendas', p.fazenda_id)) : ''}?</p>
        ${n ? `<p>Ele tem <b>${fmtInt(n)} chuva${n > 1 ? 's' : ''} registrada${n > 1 ? 's' : ''}</b> (${esc(String(Math.round(mm * 10) / 10).replace('.', ','))} mm no total). O que fazer com elas?</p>` : '<p>Ele não tem chuvas registradas.</p>'}</div>
        <footer class="pluv-del-f">${n ? `<button class="btn primary" data-op="manter">Excluir e manter as chuvas no histórico</button><button class="btn danger" data-op="tudo">Excluir junto as ${fmtInt(n)} chuvas</button>` : '<button class="btn danger" data-op="tudo">Excluir</button>'}<button class="btn ghost" data-x>Cancelar</button></footer></div>`;
      document.body.appendChild(bg);
      const fim = v => { bg.remove(); res(v); };
      bg.addEventListener('click', async e => {
        if (e.target === bg || e.target.closest('[data-x]')) return fim(false);
        const b = e.target.closest('[data-op]'); if (!b) return;
        bg.querySelectorAll('button').forEach(x => x.disabled = true);
        try {
          if (b.dataset.op === 'tudo') for (const c of ch) await Store.remove('chuvas', c.id);
          else for (const c of ch) if (!c.pluviometro_nome) await Store.save('chuvas', { ...c, pluviometro_nome: p.nome || '' });
          await Store.remove('pluviometros', p.id);
          toast(b.dataset.op === 'tudo' && n ? 'Pluviômetro e chuvas excluídos.' : n ? 'Pluviômetro excluído. As chuvas continuam no histórico.' : 'Pluviômetro excluído.');
          fim(true);
        } catch (err) { fim(false); }
      });
    });
  }
  // Nome do pluviômetro de uma chuva, mesmo depois de excluído
  const nomePluv = c => { const r = get('pluviometros', c.pluviometro_id); return r ? (r.nome || key(r.id)) : c.pluviometro_nome ? c.pluviometro_nome + ' (excluído)' : '—'; };
  // Ponte para o modo campo (src/campo.js)
  window.INOVA = { lerContornos, importarContornos, somarGeo, satTalhao: id => { const t = get('talhoes', id); if (!t) return; SAT.faz = key(t.fazenda_id); SAT.tal = key(t.id); if (location.hash === '#satelite') viewSatelite(); else location.hash = 'satelite'; }, updateBadges, climaFaz: id => { CL.faz = key(id); const v = $('#v-clima'); if (v && v.dataset.ready && !v.hidden) viewClima(); }, selectTalhao, selectFazenda, selectProdutor, previsao, atrasada, notificacoes, nomeDe, loadLib, imgDataUrl, custosOrdem, dataCusto, safraPorData, sugerirProdutos, insPorNome, conf, exportar, semaforo, fmtR, fmtHa0, diasDesde, num, safrasLista, ordemDaVisita, ehAdmin: () => S.papel === 'admin' || Store.mode !== 'supabase', COT, qtdCot, cotTal, cotFaz, excluirPluv, nomePluv, S, VIEWS, KINDS, FIELDS, NOME, ORD_TIPOS, Store, SB, Sync, Off, get, key, rebuild, refresh, route, openForm, toast, esc, fazIdsOrdem, fazNomesOrdem, ordNaFaz, fazInteira, fazMon, talsMon, monEm, nomeTalMon, areaMon, lugarMon, talDoPonto, fmtHa, fmtInt, fmtDate, today, newId, nomeTal, culturaAtual, sincronizar, podeEditar, PAPEIS, icon, centroFaz, sair: () => sair() };
})();
