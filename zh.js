{
const { $, $$, esc, shuffle, pct, toast, modal, closeModal } = U;
let WORDS = null, BYW = null, loading = null, RCH = {};
const RO = RADICALS.map((r, i) => ({ w: r[0], p: r[2], hv: r[3], m: r[4], rad: i, key: 'r:' + r[0], l: 0, ex: '' }));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ü/g, 'u').toLowerCase().replace(/\s+/g, '');
function load() {
  if (WORDS) return Promise.resolve(WORDS);
  fetch('data/radicals.json').then(r => r.json()).then(j => { RCH = j || {}; }).catch(() => { });
  return loading ||= fetch('data/hsk.json').then(r => r.json()).then(a => { WORDS = a; BYW = new Map(); a.forEach((w, i) => { w.i = i; w.n = norm(w.p); if (!BYW.has(w.w)) BYW.set(w.w, w); }); return a; }).catch(e => { loading = null; throw e; });
}
const isHan = c => /[㐀-鿿]/.test(c);
const splitEx = ex => {
  const s = String(ex || '').trim(); if (!s) return null;
  const i = s.search(/[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü(（]/);
  const zh = (i < 0 ? s : s.slice(0, i)).trim(); const rest = i < 0 ? '' : s.slice(i).trim();
  let py = rest, vi = '';
  const nl = rest.indexOf('\n'); const dash = rest.search(/\)\s*-\s|\s-\s/);
  if (nl > 0) { py = rest.slice(0, nl); vi = rest.slice(nl + 1); } else if (dash > 0) { py = rest.slice(0, dash + 1); vi = rest.slice(dash + 1).replace(/^\s*-\s*/, ''); }
  return { zh, py: py.replace(/^[(（]|[)）]$/g, '').trim(), vi: vi.trim() };
};
/* strokes */
let sIdx = null; const sB = {};
const sIndex = () => sIdx ||= fetch('data/strokes/index.json').then(r => r.json());
async function charData(c) { const idx = await sIndex(); const l = idx[c]; if (l == null) throw new Error('no data'); const b = await (sB[l] ||= fetch(`data/strokes/s${l}.json`).then(r => r.json())); return b[c]; }
const writerOpts = (size, extra = {}) => ({ width: size, height: size, padding: 10, showOutline: true, strokeColor: '#1a7fe0', radicalColor: '#e07a1a', outlineColor: 'rgba(150,175,205,0.45)', drawingColor: '#1a7fe0', strokeAnimationSpeed: 1, delayBetweenStrokes: 220, charDataLoader: (c, ok, err) => { charData(c).then(ok, err); }, ...extra });
function animate(el, text, size = 150) {
  el.innerHTML = '';
  if (!window.HanziWriter) { el.innerHTML = '<p class="mut small">Không tải được thư viện thứ tự nét.</p>'; return []; }
  return [...text].filter(isHan).map(c => {
    const box = document.createElement('div'); box.className = 'sb'; box.style.width = box.style.height = size + 'px'; el.appendChild(box);
    const w = HanziWriter.create(box, c, writerOpts(size, { onLoadCharDataError: () => { box.innerHTML = `<div class="hz" style="font-size:${size * .7}px;text-align:center;line-height:${size}px">${esc(c)}</div>`; } }));
    const play = () => { try { const p = w.animateCharacter(); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
    box.onclick = play;
    setTimeout(play, 300);
    return w;
  });
}
/* speech */
/* voices: rank the Mandarin voices this device offers, best first; the learner can pick one */
const VKEY = 'gh-zh-voice', RKEY = 'gh-zh-rate';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
function voiceScore(v) {
  const id = (v.lang + ' ' + v.name).toLowerCase();
  if (!/zh|cmn|chinese|普通话|中文|國語|国语/.test(id)) return -99;
  let s = 0;
  if (/zh[-_]cn|cmn|普通话|mandarin|国语/.test(id)) s += 6; else if (/zh[-_]tw/.test(id)) s += 1; else if (/zh[-_]hk|yue|cantonese|粤/.test(id)) s -= 20;
  if (/natural|online|neural/.test(id)) s += 6;
  if (/xiaoxiao|yunxi|xiaoyi|yunjian|xiaochen|xiaohan/.test(id)) s += 3;
  if (/google/.test(id)) s += 5;
  if (/premium|enhanced|增强|优化/.test(id)) s += 4;
  if (/tingting|ting-ting|lilian|li-mu|meijia/.test(id)) s += 2;
  if (/huihui|kangkang|yaoyao/.test(id)) s += 1;
  return s;
}
const zhVoices = () => { try { return speechSynthesis.getVoices().filter(v => voiceScore(v) > -20).sort((a, b) => voiceScore(b) - voiceScore(a)); } catch (e) { return []; } };
const pickVoice = () => { const vs = zhVoices(), want = lsGet(VKEY); return vs.find(v => v.voiceURI === want) || vs[0] || null; };
try { speechSynthesis.onvoiceschanged = () => { const el = document.getElementById('voiceSel'); if (el) fillVoices(el); }; } catch (e) { }
function fillVoices(sel) {
  const vs = zhVoices(), cur = pickVoice();
  sel.innerHTML = vs.length ? vs.map(v => `<option value="${esc(v.voiceURI)}" ${cur && v.voiceURI === cur.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})${voiceScore(v) >= 11 ? ' · chất lượng cao' : ''}</option>`).join('') : '<option>Máy này chưa có giọng tiếng Trung</option>';
}
function speak(t, rate) {
  try {
    const base = +(lsGet(RKEY) || .85);
    const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = rate == null ? base : rate;
    const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; }
    else toast('Máy này chưa có giọng đọc tiếng Trung. Xem hướng dẫn cài giọng ở đầu mục Tiếng Trung.');
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { toast('Trình duyệt này chưa hỗ trợ đọc tiếng Trung'); }
}
function voiceBox() {
  const best = zhVoices()[0], good = best && voiceScore(best) >= 11;
  return `<details class="card vbox" style="margin-top:16px;padding:14px 18px" ${good ? '' : 'open'}><summary>Giọng đọc tiếng Trung${best ? ': ' + esc(pickVoice() ? pickVoice().name : '') : ''}</summary>
  <div class="row" style="margin-top:10px"><select id="voiceSel" style="flex:1 1 280px"></select><label class="f" style="width:150px">Tốc độ<select id="rateSel">${[[.6, 'Chậm'], [.75, 'Hơi chậm'], [.85, 'Vừa'], [1, 'Bình thường']].map(([r, n]) => `<option value="${r}" ${+(lsGet(RKEY) || .85) === r ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn sm" id="voiceTest">Nghe thử</button></div>
  <p class="small mut" style="margin:10px 0 0">Giọng đọc lấy từ trình duyệt và máy của bạn, nên mỗi máy nghe khác nhau. Giọng chuẩn nhất thường là <b>Microsoft Xiaoxiao/Yunxi Online (Natural)</b> khi mở bằng Microsoft Edge, hoặc <b>Google 普通话</b> trên Chrome. ${good ? '' : 'Máy này chưa có giọng chất lượng cao: hãy mở web bằng Edge hoặc Chrome, hoặc cài thêm gói giọng nói tiếng Trung (Windows: Cài đặt → Thời gian và ngôn ngữ → Giọng nói → Thêm giọng nói → 中文(简体); iPhone/Mac: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Trung, tải bản Nâng cao).'}</p></details>`;
}
function bindVoiceBox(root) {
  const sel = root.querySelector('#voiceSel'); if (!sel) return;
  fillVoices(sel);
  sel.onchange = () => { lsSet(VKEY, sel.value); speak('你好，我们一起学习中文吧。'); };
  root.querySelector('#rateSel').onchange = e => { lsSet(RKEY, e.target.value); speak('你好，我们一起学习中文吧。'); };
  root.querySelector('#voiceTest').onclick = () => speak('你好，我们一起学习中文吧。');
}
/* pronunciation: listen to the learner and score each character */
let DICT = null; // Claude dictation namespace, resolved ahead of the click
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const canListen = () => !!(DICT || SR);
let charPy = null;
const pyOf = c => { if (!charPy) { charPy = new Map(); for (const w of WORDS || []) if ([...w.w].length === 1) charPy.set(w.w, w.n); } return charPy.get(c); };
function scorePron(target, heard) {
  const T = [...target].filter(isHan), H = [...heard].filter(isHan);
  const n = T.length, m = H.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const eq = (a, b) => a === b ? 2 : (pyOf(a) && pyOf(a) === pyOf(b)) ? 1 : 0;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = eq(T[i], H[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const marks = new Array(n).fill(0); let i = 0, j = 0;
  while (i < n && j < m) { const e = eq(T[i], H[j]); if (e && L[i][j] === L[i + 1][j + 1] + 1) { marks[i] = e; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const sc = n ? marks.reduce((t, x) => t + (x === 2 ? 1 : x === 1 ? .8 : 0), 0) / n : 0;
  return { T, marks, sc };
}
function listen(onText, onDone) {
  let txt = '', live = '';
  const push = () => onText((txt + live).trim());
  if (DICT) {
    const offs = [DICT.onPartial(e => { live = e.text; push(); }), DICT.onFinal(e => { txt += e.text; live = ''; push(); })];
    const fin = () => { offs.forEach(f => f()); onDone(txt + live); };
    DICT.start({ language: 'zh' }).catch(e => { offs.forEach(f => f()); onDone(null, e.code); });
    return () => DICT.stop().then(fin, fin);
  }
  const r = new SR(); r.lang = 'zh-CN'; r.interimResults = true; r.continuous = false;
  let done = false;
  r.onresult = e => { txt = ''; live = ''; for (const x of e.results) { if (x.isFinal) txt += x[0].transcript; else live += x[0].transcript; } push(); };
  r.onerror = e => { if (!done) { done = true; onDone(null, e.error); } };
  r.onend = () => { if (!done) { done = true; onDone(txt + live); } };
  try { r.start(); } catch (e) { done = true; onDone(null, 'start'); }
  return () => r.stop();
}
/* a reusable read-aloud card: listen, record, score */
function pronCard(el, zh, py, onScore) {
  el.innerHTML = `<div class="hz" style="font-size:clamp(28px,5vw,40px);line-height:1.5;letter-spacing:.04em">${esc(zh)}</div>
  <div class="small" style="color:var(--pri);margin:4px 0 10px">${esc(py || '')}</div>
  <div class="row"><button class="btn sm ghost" data-p="l">Nghe mẫu</button><button class="btn sm ghost" data-p="s">Nghe chậm</button>
  ${canListen() ? '<button class="btn sm" data-p="r">Bấm rồi đọc to</button>' : '<span class="small mut">Trình duyệt này chưa cho ghi âm. Hãy mở bằng Chrome hoặc Edge để được chấm phát âm.</span>'}</div>
  <p class="small mut" data-p="h" style="min-height:1.5em;margin:10px 0 0"></p><div data-p="res"></div>`;
  const q = k => el.querySelector(`[data-p="${k}"]`);
  q('l').onclick = () => speak(zh, .85); q('s').onclick = () => speak(zh, .5);
  const btn = q('r'); if (!btn) return;
  let stop = null;
  btn.onclick = () => {
    if (stop) { btn.textContent = 'Đang chấm…'; btn.disabled = true; const st = stop; stop = null; st(); return; }
    q('res').innerHTML = ''; q('h').textContent = 'Đang nghe… đọc xong bấm "Dừng & chấm".';
    btn.textContent = 'Dừng & chấm';
    stop = listen(t => { q('h').textContent = 'Nghe được: ' + t; }, (heard, err) => {
      stop = null; btn.disabled = false; btn.textContent = 'Đọc lại';
      if (heard == null) { q('h').textContent = err === 'not-allowed' || err === 'not_granted' ? 'Chưa được phép dùng micro. Hãy cho phép micro rồi thử lại.' : 'Chưa nghe được (' + err + '). Thử lại nhé.'; return; }
      const r = scorePron(zh, heard), pc = Math.round(r.sc * 100);
      q('h').textContent = 'Nghe được: ' + (heard.trim() || '(không có tiếng)');
      q('res').innerHTML = `<div class="ex"><div class="row"><span class="big" style="color:${pc >= 80 ? 'var(--ok)' : pc >= 50 ? 'var(--warn)' : 'var(--bad)'}">${pc}%</span><span class="small">${pc >= 80 ? 'Phát âm tốt!' : pc >= 50 ? 'Khá rồi, nghe mẫu và đọc lại các chữ đỏ.' : 'Nghe chậm vài lần rồi đọc lại nhé.'}</span></div>
      <div class="hz" style="font-size:30px;margin-top:6px">${r.T.map((c, i) => `<span style="color:${r.marks[i] === 2 ? 'var(--ok)' : r.marks[i] === 1 ? 'var(--warn)' : 'var(--bad)'}">${esc(c)}</span>`).join('')}</div>
      <div class="small mut">Xanh: đúng · Vàng: đúng âm nhưng máy nhận thành chữ đồng âm · Đỏ: chưa nghe ra</div></div>`;
      onScore && onScore(r.sc);
    });
  };
}
/* cards */
const cards = () => ST.zh.cards ||= {};
const radOf = k => RO.find(o => o.key === k);
const itemOf = k => k.startsWith('r:') ? radOf(k) : BYW && BYW.get(k);
function addCard(w, quiet) {
  const x = itemOf(w); if (!x) return false;
  if (cards()[w]) { if (!quiet) toast(`"${w}" đã có trong thẻ ôn`); return true; }
  cards()[w] = { box: 0, due: Date.now(), l: x.l, at: Date.now() }; S.saveZh(); if (!quiet) toast(`Đã thêm "${x.w}" vào thẻ ôn tiếng Trung`); return true;
}
function grade(w, ok) { if (!cards()[w]) addCard(w, true); const c = cards()[w]; if (c) { srs(c, ok); S.saveZh(); } logAns('z', ok ? 1 : 0); }
/* detail */
function detail(x) {
  const ex = splitEx(x.ex); const inCard = !!cards()[x.w];
  const m = modal(`<div class="row" style="align-items:flex-end;gap:18px"><div class="bigzh hz">${esc(x.w)}</div><div><div style="font-size:22px;color:var(--pri)">${esc(x.p)}</div><div class="mut">${x.hv ? 'Hán Việt: ' + esc(x.hv) + ' · ' : ''}HSK ${x.l}</div></div></div>
  <p style="font-size:18px;margin:12px 0"><b>${esc(x.m)}</b></p>
  <div class="row"><button class="btn sm" id="dSpk">Phát âm</button><button class="btn sm ghost" id="dAnim">Xem lại thứ tự nét</button><button class="btn sm ghost" id="dQuiz">Tập viết</button><button class="btn sm ${inCard ? 'line' : 'ghost'}" id="dCard">${inCard ? '✓ Trong thẻ ôn' : 'Thêm vào thẻ ôn'}</button></div>
  <h3 style="margin-top:16px">Thứ tự nét</h3><p class="small mut" style="margin-top:-4px">Bấm vào ô để xem lại. Màu cam là bộ thủ.</p><div class="strokes" id="dStr"></div><p id="dQRes" class="small"></p>
  ${ex ? `<h3 style="margin-top:16px">Ví dụ</h3><div class="ex brushable"><div class="hz" style="font-size:20px">${esc(ex.zh)}</div><div class="small" style="color:var(--pri)">${esc(ex.py)}</div><div class="small">${esc(ex.vi)}</div></div>` : ''}
  <h3 style="margin-top:16px">Luyện phát âm</h3><div class="row" style="margin-bottom:8px"><button class="chip on" data-pt="w">Từ</button>${ex ? '<button class="chip" data-pt="s">Câu ví dụ</button>' : ''}</div><div id="dPron"></div>
  ${x.mn ? `<h3 style="margin-top:16px">Cách nhớ & ý nghĩa sâu xa</h3><div class="pre small brushable" style="line-height:1.7">${esc(x.mn)}</div>` : ''}
  <h3 style="margin-top:16px">Luyện dùng từ</h3><textarea id="dUse" placeholder="Đặt một câu tiếng Trung có ${esc(x.w)}…" style="min-height:70px"></textarea><div class="row" style="margin-top:8px"><button class="btn sm" id="dUseOk">Nhờ Claude nhận xét</button></div><div id="dUseOut" class="ex" style="display:none"></div>`);
  let ws = animate($('#dStr', m), x.w);
  const pr = k => { $$('[data-pt]', m).forEach(b => b.classList.toggle('on', b.dataset.pt === k)); pronCard($('#dPron', m), k === 's' ? ex.zh : x.w, k === 's' ? ex.py : x.p, v => grade(x.key || x.w, v >= .8)); };
  pr('w'); $$('[data-pt]', m).forEach(b => { b.onclick = () => pr(b.dataset.pt); });
  $('#dSpk', m).onclick = () => speak(x.w);
  $('#dAnim', m).onclick = () => { ws = animate($('#dStr', m), x.w); };
  $('#dQuiz', m).onclick = () => quizChars($('#dStr', m), x.w, mist => { $('#dQRes', m).textContent = `Xong! Sai ${mist} nét.`; grade(x.key || x.w, mist <= 3); });
  $('#dCard', m).onclick = e => { if (!cards()[x.w]) { addCard(x.w); e.target.textContent = '✓ Trong thẻ ôn'; } };
  $('#dUseOk', m).onclick = () => askClaude(`Bạn là giáo viên tiếng Trung cho người Việt. Người học đặt câu với từ "${x.w}" (${x.p}, nghĩa: ${x.m}). Câu: "${$('#dUse', m).value}". Trả lời ngắn bằng tiếng Việt: câu đúng hay sai, sửa lại kèm pinyin nếu cần, và cho 1 câu mẫu (chữ Hán, pinyin, nghĩa). Kết thúc bằng dòng "KẾT QUẢ: ĐÚNG" hoặc "KẾT QUẢ: SAI".`, $('#dUseOut', m), t => grade(x.key || x.w, /KẾT QUẢ:\s*ĐÚNG/i.test(t)));
}
function quizChars(el, text, done) {
  const chars = [...text].filter(isHan); let k = 0, mist = 0;
  const next = () => {
    if (k >= chars.length) { done(mist); return; }
    el.innerHTML = ''; const box = document.createElement('div'); box.className = 'sb'; box.style.width = box.style.height = '220px'; el.appendChild(box);
    let skipped = false; const skip = () => { if (skipped) return; skipped = true; k++; next(); };
    const w = HanziWriter.create(box, chars[k], writerOpts(220, { showCharacter: false, showOutline: true, showHintAfterMisses: 2, highlightOnComplete: true, onLoadCharDataError: skip }));
    try { const p = w.quiz({ onComplete: s => { mist += s.totalMistakes; k++; setTimeout(next, 600); } }); if (p && p.catch) p.catch(skip); } catch (e) { skip(); }
  };
  if (!window.HanziWriter) { toast('Không tải được thư viện viết chữ'); return; }
  next();
}
/* search for global bar */
async function search(s) {
  try { await load(); } catch (e) { return []; }
  const ns = norm(s), out = [];
  for (const r of RADICALS) if (r[0] === s || r[1] === s || norm(r[3]).includes(ns) || norm(r[4]).includes(ns)) out.push({ l: `Bộ ${r[3]} ${r[0]}${r[1] ? ' (' + r[1] + ')' : ''}: ${r[4]}`, a: () => radDetail(r) });
  for (const w of WORDS) { if (out.length >= 10) break; if (w.w.includes(s) || (ns.length > 1 && w.n.startsWith(ns)) || (s.length > 2 && norm(w.m).includes(ns)) || (ns.length > 2 && norm(w.hv) === ns)) out.push({ l: `${w.w} ${w.p}: ${w.m} (HSK ${w.l})`, a: () => detail(w) }); }
  return out.slice(0, 10);
}
/* radicals */
const hlRad = (text, set) => [...text].map(c => set.has(c) ? `<b style="color:var(--warn)">${esc(c)}</b>` : esc(c)).join('');
function radWords(r) {
  const set = new Set(RCH[r[0]] || r[6]);
  const words = WORDS.filter(w => [...w.w].some(c => set.has(c)));
  const multi = words.filter(w => [...w.w].length > 1).slice(0, 24);
  const sents = []; for (const w of words) { if (sents.length >= 5) break; const e = splitEx(w.ex); if (e && e.zh && [...e.zh].some(c => set.has(c)) && !sents.some(x => x.zh === e.zh)) sents.push(e); }
  return { set, multi, sents };
}
function radDetail(r) {
  const i = RADICALS.indexOf(r), key = 'r:' + r[0];
  const chars = [...(RCH[r[0]] || r[6])];
  const info = c => (BYW && BYW.get(c)) || { w: c, p: '', m: '' };
  const { set, multi, sents } = radWords(r);
  const writeText = [r[0], r[1]].filter(c => c && isHan(c) && c !== r[0] || c === r[0]).join('');
  const m = modal(`<div class="row" style="align-items:flex-end;gap:18px"><div class="bigzh hz">${esc(r[0])}${r[1] ? ' · ' + esc(r[1]) : ''}</div><div><div style="font-size:22px;color:var(--pri)">${esc(r[2])}</div><div class="mut">Bộ ${esc(r[3])} · bộ thủ ${i + 1}/${RADICALS.length}</div></div></div>
  <div class="row" style="margin-top:12px"><button class="btn sm" id="rSpk">Phát âm</button><button class="btn sm ghost" id="rAnim">Xem lại thứ tự nét</button><button class="btn sm ghost" id="rQuiz">Tập viết</button><button class="btn sm ${cards()[key] ? 'line' : 'ghost'}" id="rCard">${cards()[key] ? '✓ Trong thẻ ôn' : 'Thêm vào thẻ ôn'}</button></div>
  <h3 style="margin-top:16px">Ý nghĩa</h3><p style="margin:0"><b>${esc(r[4])}</b></p><p style="margin:6px 0 0">${esc(r[5])}</p>
  ${r[1] ? `<p class="small" style="margin:6px 0 0">Khi ghép chữ thường viết thành <span class="hz" style="font-size:20px;color:var(--pri)">${esc(r[1])}</span>. Hãy nhớ cả hai dạng.</p>` : ''}
  <h3 style="margin-top:16px">Thứ tự nét</h3><p class="small mut" style="margin-top:-4px">Bấm vào ô để xem lại. Tập viết: viết từng nét theo đúng thứ tự, sai 2 lần web sẽ gợi ý.</p><div class="strokes" id="rStr"></div><p id="rQRes" class="small"></p>
  <h3 style="margin-top:16px">Chữ HSK có bộ này (${chars.length} chữ)</h3><div class="hzgrid">${chars.slice(0, 30).map((c, k) => { const x = info(c); return `<button class="hzcard" data-rx="${k}"><span class="c hz">${hlRad(c, new Set())}</span><span class="p">${esc(x.p)}</span><span class="m">${esc(x.m)}</span></button>`; }).join('')}</div>
  ${multi.length ? `<h3 style="margin-top:16px">Từ có chứa bộ này</h3><p class="small mut" style="margin-top:-4px">Chữ tô màu là chữ có bộ ${esc(r[0])}. Bấm để xem từ.</p><div class="hzgrid">${multi.map((w, k) => `<button class="hzcard" data-rw="${k}"><span class="c hz" style="font-size:26px">${hlRad(w.w, set)}</span><span class="p">${esc(w.p)}</span><span class="m">${esc(w.m)}</span></button>`).join('')}</div>` : ''}
  ${sents.length ? `<h3 style="margin-top:16px">Tìm bộ thủ trong câu</h3>${sents.map(e => `<div class="ex brushable" style="margin-top:8px"><div class="hz" style="font-size:20px">${hlRad(e.zh, set)}</div><div class="small" style="color:var(--pri)">${esc(e.py)}</div><div class="small">${esc(e.vi)}</div></div>`).join('')}` : ''}
  <p class="small mut" style="margin-top:14px">Danh sách chữ chứa bộ thủ được tách tự động từ dữ liệu <a href="https://github.com/skishore/makemeahanzi">Make Me a Hanzi</a> (LGPL), có thể sót hoặc thừa vài chữ.</p>`);
  const anim = () => animate($('#rStr', m), writeText);
  anim();
  $('#rSpk', m).onclick = () => speak(r[0]);
  $('#rAnim', m).onclick = anim;
  $('#rQuiz', m).onclick = () => quizChars($('#rStr', m), writeText, mist => { $('#rQRes', m).textContent = `Xong! Sai ${mist} nét.`; grade(key, mist <= 2 * [...writeText].length); });
  $('#rCard', m).onclick = e => { if (!cards()[key]) { addCard(key); e.target.textContent = '✓ Trong thẻ ôn'; } };
  m.onclick = e => {
    const b = e.target.closest('[data-rx]'); if (b) { const x = info(chars[+b.dataset.rx]); if (x.m) detail(x); else toast('Chữ này chỉ xuất hiện trong từ ghép, xem mục Từ có chứa bộ này'); return; }
    const w = e.target.closest('[data-rw]'); if (w) detail(multi[+w.dataset.rw]);
  };
}
/* view */
let tab = 'rad', lvl = 1, filt = '', shown = 60, pMode = 'nghia', pLvl = 1;
views.zh = async root => {
  setTrack('z');
  if (!DICT && window.claude) claude.use('dictation').then(d => { if (d) DICT = d; }).catch(() => { });
  const c = cards(), due = Object.entries(c).filter(([, v]) => (v.due || 0) <= Date.now());
  root.innerHTML = `<div class="row"><div><h1>Tiếng Trung</h1><p class="mut" style="margin:0">${RADICALS.length} bộ thủ và ${WORDS ? WORDS.length.toLocaleString('vi') : '4.698'} từ HSK 1–6 từ bảng của bạn, kèm thứ tự nét, cách nhớ và luyện tập.</p></div></div>
  <div class="kpis"><div class="kpi"><div class="v">${Object.keys(c).length}</div><div class="k">Từ trong thẻ ôn</div></div><div class="kpi"><div class="v">${due.length}</div><div class="k">Đến hạn ôn</div></div><div class="kpi"><div class="v">${Object.values(c).filter(v => v.box >= 4).length}</div><div class="k">Đã thuộc</div></div><div class="kpi"><div class="v">${(() => { const d = dayStatus('z'); return d.n ? Math.round(d.acc) + '%' : '–'; })()}</div><div class="k">Chính xác hôm nay</div></div></div>
  <div class="seg" style="margin:16px 0">${[['rad', RADICALS.length + ' bộ thủ'], ['hsk', 'Từ HSK 1–6'], ['learn', `Thẻ ôn (${due.length})`], ['prac', 'Luyện tập & kiểm tra']].map(([k, n]) => `<button data-zt="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>${voiceBox()}<div id="zb" style="margin-top:16px"><p class="mut">Đang tải dữ liệu…</p></div><p class="small mut" style="margin-top:24px">Dữ liệu thứ tự nét: <a href="https://github.com/chanind/hanzi-writer-data">hanzi-writer-data</a> (Arphic Public License, xem data/strokes/ARPHICPL.txt), vẽ bằng thư viện Hanzi Writer.</p>`;
  $('.seg', root).onclick = e => { const b = e.target.closest('[data-zt]'); if (b) { tab = b.dataset.zt; views.zh(root); } };
  bindVoiceBox(root);
  const zb = $('#zb');
  try { await load(); } catch (e) { zb.innerHTML = '<div class="empty">Không tải được dữ liệu HSK. Tải lại trang để thử lại.</div>'; return; }
  if (tab === 'rad') {
    const inC = RO.filter(o => c[o.key]).length;
    zb.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn sm" id="radAll">${inC ? `Đang ôn ${inC}/${RADICALS.length} bộ · thêm hết vào thẻ ôn` : `Học cả ${RADICALS.length} bộ bằng thẻ ôn`}</button><button class="btn sm ghost" id="radPrac">Luyện tập bộ thủ</button><span class="small mut">Bấm từng bộ để xem ý nghĩa, tập viết và tìm bộ trong từ, câu.</span></div>
    <div class="hzgrid">${RADICALS.map((r, i) => `<button class="hzcard" data-r="${i}"><span class="c hz">${esc(r[0])}${r[1] ? `<span class="mut" style="font-size:22px"> ${esc(r[1])}</span>` : ''}</span><span class="p">${esc(r[2])} · ${esc(r[3])}</span><span class="m">${esc(r[4])}</span>${c['r:' + r[0]] ? '<span class="tag ok">Đang ôn</span>' : ''}</button>`).join('')}</div>`;
    zb.onclick = e => {
      const b = e.target.closest('[data-r]'); if (b) radDetail(RADICALS[+b.dataset.r]);
      if (e.target.id === 'radAll') { RO.forEach(o => addCard(o.key, true)); toast(`Đã thêm ${RADICALS.length} bộ thủ vào thẻ ôn`); views.zh(root); }
      if (e.target.id === 'radPrac') { tab = 'prac'; pLvl = -1; views.zh(root); }
    };
  } else if (tab === 'hsk') {
    const nf = norm(filt);
    const list = WORDS.filter(w => (lvl === 0 || w.l === lvl) && (!filt || w.w.includes(filt) || w.n.includes(nf) || norm(w.m).includes(nf) || norm(w.hv).includes(nf)));
    zb.innerHTML = `<div class="row" style="margin-bottom:12px">${[0, 1, 2, 3, 4, 5, 6].map(l => `<button class="chip ${lvl === l ? 'on' : ''}" data-l="${l}">${l ? 'HSK ' + l : 'Tất cả'}</button>`).join('')}<input type="search" id="zf" placeholder="Lọc: chữ, pinyin, nghĩa, Hán Việt" value="${esc(filt)}" style="flex:1 1 220px"></div>
    <p class="small mut">${list.length} từ</p><div class="hzgrid">${list.slice(0, shown).map(w => `<button class="hzcard" data-w="${w.i}"><span class="c hz">${esc(w.w)}</span><span class="p">${esc(w.p)}</span><span class="m">${esc(w.m)}</span>${c[w.w] ? '<span class="tag ok">Đang ôn</span>' : ''}</button>`).join('')}</div>
    ${list.length > shown ? '<div class="row" style="justify-content:center;margin-top:14px"><button class="btn ghost" id="more">Xem thêm</button></div>' : ''}
    <div class="row" style="margin-top:14px"><button class="btn sm ghost" id="addLvl">Thêm 10 từ mới của ${lvl ? 'HSK ' + lvl : 'HSK 1'} vào thẻ ôn</button></div>`;
    zb.onclick = e => {
      const l = e.target.closest('[data-l]'); if (l) { lvl = +l.dataset.l; shown = 60; views.zh(root); return; }
      const w = e.target.closest('[data-w]'); if (w) detail(WORDS[+w.dataset.w]);
      if (e.target.id === 'more') { shown += 120; views.zh(root); }
      if (e.target.id === 'addLvl') { const L = lvl || 1; const nw = WORDS.filter(x => x.l === L && !c[x.w]).slice(0, 10); nw.forEach(x => addCard(x.w, true)); toast(`Đã thêm ${nw.length} từ HSK ${L} vào thẻ ôn`); views.zh(root); }
    };
    const zf = $('#zf'); let t; zf.oninput = () => { clearTimeout(t); t = setTimeout(() => { filt = zf.value.trim(); shown = 60; views.zh(root).then(() => { const n = $('#zf'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 300); };
  } else if (tab === 'learn') {
    if (!due.length) { zb.innerHTML = `<div class="empty">Không có thẻ đến hạn. ${Object.keys(c).length ? 'Quay lại sau nhé!' : ''} <button class="btn sm" id="new10">${pLvl === -1 ? 'Học 10 bộ thủ mới' : 'Học 10 từ mới HSK ' + (pLvl || 1)}</button></div>`; $('#new10').onclick = () => { (pLvl === -1 ? RO : WORDS.filter(x => x.l === (pLvl || 1))).filter(x => !c[x.key || x.w]).slice(0, 10).forEach(x => addCard(x.key || x.w, true)); views.zh(root); }; return; }
    let i = 0, flip = false; const list = shuffle(due.map(([w]) => itemOf(w)).filter(Boolean)).slice(0, 20);
    const draw = () => {
      if (i >= list.length) { zb.innerHTML = `<div class="empty">Xong ${list.length} thẻ! <button class="btn sm" id="again">Tiếp tục</button></div>`; $('#again').onclick = () => views.zh(root); return; }
      const x = list[i];
      zb.innerHTML = `<p class="small mut">Thẻ ${i + 1}/${list.length} · Nhìn chữ, nhớ cách đọc và nghĩa, rồi lật thẻ</p><div class="flash" id="fc"><div>${flip ? `<div class="hz" style="font-size:44px">${esc(x.w)}</div><div style="font-size:22px">${esc(x.p)}${x.hv ? ' · ' + esc(x.hv) : ''}</div><div style="margin-top:6px">${esc(x.m)}</div>` : `<div class="hz" style="font-size:64px">${esc(x.w)}</div>`}</div></div>
      <div class="row" style="justify-content:center;margin-top:12px">${flip ? '<button class="btn line" id="no">Chưa nhớ</button><button class="btn" id="yes">Đã nhớ</button><button class="btn ghost" id="det">Chi tiết</button>' : '<button class="btn ghost" id="fl">Lật thẻ</button><button class="btn line" id="sp">Phát âm</button>'}</div>`;
      $('#fc').onclick = () => { flip = !flip; if (flip) speak(x.w); draw(); };
      if (flip) { $('#yes').onclick = () => { grade(x.key || x.w, true); i++; flip = false; draw(); }; $('#no').onclick = () => { grade(x.key || x.w, false); i++; flip = false; draw(); }; $('#det').onclick = () => x.rad != null ? radDetail(RADICALS[x.rad]) : detail(x); }
      else { $('#fl').onclick = () => { flip = true; speak(x.w); draw(); }; $('#sp').onclick = () => speak(x.w); }
    };
    draw();
  } else practice(zb, root);
};
const MODES = [['nghia', 'Kiểm tra nghĩa'], ['pinyin', 'Chọn pinyin'], ['cau', 'Nhận diện từ trong câu'], ['doc', 'Luyện đọc'], ['noi', 'Luyện phát âm từ'], ['noicau', 'Luyện phát âm câu'], ['viet', 'Luyện viết'], ['timbo', 'Tìm bộ thủ trong câu'], ['dung', 'Luyện cách dùng']];
function practice(zb, root) {
  const c = cards();
  zb.innerHTML = `<div class="card"><div class="row">${MODES.map(([k, n]) => `<button class="chip ${pMode === k ? 'on' : ''}" data-pm="${k}">${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:10px"><span class="small mut">Nguồn từ:</span>${[1, 2, 3, 4, 5, 6].map(l => `<button class="chip ${pLvl === l ? 'on' : ''}" data-pl="${l}">HSK ${l}</button>`).join('')}<button class="chip ${pLvl === -1 ? 'on' : ''}" data-pl="-1">${RADICALS.length} bộ thủ</button><button class="chip ${pLvl === 0 ? 'on' : ''}" data-pl="0">Thẻ ôn của tôi (${Object.keys(c).length})</button></div></div><div id="pz" style="margin-top:14px"></div>`;
  zb.onclick = e => { const m = e.target.closest('[data-pm]'); if (m) { pMode = m.dataset.pm; practice(zb, root); } const l = e.target.closest('[data-pl]'); if (l) { pLvl = +l.dataset.pl; practice(zb, root); } };
  let src = pMode === 'timbo' || pLvl === -1 ? RO : pLvl ? WORDS.filter(w => w.l === pLvl) : Object.keys(c).map(w => itemOf(w)).filter(Boolean);
  const pz = $('#pz');
  if (pLvl === -1 && ['cau', 'doc', 'noicau', 'dung'].includes(pMode)) { pz.innerHTML = '<div class="empty">Với bộ thủ, hãy chọn: Kiểm tra nghĩa, Chọn pinyin, Luyện phát âm từ, Luyện viết hoặc Tìm bộ thủ trong câu.</div>'; return; }
  if (src.length < 4) { pz.innerHTML = '<div class="empty">Cần ít nhất 4 từ. Chọn một cấp HSK hoặc thêm từ vào thẻ ôn.</div>'; return; }
  const withEx = src.filter(w => { const e = splitEx(w.ex); return e && e.zh.includes(w.w) && e.zh.length > w.w.length + 2; });
  const exMode = pMode === 'cau' || pMode === 'doc' || pMode === 'noicau';
  if (exMode && withEx.length < 4) { pz.innerHTML = '<div class="empty">Nguồn này có quá ít câu ví dụ. Chọn cấp HSK khác.</div>'; return; }
  const pool = shuffle(pMode === 'timbo' ? RO.filter(o => (RCH[o.w] || '').length >= 3) : exMode ? withEx : pMode === 'viet' ? src.filter(w => [...w.w].filter(isHan).length <= 2) : src).slice(0, 10);
  let i = 0, sc = 0;
  const end = () => { pz.innerHTML = `<div class="card" style="text-align:center"><h2>Đúng ${sc}/${pool.length} (${pct(sc, pool.length)}%)</h2><p class="mut">Kết quả đã tính vào độ chính xác hôm nay và phần thưởng.</p><button class="btn" id="again">Làm bài mới</button></div>`; $('#again').onclick = () => practice(zb, root); };
  const mcq = (prompt, opts, correct, after) => {
    pz.innerHTML = `<div class="card"><p class="small mut">Câu ${i + 1}/${pool.length}</p>${prompt}<div class="choices">${opts.map((o, k) => `<button class="choice" data-k="${k}"><b>${'ABCD'[k]}</b><span class="${o.hz ? 'hz' : ''}" style="${o.hz ? 'font-size:22px' : ''}">${esc(o.t)}</span></button>`).join('')}</div><div id="pAfter"></div></div>`;
    pz.onclick = e => { const b = e.target.closest('[data-k]'); if (!b || pz.dataset.lock) return; pz.dataset.lock = 1; $$('[data-nospk]', pz).forEach(n => n.removeAttribute('data-nospk')); const ok = +b.dataset.k === correct; if (ok) sc++; b.classList.add(ok ? 'right' : 'wrong'); $$('[data-k]', pz)[correct].classList.add('right'); after(ok); $('#pAfter').innerHTML = `<div class="row" style="margin-top:12px"><button class="btn" id="pNext">${i < pool.length - 1 ? 'Câu tiếp' : 'Xem kết quả'}</button></div>`; $('#pNext').onclick = () => { delete pz.dataset.lock; i++; i < pool.length ? step() : end(); }; };
  };
  const distract = (x, key) => { const seen = new Set([x[key]]); const out = []; for (const w of shuffle(src.length >= 8 ? src : WORDS.filter(w => w.l === x.l))) { if (!seen.has(w[key])) { seen.add(w[key]); out.push(w); } if (out.length === 3) break; } return out; };
  const step = () => {
    const x = pool[i];
    if (pMode === 'nghia' || pMode === 'pinyin') {
      const key = pMode === 'nghia' ? 'm' : 'p'; const opts = shuffle([x, ...distract(x, key)]);
      mcq(`<div class="hz" style="font-size:56px"${pMode === 'pinyin' ? ' data-nospk' : ''}>${esc(x.w)}</div><p class="mut">${pMode === 'nghia' ? 'Từ này nghĩa là gì?' : 'Đọc từ này thế nào?'}</p>`, opts.map(o => ({ t: o[key] })), opts.indexOf(x), ok => { grade(x.key || x.w, ok); speak(x.w); });
    } else if (pMode === 'cau') {
      const e = splitEx(x.ex); const opts = shuffle([x, ...distract(x, 'w')]);
      mcq(`<p class="mut">Chọn từ điền vào chỗ trống:</p><div class="hz brushable" id="cauS" data-nospk style="font-size:26px;line-height:1.6">${esc(e.zh.split(x.w).join('＿＿'))}</div><p class="small">${esc(e.vi)}</p>`, opts.map(o => ({ t: o.w, hz: true })), opts.indexOf(x), ok => { grade(x.key || x.w, ok); const cs = $('#cauS'); if (cs) cs.innerHTML = e.zh.split(x.w).map(esc).join(`<b style="color:var(--pri)">${esc(x.w)}</b>`); $('#pAfter').insertAdjacentHTML('beforebegin', `<p class="small" style="color:var(--pri)">${esc(e.py)}</p>`); });
    } else if (pMode === 'doc') {
      const e = splitEx(x.ex);
      pz.innerHTML = `<div class="card"><p class="small mut">Câu ${i + 1}/${pool.length} · Đọc to câu sau, tự dịch, rồi bấm hiện đáp án</p><div class="hz brushable" data-nospk style="font-size:28px;line-height:1.7">${esc(e.zh)}</div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="dSp">Nghe</button><button class="btn sm" id="dShow">Hiện pinyin & nghĩa</button></div><div id="dAns"></div></div>`;
      $('#dSp').onclick = () => speak(e.zh);
      $('#dShow').onclick = () => { $('#dAns').innerHTML = `<div class="ex"><div style="color:var(--pri)">${esc(e.py)}</div><div>${esc(e.vi)}</div><div class="small mut" style="margin-top:6px">Từ trọng tâm: <span class="hz">${esc(x.w)}</span> ${esc(x.p)}: ${esc(x.m)}</div></div><div class="row" style="margin-top:10px"><button class="btn line" id="dNo">Chưa hiểu hết</button><button class="btn" id="dYes">Đã hiểu</button></div>`; const go = ok => { if (ok) sc++; grade(x.key || x.w, ok); i++; i < pool.length ? step() : end(); }; $('#dYes').onclick = () => go(true); $('#dNo').onclick = () => go(false); };
    } else if (pMode === 'viet') {
      pz.innerHTML = `<div class="card"><p class="small mut">Câu ${i + 1}/${pool.length} · Viết từ có nghĩa:</p><h2>${esc(x.m)}</h2><p style="color:var(--pri);font-size:20px;margin-top:-6px">${esc(x.p)}</p><div class="strokes" id="vBox"></div><p id="vRes"></p><div class="row"><button class="btn sm line" id="vSkip">Bỏ qua</button></div></div>`;
      $('#vSkip').onclick = () => { grade(x.key || x.w, false); i++; i < pool.length ? step() : end(); };
      quizChars($('#vBox'), x.rad != null ? [RADICALS[x.rad][0], RADICALS[x.rad][1]].filter(Boolean).join('') : x.w, mist => { const n = [...x.w].filter(isHan).length; const ok = mist <= 2 * n; if (ok) sc++; grade(x.key || x.w, ok); $('#vRes').innerHTML = `<span class="tag ${ok ? 'ok' : 'bad'}">${ok ? 'Tốt lắm' : 'Cần luyện thêm'}: sai ${mist} nét</span> <span class="hz" style="font-size:22px">${esc(x.w)}</span>`; $('#vSkip').textContent = i < pool.length - 1 ? 'Câu tiếp' : 'Xem kết quả'; $('#vSkip').onclick = () => { i++; i < pool.length ? step() : end(); }; });
    } else if (pMode === 'timbo') {
      const set = new Set(RCH[x.w] || ''), r = RADICALS[x.rad];
      let e = null, tgt = null;
      for (const w of shuffle(WORDS.filter(w => w.l <= 4))) { const s2 = splitEx(w.ex); if (!s2 || !s2.zh) continue; const hits = [...s2.zh].filter(ch => set.has(ch)); const others = [...new Set([...s2.zh].filter(ch => isHan(ch) && !set.has(ch)))]; if (hits.length && others.length >= 3) { e = s2; tgt = hits[0]; break; } }
      if (!e) { i++; i < pool.length ? step() : end(); return; }
      const opts = shuffle([tgt, ...shuffle([...new Set([...e.zh].filter(ch => isHan(ch) && !set.has(ch)))]).slice(0, 3)]);
      mcq(`<p class="mut">Chữ nào trong câu có bộ <span class="hz" style="font-size:22px;color:var(--pri)">${esc(r[0])}${r[1] ? ' (' + esc(r[1]) + ')' : ''}</span> (${esc(r[3])}: ${esc(r[4])})?</p><div class="hz brushable" style="font-size:26px;line-height:1.6">${esc(e.zh)}</div>`, opts.map(o => ({ t: o, hz: true })), opts.indexOf(tgt), ok => { grade(x.key, ok); $('#pAfter').insertAdjacentHTML('beforebegin', `<div class="ex"><div class="hz" style="font-size:22px">${hlRad(e.zh, set)}</div><div class="small" style="color:var(--pri)">${esc(e.py)}</div><div class="small">${esc(e.vi)}</div></div>`); });
    } else if (pMode === 'noi' || pMode === 'noicau') {
      const e = splitEx(x.ex), isS = pMode === 'noicau';
      pz.innerHTML = `<div class="card"><p class="small mut">Câu ${i + 1}/${pool.length} · Nghe mẫu, rồi bấm nút và đọc to${isS ? ' cả câu' : ''}</p><div id="pc"></div><p class="small">${esc(isS ? e.vi : x.m)}</p><div class="row" style="margin-top:12px"><button class="btn line" id="pNext">${i < pool.length - 1 ? 'Câu tiếp' : 'Xem kết quả'}</button></div></div>`;
      let best = null;
      pronCard($('#pc'), isS ? e.zh : x.w, isS ? e.py : x.p, v => { best = Math.max(best || 0, v); });
      $('#pNext').onclick = () => { if (best == null && canListen()) { toast('Hãy đọc thử ít nhất một lần'); return; } const ok = (best || 0) >= .8; if (ok) sc++; grade(x.key || x.w, ok); i++; i < pool.length ? step() : end(); };
    } else {
      pz.innerHTML = `<div class="card"><p class="small mut">Câu ${i + 1}/${pool.length} · Đặt một câu tiếng Trung dùng từ:</p><div class="row" style="align-items:flex-end"><span class="hz" style="font-size:44px">${esc(x.w)}</span><span style="color:var(--pri)">${esc(x.p)}</span><span class="mut">${esc(x.m)}</span></div><textarea id="uIn" placeholder="Viết câu của bạn…" style="min-height:80px;margin-top:10px"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="uOk">Nhờ Claude nhận xét</button><button class="btn line" id="uNext">${i < pool.length - 1 ? 'Câu tiếp' : 'Xem kết quả'}</button></div><div id="uOut" class="ex" style="display:none"></div></div>`;
      $('#uOk').onclick = () => askClaude(`Bạn là giáo viên tiếng Trung cho người Việt. Người học đặt câu với từ "${x.w}" (${x.p}, nghĩa: ${x.m}). Câu: "${$('#uIn').value}". Trả lời ngắn bằng tiếng Việt: câu đúng hay sai, sửa lại kèm pinyin nếu cần, và cho 1 câu mẫu (chữ Hán, pinyin, nghĩa). Kết thúc bằng dòng "KẾT QUẢ: ĐÚNG" hoặc "KẾT QUẢ: SAI".`, $('#uOut'), t => { const ok = /KẾT QUẢ:\s*ĐÚNG/i.test(t); if (ok) sc++; grade(x.key || x.w, ok); });
      $('#uNext').onclick = () => { i++; i < pool.length ? step() : end(); };
    }
  };
  step();
}
/* read-aloud buttons: every Chinese phrase in questions, explanations and lists gets a small speaker */
const SPK_SKIP = '.vbox,button,a,textarea,input,select,option,script,style,svg,.sb,[data-nospk],.zspk,#heatCard,label';
const SPK_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M19 5a10 10 0 010 14"/></svg>';
const zhOnly = t => (t.replace(/[＿_]+/g, '，').match(/[㐀-鿿豈-﫿　-〿！-～0-9%]+/g) || []).join(' ').replace(/^[\s　-〿！-／]+/, '').trim();
function addSpeakers(root) {
  if (!root) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /[㐀-鿿]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP });
  const els = new Set();
  for (let n; (n = tw.nextNode());) {
    let el = n.parentElement; if (!el || el.closest(SPK_SKIP)) continue;
    // speak the whole sentence when the Chinese is split across highlight spans
    while (el.parentElement && /^(SPAN|B|I|EM|STRONG|MARK|U|RUBY|RT)$/.test(el.tagName) && el.parentElement !== root && !el.parentElement.closest(SPK_SKIP)) el = el.parentElement;
    if (el.dataset.spk) continue;
    els.add(el);
  }
  for (const el of els) {
    const t = zhOnly(el.textContent); if (!t || !/[㐀-鿿]/.test(t)) continue;
    el.dataset.spk = 1;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'zspk'; b.title = 'Nghe: ' + t; b.setAttribute('aria-label', 'Nghe đọc ' + t); b.innerHTML = SPK_ICON;
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); speak(zhOnly(el.textContent) || t); };
    el.appendChild(b);
  }
}
let spkT = null;
const spkScan = () => { clearTimeout(spkT); spkT = setTimeout(() => ['#view', '#runner', '#modal'].forEach(s => addSpeakers(document.querySelector(s))), 120); };
new MutationObserver(spkScan).observe(document.body, { childList: true, subtree: true });
spkScan();
window.ZH = { speak, search, addCard: w => { if (!BYW) { load(); return false; } return addCard(w); }, detail, load };
route();
initStore();
}
