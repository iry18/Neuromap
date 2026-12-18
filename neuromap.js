const KEY = 'darwin_atlas_hemispheres_v1';

const SPECIMENS = [
  { id: 'caliper', icon: '📐', name: 'Calibro di Darwin', desc: 'Selezione superata nell’emisfero Ragione.' },
  { id: 'prism', icon: '🎨', name: 'Prisma Estetico', desc: 'Selezione superata nell’emisfero Creatività.' },
  { id: 'bridge', icon: '🧬', name: 'Ponte delle Sinapsi', desc: 'Prima ibridazione tra Ragione e Creatività.' }
];

const NODE_ART = {
  ing: '⚙️',
  data: '📊',
  cucina: '🍲',
  gotico: '🕯️',
  ux: '✨',
  sub: '🌿'
};

const defaultState = {
  theme: 'sun',
  mascot: '🔭',
  dyslexia: false,
  showSubnodes: true,
  xp: 0,
  unlockedSpecimens: [],
  log: ['Mappa divisa in Ragione e Creatività pronta.'],
  nodes: [
    { id: 'ing', title: 'Ingegneria & Controlli', hemi: 'reason', art: 'ing', energy: 'attivo', parentId: null, x: 520, y: 260, ideas: [{ id: 'r1', text: 'Analogia fisica per formule', done: true }, { id: 'r2', text: 'Macchine a stati in VHDL', done: false }], quiz: { q: 'Qual è la mossa più veloce su una formula ostica?', opts: ['Analogia o esempio numerico', 'Ignorarla'], ans: 0, specimen: 'caliper' }, tempts: ['Traduciamo un concetto in uno schizzo?'] },
    { id: 'data', title: 'Dati & Analisi', hemi: 'reason', art: 'data', energy: 'scintilla', parentId: null, x: 430, y: 580, ideas: [{ id: 'r3', text: 'Pulizia dataset e query', done: false }], tempts: ['Un mini-grafico da 5 minuti?'] },
    { id: 'bimby_sub', title: 'Bimby & Basi', hemi: 'creative', art: 'sub', energy: 'attivo', parentId: 'cucina', x: 1380, y: 200, ideas: [], tempts: ['Soffritto jolly per il freezer.'] },
    { id: 'cucina', title: 'Cucina & Bimby', hemi: 'creative', art: 'cucina', energy: 'attivo', parentId: null, x: 1120, y: 310, ideas: [{ id: 'c1', text: '3 ingredienti del frigo', done: true }, { id: 'c2', text: 'Variante torta al cacao', done: true }], quiz: { q: 'A cosa serve una base pronta col Bimby?', opts: ['Ridurre l’attrito nei giorni pieni', 'Complicare la cena'], ans: 0, specimen: 'prism' }, tempts: ['Che ingredienti hai in frigo adesso?'] },
    { id: 'gotico', title: 'Gotico & Cinema', hemi: 'creative', art: 'gotico', energy: 'scintilla', parentId: null, x: 1140, y: 630, ideas: [{ id: 'c3', text: 'Libro vs adattamento', done: false }], tempts: ['Ti va un titolo meno noto da brughiera?'] },
    { id: 'ux', title: 'UX / UI & Grafica', hemi: 'creative', art: 'ux', energy: 'attivo', parentId: null, x: 1360, y: 780, ideas: [{ id: 'c4', text: 'Gerarchia visiva', done: true }, { id: 'c5', text: 'Accessibilità & contrasto', done: true }], tempts: ['5 minuti su una palette?'] }
  ],
  edges: [
    { from: 'ing', to: 'data' },
    { from: 'cucina', to: 'bimby_sub' },
    { from: 'cucina', to: 'gotico' },
    { from: 'gotico', to: 'ux' },
    { from: 'ing', to: 'ux' }
  ]
};

let state = JSON.parse(localStorage.getItem(KEY) || 'null') || structuredClone(defaultState);
let activeNodeId = null, connectMode = false, connectFrom = null, currentTempt = null;
let panX = 0, panY = 0, scale = 0.72, isPanning = false, panStartX = 0, panStartY = 0;

const wrap = document.getElementById('canvas-wrap');
const viewport = document.getElementById('viewport');
const svg = document.getElementById('edges');
const nodesLayer = document.getElementById('nodes-layer');
const menuPanel = document.getElementById('menu-panel');

function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
function applyTransform() {
  viewport.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  document.getElementById('zoom-label').textContent = `${Math.round(scale * 100)}%`;
}

function getEvoFigure(pct) {
  if (pct >= 100) return '🧍';
  if (pct >= 60) return '🚶';
  if (pct >= 25) return '🌱';
  return '🥚';
}

