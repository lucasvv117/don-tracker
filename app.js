// ===== Associations =====
const ORGS = [
  {
    id: 'arc',
    name: 'Fondation ARC pour la recherche sur le cancer',
    short: 'ARC',
    logo: 'logos/arc.png',
    url: 'https://www.fondation-arc.org',
    theme: 'Santé & recherche',
  },
  {
    id: 'restos',
    name: 'Les Restos du Cœur',
    short: 'Restos du Cœur',
    logo: 'logos/restos-du-coeur.png',
    url: 'https://www.restosducoeur.org',
    theme: 'Pauvreté & solidarité',
  },
  {
    id: 'logement',
    name: 'Fondation pour le Logement',
    short: 'Fondation Logement',
    logo: 'logos/fondation-logement.png',
    url: 'https://www.fondationpourlelogement.org',
    theme: 'Logement & précarité',
  },
  {
    id: 'bloom',
    name: 'BLOOM',
    short: 'BLOOM',
    logo: 'logos/bloom.png',
    url: 'https://bloomassociation.org',
    theme: 'Environnement & océans',
  },
];

const THEME_COLORS = {
  'Santé & recherche': '#e0457b',
  'Pauvreté & solidarité': '#f5a623',
  'Logement & précarité': '#e2543e',
  'Environnement & océans': '#2a9d8f',
};

// ===== Stockage (localStorage) =====
const KEY = 'mes-dons-data-v1';

function loadDons() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  // Données de démo au premier lancement
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const prev = new Date(today.getFullYear(), today.getMonth() - 1, 15);
  return [
    { id: crypto.randomUUID(), orgId: 'arc', amount: 30, date: iso(today), type: 'mensuel', note: 'Don mensuel' },
    { id: crypto.randomUUID(), orgId: 'restos', amount: 50, date: iso(today), type: 'ponctuel', note: '' },
    { id: crypto.randomUUID(), orgId: 'logement', amount: 20, date: iso(today), type: 'mensuel', note: '' },
    { id: crypto.randomUUID(), orgId: 'bloom', amount: 15, date: iso(prev), type: 'mensuel', note: '' },
  ];
}

function saveDons(dons) {
  localStorage.setItem(KEY, JSON.stringify(dons));
}

let dons = loadDons();

const orgById = (id) => ORGS.find((o) => o.id === id);
const eur = (n) =>
  n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

// ===== Rendu =====
function render() {
  renderKpis();
  renderBarChart();
  renderDonut();
  renderOrgs();
  renderList();
}

function renderKpis() {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth();
  const monthTotal = dons
    .filter((d) => { const dt = new Date(d.date); return dt.getFullYear() === y && dt.getMonth() === m; })
    .reduce((s, d) => s + d.amount, 0);
  const yearTotal = dons
    .filter((d) => new Date(d.date).getFullYear() === y)
    .reduce((s, d) => s + d.amount, 0);
  const total = dons.reduce((s, d) => s + d.amount, 0);
  document.getElementById('kpi-month').textContent = eur(monthTotal);
  document.getElementById('kpi-year').textContent = eur(yearTotal);
  document.getElementById('kpi-total').textContent = eur(total);
  document.getElementById('kpi-count').textContent = dons.length;
}

function renderBarChart() {
  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      label: d.toLocaleDateString('fr-FR', { month: 'short' }),
      y: d.getFullYear(), m: d.getMonth(),
    });
  }
  const totals = months.map((mo) =>
    dons.filter((d) => {
      const dt = new Date(d.date);
      return dt.getFullYear() === mo.y && dt.getMonth() === mo.m;
    }).reduce((s, d) => s + d.amount, 0)
  );
  const max = Math.max(...totals, 1);
  const el = document.getElementById('barchart');
  el.innerHTML = months.map((mo, i) => `
    <div class="bar-col" title="${eur(totals[i])}">
      <span class="bar-val">${totals[i] > 0 ? eur(totals[i]) : ''}</span>
      <div class="bar" style="height:${(totals[i] / max) * 150}px"></div>
      <span class="bar-label">${mo.label}</span>
    </div>`).join('');
}

