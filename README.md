# 🏏 Krikbuzz Live

### The Game. The Moment.

Krikbuzz Live is a full-stack real-time cricket platform designed to bring live match updates, ball-by-ball commentary, match statistics, fan predictions, leaderboards, and AI-powered cricket insights into one place.

## 🚀 Live Demo

- **Frontend:** https://krikbuzz-live-dun-mu.vercel.app
- **Backend:** https://krikbuzz-live-api-1529.onrender.com
- **GitHub:** https://github.com/TalhaBali/krikbuzz-live

## ✨ Features

- **Live Match Centre:** Follow live, upcoming, and completed matches.
- **Ball-by-Ball Updates:** Real-time match events and score updates.
- **Live Scoreboard:** Track team scores, overs, wickets, and match status.
- **Fan Predictions:** Predict runs in the next over.
- **Leaderboard:** Compete with other fans based on prediction performance.
- **Live Chat:** Interact with other users during matches.
- **AI-Powered Ask Match:** Ask cricket-related questions and get AI-generated insights.
- **User Authentication:** Secure signup and login functionality.
- **Demo Match Simulator:** Experience simulated live cricket updates.

## 🛠️ Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Socket.IO Client

### Backend
- Node.js
- NestJS
- TypeScript
- Socket.IO
- REST APIs

### Database & ORM
- PostgreSQL
- Prisma ORM

### AI & External APIs
- Google Gemini API
- CricketData API

### Deployment
- Vercel – Frontend
- Render – Backend
- Neon – PostgreSQL Database

## 🏗️ Architecture

```text
Krikbuzz Live
│
├── client/                 # Next.js Frontend
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── ...
│   └── package.json
│
├── server/                 # NestJS Backend
│   ├── src/
│   │   ├── auth/
│   │   ├── matches/
│   │   ├── chat/
│   │   ├── cricket/
│   │   └── ...
│   ├── prisma/
│   └── package.json
│
├── README.md
└── ARCHITECTURE.md
```

## ⚙️ Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/TalhaBali/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
DATABASE_URL="your_postgresql_connection_string"
JWT_SECRET="your_jwt_secret"
GEMINI_API_KEY="your_gemini_api_key"
GEMINI_MODEL="your_gemini_model"
CRICKETDATA_API_KEY="your_cricketdata_api_key"
PORT=3001
```

Generate Prisma Client and start the backend:

```bash
npx prisma generate
npm run start:dev
```

### 3. Setup Frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Start the frontend:

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

## 🔐 Environment Variables

Never commit `.env` or `.env.local` files containing API keys, database credentials, or JWT secrets.

Use your own credentials when running the project locally.

## 🔮 Future Improvements

- Advanced player and team statistics.
- Detailed scorecards and player profiles.
- Enhanced live commentary and match analytics.
- Improved AI-powered match predictions and insights.
- Mobile-responsive experience and performance optimization.
- Push notifications for important match events.

## 👨‍💻 Developer

**Talha Mohammed Anwar Bali**

Full Stack Developer | React | Next.js | NestJS | Node.js | PostgreSQL

GitHub: https://github.com/TalhaBali

---

⭐ If you find this project interesting, consider giving it a star!

**Krikbuzz Live – The Game. The Moment.**