function getStageLabel(node) {
  const ideas = node.ideas || [];
  if (!ideas.length) return '🥚 Fase embrionale';
  const done = ideas.filter((i) => i.done).length;
  const pct = Math.round((done / ideas.length) * 100);
  if (pct === 100) return '🧍 Homo Erectus · Padronanza (100%)';
  if (pct >= 50) return `🚶 Homo Habilis · In crescita (${pct}%)`;
  return `🌱 Mutazione iniziale (${pct}%)`;
}

function updateProgress() {
  const calc = (hemi) => {
    const list = state.nodes.filter((n) => n.hemi === hemi);
    const total = list.reduce((acc, n) => acc + (n.ideas || []).length, 0);
    const done = list.reduce((acc, n) => acc + (n.ideas || []).filter((i) => i.done).length, 0);
    return total ? Math.round((done / total) * 100) : 0;
  };
  const rPct = calc('reason');
  const cPct = calc('creative');
  document.getElementById('pct-reason').textContent = `${rPct}%`;
  document.getElementById('pct-creative').textContent = `${cPct}%`;
  document.getElementById('fig-reason').textContent = getEvoFigure(rPct);
  document.getElementById('fig-creative').textContent = getEvoFigure(cPct);
  document.getElementById('bar-reason').setAttribute('width', String((rPct / 100) * 160));
  document.getElementById('bar-creative').setAttribute('width', String((cPct / 100) * 160));

  const lv = Math.floor(state.xp / 50) + 1;
  document.getElementById('species-status').textContent = `🧬 Lv.${lv} · ${state.xp} XP`;
  document.getElementById('specimen-count').textContent = state.unlockedSpecimens.length;
}

function applyPrefs() {
  const isConst = state.theme === 'constellation';
  document.body.dataset.theme = state.theme || 'sun';
  document.getElementById('theme-select').value = state.theme || 'sun';
  document.getElementById('mascot-group').hidden = !isConst;
  document.getElementById('mascot-badge').hidden = !isConst;
  document.getElementById('mascot-select').value = state.mascot || '🔭';
  document.getElementById('mascot-icon').textContent = state.mascot || '🔭';

  document.body.classList.toggle('dyslexia', Boolean(state.dyslexia));
  document.getElementById('btn-dyslexia').setAttribute('aria-pressed', String(Boolean(state.dyslexia)));

  const subOn = state.showSubnodes !== false;
  const subBtn = document.getElementById('btn-toggle-subs');
  subBtn.textContent = subOn ? '🌿 Sottonodi: ON' : '🌿 Sottonodi: OFF';
  subBtn.setAttribute('aria-pressed', String(subOn));
  updateProgress();
}

function visibleNodes() {
  return state.showSubnodes === false ? state.nodes.filter((n) => !n.parentId) : state.nodes;
}

function layoutHemispheres() {
  const reason = state.nodes.filter((n) => n.hemi === 'reason' && !n.parentId);
  const creative = state.nodes.filter((n) => n.hemi === 'creative' && !n.parentId);
  reason.forEach((n, i) => { n.x = 390 + (i % 2) * 180; n.y = 260 + i * 240; });
  creative.forEach((n, i) => { n.x = 1090 + (i % 2) * 200; n.y = 250 + i * 220; });
  state.nodes.filter((n) => n.parentId).forEach((s, i) => {
    const p = state.nodes.find((x) => x.id === s.parentId);
    if (p) { s.x = p.x + (p.hemi === 'reason' ? -210 : 250); s.y = p.y - 60 + i * 40; }
  });
  save(); render();
}

function renderEdges() {
  const vis = visibleNodes();
  const visIds = new Set(vis.map((n) => n.id));
  let html = '';
  state.edges.forEach((e) => {
    if (!visIds.has(e.from) || !visIds.has(e.to)) return;
    const a = vis.find((n) => n.id === e.from);
    const b = vis.find((n) => n.id === e.to);
    if (!a || !b) return;
    const cross = a.hemi !== b.hemi;
    const x1 = a.x + 112, y1 = a.y + 42, x2 = b.x + 112, y2 = b.y + 42;
    const mx = (x1 + x2) / 2;
    html += `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none"
      stroke="${cross ? '#f59e0b' : a.hemi === 'reason' ? '#2563eb88' : '#db277788'}"
      stroke-width="${cross ? '2.5' : '2'}"
      stroke-dasharray="${cross ? '7 6' : 'none'}" />`;
  });
  svg.innerHTML = html;
}

