const KEY = 'darwin_atlas_usability_v2';

const SPECIMENS = [
  { id: 'caliper', icon: '📐', name: 'Calibro di Darwin', desc: 'Prima competenza chiusa in Ragione.' },
  { id: 'prism', icon: '🎨', name: 'Prisma Estetico', desc: 'Prima competenza chiusa in Creatività.' },
  { id: 'bridge', icon: '🧬', name: 'Ponte delle Sinapsi', desc: 'Prima ibridazione tra Ragione e Creatività.' }
];

const NODE_ART = { ing: '⚙️', data: '📊', cucina: '🍲', gotico: '🕯️', ux: '✨', sub: '🌿' };

const defaultState = {
  theme: 'sun',
  mascot: '🔭',
  dyslexia: false,
  autoCloseMenu: true,
  showSubnodes: true,
  xp: 0,
  resumeNote: 'Chiudere i 3 bug di CineBiblioTracker v1.0',
  unlockedSpecimens: [],
  log: ['Atlante pronto per il test d’uso.'],
  nodes: [
    { id: 'ing', title: 'Ingegneria & Controlli', hemi: 'reason', vibe: 'focus', art: 'ing', energy: 'attivo', parentId: null, nextStep: '1 schema + 1 esempio numerico', x: 470, y: 270, ideas: [{ id: 'r1', text: 'Mappare i prossimi 2 appelli', done: false }, { id: 'r2', text: 'Scheda concettuale esame attivo', done: false }] },
    { id: 'data', title: 'Dati & Portfolio', hemi: 'reason', vibe: '10m', art: 'data', energy: 'scintilla', parentId: null, nextStep: 'Scrivere README essenziale con 2 screenshot', x: 430, y: 610, ideas: [{ id: 'r3', text: 'README essenziale CineBiblioTracker', done: false }] },
    { id: 'bimby_sub', title: 'Bimby & Soffritti', hemi: 'creative', vibe: '10m', art: 'sub', energy: 'attivo', parentId: 'cucina', nextStep: 'Porzionare base per 3 giorni', x: 1350, y: 210, ideas: [] },
    { id: 'cucina', title: 'Cucina & Bimby', hemi: 'creative', vibe: 'relax', art: 'cucina', energy: 'attivo', parentId: null, nextStep: 'Cena veloce con 3 ingredienti', x: 1110, y: 310, ideas: [{ id: 'c1', text: '3 ingredienti del frigo', done: true }, { id: 'c2', text: 'Torta cacao variante', done: false }] },
    { id: 'gotico', title: 'Gotico & Cinema', hemi: 'creative', vibe: 'relax', art: 'gotico', energy: 'scintilla', parentId: null, nextStep: 'Confronto libro vs adattamento', x: 1120, y: 620, ideas: [{ id: 'c3', text: 'Scheda su CineBiblioTracker', done: false }] },
    { id: 'ux', title: 'UX / UI & Grafica', hemi: 'creative', vibe: 'focus', art: 'ux', energy: 'attivo', parentId: null, nextStep: 'Controllare contrasto su modal', x: 1330, y: 780, ideas: [{ id: 'c4', text: 'Gerarchia visiva', done: true }, { id: 'c5', text: 'Contrasto & leggibilità', done: true }] }
  ],
  edges: [
    { from: 'ing', to: 'data' },
    { from: 'cucina', to: 'bimby_sub' },
    { from: 'cucina', to: 'gotico' },
    { from: 'gotico', to: 'ux' },
    { from: 'ing', to: 'ux' }
  ]
};

