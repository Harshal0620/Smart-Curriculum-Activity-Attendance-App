USE smart_campus;

-- Demo password for seeded users: password
-- bcrypt hash source: canonical bcrypt example hash for "password"
SET @demo_password_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

INSERT INTO users (id, full_name, email, password_hash, role)
VALUES
  (1, 'Harshal Teacher', 'teacher@smartcampus.demo', @demo_password_hash, 'teacher'),
  (2, 'Harshal Student', 'student@smartcampus.demo', @demo_password_hash, 'student')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  password_hash = VALUES(password_hash),
  role = VALUES(role),
  updated_at = NOW();

INSERT INTO courses (id, teacher_id, course_name, course_code, description)
VALUES
  (1, 1, 'Software Engineering', 'CSE401', 'Final-year course focused on architecture and project management'),
  (2, 1, 'Distributed Systems', 'CSE402', 'Core concepts of scalability, consensus and reliability')
ON DUPLICATE KEY UPDATE
  teacher_id = VALUES(teacher_id),
  course_name = VALUES(course_name),
  description = VALUES(description),
  updated_at = NOW();

INSERT INTO enrollments (course_id, student_id)
VALUES
  (1, 2),
  (2, 2)
ON DUPLICATE KEY UPDATE
  created_at = created_at;

INSERT INTO attendance_sessions (
  id, course_id, teacher_id, session_token, qr_payload, started_at, expires_at, status
)
VALUES
  (
    1,
    1,
    1,
    'seed-session-cse401-1',
    '{"sessionToken":"seed-session-cse401-1","courseId":1}',
    DATE_SUB(NOW(), INTERVAL 20 MINUTE),
    DATE_ADD(NOW(), INTERVAL 40 MINUTE),
    'active'
  ),
  (
    2,
    2,
    1,
    'seed-session-cse402-1',
    '{"sessionToken":"seed-session-cse402-1","courseId":2}',
    DATE_SUB(NOW(), INTERVAL 3 DAY),
    DATE_SUB(NOW(), INTERVAL 2 DAY),
    'expired'
  )
ON DUPLICATE KEY UPDATE
  qr_payload = VALUES(qr_payload),
  expires_at = VALUES(expires_at),
  status = VALUES(status),
  updated_at = NOW();

INSERT INTO attendance_records (session_id, course_id, student_id, marked_by, marked_at)
VALUES
  (1, 1, 2, 'manual', DATE_SUB(NOW(), INTERVAL 10 MINUTE)),
  (2, 2, 2, 'qr', DATE_SUB(NOW(), INTERVAL 2 DAY))
ON DUPLICATE KEY UPDATE
  marked_by = VALUES(marked_by),
  marked_at = VALUES(marked_at),
  updated_at = NOW();

INSERT INTO activities (id, course_id, teacher_id, title, description, due_date, max_marks)
VALUES
  (
    1,
    1,
    1,
    'Smart Campus Architecture',
    'Submit architecture diagram, DB schema, and API contract document.',
    DATE_ADD(NOW(), INTERVAL 7 DAY),
    100
  ),
  (
    2,
    2,
    1,
    'Socket Event Flow',
    'Explain full socket event lifecycle with sequence diagrams.',
    DATE_ADD(NOW(), INTERVAL 10 DAY),
    100
  )
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  due_date = VALUES(due_date),
  max_marks = VALUES(max_marks),
  updated_at = NOW();

INSERT INTO submissions (activity_id, student_id, content, submitted_at, score, feedback)
VALUES
  (
    1,
    2,
    'Submitted architecture notes, ER model, and endpoint summary.',
    DATE_SUB(NOW(), INTERVAL 1 DAY),
    88,
    'Good structure, improve security notes.'
  )
ON DUPLICATE KEY UPDATE
  content = VALUES(content),
  score = VALUES(score),
  feedback = VALUES(feedback),
  updated_at = NOW();
