// =========================================================
// Gestão de Resíduos — estrutura base (menu + páginas)
// O menu e o conteúdo de cada página vão sendo definidos
// passo a passo. Cada página tem por agora um esboço.
// =========================================================

const MENU = [
  { group: 'Geral' },
  { id: 'painel', icon: '📊', label: 'Painel' },

  { group: 'Operação' },
  { id: 'egar', icon: '📄', label: 'e-GAR' },
  { id: 'locais', icon: '📍', label: 'Locais (Estab. e Obras)' },

  { group: 'Financeiro' },
  { id: 'orcamento', icon: '💶', label: 'Orçamento e Custos' },

  { group: 'Entidades' },
  { id: 'transportadores', icon: '🚚', label: 'Transportadores' },
  { id: 'operadores', icon: '🏭', label: 'Operadores de Resíduos' },

  { group: 'Configuração' },
  { id: 'tabelas', icon: '📚', label: 'Tabelas (LER, Operações)' },
  { id: 'definicoes', icon: '⚙', label: 'Definições' },
];

// Esboço do que cada página vai ter (a afinar consigo)
const PAGES = {
  painel: {
    title: 'Painel',
    render: () => `
      <div class="kpis">
        ${kpi('e-GAR registadas', '—')}
        ${kpi('Resíduos encaminhados', '— t')}
        ${kpi('Orçamento disponível', '— €')}
        ${kpi('Locais ativos', '—')}
      </div>
      ${placeholder('Resumo geral', [
        'Toneladas por mês e por código LER',
        'Custos vs. orçamento por local',
        'e-GAR que precisam de ação',
      ])}`,
  },
  egar: {
    title: 'e-GAR',
    render: () => placeholder('Registo e controlo de e-GAR', [
      'Lista de e-GAR com estado (Emitida, Aceite, Concluída…)',
      'Local de origem, resíduo (LER), quantidade, operação',
      'Transportador e operador de destino',
    ]),
  },
  locais: {
    title: 'Locais (Estabelecimentos e Obras)',
    render: () => placeholder('Estabelecimentos próprios e instalações/obras de clientes', [
      'Código APA ou identificação do local, morada, distrito',
      'Tipo de origem (próprio, prestador de serviços, obra RCD)',
      'Estado ativo/inativo',
    ]),
  },
  orcamento: {
    title: 'Orçamento e Custos',
    render: () => placeholder('Budget de resíduos', [
      'Orçamento por local/projeto e por ano',
      'Custos (resíduos, transporte, contentores, meios de recolha) e ganhos',
      'Previsto vs. real e balanço',
    ]),
  },
  transportadores: {
    title: 'Transportadores',
    render: () => placeholder('Lista de transportadores', [
      'NIF, nome, código APA, país, alvará e validade',
    ]),
  },
  operadores: {
    title: 'Operadores de Resíduos',
    render: () => placeholder('Operadores de gestão de resíduos (destinatários)', [
      'Código APA, nome, NIF, distrito, contacto',
      'Códigos LER e operações que aceitam',
    ]),
  },
  tabelas: {
    title: 'Tabelas de Referência',
    render: () => placeholder('Tabelas oficiais', [
      'Lista Europeia de Resíduos (códigos LER)',
      'Operações de valorização (R) e eliminação (D)',
      'Estados da e-GAR',
    ]),
  },
  definicoes: {
    title: 'Definições',
    render: () => placeholder('Dados da organização', [
      'NIF/NIPC, nome, morada, tipo de produtor',
      'Ano de referência',
      'Cópia de segurança dos dados',
    ]),
  },
};

// ---------- Componentes simples ----------
function kpi(label, value) {
  return `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div></div>`;
}

function placeholder(title, items) {
  return `
    <div class="placeholder">
      <div class="tag">Por definir</div>
      <h2>${title}</h2>
      <p>Esta área vai ser construída num próximo passo. Ideia inicial:</p>
      <ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>
    </div>`;
}