function normalizeState(raw) {
  const base = structuredClone(defaultState);
  if (!raw || typeof raw !== 'object') return base;
  const merged = { ...base, ...raw };
  merged.nodes = Array.isArray(raw.nodes) && raw.nodes.length ? raw.nodes.map((n, i) => ({
    id: String(n.id || `n_${i}`),
    title: String(n.title || 'Nodo'),
    hemi: n.hemi === 'reason' ? 'reason' : 'creative',
    vibe: ['10m', 'focus', 'relax'].includes(n.vibe) ? n.vibe : '10m',
    art: n.art || (n.hemi === 'reason' ? 'ing' : 'ux'),
    energy: ['attivo', 'scintilla', 'riposo'].includes(n.energy) ? n.energy : 'scintilla',
    parentId: n.parentId || null,
    nextStep: String(n.nextStep || ''),
    x: Number.isFinite(Number(n.x)) ? Number(n.x) : (n.hemi === 'reason' ? 450 : 1120),
    y: Number.isFinite(Number(n.y)) ? Number(n.y) : 260 + (i % 3) * 220,
    ideas: Array.isArray(n.ideas) ? n.ideas.map((it, j) => ({
      id: String(it.id || `i_${i}_${j}`),
      text: String(it.text || ''),
      done: Boolean(it.done)
    })) : []
  })) : base.nodes;
  const validIds = new Set(merged.nodes.map((n) => n.id));
  merged.edges = Array.isArray(raw.edges)
    ? raw.edges.filter((e) => e && validIds.has(e.from) && validIds.has(e.to) && e.from !== e.to)
    : [];
  merged.unlockedSpecimens = Array.isArray(raw.unlockedSpecimens) ? raw.unlockedSpecimens : [];
  merged.log = Array.isArray(raw.log) ? raw.log : [];
  merged.autoCloseMenu = raw.autoCloseMenu !== false;
  merged.showSubnodes = raw.showSubnodes !== false;
  merged.xp = Number.isFinite(Number(raw.xp)) ? Number(raw.xp) : 0;
  return merged;
}

let state = normalizeState(JSON.parse(localStorage.getItem(KEY) || 'null'));
let activeNodeId = null;
let connectMode = false, connectFrom = null;
let unlinkMode = false, unlinkFrom = null;
let currentTempt = null;
let viewMode = 'map', activeTag = 'all', activeVibe = 'all', carIndex = 0;
let panX = 0, panY = 0, scale = 0.72, isPanning = false, panStartX = 0, panStartY = 0;
let toastTimer = null;

const wrap = document.getElementById('canvas-wrap');
const viewport = document.getElementById('viewport');
const svg = document.getElementById('edges');
const nodesLayer = document.getElementById('nodes-layer');
const menuPanel = document.getElementById('menu-panel');
const connectBtn = document.getElementById('btn-connect');
const unlinkBtn = document.getElementById('btn-unlink');
const autoCloseBtn = document.getElementById('btn-autoclose-menu');

function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