function render() {
  nodesLayer.innerHTML = '';
  const vis = visibleNodes();
  vis.forEach((node) => {
    const isSub = Boolean(node.parentId);
    const el = document.createElement('div');
    el.className = `node hemi-${node.hemi}${isSub ? ' sub-node' : ''}`;
    el.style.left = `${node.x}px`; el.style.top = `${node.y}px`;
    const art = NODE_ART[node.art] || (node.hemi === 'reason' ? '🧠' : '🎨');
    const done = (node.ideas || []).filter((i) => i.done).length;
    const total = (node.ideas || []).length;
    el.innerHTML = `
      <div class="node-top">
        <div class="node-art">${art}</div>
        <div>
          <div class="node-title">${node.title}</div>
          <div class="node-sub">${node.hemi === 'reason' ? 'Ragione' : 'Creatività'} · ${node.energy}</div>
        </div>
      </div>
      <div class="node-foot"><span>${done}/${total} competenze</span><span>Apri</span></div>
    `;

    let dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
    el.onmousedown = (ev) => {
      if (ev.button !== 0) return;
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
        if (!connectFrom) connectFrom = node.id;
        else if (connectFrom !== node.id) {
          if (!state.edges.some((e) => (e.from === connectFrom && e.to === node.id) || (e.from === node.id && e.to === connectFrom))) {
            state.edges.push({ from: connectFrom, to: node.id });
            if (!state.unlockedSpecimens.includes('bridge')) state.unlockedSpecimens.push('bridge');
          }
          connectFrom = null; save(); render(); updateProgress();
        }
        return;
      }
      openNodeModal(node.id);
    };
    nodesLayer.appendChild(el);
  });
  renderEdges();
}

function awardXp(amount, specimenId, msg) {
  state.xp += amount;
  if (specimenId && !state.unlockedSpecimens.includes(specimenId)) state.unlockedSpecimens.push(specimenId);
  if (msg) state.log.unshift(msg);
  save(); updateProgress();
}

function openNodeModal(id) {
  activeNodeId = id;
  const n = state.nodes.find((x) => x.id === id);
  if (!n) return;
  document.getElementById('nm-hemi').textContent = n.hemi === 'reason' ? 'EMISFERO RAGIONE' : 'EMISFERO CREATIVITÀ';
  document.getElementById('nm-title').textContent = n.title;
  document.getElementById('nm-stage').textContent = getStageLabel(n);
  document.getElementById('nm-title-input').value = n.title;
  document.getElementById('nm-hemi-select').value = n.hemi;
  document.getElementById('nm-energy-select').value = n.energy;

  const subList = document.getElementById('subnode-list');
  const subs = state.nodes.filter((x) => x.parentId === n.id);
  subList.innerHTML = subs.length ? '' : '<small style="opacity:0.7">Nessun sottonodo.</small>';
  subs.forEach((s) => {
    const row = document.createElement('div');
    row.className = 'chip';
    row.innerHTML = `<span>🌿 ${s.title}</span><button>Apri</button>`;
    row.querySelector('button').onclick = () => openNodeModal(s.id);
    subList.appendChild(row);
  });

  renderIdeas(n);

  const qBox = document.getElementById('quiz-options');
  const fb = document.getElementById('quiz-feedback');
  fb.textContent = ''; qBox.innerHTML = '';
  if (n.quiz) {
    document.getElementById('quiz-question').textContent = n.quiz.q;
    n.quiz.opts.forEach((opt, idx) => {
      const b = document.createElement('button');
      b.className = 'quiz-opt'; b.textContent = opt;
      b.onclick = () => {
        if (idx === n.quiz.ans) {
          fb.textContent = 'Selezione superata! +25 XP.';
          awardXp(25, n.quiz.specimen, `Quiz in "${n.title}" (+25 XP).`);
        } else fb.textContent = 'Riprova.';
      };
      qBox.appendChild(b);
    });
  } else {
    document.getElementById('quiz-question').textContent = 'Spunta le competenze qui sopra per far evolvere il nodo.';
  }
  document.getElementById('node-modal-bg').classList.add('open');
}

function renderIdeas(n) {
  const list = document.getElementById('idea-list');
  list.innerHTML = '';
  (n.ideas || []).forEach((idea) => {
    const row = document.createElement('div');
    row.className = `chip${idea.done ? ' done' : ''}`;
    row.innerHTML = `<span>${idea.text}</span><div class="row"><button data-t>${idea.done ? 'Riattiva' : 'Fatto +10'}</button><button class="danger" data-d>✕</button></div>`;
    row.querySelector('[data-t]').onclick = () => {
      idea.done = !idea.done;
      if (idea.done) awardXp(10, null, `Competenza: ${idea.text}`);
      document.getElementById('nm-stage').textContent = getStageLabel(n);
      save(); renderIdeas(n); render(); updateProgress();
    };
    row.querySelector('[data-d]').onclick = () => {
      n.ideas = n.ideas.filter((x) => x.id !== idea.id);
      document.getElementById('nm-stage').textContent = getStageLabel(n);
      save(); renderIdeas(n); render(); updateProgress();
    };
    list.appendChild(row);
  });
}

