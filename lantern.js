{
  const assets = {
    'HEL-2':  { name: 'Rescue helicopter', from: 'Base Aurea', status: 'ready' },
    'BUS-14': { name: 'Evacuation bus, 40 seats', from: 'Base Aurea', status: 'ready' },
    'HEL-5':  { name: 'Heavy helicopter with water bucket', from: 'Base Aurea', status: 'ready' },
    'CAN-21': { name: 'Canadair water plane', from: 'Airfield Luni', status: 'lent' },
    'TRK-07': { name: 'Truck with sandbags and 2 pumps', from: 'Depot Nord', status: 'ready' },
    'VOL-3':  { name: 'Volunteer team of 8', from: 'Base Aurea', status: 'ready' },
    'VAN-2':  { name: 'Loudspeaker van', from: 'Base Aurea', status: 'ready' },
    'AMB-6':  { name: 'Ambulance', from: 'Base Aurea', status: 'ready' }
  };

  const missions = [
    {
      id: 'm1', hazard: 'fire', priority: 'Critical',
      short: 'Evacuate the care home', title: 'Evacuate Casa Serena care home',
      summary: '28 residents, 9 on stretchers. The fire is 1.2 km away and moving towards them.',
      asked: 'Asked by the mayor of Valmora at 13:52',
      uses: ['HEL-2', 'BUS-14'], eta: '14:31',
      route: 'M130 300 C260 250 420 230 560 255',
      reasons: ['Fire front is 1.2 km away and moving south-west', 'The helicopter is the closest one ready; its crew has 5 hours of flying left', 'Road SP12 to the home is still open']
    },
    {
      id: 'm2', hazard: 'fire', priority: 'High',
      short: 'Water drops on the fire', title: 'Water drops on the Monte Ferro fire front',
      summary: 'Slow the fire on its south-west edge, which protects the care home and two villages.',
      asked: 'Asked by the fire service at 13:47',
      uses: ['CAN-21'], eta: '14:38',
      route: 'M50 590 C200 420 450 260 640 232',
      reasons: ['Wind from the north-east at 25 km/h, easing after 16:00', 'A Canadair plane drops the most water per run'],
      conflict: {
        text: 'The Canadair plane is lent to Sardinia until 18:00.',
        options: [
          { id: 'a', label: 'Send the heavy helicopter instead', detail: 'Ready at Base Aurea. Smaller loads, but it arrives sooner.', uses: ['HEL-5'], eta: '14:24', route: 'M130 290 C300 180 480 160 620 205', note: 'Swapped the lent Canadair for the heavy helicopter' },
          { id: 'b', label: 'Wait for the Canadair', detail: 'Back from Sardinia at 18:00. The fire may reach the care home first.', uses: ['CAN-21'], eta: '18:25', route: 'M50 590 C200 420 450 260 640 232', note: 'Kept the Canadair, scheduled after it returns at 18:00' }
        ]
      }
    },
    {
      id: 'm3', hazard: 'flood', priority: 'High',
      short: 'Sandbags to Borgo Ròvere', title: 'Sandbags and pumps to Borgo Ròvere',
      summary: '41 homes sit in the flood zone. The river is expected to peak around 18:00.',
      asked: 'Asked by the town hall at 13:58',
      uses: ['TRK-07'], eta: '14:40',
      route: 'M470 100 C450 170 430 240 400 300 C380 340 360 360 330 380',
      reasons: ['River level expected to peak around 18:00', 'The truck is loaded and ready at Depot Nord'],
      conflict: {
        text: 'The route crosses Ponte Vecchio, which closed at 13:40.',
        options: [
          { id: 'a', label: 'Take the west road', detail: 'Avoids the closed bridge. 22 minutes longer.', uses: ['TRK-07'], eta: '15:02', route: 'M470 100 C380 110 300 180 240 260 C220 300 240 350 330 380', note: 'Rerouted along the west road to avoid the closed bridge' }
        ]
      }
    },
    {
      id: 'm4', hazard: 'flood', priority: 'Medium',
      short: 'Move campsite guests', title: 'Warn and move the guests at Campeggio Le Rive',
      summary: 'About 250 guests, most of them tourists, at the river mouth. There is time for a calm move before the storm peaks.',
      asked: 'Asked by the campsite manager at 14:01',
      uses: ['VOL-3', 'VAN-2'], eta: '14:29',
      route: 'M125 312 C130 380 170 440 220 470',
      reasons: ['The campsite is inside the flood-risk zone', 'Storm peak expected between 17:00 and 19:00']
    }
  ];

  const state = {};
  for (const m of missions) state[m.id] = { status: 'open', fix: null, panel: null };
  let selected = 'm1';
  let minutes = 14 * 60 + 5;
  const log = [];
  const $ = s => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const time = () => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const plan = m => { const f = state[m.id].fix; return f ? f : m; };
  const needsFix = m => !!m.conflict && !state[m.id].fix;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function pill(m) {
    const s = state[m.id];
    if (s.status === 'approved') return '<span class="pill ok">Approved</span>';
    if (s.status === 'rejected') return '<span class="pill off">Rejected</span>';
    if (needsFix(m)) return '<span class="pill warn">Needs a fix</span>';
    return `<span class="pill ${m.priority === 'Critical' ? 'crit' : 'plain'}">${m.priority === 'Critical' ? 'Critical' : 'Ready'}</span>`;
  }

  function renderList() {
    $('#missions').innerHTML = missions.map(m => `
      <li><button class="mrow ${selected === m.id ? 'sel' : ''} ${state[m.id].status}" data-id="${m.id}" aria-pressed="${selected === m.id}">
        <i class="dot ${m.hazard}" aria-label="${m.hazard === 'fire' ? 'Fire' : 'Flood'}"></i>
        <span class="mt"><b>${m.short}</b><span>${m.priority} priority, arrives ${plan(m).eta}</span></span>
        ${pill(m)}
      </button></li>`).join('');
  }

  function renderDetail() {
    const m = missions.find(x => x.id === selected);
    const s = state[m.id];
    const p = plan(m);
    const uses = p.uses.map(u => `<li><span>${assets[u].name}</span><span class="from">from ${assets[u].from}${assets[u].status === 'lent' ? ', lent out' : ''}</span></li>`).join('');
    let actions = '';

    if (s.status === 'approved' || s.status === 'rejected') {
      actions = `<div class="done ${s.status}"><p>${s.status === 'approved'
        ? `Approved at ${s.at}. On the way, arriving ${p.eta}.`
        : `Rejected at ${s.at}: ${esc(s.reason)}. The request goes back to the queue.`}</p><button class="pill-btn" data-act="undo">Undo</button></div>`;
    } else {
      let panel = '';
      if (s.panel === 'change') {
        const opts = m.conflict ? m.conflict.options : [];
        panel = `<fieldset class="change"><legend>Choose a change</legend>${opts.length
          ? opts.map(o => `<label class="opt"><input type="radio" name="fix" value="${o.id}" ${s.fix && s.fix.id === o.id ? 'checked' : ''}><span><b>${o.label}</b><span>${o.detail} Arrives ${o.eta}.</span></span></label>`).join('')
          : '<p class="muted">There is no better option than this plan right now.</p>'}</fieldset>`;
      }
      if (s.panel === 'reject') {
        panel = `<div class="reject"><label for="why">Why are you rejecting it?</label><textarea id="why" rows="2" placeholder="The fire service is covering it with their own crews">${esc(s.draft || '')}</textarea>${s.rejectError ? `<p class="err" role="alert">${s.rejectError}</p>` : ''}<div class="row"><button class="btn danger" data-act="confirm-reject">Reject mission</button><button class="pill-btn" data-act="cancel">Cancel</button></div></div>`;
      }
      const fixNote = needsFix(m)
        ? `<div class="note warn"><b>Needs a fix.</b> ${m.conflict.text}</div>`
        : s.fix ? `<div class="note ok"><b>Fixed.</b> ${s.fix.note}.</div>` : '';
      actions = `${fixNote}${panel}${s.error ? `<p class="err" role="alert">${s.error}</p>` : ''}
        <div class="actions">
          <button class="btn ${needsFix(m) ? 'quiet' : 'go'}" data-act="approve">Approve</button>
          <button class="btn ${needsFix(m) ? 'go' : 'quiet'}" data-act="change" aria-expanded="${s.panel === 'change'}">${needsFix(m) ? 'Fix it' : 'Change'}</button>
          <button class="btn quiet" data-act="reject" aria-expanded="${s.panel === 'reject'}">Reject</button>
        </div>`;
    }

    $('#detail-body').innerHTML = `
      <div class="dhead"><i class="dot ${m.hazard}"></i><span>${m.priority} priority, ${m.hazard === 'fire' ? 'wildfire' : 'flood'}</span><span class="eta">Arrives <b>${p.eta}</b></span></div>
      <h2 class="dtitle">${m.title}</h2>
      <p class="dsum">${m.summary}</p>
      <p class="asked">${m.asked}</p>
      <h3>What it sends</h3>
      <ul class="uses">${uses}</ul>
      <details class="why"><summary>Why Lantern suggests this</summary><ul>${m.reasons.map(r => `<li>${r}</li>`).join('')}</ul></details>
      ${actions}`;
  }

  function drawRoutes(animate) {
    const g = $('#routes');
    g.textContent = '';
    const order = missions.filter(m => m.id !== selected).concat(missions.filter(m => m.id === selected));
    for (const m of order) {
      if (state[m.id].status === 'rejected') continue;
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', plan(m).route);
      path.setAttribute('class', `route ${m.hazard} ${state[m.id].status} ${m.id === selected ? 'sel' : 'dim'} ${needsFix(m) ? 'warn' : ''}`);
      g.appendChild(path);
      if (animate === m.id && !reduce) {
        const len = path.getTotalLength();
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;
        path.getBoundingClientRect();
        path.style.transition = 'stroke-dashoffset 900ms cubic-bezier(.3,.7,.2,1)';
        path.style.strokeDashoffset = 0;
        path.addEventListener('transitionend', () => { path.style.strokeDasharray = ''; path.style.transition = ''; }, { once: true });
      }
    }
  }

  function renderCounts() {
    const open = missions.filter(m => state[m.id].status === 'open').length;
    let used = 0;
    for (const m of missions) if (state[m.id].status === 'approved') used += plan(m).uses.filter(u => assets[u].status === 'ready').length;
    $('#k-decide').textContent = open;
    $('#k-ready').textContent = Object.values(assets).filter(a => a.status === 'ready').length - used;
    $('#clock').textContent = time();
    $('#task-text').innerHTML = open
      ? `Your task: decide on <em>${open} suggested mission${open > 1 ? 's' : ''}</em>. Start with the most urgent.`
      : 'All missions are decided. Your choices and their reasons are in the decision log.';
  }

  function renderLog() {
    $('#log-empty').hidden = log.length > 0;
    $('#log-list').innerHTML = log.slice().reverse().map(e => `<li><span class="lt">${e.t}</span><div><b>${e.what}</b> ${e.title}${e.note ? `<span class="ln">${esc(e.note)}</span>` : ''}</div></li>`).join('');
  }

  function render(focus, animate) {
    renderList(); renderDetail(); drawRoutes(animate); renderCounts(); renderLog();
    if (focus) { const el = document.querySelector(focus); if (el) el.focus(); }
  }

  function record(what, m, note) {
    minutes += 1;
    log.push({ t: time(), what, title: m.short, note });
  }

  $('#missions').addEventListener('click', e => {
    const b = e.target.closest('.mrow');
    if (!b) return;
    selected = b.dataset.id;
    render(`.mrow[data-id="${selected}"]`);
  });

  $('#detail-body').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const m = missions.find(x => x.id === selected);
    const s = state[m.id];
    const act = b.dataset.act;
    s.error = null;
    if (act === 'approve') {
      if (needsFix(m)) { s.error = 'Fix the problem first: pick one of the options above.'; s.panel = 'change'; render('input[name="fix"]'); return; }
      s.status = 'approved'; s.panel = null;
      record('Approved', m, s.fix && s.fix.note);
      s.at = time();
      render('[data-act="undo"]', m.id); return;
    }
    if (act === 'change') { s.panel = s.panel === 'change' ? null : 'change'; render('[data-act="change"]'); return; }
    if (act === 'reject') { s.panel = s.panel === 'reject' ? null : 'reject'; s.rejectError = null; render(s.panel ? '#why' : '[data-act="reject"]'); return; }
    if (act === 'cancel') { s.panel = null; render('[data-act="reject"]'); return; }
    if (act === 'confirm-reject') {
      const txt = (s.draft || '').trim();
      if (!txt) { s.rejectError = 'Write a short reason so the next shift knows why.'; render('#why'); return; }
      s.status = 'rejected'; s.reason = txt; s.panel = null;
      record('Rejected', m, `Reason: ${txt}`);
      s.at = time();
      render('[data-act="undo"]'); return;
    }
    if (act === 'undo') {
      const was = s.status;
      s.status = 'open';
      record(was === 'approved' ? 'Undid approval:' : 'Undid rejection:', m);
      render('[data-act="approve"]');
    }
  });

  $('#detail-body').addEventListener('change', e => {
    if (e.target.name !== 'fix') return;
    const m = missions.find(x => x.id === selected);
    state[m.id].fix = m.conflict.options.find(o => o.id === e.target.value);
    state[m.id].panel = null;
    render('[data-act="approve"]');
  });

  $('#detail-body').addEventListener('input', e => {
    if (e.target.id !== 'why') return;
    const s = state[selected];
    s.draft = e.target.value;
    if (s.rejectError && s.draft.trim()) { s.rejectError = null; const err = e.target.parentElement.querySelector('.err'); if (err) err.remove(); }
  });

  const themeBtn = $('#theme');
  const setTheme = t => {
    document.documentElement.dataset.theme = t;
    themeBtn.textContent = t === 'light' ? 'Dark mode' : 'Light mode';
    try { localStorage.setItem('lantern-theme', t); } catch (_) {}
  };
  themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
  try { const t = localStorage.getItem('lantern-theme'); if (t === 'dark' || t === 'light') setTheme(t); } catch (_) {}

  render();
}