function showToast(msg) {
  let el = document.getElementById('atlas-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'atlas-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function applyTransform() {
  viewport.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  document.getElementById('zoom-label').textContent = `${Math.round(scale * 100)}%`;
}

function visibleNodes() {
  return state.showSubnodes === false ? state.nodes.filter((n) => !n.parentId) : state.nodes;
}

function getEvoFigure(pct) { return pct >= 100 ? '🧍' : pct >= 60 ? '🚶' : pct >= 25 ? '🌱' : '🥚'; }

function getStageLabel(node) {
  const ideas = node.ideas || [];
  if (!ideas.length) return '🥚 Fase embrionale';
  const done = ideas.filter((i) => i.done).length;
  const pct = Math.round((done / ideas.length) * 100);
  if (pct === 100) return '🧍 Homo Erectus · 100%';
  if (pct >= 50) return `🚶 Homo Habilis · ${pct}%`;
  return `🌱 Mutazione · ${pct}%`;
}

function updateProgress() {
  const calc = (hemi) => {
    const list = state.nodes.filter((n) => n.hemi === hemi);
    const total = list.reduce((a, n) => a + (n.ideas || []).length, 0);
    const done = list.reduce((a, n) => a + (n.ideas || []).filter((i) => i.done).length, 0);
    return total ? Math.round((done / total) * 100) : 0;
  };
  const rPct = calc('reason'), cPct = calc('creative');
  document.getElementById('pct-reason').textContent = `${rPct}%`;
  document.getElementById('pct-creative').textContent = `${cPct}%`;
  document.getElementById('fig-reason').textContent = getEvoFigure(rPct);
  document.getElementById('fig-creative').textContent = getEvoFigure(cPct);
  document.getElementById('bar-reason').setAttribute('width', String((rPct / 100) * 170));
  document.getElementById('bar-creative').setAttribute('width', String((cPct / 100) * 170));
  document.getElementById('species-status').textContent = `🧬 Lv.${Math.floor(state.xp / 50) + 1} · ${state.xp} XP`;
  document.getElementById('specimen-count').textContent = state.unlockedSpecimens.length;
}

function syncMenuAutoCloseUi() {
  const on = Boolean(state.autoCloseMenu);
  autoCloseBtn.textContent = on ? 'Auto-chiudi menu: ON' : 'Auto-chiudi menu: OFF';
  autoCloseBtn.setAttribute('aria-pressed', String(on));
}

function applyPrefs() {
  const theme = state.theme || 'sun';
  const isConst = theme === 'constellation';
  document.body.dataset.theme = theme;
  document.getElementById('theme-select').value = theme;

  document.getElementById('mascot-group').hidden = !isConst;
  document.getElementById('mascot-badge').hidden = !isConst;
  document.getElementById('mascot-select').value = state.mascot || '🔭';
  document.getElementById('mascot-icon').textContent = state.mascot || '🔭';

  document.body.classList.toggle('dyslexia', Boolean(state.dyslexia));
  document.getElementById('btn-dyslexia').setAttribute('aria-pressed', String(Boolean(state.dyslexia)));

  syncMenuAutoCloseUi();

  const subOn = state.showSubnodes !== false;
  const subBtn = document.getElementById('btn-toggle-subs');
  subBtn.textContent = subOn ? '🌿 Sottonodi: ON' : '🌿 Sottonodi: OFF';
  subBtn.setAttribute('aria-pressed', String(subOn));

  document.getElementById('resume-input').value = state.resumeNote || '';
  updateProgress();
}

function resetLinkModes() {
  connectMode = false; connectFrom = null;
  unlinkMode = false; unlinkFrom = null;
  connectBtn.classList.remove('connecting');
  connectBtn.textContent = '🔗 Ibrida';
  unlinkBtn.classList.remove('unlinking');
  unlinkBtn.textContent = '✂️ Scollega';
}

function getHybridIds() {
  const ids = new Set();
  state.edges.forEach((e) => {
    const a = state.nodes.find((n) => n.id === e.from), b = state.nodes.find((n) => n.id === e.to);
    if (a && b && a.hemi !== b.hemi) { ids.add(a.id); ids.add(b.id); }
  });
  return ids;
}

function getFilteredNodes(includeVibe = false) {
  const q = (document.getElementById('map-query').value || '').trim().toLowerCase();
  const hybrids = getHybridIds();
  return visibleNodes().filter((n) => {
    if (includeVibe && activeVibe !== 'all' && n.vibe !== activeVibe) return false;
    if (activeTag === 'reason' || activeTag === 'creative') { if (n.hemi !== activeTag) return false; }
    else if (activeTag === 'attivo' || activeTag === 'scintilla') { if (n.energy !== activeTag) return false; }
    else if (activeTag === 'ibridi') { if (!hybrids.has(n.id)) return false; }
    else if (activeTag === 'da-testare') { if (!(n.ideas || []).some((i) => !i.done)) return false; }
    if (!q) return true;
    return n.title.toLowerCase().includes(q)
      || (n.nextStep || '').toLowerCase().includes(q)
      || (n.ideas || []).some((i) => i.text.toLowerCase().includes(q));
  });
}

function renderEdges() {
  const vis = visibleNodes(), visIds = new Set(vis.map((n) => n.id));
  let html = '';
  state.edges.forEach((e) => {
    if (!visIds.has(e.from) || !visIds.has(e.to)) return;
    const a = vis.find((n) => n.id === e.from), b = vis.find((n) => n.id === e.to);
    if (!a || !b) return;
    const cross = a.hemi !== b.hemi;
    const x1 = a.x + 114, y1 = a.y + 42, x2 = b.x + 114, y2 = b.y + 42, mx = (x1 + x2) / 2;
    html += `<path data-from="${e.from}" data-to="${e.to}" d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none"
      stroke="${cross ? '#f59e0b' : a.hemi === 'reason' ? '#2563eb88' : '#db277788'}"
      stroke-width="${cross ? '2.5' : '2'}" stroke-dasharray="${cross ? '7 6' : 'none'}" />`;
  });
  svg.innerHTML = html;
}

function applyMapQuery() {
  const q = (document.getElementById('map-query').value || '').trim().toLowerCase();
  const hasFilter = Boolean(q) || activeTag !== 'all';
  const vis = visibleNodes();
  const matched = new Set(getFilteredNodes(false).map((n) => n.id));

  nodesLayer.querySelectorAll('.node').forEach((el, i) => {
    const n = vis[i]; if (!n) return;
    const hit = !hasFilter || matched.has(n.id);
    el.classList.toggle('dimmed', !hit);
    el.classList.toggle('match-highlight', hasFilter && hit);
  });

  svg.querySelectorAll('path').forEach((p) => {
    const ok = !hasFilter || matched.has(p.dataset.from) || matched.has(p.dataset.to);
    p.classList.toggle('edge-bridge', hasFilter && ok);
    p.style.opacity = ok ? '1' : '0.16';
  });
}

function removeEdgeBetween(aId, bId) {
  const before = state.edges.length;
  state.edges = state.edges.filter(
    (e) => !((e.from === aId && e.to === bId) || (e.from === bId && e.to === aId))
  );
  if (state.edges.length === before) {
    showToast('Nessun collegamento tra questi due nodi.');
    return;
  }
  save();
  render();
  if (activeNodeId) renderNodeEdges(activeNodeId);
  showToast('Collegamento rimosso.');
}

function renderNodeEdges(nodeId) {
  const box = document.getElementById('edge-list');
  const connected = state.edges.filter((e) => e.from === nodeId || e.to === nodeId);
  if (!connected.length) {
    box.innerHTML = '<small style="opacity:0.7">Nessun collegamento attivo.</small>';
    return;
  }
  box.innerHTML = '';
  connected.forEach((e) => {
    const otherId = e.from === nodeId ? e.to : e.from;
    const other = state.nodes.find((n) => n.id === otherId);
    const row = document.createElement('div');
    row.className = 'chip';
    row.innerHTML = `<span>↔ ${other ? other.title : otherId}</span><button type="button" class="danger">✕</button>`;
    row.querySelector('button').onclick = () => removeEdgeBetween(nodeId, otherId);
    box.appendChild(row);
  });
}

function render() {
  nodesLayer.innerHTML = '';
  const vis = visibleNodes();
  vis.forEach((node) => {
    const el = document.createElement('div');
    el.className = `node hemi-${node.hemi}${node.parentId ? ' sub-node' : ''}`;
    if (connectFrom === node.id) el.classList.add('connect-source');
    if (unlinkFrom === node.id) el.classList.add('unlink-source');
    el.style.left = `${node.x}px`; el.style.top = `${node.y}px`;
    const done = (node.ideas || []).filter((i) => i.done).length, total = (node.ideas || []).length;
    el.innerHTML = `
      <div class="node-top">
        <div class="node-art">${NODE_ART[node.art] || (node.hemi === 'reason' ? '🧠' : '🎨')}</div>
        <div><div class="node-title">${node.title}</div><div class="node-sub">${node.hemi === 'reason' ? 'Ragione' : 'Creatività'} · ${node.energy}</div></div>
      </div>
      <div class="node-foot"><span>${done}/${total} prove</span><span>Apri</span></div>
    `;

    let dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
    el.onmousedown = (ev) => {
      if (ev.button !== 0 || connectMode || unlinkMode) return;
      ev.stopPropagation(); dragging = true; moved = false; sx = ev.clientX; sy = ev.clientY; ox = node.x; oy = node.y;
      document.onmousemove = (mv) => {
        if (!dragging) return;
        const dx = (mv.clientX - sx) / scale, dy = (mv.clientY - sy) / scale;
        if (Math.hypot(dx, dy) > 4) moved = true;
        node.x = ox + dx; node.y = oy + dy;
        el.style.left = `${node.x}px`; el.style.top = `${node.y}px`;
        renderEdges();
      };
      document.onmouseup = () => { dragging = false; document.onmousemove = null; document.onmouseup = null; if (moved) save(); };
    };

    el.onclick = (ev) => {
      ev.stopPropagation(); if (moved) return;
      if (connectMode) {
        if (!connectFrom) { connectFrom = node.id; showToast('Seleziona il secondo nodo.'); render(); }
        else if (connectFrom !== node.id) {
          const exists = state.edges.some((e) => (e.from === connectFrom && e.to === node.id) || (e.from === node.id && e.to === connectFrom));
          if (!exists) {
            state.edges.push({ from: connectFrom, to: node.id });
            const a = state.nodes.find((n) => n.id === connectFrom), b = state.nodes.find((n) => n.id === node.id);
            if (a && b && a.hemi !== b.hemi && !state.unlockedSpecimens.includes('bridge')) state.unlockedSpecimens.push('bridge');
            state.log.unshift(`Collegati "${a?.title}" e "${b?.title}".`);
            showToast('Collegamento creato.');
          }
          resetLinkModes(); save(); render(); updateProgress();
        }
        return;
      }
      if (unlinkMode) {
        if (!unlinkFrom) { unlinkFrom = node.id; showToast('Seleziona il nodo collegato da rimuovere.'); render(); }
        else if (unlinkFrom !== node.id) {
          removeEdgeBetween(unlinkFrom, node.id);
          resetLinkModes(); render();
        }
        return;
      }
      openNodeModal(node.id);
    };
    nodesLayer.appendChild(el);
  });

  renderEdges();
  applyMapQuery();
  if (viewMode === 'carousel') renderCarousel();
}

function renderCarousel() {
  const list = getFilteredNodes(true);
  const stage = document.getElementById('car-stage');
  const counter = document.getElementById('car-counter');
  if (!list.length) {
    stage.innerHTML = '<div class="car-card active">Nessun nodo con questo filtro.</div>';
    counter.textContent = '0 / 0'; return;
  }
  carIndex = (carIndex + list.length) % list.length;
  const prev = list[(carIndex - 1 + list.length) % list.length];
  const curr = list[carIndex];
  const next = list[(carIndex + 1) % list.length];
  const card = (n, cls) => `
    <div class="car-card ${cls}" data-id="${n.id}">
      <div class="node-sub">${n.hemi === 'reason' ? '🧠 Ragione' : '🎨 Creatività'} · ${n.vibe || '10m'}</div>
      <h3 style="margin:6px 0">${NODE_ART[n.art] || '✨'} ${n.title}</h3>
      <div class="stage-banner">${getStageLabel(n)}</div>
      <p style="font-size:0.82rem;color:var(--muted);margin-top:8px">Prossimo passo: ${n.nextStep || 'Apri per aggiungerne uno'}</p>
    </div>`;
  stage.innerHTML = card(prev, '') + card(curr, 'active') + card(next, '');
  counter.textContent = `${carIndex + 1} / ${list.length}`;
  stage.querySelectorAll('.car-card').forEach((el) => { el.onclick = () => openNodeModal(el.dataset.id); });
}

function setViewMode(mode) {
  viewMode = mode === 'carousel' ? 'carousel' : 'map';
  document.getElementById('view-mode').value = viewMode;
  const isCar = viewMode === 'carousel';
  document.getElementById('carousel-view').hidden = !isCar;
  viewport.hidden = isCar;
  document.querySelector('.zoom-dock').hidden = isCar;
  if (isCar) renderCarousel();
  else { render(); applyMapQuery(); }
}

function openNodeModal(id) {
  activeNodeId = id;
  const n = state.nodes.find((x) => x.id === id); if (!n) return;
  document.getElementById('nm-hemi').textContent = n.hemi === 'reason' ? 'RAGIONE' : 'CREATIVITÀ';
  document.getElementById('nm-title').textContent = n.title;
  document.getElementById('nm-stage').textContent = getStageLabel(n);
  document.getElementById('nm-title-input').value = n.title;
  document.getElementById('nm-hemi-select').value = n.hemi;
  document.getElementById('nm-vibe-select').value = n.vibe || '10m';
  document.getElementById('nm-energy-select').value = n.energy;
  document.getElementById('nm-next-input').value = n.nextStep || '';

  const subList = document.getElementById('subnode-list');
  const subs = state.nodes.filter((x) => x.parentId === n.id);
  subList.innerHTML = subs.length ? '' : '<small style="opacity:0.7">Nessun sottonodo.</small>';
  subs.forEach((s) => {
    const r = document.createElement('div'); r.className = 'chip';
    r.innerHTML = `<span>🌿 ${s.title}</span><button type="button">Apri</button>`;
    r.querySelector('button').onclick = () => openNodeModal(s.id);
    subList.appendChild(r);
  });

  const list = document.getElementById('idea-list'); list.innerHTML = '';
  (n.ideas || []).forEach((idea) => {
    const r = document.createElement('div'); r.className = `chip${idea.done ? ' done' : ''}`;
    r.innerHTML = `<span>${idea.text}</span><div class="row"><button type="button" data-t>${idea.done ? 'Riattiva' : 'Fatto +10'}</button><button type="button" class="danger" data-d>✕</button></div>`;
    r.querySelector('[data-t]').onclick = () => {
      idea.done = !idea.done;
      if (idea.done) {
        state.xp += 10;
        const spec = n.hemi === 'reason' ? 'caliper' : 'prism';
        if (!state.unlockedSpecimens.includes(spec)) state.unlockedSpecimens.push(spec);
        state.log.unshift(`Chiusa prova in "${n.title}": ${idea.text}`);
      }
      save(); updateProgress(); openNodeModal(n.id); render();
    };
    r.querySelector('[data-d]').onclick = () => { n.ideas = n.ideas.filter((x) => x.id !== idea.id); save(); updateProgress(); openNodeModal(n.id); render(); };
    list.appendChild(r);
  });

  renderNodeEdges(n.id);
  document.getElementById('node-modal-bg').classList.add('open');
}

function relayoutHemispheres() {
  const reasonRoots = state.nodes.filter((n) => n.hemi === 'reason' && !n.parentId);
  const creativeRoots = state.nodes.filter((n) => n.hemi === 'creative' && !n.parentId);
  reasonRoots.forEach((n, i) => { n.x = 410 + (i % 2) * 150; n.y = 250 + i * 240; });
  creativeRoots.forEach((n, i) => { n.x = 1100 + (i % 2) * 160; n.y = 250 + i * 240; });
  state.nodes.filter((n) => n.parentId).forEach((sub, i) => {
    const parent = state.nodes.find((p) => p.id === sub.parentId);
    if (!parent) return;
    const dir = parent.hemi === 'reason' ? -1 : 1;
    sub.x = parent.x + dir * 230;
    sub.y = parent.y - 55 + (i % 3) * 55;
  });
  panX = 0; panY = 0; scale = 0.72;
  applyTransform(); save(); render();
  showToast('Emisferi riordinati.');
}

document.getElementById('subnode-add').onclick = () => {
  const p = state.nodes.find((x) => x.id === activeNodeId), inp = document.getElementById('subnode-input');
  const title = inp.value.trim(); if (!p || !title) return;
  const id = `sub_${Date.now()}`;
  const dir = p.hemi === 'reason' ? -1 : 1;
  state.nodes.push({ id, title, hemi: p.hemi, vibe: p.vibe || '10m', art: 'sub', energy: 'scintilla', parentId: p.id, nextStep: '', x: p.x + dir * 230, y: p.y - 40, ideas: [] });
  state.edges.push({ from: p.id, to: id });
  state.showSubnodes = true; inp.value = '';
  save(); applyPrefs(); render(); openNodeModal(p.id);
  showToast('Sottonodo aggiunto.');
};

document.getElementById('idea-add').onclick = () => {
  const n = state.nodes.find((x) => x.id === activeNodeId), inp = document.getElementById('idea-input');
  const txt = inp.value.trim(); if (!n || !txt) return;
  n.ideas.unshift({ id: `id_${Date.now()}`, text: txt, done: false });
  inp.value = ''; save(); updateProgress(); openNodeModal(n.id); render();
};

document.getElementById('nm-save').onclick = () => {
  const n = state.nodes.find((x) => x.id === activeNodeId); if (!n) return;
  n.title = document.getElementById('nm-title-input').value.trim() || n.title;
  n.hemi = document.getElementById('nm-hemi-select').value;
  n.vibe = document.getElementById('nm-vibe-select').value;
  n.energy = document.getElementById('nm-energy-select').value;
  n.nextStep = document.getElementById('nm-next-input').value.trim();
  save(); render(); updateProgress(); document.getElementById('node-modal-bg').classList.remove('open');
  showToast('Nodo salvato.');
};

document.getElementById('nm-delete').onclick = () => {
  const n = state.nodes.find((x) => x.id === activeNodeId); if (!n) return;
  state.nodes = state.nodes.filter((x) => x.id !== n.id && x.parentId !== n.id);
  state.edges = state.edges.filter((e) => e.from !== n.id && e.to !== n.id);
  save(); render(); updateProgress(); document.getElementById('node-modal-bg').classList.remove('open');
  showToast('Nodo eliminato.');
};
document.getElementById('nm-close').onclick = () => document.getElementById('node-modal-bg').classList.remove('open');

// Menu & Auto-chiudi
document.getElementById('btn-menu').onclick = (e) => {
  e.stopPropagation();
  const next = menuPanel.hidden;
  menuPanel.hidden = !next;
  e.currentTarget.setAttribute('aria-expanded', String(next));
};
autoCloseBtn.onclick = () => {
  state.autoCloseMenu = !state.autoCloseMenu;
  save(); syncMenuAutoCloseUi();
  showToast(state.autoCloseMenu ? 'Auto-chiudi menu attivo.' : 'Auto-chiudi menu disattivato.');
};
document.addEventListener('click', (ev) => {
  if (!state.autoCloseMenu) return;
  if (ev.target.closest('.menu-wrap')) return;
  menuPanel.hidden = true;
  document.getElementById('btn-menu').setAttribute('aria-expanded', 'false');
});
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !menuPanel.hidden) {
    menuPanel.hidden = true;
    document.getElementById('btn-menu').setAttribute('aria-expanded', 'false');
  }
  if (viewMode !== 'carousel' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (ev.key === 'ArrowLeft') { carIndex -= 1; renderCarousel(); }
  if (ev.key === 'ArrowRight') { carIndex += 1; renderCarousel(); }
});
menuPanel.onclick = (e) => e.stopPropagation();