// ---------- Menu e navegação ----------
function buildMenu() {
  const nav = document.getElementById('menu');
  nav.innerHTML = MENU.map(item =>
    item.group
      ? `<div class="menu-group">${item.group}</div>`
      : `<a href="#/${item.id}" data-id="${item.id}"><span class="icon">${item.icon}</span>${item.label}</a>`
  ).join('');
}

function route() {
  const id = (location.hash.replace('#/', '') || 'painel');
  const page = PAGES[id] || PAGES.painel;
  document.getElementById('pageTitle').textContent = page.title;
  document.getElementById('content').innerHTML = page.render();
  document.querySelectorAll('.menu a').forEach(a =>
    a.classList.toggle('active', a.dataset.id === id)
  );
  document.getElementById('sidebar').classList.remove('open');
}

document.getElementById('menuToggle').addEventListener('click', () =>
  document.getElementById('sidebar').classList.toggle('open')
);

// ---------- Supabase e login ----------
const cfg = window.APP_CONFIG || {};
const configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

// Sessão atual: utilizador e se está autorizado a usar a app
const SESSAO = { user: null, autorizado: false };

async function verificarAutorizacao(user) {
  const { data } = await db.from('autorizados').select('user_id').eq('user_id', user.id).maybeSingle();
  SESSAO.autorizado = !!data;
}

function desenharUtilizador() {
  const box = document.getElementById('userBox');
  if (!SESSAO.user) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="user-linha"><span id="userEmail"></span><button class="link-btn" id="logoutBtn">Sair</button></div>`;
  document.getElementById('userEmail').textContent = SESSAO.user.email;
  document.getElementById('logoutBtn').onclick = () => db.auth.signOut();
}

async function showApp(user) {
  document.getElementById('login').hidden = true;
  document.getElementById('appLayout').hidden = false;
  const notice = document.getElementById('notice');

  if (user && SESSAO.user?.id !== user.id) {
    SESSAO.user = user;
    await verificarAutorizacao(user);
  }
  desenharUtilizador();

  if (user && !SESSAO.autorizado) {
    // Conta sem autorização: não mostra dados
    notice.hidden = false;
    notice.textContent = 'Esta conta não tem acesso à plataforma.';
    document.getElementById('menu').hidden = true;
    document.getElementById('pageTitle').textContent = 'Sem acesso';
    document.getElementById('content').innerHTML = '';
    return;
  }
  if (user) notice.hidden = true;
  document.getElementById('menu').hidden = false;
  route();
}

function showLogin() {
  Object.assign(SESSAO, { user: null, autorizado: false });
  document.getElementById('appLayout').hidden = true;
  document.getElementById('login').hidden = false;
}

document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  const err = document.getElementById('loginError');
  err.textContent = '';
  btn.disabled = true;
  const { error } = await db.auth.signInWithPassword({
    email: document.getElementById('loginEmail').value.trim(),
    password: document.getElementById('loginPassword').value,
  });
  btn.disabled = false;
  if (error) err.textContent = 'Email ou palavra-passe incorretos.';
});

async function start() {
  buildMenu();
  window.addEventListener('hashchange', route);

  if (!configured) {
    // Ainda sem ligação ao Supabase: mostra a app em modo de pré-visualização
    const n = document.getElementById('notice');
    n.hidden = false;
    n.textContent = 'Modo de pré-visualização: a ligação ao Supabase ainda não está configurada (js/config.js). Os dados não são guardados.';
    showApp(null);
    return;
  }

  // Dispara logo com a sessão atual (INITIAL_SESSION) e depois em cada login/logout
  db.auth.onAuthStateChange((_event, session) => {
    // setTimeout evita chamar o Supabase dentro do próprio evento de autenticação
    setTimeout(() => (session ? showApp(session.user) : showLogin()), 0);
  });
}

start();
