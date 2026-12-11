import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = d => addDays(d, -((d.getDay() + 6) % 7));

function Scene() {
  return (
    <div className="scene" aria-hidden>
      <svg className="sun" viewBox="0 0 120 120">
        <g className="rays" stroke="#ffc83d" strokeWidth="6" strokeLinecap="round">
          {[...Array(12)].map((_, i) => <line key={i} x1="60" y1="6" x2="60" y2="18" transform={`rotate(${i * 30} 60 60)`} />)}
        </g>
        <circle cx="60" cy="60" r="30" fill="#ffd966" />
        <circle cx="50" cy="56" r="3" fill="#7a5c00" /><circle cx="70" cy="56" r="3" fill="#7a5c00" />
        <path d="M50 67q10 9 20 0" stroke="#7a5c00" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="42" cy="65" r="5" fill="#ff9aa2" opacity=".6" /><circle cx="78" cy="65" r="5" fill="#ff9aa2" opacity=".6" />
      </svg>
      <div className="cloud c1" /><div className="cloud c2" />
      {[8, 30, 55, 80].map((l, i) => <span key={l} className="leaf" style={{ left: l + '%', animationDelay: i * 3 + 's' }}>{i % 2 ? '🍃' : '🌸'}</span>)}
      <svg className="hills" viewBox="0 0 1440 220" preserveAspectRatio="none">
        <path d="M0 120Q240 20 480 100T960 90T1440 70V220H0Z" fill="#c8e8bb" />
        <path d="M0 170Q300 90 620 150T1200 140T1440 150V220H0Z" fill="#9bd593" />
      </svg>
    </div>
  );
}

