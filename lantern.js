{
  const P = {
    base:     [44.108, 9.840],
    depot:    [44.113, 9.960],
    airfield: [44.062, 10.020],
    care:     [44.149, 9.770],
    front:    [44.165, 9.752],
    village:  [44.158, 9.887],
    bridge:   [44.150, 9.900],
    camp:     [44.052, 9.982]
  };

  const assets = {
    'HEL-2':  { name: 'Rescue helicopter', icon: 'helicopter', at: 'Base La Spezia', status: 'ready' },
    'BUS-14': { name: 'Evacuation bus, 40 seats', icon: 'bus', at: 'Base La Spezia', status: 'ready' },
    'HEL-5':  { name: 'Heavy helicopter with bucket', icon: 'helicopter', at: 'Base La Spezia', status: 'ready' },
    'CAN-21': { name: 'Canadair water plane', icon: 'plane', at: 'Luni airfield', status: 'lent' },
    'TRK-07': { name: 'Truck, sandbags and 2 pumps', icon: 'truck', at: 'Depot Sarzana', status: 'ready' },
    'VOL-3':  { name: 'Volunteer team of 8', icon: 'users', at: 'Base La Spezia', status: 'ready' },
    'VAN-2':  { name: 'Loudspeaker van', icon: 'speakerphone', at: 'Base La Spezia', status: 'ready' },
    'AMB-6':  { name: 'Ambulance', icon: 'ambulance', at: 'Base La Spezia', status: 'ready' }
  };

  const missions = [
    {
      id: 'm1', hazard: 'fire', icon: 'home-heart', priority: 'Critical',
      title: 'Evacuate the care home', place: 'Riccò del Golfo',
      summary: '28 residents, 9 of them on stretchers. The fire front is 1.2 km away and moving towards them.',
      asked: ['Mayor of Riccò del Golfo', '13:52'],
      uses: ['HEL-2', 'BUS-14'], eta: '14:31', route: [P.base, [44.130, 9.805], P.care],
      reasons: ['Fire front 1.2 km away, moving south-west with the wind', 'Closest helicopter that is ready; its crew has 5 hours of flying left', 'The road to the home is still open for the bus']
    },
    {
      id: 'm2', hazard: 'fire', icon: 'droplet', priority: 'High',
      title: 'Water drops on the fire front', place: 'Hills above Riccò',
      summary: 'Slow the south-east edge of the fire to protect the care home and two villages below it.',
      asked: ['Fire service, incident command', '13:47'],
      uses: ['CAN-21'], eta: '14:38', route: [P.airfield, [44.120, 9.880], P.front],
      reasons: ['Wind from the north-east at 25 km/h, easing after 16:00', 'A Canadair plane drops the most water per run'],
      conflict: {
        text: 'The Canadair plane is lent to Sardinia until 18:00.',
        options: [
          { id: 'a', label: 'Send the heavy helicopter instead', detail: 'Ready at Base La Spezia. Smaller loads, but it arrives 14 minutes sooner.', uses: ['HEL-5'], eta: '14:24', route: [P.base, [44.140, 9.790], P.front], note: 'Swapped the lent Canadair for the heavy helicopter' },
          { id: 'b', label: 'Wait for the Canadair', detail: 'Back from Sardinia at 18:00. The fire may reach the care home first.', uses: ['CAN-21'], eta: '18:25', route: [P.airfield, [44.120, 9.880], P.front], note: 'Kept the Canadair, scheduled after it returns at 18:00' }
        ]
      }
    },
    {
      id: 'm3', hazard: 'flood', icon: 'wall', priority: 'High',
      title: 'Sandbags and pumps to Ceparana', place: 'Vara and Magra rivers',
      summary: '41 homes sit in the flood zone where the Vara meets the Magra. The river is expected to peak around 18:00.',
      asked: ['Town hall of Bolano', '13:58'],
      uses: ['TRK-07'], eta: '14:40', route: [P.depot, [44.135, 9.930], P.bridge, P.village],
      reasons: ['River peak expected around 18:00', 'The truck is loaded and ready at the Sarzana depot'],
      conflict: {
        text: 'The route crosses the Vara bridge, closed at 13:40.',
        options: [
          { id: 'a', label: 'Take the southern road', detail: 'Avoids the closed bridge. 22 minutes longer.', uses: ['TRK-07'], eta: '15:02', route: [P.depot, [44.115, 9.915], [44.130, 9.892], P.village], note: 'Rerouted along the southern road to avoid the closed bridge' }
        ]
      }
    },
    {
      id: 'm4', hazard: 'flood', icon: 'tent', priority: 'Medium',
      title: 'Move the campsite guests', place: 'Mouth of the Magra',
      summary: 'About 250 guests, most of them tourists, camp in the flood-risk zone at the river mouth. There is time for a calm move.',
      asked: ['Campsite manager', '14:01'],
      uses: ['VOL-3', 'VAN-2'], eta: '14:29', route: [P.base, [44.075, 9.930], P.camp],
      reasons: ['The campsite is inside the flood-risk zone', 'Storm peak expected between 17:00 and 19:00']
    }
  ];

  const state = {};
  for (const m of missions) state[m.id] = { status: 'open', fix: null, panel: null };
  let selected = 'm1';
  let minutes = 14 * 60 + 5;
  const log = [];
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const time = () => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const plan = m => state[m.id].fix || m;
  const needsFix = m => !!m.conflict && !state[m.id].fix;
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ---------- map ---------- */
  const map = L.map('map', { zoomControl: false, attributionControl: true, zoomSnap: 0.1 });
  const tiles = {
    light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
  };
  let tileLayer = null;
  const setTiles = t => {
    if (tileLayer) map.removeLayer(tileLayer);
    tileLayer = L.tileLayer(tiles[t], { maxZoom: 18, subdomains: 'abcd', attribution: '&copy; OpenStreetMap contributors &copy; CARTO' }).addTo(map);
  };

  const burned = [[44.197, 9.713], [44.203, 9.724], [44.200, 9.736], [44.204, 9.748], [44.196, 9.758], [44.189, 9.767], [44.180, 9.764], [44.171, 9.762], [44.166, 9.755], [44.161, 9.742], [44.164, 9.731], [44.168, 9.718], [44.181, 9.711]];
  const flood1 = [[44.176, 9.874], [44.171, 9.899], [44.151, 9.916], [44.139, 9.906], [44.154, 9.879]];
  const flood2 = [[44.062, 9.972], [44.056, 9.992], [44.042, 9.990], [44.047, 9.970]];
  const hazards = L.layerGroup().addTo(map);
  const routes = L.layerGroup().addTo(map);
  const pins = L.layerGroup().addTo(map);

  function drawHazards() {
    hazards.clearLayers();
    const fire = cssVar('--fire'), flood = cssVar('--flood');
    L.polygon(burned, { color: fire, weight: 1.5, fillColor: fire, fillOpacity: 0.18 }).addTo(hazards);
    L.polyline([[44.171, 9.762], [44.165, 9.752], [44.161, 9.742]], { color: fire, weight: 5, lineCap: 'round' }).addTo(hazards);
    for (const f of [flood1, flood2]) L.polygon(f, { color: flood, weight: 1.5, dashArray: '5 5', fillColor: flood, fillOpacity: 0.16 }).addTo(hazards);
  }

  const pin = (ll, icon, label, cls = '') => L.marker(ll, {
    icon: L.divIcon({ className: '', html: `<div class="pin ${cls}"><span class="pi"><i class="ti ti-${icon}"></i></span><span class="pl">${label}</span></div>`, iconSize: [0, 0] }),
    keyboard: false
  });

  function drawPins() {
    pins.clearLayers();
    pin(P.base, 'building-community', 'Base La Spezia', 'base').addTo(pins);
    pin(P.depot, 'building-warehouse', 'Depot Sarzana', 'base').addTo(pins);
    pin(P.airfield, 'plane', 'Luni airfield', 'base lent').addTo(pins);
    pin(P.bridge, 'barrier-block', 'Vara bridge closed', 'closed').addTo(pins);
    for (const m of missions) {
      const end = m.id === 'm2' ? P.front : m.route[m.route.length - 1];
      const k = pin(end, m.icon, m.title, `target ${m.hazard} ${m.id === selected ? 'sel' : ''} ${state[m.id].status}`);
      k.on('click', () => select(m.id, true));
      k.addTo(pins);
    }
  }

  let animating = null;
  function drawRoutes() {
    routes.clearLayers();
    const order = missions.filter(m => m.id !== selected).concat(missions.find(m => m.id === selected));
    for (const m of order) {
      const s = state[m.id];
      if (s.status === 'rejected') continue;
      const sel = m.id === selected;
      const color = needsFix(m) ? cssVar('--warn') : cssVar(m.hazard === 'fire' ? '--fire' : '--flood');
      const line = L.polyline(plan(m).route, {
        color, weight: sel ? 5 : 3, opacity: sel ? 1 : 0.35,
        dashArray: s.status === 'approved' ? null : '10 9', lineCap: 'round', lineJoin: 'round'
      }).addTo(routes);
      line.on('click', () => select(m.id, true));
      if (animating === m.id && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const el = line.getElement();
        if (el) {
          const len = el.getTotalLength();
          el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
          el.getBoundingClientRect();
          el.style.transition = 'stroke-dashoffset 1s cubic-bezier(.3,.7,.2,1)';
          el.style.strokeDashoffset = 0;
        }
      }
    }
    animating = null;
  }

  const pad = () => ({ paddingTopLeft: [30, 100], paddingBottomRight: [90, 90] });
  const fitAll = () => map.fitBounds(L.latLngBounds([...burned, P.airfield, P.camp, P.depot, P.base]), pad());

  /* ---------- panels ---------- */
  function badge(m) {
    const s = state[m.id];
    if (s.status === 'approved') return '<span class="tag ok"><i class="ti ti-check"></i>Approved</span>';
    if (s.status === 'rejected') return '<span class="tag off"><i class="ti ti-x"></i>Rejected</span>';
    if (needsFix(m)) return '<span class="tag warn"><i class="ti ti-alert-triangle"></i>Needs a fix</span>';
    return `<span class="tag ${m.priority === 'Critical' ? 'crit' : 'plain'}">${m.priority}</span>`;
  }

  function renderList() {
    $('#missions').innerHTML = missions.map(m => `
      <li><button class="mc ${m.id === selected ? 'sel' : ''} ${state[m.id].status}" data-id="${m.id}" aria-pressed="${m.id === selected}">
        <span class="mi ${m.hazard}"><i class="ti ti-${m.icon}"></i></span>
        <span class="mb">
          <span class="mt">${m.title}</span>
          <span class="mp"><i class="ti ti-map-pin"></i>${m.place}</span>
          <span class="mu">${plan(m).uses.map(u => `<i class="ti ti-${assets[u].icon}" title="${assets[u].name}"></i>`).join('')}<span class="eta"><i class="ti ti-clock"></i>${plan(m).eta}</span></span>
        </span>
        ${badge(m)}
      </button></li>`).join('');
  }

  function renderDetail() {
    const m = missions.find(x => x.id === selected);
    const s = state[m.id];
    const p = plan(m);
    const uses = p.uses.map(u => {
      const a = assets[u];
      return `<li><span class="ai"><i class="ti ti-${a.icon}"></i></span><span class="an"><b>${a.name}</b><span>${a.at}</span></span><span class="st ${a.status}">${a.status === 'lent' ? 'Lent out' : 'Ready'}</span></li>`;
    }).join('');

    let foot;
    if (s.status !== 'open') {
      foot = `<div class="done ${s.status}"><i class="ti ti-${s.status === 'approved' ? 'circle-check' : 'circle-x'}"></i><p>${s.status === 'approved'
        ? `Approved at ${s.at}. On the way, arriving ${p.eta}.`
        : `Rejected at ${s.at}: ${esc(s.reason)}. Back in the request queue.`}</p><button class="btn quiet sm" data-act="undo"><i class="ti ti-arrow-back-up"></i>Undo</button></div>`;
    } else {
      let panel = '';
      if (s.panel === 'change' && m.conflict) {
        panel = `<fieldset class="change"><legend>Choose a fix</legend>${m.conflict.options.map(o => `<label class="opt"><input type="radio" name="fix" value="${o.id}"><span><b>${o.label}</b><span>${o.detail} Arrives ${o.eta}.</span></span></label>`).join('')}</fieldset>`;
      } else if (s.panel === 'change') {
        panel = '<p class="muted">Lantern found no better vehicle or route for this mission right now.</p>';
      }
      if (s.panel === 'reject') {
        panel = `<div class="reject"><label for="why">Why are you rejecting it?</label><textarea id="why" rows="2" placeholder="The fire service is covering it with their own crews">${esc(s.draft || '')}</textarea>${s.rejectError ? `<p class="err" role="alert">${s.rejectError}</p>` : ''}<div class="row"><button class="btn danger" data-act="confirm-reject">Reject mission</button><button class="btn quiet" data-act="cancel">Cancel</button></div></div>`;
      }
      const note = needsFix(m)
        ? `<div class="note warn"><i class="ti ti-alert-triangle"></i><span><b>Needs a fix.</b> ${m.conflict.text}</span></div>`
        : s.fix ? `<div class="note ok"><i class="ti ti-circle-check"></i><span><b>Fixed.</b> ${s.fix.note}.</span></div>` : '';
      foot = `${note}${panel}${s.error ? `<p class="err" role="alert">${s.error}</p>` : ''}
        <div class="actions">
          <button class="btn ${needsFix(m) ? 'quiet' : 'go'}" data-act="approve"><i class="ti ti-check"></i>Approve</button>
          <button class="btn ${needsFix(m) ? 'go' : 'quiet'}" data-act="change" aria-expanded="${s.panel === 'change'}"><i class="ti ti-${needsFix(m) ? 'tool' : 'adjustments'}"></i>${needsFix(m) ? 'Fix it' : 'Change'}</button>
          <button class="btn quiet" data-act="reject" aria-expanded="${s.panel === 'reject'}"><i class="ti ti-x"></i>Reject</button>
        </div>`;
    }

    $('#detail-body').innerHTML = `
      <div class="dscroll">
        <div class="dh">
          <span class="mi lg ${m.hazard}"><i class="ti ti-${m.icon}"></i></span>
          <div><p class="kind">${m.hazard === 'fire' ? 'Wildfire' : 'Flood'} relief, ${m.priority.toLowerCase()} priority</p><h2>${m.title}</h2><p class="place"><i class="ti ti-map-pin"></i>${m.place}</p></div>
        </div>
        <p class="sum">${m.summary}</p>
        <ol class="tl">
          <li><i class="ti ti-inbox"></i><span>Requested by ${m.asked[0]}</span><b>${m.asked[1]}</b></li>
          <li><i class="ti ti-sparkles"></i><span>Suggested by Lantern</span><b>14:04</b></li>
          <li class="${s.status === 'approved' ? 'on' : ''}"><i class="ti ti-map-pin-check"></i><span>${s.status === 'approved' ? 'Arrives' : 'Would arrive'}</span><b>${p.eta}</b></li>
        </ol>
        <h3>What it sends</h3>
        <ul class="uses">${uses}</ul>
        <h3>Why Lantern suggests it</h3>
        <ul class="why">${m.reasons.map(r => `<li>${r}</li>`).join('')}</ul>
      </div>
      <div class="dfoot">${foot}</div>`;
  }

  function renderCounts() {
    const n = st => missions.filter(m => state[m.id].status === st).length;
    let used = 0;
    for (const m of missions) if (state[m.id].status === 'approved') used += plan(m).uses.filter(u => assets[u].status === 'ready').length;
    $('#n-open').textContent = $('#k-open').textContent = n('open');
    $('#n-ok').textContent = n('approved');
    $('#n-no').textContent = n('rejected');
    $('#k-ready').textContent = Object.values(assets).filter(a => a.status === 'ready').length - used;
    $('#clock').textContent = time();
    $('#n-log').textContent = log.length;
    $('#log-empty').hidden = log.length > 0;
    $('#log-list').innerHTML = log.slice().reverse().map(e => `<li><span class="lt">${e.t}</span><span class="li ${e.kind}"><i class="ti ti-${e.kind === 'ok' ? 'check' : e.kind === 'no' ? 'x' : 'arrow-back-up'}"></i></span><div><b>${e.what}</b><span>${e.title}</span>${e.note ? `<span class="lnote">${esc(e.note)}</span>` : ''}</div></li>`).join('');
  }

  function render(focus) {
    renderList(); renderDetail(); renderCounts(); drawRoutes(); drawPins();
    if (focus) { const el = document.querySelector(focus); if (el) el.focus(); }
  }

  function select(id, fromMap) {
    selected = id;
    showTab('m');
    render(fromMap ? null : `.mc[data-id="${id}"]`);
    const m = missions.find(x => x.id === id);
    map.flyToBounds(L.latLngBounds(plan(m).route.concat(m.id === 'm2' ? burned : [])), { ...pad(), maxZoom: 12.5, duration: 0.8 });
  }

  function record(what, m, kind, note) { minutes += 1; log.push({ t: time(), what, title: m.title, kind, note }); }

  /* ---------- events ---------- */
  $('#missions').addEventListener('click', e => { const b = e.target.closest('.mc'); if (b) select(b.dataset.id); });

  $('#detail-body').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const m = missions.find(x => x.id === selected), s = state[m.id], act = b.dataset.act;
    s.error = null;
    if (act === 'approve') {
      if (needsFix(m)) { s.error = 'Fix the problem first: pick one of the options above.'; s.panel = 'change'; render('input[name="fix"]'); return; }
      s.status = 'approved'; s.panel = null; record('Approved', m, 'ok', s.fix && s.fix.note); s.at = time();
      animating = m.id; render('[data-act="undo"]'); return;
    }
    if (act === 'change') { s.panel = s.panel === 'change' ? null : 'change'; render('[data-act="change"]'); return; }
    if (act === 'reject') { s.panel = s.panel === 'reject' ? null : 'reject'; s.rejectError = null; render(s.panel ? '#why' : '[data-act="reject"]'); return; }
    if (act === 'cancel') { s.panel = null; render('[data-act="reject"]'); return; }
    if (act === 'confirm-reject') {
      const txt = (s.draft || '').trim();
      if (!txt) { s.rejectError = 'Write a short reason so the next shift knows why.'; render('#why'); return; }
      s.status = 'rejected'; s.reason = txt; s.panel = null; record('Rejected', m, 'no', `Reason: ${txt}`); s.at = time();
      render('[data-act="undo"]'); return;
    }
    if (act === 'undo') { const was = s.status; s.status = 'open'; record(was === 'approved' ? 'Undid approval' : 'Undid rejection', m, 'undo'); render('[data-act="approve"]'); }
  });

  $('#detail-body').addEventListener('change', e => {
    if (e.target.name !== 'fix') return;
    const m = missions.find(x => x.id === selected);
    state[m.id].fix = m.conflict.options.find(o => o.id === e.target.value);
    state[m.id].panel = null;
    render('[data-act="approve"]');
    map.flyToBounds(L.latLngBounds(plan(m).route), { ...pad(), maxZoom: 12.5, duration: 0.8 });
  });

  $('#detail-body').addEventListener('input', e => {
    if (e.target.id !== 'why') return;
    const s = state[selected]; s.draft = e.target.value;
    if (s.rejectError && s.draft.trim()) { s.rejectError = null; const err = e.target.parentElement.querySelector('.err'); if (err) err.remove(); }
  });

  function showTab(t) {
    $('#tab-m').setAttribute('aria-selected', t === 'm');
    $('#tab-l').setAttribute('aria-selected', t === 'l');
    $('#detail-body').hidden = t !== 'm';
    $('#log-body').hidden = t !== 'l';
  }
  $('#tab-m').addEventListener('click', () => showTab('m'));
  $('#tab-l').addEventListener('click', () => showTab('l'));

  $('#zin').addEventListener('click', () => map.zoomIn());
  $('#zout').addEventListener('click', () => map.zoomOut());
  $('#fit').addEventListener('click', fitAll);

  const themeBtn = $('#theme');
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    themeBtn.innerHTML = `<i class="ti ti-${t === 'light' ? 'moon' : 'sun'}"></i>`;
    themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    setTiles(t); drawHazards(); drawRoutes();
    try { localStorage.setItem('lantern-theme', t); } catch (_) {}
  }
  themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));

  let start = 'light';
  try { const t = localStorage.getItem('lantern-theme'); if (t === 'dark') start = t; } catch (_) {}
  fitAll();
  setTheme(start);
  render();
}