// Filtri & Tag
document.querySelectorAll('#tag-bar .tag-chip').forEach((btn) => {
  btn.onclick = () => {
    activeTag = btn.dataset.tag;
    document.querySelectorAll('#tag-bar .tag-chip').forEach((b) => b.classList.toggle('active', b === btn));
    carIndex = 0; applyMapQuery(); if (viewMode === 'carousel') renderCarousel();
  };
});
document.getElementById('map-query').oninput = () => { carIndex = 0; applyMapQuery(); if (viewMode === 'carousel') renderCarousel(); };
document.getElementById('btn-clear-filters').onclick = () => {
  activeTag = 'all'; activeVibe = 'all'; document.getElementById('map-query').value = '';
  document.querySelectorAll('#tag-bar .tag-chip').forEach((b) => b.classList.toggle('active', b.dataset.tag === 'all'));
  document.querySelectorAll('.vibe-chip').forEach((b) => b.classList.toggle('active', b.dataset.vibe === 'all'));
  carIndex = 0; applyMapQuery(); if (viewMode === 'carousel') renderCarousel();
};

// Vista & Carosello
document.getElementById('view-mode').onchange = (e) => setViewMode(e.target.value);
document.querySelectorAll('.vibe-chip').forEach((btn) => {
  btn.onclick = () => {
    activeVibe = btn.dataset.vibe;
    document.querySelectorAll('.vibe-chip').forEach((b) => b.classList.toggle('active', b === btn));
    carIndex = 0; renderCarousel();
  };
});
document.getElementById('car-prev').onclick = () => { carIndex -= 1; renderCarousel(); };
document.getElementById('car-next').onclick = () => { carIndex += 1; renderCarousel(); };
document.getElementById('car-random').onclick = () => {
  const list = getFilteredNodes(true); if (!list.length) return;
  carIndex = Math.floor(Math.random() * list.length); renderCarousel();
};

