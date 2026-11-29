{
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = k => { const d = typeof k === 'string' ? parseD(k) : k; return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const fmtMin = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} giờ ${m % 60 ? m % 60 + ' phút' : ''}`.trim() : `${m} phút`; };
const mmss = s => `${Math.floor(s / 60)}:${pad(Math.max(0, Math.floor(s % 60)))}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const LET = 'ABCDE';
const SEC = { QR: 'Quantitative', VR: 'Verbal', DI: 'Data Insights', MIX: 'Trộn', MY: 'Của tôi', SH: 'Thư viện chung' };
let toastT;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); };
const modal = html => { $('#mbody').innerHTML = html; $('#modal').classList.add('show'); return $('#mbody'); };
const closeModal = () => { $('#modal').classList.remove('show'); $('#mbody').innerHTML = ''; };
$('#modal .x').onclick = closeModal;
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').classList.contains('show')) closeModal(); });
window.U = { $, $$, esc, uid, dkey, parseD, fmtD, fmtMin, shuffle, pct, toast, modal, closeModal };

/* ---------- state + storage ---------- */
const DEF_REW = {
  g: [{ name: 'Đồng', min: 15, acc: 60, reward: 'Xem 1 tập phim' }, { name: 'Bạc', min: 30, acc: 70, reward: '30 phút chơi game' }, { name: 'Vàng', min: 60, acc: 80, reward: 'Trà sữa / món yêu thích' }],
  z: [{ name: 'Đồng', min: 10, acc: 50, reward: '1 tập phim' }, { name: 'Bạc', min: 20, acc: 65, reward: 'Món ăn vặt' }, { name: 'Vàng', min: 40, acc: 75, reward: 'Mua 1 món đồ nhỏ' }],
  streak: { g: { days: 7, reward: 'Đi chơi cuối tuần' }, z: { days: 5, reward: 'Đi cà phê sách' } }
};
const ST = window.ST = {
  core: { target: 605, examDate: '', daily: {}, claims: [], rew: JSON.parse(JSON.stringify(DEF_REW)), draft: [], mocks: [] },
  zh: { cards: {} },
  items: {}, // id -> {kind:'att'|'saved'|'test'|'vocab', ...}
  ready: false, mode: 'local'
};
const items = k => Object.values(ST.items).filter(x => x.kind === k);
window.items = items;
let db = null, base = null;
const LS = 'gh-study-v1';
const lsSave = () => { try { localStorage.setItem(LS, JSON.stringify({ core: ST.core, zh: ST.zh, items: ST.items })); } catch (e) { } };
const lsLoad = () => { try { const v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v) { Object.assign(ST.core, v.core || {}); ST.zh = v.zh || ST.zh; ST.items = v.items || {}; } } catch (e) { } };
const chains = {};
const write = (id, fn) => { chains[id] = (chains[id] || Promise.resolve()).then(fn).catch(e => { if (e && e.code === 'quota_exceeded') toast('Bộ nhớ đã đầy, hãy xoá bớt dữ liệu cũ.'); else console.warn('db', e); }); };
const debT = {};
const saveDoc = (id, delay = 1200) => {
  lsSave();
  if (!base) return;
  clearTimeout(debT[id]);
  debT[id] = setTimeout(() => {
    const body = id === 'core' ? { kind: 'core', ...ST.core } : id === 'zh' ? { kind: 'zh', ...ST.zh } : ST.items[id];
    if (!body) return;
    write(id, () => base.doc(id).set(JSON.parse(JSON.stringify(body))));
  }, delay);
};
const putItem = (o, delay = 300) => { if (!o.id) o.id = o.kind + '-' + uid(); ST.items[o.id] = o; saveDoc(o.id, delay); updBank(); return o; };
const delItem = id => { delete ST.items[id]; lsSave(); if (base) write(id, () => base.doc(id).delete()); updBank(); };
const S = window.S = { saveCore: () => saveDoc('core'), saveZh: () => saveDoc('zh', 2500), putItem, delItem };

async function loadBase(b) {
  base = b;
  const timer = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000));
  const snap = await Promise.race([base.limit(1000).get(), timer]);
  if (!snap.empty) {
    ST.items = {};
    for (const doc of snap.docs) {
      const v = doc.data(); if (!v) continue;
      if (doc.id === 'core') { const { kind, ...rest } = v; Object.assign(ST.core, rest); }
      else if (doc.id === 'zh') { const { kind, ...rest } = v; ST.zh = Object.assign({ cards: {} }, rest); }
      else ST.items[doc.id] = JSON.parse(JSON.stringify(v));
    }
  } else if (Object.keys(ST.items).length || Object.keys(ST.core.daily).length) {
    saveDoc('core', 10); saveDoc('zh', 10); for (const k in ST.items) saveDoc(k, 50); // first sync of local data
  }
  ST.mode = 'cloud';
}
/* Firebase (used on GitHub Pages, outside Claude) */
const loadScript = src => new Promise((ok, err) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = err; document.head.appendChild(s); });
const fbWrap = col => ({ // Firestore cannot hold nested arrays, so each document is stored as JSON text
  limit: n => ({ get: async () => { const q = await col.limit(n).get(); return { empty: q.empty, docs: q.docs.map(d => ({ id: d.id, data: () => { const x = d.data(); if (!x || typeof x.v !== 'string') return null; try { return JSON.parse(x.v); } catch (e) { return null; } } })) }; } }),
  doc: id => ({ set: body => col.doc(id).set({ v: JSON.stringify(body), t: Date.now() }), delete: () => col.doc(id).delete() })
});
/* shared library: tests everyone can take, only the admin can change */
let sharedCol = null;
ST.shared = []; ST.admin = false;
async function loadShared(col, admin) {
  sharedCol = col; ST.admin = !!admin;
  try { const q = await col.limit(500).get(); ST.shared = q.docs.map(d => { const v = d.data(); return v && v.qs ? { ...v, id: d.id, shared: true } : null; }).filter(Boolean); }
  catch (e) { console.warn('shared', e); }
}
async function shareTest(t) {
  if (!sharedCol || !ST.admin) return;
  const id = t.shared ? t.id : 'sh-' + t.id.replace(/^test-/, '');
  const body = { name: t.name, sec: t.sec, qs: t.qs, secs: t.secs, at: Date.now() };
  try { await sharedCol.doc(id).set(JSON.parse(JSON.stringify(body))); ST.shared = ST.shared.filter(x => x.id !== id).concat([{ ...body, id, shared: true }]); toast('Đã chia sẻ "' + t.name + '" cho mọi người'); }
  catch (e) { toast('Chưa chia sẻ được: ' + (e.code || e.message)); }
}
async function unshareTest(id) {
  try { await sharedCol.doc(id).delete(); ST.shared = ST.shared.filter(x => x.id !== id); toast('Đã gỡ khỏi thư viện chung'); } catch (e) { toast('Chưa gỡ được: ' + (e.code || e.message)); }
}
async function initFirebase() {
  const btn = $('#authBtn');
  const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
  await loadScript(V + 'firebase-app-compat.js'); await loadScript(V + 'firebase-auth-compat.js'); await loadScript(V + 'firebase-firestore-compat.js');
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), fs = firebase.firestore();
  btn.hidden = false;
  return new Promise(done => {
    let first = true;
    auth.onAuthStateChanged(async user => {
      if (user) {
        window.FB = { fs, user };
        btn.textContent = 'Đăng xuất'; btn.title = user.email || '';
        btn.onclick = async () => { await auth.signOut(); try { localStorage.removeItem(LS); } catch (e) { } location.reload(); };
        try { await loadBase(fbWrap(fs.collection('users').doc(user.uid).collection('items'))); ST.who = user.displayName || user.email; } catch (e) { console.warn(e); toast('Chưa tải được dữ liệu tài khoản'); }
        const sh = fbWrap(fs.collection('shared'));
        let admin = false; try { await fs.collection('shared').doc('_admin').set({ t: Date.now() }); admin = true; } catch (e) { }
        await loadShared(sh, admin);
        initRank(fbWrap(fs.collection('ranking')), user.uid, null);
        if (!first) { ST.ready = true; updBank(); route(); }
      } else {
        window.FB = null;
        btn.textContent = 'Đăng nhập'; btn.title = 'Đăng nhập bằng Google để lưu tiến trình trên mọi thiết bị';
        btn.onclick = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e => toast('Đăng nhập chưa được: ' + (e.message || e.code)));
      }
      if (first) { first = false; done(); }
    });
  });
}
async function initStore() {
  lsLoad();
  try {
    if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && !window.claude) await initFirebase();
    else {
      const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = u ? await u.id() : null;
      if (d && id) { db = d; await loadBase(db.collection('data/users/' + id)); let own = false; try { own = await u.isOwner(); } catch (e) { } await loadShared(db.collection('shared'), own); initRank(db.collection('rank'), id, u); }
    }
  } catch (e) { console.warn('store', e); }
  if (!ST.core.rew) ST.core.rew = JSON.parse(JSON.stringify(DEF_REW));
  ST.ready = true; updBank(); route();
}

