{
const CFG = window.PARIS_CONFIG || {};
const ROOM = (CFG.room || 'classe').replace(/[^a-z0-9_-]/gi, '');
const START = 1000, MIN_ODDS = 1.2, MAX_ODDS = 50;

// id, nom, drapeau, cote de départ, groupe
const COUNTRIES = [
  ['irak','Irak','🇮🇶',8,'pro'], ['israel','Israël','🇮🇱',4.0,'fav'], ['ukraine','Ukraine','🇺🇦',4.5,'fav'],
  ['arabie','Arabie saoudite','🇸🇦',10,'pro'], ['inde','Inde','🇮🇳',5.5,'fav'], ['pakistan','Pakistan','🇵🇰',5.5,'fav'],
  ['egypte','Égypte','🇪🇬',5.0,'fav'], ['syrie','Syrie','🇸🇾',4.5,'fav'], ['afghanistan','Afghanistan','🇦🇫',6.0,'fav'],
  ['japon','Japon','🇯🇵',15,'out'], ['bresil','Brésil','🇧🇷',8,'pro'], ['venezuela','Venezuela','🇻🇪',8,'pro'],
  ['algerie','Algérie','🇩🇿',9,'pro'], ['mali','Mali','🇲🇱',10,'pro'], ['ethiopie','Éthiopie','🇪🇹',11,'pro'],
  ['taiwan','Taïwan','🇹🇼',7,'pro'], ['coree_nord','Corée du Nord','🇰🇵',8,'pro'], ['liban','Liban','🇱🇧',7,'pro'],
  ['chine','Chine','🇨🇳',25,'out'], ['mexique','Mexique','🇲🇽',14,'out'], ['indonesie','Indonésie','🇮🇩',15,'out'],
  ['nigeria','Nigeria','🇳🇬',16,'out'], ['soudan','Soudan','🇸🇩',14,'out'], ['kazakhstan','Kazakhstan','🇰🇿',22,'out'],
  ['armenie','Arménie','🇦🇲',18,'out'], ['azerbaidjan','Azerbaïdjan','🇦🇿',18,'out'], ['libye','Libye','🇱🇾',16,'out'],
  ['yemen','Yémen','🇾🇪',32,'fallen'], ['turquie','Turquie','🇹🇷',35,'fallen'],
  ['coree_sud','Corée du Sud','🇰🇷',42,'studied'], ['singapour','Singapour','🇸🇬',42,'studied'],
  ['iran','Iran','🇮🇷',42,'studied'], ['russie','Russie','🇷🇺',42,'studied']
].map(([id, name, flag, base, group]) => ({id, name, flag, base, group}));

// Tous les autres pays du monde (countries-data.js), pariables avec une grosse cote.
const CC = {irak:'IQ', israel:'IL', ukraine:'UA', arabie:'SA', inde:'IN', pakistan:'PK', egypte:'EG', syrie:'SY',
  afghanistan:'AF', japon:'JP', bresil:'BR', venezuela:'VE', algerie:'DZ', mali:'ML', ethiopie:'ET', taiwan:'TW',
  coree_nord:'KP', liban:'LB', chine:'CN', mexique:'MX', indonesie:'ID', nigeria:'NG', soudan:'SD', kazakhstan:'KZ',
  armenie:'AM', azerbaidjan:'AZ', libye:'LY', yemen:'YE', turquie:'TR', coree_sud:'KR', singapour:'SG', iran:'IR', russie:'RU'};
// Cote de départ des autres pays selon leur poids géopolitique : plus un pays pèse
// (puissance, conflit, tension régionale), plus il a de chances d'être donné, donc plus sa cote est basse.
const OTHER_TIERS = {
  12: 'PS',
  15: 'US',
  18: 'CD GL ZA VN QA AE MA',
  20: 'MM SO NE BF BY CU GB DE PH JO EH RW',
  22: 'HT GE RS XK CO CA AU AR TN PL BD TD KE CF DJ MD SS',
  25: 'FR TH ER MZ CM SN CI OM KW CY GR IT ES HU LT LV EE FI DK UZ MY EC NI PA GY BA UG',
  28: 'LK GH AO BH RO SE NO TM TJ KG CL PE BO SV TZ',
  30: 'MN NP KH NZ GT HN BE NL GN MR',
  32: 'IS CH LA TL PG UY PY DO ZW MG BI GA CG BJ AT IE PT CZ SK HR ME MK AL BG',
  35: 'BT BN SR JM GQ SL LR TG ZM SI VA',
  38: 'MT GW BW NA MW',
  42: 'FJ TT CV SC MV LS SZ BZ',
  45: 'MC SM AD LI NR PW MH FM KI TO WS VU SB KN LC VC AG DM GD BB ST'
};
const OTHER_BASE = 40; // pays non listés ci-dessus (Luxembourg, Gambie, Comores, Maurice, Tuvalu, Bahamas…)
const OTHER_ODDS = {};
for (const [o, list] of Object.entries(OTHER_TIERS)) for (const cc of list.split(' ')) OTHER_ODDS[cc] = +o;
const flagOf = cc => String.fromCodePoint(...[...cc].map(ch => 127397 + ch.charCodeAt(0)));
{
  const world = window.WORLD || [], numOf = Object.fromEntries(world.map(([cc, num]) => [cc, num]));
  for (const c of COUNTRIES) { c.cc = CC[c.id]; c.num = numOf[c.cc] || ''; }
  const known = new Set(Object.values(CC));
  for (const [cc, num, name] of world) if (!known.has(cc))
    COUNTRIES.push({id: cc.toLowerCase(), name, flag: flagOf(cc), base: OTHER_ODDS[cc] || OTHER_BASE, group: 'other', cc, num});
}
const MAIN = ['fav', 'pro', 'out'];
// Pays déjà évoqués en cours : mention sur la carte et cote de départ remontée (moins probables).
const TALKED = ['irak', 'japon', 'arabie', 'chine'];
const BY_ID = Object.fromEntries(COUNTRIES.map(c => [c.id, c]));
const BY_NUM = Object.fromEntries(COUNTRIES.filter(c => c.num).map(c => [c.num, c]));
// Aucun pays exclu par défaut : les pays étudiés en cours restent pariables, avec une cote très haute.
const DEFAULT_EXCLUDED = {};
const GROUP_TAG = {fav: ['Favori', 'fav'], pro: ['Probable', ''], out: ['Outsider', 'out'], fallen: ['Déjà tombé', ''], studied: ['Étudié en cours', '']};

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(n).toLocaleString('fr-FR');
const fmtOdds = o => 'x' + o.toFixed(1).replace('.', ',');
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }
};