// Pan & Zoom
wrap.addEventListener('mousedown', (ev) => {
  if (ev.target !== wrap && ev.target !== viewport && ev.target !== svg && ev.target !== nodesLayer && !ev.target.closest('#brain-bg')) return;
  isPanning = true; wrap.classList.add('panning'); panStartX = ev.clientX - panX; panStartY = ev.clientY - panY;
});
window.addEventListener('mousemove', (ev) => { if (!isPanning) return; panX = ev.clientX - panStartX; panY = ev.clientY - panStartY; applyTransform(); });
window.addEventListener('mouseup', () => { isPanning = false; wrap.classList.remove('panning'); });
wrap.addEventListener('wheel', (ev) => { ev.preventDefault(); scale = Math.min(1.5, Math.max(0.4, Number((scale + (ev.deltaY < 0 ? 0.08 : -0.08)).toFixed(2)))); applyTransform(); }, { passive: false });
document.getElementById('zoom-in').onclick = () => { scale = Math.min(1.5, scale + 0.1); applyTransform(); };
document.getElementById('zoom-out').onclick = () => { scale = Math.max(0.4, scale - 0.1); applyTransform(); };
document.getElementById('zoom-reset').onclick = () => { panX = 0; panY = 0; scale = 0.72; applyTransform(); };

