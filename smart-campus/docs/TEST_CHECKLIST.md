# Manual + Basic Test Checklist

## 1. Authentication
- Register one Teacher and one Student account.
- Login using both users.
- Confirm role-based route access and sidebar items.
- Confirm invalid token blocks protected APIs.

## 2. Course Management
- Teacher creates a new course.
- Student sees course in Available Courses.
- Student enrolls in course.
- Teacher sees enrollment update without refresh.

## 3. Attendance Sessions
- Teacher creates a session with 5-minute duration.
- Confirm QR image appears.
- Student scans/pastes QR and attendance is marked.
- Try scanning same QR again and verify duplicate prevention.
- Teacher manually marks attendance for another student (if available).
- Delete a session and verify status update in UI.
- Wait for session expiry and verify auto-expire event behavior.

## 4. Activities and Submissions
- Teacher creates an activity with due date.
- Student sees activity in real-time.
- Student submits once; verify duplicate submission is blocked.
- Teacher opens submission list and scores a submission.
- Student sees score in dashboard/activity panel.

## 5. Dashboard + Reports
- Verify teacher stats update after enrollments, sessions, and submissions.
- Verify student stats update after attendance and submissions.
- Open reports page for both roles and validate values.

## 6. API Safety
- Try invalid payloads (missing fields, wrong IDs).
- Confirm consistent API responses (`success`, `message`, `data/errors`).
- Confirm role guard works (`403` for restricted actions).

## 7. Basic Automated Smoke Commands
- Backend: `npm run dev` starts server and DB check passes.
- Frontend: `npm run dev` serves Vite app.
- Optional build: `npm run build` in frontend.