/* ---------- stockage : Firebase (partagé) ou local (démo) ---------- */
function localStore() {
  const K = 'geobet_' + ROOM;
  const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  let data = read();
  const subs = [];
  const clone = v => v === undefined ? null : JSON.parse(JSON.stringify(v));
  const get = p => p.split('/').reduce((o, k) => o == null ? undefined : o[k], data);
  const put = (p, v) => {
    const ks = p.split('/'); let o = data;
    for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]] = (o[ks[i]] && typeof o[ks[i]] === 'object') ? o[ks[i]] : {};
    if (v == null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = clone(v);
  };
  const emit = () => subs.forEach(s => s.cb(clone(get(s.p))));
  const save = () => { try { localStorage.setItem(K, JSON.stringify(data)); } catch {} emit(); };
  addEventListener('storage', e => { if (e.key === K) { data = read(); emit(); } });
  return {
    on(p, cb) { subs.push({p, cb}); setTimeout(() => cb(clone(get(p)))); },
    async set(p, v) { data = read(); put(p, v); save(); },
    async update(obj) { data = read(); for (const k in obj) put(k, obj[k]); save(); },
    async tx(p, fn) { data = read(); const r = fn(clone(get(p))); if (r === undefined) return false; put(p, r); save(); return true; }
  };
}
function firebaseStore(fb) {
  const db = fb.database();
  const ref = p => db.ref(ROOM + (p ? '/' + p : ''));
  return {
    on(p, cb) { ref(p).on('value', s => cb(s.val()), e => fail(e)); },
    set: (p, v) => ref(p).set(v),
    update: obj => ref('').update(obj),
    tx: (p, fn) => ref(p).transaction(fn).then(r => r.committed)
  };
}
function loadScript(src) {
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
}
function fail(e) {
  console.error(e);
  showBanner('Connexion à la base impossible. Vérifie la config Firebase et les règles (voir LISEZMOI).');
}
function showBanner(t) { const b = $('banner'); b.textContent = t; b.hidden = false; }

/* ---------- état ---------- */
let store, rawGame, players = {}, loaded = {g: false, p: false};
let me = ls.get('geobet_me_' + ROOM);
let prevOdds = {}, oddsFlash = {}, sheetId = null;