/* ---------- time tracking ---------- */
let lastAct = Date.now(), track = null, unsaved = 0;
['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, () => lastAct = Date.now(), { passive: true }));
const today = () => { const k = dkey(); return ST.core.daily[k] || (ST.core.daily[k] = { g: 0, z: 0, gc: 0, gn: 0, zc: 0, zn: 0 }); };
window.setTrack = k => track = k;
const tickT = setInterval(() => {
  if (!track || document.hidden || Date.now() - lastAct > 120000 || !ST.ready) return;
  today()[track] += 5; unsaved += 5;
  if (unsaved >= 60) { unsaved = 0; S.saveCore(); }
  const el = $('#liveMin'); if (el) el.textContent = fmtMin(today().g + today().z);
}, 5000);
addEventListener('visibilitychange', () => { if (document.hidden && unsaved) { unsaved = 0; S.saveCore(); } });
const logAns = (k, ok, n = 1) => { const t = today(); t[k + 'n'] += n; t[k + 'c'] += ok; S.saveCore(); };
window.logAns = logAns;

/* ---------- questions ---------- */
const BANK = window.GMAT_BANK;
const allTests = () => [...BANK.tests, ...ST.shared, ...items('test')];
const getQ = id => BANK.questions.find(q => q.id === id) || items('test').concat(ST.shared).flatMap(t => t.qs || []).find(q => q.id === id) || items('saved').map(s => s.q).find(q => q.id === id) || (ST.core.draft || []).find(q => q.id === id);
const QT = BANK.QTYPES, qt = BANK.qt;
window.QT = QT; window.qt = qt;
const tagsHTML = q => `<span class="tag">${SEC[q.sec] || q.sec}</span><span class="tag" style="background:var(--pri);color:#fff">${esc(QT[qt(q)] || '')}</span>${q.topic && !/Sufficiency|Analysis|Multi-Source|Interpretation/.test(q.topic) ? `<span class="tag">${esc(q.topic)}</span>` : ''}`;
const chartHTML = c => { if (!c) return ''; const mx = Math.max(...c.values) || 1; return `<div class="ex" style="background:var(--bg2);border:1px solid var(--line)"><div class="small" style="font-weight:600;margin-bottom:6px">${esc(c.title)}</div>${c.labels.map((l, i) => `<div class="hbar" style="grid-template-columns:44px minmax(0,1fr) 44px"><span>${esc(l)}</span><div class="bar" style="height:16px;border-radius:4px"><i style="width:${c.values[i] / mx * 100}%;border-radius:4px"></i></div><span class="n">${esc(c.values[i])}</span></div>`).join('')}</div>`; };
const testQs = t => t.qs ? t.qs : t.qids.map(getQ).filter(Boolean);
const estScore = acc => Math.min(805, Math.max(205, Math.round((205 + 600 * acc - 5) / 10) * 10 + 5));
const isRight = (q, a) => {
  if (a == null) return false;
  if (q.type === 'tf') return Array.isArray(a) && q.answer.every((v, i) => a[i] === v);
  if (q.type === 'twopart') return Array.isArray(a) && a[0] === q.answer[0] && a[1] === q.answer[1];
  return a === q.answer;
};

/* ---------- router ---------- */
const views = {};
window.views = views;
function route() {
  const h = (location.hash || '#home').slice(1).split('-')[0];
  const v = views[h] ? h : 'home';
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + v));
  track = (v === 'zh') ? 'z' : (v === 'vocab') ? 'g' : null;
  views[v]($('#view'));
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
window.route = route;
/* ---------- leaderboard: each member publishes a small summary, everyone can read ---------- */
const RK = { col: null, me: null, user: null, list: [], err: '', last: '' };
window.RK = RK;
function rankSummary() {
  const d = ST.core.daily, d7 = {};
  const now = new Date();
  for (let i = 0; i < 7; i++) { const x = new Date(now); x.setDate(now.getDate() - i); const k = dkey(x), v = d[k]; if (v) d7[k] = (v.g || 0) + (v.z || 0); }
  let tot = 0, ac = 0, an = 0, days = 0;
  for (const k in d) { const v = d[k]; const s = (v.g || 0) + (v.z || 0); tot += s; if (s >= 60) days++; ac += (v.gc || 0) + (v.zc || 0); an += (v.gn || 0) + (v.zn || 0); }
  const zc = Object.keys((ST.zh && ST.zh.cards) || {}).length;
  return { nick: ST.core.nick || '', name: ST.who || '', d7, tot, st: streak(), days, ac, an, zc, t: Date.now() };
}
const rankWeek = r => { const now = new Date(); let s = 0; for (let i = 0; i < 7; i++) { const x = new Date(now); x.setDate(now.getDate() - i); s += (r.d7 && r.d7[dkey(x)]) || 0; } return s; };
const rankStreak = r => { const age = Math.floor((Date.now() - (r.t || 0)) / 864e5); return age <= 1 ? (r.st || 0) : 0; };
async function pushRank(force) {
  if (!RK.col || !RK.me) return;
  try {
    if (ST.core.noRank) { if (RK.last !== 'hidden') { await RK.col.doc(RK.me).delete(); RK.last = 'hidden'; } return; }
    const body = rankSummary(), sig = JSON.stringify({ ...body, t: 0 });
    if (!force && sig === RK.last) return;
    await RK.col.doc(RK.me).set(body); RK.last = sig;
  } catch (e) { console.warn('rank', e); RK.err = e.code || e.message || 'error'; }
}
async function loadRank() {
  if (!RK.col) return;
  try {
    const q = await RK.col.limit(500).get(); RK.err = '';
    RK.list = q.docs.map(d => { const v = d.data(); return v && typeof v.tot === 'number' ? { ...v, id: d.id } : null; }).filter(Boolean);
    if (RK.user && RK.user.profiles) { try { const ps = await RK.user.profiles(RK.list.map(r => r.id)); RK.list.forEach(r => { r.pname = (ps[r.id] && ps[r.id].name) || ''; }); } catch (e) { } }
  } catch (e) { console.warn('rank load', e); RK.err = e.code || e.message || 'error'; }
}
function initRank(col, me, user) {
  RK.col = col; RK.me = me; RK.user = user || null;
  pushRank(true);
  setInterval(() => { if (!document.hidden) pushRank(); }, 120000);
  addEventListener('visibilitychange', () => { if (document.hidden) pushRank(); });
}
let rkSort = 'wk';
views.rank = async root => {
  const M = [['wk', 'Tuần này'], ['tot', 'Tổng thời gian'], ['st', 'Chuỗi ngày'], ['ac', 'Câu đúng']];
  root.innerHTML = `<h1>Bảng xếp hạng</h1><p class="mut" style="margin-top:0">Xếp hạng các thành viên đang học trên web. Thời gian học chỉ tính lúc bạn đang thao tác trên trang.</p><div id="rkBody"><div class="empty">Đang tải bảng xếp hạng…</div></div>`;
  if (!RK.col) {
    $('#rkBody', root).innerHTML = `<div class="empty">${window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && !window.claude ? 'Bấm <b>Đăng nhập</b> ở góc trên để vào bảng xếp hạng cùng mọi người.' : 'Bảng xếp hạng cần đăng nhập để lưu tiến trình.'}</div>`;
    return;
  }
  await pushRank(); await loadRank();
  if (location.hash.slice(1).split('-')[0] !== 'rank') return;
  const body = $('#rkBody', root);
  const val = (r, k) => k === 'wk' ? rankWeek(r) : k === 'st' ? rankStreak(r) : r[k] || 0;
  const name = r => r.nick || r.pname || r.name || 'Thành viên';
  const list = [...RK.list].sort((a, b) => val(b, rkSort) - val(a, rkSort) || rankWeek(b) - rankWeek(a));
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  const myIdx = list.findIndex(r => r.id === RK.me);
  const me = myIdx >= 0 ? list[myIdx] : null;
  body.innerHTML = `
    ${RK.err ? `<div class="card" style="border-color:#e5a3a3;margin-bottom:12px"><b>Chưa đọc hoặc ghi được bảng xếp hạng</b> (${esc(RK.err)}). ${window.claude ? '' : 'Bạn cần thêm quy tắc <code>ranking</code> vào Firestore Rules (xem hướng dẫn trong tin nhắn).'}</div>` : ''}
    ${me ? `<div class="kpis" style="margin-top:0"><div class="kpi"><div class="v">#${myIdx + 1}</div><div class="k">Hạng của bạn / ${list.length} người</div></div><div class="kpi"><div class="v">${fmtMin(rankWeek(me))}</div><div class="k">Học 7 ngày qua</div></div><div class="kpi"><div class="v">${rankStreak(me)} ngày</div><div class="k">Chuỗi hiện tại</div></div><div class="kpi"><div class="v">${me.ac || 0}</div><div class="k">Câu trả lời đúng</div></div></div>` : ''}
    <div class="row" style="margin:16px 0 10px"><div class="seg" id="rkSeg">${M.map(([k, n]) => `<button data-rk="${k}" class="${rkSort === k ? 'on' : ''}">${n}</button>`).join('')}</div><span class="sp"></span><button class="btn sm line" id="rkRe">Làm mới</button></div>
    ${list.length ? `<div class="card" style="padding:6px 14px"><div class="scroll"><table class="stack"><thead><tr><th>Hạng</th><th>Thành viên</th><th class="n">7 ngày qua</th><th class="n">Tổng thời gian</th><th class="n">Chuỗi</th><th class="n">Câu đúng</th><th class="n">Chính xác</th><th class="n">Thẻ tiếng Trung</th></tr></thead><tbody>
      ${list.map((r, i) => `<tr${r.id === RK.me ? ' style="background:var(--soft);font-weight:600"' : ''}><td><span style="font-size:${i < 3 ? 20 : 15}px">${medal(i)}</span></td><td>${esc(name(r))}${r.id === RK.me ? ' <span class="tag">Bạn</span>' : ''}</td><td class="n">${fmtMin(rankWeek(r))}</td><td class="n">${fmtMin(r.tot || 0)}</td><td class="n">${rankStreak(r)} ngày</td><td class="n">${r.ac || 0}</td><td class="n">${r.an ? Math.round((r.ac || 0) / r.an * 100) + '%' : '–'}</td><td class="n">${r.zc || 0}</td></tr>`).join('')}
    </tbody></table></div></div>` : '<div class="empty">Chưa có ai trên bảng xếp hạng. Hãy học vài phút để ghi tên đầu tiên nhé!</div>'}
    <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Tên hiển thị của bạn</h3>
      <div class="row"><input type="text" id="rkNick" maxlength="30" placeholder="${esc(me ? (me.pname || me.name || 'Tên của bạn') : 'Tên của bạn')}" value="${esc(ST.core.nick || '')}" style="max-width:280px"><button class="btn sm" id="rkSave">Lưu tên</button></div>
      <label class="row small" style="margin-top:10px;gap:8px"><input type="checkbox" id="rkHide" ${ST.core.noRank ? 'checked' : ''}> Ẩn tôi khỏi bảng xếp hạng</label>
      <p class="small mut" style="margin-bottom:0">Bảng chỉ hiện tên, thời gian học, chuỗi ngày, số câu đúng và số thẻ. Nội dung bài làm, từ vựng và đề của bạn vẫn riêng tư.</p></div>`;
  $('#rkSeg', body).onclick = e => { const b = e.target.closest('[data-rk]'); if (b) { rkSort = b.dataset.rk; views.rank(root); } };
  $('#rkRe', body).onclick = () => views.rank(root);
  $('#rkSave', body).onclick = async () => { ST.core.nick = $('#rkNick', body).value.trim().slice(0, 30); S.saveCore(); await pushRank(true); toast('Đã lưu tên hiển thị'); views.rank(root); };
  $('#rkHide', body).onchange = async e => { ST.core.noRank = e.target.checked; S.saveCore(); await pushRank(true); toast(ST.core.noRank ? 'Đã ẩn bạn khỏi bảng xếp hạng' : 'Bạn đã có mặt trên bảng xếp hạng'); views.rank(root); };
};

/* ---------- streak / heat ---------- */
const dayTot = (d, k) => !d ? 0 : k === 'g' ? d.g : k === 'z' ? d.z : (d.g || 0) + (d.z || 0);
function streak(k = 'all', minSec = 60) {
  let s = 0, d = new Date();
  if (dayTot(ST.core.daily[dkey(d)], k) < minSec) d.setDate(d.getDate() - 1);
  while (dayTot(ST.core.daily[dkey(d)], k) >= minSec) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
function longest(k = 'all') {
  const ks = Object.keys(ST.core.daily).filter(x => dayTot(ST.core.daily[x], k) >= 60).sort();
  let best = 0, cur = 0, prev = null;
  for (const x of ks) { const d = parseD(x); cur = prev && (d - prev) / 864e5 === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d; }
  return best;
}
const avgDays = (n, k = 'all') => { let s = 0; const d = new Date(); for (let i = 0; i < n; i++) { s += dayTot(ST.core.daily[dkey(d)], k); d.setDate(d.getDate() - 1); } return s / n; };
let heatK = 'all';
function heatHTML() {
  const end = new Date(); end.setHours(0, 0, 0, 0);
  const start = new Date(end); start.setDate(start.getDate() - 364);
  const dow = (start.getDay() + 6) % 7; start.setDate(start.getDate() - dow);
  const cells = [], months = [];
  let d = new Date(start), col = 0, lastM = -1;
  const tk = dkey(end);
  while (d <= end || (d.getDay() + 6) % 7 !== 0) {
    const k = dkey(d), r = (d.getDay() + 6) % 7;
    if (r === 0) { if (d.getMonth() !== lastM && d.getDate() <= 7) { months.push([col, d.getMonth() + 1]); lastM = d.getMonth(); } col++; }
    const fut = d > end, m = dayTot(ST.core.daily[k], heatK) / 60;
    const l = m <= 0 ? 0 : m < 15 ? 1 : m < 30 ? 2 : m < 60 ? 3 : 4;
    cells.push(`<i data-k="${k}" data-l="${fut ? 0 : l}" class="${k === tk ? 'today' : ''}${fut ? ' fut' : ''}"></i>`);
    d.setDate(d.getDate() + 1);
  }
  const mh = months.map(([c, m]) => `<span style="grid-column:${c}">Th${m}</span>`).join('');
  return `<div class="heatwrap" id="heatwrap"><div><div class="months" style="grid-template-columns:repeat(${col},1fr)">${mh}</div><div class="heatgrid" id="heatgrid">${cells.join('')}</div></div></div>`;
}
function bindHeat(root) {
  const tip = $('#tip');
  root.addEventListener('pointermove', e => {
    const c = e.target.closest('#heatgrid i'); if (!c) { tip.style.display = 'none'; return; }
    const d = ST.core.daily[c.dataset.k] || {};
    tip.textContent = `${fmtD(c.dataset.k)}: ${fmtMin(dayTot(d, 'all'))} (GMAT ${fmtMin(d.g || 0)}, Trung ${fmtMin(d.z || 0)})`;
    tip.style.display = 'block'; tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY - 36) + 'px';
  });
  root.addEventListener('pointerleave', () => tip.style.display = 'none');
}

/* ---------- rewards ---------- */
function dayStatus(k, key = dkey()) {
  const d = ST.core.daily[key] || {};
  const sec = k === 'g' ? (d.g || 0) : (d.z || 0);
  const n = d[k + 'n'] || 0, c = d[k + 'c'] || 0;
  const acc = n ? c / n * 100 : 0;
  const tiers = ST.core.rew[k];
  let got = -1; tiers.forEach((t, i) => { if (sec / 60 >= t.min && acc >= t.acc) got = i; });
  return { sec, n, c, acc, got, tiers };
}
window.dayStatus = dayStatus;
const MED = ['#b87333', '#8a9bb0', '#d4a017', '#0b63c1'];
function tierHTML(k) {
  const s = dayStatus(k), claimed = ST.core.claims.filter(c => c.date === dkey() && c.k === k).map(c => c.tier);
  return `<div class="tiers">${s.tiers.map((t, i) => {
    const okM = s.sec / 60 >= t.min, okA = s.acc >= t.acc, got = okM && okA, cl = claimed.includes(i);
    return `<div class="tier ${got ? 'got' : ''}"><span class="medal" style="background:${MED[i] || MED[3]}">${esc(t.name[0])}</span>
    <div><b>${esc(t.name)}</b> <span class="mut small">${t.min} phút · đúng ≥ ${t.acc}%</span><div class="small">${esc(t.reward)}</div>
    <div class="small mut">${okM ? '✓' : '○'} thời gian ${Math.floor(s.sec / 60)}/${t.min} · ${okA ? '✓' : '○'} chính xác ${s.n ? Math.round(s.acc) + '%' : 'chưa có'}</div></div>
    ${cl ? '<span class="tag ok">Đã nhận</span>' : got ? `<button class="btn sm" data-claim="${k}:${i}">Nhận</button>` : ''}</div>`;
  }).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-claim]'); if (!b) return;
  const [k, i] = b.dataset.claim.split(':'); const t = ST.core.rew[k][+i];
  ST.core.claims.push({ date: dkey(), k, tier: +i, name: t.name, reward: t.reward, at: Date.now() }); S.saveCore();
  toast(`Chúc mừng! Bạn nhận: ${t.reward}`); route();
});

