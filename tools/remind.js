/* Sends the daily study reminder (run by GitHub Actions every 15 minutes).
   Needs the secret FIREBASE_SA: the Firebase service account key (JSON). */
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), fcm = admin.messaging();
const pad = n => String(n).padStart(2, '0');
const parse = snap => { if (!snap.exists) return null; const x = snap.data(); try { return typeof x.v === 'string' ? JSON.parse(x.v) : x; } catch (e) { return null; } };
const LATE = 3 * 60; // skip if the run is more than 3 hours after the chosen time

(async () => {
  const users = await db.collection('push').where('on', '==', true).get();
  let sent = 0;
  for (const doc of users.docs) {
    const s = doc.data(), uid = doc.id;
    if (s.remindOn === false || !s.remind) continue;
    const local = new Date(Date.now() + (s.tz || 420) * 60000);
    const day = `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`;
    const now = local.getUTCHours() * 60 + local.getUTCMinutes();
    const [h, m] = String(s.remind).split(':').map(Number), at = h * 60 + m;
    if (s.last === day || now < at || now > at + LATE) continue;
    const core = parse(await db.doc(`users/${uid}/items/core`).get()) || {};
    const d = (core.daily || {})[day] || {};
    const studied = Math.round(((d.g || 0) + (d.z || 0)) / 60), goal = s.goal || 15;
    if (studied >= goal) { await doc.ref.update({ last: day }); continue; }
    let streak = 0; { const t = new Date(local); t.setUTCDate(t.getUTCDate() - 1); for (;;) { const k = `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; const x = (core.daily || {})[k]; if (!x || (x.g || 0) + (x.z || 0) < 60) break; streak++; t.setUTCDate(t.getUTCDate() - 1); } }
    const zh = parse(await db.doc(`users/${uid}/items/zh`).get()) || {};
    const due = Object.values(zh.cards || {}).filter(c => (c.due || 0) <= Date.now()).length;
    const title = streak >= 2 ? `Giữ chuỗi ${streak} ngày nhé!` : 'Đến giờ học rồi!';
    const body = `Hôm nay bạn mới học ${studied} phút, cần ${goal} phút để đạt mức đầu tiên.` + (due ? ` Có ${due} thẻ tiếng Trung đang chờ ôn.` : '');
    const devs = await doc.ref.collection('devices').get();
    const tokens = devs.docs.map(x => x.data().token).filter(Boolean);
    if (!tokens.length) continue;
    const url = (s.url || '') + '#home';
    const res = await fcm.sendEachForMulticast({
      tokens,
      notification: { title, body },
      webpush: { notification: { icon: (s.url || '') + 'icon-192.png', badge: (s.url || '') + 'icon-192.png', tag: 'remind', renotify: true, vibrate: [200, 100, 200] }, fcmOptions: { link: url }, headers: { Urgency: 'high', TTL: '10800' } }
    });
    res.responses.forEach((r, i) => { if (!r.success && /not-registered|invalid-registration|invalid-argument/.test(r.error && r.error.code || '')) devs.docs[i].ref.delete(); });
    sent += res.successCount;
    await doc.ref.update({ last: day });
  }
  console.log(`Checked ${users.size} members, sent ${sent} notifications`);
})().catch(e => { console.error(e); process.exit(1); });