function game() {
  const g = Object.assign({status: 'open', result: null, round: 1}, rawGame || {});
  g.excluded = g.exInit ? (g.excluded || {}) : (g.excluded || DEFAULT_EXCLUDED);
  return g;
}
const isExcluded = id => !!game().excluded[id];
const pariables = () => COUNTRIES.filter(c => !isExcluded(c.id));
function bets(p) { return Object.entries((p && p.bets) || {}).map(([id, b]) => ({id, ...b})); }
function stakes() {
  const s = {}, who = {}; let total = 0, bettors = {};
  for (const p of Object.values(players)) for (const b of bets(p)) {
    s[b.c] = (s[b.c] || 0) + b.amt; total += b.amt;
    (bettors[b.c] ||= new Set()).add(p.name);
    const w = (who[b.c] ||= {}); w[p.name] = (w[p.name] || 0) + b.amt;
  }
  return {s, total, bettors, who};
}
// « Qui a misé quoi » sur un pays : « Matthias 650 · Iloé 100 », du plus gros au plus petit.
function whoText(id, st) {
  const w = Object.entries(st.who[id] || {}).sort((a, b) => b[1] - a[1]);
  return w.length ? w.map(([n, a]) => `${esc(n)} ${fmt(a)}`).join(' · ') : '';
}
// Mises d'un joueur regroupées par pays : « 🇪🇬 650 · 🇮🇳 250 ».
function playerBetsText(p) {
  const m = {};
  for (const b of bets(p)) m[b.c] = (m[b.c] || 0) + b.amt;
  return Object.entries(m).sort((a, b) => b[1] - a[1])
    .map(([c, a]) => { const k = BY_ID[c] || {name: c, flag: '🌍'}; return `<span class="fl" tabindex="0" data-n="${esc(k.name)}" aria-label="${esc(k.name)} : ${fmt(a)} jetons">${k.flag} ${fmt(a)}</span>`; }).join(' · ');
}
// Cote en direct : la cote de départ baisse quand un pays attire les jetons,
// et remonte un peu pour les autres quand le pot grossit.
function liveOdds(id, st = stakes()) {
  const c = BY_ID[id]; if (!c) return MAX_ODDS;
  const mine = st.s[id] || 0, others = st.total - mine;
  const o = c.base * (1 + others / (others + 6000) * 0.35) / (1 + mine / 1500);
  return Math.round(Math.min(MAX_ODDS, Math.max(MIN_ODDS, o)) * 10) / 10;
}
// Cote utilisée pour les gains : celle figée à la fermeture des paris (identique pour tous,
// qu'on ait parié en premier ou en dernier). Tant que les paris sont ouverts, c'est la cote en direct.
function oddsOf(id, st) {
  const g = game();
  if (g.status !== 'open' && g.finalOdds && g.finalOdds[id] != null) return g.finalOdds[id];
  return liveOdds(id, st);
}
function snapshotOdds() {
  const st = stakes();
  return Object.fromEntries(COUNTRIES.map(c => [c.id, liveOdds(c.id, st)]));
}
function winnings(p, g = game()) {
  if (g.status !== 'revealed' || !g.result) return 0;
  return bets(p).filter(b => b.c === g.result.id).reduce((t, b) => t + Math.round(b.amt * oddsOf(b.c)), 0);
}
const staked = p => bets(p).reduce((t, b) => t + b.amt, 0);
function worth(p, g = game()) {
  return g.status === 'revealed' ? (p.balance || 0) + winnings(p, g) : (p.balance || 0) + staked(p);
}
const meP = () => me && players[me];

/* ---------- rendu ---------- */
function render() {
  if (!loaded.g || !loaded.p) return;
  if (me && !players[me]) { me = null; ls.set('geobet_me_' + ROOM, null); }
  const g = game(), st = stakes();
  // drapeaux qui bougent
  for (const c of COUNTRIES) {
    const o = oddsOf(c.id, st);
    if (prevOdds[c.id] != null && prevOdds[c.id] !== o) oddsFlash[c.id] = {dir: o < prevOdds[c.id] ? 'dn' : 'up', t: Date.now()};
    prevOdds[c.id] = o;
  }
  renderMe(); renderStatus(g); renderMine(g); renderLists(g, st); renderResult(g); renderBoard(g); renderAdmin(g); updateSheet();
  route();
  maybeReveal(g);
}
function renderMe() {
  const p = meP(), b = $('me');
  b.hidden = !p;
  if (p) b.innerHTML = `${esc(p.name)}<span>${fmt(p.balance)} jetons</span>`;
}
function renderStatus(g) {
  const s = $('status');
  s.className = 'status ' + g.status;
  s.textContent = g.status === 'open' ? 'Paris ouverts : misez avant lundi !' :
    g.status === 'closed' ? 'Paris fermés : cotes définitives. Le prof va annoncer le pays…' :
    `C'est tombé : ${g.result ? g.result.name : '?'}`;
}
function renderMine(g) {
  const p = meP(), el = $('mine');
  if (!p) { el.hidden = true; return; }
  el.hidden = false;
  const bs = bets(p);
  el.innerHTML = `<div class="who"><b>${esc(p.name)}</b><button class="link" data-act="logout">Changer de joueur</button></div>
    <div class="bal"><span>Solde <b>${fmt(p.balance)}</b></span><span>En jeu <b>${fmt(staked(p))}</b></span></div>
    ${bs.length ? `<ul>${bs.sort((a, b) => b.t - a.t).map(b => {
      const c = BY_ID[b.c] || {name: b.c, flag: '🌍'};
      const won = g.status === 'revealed' && g.result && g.result.id === b.c;
      const lost = g.status === 'revealed' && !won;
      const o = oddsOf(b.c);
      return `<li><span>${c.flag}</span><span class="grow">${esc(c.name)} · ${fmt(b.amt)} · cote ${g.status === 'open' ? 'actuelle' : 'finale'} ${fmtOdds(o)}
        ${won ? `<b class="d up">+${fmt(b.amt * o)}</b>` : lost ? `<span class="d dn">perdu</span>` : `<small>→ ${fmt(b.amt * o)}</small>`}</span>
        ${g.status === 'open' ? `<button data-cancel="${esc(b.id)}">Annuler</button>` : ''}</li>`;
    }).join('')}</ul>${g.status === 'open' ? `<p class="fine">Les gains seront calculés avec les cotes au moment où les paris ferment : même règle pour tout le monde, qu'on parie tôt ou tard.</p>` : ''}` : `<p class="fine">Aucun pari pour l'instant. Touche un pays pour miser.</p>`}`;
}
function card(c, st, off) {
  const o = oddsOf(c.id, st), s = st.s[c.id] || 0, n = st.bettors[c.id] ? st.bettors[c.id].size : 0;
  const f = oddsFlash[c.id] && Date.now() - oddsFlash[c.id].t < 4000 ? oddsFlash[c.id] : null;
  const p = meP(), hasMe = p && bets(p).some(b => b.c === c.id);
  const [tl, tc] = GROUP_TAG[c.group] || ['', ''];
  if (off) return `<div class="c"><span class="flag">${c.flag}</span><span class="nm"><b>${esc(c.name)}</b></span><span class="odds">étudié en cours</span></div>`;
  return `<button class="c${hasMe ? ' hasme' : ''}" data-bet="${c.id}">
    <span class="flag">${c.flag}</span>
    <span class="nm"><b>${esc(c.name)}${MAIN.includes(c.group) ? `<span class="tag ${tc}">${tl}</span>` : ''}${TALKED.includes(c.id) ? '<span class="tag talk">Évoqué en cours</span>' : ''}</b>
      <small>${s ? `${fmt(s)} jetons misés · ${n} parieur${n > 1 ? 's' : ''}` : 'Aucune mise'}</small></span>
    <span class="odds">${fmtOdds(o)}${f ? `<i class="${f.dir}">${f.dir === 'dn' ? '▼' : '▲'}</i>` : ''}</span></button>`;
}
let query = '';
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function renderLists(g, st) {
  const ok = c => !query || norm(c.name).includes(query);
  const pa = pariables().filter(ok);
  const sec = (id, arr, off) => {
    $(id).innerHTML = arr.map(c => card(c, st, off)).join('');
    $(id).closest('.grp').hidden = !arr.length;
    return arr.length;
  };
  let n = sec('list', pa.filter(c => MAIN.includes(c.group)).sort((a, b) => oddsOf(a.id, st) - oddsOf(b.id, st)));
  n += sec('fallen', pa.filter(c => c.group === 'fallen'));
  n += sec('studied', pa.filter(c => c.group === 'studied'));
  n += sec('others', pa.filter(c => c.group === 'other').sort((a, b) => oddsOf(a.id, st) - oddsOf(b.id, st) || a.name.localeCompare(b.name, 'fr')));
  n += sec('excluded', Object.entries(g.excluded).map(([id, e]) => ({id, name: e.name, flag: e.flag || '🌍'})).filter(ok), true);
  $('noMatch').hidden = !query || n > 0;
  colorMap(st);
}
$('search').addEventListener('input', () => { query = norm($('search').value.trim()); renderLists(game(), stakes()); });