/* ---------- forecast ---------- */
function scorePoints() {
  const pts = items('att').filter(a => a.n >= 5).map(a => ({ t: a.at, s: a.est, kind: 'est' }));
  (ST.core.mocks || []).forEach(m => pts.push({ t: parseD(m.date).getTime(), s: m.score, kind: 'mock' }));
  return pts.sort((a, b) => a.t - b.t);
}
function forecast() {
  const pts = scorePoints(), target = +ST.core.target || 605;
  if (pts.length < 3) return { pts, target, msg: `Cần ít nhất 3 bài (mỗi bài từ 5 câu) hoặc điểm thi thử để dự báo. Hiện có ${pts.length}.` };
  const w = pts.map(p => p.kind === 'mock' ? 3 : 1);
  const xs = pts.map(p => p.t / 864e5), ys = pts.map(p => p.s);
  const W = w.reduce((a, b) => a + b, 0), mx = xs.reduce((s, x, i) => s + x * w[i], 0) / W, my = ys.reduce((s, y, i) => s + y * w[i], 0) / W;
  let num = 0, den = 0; xs.forEach((x, i) => { num += w[i] * (x - mx) * (ys[i] - my); den += w[i] * (x - mx) ** 2; });
  const slope = den ? num / den : 0, now = Date.now() / 864e5, cur = Math.round(my + slope * (now - mx));
  let eta = null;
  if (cur >= target) eta = new Date();
  else if (slope > 0.05) eta = new Date((now + (target - cur) / slope) * 864e5);
  const ex = ST.core.examDate ? parseD(ST.core.examDate) : null;
  const atExam = ex ? Math.round(my + slope * (ex.getTime() / 864e5 - mx)) : null;
  return { pts, target, slope, cur, eta, ex, atExam, mx, my };
}
window.forecast = forecast;
function fcHTML() {
  const f = forecast();
  const opts = [555, 605, 655, 705].map(v => `<button class="chip ${+ST.core.target === v ? 'on' : ''}" data-tg="${v}">${v}</button>`).join('');
  let body;
  if (f.msg) body = `<p class="mut">${f.msg}</p>`;
  else {
    const etaTxt = f.eta ? (f.cur >= f.target ? 'Bạn đã chạm mục tiêu theo ước tính hiện tại.' : `Theo tốc độ tiến bộ hiện tại (+${(f.slope * 7).toFixed(1)} điểm/tuần), dự kiến đạt <b>${f.target}</b> vào khoảng <b>${fmtD(f.eta)}</b>.`) : 'Điểm chưa có xu hướng tăng, nên chưa dự báo được ngày đạt mục tiêu. Tập trung vào dạng hay sai bên dưới.';
    let exTxt = '';
    if (f.ex) { const late = f.eta && f.eta > f.ex; exTxt = `<p>Ngày thi ${fmtD(f.ex)}: ước tính khoảng <b>${Math.max(205, Math.min(805, f.atExam))}</b>. ${!f.eta || late ? '<span class="tag bad">Chưa kịp</span> Cần tăng thời gian học hoặc lùi ngày thi.' : '<span class="tag ok">Kịp tiến độ</span>'}</p>`; }
    body = `<div class="row"><div class="stat"><span class="small mut">Ước tính hiện tại</span><span class="big">${Math.max(205, Math.min(805, f.cur))}</span></div><div class="stat"><span class="small mut">Mục tiêu</span><span class="big">${f.target}</span></div></div><p>${etaTxt}</p>${exTxt}`;
  }
  return `<h3>Dự báo điểm mục tiêu</h3>
  <div class="row" style="margin-bottom:10px">${opts}<label class="f" style="width:110px">Tự nhập<input type="number" id="tgIn" min="205" max="805" step="10" value="${esc(ST.core.target)}"></label><label class="f" style="width:170px">Ngày thi<input type="date" id="exIn" value="${esc(ST.core.examDate)}"></label></div>
  ${body}<p class="small mut">Điểm ước tính quy đổi thô từ tỉ lệ đúng trên đề luyện tập; điểm thi thử chính thức được tính nặng gấp 3. <button class="btn sm ghost" id="addMock">Nhập điểm thi thử</button></p>`;
}
function bindFc(root, rerender) {
  root.addEventListener('click', e => { const c = e.target.closest('[data-tg]'); if (c) { ST.core.target = +c.dataset.tg; S.saveCore(); rerender(); } });
  const tg = $('#tgIn', root); if (tg) tg.onchange = () => { const v = +tg.value; if (v >= 205 && v <= 805) { ST.core.target = v; S.saveCore(); rerender(); } };
  const ex = $('#exIn', root); if (ex) ex.onchange = () => { ST.core.examDate = ex.value; S.saveCore(); rerender(); };
  const am = $('#addMock', root); if (am) am.onclick = () => {
    const m = modal(`<h2>Nhập điểm thi thử chính thức</h2><p class="mut">Ví dụ GMAT Official Practice Exam 1, 2 trên mba.com.</p><div class="grid g2"><label class="f">Ngày<input type="date" id="mD" value="${dkey()}"></label><label class="f">Tổng điểm (205–805)<input type="number" id="mS" min="205" max="805" step="10"></label><label class="f">Tên đề<input type="text" id="mN" value="Official Practice Exam"></label></div><p><button class="btn" id="mOk">Lưu</button></p>`);
    $('#mOk', m).onclick = () => { const s = +$('#mS', m).value; if (!(s >= 205 && s <= 805)) { toast('Điểm phải từ 205 đến 805'); return; } (ST.core.mocks ||= []).push({ date: $('#mD', m).value || dkey(), score: s, name: $('#mN', m).value }); S.saveCore(); closeModal(); rerender(); };
  };
}

/* ---------- analysis ---------- */
function analysis() {
  const atts = items('att');
  const by = {}, reasons = {}, secs = {}, types = {};
  for (const a of atts) for (const r of a.res) {
    const q = r.q; if (!q) continue;
    const key = q.sec + '|' + q.topic;
    (by[key] ||= { sec: q.sec, topic: q.topic, n: 0, c: 0, t: 0 });
    by[key].n++; by[key].c += r.ok ? 1 : 0; by[key].t += r.t || 0;
    const ty = qt(q); (types[ty] ||= { n: 0, c: 0, t: 0 }); types[ty].n++; types[ty].c += r.ok ? 1 : 0; types[ty].t += r.t || 0;
    (secs[q.sec] ||= { n: 0, c: 0, t: 0 }); secs[q.sec].n++; secs[q.sec].c += r.ok ? 1 : 0; secs[q.sec].t += r.t || 0;
    if (!r.ok) { const rs = r.reason || (r.a == null ? 'Bỏ trống / hết giờ' : 'Chưa phân loại'); reasons[rs] = (reasons[rs] || 0) + 1; }
  }
  const topics = Object.values(by).sort((a, b) => a.c / a.n - b.c / b.n);
  const weak = topics.filter(t => t.n >= 2 && t.c / t.n < 0.75).slice(0, 3);
  return { atts, topics, reasons, secs, weak, types };
}
window.analysis = analysis;
const REASONS = ['Tính toán sai', 'Đọc sai đề', 'Thiếu kiến thức', 'Rơi vào bẫy đáp án', 'Hết giờ / làm chậm', 'Đoán mò'];
const ADVICE = {
  'Tính toán sai': 'Viết nháp từng bước, ước lượng đáp án trước khi tính chi tiết.',
  'Đọc sai đề': 'Gạch chân câu hỏi thật sự (EXCEPT, NOT, must be true) trước khi đọc đáp án.',
  'Thiếu kiến thức': 'Ôn lại lý thuyết của dạng này rồi làm 10 câu cùng dạng.',
  'Rơi vào bẫy đáp án': 'Với mỗi đáp án sai, tự giải thích vì sao nó sai trước khi chọn.',
  'Hết giờ / làm chậm': 'Đặt mốc 2 phút/câu; quá 2,5 phút thì đoán thông minh và đi tiếp.',
  'Đoán mò': 'Luyện loại trừ: gạch bỏ ít nhất 2 đáp án trước khi đoán.',
  'Bỏ trống / hết giờ': 'GMAT phạt nặng câu bỏ trống: luôn chọn một đáp án khi sắp hết giờ.'
};
window.ADVICE = ADVICE;