function Auth({ onDone }) {
  const [step, setStep] = useState(0), [phone, setPhone] = useState(''), [name, setName] = useState('');
  const [otp, setOtp] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [dev, setDev] = useState(false);

  const send = async () => {
    setBusy(true); setErr('');
    try { const r = await api.sendOtp(phone); if (r.devOtp) { setOtp(r.devOtp); setDev(true); } setStep(1); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const verify = async code => {
    setBusy(true); setErr('');
    try { const r = await api.verify({ phone, otp: code, name }); localStorage.token = r.token; localStorage.name = r.name; onDone(); }
    catch (e) { setErr(e.message); setOtp(''); }
    setBusy(false);
  };
  const onOtp = e => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setOtp(v); if (v.length === 6) verify(v); };

  return (
    <div className="card auth pop">
      <div className="logo">🌿 Daynest</div>
      <p className="muted">Grow your year, one tiny task at a time.</p>
      {step === 0 ? (<>
        <label>Phone number<div className="phone"><span>+91</span><input inputMode="tel" autoFocus placeholder="98765 43210" value={phone} onChange={e => setPhone(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /></div></label>
        <label>Your name <small>(first time only)</small><input placeholder="What should we call you?" value={name} onChange={e => setName(e.target.value)} /></label>
        {err && <p className="err">{err}</p>}
        <button className="big" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send my code ✨'}</button>
      </>) : (<>
        <p>We sent a 6-digit code to <b>{phone}</b></p>
        <input className="otp" inputMode="numeric" autoFocus placeholder="••••••" value={otp} onChange={onOtp} />
        {dev && <p className="muted">Dev mode: no SMS provider set, so the code is filled in for you (it's also in your server terminal).</p>}
        {err && <p className="err">{err}</p>}
        <button className="big" disabled={busy || otp.length < 6} onClick={() => verify(otp)}>{busy ? 'Opening…' : 'Open my nest 🌼'}</button>
        <a onClick={() => { setStep(0); setErr(''); }}>Change number</a>
      </>)}
    </div>
  );
}

function Heatmap({ year, counts }) {
  const start = new Date(year, 0, 1), cells = Array((start.getDay() + 6) % 7).fill(null);
  for (let d = new Date(start); d.getFullYear() === year; d = addDays(d, 1)) cells.push(fmt(d));
  return (
    <div className="heat">
      {cells.map((c, i) => c ? <div key={i} className={'cell l' + Math.min(counts[c] || 0, 4)} title={`${c}: ${counts[c] || 0} done`} /> : <div key={i} />)}
    </div>
  );
}

function Dashboard() {
  const today = new Date(), year = today.getFullYear(), h = today.getHours();
  const [tasks, setTasks] = useState([]), [logs, setLogs] = useState([]), [wk, setWk] = useState(monday(today));
  const [title, setTitle] = useState(''), [days, setDays] = useState([1, 2, 3, 4, 5]), [err, setErr] = useState('');

  const load = async () => { setTasks(await api.tasks()); setLogs(await api.logs(year)); };
  useEffect(() => { load().catch(e => e.message.includes('log in') && (localStorage.clear(), location.reload())); }, []);

  const done = useMemo(() => new Set(logs.map(l => l.task + l.date)), [logs]);
  const counts = useMemo(() => logs.reduce((a, l) => ((a[l.date] = (a[l.date] || 0) + 1), a), {}), [logs]);
  const streak = useMemo(() => { let n = 0, d = new Date(); if (!counts[fmt(d)]) d = addDays(d, -1); while (counts[fmt(d)]) { n++; d = addDays(d, -1); } return n; }, [counts]);
  const week = [...Array(7)].map((_, i) => addDays(wk, i));
  const planned = week.reduce((s, d) => s + tasks.filter(t => t.days.includes(d.getDay())).length, 0);
  const finished = week.reduce((s, d) => s + (counts[fmt(d)] || 0), 0);
  const pct = planned ? Math.round(finished / planned * 100) : 0;
  const plant = pct === 0 ? '🌱' : pct < 50 ? '🌿' : pct < 100 ? '🌷' : '🌻';

  const toggle = async (t, date) => {
    const k = t._id + date;
    setLogs(done.has(k) ? logs.filter(l => l.task + l.date !== k) : [...logs, { task: t._id, date }]);
    try { await api.toggle(t._id, date); } catch { load(); }
  };
  const add = async () => { try { await api.addTask({ title, days }); setTitle(''); setErr(''); load(); } catch (e) { setErr(e.message); } };

  return (
    <div className="wrap">
      <header>
        <div><div className="logo">🌿 Daynest</div>
          <p className="muted">{h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, {localStorage.name} ☀️</p></div>
        <a onClick={() => { localStorage.clear(); location.reload(); }}>Log out</a>
      </header>

      <div className="stats">
        <div className="card pop"><b>🔥 {streak}</b><span>day streak</span></div>
        <div className="card pop"><b>🌼 {logs.length}</b><span>blooms this year</span></div>
        <div className="card pop garden"><b className="plant">{plant}</b><span>{pct}% of this week</span></div>
      </div>

      <div className="card"><h2>Your {year} garden</h2><div className="scroll"><Heatmap year={year} counts={counts} /></div>
        <p className="legend muted">less <i className="cell l0" /><i className="cell l1" /><i className="cell l2" /><i className="cell l3" /><i className="cell l4" /> more</p></div>

      <div className="card">
        <div className="weeknav">
          <button className="round" onClick={() => setWk(addDays(wk, -7))}>‹</button>
          <h2>Week of {wk.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</h2>
          <button className="round" onClick={() => setWk(addDays(wk, 7))}>›</button>
        </div>
        <div className="week">
          {week.map(d => {
            const date = fmt(d), list = tasks.filter(t => t.days.includes(d.getDay()));
            return (
              <div key={date} className={'day' + (date === fmt(today) ? ' today' : '')}>
                <h3>{DAYS[d.getDay()]} <small>{d.getDate()}</small></h3>
                {list.map(t => (
                  <label key={t._id} className={'task' + (done.has(t._id + date) ? ' ticked' : '')}>
                    <input type="checkbox" checked={done.has(t._id + date)} onChange={() => toggle(t, date)} />
                    <span className="bloom">{done.has(t._id + date) ? '🌸' : ''}</span>{t.title}
                  </label>
                ))}
                {!list.length && <p className="muted">Rest day 🍃</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>Plant a new habit 🌱</h2>
        <input value={title} placeholder="e.g. Solve 2 DSA problems" onChange={e => setTitle(e.target.value)} />
        <div className="chips">{DAYS.map((n, i) => <button key={n} className={days.includes(i) ? 'on' : ''} onClick={() => setDays(days.includes(i) ? days.filter(x => x !== i) : [...days, i])}>{n}</button>)}</div>
        {err && <p className="err">{err}</p>}
        <button className="big" onClick={add}>Add to my nest</button>
        <ul>{tasks.map(t => <li key={t._id}><span>{t.title} <small>{t.days.map(i => DAYS[i]).join(' · ')}</small></span>
          <a onClick={async () => { await api.delTask(t._id); load(); }}>remove</a></li>)}</ul>
      </div>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.token);
  return <><Scene />{authed ? <Dashboard /> : <Auth onDone={() => setAuthed(true)} />}</>;
}