/* ---------- carte ---------- */
const RAMP = ['#fff1a8', '#ffd60a', '#ff9f1c', '#ff2e63', '#8f0d3f'];
let mode = ls.get('geobet_mode') === 'map' ? 'map' : 'list', mapGeo = null, mapLoad = null, mapSel = null;
function setMode(m) {
  mode = m; ls.set('geobet_mode', m);
  $('mList').classList.toggle('on', m === 'list'); $('mMap').classList.toggle('on', m === 'map');
  $('listsBox').hidden = m !== 'list'; $('mapBox').hidden = m !== 'map';
  if (m === 'map') { if (mapGeo) drawMap(); else ensureMap(); }
}
$('mList').addEventListener('click', () => setMode('list'));
$('mMap').addEventListener('click', () => setMode('map'));
function ensureMap() {
  if (mapLoad) return mapLoad;
  $('mapMsg').hidden = false; $('mapMsg').textContent = 'Chargement de la carte…';
  mapLoad = (async () => {
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js');
      await loadScript('https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js');
      const r = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json');
      if (!r.ok) throw new Error('carte ' + r.status);
      const topo = await r.json();
      mapGeo = topojson.feature(topo, topo.objects.countries).features.filter(f => f.id !== '010');
      $('mapMsg').hidden = true;
      drawMap();
    } catch (e) {
      console.error(e); mapLoad = null;
      $('mapMsg').textContent = 'Carte indisponible : vérifie la connexion puis réessaie.';
    }
  })();
  return mapLoad;
}
const countryOf = f => f.id ? BY_NUM[f.id] : (f.properties && f.properties.name === 'Kosovo' ? BY_ID.xk : null);
function drawMap() {
  if (!mapGeo || $('mapBox').hidden) return;
  const el = $('map'), w = el.clientWidth || 340, h = Math.round(w * 0.56);
  const svg = d3.select(el).attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
  svg.selectAll('*').remove();
  const proj = d3.geoNaturalEarth1().fitSize([w, h], {type: 'FeatureCollection', features: mapGeo});
  const g = svg.append('g');
  g.selectAll('path').data(mapGeo).join('path').attr('class', 'cty').attr('d', d3.geoPath(proj))
    .on('click', (ev, f) => { const c = countryOf(f); mapSel = c ? c.id : null; colorMap(); });
  svg.call(d3.zoom().scaleExtent([1, 8]).translateExtent([[0, 0], [w, h]]).on('zoom', ev => g.attr('transform', ev.transform)));
  colorMap();
}
let mapW = 0;
const mapRO = new ResizeObserver(() => { const w = $('map').clientWidth; if (mapGeo && w && w !== mapW) { mapW = w; drawMap(); } });
mapRO.observe($('map'));
// Liste complète des pays misés (fonctionne même si la carte n'a pas chargé).
function renderTop(st) {
  const top = Object.entries(st.s).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  $('topCount').textContent = top.length ? `${top.length} pays` : '';
  $('mapTop').innerHTML = top.length ? top.map(([id, v]) => { const k = BY_ID[id] || {name: id, flag: '🌍'};
    return `<li><button type="button" data-sel="${esc(id)}">${k.flag} ${esc(k.name)}<small class="who-l">${whoText(id, st)}</small></button><b>${fmt(v)}</b></li>`; }).join('')
    : '<li class="fine">Personne n\'a encore misé.</li>';
}
function colorMap(st = stakes()) {
  renderTop(st);
  if (!mapGeo || !window.d3 || $('mapBox').hidden) return;
  const g = game(), vals = Object.values(st.s), max = vals.length ? Math.max(...vals) : 0;
  const interp = d3.interpolateRgbBasis(RAMP), dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const none = dark ? '#3b3526' : '#ece6d3', na = dark ? '#221e15' : '#f6f3ea', ex = dark ? '#5a5a5a' : '#b8b8b8';
  d3.selectAll('#map path.cty').each(function (f) {
    const c = countryOf(f), s = c ? st.s[c.id] || 0 : 0;
    this.setAttribute('fill', !c ? na : isExcluded(c.id) ? ex : s > 0 && max > 0 ? interp(Math.sqrt(s / max)) : none);
    this.classList.toggle('na', !c);
    this.classList.toggle('res', !!(c && g.status === 'revealed' && g.result && g.result.id === c.id));
    const sel = !!(c && c.id === mapSel);
    this.classList.toggle('sel', sel);
    if (sel) this.parentNode.appendChild(this);
  });
  $('legBar').style.background = `linear-gradient(90deg, ${RAMP.join(', ')})`;
  $('legMax').textContent = fmt(max);
  const c = mapSel && BY_ID[mapSel];
  if (!c) $('mapInfo').innerHTML = '<p class="fine">Touche un pays sur la carte pour voir les mises et parier.</p>';
  else {
    const s = st.s[c.id] || 0, n = st.bettors[c.id] ? st.bettors[c.id].size : 0, exd = isExcluded(c.id);
    $('mapInfo').innerHTML = `<div class="mi"><span class="flag">${c.flag}</span><div class="grow"><b>${esc(c.name)}</b>
      <small>${s ? `${fmt(s)} jetons misés · ${n} parieur${n > 1 ? 's' : ''}` : 'Aucune mise pour l\'instant'}</small>
      ${s ? `<small class="who-l">${whoText(c.id, st)}</small>` : ''}</div>
      ${exd ? '<span class="fine">Exclu des paris</span>' : `<button class="btn" data-bet="${c.id}">Miser · ${fmtOdds(oddsOf(c.id, st))}</button>`}</div>`;
  }
}
$('mapTop').addEventListener('click', e => { const b = e.target.closest('[data-sel]'); if (!b) return; if (!mapGeo) return openSheet(b.dataset.sel); mapSel = b.dataset.sel; colorMap(); });
function renderResult(g) {
  const el = $('result');
  if (g.status !== 'revealed' || !g.result) {
    el.innerHTML = `<div class="wait"><span class="flag">🌍</span><h2>Suspense…</h2><p>${g.status === 'open' ? 'Les paris sont ouverts. La révélation aura lieu quand le prof annoncera le pays.' : 'Paris fermés. Le prof va annoncer le pays d\'un instant à l\'autre.'}</p></div>`;
    return;
  }
  const r = g.result;
  const rows = Object.entries(players).map(([k, p]) => {
    const w = bets(p).filter(b => b.c === r.id);
    return {k, name: p.name, mise: w.reduce((t, b) => t + b.amt, 0), gain: winnings(p, g)};
  }).filter(x => x.gain > 0).sort((a, b) => b.gain - a.gain);
  const losers = Object.values(players).filter(p => staked(p) > 0 && winnings(p, g) === 0).length;
  el.innerHTML = `<div class="res-hero"><span class="flag">${r.flag || '🌍'}</span><h1>${esc(r.name)}</h1><p>Le pays du contrôle</p></div>
    <h2>Gagnants <span class="sub">${rows.length} gagnant${rows.length > 1 ? 's' : ''} · ${losers} perdant${losers > 1 ? 's' : ''}</span></h2>
    ${rows.length ? `<ul class="wins">${rows.map(x => `<li class="${x.k === me ? 'me' : ''}"><b class="grow">${esc(x.name)}</b><small>mise ${fmt(x.mise)}</small><span class="g">+${fmt(x.gain)}</span></li>`).join('')}</ul>`
      : '<p class="empty">Personne n\'avait misé sur ce pays. Le prof a eu toute la classe !</p>'}`;
}
function renderBoard(g) {
  const rows = Object.entries(players).map(([k, p]) => ({k, p, v: worth(p, g)})).sort((a, b) => b.v - a.v);
  $('board').innerHTML = rows.length ? rows.map(({k, p, v}) => {
    const d = v - START;
    return `<li class="${k === me ? 'me' : ''}"><span class="grow"><b>${esc(p.name)}</b>
      <small>${g.status === 'revealed' ? `<span class="d ${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : ''}${fmt(d)}</span> sur la manche` : `${fmt(staked(p))} en jeu`}</small>
      ${bets(p).length ? `<small class="pb">${playerBetsText(p)}</small>` : ''}</span>
      <b class="v">${fmt(v)}</b></li>`;
  }).join('') : '<li class="empty" style="display:block">Personne n\'a encore rejoint la partie.</li>';
}

/* ---------- navigation ---------- */
const VIEWS = {paris: 'v-bets', resultat: 'v-result', classement: 'v-board', admin: 'v-admin'};
function route() {
  let h = location.hash.slice(1);
  if (!VIEWS[h]) h = 'paris';
  const needMe = h !== 'admin' && !meP();
  for (const id of ['v-home', ...Object.values(VIEWS)]) $(id).hidden = true;
  $(needMe ? 'v-home' : VIEWS[h]).hidden = false;
  $('tabs').hidden = !meP() && h !== 'admin';
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.hash === '#' + h));
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

/* ---------- inscription ---------- */
$('joinForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('name').value.trim().replace(/\s+/g, ' ');
  const k = slug(name);
  if (!k) return;
  if (!players[k]) await store.set('players/' + k, {name, balance: START, joined: Date.now()});
  me = k; ls.set('geobet_me_' + ROOM, k);
  location.hash = 'paris'; render();
});
$('me').addEventListener('click', () => { location.hash = 'paris'; });
$('mine').addEventListener('click', async e => {
  if (e.target.dataset.act === 'logout') { me = null; ls.set('geobet_me_' + ROOM, null); render(); return; }
  const id = e.target.dataset.cancel;
  if (id) {
    e.target.disabled = true;
    await store.tx('players/' + me, p => {
      if (!p) return p;
      const b = p.bets && p.bets[id];
      if (!b || game().status !== 'open') return;
      p.balance += b.amt; delete p.bets[id]; return p;
    });
  }
});

/* ---------- feuille de pari ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bet]');
  if (b) openSheet(b.dataset.bet);
});
function openSheet(id) {
  sheetId = id; $('betErr').textContent = ''; $('amt').value = Math.min(100, (meP() || {}).balance || 0) || '';
  $('sheet').hidden = false; updateSheet(); $('amt').focus({preventScroll: true});
}
function closeSheet() { $('sheet').hidden = true; sheetId = null; }
function updateSheet() {
  if (!sheetId) return;
  const c = BY_ID[sheetId], p = meP(), g = game();
  if (!c || !p || isExcluded(sheetId)) return closeSheet();
  const o = oddsOf(sheetId), st = stakes();
  $('shFlag').textContent = c.flag; $('shName').textContent = c.name; $('shOdds').textContent = fmtOdds(o);
  $('shInfo').textContent = `${fmt(st.s[sheetId] || 0)} jetons déjà misés`;
  const wt = whoText(sheetId, st);
  $('shWho').hidden = !wt;
  $('shWho').innerHTML = wt ? `Qui a misé : ${wt}` : '';
  $('shBal').textContent = fmt(p.balance);
  const a = Math.floor(+$('amt').value || 0);
  $('shGain').textContent = fmt(a * o);
  $('shNote').textContent = 'Avec la cote actuelle. Le gain final utilisera la cote au moment où les paris ferment : elle peut encore bouger.';
  $('quick').innerHTML = [50, 100, 250, 500].filter(v => v <= p.balance).map(v => `<button type="button" data-q="${v}">${v}</button>`).join('') +
    (p.balance > 0 ? `<button type="button" data-q="${p.balance}">Tapis</button>` : '');
  const open = g.status === 'open';
  $('betBtn').disabled = !open || a < 1 || a > p.balance;
  $('betBtn').textContent = open ? `Miser ${a ? fmt(a) : ''} sur ${c.name}` : 'Paris fermés';
}
$('amt').addEventListener('input', updateSheet);
$('quick').addEventListener('click', e => { if (e.target.dataset.q) { $('amt').value = e.target.dataset.q; updateSheet(); } });
$('sheetX').addEventListener('click', closeSheet);
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
$('betForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = sheetId, amt = Math.floor(+$('amt').value || 0);
  let why = '';
  $('betBtn').disabled = true;
  const ok = await store.tx('players/' + me, p => {
    if (!p) return p;
    if (game().status !== 'open') { why = 'Les paris sont fermés.'; return; }
    if (isExcluded(id)) { why = 'Ce pays est exclu.'; return; }
    if (amt < 1 || amt > p.balance) { why = 'Solde insuffisant.'; return; }
    p.balance -= amt;
    p.bets = p.bets || {};
    p.bets['b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)] = {c: id, amt, t: Date.now()};
    return p;
  }).catch(err => { why = 'Erreur réseau, réessaie.'; console.error(err); return false; });
  if (ok) { closeSheet(); toastBet(); } else { $('betErr').textContent = why || 'Pari refusé, réessaie.'; updateSheet(); }
});
function toastBet() { burst(40, innerWidth / 2, innerHeight - 120); }

/* ---------- admin ---------- */
const isAdmin = () => { try { return sessionStorage.getItem('geobet_admin') === '1'; } catch { return false; } };
$('adminLogin').addEventListener('submit', e => {
  e.preventDefault();
  if ($('code').value === String(CFG.adminCode || '')) {
    try { sessionStorage.setItem('geobet_admin', '1'); } catch {}
    $('code').value = ''; $('codeErr').textContent = ''; render();
  } else $('codeErr').textContent = 'Code incorrect.';
});
$('aLogout').addEventListener('click', () => { try { sessionStorage.removeItem('geobet_admin'); } catch {} render(); });
function renderAdmin(g) {
  const a = isAdmin();
  $('adminLogin').hidden = a; $('adminPanel').hidden = !a;
  if (!a) return;
  const n = Object.keys(players).length, st = stakes();
  $('aStatus').textContent = `Statut : ${{open: 'ouverts', closed: 'fermés', revealed: 'résultat révélé'}[g.status]} · ${n} joueur${n > 1 ? 's' : ''} · ${fmt(st.total)} jetons misés`;
  $('aOpen').disabled = g.status === 'open'; $('aClose').disabled = g.status !== 'open';
  const sel = $('aResult'), keep = sel.value;
  sel.innerHTML = pariables().slice().sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(c => `<option value="${c.id}">${c.flag} ${esc(c.name)} (${fmt(st.s[c.id] || 0)} misés)</option>`).join('') + '<option value="__other">Autre pays…</option>';
  if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
  $('aOther').hidden = sel.value !== '__other';
  $('aUnreveal').disabled = g.status !== 'revealed';
  $('aExcluded').innerHTML = Object.entries(g.excluded).map(([id, e]) => `<li>${e.flag || '🌍'} ${esc(e.name)}<button data-unex="${esc(id)}" aria-label="Retirer ${esc(e.name)}">×</button></li>`).join('') || '<li>Aucun</li>';
  const ex = $('aExSel'), kx = ex.value;
  ex.innerHTML = pariables().slice().sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(c => `<option value="${c.id}">${c.flag} ${esc(c.name)}</option>`).join('');
  if (kx && [...ex.options].some(o => o.value === kx)) ex.value = kx;
}
$('aResult').addEventListener('change', () => { $('aOther').hidden = $('aResult').value !== '__other'; });
const setGame = patch => store.update(Object.fromEntries(Object.entries(patch).map(([k, v]) => ['game/' + k, v])));
$('aOpen').addEventListener('click', () => setGame({status: 'open', result: null, finalOdds: null}));
$('aClose').addEventListener('click', () => setGame({status: 'closed', finalOdds: snapshotOdds(), closedAt: Date.now()}));
$('aReveal').addEventListener('click', () => {
  const v = $('aResult').value;
  let r;
  if (v === '__other') {
    const name = $('aOther').value.trim();
    if (!name) { $('aOther').focus(); return; }
    r = {id: 'x-' + slug(name), name, flag: '🌍'};
  } else { const c = BY_ID[v]; r = {id: c.id, name: c.name, flag: c.flag}; }
  const g = game(), patch = {status: 'revealed', result: r, revealedAt: Date.now()};
  if (g.status === 'open' || !g.finalOdds) patch.finalOdds = snapshotOdds();
  setGame(patch);
});
$('aUnreveal').addEventListener('click', () => setGame({status: 'closed', result: null}));
function excludeUpdate(id, entry) {
  const g = game(), up = {'game/exInit': true};
  up['game/excluded'] = Object.assign({}, g.excluded, {[id]: entry});
  for (const [k, p] of Object.entries(players)) {
    const hit = bets(p).filter(b => b.c === id);
    if (!hit.length) continue;
    up[`players/${k}/balance`] = p.balance + hit.reduce((t, b) => t + b.amt, 0);
    for (const b of hit) up[`players/${k}/bets/${b.id}`] = null;
  }
  return store.update(up);
}
$('aExAdd').addEventListener('click', () => { const c = BY_ID[$('aExSel').value]; if (c) excludeUpdate(c.id, {name: c.name, flag: c.flag}); });
$('aExNewAdd').addEventListener('click', () => {
  const name = $('aExNew').value.trim(); if (!name) return;
  const known = COUNTRIES.find(c => slug(c.name) === slug(name));
  excludeUpdate(known ? known.id : 'x-' + slug(name), {name: known ? known.name : name, flag: known ? known.flag : '🌍'});
  $('aExNew').value = '';
});
$('aExcluded').addEventListener('click', e => {
  const id = e.target.dataset.unex; if (!id) return;
  const ex = Object.assign({}, game().excluded); delete ex[id];
  store.update({'game/exInit': true, 'game/excluded': Object.keys(ex).length ? ex : null});
});
// double appui pour confirmer
document.querySelectorAll('[data-confirm]').forEach(b => {
  const label = b.textContent; let timer;
  b.addEventListener('click', e => {
    if (!b.classList.contains('armed')) {
      e.stopImmediatePropagation(); b.classList.add('armed'); b.textContent = 'Sûr ? Appuie encore';
      timer = setTimeout(() => { b.classList.remove('armed'); b.textContent = label; }, 3000);
      return;
    }
    clearTimeout(timer); b.classList.remove('armed'); b.textContent = label;
  });
});
function freshGame(g) { return {status: 'open', result: null, round: (g.round || 1) + 1, exInit: true, excluded: Object.keys(g.excluded).length ? g.excluded : null}; }
$('aRound').addEventListener('click', () => {
  const g = game(), up = {game: freshGame(g)};
  for (const [k, p] of Object.entries(players)) { up[`players/${k}/balance`] = worth(p, g); up[`players/${k}/bets`] = null; }
  store.update(up);
});
$('aWipe').addEventListener('click', () => store.update({game: freshGame(game()), players: null}));

/* ---------- révélation animée ---------- */
let revealing = false;
function maybeReveal(g) {
  if (g.status !== 'revealed' || !g.result || revealing) return;
  const key = 'geobet_seen_' + ROOM;
  const sig = g.round + ':' + g.result.id + ':' + (g.revealedAt || 0);
  if (ls.get(key) === sig) return;
  ls.set(key, sig);
  if (!meP()) return;
  revealing = true;
  const pool = pariables(), r = g.result;
  const ov = $('reveal'), slot = ov.querySelector('.slot');
  $('rTop').textContent = 'Le prof annonce…'; $('rMsg').textContent = ''; $('rMsg').className = 'r-msg'; $('rBtn').hidden = true;
  ov.hidden = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let delay = 50, i = Math.floor(Math.random() * pool.length);
  const tick = () => {
    if (delay > 420 || reduce) return land();
    const c = pool[i++ % pool.length]; $('rFlag').textContent = c.flag; $('rName').textContent = c.name;
    delay *= 1.11; setTimeout(tick, delay);
  };
  const land = () => {
    $('rFlag').textContent = r.flag || '🌍'; $('rName').textContent = r.name;
    slot.classList.remove('land'); void slot.offsetWidth; slot.classList.add('land');
    $('rTop').textContent = "C'est tombé !";
    const w = winnings(meP(), g);
    if (w > 0) { $('rMsg').textContent = `Bravo ! +${fmt(w)} jetons`; $('rMsg').className = 'r-msg win'; confetti(); }
    else $('rMsg').textContent = staked(meP()) ? 'Perdu… retente ta chance au prochain contrôle' : 'Tu n\'avais pas parié';
    $('rBtn').hidden = false; $('rBtn').focus();
  };
  tick();
}
$('rBtn').addEventListener('click', () => { $('reveal').hidden = true; revealing = false; location.hash = 'resultat'; });

/* ---------- confettis ---------- */
const cv = $('confetti'), cx = cv.getContext('2d');
let parts = [], anim = null;
function burst(n, x, y) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ffd60a', '#ff2e63', '#2541ff', '#00b36b', '#ffffff'];
  for (let k = 0; k < n; k++) parts.push({x, y, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: cols[k % cols.length], a: Math.random() * 6, life: 120});
  if (!anim) anim = requestAnimationFrame(step);
}
function confetti() { for (let k = 0; k < 5; k++) setTimeout(() => burst(70, innerWidth * (0.15 + Math.random() * 0.7), innerHeight * 0.6), k * 250); }
function step() {
  cv.width = innerWidth; cv.height = innerHeight;
  parts = parts.filter(p => p.life-- > 0 && p.y < innerHeight + 20);
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.a += 0.2;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore();
  }
  anim = parts.length ? requestAnimationFrame(step) : (cx.clearRect(0, 0, cv.width, cv.height), null);
}

/* ---------- démarrage ---------- */
$('heroFlags').innerHTML = COUNTRIES.filter(c => MAIN.includes(c.group)).slice(0, 24).map((c, k) => `<span style="animation-delay:${k * 30}ms">${c.flag}</span>`).join('');
setInterval(() => { if (Object.keys(oddsFlash).length) { oddsFlash = Object.fromEntries(Object.entries(oddsFlash).filter(([, f]) => Date.now() - f.t < 4000)); renderLists(game(), stakes()); } }, 2000);

async function start() {
  if (CFG.firebase && CFG.firebase.databaseURL) {
    try {
      const v = '10.12.2';
      await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);
      await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-database-compat.js`);
      store = firebaseStore(firebase.initializeApp(CFG.firebase));
    } catch (e) { fail(e); store = localStore(); }
  } else {
    store = localStore();
    showBanner('Mode démo : les données restent sur cet appareil. Configure Firebase (LISEZMOI.md) pour jouer à plusieurs.');
  }
  const timer = setTimeout(() => { if (!loaded.g || !loaded.p) fail(new Error('timeout')); }, 10000);
  const ready = () => {
    if (loaded.g && loaded.p) { clearTimeout(timer); $('joinBtn').disabled = false; $('joinBtn').textContent = 'Jouer'; }
  };
  store.on('game', v => { rawGame = v; loaded.g = true; ready(); render(); });
  store.on('players', v => { players = v || {}; loaded.p = true; ready(); render(); });
}
route();
setMode(mode);
start();
}
