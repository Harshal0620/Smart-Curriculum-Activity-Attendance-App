# Viva Notes (Architecture Decisions)

## Why this stack
- React + Vite gives fast UI iteration and clean component structure.
- Express + MySQL is reliable for CRUD + relational constraints.
- Socket.io handles bidirectional real-time updates with minimal setup.

## Security decisions
- Passwords are hashed using bcrypt.
- JWT authentication protects APIs and socket identity.
- Role middleware enforces Teacher/Student separation.
- Unique constraints block duplicate enrollment, attendance, and submissions.
- SQL placeholders are used for injection-safe queries.

## Real-time strategy
- Backend emits domain events after write operations.
- Clients subscribe once and refresh targeted data.
- Periodic backend expiry job marks stale attendance sessions and emits timeout events.

## Data model rationale
- Attendance sessions are separate from attendance records for auditability.
- Submissions linked to activities and student IDs enable one-submission-per-activity rule.
- Created/updated timestamps on all core tables simplify reporting.

## Scalability notes
- DB indexes were added on high-frequency filter fields.
- Socket rooms support selective event fan-out.
- Controllers are isolated from DB query details through model modules.

## Potential next improvements
- Add Redis adapter for multi-instance Socket.io.
- Add file uploads for activity attachments.
- Add pagination/filtering for large course cohorts.
- Add unit/integration tests with Jest + Supertest.