/* ---------- views: home ---------- */
views.home = root => {
  const t = today(), f = analysis(), fc = forecast();
  const due = items('vocab').filter(v => (v.due || 0) <= Date.now()).length;
  const zhDue = Object.values(ST.zh.cards || {}).filter(c => (c.due || 0) <= Date.now()).length;
  root.innerHTML = `
  <section class="hero">
    <div class="card heat" id="heatCard">
      <div class="row" style="margin-bottom:10px"><div><h1>Chuỗi ${streak()} ngày</h1><p class="mut" style="margin:0">Mỗi ô là một ngày học. Hôm nay: <b id="liveMin">${fmtMin(t.g + t.z)}</b></p></div><span class="sp"></span>
      <div class="seg" id="heatSeg">${[['all', 'Tất cả'], ['g', 'GMAT'], ['z', 'Tiếng Trung']].map(([k, n]) => `<button data-hk="${k}" class="${heatK === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      ${heatHTML()}
      <div class="row" style="margin-top:8px"><span class="small mut">${ST.mode === 'cloud' ? 'Dữ liệu được lưu vào tài khoản của bạn' + (ST.who ? ' (' + esc(ST.who) + ')' : '') + '.' : 'Dữ liệu đang lưu trên trình duyệt này.' + (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey ? ' Đăng nhập để lưu trên mọi thiết bị.' : '')}</span><span class="sp"></span>
      <div class="legend">Ít <i style="background:var(--h0)"></i><i style="background:var(--h1)"></i><i style="background:var(--h2)"></i><i style="background:var(--h3)"></i><i style="background:var(--h4)"></i> 60+ phút</div></div>
      <div class="kpis">
        <div class="kpi"><div class="v">${fmtMin(avgDays(7))}</div><div class="k">TB mỗi ngày, 7 ngày qua</div></div>
        <div class="kpi"><div class="v">${fmtMin(avgDays(30))}</div><div class="k">TB mỗi ngày, 30 ngày qua</div></div>
        <div class="kpi"><div class="v">${longest()} ngày</div><div class="k">Chuỗi dài nhất</div></div>
        <div class="kpi"><div class="v">${f.atts.length}</div><div class="k">Bài GMAT đã làm</div></div>
      </div>
    </div>
  </section>
  <div class="grid g2" style="margin-top:16px">
    <div class="card" id="fcCard">${fcHTML()}</div>
    <div class="card"><h3>Nên tập trung vào đâu</h3>${f.weak.length ? f.weak.map(w => `<div class="hbar"><span>${esc(w.topic)} <span class="mut small">${w.sec}</span></span><div class="bar bad"><i style="width:${pct(w.c, w.n)}%"></i></div><span class="n">${pct(w.c, w.n)}%</span></div>`).join('') + `<p class="small">${topReasonAdvice(f)}</p><a class="btn sm" href="#stats">Xem phân tích</a>` : '<p class="mut">Làm vài bài GMAT để hệ thống tìm ra dạng bạn hay sai.</p><a class="btn" href="#gmat">Làm bài đầu tiên</a>'}</div>
    <div class="card"><div class="row"><h3>Thưởng GMAT hôm nay</h3><span class="sp"></span><a class="small" href="#rewards">Sửa mức thưởng</a></div>${tierHTML('g')}</div>
    <div class="card"><div class="row"><h3>Thưởng tiếng Trung hôm nay</h3><span class="sp"></span><a class="small" href="#rewards">Sửa mức thưởng</a></div>${tierHTML('z')}</div>
    <div class="card"><h3>Ôn tập đến hạn</h3><div class="row"><div class="stat"><span class="big">${due}</span><span class="small mut">từ tiếng Anh</span></div><div class="stat" style="margin-left:24px"><span class="big">${zhDue}</span><span class="small mut">từ tiếng Trung</span></div></div><div class="row" style="margin-top:12px"><a class="btn sm" href="#vocab">Ôn từ tiếng Anh</a><a class="btn sm ghost" href="#zh">Học tiếng Trung</a></div></div>
  </div>`;
  bindHeat($('#heatCard')); const hw = $('#heatwrap'); hw.scrollLeft = hw.scrollWidth;
  $('#heatSeg').onclick = e => { const b = e.target.closest('[data-hk]'); if (b) { heatK = b.dataset.hk; views.home(root); } };
  bindFc($('#fcCard'), () => views.home(root));
};
function topReasonAdvice(f) {
  const top = Object.entries(f.reasons).sort((a, b) => b[1] - a[1])[0];
  return top && ADVICE[top[0]] ? `Lỗi gặp nhiều nhất: <b>${esc(top[0])}</b> (${top[1]} lần). ${ADVICE[top[0]]}` : '';
}
window.topReasonAdvice = topReasonAdvice;
window.fcHTML = fcHTML; window.bindFc = bindFc; window.tierHTML = tierHTML; window.streak = streak; window.longest = longest; window.avgDays = avgDays;

/* ---------- GMAT library ---------- */
let gFilter = 'ALL', gTab = 'tests', gType = '';
views.gmat = root => {
  const sub = (location.hash.split('-')[1]) || gTab; gTab = sub;
  const draft = ST.core.draft || [];
  root.innerHTML = `
  <div class="row" style="margin-bottom:14px"><div><h1>Đề GMAT</h1><p class="mut" style="margin:0">Đề luyện tự soạn theo đúng dạng GMAT Focus, có đồng hồ đếm ngược.</p></div><span class="sp"></span>
    <button class="btn ghost" id="impBtn">Nhập đề của bạn</button></div>
  <div class="seg" style="margin-bottom:14px">${[['tests', 'Kho đề'], ['saved', `Câu đã lưu (${items('saved').length})`], ['draft', `Đề mới đang tạo (${draft.length})`], ['hist', 'Lịch sử làm bài']].map(([k, n]) => `<button data-gt="${k}" class="${gTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div id="gbody"></div>`;
  $('.seg', root).onclick = e => { const b = e.target.closest('[data-gt]'); if (b) { gTab = b.dataset.gt; history.replaceState(null, '', '#gmat'); views.gmat(root); } };
  $('#impBtn').onclick = openImport;
  const gb = $('#gbody');
  if (gTab === 'tests') {
    const list = allTests().filter(t => (gFilter === 'ALL' || (gFilter === 'SH' ? t.shared : gFilter === 'MY' ? !t.builtin && !t.shared : t.sec === gFilter)) && (!gType || testQs(t).some(q => qt(q) === gType)));
    const allQ = [...BANK.questions, ...items('test').concat(ST.shared).flatMap(t => t.qs || [])];
    const cnt = {}; allQ.forEach(q => { const k = qt(q); cnt[k] = (cnt[k] || 0) + 1; });
    const typeQs = gType ? allQ.filter(q => qt(q) === gType) : [];
    const best = {}; items('att').forEach(a => { best[a.testId] = Math.max(best[a.testId] || 0, pct(a.c, a.n)); });
    gb.innerHTML = `<div class="row" style="margin-bottom:12px">${['ALL', 'QR', 'VR', 'DI', 'MIX', 'SH', 'MY'].map(k => `<button class="chip ${gFilter === k ? 'on' : ''}" data-gf="${k}">${k === 'ALL' ? 'Tất cả' : SEC[k]}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:14px"><span class="small mut">Loại câu hỏi:</span>${Object.entries(QT).map(([k, n]) => `<button class="chip ${gType === k ? 'on' : ''}" data-qt="${k}">${esc(n)} <span class="mut small" style="margin-left:6px">${cnt[k] || 0}</span></button>`).join('')}</div>
    ${gType ? `<div class="card" style="margin-bottom:14px"><div class="row"><div><h3 style="margin:0">Luyện riêng ${esc(QT[gType])}</h3><p class="mut small" style="margin:4px 0 0">${typeQs.length} câu, ${Math.round(typeQs.reduce((t, q) => t + (BANK.secTime[q.sec] || 120), 0) / 60)} phút theo nhịp thi thật. Thứ tự câu được xáo trộn.</p></div><span class="sp"></span><button class="btn" id="drillType" ${typeQs.length ? '' : 'disabled'}>Bắt đầu</button></div></div>` : ''}
    <div class="grid g3">${list.map(t => { const n = testQs(t).length; return `<div class="card tcard"><div class="row"><span class="tag">${SEC[t.sec] || 'Của tôi'}</span>${t.shared ? '<span class="tag ok">Thư viện chung</span>' : ''}</div><h3>${esc(t.name)}</h3><div class="meta"><span>${n} câu</span><span>${Math.round(t.secs / 60)} phút</span>${best[t.id] != null ? `<span>Cao nhất ${best[t.id]}%</span>` : ''}</div><div class="row"><button class="btn sm" data-start="${esc(t.id)}">Bắt đầu</button>${t.shared ? (ST.admin ? `<button class="btn sm line" data-unshare="${esc(t.id)}">Gỡ khỏi thư viện chung</button>` : '') : t.builtin ? '' : `${ST.admin ? `<button class="btn sm ghost" data-share="${esc(t.id)}">Chia sẻ cho mọi người</button>` : ''}<button class="btn sm line" data-deltest="${esc(t.id)}">Xoá</button>`}</div></div>`; }).join('') || '<div class="empty">Chưa có đề trong mục này.</div>'}</div>
    <p class="small mut" style="margin-top:16px">Đề thi thử chính thức miễn phí: <a href="https://www.mba.com/exam-prep/gmat-official-starter-kit-practice-exams-1-and-2-free">GMAT Official Starter Kit + Practice Exams 1 &amp; 2</a>. Làm xong hãy nhập điểm ở mục Dự báo để dự báo chính xác hơn.</p>`;
    gb.onclick = e => {
      const f = e.target.closest('[data-gf]'); if (f) { gFilter = f.dataset.gf; views.gmat(root); return; }
      const ty = e.target.closest('[data-qt]'); if (ty) { gType = gType === ty.dataset.qt ? '' : ty.dataset.qt; views.gmat(root); return; }
      if (e.target.closest('#drillType')) { const qs = shuffle(typeQs); startTest({ id: 'type-' + gType, name: 'Luyện ' + QT[gType], sec: qs[0].sec, qs, secs: qs.reduce((t, q) => t + (BANK.secTime[q.sec] || 120), 0) }); return; }
      const s = e.target.closest('[data-start]'); if (s) startTest(allTests().find(t => t.id === s.dataset.start));
      const sh = e.target.closest('[data-share]'); if (sh) { shareTest(ST.items[sh.dataset.share]).then(() => views.gmat(root)); return; }
      const us = e.target.closest('[data-unshare]'); if (us) { if (us.dataset.c) unshareTest(us.dataset.unshare).then(() => views.gmat(root)); else { us.dataset.c = 1; us.textContent = 'Bấm lần nữa để gỡ'; } return; }
      const d = e.target.closest('[data-deltest]'); if (d && d.dataset.confirm) { delItem(d.dataset.deltest); views.gmat(root); } else if (d) { d.dataset.confirm = 1; d.textContent = 'Bấm lần nữa để xoá'; }
    };
  } else if (gTab === 'saved') {
    const sv = items('saved').sort((a, b) => b.at - a.at);
    gb.innerHTML = sv.length ? `<div class="row" style="margin-bottom:12px"><button class="btn" id="drillSaved">Luyện lại tất cả câu đã lưu</button></div>` + sv.map(s => qCard(s.q, s)).join('') : '<div class="empty">Bấm "Lưu câu + lời giải" trong lúc làm bài để lưu câu vào đây.</div>';
    const ds = $('#drillSaved'); if (ds) ds.onclick = () => startTest({ id: 'saved-drill', name: 'Luyện câu đã lưu', sec: 'MY', qs: sv.map(s => s.q), secs: sv.reduce((t, s) => t + (BANK.secTime[s.q.sec] || 120), 0) });
    gb.onclick = e => { const d = e.target.closest('[data-unsave]'); if (d) { delItem(d.dataset.unsave); views.gmat(root); } const n = e.target.closest('[data-todraft]'); if (n) { addDraft(getQ(n.dataset.todraft)); views.gmat(root); } };
    gb.addEventListener('change', e => { const n = e.target.closest('[data-note]'); if (n) { const s = ST.items[n.dataset.note]; s.note = n.value; putItem(s, 1000); } });
  } else if (gTab === 'draft') {
    gb.innerHTML = draft.length ? `<div class="card" style="margin-bottom:14px"><div class="grid g2"><label class="f">Tên đề mới<input type="text" id="dName" value="Đề ôn ${fmtD(dkey())}"></label><label class="f">Thời gian (phút)<input type="number" id="dMin" min="1" value="${Math.ceil(draft.reduce((t, q) => t + (BANK.secTime[q.sec] || 120), 0) / 60)}"></label></div><div class="row" style="margin-top:12px"><button class="btn" id="mkTest">Tạo đề</button><button class="btn line" id="clrDraft">Xoá hết</button></div></div>` + draft.map(q => qCard(q, null, true)).join('') : '<div class="empty">Bấm "Thêm vào đề mới" ở mỗi câu khi làm bài hoặc xem lại, để gom các câu muốn luyện cho nhuần nhuyễn thành một đề riêng.</div>';
    const mk = $('#mkTest'); if (mk) mk.onclick = () => { const t = putItem({ kind: 'test', name: $('#dName').value || 'Đề ôn', sec: 'MY', qs: draft.map(q => ({ ...q })), secs: Math.max(1, +$('#dMin').value) * 60, at: Date.now() }); ST.core.draft = []; S.saveCore(); toast('Đã tạo đề ' + t.name); gTab = 'tests'; gFilter = 'MY'; views.gmat(root); };
    const cl = $('#clrDraft'); if (cl) cl.onclick = () => { ST.core.draft = []; S.saveCore(); views.gmat(root); };
    gb.onclick = e => { const r = e.target.closest('[data-undraft]'); if (r) { ST.core.draft = draft.filter(q => q.id !== r.dataset.undraft); S.saveCore(); views.gmat(root); } };
  } else {
    const atts = items('att').sort((a, b) => b.at - a.at);
    gb.innerHTML = atts.length ? `<div class="card scroll"><table class="stack"><thead><tr><th>Ngày</th><th>Đề</th><th class="n">Đúng</th><th class="n">Tỉ lệ</th><th class="n">Ước tính</th><th class="n">Thời gian</th><th></th></tr></thead><tbody>${atts.map(a => `<tr><td>${fmtD(new Date(a.at))}</td><td>${esc(a.name)}</td><td class="n">${a.c}/${a.n}</td><td class="n">${pct(a.c, a.n)}%</td><td class="n">${a.n >= 5 ? a.est : '–'}</td><td class="n">${mmss(a.used)}</td><td><button class="btn sm ghost" data-review="${esc(a.id)}">Xem lại</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có bài nào.</div>';
    gb.onclick = e => { const r = e.target.closest('[data-review]'); if (r) showReview(ST.items[r.dataset.review]); };
  }
};
function qCard(q, saved, inDraft) {
  if (!q) return '';
  return `<div class="card brushable" style="margin-bottom:12px"><div class="row">${tagsHTML(q)}<span class="sp"></span>
  ${saved ? `<button class="btn sm ghost" data-todraft="${esc(q.id)}">Thêm vào đề mới</button><button class="btn sm line" data-unsave="${esc(saved.id)}">Bỏ lưu</button>` : ''}${inDraft ? `<button class="btn sm line" data-undraft="${esc(q.id)}">Bỏ khỏi đề</button>` : ''}</div>
  ${q.passage ? `<details style="margin-top:8px"><summary>Đoạn văn / dữ liệu</summary><div class="passage">${esc(q.passage)}</div></details>` : ''}
  ${chartHTML(q.chart)}<div class="qtext" style="margin-top:8px">${esc(q.q)}</div>${q.table ? tableHTML(q.table) : ''}
  ${q.type === 'tf' ? `<ol>${q.statements.map((s, i) => `<li>${esc(s)} <b>${q.answer[i] ? 'Đúng' : 'Sai'}</b></li>`).join('')}</ol>` : q.type === 'twopart' ? `<p>${q.cols.map((c, i) => `${esc(c)}: <b>${esc(q.options[q.answer[i]])}</b>`).join(' · ')}</p>` : `<ol type="A">${q.choices.map((c, i) => `<li ${i === q.answer ? 'style="font-weight:600;color:var(--ok)"' : ''}>${esc(c)}</li>`).join('')}</ol>`}
  ${q.ex ? `<div class="ex"><b>Lời giải:</b> ${esc(q.ex)}</div>` : ''}
  ${saved ? `<label class="f" style="margin-top:10px">Ghi chú của bạn<input type="text" data-note="${esc(saved.id)}" value="${esc(saved.note || '')}" placeholder="Vì sao sai, mẹo nhớ…"></label>` : ''}</div>`;
}
const tableHTML = t => `<div class="scroll"><table style="margin-top:10px"><thead><tr>${t[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function addDraft(q) { if (!q) return; ST.core.draft ||= []; if (ST.core.draft.some(x => x.id === q.id)) { toast('Câu này đã có trong đề mới'); return; } ST.core.draft.push(JSON.parse(JSON.stringify(q))); S.saveCore(); toast(`Đã thêm vào đề mới (${ST.core.draft.length} câu)`); }
function saveQ(q) { const ex = items('saved').find(s => s.q.id === q.id); if (ex) { toast('Câu này đã được lưu'); return false; } putItem({ kind: 'saved', q: JSON.parse(JSON.stringify(q)), at: Date.now(), note: '' }); toast('Đã lưu câu hỏi và lời giải'); return true; }

/* ---------- runner ---------- */
let R = null;
function startTest(t) {
  if (!t) return;
  const qs = testQs(t); if (!qs.length) { toast('Đề trống'); return; }
  R = { t, qs, i: 0, ans: qs.map(() => null), tq: qs.map(() => 0), left: t.secs, start: Date.now(), done: false, last: Date.now() };
  track = 'g';
  $('#runner').classList.add('show'); document.body.style.overflow = 'hidden';
  R.timer = setInterval(() => {
    if (R.done) return;
    const now = Date.now(), dt = (now - R.last) / 1000; R.last = now;
    R.left -= dt; R.tq[R.i] += dt; lastAct = now;
    const c = $('#clock'); if (c) { c.textContent = mmss(Math.max(0, R.left)); c.classList.toggle('low', R.left < 60); }
    if (!R.w5 && R.t.secs >= 900 && R.left <= 300 && R.left > 0) { R.w5 = 1; window.NT && NT.fire('Còn 5 phút', 'Bài “' + R.t.name + '” sắp hết giờ. Ưu tiên câu dễ, đoán thông minh câu khó.', 'alarm', 'timer'); }
    if (R.left <= 0) { window.NT && NT.fire('Hết giờ!', 'Bài “' + R.t.name + '” đã được nộp tự động.', 'alarm', 'timer'); toast('Hết giờ! Bài đã được nộp.'); submit(true); }
  }, 500);
  drawQ();
}
function drawQ() {
  const q = R.qs[R.i], a = R.ans[R.i], rv = R.done;
  const saved = items('saved').some(s => s.q.id === q.id), inD = (ST.core.draft || []).some(x => x.id === q.id);
  const nav = R.qs.map((x, i) => `<button data-go="${i}" class="${i === R.i ? 'cur' : ''} ${rv ? (isRight(x, R.ans[i]) ? 'okq' : 'badq') : R.ans[i] != null ? 'ans' : ''}">${i + 1}</button>`).join('');
  let body = '';
  if (q.type === 'tf') body = `<table class="tf"><tbody>${q.statements.map((s, i) => `<tr><td>${esc(s)}</td><td><div class="tg">${[true, false].map(v => `<button data-tf="${i}:${v}" class="${a && a[i] === v ? 'sel' : ''}" ${rv ? 'disabled' : ''} style="${rv && q.answer[i] === v ? 'outline:2px solid var(--ok)' : ''}">${v ? 'Đúng' : 'Sai'}</button>`).join('')}</div></td></tr>`).join('')}</tbody></table>`;
  else if (q.type === 'twopart') body = `<table class="tf"><thead><tr>${q.cols.map(c => `<th>${esc(c)}</th>`).join('')}<th></th></tr></thead><tbody>${q.options.map((o, oi) => `<tr>${q.cols.map((c, ci) => `<td><div class="tg"><button data-tp="${ci}:${oi}" class="${a && a[ci] === oi ? 'sel' : ''}" ${rv ? 'disabled' : ''} style="${rv && q.answer[ci] === oi ? 'outline:2px solid var(--ok)' : ''}" aria-label="${esc(c)}: ${esc(o)}">${a && a[ci] === oi ? '●' : '○'}</button></div></td>`).join('')}<td>${esc(o)}</td></tr>`).join('')}</tbody></table>`;
  else body = `<div class="choices">${q.choices.map((c, i) => `<button class="choice ${a === i ? 'sel' : ''} ${rv && i === q.answer ? 'right' : ''} ${rv && a === i && i !== q.answer ? 'wrong' : ''}" data-ch="${i}" ${rv ? 'disabled' : ''}><b>${LET[i]}</b><span>${esc(c)}</span></button>`).join('')}</div>`;
  const reasonSel = rv && !isRight(q, a) ? `<label class="f" style="margin-top:12px">Vì sao sai câu này?<select data-reason><option value="">Chọn lý do…</option>${REASONS.map(r => `<option ${R.att && R.att.res[R.i].reason === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>` : '';
  $('#runner').innerHTML = `<div class="rbar"><div class="in">
    ${rv ? `<b>Xem lại: ${R.att.c}/${R.att.n} đúng</b>` : `<span class="clock" id="clock">${mmss(R.left)}</span>`}
    <span class="mut small">${esc(R.t.name)} · Câu ${R.i + 1}/${R.qs.length}${rv ? ` · ${Math.round(R.tq[R.i])} giây` : ''}</span><span class="sp"></span>
    ${rv ? '<button class="btn sm" id="rClose">Đóng</button>' : '<button class="btn sm" id="rSubmit">Nộp bài</button><button class="btn sm line" id="rQuit">Thoát</button>'}
    <div class="qnav" style="flex-basis:100%">${nav}</div></div></div>
  <div class="qbody ${q.passage ? 'split' : ''}">
    ${q.passage ? `<div class="card brushable"><div class="passage">${esc(q.passage)}</div></div>` : ''}
    <div class="card"><div class="row">${tagsHTML(q)}</div>
    ${q.chart ? `<div style="margin-top:10px">${chartHTML(q.chart)}</div>` : ''}<div class="qtext brushable" style="margin-top:10px">${esc(q.q)}</div>${q.table ? `<div class="brushable">${tableHTML(q.table)}</div>` : ''}${body}
    ${rv && q.ex ? `<div class="ex brushable"><b>Lời giải:</b> ${esc(q.ex)}</div>` : ''}${reasonSel}
    <div class="qtools"><button class="btn sm ${saved ? 'saved' : 'ghost'}" id="qSave">${saved ? '✓ Đã lưu câu + lời giải' : 'Lưu câu + lời giải'}</button><button class="btn sm ${inD ? 'saved' : 'ghost'}" id="qDraft">${inD ? '✓ Đã thêm vào đề mới' : 'Thêm vào đề mới'}</button><span class="sp"></span>
    <button class="btn sm line" id="qPrev" ${R.i ? '' : 'disabled'}>Câu trước</button><button class="btn sm" id="qNext">${R.i < R.qs.length - 1 ? 'Câu tiếp' : rv ? 'Đóng' : 'Nộp bài'}</button></div></div></div>`;
  const run = $('#runner');
  run.onclick = e => {
    const g = e.target.closest('[data-go]'); if (g) { R.i = +g.dataset.go; drawQ(); return; }
    const ch = e.target.closest('[data-ch]'); if (ch && !R.done) { R.ans[R.i] = +ch.dataset.ch; drawQ(); return; }
    const tf = e.target.closest('[data-tf]'); if (tf && !R.done) { const [i, v] = tf.dataset.tf.split(':'); const arr = R.ans[R.i] ? [...R.ans[R.i]] : q.statements.map(() => null); arr[+i] = v === 'true'; R.ans[R.i] = arr; drawQ(); return; }
    const tp = e.target.closest('[data-tp]'); if (tp && !R.done) { const [c, o] = tp.dataset.tp.split(':').map(Number); const arr = R.ans[R.i] ? [...R.ans[R.i]] : [null, null]; arr[c] = o; R.ans[R.i] = arr; drawQ(); return; }
  };
  const sel = $('[data-reason]', run); if (sel) sel.onchange = () => { R.att.res[R.i].reason = sel.value; putItem(R.att, 800); };
  $('#qSave').onclick = () => { saveQ(q); drawQ(); };
  $('#qDraft').onclick = () => { addDraft(q); drawQ(); };
  $('#qPrev').onclick = () => { if (R.i) { R.i--; drawQ(); } };
  $('#qNext').onclick = () => { if (R.i < R.qs.length - 1) { R.i++; drawQ(); } else if (R.done) closeRunner(); else confirmSubmit(); };
  const sb = $('#rSubmit'); if (sb) sb.onclick = confirmSubmit;
  const qt = $('#rQuit'); if (qt) qt.onclick = () => { if (qt.dataset.c) { clearInterval(R.timer); closeRunner(); } else { qt.dataset.c = 1; qt.textContent = 'Bấm lần nữa để thoát (không lưu)'; } };
  const rc = $('#rClose'); if (rc) rc.onclick = closeRunner;
  run.scrollTop = 0;
}
function confirmSubmit() {
  const blank = R.ans.filter(a => a == null).length;
  if (!blank) { submit(); return; }
  const b = $('#rSubmit'); if (b && b.dataset.c) { submit(); return; }
  if (b) { b.dataset.c = 1; b.textContent = `Còn ${blank} câu trống. Bấm lần nữa để nộp`; }
}
function submit() {
  clearInterval(R.timer); R.done = true;
  const res = R.qs.map((q, i) => { const ok = isRight(q, R.ans[i]); const slow = R.tq[i] > (BANK.secTime[q.sec] || 120) * 1.5; return { qid: q.id, q: JSON.parse(JSON.stringify(q)), a: R.ans[i], ok, t: Math.round(R.tq[i]), reason: ok ? '' : R.ans[i] == null ? 'Hết giờ / làm chậm' : slow ? 'Hết giờ / làm chậm' : '' }; });
  const c = res.filter(r => r.ok).length, n = res.length;
  const att = { kind: 'att', testId: R.t.id, name: R.t.name, sec: R.t.sec, at: Date.now(), used: Math.round(R.t.secs - Math.max(0, R.left)), c, n, est: estScore(c / n), res };
  R.att = putItem(att, 100);
  logAns('g', c, n);
  R.i = 0; drawQ();
  modal(`<h2>Kết quả: ${c}/${n} câu đúng (${pct(c, n)}%)</h2><p>Thời gian: ${mmss(att.used)}${n >= 5 ? ` · Điểm quy đổi ước tính: <b>${att.est}</b>` : ''}</p><p class="mut">Ở mỗi câu sai, hãy chọn "Vì sao sai" để phần thống kê chỉ ra lỗi bạn hay mắc.</p><button class="btn" onclick="U.closeModal()">Xem lại từng câu</button>`);
}
function showReview(att) {
  if (!att) return;
  R = { t: { name: att.name, secs: 0 }, qs: att.res.map(r => r.q), i: 0, ans: att.res.map(r => r.a), tq: att.res.map(r => r.t), done: true, att };
  $('#runner').classList.add('show'); document.body.style.overflow = 'hidden'; drawQ();
}
window.showReview = showReview; window.startTest = startTest; window.allTests = allTests; window.getQ = getQ; window.testQs = testQs; window.SEC = SEC;
function closeRunner() { if (R && R.timer) clearInterval(R.timer); $('#runner').classList.remove('show'); $('#runner').innerHTML = ''; document.body.style.overflow = ''; R = null; route(); }

/* ---------- import ---------- */
function parseCSV(txt) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
window.parseCSV = parseCSV;
const typeOf = s => { s = (s || '').toLowerCase().replace(/[^a-z]/g, ''); return s.startsWith('ps') || s.startsWith('problem') ? 'PS' : s.startsWith('ds') || s.startsWith('datasuf') ? 'DS' : s.startsWith('cr') || s.startsWith('critical') ? 'CR' : s.startsWith('rc') || s.startsWith('reading') ? 'RC' : s.startsWith('gt') || s.startsWith('graph') || s.startsWith('table') ? 'GT' : s.startsWith('ms') || s.startsWith('multi') ? 'MSR' : s.startsWith('tp') || s.startsWith('two') ? 'TPA' : undefined; };
const secOf = s => { s = (s || '').toLowerCase(); return s.startsWith('v') ? 'VR' : s.startsWith('d') ? 'DI' : 'QR'; };
function parseImport(txt) {
  const out = [];
  if (/^\s*section\s*,/i.test(txt)) {
    const rows = parseCSV(txt); const h = rows[0].map(x => x.trim().toLowerCase());
    const col = n => h.indexOf(n);
    for (const r of rows.slice(1)) {
      const choices = ['a', 'b', 'c', 'd', 'e'].map(k => (r[col(k)] || '').trim()).filter(Boolean);
      const ans = LET.indexOf((r[col('answer')] || '').trim().toUpperCase()[0]);
      if (!r[col('question')] || choices.length < 2 || ans < 0) continue;
      out.push({ id: 'c' + uid(), sec: secOf(r[col('section')]), topic: (r[col('topic')] || 'Tự nhập').trim(), type: 'mc', q: r[col('question')].trim(), choices, answer: ans, ex: (r[col('explanation')] || '').trim(), passage: col('passage') >= 0 ? (r[col('passage')] || '').trim() || undefined : undefined, qtype: col('type') >= 0 ? typeOf(r[col('type')]) : undefined });
    }
    return out;
  }
  for (const blk of txt.split(/\n\s*-{3,}\s*\n/)) {
    const q = { id: 'c' + uid(), sec: 'QR', topic: 'Tự nhập', type: 'mc', q: '', choices: [], answer: -1, ex: '' };
    let cur = 'q';
    for (const line of blk.split('\n')) {
      let m;
      if ((m = line.match(/^\s*([A-E])[\).:]\s*(.*)$/))) { q.choices[LET.indexOf(m[1])] = m[2].trim(); cur = 'c'; }
      else if ((m = line.match(/^\s*(answer|đáp án)\s*:\s*([A-E])/i))) { q.answer = LET.indexOf(m[2].toUpperCase()); cur = 'x'; }
      else if ((m = line.match(/^\s*(explanation|giải thích|lời giải)\s*:\s*(.*)$/i))) { q.ex = m[2]; cur = 'ex'; }
      else if ((m = line.match(/^\s*(section|phần)\s*:\s*(.*)$/i))) q.sec = secOf(m[2]);
      else if ((m = line.match(/^\s*(topic|dạng)\s*:\s*(.*)$/i))) q.topic = m[2].trim();
      else if ((m = line.match(/^\s*(type|loại)\s*:\s*(.*)$/i))) q.qtype = typeOf(m[2]);
      else if ((m = line.match(/^\s*(passage|đoạn văn)\s*:\s*(.*)$/i))) { q.passage = m[2]; cur = 'p'; }
      else if ((m = line.match(/^\s*(q|question|câu hỏi)\s*[:.]\s*(.*)$/i))) { q.q = m[2]; cur = 'q'; }
      else if (cur === 'q') q.q += (q.q ? '\n' : '') + line;
      else if (cur === 'ex') q.ex += '\n' + line;
      else if (cur === 'p') q.passage += '\n' + line;
    }
    q.q = q.q.trim(); q.choices = q.choices.filter(c => c != null);
    if (q.q && q.choices.length >= 2 && q.answer >= 0) out.push(q);
  }
  return out;
}
function openImport() {
  const m = modal(`<h2>Nhập đề của bạn</h2><p class="mut">Dán câu hỏi theo mẫu dưới (mỗi câu cách nhau bằng dòng ---), hoặc chọn file .txt/.csv. Dòng "Type:" là loại câu hỏi (Problem Solving, Data Sufficiency, Critical Reasoning, Reading Comp., Graphs &amp; Tables, Multi-Source, Two-Part); bỏ trống thì tự đoán theo phần thi. File CSV cần cột: section, type, topic, question, A, B, C, D, E, answer, explanation (passage tuỳ chọn).</p>
  <div class="grid g2"><label class="f">Tên đề<input type="text" id="iName" value="Đề tự nhập ${fmtD(dkey())}"></label><label class="f">Thời gian (phút, để trống = tự tính)<input type="number" id="iMin" min="1"></label></div>
  <label class="f" style="margin-top:10px">Nội dung<textarea id="iTxt" placeholder="Section: Quant\nType: Problem Solving\nTopic: Phần trăm\nQ: A shirt costs $40 after a 20% discount. What was the original price?\nA) $45\nB) $48\nC) $50\nD) $52\nE) $60\nAnswer: C\nExplanation: 40 / 0.8 = 50\n---\nQ: ..."></textarea></label>
  <div class="row" style="margin-top:10px"><input type="file" id="iFile" accept=".txt,.csv,text/plain,text/csv"><span class="sp"></span><span id="iCount" class="small mut"></span></div>
  ${ST.admin ? '<label class="row small" style="margin-top:10px"><input type="checkbox" id="iShare" style="width:20px;height:20px"> Chia sẻ luôn vào Thư viện chung cho mọi người</label>' : ''}
  <div class="row" style="margin-top:12px"><button class="btn" id="iOk">Tạo đề</button></div>`);
  const upd = () => { const n = parseImport($('#iTxt', m).value).length; $('#iCount', m).textContent = n ? `Nhận diện được ${n} câu` : ''; };
  $('#iTxt', m).oninput = upd;
  $('#iFile', m).onchange = async e => { const f = e.target.files[0]; if (f) { $('#iTxt', m).value = await f.text(); upd(); } };
  $('#iOk', m).onclick = () => {
    const qs = parseImport($('#iTxt', m).value);
    if (!qs.length) { toast('Chưa nhận diện được câu nào. Kiểm tra lại định dạng.'); return; }
    const mins = +$('#iMin', m).value; const secs = mins > 0 ? mins * 60 : qs.reduce((t, q) => t + BANK.secTime[q.sec], 0);
    const big = JSON.stringify(qs).length > 200000;
    if (big) { toast('Đề quá lớn, hãy chia nhỏ (tối đa khoảng 150 câu mỗi đề).'); return; }
    const nt = putItem({ kind: 'test', name: $('#iName', m).value || 'Đề tự nhập', sec: 'MY', qs, secs, at: Date.now() });
    const shr = $('#iShare', m); if (shr && shr.checked) shareTest(nt).then(() => route());
    closeModal(); toast(`Đã tạo đề với ${qs.length} câu`); gTab = 'tests'; gFilter = 'MY'; location.hash = '#gmat'; route();
  };
}

/* ---------- stats ---------- */
views.stats = root => {
  const A = analysis();
  const secRows = ['QR', 'VR', 'DI'].map(s => { const x = A.secs[s] || { n: 0, c: 0, t: 0 }; return `<tr><td>${SEC[s]}</td><td class="n">${x.n}</td><td class="n">${x.n ? pct(x.c, x.n) + '%' : '–'}</td><td class="n">${x.n ? Math.round(x.t / x.n) + ' giây' : '–'}</td><td class="n">${Math.round(BANK.secTime[s])} giây</td></tr>`; }).join('');
  const rs = Object.entries(A.reasons).sort((a, b) => b[1] - a[1]); const rsT = rs.reduce((s, x) => s + x[1], 0);
  root.innerHTML = `<h1>Thống kê & phân tích lỗi</h1><p class="mut">Tổng hợp từ ${A.atts.length} bài đã làm.</p>
  <div class="grid g2">
    <div class="card"><h3>Điểm ước tính theo thời gian</h3><div class="fig" id="scoreFig"></div><p class="small mut">Chấm tròn: bài luyện (quy đổi thô). Hình vuông: điểm thi thử chính thức. Đường nét đứt: mục tiêu.</p></div>
    <div class="card" id="fcCard2">${fcHTML()}</div>
    <div class="card scroll"><h3>Theo phần thi</h3><table class="stack"><thead><tr><th>Phần</th><th class="n">Số câu</th><th class="n">Đúng</th><th class="n">TB/câu</th><th class="n">Chuẩn</th></tr></thead><tbody>${secRows}</tbody></table></div>
    <div class="card"><h3>Hay sai vì lý do gì</h3>${rs.length ? rs.map(([r, n]) => `<div class="hbar"><span>${esc(r)}</span><div class="bar bad"><i style="width:${pct(n, rsT)}%"></i></div><span class="n">${n}</span></div>`).join('') + `<p class="small">${topReasonAdvice(A)}</p>` : '<p class="mut">Chưa có câu sai nào được ghi nhận.</p>'}</div>
  </div>
  <div class="card scroll" style="margin-top:16px"><h3>Theo loại câu hỏi</h3><table class="stack"><thead><tr><th>Loại câu hỏi</th><th class="n">Số câu</th><th class="n">Đúng</th><th>Tỉ lệ</th><th class="n">TB/câu</th></tr></thead><tbody>${Object.entries(QT).map(([k, n]) => { const x = A.types[k]; return `<tr><td>${esc(n)}</td><td class="n">${x ? x.n : 0}</td><td class="n">${x ? x.c : '–'}</td><td style="min-width:120px">${x ? `<div class="bar ${x.c / x.n < .6 ? 'bad' : x.c / x.n >= .85 ? 'ok' : ''}"><i style="width:${pct(x.c, x.n)}%"></i></div><span class="small">${pct(x.c, x.n)}%</span>` : '<span class="small mut">Chưa làm</span>'}</td><td class="n">${x ? Math.round(x.t / x.n) + ' giây' : '–'}</td></tr>`; }).join('')}</tbody></table></div>
  <div class="card" style="margin-top:16px"><h3>Độ chính xác theo chủ đề</h3>${A.topics.length ? A.topics.map(t => `<div class="hbar"><span>${esc(t.topic)} <span class="mut small">${t.sec}</span></span><div class="bar ${t.c / t.n < .6 ? 'bad' : t.c / t.n >= .85 ? 'ok' : ''}"><i style="width:${pct(t.c, t.n)}%"></i></div><span class="n">${pct(t.c, t.n)}%</span></div>`).join('') : '<p class="mut">Chưa có dữ liệu.</p>'}
  ${A.weak.length ? `<h3 style="margin-top:16px">Đề xuất tập trung</h3><ol>${A.weak.map(w => `<li><b>${esc(w.topic)}</b> (${pct(w.c, w.n)}% đúng sau ${w.n} câu): làm lại các câu sai của dạng này, rồi luyện thêm 10 câu cùng dạng.</li>`).join('')}</ol><button class="btn" id="drillWeak">Tạo đề luyện từ các câu đã sai</button>` : ''}</div>
  <div class="card" style="margin-top:16px"><h3>Các câu sai gần đây</h3><div id="wrongList"></div></div>`;
  bindFc($('#fcCard2'), () => views.stats(root));
  const wrong = []; items('att').sort((a, b) => b.at - a.at).forEach(a => a.res.forEach((r, i) => { if (!r.ok && wrong.length < 15) wrong.push([a, r, i]); }));
  $('#wrongList').innerHTML = wrong.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Ngày</th><th>Loại</th><th>Câu hỏi</th><th>Lý do</th><th></th></tr></thead><tbody>${wrong.map(([a, r, i]) => `<tr><td>${fmtD(new Date(a.at))}</td><td>${esc(QT[qt(r.q)])}</td><td>${esc(r.q.q.slice(0, 90))}${r.q.q.length > 90 ? '…' : ''}</td><td>${esc(r.reason || 'Chưa phân loại')}</td><td><button class="btn sm ghost" data-rv="${esc(a.id)}:${i}">Xem</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">Chưa có câu sai.</p>';
  root.onclick = e => { const b = e.target.closest('[data-rv]'); if (b) { const [id, i] = b.dataset.rv.split(':'); showReview(ST.items[id]); R.i = +i; drawQ(); } };
  const dw = $('#drillWeak'); if (dw) dw.onclick = () => { const seen = new Set(), qs = []; wrong.forEach(([, r]) => { if (!seen.has(r.q.id)) { seen.add(r.q.id); qs.push(r.q); } }); startTest({ id: 'wrong-drill', name: 'Luyện lại câu sai', sec: 'MY', qs, secs: qs.reduce((t, q) => t + (BANK.secTime[q.sec] || 120), 0) }); };
  drawScoreFig();
};
function drawScoreFig() {
  const s = $('#scoreFig'); if (!s) return;
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight, pts = scorePoints(), f = forecast(), tg = +ST.core.target || 605;
    if (!pts.length) { s.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="currentColor" opacity=".6" font-size="14">Chưa có điểm. Làm bài từ 5 câu trở lên để có điểm ước tính.</text></svg>`; return; }
    const t0 = pts[0].t, ex = f.ex ? f.ex.getTime() : 0, t1 = Math.max(Date.now(), pts[pts.length - 1].t, ex) + 864e5;
    const ys = pts.map(p => p.s).concat(tg); let lo = Math.max(205, Math.min(...ys) - 40), hi = Math.min(805, Math.max(...ys) + 40);
    const L = 44, Rr = 12, T = 12, B = 26, x = t => L + (t - t0) / (t1 - t0 || 1) * (W - L - Rr), y = v => T + (hi - v) / (hi - lo || 1) * (H - T - B);
    const ticks = []; for (let v = Math.ceil(lo / 50) * 50; v <= hi; v += 50) ticks.push(v);
    let proj = '';
    if (!f.msg) { const a = Date.now(), b = t1; const va = f.my + f.slope * (a / 864e5 - f.mx), vb = f.my + f.slope * (b / 864e5 - f.mx); proj = `<line x1="${x(a)}" y1="${y(Math.max(lo, Math.min(hi, va)))}" x2="${x(b)}" y2="${y(Math.max(lo, Math.min(hi, vb)))}" stroke="var(--pri2)" stroke-width="2" stroke-dasharray="2 5"/>`; }
    s.innerHTML = `<svg viewBox="0 0 ${W} ${H}" font-size="12">
      ${ticks.map(v => `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" fill="var(--mut)">${v}</text>`).join('')}
      <line x1="${L}" x2="${W - Rr}" y1="${y(tg)}" y2="${y(tg)}" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W - Rr}" y="${y(tg) - 6}" text-anchor="end" fill="var(--warn)">Mục tiêu ${tg}</text>
      ${ex ? `<line x1="${x(ex)}" x2="${x(ex)}" y1="${T}" y2="${H - B}" stroke="var(--bad)" stroke-dasharray="3 3"/><text x="${x(ex) - 4}" y="${H - B - 6}" text-anchor="end" fill="var(--bad)">Ngày thi</text>` : ''}
      <polyline fill="none" stroke="var(--pri)" stroke-width="2" points="${pts.map(p => `${x(p.t)},${y(p.s)}`).join(' ')}"/>${proj}
      ${pts.map(p => p.kind === 'mock' ? `<rect x="${x(p.t) - 5}" y="${y(p.s) - 5}" width="10" height="10" fill="var(--warn)"/>` : `<circle cx="${x(p.t)}" cy="${y(p.s)}" r="4" fill="var(--pri)"/>`).join('')}
      <text x="${L}" y="${H - 6}" fill="var(--mut)">${fmtD(new Date(t0))}</text><text x="${W - Rr}" y="${H - 6}" text-anchor="end" fill="var(--mut)">${fmtD(new Date(t1))}</text></svg>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(s);
}

/* ---------- rewards view ---------- */
views.rewards = root => {
  const rw = ST.core.rew;
  const tbl = k => `<div class="scroll"><table class="stack"><thead><tr><th>Mức</th><th class="n">Phút / ngày</th><th class="n">Đúng tối thiểu %</th><th>Phần thưởng</th></tr></thead><tbody>${rw[k].map((t, i) => `<tr><td><input type="text" data-rw="${k}:${i}:name" value="${esc(t.name)}"></td><td class="n"><input type="number" min="1" data-rw="${k}:${i}:min" value="${t.min}" style="max-width:100px"></td><td class="n"><input type="number" min="0" max="100" data-rw="${k}:${i}:acc" value="${t.acc}" style="max-width:100px"></td><td><input type="text" data-rw="${k}:${i}:reward" value="${esc(t.reward)}"></td></tr>`).join('')}</tbody></table></div>
  <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-addt="${k}">Thêm mức</button>${rw[k].length > 1 ? `<button class="btn sm line" data-delt="${k}">Bỏ mức cuối</button>` : ''}</div>
  <div class="grid g2" style="margin-top:10px"><label class="f">Thưởng chuỗi: số ngày liên tục đạt mức đầu tiên<input type="number" min="2" data-st="${k}:days" value="${rw.streak[k].days}"></label><label class="f">Phần thưởng chuỗi<input type="text" data-st="${k}:reward" value="${esc(rw.streak[k].reward)}"></label></div>`;
  const stk = k => { let s = 0; const d = new Date(); if (dayStatus(k, dkey(d)).got < 0) d.setDate(d.getDate() - 1); while (dayStatus(k, dkey(d)).got >= 0) { s++; d.setDate(d.getDate() - 1); } return s; };
  const cl = [...ST.core.claims].sort((a, b) => b.at - a.at).slice(0, 30);
  root.innerHTML = `<h1>Phần thưởng</h1><p class="mut">Mỗi ngày, thời gian học và độ chính xác quyết định mức thưởng. Tiếng Trung được đặt dễ đạt hơn. Sửa trực tiếp trong bảng, thay đổi tự lưu.</p>
  <div class="grid g2">
    <div class="card"><h3>GMAT & từ vựng tiếng Anh</h3><p class="small mut">Chuỗi hiện tại: ${stk('g')}/${rw.streak.g.days} ngày ${stk('g') >= rw.streak.g.days ? `<button class="btn sm" data-claimS="g">Nhận: ${esc(rw.streak.g.reward)}</button>` : ''}</p>${tierHTML('g')}<h3 style="margin-top:16px">Cài đặt</h3>${tbl('g')}</div>
    <div class="card"><h3>Tiếng Trung</h3><p class="small mut">Chuỗi hiện tại: ${stk('z')}/${rw.streak.z.days} ngày ${stk('z') >= rw.streak.z.days ? `<button class="btn sm" data-claimS="z">Nhận: ${esc(rw.streak.z.reward)}</button>` : ''}</p>${tierHTML('z')}<h3 style="margin-top:16px">Cài đặt</h3>${tbl('z')}</div>
  </div>
  <div class="card" style="margin-top:16px"><h3>Lịch sử nhận thưởng</h3>${cl.length ? `<table class="stack"><thead><tr><th>Ngày</th><th>Môn</th><th>Mức</th><th>Phần thưởng</th></tr></thead><tbody>${cl.map(c => `<tr><td>${fmtD(c.date)}</td><td>${c.k === 'g' ? 'GMAT' : 'Tiếng Trung'}</td><td>${esc(c.name)}</td><td>${esc(c.reward)}</td></tr>`).join('')}</tbody></table>` : '<p class="mut">Chưa nhận thưởng nào.</p>'}
  <p class="small mut">Độ chính xác tính trên mọi câu trả lời trong ngày: bài GMAT, trắc nghiệm từ vựng, luyện tiếng Trung. Phần thưởng chuỗi tính khi mỗi ngày đạt ít nhất mức đầu tiên.</p></div>`;
  root.oninput = root.onchange = e => {
    const r = e.target.closest('[data-rw]'); if (r) { const [k, i, f] = r.dataset.rw.split(':'); rw[k][+i][f] = f === 'min' || f === 'acc' ? Math.max(0, +r.value || 0) : r.value; S.saveCore(); }
    const s = e.target.closest('[data-st]'); if (s) { const [k, f] = s.dataset.st.split(':'); rw.streak[k][f] = f === 'days' ? Math.max(2, +s.value || 2) : s.value; S.saveCore(); }
    if (e.type === 'change' && (r || s)) views.rewards(root);
  };
  root.onclick = e => {
    const a = e.target.closest('[data-addt]'); if (a) { const k = a.dataset.addt, l = rw[k][rw[k].length - 1]; rw[k].push({ name: 'Kim cương', min: l.min * 2, acc: Math.min(100, l.acc + 5), reward: 'Phần thưởng lớn' }); S.saveCore(); views.rewards(root); }
    const d = e.target.closest('[data-delt]'); if (d) { rw[d.dataset.delt].pop(); S.saveCore(); views.rewards(root); }
    const c = e.target.closest('[data-claimS]'); if (c) { const k = c.dataset.claims; ST.core.claims.push({ date: dkey(), k, tier: 99, name: `Chuỗi ${rw.streak[k].days} ngày`, reward: rw.streak[k].reward, at: Date.now() }); S.saveCore(); toast('Chúc mừng! ' + rw.streak[k].reward); views.rewards(root); }
  };
};

/* ---------- vocab bank (English + other) ---------- */
const BOX = [0, 1, 2, 4, 7, 15, 30];
const srs = (c, ok) => { c.box = ok ? Math.min(6, (c.box || 0) + 1) : 0; c.due = Date.now() + BOX[c.box] * 864e5 - 3600e3; c.right = (c.right || 0) + (ok ? 1 : 0); c.wrong = (c.wrong || 0) + (ok ? 0 : 1); return c; };
window.srs = srs;
function updBank() { const n = items('vocab').length; const c = $('#bankCnt'); if (c) { c.textContent = n; c.style.display = n ? '' : 'none'; } }
let vMode = 'list';
views.vocab = root => {
  const V = items('vocab').sort((a, b) => b.at - a.at);
  const due = V.filter(v => (v.due || 0) <= Date.now());
  const mastered = V.filter(v => (v.box || 0) >= 4).length;
  root.innerHTML = `<div class="row"><div><h1>Từ vựng</h1><p class="mut" style="margin:0">Dùng brush ở thanh bên trái để quét từ trong đề, từ sẽ vào đây.</p></div></div>
  <div class="kpis"><div class="kpi"><div class="v">${V.length}</div><div class="k">Từ đã lưu</div></div><div class="kpi"><div class="v">${due.length}</div><div class="k">Đến hạn ôn</div></div><div class="kpi"><div class="v">${mastered}</div><div class="k">Đã thuộc (ôn đúng 4 lần liền)</div></div><div class="kpi"><div class="v">${(() => { const r = V.reduce((s, v) => s + (v.right || 0), 0), w = V.reduce((s, v) => s + (v.wrong || 0), 0); return r + w ? pct(r, r + w) + '%' : '–'; })()}</div><div class="k">Tỉ lệ nhớ đúng</div></div></div>
  <div class="card" style="margin-top:16px"><h3>Tra từ mới</h3><div class="row"><input type="text" id="lkIn" placeholder="Nhập từ hoặc cụm từ tiếng Anh, ví dụ: undermine" style="flex:1 1 260px"><button class="btn" id="lkBtn">Tra</button></div><div id="lkOut"></div></div>
  <div class="seg" style="margin:16px 0">${[['list', 'Kho từ'], ['flash', 'Flashcard'], ['mcq', 'Trắc nghiệm'], ['type', 'Gõ từ'], ['use', 'Đặt câu']].map(([k, n]) => `<button data-vm="${k}" class="${vMode === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div id="vbody"></div>`;
  $('.seg', root).onclick = e => { const b = e.target.closest('[data-vm]'); if (b) { vMode = b.dataset.vm; views.vocab(root); } };
  $('#lkBtn').onclick = () => lookup($('#lkIn').value.trim());
  $('#lkIn').onkeydown = e => { if (e.key === 'Enter') lookup($('#lkIn').value.trim()); };
  const vb = $('#vbody');
  const pool = (due.length >= 4 ? due : V);
  if (vMode === 'list') {
    vb.innerHTML = V.length ? `<div class="card scroll"><table class="stack"><thead><tr><th>Từ</th><th>Nghĩa</th><th>Ngữ cảnh</th><th class="n">Hộp</th><th></th></tr></thead><tbody>${V.map(v => `<tr><td><b>${esc(v.w)}</b>${v.lang === 'zh' ? ' <span class="tag">中</span>' : ''}</td><td><input type="text" data-vmean="${esc(v.id)}" value="${esc(v.m || '')}" placeholder="Thêm nghĩa"></td><td class="small mut">${esc((v.ctx || '').slice(0, 120))}</td><td class="n">${v.box || 0}/6</td><td><button class="btn sm line" data-vdel="${esc(v.id)}">Xoá</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có từ nào. Bật brush (biểu tượng cọ bên trái), rồi bôi đen từ trong đề để lưu; hoặc tra từ ở trên rồi bấm Lưu.</div>';
    vb.onchange = e => { const m = e.target.closest('[data-vmean]'); if (m) { const v = ST.items[m.dataset.vmean]; v.m = m.value; putItem(v, 800); } };
    vb.onclick = e => { const d = e.target.closest('[data-vdel]'); if (d) { delItem(d.dataset.vdel); views.vocab(root); } };
  } else if (!V.length) vb.innerHTML = '<div class="empty">Lưu ít nhất 1 từ để luyện.</div>';
  else if (vMode === 'flash') flashcards(vb, shuffle(pool).slice(0, 20), root);
  else if (vMode === 'mcq') mcqVocab(vb, shuffle(pool).slice(0, 10), V, root);
  else if (vMode === 'type') typeVocab(vb, shuffle(pool.filter(v => v.m)).slice(0, 10), root);
  else useVocab(vb, shuffle(V)[0]);
};
function flashcards(el, list, root) {
  let i = 0, flip = false;
  const draw = () => {
    if (i >= list.length) { el.innerHTML = `<div class="empty">Xong ${list.length} thẻ! <button class="btn sm" id="again">Ôn tiếp</button></div>`; $('#again').onclick = () => views.vocab(root); return; }
    const v = list[i];
    el.innerHTML = `<p class="mut small">Thẻ ${i + 1}/${list.length} · Bấm vào thẻ để lật</p><div class="flash" id="fc"><div>${flip ? `<div class="w">${esc(v.m || '(chưa có nghĩa)')}</div><p>${esc(v.ctx || '')}</p>` : `<div class="w">${esc(v.w)}</div>`}</div></div>
    <div class="row" style="margin-top:12px;justify-content:center">${flip ? '<button class="btn line" id="no">Chưa nhớ</button><button class="btn" id="yes">Đã nhớ</button>' : '<button class="btn ghost" id="fl">Lật thẻ</button>'}</div>`;
    $('#fc').onclick = () => { flip = !flip; draw(); }; const fl = $('#fl'); if (fl) fl.onclick = () => { flip = true; draw(); };
    const ans = ok => { srs(v, ok); putItem(v, 1500); logAns('g', ok ? 1 : 0); i++; flip = false; draw(); };
    if (flip) { $('#yes').onclick = () => ans(true); $('#no').onclick = () => ans(false); }
  };
  draw();
}
function mcqVocab(el, list, all, root) {
  const withM = all.filter(v => v.m); if (withM.length < 4) { el.innerHTML = '<div class="empty">Cần ít nhất 4 từ có nghĩa để làm trắc nghiệm. Thêm nghĩa trong Kho từ.</div>'; return; }
  list = list.filter(v => v.m); let i = 0, sc = 0;
  const draw = () => {
    if (i >= list.length) { el.innerHTML = `<div class="empty">Đúng ${sc}/${list.length}. <button class="btn sm" id="again">Làm lại</button></div>`; $('#again').onclick = () => views.vocab(root); return; }
    const v = list[i], opts = shuffle([v, ...shuffle(withM.filter(x => x.id !== v.id)).slice(0, 3)]);
    el.innerHTML = `<div class="card"><p class="mut small">Câu ${i + 1}/${list.length}</p><h2>${esc(v.w)}</h2><div class="choices">${opts.map((o, k) => `<button class="choice" data-o="${esc(o.id)}"><b>${LET[k]}</b><span>${esc(o.m)}</span></button>`).join('')}</div></div>`;
    el.onclick = e => { const b = e.target.closest('[data-o]'); if (!b || el.dataset.lock) return; el.dataset.lock = 1; const ok = b.dataset.o === v.id; if (ok) sc++; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $(`[data-o="${CSS.escape(v.id)}"]`, el).classList.add('right'); srs(v, ok); putItem(v, 1500); logAns('g', ok ? 1 : 0); setTimeout(() => { delete el.dataset.lock; i++; draw(); }, 900); };
  };
  draw();
}
function typeVocab(el, list, root) {
  if (!list.length) { el.innerHTML = '<div class="empty">Thêm nghĩa cho từ trong Kho từ để luyện gõ.</div>'; return; }
  let i = 0, sc = 0;
  const draw = () => {
    if (i >= list.length) { el.innerHTML = `<div class="empty">Đúng ${sc}/${list.length}. <button class="btn sm" id="again">Làm lại</button></div>`; $('#again').onclick = () => views.vocab(root); return; }
    const v = list[i];
    el.innerHTML = `<div class="card"><p class="mut small">Câu ${i + 1}/${list.length} · Gõ từ tiếng Anh có nghĩa:</p><h2>${esc(v.m)}</h2><div class="row"><input type="text" id="tIn" autocomplete="off" style="flex:1 1 240px"><button class="btn" id="tOk">Kiểm tra</button></div><p id="tRes"></p></div>`;
    const chk = () => { const ok = $('#tIn').value.trim().toLowerCase() === v.w.toLowerCase(); if (ok) sc++; $('#tRes').innerHTML = ok ? '<span class="tag ok">Chính xác</span>' : `<span class="tag bad">Đáp án: ${esc(v.w)}</span>`; srs(v, ok); putItem(v, 1500); logAns('g', ok ? 1 : 0); $('#tOk').textContent = 'Tiếp'; $('#tOk').onclick = () => { i++; draw(); }; };
    $('#tOk').onclick = chk; $('#tIn').onkeydown = e => { if (e.key === 'Enter') $('#tOk').click(); }; $('#tIn').focus();
  };
  draw();
}
function useVocab(el, v) {
  el.innerHTML = `<div class="card"><p class="mut small">Đặt một câu tiếng Anh dùng từ này. Claude sẽ nhận xét.</p><h2>${esc(v.w)}</h2><p class="mut">${esc(v.m || '')}</p><textarea id="uIn" placeholder="Viết câu của bạn…" style="min-height:90px"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="uOk">Nhận xét</button><button class="btn line" id="uNext">Từ khác</button></div><div id="uOut" class="ex" style="display:none"></div></div>`;
  $('#uNext').onclick = () => views.vocab($('#view'));
  $('#uOk').onclick = () => askClaude(`Bạn là giáo viên tiếng Anh. Người học (người Việt, đang ôn GMAT) đặt câu với từ "${v.w}". Câu: "${$('#uIn').value}". Trả lời ngắn bằng tiếng Việt: câu đúng hay sai ngữ pháp và cách dùng từ, sửa lại nếu cần, và cho 1 câu mẫu tự nhiên hơn. Kết thúc bằng một dòng "KẾT QUẢ: ĐÚNG" hoặc "KẾT QUẢ: SAI".`, $('#uOut'), txt => logAns('g', /KẾT QUẢ:\s*ĐÚNG/i.test(txt) ? 1 : 0));
}
async function askClaude(prompt, out, done) {
  out.style.display = 'block'; out.textContent = 'Đang hỏi Claude…';
  try {
    const sample = await claude.use('sample');
    if (!sample) { out.textContent = 'Tính năng hỏi Claude chưa bật cho trang này.'; return; }
    const r = await sample(prompt, { modelTier: 'quick', onText: ({ text }) => { out.textContent = text; } });
    out.textContent = r.text; done && done(r.text);
  } catch (e) { out.textContent = e && e.code === 'rate_limited' ? 'Đang quá tải, thử lại sau ít phút.' : 'Chưa hỏi được Claude: ' + (e && e.message || e); }
}
window.askClaude = askClaude;
async function lookup(w) {
  const out = $('#lkOut'); if (!w || !out) return;
  out.innerHTML = '<p class="mut">Đang tra…</p>';
  try {
    const sample = await claude.use('sample');
    if (!sample) { out.innerHTML = '<p class="mut">Tính năng tra từ cần quyền hỏi Claude. Bạn vẫn có thể lưu từ và tự nhập nghĩa.</p>' + saveRow(w, ''); bindSave(out, w); return; }
    const j = await sample.json(`Tra từ tiếng Anh cho người Việt ôn GMAT. Từ: "${w}". Trả về JSON đúng dạng {"word":"","ipa":"","pos":"","meaning_vi":"nghĩa tiếng Việt ngắn gọn","definition_en":"","example":"câu ví dụ tiếng Anh phong cách GMAT","example_vi":"","synonyms":["",""],"note":"lưu ý cách dùng hoặc bẫy thường gặp"}`, { modelTier: 'quick' });
    const d = j && (j.value || j);
    out.innerHTML = `<div class="ex brushable"><h3 style="margin:0">${esc(d.word || w)} <span class="mut small">${esc(d.ipa || '')} · ${esc(d.pos || '')}</span></h3><p style="margin:6px 0"><b>${esc(d.meaning_vi || '')}</b></p><p class="small" style="margin:4px 0">${esc(d.definition_en || '')}</p><p style="margin:4px 0"><i>${esc(d.example || '')}</i><br><span class="small mut">${esc(d.example_vi || '')}</span></p>${(d.synonyms || []).length ? `<p class="small" style="margin:4px 0">Đồng nghĩa: ${esc(d.synonyms.join(', '))}</p>` : ''}${d.note ? `<p class="small" style="margin:4px 0">${esc(d.note)}</p>` : ''}</div>` + saveRow(w, d.meaning_vi || '', d.example || '');
    bindSave(out, w, d.meaning_vi || '', d.example || '');
  } catch (e) { out.innerHTML = `<p class="mut">Chưa tra được (${esc(e && (e.code || e.message) || '')}). Bạn vẫn có thể lưu từ.</p>` + saveRow(w, ''); bindSave(out, w); }
}
const saveRow = () => `<div class="row" style="margin-top:10px"><button class="btn sm" id="lkSave">Lưu vào kho từ</button></div>`;
function bindSave(out, w, m = '', ctx = '') { $('#lkSave', out).onclick = () => { addVocab(w, ctx, m); views.vocab($('#view')); }; }
function addVocab(w, ctx = '', m = '', lang = 'en') {
  w = w.trim(); if (!w) return;
  const ex = items('vocab').find(v => v.w.toLowerCase() === w.toLowerCase());
  if (ex) { if (m && !ex.m) { ex.m = m; putItem(ex); } toast(`"${w}" đã có trong kho từ`); return ex; }
  const v = putItem({ kind: 'vocab', w, m, ctx, lang, at: Date.now(), box: 0, due: Date.now() });
  toast(`Đã lưu "${w}" vào kho từ`); return v;
}
window.addVocab = addVocab;

/* ---------- brush ---------- */
let brush = null;
const setBrush = m => { brush = brush === m ? null : m; $('#bBrush').classList.toggle('on', brush === 'b'); $('#bHl').classList.toggle('on', brush === 'h'); $('#bBrush').setAttribute('aria-pressed', brush === 'b'); $('#bHl').setAttribute('aria-pressed', brush === 'h'); document.body.classList.toggle('brush', !!brush); if (brush) toast(brush === 'b' ? 'Brush bật: bôi đen từ hoặc cụm từ để tô sáng và lưu' : 'Bút tô sáng bật'); };
$('#bBrush').onclick = () => setBrush('b');
$('#bHl').onclick = () => setBrush('h');
$('#bBank').onclick = () => { vMode = 'list'; location.hash = '#vocab'; if ($('#runner').classList.contains('show')) toast('Kho từ sẽ mở khi bạn đóng bài làm'); };
const onSel = () => {
  if (!brush) return;
  const sel = getSelection(); if (!sel || sel.isCollapsed) return;
  const txt = sel.toString().replace(/\s+/g, ' ').trim(); if (!txt || txt.length > 80) { if (txt.length > 80) toast('Chọn ngắn hơn (tối đa 80 ký tự)'); return; }
  const range = sel.getRangeAt(0); const host = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
  if (!host || !host.closest('.brushable')) return;
  const ctx = (host.closest('.brushable').textContent || '').replace(/\s+/g, ' ');
  const at = ctx.indexOf(txt); const sentence = at < 0 ? '' : ctx.slice(Math.max(0, ctx.lastIndexOf('.', at) + 1), (ctx.indexOf('.', at + txt.length) + 1) || ctx.length).trim().slice(0, 240);
  try { const mk = document.createElement('mark'); mk.className = 'hl' + (brush === 'b' ? ' saved' : ''); range.surroundContents(mk); } catch (e) { }
  sel.removeAllRanges();
  if (brush === 'b') {
    const zh = /[一-鿿]/.test(txt);
    if (zh && window.ZH && ZH.addCard(txt)) return;
    addVocab(txt, sentence, '', zh ? 'zh' : 'en');
  }
};
document.addEventListener('mouseup', () => setTimeout(onSel, 10));
document.addEventListener('touchend', () => setTimeout(onSel, 300));

/* ---------- search ---------- */
const qIn = $('#q'), sres = $('#sres');
let sT;
qIn.addEventListener('input', () => { clearTimeout(sT); sT = setTimeout(doSearch, 150); });
qIn.addEventListener('focus', () => { if (qIn.value.trim()) doSearch(); });
document.addEventListener('click', e => { if (!e.target.closest('.search')) sres.classList.remove('show'); });
async function doSearch() {
  const s = qIn.value.trim().toLowerCase(); if (!s) { sres.classList.remove('show'); return; }
  const groups = [];
  const tests = allTests().filter(t => t.name.toLowerCase().includes(s)).slice(0, 5).map(t => ({ l: t.name, a: () => startTest(t) }));
  if (tests.length) groups.push(['Đề GMAT', tests]);
  const allQ = [...BANK.questions, ...items('test').concat(ST.shared).flatMap(t => t.qs || [])];
  const qs = allQ.filter(q => (q.q + ' ' + q.topic + ' ' + QT[qt(q)] + ' ' + (q.passage || '')).toLowerCase().includes(s)).slice(0, 6).map(q => ({ l: `${q.topic}: ${q.q.slice(0, 70)}`, a: () => { modal(qCard(q)); } }));
  if (qs.length) groups.push(['Câu hỏi', qs]);
  const vs = items('vocab').filter(v => (v.w + ' ' + (v.m || '')).toLowerCase().includes(s)).slice(0, 5).map(v => ({ l: `${v.w}: ${v.m || ''}`, a: () => { vMode = 'list'; location.hash = '#vocab'; } }));
  if (vs.length) groups.push(['Kho từ', vs]);
  if (window.ZH) { const z = await ZH.search(s); if (z.length) groups.push(['Tiếng Trung', z]); }
  if (!groups.length) groups.push(['', [{ l: `Tra "${qIn.value.trim()}" trong từ điển`, a: () => { vMode = 'list'; location.hash = '#vocab'; setTimeout(() => { const i = $('#lkIn'); if (i) { i.value = qIn.value.trim(); $('#lkBtn').click(); } }, 50); } }]]);
  const acts = [];
  sres.innerHTML = groups.map(([h, arr]) => `${h ? `<h6>${esc(h)}</h6>` : ''}${arr.map(x => { acts.push(x.a); return `<button data-si="${acts.length - 1}">${esc(x.l)}</button>`; }).join('')}`).join('');
  sres.classList.add('show');
  sres.onclick = e => { const b = e.target.closest('[data-si]'); if (b) { sres.classList.remove('show'); acts[+b.dataset.si](); } };
}

/* ---------- start ---------- */
window.initStore = initStore;
}