document.getElementById('subnode-add').onclick = () => {
  const p = state.nodes.find((x) => x.id === activeNodeId);
  const inp = document.getElementById('subnode-input');
  const title = inp.value.trim(); if (!p || !title) return;
  const id = `sub_${Date.now()}`;
  state.nodes.push({ id, title, hemi: p.hemi, art: 'sub', energy: 'scintilla', parentId: p.id, x: p.x + 120, y: p.y - 80, ideas: [], tempts: [`Cosa vuoi testare su ${title}?`] });
  state.edges.push({ from: p.id, to: id });
  state.showSubnodes = true; inp.value = '';
  save(); applyPrefs(); render(); openNodeModal(p.id);
};

document.getElementById('idea-add').onclick = () => {
  const n = state.nodes.find((x) => x.id === activeNodeId);
  const inp = document.getElementById('idea-input');
  const txt = inp.value.trim(); if (!n || !txt) return;
  n.ideas.unshift({ id: `id_${Date.now()}`, text: txt, done: false });
  inp.value = ''; save(); renderIdeas(n); render(); updateProgress();
};

document.getElementById('nm-save').onclick = () => {
  const n = state.nodes.find((x) => x.id === activeNodeId); if (!n) return;
  n.title = document.getElementById('nm-title-input').value.trim() || n.title;
  n.hemi = document.getElementById('nm-hemi-select').value;
  n.energy = document.getElementById('nm-energy-select').value;
  save(); render(); updateProgress(); document.getElementById('node-modal-bg').classList.remove('open');
};

document.getElementById('nm-delete').onclick = () => {
  const n = state.nodes.find((x) => x.id === activeNodeId); if (!n) return;
  state.nodes = state.nodes.filter((x) => x.id !== n.id && x.parentId !== n.id);
  state.edges = state.edges.filter((e) => e.from !== n.id && e.to !== n.id);
  save(); render(); updateProgress(); document.getElementById('node-modal-bg').classList.remove('open');
};
document.getElementById('nm-close').onclick = () => document.getElementById('node-modal-bg').classList.remove('open');

// Menu a tendina al click
document.getElementById('btn-menu').onclick = (e) => {
  e.stopPropagation();
  const next = menuPanel.hidden;
  menuPanel.hidden = !next;
  e.currentTarget.setAttribute('aria-expanded', String(next));
};
document.addEventListener('click', () => { menuPanel.hidden = true; document.getElementById('btn-menu').setAttribute('aria-expanded', 'false'); });
menuPanel.onclick = (e) => e.stopPropagation();

// Pan & Zoom
wrap.addEventListener('mousedown', (ev) => {
  if (ev.target !== wrap && ev.target !== viewport && ev.target !== svg && ev.target !== nodesLayer && ev.target.closest('#brain-bg') === null) return;
  isPanning = true; wrap.classList.add('panning'); panStartX = ev.clientX - panX; panStartY = ev.clientY - panY;
});
window.addEventListener('mousemove', (ev) => { if (!isPanning) return; panX = ev.clientX - panStartX; panY = ev.clientY - panStartY; applyTransform(); });
window.addEventListener('mouseup', () => { isPanning = false; wrap.classList.remove('panning'); });
wrap.addEventListener('wheel', (ev) => { ev.preventDefault(); scale = Math.min(1.5, Math.max(0.4, Number((scale + (ev.deltaY < 0 ? 0.08 : -0.08)).toFixed(2)))); applyTransform(); }, { passive: false });
document.getElementById('zoom-in').onclick = () => { scale = Math.min(1.5, scale + 0.1); applyTransform(); };
document.getElementById('zoom-out').onclick = () => { scale = Math.max(0.4, scale - 0.1); applyTransform(); };
document.getElementById('zoom-reset').onclick = () => { panX = 0; panY = 0; scale = 0.72; applyTransform(); };