// Tentami & Archivio
function showTempt() {
  const pool = state.nodes.filter((n) => n.nextStep || (n.ideas || []).some((i) => !i.done));
  const list = pool.length ? pool : state.nodes;
  currentTempt = list[Math.floor(Math.random() * list.length)];
  document.getElementById('tm-tag').textContent = currentTempt.hemi === 'reason' ? '🧠 RAGIONE' : '🎨 CREATIVITÀ';
  document.getElementById('tm-title').textContent = currentTempt.title;
  document.getElementById('tm-body').textContent = currentTempt.nextStep ? `Micro-passo: ${currentTempt.nextStep}` : 'Vuoi aggiungere una prova da 10 minuti?';
  document.getElementById('tempt-modal-bg').classList.add('open');
}
document.getElementById('btn-tempt').onclick = showTempt;
document.getElementById('tm-next').onclick = showTempt;
document.getElementById('tm-close').onclick = () => document.getElementById('tempt-modal-bg').classList.remove('open');
document.getElementById('tm-yes').onclick = () => { const id = currentTempt.id; document.getElementById('tempt-modal-bg').classList.remove('open'); openNodeModal(id); };
document.getElementById('tm-no').onclick = showTempt;
document.getElementById('tm-later').onclick = () => { state.log.unshift(`In osservazione: ${currentTempt.title}`); save(); document.getElementById('tempt-modal-bg').classList.remove('open'); showToast('Segnato nel diario.'); };

