/* Bells and phone notifications: sound plays while the web is open; system notifications need the visitor's permission */
(() => {
  const KEY = 'gh-notify', LOGK = 'gh-notify-log';
  const DEF = { sound: true, push: false, remind: '20:00', remindOn: true, due: true, vol: 0.6 };
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const NS = Object.assign({}, DEF, ls(KEY) || {});
  const log = ls(LOGK) || {};
  const save = () => ls(KEY, NS), saveLog = () => ls(LOGK, log);
  const pad = n => String(n).padStart(2, '0');
  const dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* sound: synthesized, so no audio files are needed */
  let ac = null;
  const unlock = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, { passive: true }));
  const TUNES = {
    ding: [[880, 0, .5], [1318.5, .12, .7]],
    win: [[523.25, 0, .25], [659.25, .14, .25], [783.99, .28, .25], [1046.5, .42, .8]],
    alarm: [[988, 0, .18], [988, .25, .18], [988, .5, .18], [740, .8, .5]],
    remind: [[659.25, 0, .35], [880, .2, .35], [659.25, .4, .35], [880, .6, .6]]
  };
  function chime(kind = 'ding') {
    if (!NS.sound) return;
    unlock(); if (!ac) return;
    const t0 = ac.currentTime + .02;
    for (const [f, at, dur] of TUNES[kind] || TUNES.ding) {
      const o = ac.createOscillator(), g = ac.createGain(), o2 = ac.createOscillator(), g2 = ac.createGain();
      o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
      g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(NS.vol * .5, t0 + at + .015); g.gain.exponentialRampToValueAtTime(.0005, t0 + at + dur);
      g2.gain.setValueAtTime(0, t0 + at); g2.gain.linearRampToValueAtTime(NS.vol * .12, t0 + at + .015); g2.gain.exponentialRampToValueAtTime(.0005, t0 + at + dur * .7);
      o.connect(g).connect(ac.destination); o2.connect(g2).connect(ac.destination);
      o.start(t0 + at); o2.start(t0 + at); o.stop(t0 + at + dur + .05); o2.stop(t0 + at + dur + .05);
    }
    try { navigator.vibrate && navigator.vibrate(kind === 'alarm' ? [200, 100, 200, 100, 400] : [120, 60, 120]); } catch (e) { }
  }

  /* system notifications (GitHub version; a page inside Claude usually cannot show them) */
  let swReg = null;
  const canPush = () => 'Notification' in window && !window.claude;
  if (canPush() && 'serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('firebase-messaging-sw.js').then(r => swReg = r).catch(() => { });
  }
  async function sysNotify(title, body, tag) {
    if (!NS.push || !canPush() || Notification.permission !== 'granted') return false;
    const opt = { body, tag, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [150, 80, 150], renotify: true, data: { url: location.href.split('#')[0] + '#home' } };
    try { const r = swReg || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration()); if (r) { await r.showNotification(title, opt); return true; } } catch (e) { }
    try { new Notification(title, opt); return true; } catch (e) { return false; }
  }
  function banner(title, body, kind) {
    let b = document.getElementById('ntBanner');
    if (!b) { b = document.createElement('div'); b.id = 'ntBanner'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.className = 'nt-' + kind; b.innerHTML = `<b>${esc(title)}</b><span>${esc(body)}</span><button aria-label="Đóng">×</button>`;
    b.classList.add('show'); b.querySelector('button').onclick = () => b.classList.remove('show');
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 8000);
  }
  const alertBox = m => banner('Chưa bật được thông báo', m, 'alarm');
  async function fire(title, body, kind = 'ding', tag = kind) {
    chime(kind);
    banner(title, body, kind);
    if (document.hidden || NS.push) await sysNotify(title, body, tag);
  }

  /* reminders while the web is closed: Firebase Cloud Messaging token saved in push/{uid}; a GitHub Action sends them */
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const goalMin = () => { try { return Math.min(...['g', 'z'].map(k => ST.core.rew[k][0].min)); } catch (e) { return 15; } };
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
  async function cloudSettings(on) {
    if (!window.FB) return;
    await FB.fs.collection('push').doc(FB.user.uid).set({ on: !!on, remind: NS.remind, remindOn: !!NS.remindOn, tz: -new Date().getTimezoneOffset(), goal: goalMin(), url: location.href.split('#')[0], t: Date.now() }, { merge: true });
  }
  async function cloudEnable() {
    if (!window.FB) throw new Error('Hãy đăng nhập trước');
    if (!window.FIREBASE_VAPID) throw new Error('Web chưa được cài khoá thông báo');
    let r = Notification.permission; if (r !== 'granted') r = await Notification.requestPermission();
    if (r !== 'granted') throw new Error(r === 'denied' ? 'Bạn đã chặn thông báo cho web này' : 'Bạn chưa cho phép thông báo');
    if (!firebase.messaging) await new Promise((ok, err) => { const sc = document.createElement('script'); sc.src = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js'; sc.onload = ok; sc.onerror = err; document.head.appendChild(sc); });
    const reg = swReg || await navigator.serviceWorker.register('firebase-messaging-sw.js'); await navigator.serviceWorker.ready;
    const token = await firebase.messaging().getToken({ vapidKey: window.FIREBASE_VAPID, serviceWorkerRegistration: reg });
    if (!token) throw new Error('Không lấy được mã thiết bị');
    await FB.fs.collection('push').doc(FB.user.uid).collection('devices').doc(hash(token)).set({ token, ua: navigator.userAgent.slice(0, 160), t: Date.now() });
    NS.cloud = true; NS.push = true; save(); await cloudSettings(true);
  }
  const cloudSync = () => { if (NS.cloud && window.FB) cloudSettings(true).catch(() => { }); };
  setTimeout(cloudSync, 8000);

  /* what to watch */
  const studied = () => { const d = (window.ST && ST.core.daily[dk()]) || {}; return (d.g || 0) + (d.z || 0); };
  const dueCount = () => {
    if (!window.ST) return 0; const now = Date.now();
    const v = Object.values(ST.items || {}).filter(x => x && x.kind === 'vocab' && (x.due || 0) <= now).length;
    const z = Object.values((ST.zh && ST.zh.cards) || {}).filter(c => (c.due || 0) <= now).length;
    return v + z;
  };
  function check() {
    if (!window.ST || !ST.ready || !window.dayStatus) return;
    const today = dk(); log.tier ||= {}; log.tier[today] ||= { g: -1, z: -1 };
    for (const k of ['g', 'z']) {
      try {
        const s = dayStatus(k);
        if (s.got > log.tier[today][k]) {
          if (log.tier[today].init) { const t = s.tiers[s.got]; fire(`Đạt mức ${t.name}!`, `${k === 'g' ? 'GMAT' : 'Tiếng Trung'}: ${Math.round(s.sec / 60)} phút, đúng ${Math.round(s.acc)}%. Phần thưởng: ${t.reward}`, 'win', 'tier-' + k); }
          log.tier[today][k] = s.got;
        }
      } catch (e) { }
    }
    log.tier[today].init = 1;
    for (const d in log.tier) if (d < dk(new Date(Date.now() - 7 * 864e5))) delete log.tier[d];
    // daily reminder at the chosen time, only if not studied enough yet
    if (NS.remindOn && NS.remind && !NS.cloud) {
      const [h, m] = NS.remind.split(':').map(Number), now = new Date();
      const goal = Math.min(...['g', 'z'].map(k => (ST.core.rew && ST.core.rew[k] && ST.core.rew[k][0] ? ST.core.rew[k][0].min : 15)));
      if (now.getHours() * 60 + now.getMinutes() >= h * 60 + m && log.rem !== today && studied() < goal * 60) {
        log.rem = today; fire('Đến giờ học rồi!', `Hôm nay bạn mới học ${Math.round(studied() / 60)} phút. Học thêm để đạt mức đầu tiên (${goal} phút) và giữ chuỗi ngày nhé.`, 'remind', 'remind');
      }
    }
    // cards due for review, at most once every 3 hours
    if (NS.due) {
      const n = dueCount();
      if (n >= 5 && Date.now() - (log.due || 0) > 3 * 3600e3) { log.due = Date.now(); fire('Có thẻ cần ôn', `${n} thẻ từ vựng / chữ Hán đã đến hạn ôn.`, 'ding', 'due'); }
    }
    saveLog();
  }
  setTimeout(check, 4000); setInterval(check, 30000);

  /* settings card, shown on the rewards page and the home page */
  function card() {
    const perm = canPush() ? Notification.permission : 'unsupported';
    return `<div class="card" id="ntCard" style="margin-top:16px"><div class="row"><h3 style="margin:0">Chuông & thông báo</h3><span class="sp"></span><button class="btn sm ghost" id="ntTest">Nghe thử chuông</button></div>
      <div style="display:grid;gap:10px;margin-top:10px">
        <label class="small" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><input type="checkbox" id="ntSound" ${NS.sound ? 'checked' : ''}> Bật tiếng chuông (hết giờ làm đề, đạt mức thưởng, nhắc học)</label>
        <label class="small" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><input type="checkbox" id="ntDue" ${NS.due ? 'checked' : ''}> Báo khi có từ 5 thẻ ôn đến hạn</label>
        <label class="small" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><input type="checkbox" id="ntRemOn" ${NS.remindOn ? 'checked' : ''}> Nhắc học mỗi ngày lúc <input type="time" id="ntRem" value="${esc(NS.remind)}" style="max-width:120px;min-height:36px"></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">Âm lượng <input type="range" id="ntVol" min="0.1" max="1" step="0.1" value="${NS.vol}" style="max-width:160px"></label>
      </div>
      <div class="row" style="margin-top:10px">${perm === 'unsupported' ? `<span class="small mut">${window.claude ? 'Trong Claude, chuông chỉ kêu khi web đang mở. Mở bản web GitHub để nhận thông báo trên điện thoại.' : 'Trình duyệt này chưa hỗ trợ thông báo hệ thống.'}</span>` : perm === 'denied' ? '<span class="small mut">Bạn đã chặn thông báo cho web này. Mở cài đặt trang (biểu tượng ổ khoá cạnh địa chỉ web) để cho phép lại.</span>' : `<label class="small" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><input type="checkbox" id="ntPush" ${NS.push && perm === 'granted' ? 'checked' : ''}> Hiện thông báo trên điện thoại / máy tính (có chuông hệ thống, kể cả khi đang mở tab khác)</label>`}</div>
      ${window.claude ? '' : `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)"><b>Nhắc học kể cả khi đã tắt web</b>
        <div class="row" style="margin-top:6px">${!canPush() || !('serviceWorker' in navigator) ? `<span class="small mut">${isIOS && !standalone ? 'Trên iPhone: bấm nút Chia sẻ → <b>Thêm vào MH chính</b>, rồi mở web từ biểu tượng mới trên màn hình chính để bật mục này.' : 'Trình duyệt này không hỗ trợ thông báo khi tắt web. Hãy dùng Chrome hoặc Edge.'}</span>` : !window.FB ? '<span class="small mut">Bấm <b>Đăng nhập</b> ở góc trên để bật mục này.</span>' : !window.FIREBASE_VAPID ? '<span class="small mut">Chủ web chưa cài khoá thông báo (FIREBASE_VAPID), nên mục này chưa dùng được.</span>' : `<label class="small" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><input type="checkbox" id="ntCloud" ${NS.cloud ? 'checked' : ''}> Điện thoại đổ chuông nhắc học vào giờ đã chọn nếu hôm đó bạn chưa học đủ mức đầu tiên</label>`}</div>
        <p class="small mut" style="margin:6px 0 0">Thông báo có thể đến trễ vài phút. Bật trên mỗi thiết bị bạn muốn nhận.</p></div>`}
      <p class="small mut" style="margin:8px 0 0">Chuông và nhắc học hoạt động khi web đang mở (kể cả chạy nền trên tab khác). Trên iPhone, hãy bấm Chia sẻ → <b>Thêm vào MH chính</b> rồi mở web từ biểu tượng đó thì mới nhận được thông báo.</p></div>`;
  }
  function bind(root) {
    const $ = s => root.querySelector(s);
    if (!$('#ntCard')) return;
    $('#ntTest').onclick = () => { unlock(); const s = NS.sound; NS.sound = true; chime('win'); NS.sound = s; if (NS.push) sysNotify('Thử thông báo', 'Chuông báo của web học đang hoạt động.', 'test'); };
    $('#ntSound').onchange = e => { NS.sound = e.target.checked; save(); };
    $('#ntDue').onchange = e => { NS.due = e.target.checked; save(); };
    $('#ntRemOn').onchange = e => { NS.remindOn = e.target.checked; save(); cloudSync(); };
    $('#ntRem').onchange = e => { NS.remind = e.target.value || '20:00'; if (log.rem === dk()) delete log.rem; saveLog(); save(); cloudSync(); };
    $('#ntVol').onchange = e => { NS.vol = +e.target.value; save(); chime('ding'); };
    const cl = $('#ntCloud'); if (cl) cl.onchange = async e => {
      if (e.target.checked) {
        e.target.disabled = true;
        try { await cloudEnable(); sysNotify('Đã bật nhắc học', `Mỗi ngày lúc ${NS.remind}, nếu chưa học đủ, máy sẽ đổ chuông nhắc bạn.`, 'test'); }
        catch (er) { e.target.checked = false; NS.cloud = false; save(); alertBox(er.message || String(er)); }
        e.target.disabled = false;
      } else { NS.cloud = false; save(); cloudSettings(false).catch(() => { }); }
    };
    const p = $('#ntPush'); if (p) p.onchange = async e => {
      if (e.target.checked) {
        let r = Notification.permission; if (r !== 'granted') { try { r = await Notification.requestPermission(); } catch (er) { } }
        NS.push = r === 'granted'; e.target.checked = NS.push; save();
        if (NS.push) sysNotify('Đã bật thông báo', 'Bạn sẽ nhận chuông nhắc học và báo đạt mức thưởng.', 'test');
        else if (r === 'denied') { const c = $('#ntCard'); c.outerHTML = card(); bind(root); }
      } else { NS.push = false; save(); }
    };
  }
  const wrap = name => { const f = window.views && views[name]; if (!f || f._nt) return; const g = root => { const r = f(root); root.insertAdjacentHTML('beforeend', card()); bind(root); return r; }; g._nt = true; views[name] = g; };
  wrap('rewards');
  window.NT = { fire, chime, check };
})();
