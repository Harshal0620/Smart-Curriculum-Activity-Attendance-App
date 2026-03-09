# Smart Campus - Curriculum Activity and Attendance System

Full-stack Smart Campus application for final-year CSE project demos.

## Implemented Features
- JWT auth with role-based access (Teacher / Student)
- Teacher course creation and student enrollment tracking
- Real-time updates with Socket.io
- QR-based attendance sessions with expiry support
- Manual attendance fallback
- Activity creation, student submission, and teacher scoring
- Dashboard analytics and reports for both roles

## Tech Stack
- Frontend: React (Vite), JavaScript, CSS
- Backend: Node.js, Express.js
- Database: MySQL
- Real-time: Socket.io
- Auth/Security: JWT, bcrypt, helmet, role middleware

## Project Structure
```text
smart-campus/
  backend/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      sockets/
      utils/
  frontend/
    src/
      api/
      auth/
      components/
      pages/
      sockets/
  database/
    schema.sql
    seed.sql
  docs/
    API_ENDPOINTS.md
    TEST_CHECKLIST.md
    VIVA_NOTES.md
```

## Prerequisites
- Node.js 18+
- npm 9+
- MySQL 8+

## 1) Database Setup
From any shell with MySQL access:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

This creates database `smart_campus` and inserts demo records.

## 2) Backend Setup
```bash
cd backend
npm install
copy .env.example .env
```

Update `.env` values for your local MySQL credentials.

Run backend:
```bash
npm run dev
```

Backend URL: `http://localhost:5000`

## 3) Frontend Setup
Open new terminal:

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend URL: `http://localhost:5173`

## Demo Credentials
After running `database/seed.sql`:
- Teacher: `teacher@smartcampus.demo`
- Student: `student@smartcampus.demo`
- Password (both): `password`

## Optional Demo Seeder (Node Script)
If you want to refresh sample content after schema setup:

```bash
cd backend
npm run seed:demo
```

This seeds accounts and sample records with password `Password123`.

## Required Real-Time Events Implemented
- `enrollment:created`
- `attendance:session_created`
- `attendance:marked`
- `attendance:session_expired`
- `activity:created`
- `submission:created`
- `dashboard:stats_updated`

## API Reference
See [`docs/API_ENDPOINTS.md`](docs/API_ENDPOINTS.md).

## Test Checklist
See [`docs/TEST_CHECKLIST.md`](docs/TEST_CHECKLIST.md).

## Viva Notes
See [`docs/VIVA_NOTES.md`](docs/VIVA_NOTES.md).
