<div align="center">

# 🌿 Daynest

### Grow your year, one tiny task at a time.

A cozy, nature-inspired habit garden. Plant small daily tasks, tick them off, and watch your whole year bloom.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-5FA04E?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-Phone%20OTP%20%2B%20JWT-FFC83D)


</div>

---

## 🌸 What is Daynest?

Most habit trackers feel like spreadsheets. **Daynest feels like a garden.**

Every task you finish becomes a bloom. Every day you show up adds a little more green to your year. Open it, tick off your day, and watch your streak grow. No clutter, no pressure, just a calm little corner that rewards you for turning up.

## ✨ Features

| | |
|---|---|
| 🗓️ **Yearly garden** | A 365-day heatmap that fills from pale to deep green as you stay consistent. |
| 🌼 **Weekly dashboard** | See your whole week at a glance, move between weeks, and tick tasks as you go. |
| 🔁 **Recurring habits** | Choose exactly which weekdays a task repeats on. |
| 🌸 **Tiny rewards** | Finished tasks bloom into flowers. |
| 🌱 **A plant that grows with you** | Your weekly progress turns a seedling into a sunflower. |
| 🔥 **Streaks and stats** | Track your current streak and every bloom of the year. |
| 📱 **Log in with your phone** | Enter your number, get a 6-digit code, and you're in. No passwords to remember. |
| 🔒 **Private by design** | Each person sees only their own garden. |

## 🎨 The feel

Soft sky gradients, a smiling sun, drifting clouds, falling petals, and rolling green hills. Headings in **Fraunces**, body text in **Nunito**, and a palette of sage, blush and sunshine. Everything is rounded, gentle and a little bit playful.

## 🧰 Built with

- **Frontend:** React and Vite, with hand-crafted CSS and SVG scenery
- **Backend:** Node.js and Express REST API
- **Database:** MongoDB (Mongoose) with self-expiring OTP records
- **Auth:** phone number and one-time code, hashed server-side, with JWT sessions
- **Safety touches:** OTP cooldown, attempt limits, 5-minute expiry

## 🚀 Quick start

```bash
# 1. Backend
cd server
npm install
cp .env.example .env     # add your MongoDB link and a secret
npm run dev

# 2. Frontend (new terminal)
cd client
npm install
npm run dev
```

Open **http://localhost:5173**. In dev mode the login code is printed in the server terminal and filled in for you. Add Twilio keys to `.env` to send real SMS.

<div align="center">

*Small steps, every day, make a whole garden.* 🌻

</div>