function openInfo(title, html) { document.getElementById('im-title').textContent = title; document.getElementById('im-content').innerHTML = html; document.getElementById('info-modal-bg').classList.add('open'); }
document.getElementById('btn-specimens').onclick = () => openInfo('🔬 Specimeni', `<div class="specimen-grid">${SPECIMENS.map((s) => `<div class="specimen-card ${state.unlockedSpecimens.includes(s.id) ? '' : 'locked'}"><strong>${s.icon} ${s.name}</strong><p>${s.desc}</p></div>`).join('')}</div>`);
document.getElementById('btn-log').onclick = () => openInfo('📜 Diario', `<ul>${state.log.slice(0, 12).map((x) => `<li>${x}</li>`).join('')}</ul>`);
document.getElementById('im-close').onclick = () => document.getElementById('info-modal-bg').classList.remove('open');

// Toolbar & Riprendi
document.getElementById('resume-input').oninput = (e) => { state.resumeNote = e.target.value; save(); };
document.getElementById('btn-toggle-subs').onclick = () => { state.showSubnodes = state.showSubnodes === false ? true : false; save(); applyPrefs(); render(); };
document.getElementById('btn-add').onclick = () => {
  const id = `n_${Date.now()}`;
  state.nodes.push({ id, title: 'Nuovo Nodo', hemi: 'creative', vibe: '10m', art: 'ux', energy: 'scintilla', parentId: null, nextStep: '', x: 1180, y: 460, ideas: [] });
  save(); render(); openNodeModal(id);
};
connectBtn.onclick = () => {
  const next = !connectMode;
  resetLinkModes();
  connectMode = next;
  connectBtn.classList.toggle('connecting', connectMode);
  connectBtn.textContent = connectMode ? '🔗 Scegli 1° nodo' : '🔗 Ibrida';
  showToast(connectMode ? 'Modalità Ibrida attiva: clicca 2 nodi.' : 'Modalità Ibrida disattivata.');
  render();
};
unlinkBtn.onclick = () => {
  const next = !unlinkMode;
  resetLinkModes();
  unlinkMode = next;
  unlinkBtn.classList.toggle('unlinking', unlinkMode);
  unlinkBtn.textContent = unlinkMode ? '✂️ Scegli 1° nodo' : '✂️ Scollega';
  showToast(unlinkMode ? 'Modalità Scollega attiva: clicca 2 nodi.' : 'Modalità Scollega disattivata.');
  render();
};
document.getElementById('btn-relayout').onclick = () => { relayoutHemispheres(); if (state.autoCloseMenu) menuPanel.hidden = true; };
document.getElementById('theme-select').onchange = (e) => { state.theme = e.target.value; save(); applyPrefs(); renderEdges(); };
document.getElementById('mascot-select').onchange = (e) => { state.mascot = e.target.value; save(); applyPrefs(); };
document.getElementById('btn-dyslexia').onclick = () => { state.dyslexia = !state.dyslexia; save(); applyPrefs(); };
document.getElementById('btn-reset').onclick = () => {
  localStorage.removeItem(KEY); state = normalizeState(null); resetLinkModes();
  applyPrefs(); applyTransform(); setViewMode('map');
  if (state.autoCloseMenu) menuPanel.hidden = true;
  showToast('Atlante ripristinato.');
};
document.getElementById('btn-export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'darwin-atlas.json'; a.click();
};
document.getElementById('btn-import').onclick = () => document.getElementById('file-import').click();
document.getElementById('file-import').onchange = (ev) => {
  const f = ev.target.files?.[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      state = normalizeState(JSON.parse(r.result));
      resetLinkModes(); save(); applyPrefs(); applyTransform(); setViewMode('map');
      showToast('JSON importato.');
    } catch { alert('JSON non valido'); }
    ev.target.value = '';
  };
  r.readAsText(f);
};

applyPrefs();
applyTransform();
setViewMode('map');