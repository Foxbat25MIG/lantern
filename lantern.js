(() => {
  const assets = {
    'HEL-2':  { name: 'Rescue helicopter', from: 'Base Aurea', status: 'ready' },
    'BUS-14': { name: 'Evacuation bus, 40 seats', from: 'Base Aurea', status: 'ready' },
    'HEL-5':  { name: 'Heavy helicopter with bucket', from: 'Base Aurea', status: 'ready' },
    'CAN-21': { name: 'Canadair water bomber', from: 'Airfield Luni', status: 'lent' },
    'TRK-07': { name: 'Truck, sandbags and 2 pumps', from: 'Depot Nord', status: 'ready' },
    'VOL-3':  { name: 'Volunteer team, 8 people', from: 'Base Aurea', status: 'ready' },
    'VAN-2':  { name: 'Loudspeaker van', from: 'Base Aurea', status: 'ready' },
    'AMB-6':  { name: 'Ambulance', from: 'Base Aurea', status: 'ready' }
  };
  const BUSY_ELSEWHERE = 5;

  const missions = [
    {
      id: 'm1', hazard: 'fire', priority: 'Critical',
      title: 'Evacuate Casa Serena care home',
      target: 'Casa Serena, request from the mayor of Valmora at 13:52',
      uses: ['HEL-2', 'BUS-14'], eta: '14:31',
      route: 'M130 300 C260 250 420 230 560 255',
      reasons: [
        '28 residents, 9 of them need a stretcher',
        'Fire front is 1.2 km away and moving south-west',
        'HEL-2 is the closest ready helicopter; its crew has 5 h of flight time left',
        'Road SP12 to the home is still open'
      ]
    },
    {
      id: 'm2', hazard: 'fire', priority: 'High',
      title: 'Water drops on the Monte Ferro fire front',
      target: 'South-west edge of the fire, request from the fire service at 13:47',
      uses: ['CAN-21'], eta: '14:38',
      route: 'M50 590 C200 420 450 260 640 232',
      reasons: [
        'Slowing the front protects Casa Serena and two villages',
        'Wind from the north-east, 25 km/h, easing after 16:00',
        'A Canadair drops the most water per run'
      ],
      conflict: {
        text: 'CAN-21 is lent to Regione Sardegna until 18:00.',
        options: [
          { id: 'a', label: 'Use HEL-5 instead', detail: 'Heavy helicopter, ready at Base Aurea. Smaller loads, arrives sooner.', uses: ['HEL-5'], eta: '14:24', route: 'M130 290 C300 180 480 160 620 205', note: 'Replaced CAN-21 (lent) with HEL-5' },
          { id: 'b', label: 'Wait for CAN-21', detail: 'Back from Sardegna at 18:00. The front may reach Casa Serena first.', uses: ['CAN-21'], eta: '18:25', route: 'M50 590 C200 420 450 260 640 232', note: 'Kept CAN-21, scheduled after its return at 18:00', later: true }
        ]
      }
    },
    {
      id: 'm3', hazard: 'flood', priority: 'High',
      title: 'Sandbags and pumps to Borgo Ròvere',
      target: 'Borgo Ròvere riverside, request from the municipal centre at 13:58',
      uses: ['TRK-07'], eta: '14:40',
      route: 'M470 100 C450 170 430 240 400 300 C380 340 360 360 330 380',
      reasons: [
        'River level at Borgo Ròvere expected to peak around 18:00',
        '41 homes in the flood-risk zone',
        'TRK-07 is loaded and ready at Depot Nord'
      ],
      conflict: {
        text: 'The route crosses Ponte Vecchio, closed at 13:40.',
        options: [
          { id: 'a', label: 'Take the west road (SP31)', detail: 'Avoids the bridge. 22 minutes longer.', uses: ['TRK-07'], eta: '15:02', route: 'M470 100 C380 110 300 180 240 260 C220 300 240 350 330 380', note: 'Rerouted via SP31 to avoid the closed bridge' }
        ]
      }
    },
    {
      id: 'm4', hazard: 'flood', priority: 'Medium',
      title: 'Warn and move guests at Campeggio Le Rive',
      target: 'Campsite at the river mouth, request from the campsite manager at 14:01',
      uses: ['VOL-3', 'VAN-2'], eta: '14:29',
      route: 'M125 312 C130 380 170 440 220 470',
      reasons: [
        'About 250 guests, most of them tourists',
        'The campsite sits in the flood-risk zone',
        'Storm peak expected between 17:00 and 19:00, so there is time for an orderly move'
      ]
    }
  ];

  const state = {};
  missions.forEach(m => { state[m.id] = { status: 'proposed', fix: null, panel: null }; });
  let selected = 'm1';
  let minutes = 14 * 60 + 5;
  const log = [];

  const $ = s => document.querySelector(s);
  const list = $('#missions');
  const routes = $('#routes');
  const svgNS = 'http://www.w3.org/2000/svg';

  const time = () => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const plan = m => { const f = m.conflict && state[m.id].fix; return f ? { uses: f.uses, eta: f.eta, route: f.route, note: f.note } : { uses: m.uses, eta: m.eta, route: m.route }; };
  const hasConflict = m => m.conflict && !state[m.id].fix;

  function chip(code) {
    const a = assets[code];
    const lent = a.status === 'lent';
    return `<li class="asset"><span class="code">${code}</span><span>${a.name}</span><span class="st ${lent ? 'lent' : 'ready'}"><i></i>${lent ? 'lent out' : 'ready'}</span></li>`;
  }

  function card(m) {
    const s = state[m.id];
    const p = plan(m);
    const open = selected === m.id;
    const cls = ['mission', m.hazard, s.status, open ? 'open' : '', hasConflict(m) && s.status === 'proposed' ? 'conflict' : ''].join(' ');
    let body = '';

    if (s.status === 'approved' || s.status === 'rejected') {
      body = `<div class="done"><p>${s.status === 'approved' ? `Approved at ${s.at}. ${p.uses.join(' and ')} ${p.uses.length > 1 ? 'are' : 'is'} on the way, arriving ${p.eta}.` : `Rejected at ${s.at}: ${esc(s.reason)}. The request is back in the queue.`}</p><button class="ghost" data-act="undo">Undo</button></div>`;
    } else {
      const conflictBox = m.conflict && !s.fix
        ? `<div class="flag" role="note"><b>Conflict.</b> ${m.conflict.text} Choose another option before approving.</div>`
        : s.fix ? `<div class="flag ok" role="note"><b>No conflicts.</b> ${s.fix.note}.</div>` : '';
      const err = s.error ? `<p class="err" role="alert">${s.error}</p>` : '';
      let panel = '';
      if (s.panel === 'edit') {
        const opts = (m.conflict ? m.conflict.options : []);
        panel = `<fieldset class="edit"><legend>Change this mission</legend>${opts.length ? opts.map(o => `<label class="opt"><input type="radio" name="fix-${m.id}" value="${o.id}" ${s.fix && s.fix.id === o.id ? 'checked' : ''}><span><b>${o.label}</b><span>${o.detail} Arrives ${o.eta}.</span></span></label>`).join('') : '<p class="muted">No alternative assets or routes are better than this plan right now.</p>'}<div class="row"><button class="ghost" data-act="close">Done</button></div></fieldset>`;
      }
      if (s.panel === 'reject') {
        panel = `<div class="reject"><label for="why-${m.id}">Why are you rejecting this mission?</label><textarea id="why-${m.id}" rows="2" placeholder="Fire service will cover it with their own crews">${esc(s.draft || '')}</textarea>${s.rejectError ? `<p class="err" role="alert">${s.rejectError}</p>` : ''}<div class="row"><button class="danger" data-act="confirm-reject">Reject mission</button><button class="ghost" data-act="close">Cancel</button></div></div>`;
      }
      body = `
        <ul class="assets">${p.uses.map(chip).join('')}</ul>
        ${conflictBox}
        <div class="why"><h3>Why Lantern suggests this</h3><ul>${m.reasons.map(r => `<li>${r}</li>`).join('')}</ul></div>
        ${panel}${err}
        <div class="actions">
          <button class="${hasConflict(m) ? 'ghost' : 'primary'}" data-act="approve">Approve</button>
          <button class="${hasConflict(m) ? 'warn' : 'ghost'}" data-act="edit" aria-expanded="${s.panel === 'edit'}">Edit</button>
          <button class="ghost" data-act="reject" aria-expanded="${s.panel === 'reject'}">Reject</button>
        </div>`;
    }

    return `<li class="${cls}" data-id="${m.id}">
      <button class="head" data-act="select" aria-expanded="${open}">
        <span class="haz" aria-label="${m.hazard === 'fire' ? 'Wildfire' : 'Flood'}"></span>
        <span class="title">${m.title}</span>
        <span class="meta"><span class="pri">${m.priority}</span><span class="eta">ETA ${p.eta}</span></span>
        <span class="target">${m.target}</span>
        ${m.conflict && !s.fix && s.status === 'proposed' ? '<span class="tag">Conflict</span>' : ''}
        ${s.status !== 'proposed' ? `<span class="tag ${s.status}">${s.status === 'approved' ? 'Approved' : 'Rejected'}</span>` : ''}
      </button>
      <div class="body">${body}</div>
    </li>`;
  }

  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function drawRoutes(animateId) {
    routes.textContent = '';
    missions.forEach(m => {
      const s = state[m.id];
      if (s.status === 'rejected') return;
      const p = plan(m);
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', p.route);
      path.setAttribute('class', `route ${m.hazard} ${s.status} ${selected === m.id ? 'sel' : ''} ${hasConflict(m) ? 'conflict' : ''}`);
      routes.appendChild(path);
      if (animateId === m.id && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const len = path.getTotalLength();
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;
        path.getBoundingClientRect();
        path.style.transition = 'stroke-dashoffset 900ms cubic-bezier(.3,.7,.2,1)';
        path.style.strokeDashoffset = 0;
        path.addEventListener('transitionend', () => { path.style.strokeDasharray = ''; path.style.transition = ''; }, { once: true });
      }
    });
  }

  function counts() {
    const vals = Object.values(state);
    const review = vals.filter(s => s.status === 'proposed').length;
    $('#t-review').textContent = review;
    $('#nav-count').textContent = review;
    $('#t-approved').textContent = vals.filter(s => s.status === 'approved').length;
    $('#t-rejected').textContent = vals.filter(s => s.status === 'rejected').length;
    let used = 0;
    missions.forEach(m => { if (state[m.id].status === 'approved') used += plan(m).uses.filter(u => assets[u].status === 'ready').length; });
    $('#f-ready').textContent = Object.values(assets).filter(a => a.status === 'ready').length - used;
    $('#f-busy').textContent = BUSY_ELSEWHERE + used;
    $('#clock').textContent = time();
    $('#nav-log').textContent = log.length;
  }

  function renderLog() {
    $('#log-empty').hidden = log.length > 0;
    $('#log-list').innerHTML = log.slice().reverse().map(e => `<li><span class="lt">${e.t}</span><div><b>${e.what}</b> ${e.title}${e.note ? `<span class="ln">${e.note}</span>` : ''}<span class="ln">Reasons shown: ${e.why}</span></div></li>`).join('');
  }

  function render(focusSel, animateId) {
    list.innerHTML = missions.map(card).join('');
    drawRoutes(animateId);
    counts();
    renderLog();
    if (focusSel) { const el = list.querySelector(focusSel); if (el) el.focus(); }
  }

  function record(what, m, extra) {
    minutes += 1;
    log.push({ t: time(), what, title: m.title, note: extra, why: m.reasons.slice(0, 2).join('; ') });
  }

  list.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const li = btn.closest('.mission');
    const m = missions.find(x => x.id === li.dataset.id);
    const s = state[m.id];
    const act = btn.dataset.act;
    s.error = null;

    if (act === 'select') { selected = selected === m.id ? null : m.id; render(`[data-id="${m.id}"] .head`); return; }
    if (act === 'approve') {
      if (hasConflict(m)) { s.error = 'Resolve the conflict first: choose another option under Edit.'; s.panel = 'edit'; render(`[data-id="${m.id}"] [data-act="edit"]`); return; }
      s.status = 'approved'; s.panel = null;
      record('Approved', m, plan(m).note);
      s.at = time();
      render(`[data-id="${m.id}"] [data-act="undo"]`, m.id); return;
    }
    if (act === 'edit') { s.panel = s.panel === 'edit' ? null : 'edit'; render(`[data-id="${m.id}"] [data-act="edit"]`); return; }
    if (act === 'reject') { s.panel = s.panel === 'reject' ? null : 'reject'; s.rejectError = null; render(s.panel ? `#why-${m.id}` : `[data-id="${m.id}"] [data-act="reject"]`); return; }
    if (act === 'close') { s.panel = null; render(`[data-id="${m.id}"] [data-act="approve"]`); return; }
    if (act === 'confirm-reject') {
      const txt = (s.draft || '').trim();
      if (!txt) { s.rejectError = 'Enter a reason so the next shift knows why.'; render(`#why-${m.id}`); return; }
      s.status = 'rejected'; s.reason = txt; s.panel = null;
      record('Rejected', m, `Reason: ${txt}`);
      s.at = time();
      render(`[data-id="${m.id}"] [data-act="undo"]`); return;
    }
    if (act === 'undo') {
      const was = s.status;
      s.status = 'proposed';
      record(`Undid ${was === 'approved' ? 'approval of' : 'rejection of'}`, m);
      render(`[data-id="${m.id}"] [data-act="approve"]`); return;
    }
  });

  list.addEventListener('change', e => {
    if (e.target.type !== 'radio') return;
    const m = missions.find(x => x.id === e.target.closest('.mission').dataset.id);
    state[m.id].fix = m.conflict.options.find(o => o.id === e.target.value);
    state[m.id].error = null;
    render(`input[name="fix-${m.id}"][value="${e.target.value}"]`);
  });

  list.addEventListener('input', e => {
    if (e.target.tagName !== 'TEXTAREA') return;
    const m = missions.find(x => x.id === e.target.closest('.mission').dataset.id);
    state[m.id].draft = e.target.value;
    if (state[m.id].rejectError && e.target.value.trim()) {
      state[m.id].rejectError = null;
      const err = e.target.parentElement.querySelector('.err');
      if (err) err.remove();
    }
  });

  const themeBtn = $('#theme');
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    themeBtn.textContent = t === 'dark' ? 'Light view' : 'Dark view';
    try { localStorage.setItem('lantern-theme', t); } catch (_) {}
  }
  themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  try { const t = localStorage.getItem('lantern-theme'); if (t) setTheme(t); } catch (_) {}

  render();
})();