// Tentami
function showTempt() {
  const pool = [];
  state.nodes.forEach((n) => (n.tempts || []).forEach((t) => pool.push({ n, t })));
  currentTempt = pool[Math.floor(Math.random() * pool.length)];
  if (!currentTempt) return;
  document.getElementById('tm-box').hidden = true;
  document.getElementById('tm-tag').textContent = `✨ ${currentTempt.n.hemi === 'reason' ? 'RAGIONE' : 'CREATIVITÀ'}`;
  document.getElementById('tm-title').textContent = currentTempt.n.title;
  document.getElementById('tm-body').textContent = currentTempt.t;
  document.getElementById('tempt-modal-bg').classList.add('open');
}
document.getElementById('btn-tempt').onclick = showTempt;
document.getElementById('tm-next').onclick = showTempt;
document.getElementById('tm-close').onclick = () => document.getElementById('tempt-modal-bg').classList.remove('open');
document.getElementById('tm-yes').onclick = () => { currentTempt.n.energy = 'attivo'; document.getElementById('tm-box').hidden = false; document.getElementById('tm-box-title').textContent = 'Accettata!'; document.getElementById('tm-box-text').textContent = 'Aggiungi una competenza al volo.'; save(); render(); };
document.getElementById('tm-no').onclick = showTempt;
document.getElementById('tm-later').onclick = () => { currentTempt.n.energy = 'scintilla'; state.log.unshift(`In pausa: ${currentTempt.t}`); document.getElementById('tm-box').hidden = false; document.getElementById('tm-box-title').textContent = 'Segnata nel diario'; document.getElementById('tm-box-text').textContent = 'Nessuna scadenza.'; save(); render(); };
document.getElementById('tm-add-idea').onclick = () => {
  const val = document.getElementById('tm-quick-idea').value.trim(); if (!val || !currentTempt) return;
  currentTempt.n.ideas.unshift({ id: `id_${Date.now()}`, text: val, done: false });
  document.getElementById('tm-quick-idea').value = ''; save(); updateProgress(); document.getElementById('tempt-modal-bg').classList.remove('open'); openNodeModal(currentTempt.n.id);
};

// Archivio & Toolbar
function openInfo(title, html) { document.getElementById('im-title').textContent = title; document.getElementById('im-content').innerHTML = html; document.getElementById('info-modal-bg').classList.add('open'); }
document.getElementById('btn-specimens').onclick = () => openInfo('🔬 Specimeni', `<div class="specimen-grid">${SPECIMENS.map((s) => `<div class="specimen-card ${state.unlockedSpecimens.includes(s.id) ? '' : 'locked'}"><strong>${s.icon} ${s.name}</strong><p>${s.desc}</p></div>`).join('')}</div>`);
document.getElementById('btn-log').onclick = () => openInfo('📜 Diario', `<ul>${state.log.slice(0, 12).map((x) => `<li>${x}</li>`).join('')}</ul>`);
document.getElementById('im-close').onclick = () => document.getElementById('info-modal-bg').classList.remove('open');

document.getElementById('btn-toggle-subs').onclick = () => { state.showSubnodes = state.showSubnodes === false ? true : false; save(); applyPrefs(); render(); };
document.getElementById('btn-add').onclick = () => {
  const id = `n_${Date.now()}`;
  state.nodes.push({ id, title: 'Nuovo Nodo', hemi: 'creative', art: 'ux', energy: 'scintilla', parentId: null, x: 1200, y: 450, ideas: [], tempts: ['Primo esperimento?'] });
  save(); render(); openNodeModal(id);
};
document.getElementById('btn-connect').onclick = (e) => { connectMode = !connectMode; connectFrom = null; e.target.classList.toggle('connecting', connectMode); };
document.getElementById('btn-relayout').onclick = () => { layoutHemispheres(); menuPanel.hidden = true; };
document.getElementById('theme-select').onchange = (e) => { state.theme = e.target.value; save(); applyPrefs(); renderEdges(); };
document.getElementById('mascot-select').onchange = (e) => { state.mascot = e.target.value; save(); applyPrefs(); };
document.getElementById('btn-dyslexia').onclick = () => { state.dyslexia = !state.dyslexia; save(); applyPrefs(); };
document.getElementById('btn-reset').onclick = () => { localStorage.removeItem(KEY); state = structuredClone(defaultState); applyPrefs(); render(); menuPanel.hidden = true; };
document.getElementById('btn-export').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = 'darwin-atlas.json'; a.click(); };
document.getElementById('btn-import').onclick = () => document.getElementById('file-import').click();
document.getElementById('file-import').onchange = (ev) => { const f = ev.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { state = JSON.parse(r.result); save(); applyPrefs(); render(); } catch { alert('JSON non valido'); } }; r.readAsText(f); };

applyPrefs();
applyTransform();
render();