import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { query, testConnection } from "../config/db.js";

dotenv.config();

const DEMO_PASSWORD = "Password123";

const getUserByEmail = async (email) => {
  const rows = await query("SELECT id, email FROM users WHERE email = ? LIMIT 1", [email]);
  return rows[0] || null;
};

const upsertUser = async ({ fullName, email, role, passwordHash }) => {
  await query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       password_hash = VALUES(password_hash),
       role = VALUES(role),
       updated_at = NOW()`,
    [fullName, email, passwordHash, role]
  );

  const user = await getUserByEmail(email);
  return user?.id;
};

const upsertCourse = async ({ teacherId, name, code, description }) => {
  await query(
    `INSERT INTO courses (teacher_id, course_name, course_code, description)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       teacher_id = VALUES(teacher_id),
       course_name = VALUES(course_name),
       description = VALUES(description),
       updated_at = NOW()`,
    [teacherId, name, code, description]
  );

  const rows = await query("SELECT id FROM courses WHERE course_code = ? LIMIT 1", [code]);
  return rows[0]?.id;
};

const run = async () => {
  await testConnection();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const teacherId = await upsertUser({
    fullName: "Harshal Teacher",
    email: "teacher@smartcampus.demo",
    role: "teacher",
    passwordHash
  });

  const studentId = await upsertUser({
    fullName: "Harshal Student",
    email: "student@smartcampus.demo",
    role: "student",
    passwordHash
  });

  const courseId = await upsertCourse({
    teacherId,
    name: "Software Engineering",
    code: "CSE401",
    description: "Final year software design and project practices"
  });

  await query(
    `INSERT INTO enrollments (course_id, student_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE created_at = created_at`,
    [courseId, studentId]
  );

  await query(
    `INSERT INTO attendance_sessions (
        course_id, teacher_id, session_token, qr_payload, started_at, expires_at, status
     ) VALUES (
        ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 45 MINUTE), 'active'
     )
     ON DUPLICATE KEY UPDATE
        qr_payload = VALUES(qr_payload),
        status = 'active',
        expires_at = VALUES(expires_at),
        updated_at = NOW()`,
    [courseId, teacherId, "demo-cse401-active", JSON.stringify({ sessionToken: "demo-cse401-active", courseId })]
  );

  const [session] = await query(
    "SELECT id FROM attendance_sessions WHERE session_token = 'demo-cse401-active' LIMIT 1"
  );

  await query(
    `INSERT INTO attendance_records (session_id, course_id, student_id, marked_by, marked_at)
     VALUES (?, ?, ?, 'manual', NOW())
     ON DUPLICATE KEY UPDATE marked_at = VALUES(marked_at), marked_by = VALUES(marked_by)`,
    [session.id, courseId, studentId]
  );

  await query(
    `INSERT INTO activities (course_id, teacher_id, title, description, due_date, max_marks)
     VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 DAY), ?)
     ON DUPLICATE KEY UPDATE
       description = VALUES(description),
       due_date = VALUES(due_date),
       max_marks = VALUES(max_marks),
       updated_at = NOW()`,
    [courseId, teacherId, "Smart Campus Design", "Submit ERD, API contracts, and UI wireframes", 100]
  );

  const [activity] = await query(
    "SELECT id FROM activities WHERE course_id = ? AND title = ? LIMIT 1",
    [courseId, "Smart Campus Design"]
  );

  await query(
    `INSERT INTO submissions (activity_id, student_id, content, submitted_at, score, feedback)
     VALUES (?, ?, ?, NOW(), ?, ?)
     ON DUPLICATE KEY UPDATE
       content = VALUES(content),
       score = VALUES(score),
       feedback = VALUES(feedback),
       updated_at = NOW()`,
    [activity.id, studentId, "Initial submission with architecture and module breakdown.", 90, "Good first cut"]
  );

  console.log("Demo seed complete.");
  console.log("Teacher: teacher@smartcampus.demo / Password123");
  console.log("Student: student@smartcampus.demo / Password123");

  process.exit(0);
};

run().catch((error) => {
  console.error("Demo seed failed:", error.message);
  process.exit(1);
});
