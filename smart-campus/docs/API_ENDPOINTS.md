# API Endpoints

Base URL: `http://localhost:5000/api`

## Auth
- `POST /auth/register` - Register (public)
- `POST /auth/login` - Login (public)
- `GET /auth/me` - Current profile (auth)

## Courses
- `GET /courses` - List courses (auth)
- `GET /courses/enrolled/me` - Student enrolled courses (student)
- `POST /courses` - Create course (teacher)
- `GET /courses/:courseId/students` - Enrolled students (teacher owner or enrolled student)

## Enrollments
- `POST /enrollments/:courseId` - Enroll in course (student)

## Attendance
- `POST /attendance/sessions` - Create attendance session + QR (teacher)
- `GET /attendance/sessions/course/:courseId` - List sessions for course (teacher owner or enrolled student)
- `DELETE /attendance/sessions/:sessionId` - Delete session (teacher owner)
- `GET /attendance/sessions/active/me` - Active sessions across enrolled courses (student)
- `POST /attendance/scan` - Mark attendance with QR data (student)
- `POST /attendance/manual/:sessionId` - Manual mark attendance (teacher owner)
- `GET /attendance/history/me` - Attendance history + summary (student)
- `GET /attendance/records/course/:courseId` - Course attendance records (teacher owner)

## Activities and Submissions
- `POST /activities` - Create activity (teacher)
- `GET /activities/course/:courseId` - List activities by course (teacher owner or enrolled student)
- `GET /activities/enrolled/me` - List student activities (student)
- `POST /activities/:activityId/submit` - Submit activity (student)
- `GET /activities/:activityId/submissions` - View submissions (teacher owner)
- `PATCH /activities/submissions/:submissionId/score` - Score submission (teacher owner)

## Dashboard
- `GET /dashboard/teacher` - Teacher analytics (teacher)
- `GET /dashboard/student` - Student analytics (student)

## Health
- `GET /health` - API health check (public)
