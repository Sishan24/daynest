require('dotenv').config();
const express = require('express'), cors = require('cors'), mongoose = require('mongoose');
const jwt = require('jsonwebtoken'), crypto = require('crypto');
const { Schema, model } = mongoose;

// ---------- Models ----------
const User = model('User', new Schema({ name: String, phone: { type: String, unique: true } }));
const Task = model('Task', new Schema({ user: { type: Schema.Types.ObjectId, index: true }, title: String, days: [Number] })); // 0=Sun..6=Sat
const logSchema = new Schema({ user: { type: Schema.Types.ObjectId, index: true }, task: Schema.Types.ObjectId, date: String }); // YYYY-MM-DD
logSchema.index({ task: 1, date: 1 }, { unique: true });
const Log = model('Log', logSchema);
// OTP docs delete themselves after 5 minutes (MongoDB TTL index)
const Otp = model('Otp', new Schema({ phone: { type: String, index: true }, hash: String, tries: { type: Number, default: 0 }, createdAt: { type: Date, default: Date.now, expires: 300 } }));

// ---------- Helpers ----------
const sign = u => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
const hash = (phone, otp) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(phone + otp).digest('hex');
const normPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? '+91' + d : d.length >= 11 && d.length <= 13 ? '+' + d : null; };
const auth = (req, res, next) => {
  try { req.uid = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET).id; next(); }
  catch { res.status(401).json({ error: 'Please log in again' }); }
};
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(500).json({ error: e.message }));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function sendSms(to, body) { // returns false when no provider is configured (dev mode)
  const { TWILIO_SID: sid, TWILIO_TOKEN: tok, TWILIO_FROM: from } = process.env;
  if (!sid || !tok || !from) return false;
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(sid + ':' + tok).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, From: from, Body: body })
  });
  if (!r.ok) throw new Error('SMS could not be sent: ' + (await r.text()));
  return true;
}

const app = express();
app.use(cors(), express.json());

// ---------- Phone + OTP auth ----------
app.post('/api/auth/send-otp', wrap(async (req, res) => {
  const phone = normPhone(req.body.phone);
  if (!phone) return res.status(400).json({ error: 'Enter a valid phone number' });
  const last = await Otp.findOne({ phone });
  if (last && Date.now() - last.createdAt < 30000) return res.status(429).json({ error: 'Please wait 30 seconds before asking again' });
  const otp = String(crypto.randomInt(100000, 1000000));
  await Otp.deleteMany({ phone });
  await Otp.create({ phone, hash: hash(phone, otp) });
  const sent = await sendSms(phone, `Your Daynest code is ${otp}. It expires in 5 minutes.`);
  const dev = !sent && process.env.NODE_ENV !== 'production';
  if (dev) console.log(`\n[DEV] OTP for ${phone}: ${otp}\n`);
  res.json({ ok: true, ...(dev && { devOtp: otp }) });
}));

app.post('/api/auth/verify', wrap(async (req, res) => {
  const phone = normPhone(req.body.phone), otp = String(req.body.otp || '');
  const rec = phone && (await Otp.findOne({ phone }));
  if (!rec) return res.status(400).json({ error: 'Code expired. Ask for a new one' });
  if (rec.tries >= 5) { await rec.deleteOne(); return res.status(429).json({ error: 'Too many tries. Ask for a new code' }); }
  if (rec.hash !== hash(phone, otp)) { rec.tries++; await rec.save(); return res.status(401).json({ error: 'That code is not right' }); }
  await rec.deleteOne();
  let u = await User.findOne({ phone });
  if (!u) u = await User.create({ phone, name: String(req.body.name || '').trim().slice(0, 30) || 'Friend' });
  res.json({ token: sign(u), name: u.name });
}));

// ---------- Tasks ----------
app.get('/api/tasks', auth, wrap(async (req, res) => res.json(await Task.find({ user: req.uid }))));
app.post('/api/tasks', auth, wrap(async (req, res) => {
  const { title, days } = req.body;
  if (!title?.trim() || !Array.isArray(days) || !days.length) return res.status(400).json({ error: 'Add a title and pick at least one day' });
  res.json(await Task.create({ user: req.uid, title: title.trim(), days }));
}));
app.delete('/api/tasks/:id', auth, wrap(async (req, res) => {
  await Task.deleteOne({ _id: req.params.id, user: req.uid });
  await Log.deleteMany({ task: req.params.id, user: req.uid });
  res.json({ ok: true });
}));

// ---------- Logs ----------
app.get('/api/logs', auth, wrap(async (req, res) => {
  res.json(await Log.find({ user: req.uid, date: new RegExp('^' + String(req.query.year || new Date().getFullYear())) }));
}));
app.post('/api/logs/toggle', auth, wrap(async (req, res) => {
  const { task, date } = req.body;
  if (!DATE.test(date) || !(await Task.exists({ _id: task, user: req.uid }))) return res.status(400).json({ error: 'Bad request' });
  const del = await Log.deleteOne({ user: req.uid, task, date });
  if (!del.deletedCount) await Log.create({ user: req.uid, task, date });
  res.json({ done: !del.deletedCount });
}));

mongoose.connect(process.env.MONGO_URI).then(() => {
  app.listen(process.env.PORT || 5000, () => console.log('API running on port', process.env.PORT || 5000));
}).catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