function renderDonut() {
  const byTheme = {};
  for (const d of dons) {
    const t = orgById(d.orgId).theme;
    byTheme[t] = (byTheme[t] || 0) + d.amount;
  }
  const total = Object.values(byTheme).reduce((s, v) => s + v, 0);
  const svg = document.getElementById('donut');
  const legend = document.getElementById('theme-legend');
  if (total === 0) {
    svg.innerHTML = '';
    legend.innerHTML = '<li>Aucun don</li>';
    return;
  }
  const R = 15.915; // circonférence = 100
  let offset = 25; // démarre en haut
  svg.innerHTML = Object.entries(byTheme).map(([theme, val]) => {
    const pct = (val / total) * 100;
    const c = THEME_COLORS[theme] || '#999';
    const circle = `<circle cx="21" cy="21" r="${R}" stroke="${c}"
      stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"></circle>`;
    offset -= pct;
    return circle;
  }).join('');
  legend.innerHTML = Object.entries(byTheme)
    .sort((a, b) => b[1] - a[1])
    .map(([theme, val]) => {
      const pct = Math.round((val / total) * 100);
      return `<li><span class="dot" style="background:${THEME_COLORS[theme]}"></span>${theme}
        <strong>${eur(val)}</strong><span class="pct">${pct} %</span></li>`;
    }).join('');
}

function renderOrgs() {
  const el = document.getElementById('orgs');
  el.innerHTML = ORGS.map((o) => {
    const total = dons.filter((d) => d.orgId === o.id).reduce((s, d) => s + d.amount, 0);
    const count = dons.filter((d) => d.orgId === o.id).length;
    return `
      <div class="org-card">
        <img src="${o.logo}" alt="Logo ${o.short}" />
        <span class="org-name">${o.name}</span>
        <span class="org-theme" style="background:${THEME_COLORS[o.theme]}">${o.theme}</span>
        <span class="org-total">${eur(total)}</span>
        <span style="font-size:.8rem;color:#6b7280">${count} don${count > 1 ? 's' : ''}</span>
        <a href="${o.url}" target="_blank" rel="noopener">Visiter le site ↗</a>
      </div>`;
  }).join('');
}

function renderList() {
  const tbody = document.getElementById('don-list');
  const sorted = [...dons].sort((a, b) => b.date.localeCompare(a.date));
  tbody.innerHTML = sorted.map((d) => {
    const o = orgById(d.orgId);
    return `
      <tr>
        <td>${fmtDate(d.date)}</td>
        <td><span class="asso-cell"><img src="${o.logo}" alt="" /> ${o.short}</span></td>
        <td><strong>${eur(d.amount)}</strong></td>
        <td><span class="badge ${d.type}">${d.type === 'mensuel' ? 'Mensuel' : 'Ponctuel'}</span></td>
        <td><span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:${THEME_COLORS[o.theme]}"></span>${o.theme}</td>
        <td>${d.note || '—'}</td>
        <td><button class="del-btn" data-id="${d.id}" title="Supprimer">🗑️</button></td>
      </tr>`;
  }).join('');
  document.getElementById('empty-msg').style.display = dons.length ? 'none' : 'block';

  tbody.querySelectorAll('.del-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      dons = dons.filter((d) => d.id !== btn.dataset.id);
      saveDons(dons);
      render();
    })
  );
}

// ===== Formulaire =====
function initForm() {
  const select = document.getElementById('f-org');
  select.innerHTML = ORGS.map((o) => `<option value="${o.id}">${o.name}</option>`).join('');
  document.getElementById('f-date').value = new Date().toISOString().slice(0, 10);

  document.getElementById('don-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('f-amount').value);
    if (!amount || amount <= 0) return;
    dons.push({
      id: crypto.randomUUID(),
      orgId: document.getElementById('f-org').value,
      amount,
      date: document.getElementById('f-date').value,
      type: document.getElementById('f-type').value,
      note: document.getElementById('f-note').value.trim(),
    });
    saveDons(dons);
    e.target.reset();
    document.getElementById('f-date').value = new Date().toISOString().slice(0, 10);
    render();
  });
}

initForm();
render();
