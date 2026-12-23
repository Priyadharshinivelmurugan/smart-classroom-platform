# Lectio — Smart Interactive Classroom & Learning Management Platform

Original commercial-grade full-stack EdTech platform combining live multiplayer quizzes (Socket.IO), classroom management, assignments, attendance, doubt discussions, gamification, personalized weak-topic revision, and performance analytics.

## Tech Stack
- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS, React Router v6, Framer Motion, Recharts, Lucide React, Socket.IO Client
- **Backend**: Node.js, Express.js, Socket.IO
- **Database**: MongoDB with Mongoose
- **Auth & Security**: JWT, bcryptjs, express-validator, Helmet, CORS, Multer (validated uploads)
- **Exports & Services**: PDFKit (PDF reports), ExcelJS (XLSX reports), Nodemailer (password reset & verification), optional OpenAI-compatible AI question generator

## Environment Warning (Workspace Setup)
During automated generation in this workspace, `run_command` could not locate `powershell` in `%PATH%`, so package installation and live execution could not be run automatically. All source code, schemas, APIs, real-time handlers, and UI views are written and ready. Follow the steps below on your machine to install and run Lectio.

## Setup Instructions

### 1. Install Dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`:
- `MONGODB_URI`: Your local or MongoDB Atlas connection string (required)
- `JWT_SECRET`: Long random string for signing JWT tokens (required)
- `TEACHER_INVITE_CODE`: Secret approval code controlling teacher registration (defaults to `LECTIO-FACULTY-2026` in `.env.example` — change in production). Teachers can also register in `pending` status when no code is provided and be approved by an existing approved teacher.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`: Optional email credentials for password reset & email verification. When unconfigured, the server gracefully logs reset/verification status and returns a clear notice without crashing.
- `AI_API_KEY`, `AI_API_URL`, `AI_MODEL`: Optional OpenAI-compatible API settings for the AI Question Generator. The feature remains explicitly disabled until configured.

### 3. Optional Sample Seed (Development Only)
```bash
cd server
npm run seed
```
This creates one approved teacher account, sample students, a class, questions, and a draft quiz for local testing. Credentials are printed to your terminal.

### 4. Run Development Servers
In two terminals:
```bash
# Terminal 1 — Backend + Socket.IO (port 5000)
cd server
npm run dev

# Terminal 2 — Frontend Vite dev server (port 5173)
cd client
npm run dev
```

## Architecture Overview
- `server/src/models/` — 16 normalized Mongoose schemas with ObjectId references, indexes, and validation.
- `server/src/socket/liveQuiz.js` — Authoritative server-side Socket.IO live quiz engine (Game PIN, waiting lobby, pause/resume, countdown sync, automatic scoring, instant review gating, duplicate submission prevention, reconnection handling, live leaderboard, team battles).
- `server/src/routes/` — Modular REST API with JWT authentication and strict role-based authorization (`teacher` / `student`).
- `client/src/pages/public/` — Landing page with interactive quiz preview and full auth suite.
- `client/src/pages/teacher/` — Executive navy-rail Teacher/Admin workspace covering all 12 sidebar modules.
- `client/src/pages/student/` — Distinct lavender-accent Student learning workspace covering all 12 sidebar modules.
- `client/src/pages/shared/` — Self-paced quiz attempt engine & multi-mode Answer Review (Instant, End-of-Quiz, Detailed Analytics).

## Implementation Checklist
- [x] Phase 1: Design system, Landing page, Auth (login, student/teacher register, forgot/reset/verify), Role-based dashboards
- [x] Phase 2: Class management, Student directory, Quiz builder (5 question types, reorder, images, preview), Question Bank
- [x] Phase 3: Game PIN, Waiting lobby, Socket.IO real-time quiz, Timer, Scoring, Live Leaderboard, Pause/Resume, Reconnect
- [x] Phase 4: Answer Review (Mode 1 Instant, Mode 2 End-of-Quiz, Mode 3 Detailed Analytics), Quiz History, Analytics
- [x] Phase 5: Assignments & submissions, Attendance & export, Announcements, Doubt Zone
- [x] Phase 6: Gamification (XP, levels, streaks, badges, leaderboards, power-ups), Weak-topic detection, Mistake Notebook, Auto Revision Quiz, Optional AI Question Generator, PDF & Excel report exports
- [ ] Phase 7: Local `npm install`, MongoDB startup, runtime end-to-end verification (blocked in this environment because `powershell` is unavailable in `%PATH%`)
