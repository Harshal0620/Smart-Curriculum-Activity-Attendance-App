import { query } from "../config/db.js";

export const CourseModel = {
  async create({ teacherId, courseName, courseCode, description }) {
    const result = await query(
      `INSERT INTO courses (teacher_id, course_name, course_code, description)
       VALUES (?, ?, ?, ?)`,
      [teacherId, courseName, courseCode, description]
    );

    return this.findById(result.insertId);
  },

  async findById(courseId) {
    const rows = await query(
      `SELECT c.id, c.teacher_id, c.course_name, c.course_code, c.description,
              c.created_at, c.updated_at,
              u.full_name AS teacher_name
       FROM courses c
       INNER JOIN users u ON u.id = c.teacher_id
       WHERE c.id = ?
       LIMIT 1`,
      [courseId]
    );
    return rows[0] || null;
  },

  async findByCode(courseCode) {
    const rows = await query(
      `SELECT id, teacher_id, course_name, course_code
       FROM courses
       WHERE course_code = ?
       LIMIT 1`,
      [courseCode]
    );
    return rows[0] || null;
  },

  async listAll() {
    return query(
      `SELECT c.id, c.teacher_id, c.course_name, c.course_code, c.description,
              c.created_at, u.full_name AS teacher_name,
              COUNT(e.id) AS enrolled_count
       FROM courses c
       INNER JOIN users u ON u.id = c.teacher_id
       LEFT JOIN enrollments e ON e.course_id = c.id
       GROUP BY c.id, c.teacher_id, c.course_name, c.course_code, c.description, c.created_at, u.full_name
       ORDER BY c.created_at DESC`
    );
  },

  async listByTeacher(teacherId) {
    return query(
      `SELECT c.id, c.teacher_id, c.course_name, c.course_code, c.description,
              c.created_at, u.full_name AS teacher_name,
              COUNT(e.id) AS enrolled_count
       FROM courses c
       INNER JOIN users u ON u.id = c.teacher_id
       LEFT JOIN enrollments e ON e.course_id = c.id
       WHERE c.teacher_id = ?
       GROUP BY c.id, c.teacher_id, c.course_name, c.course_code, c.description, c.created_at, u.full_name
       ORDER BY c.created_at DESC`,
      [teacherId]
    );
  },

  async listByStudent(studentId) {
    return query(
      `SELECT c.id, c.teacher_id, c.course_name, c.course_code, c.description,
              c.created_at, u.full_name AS teacher_name, e.created_at AS enrolled_at
       FROM enrollments e
       INNER JOIN courses c ON c.id = e.course_id
       INNER JOIN users u ON u.id = c.teacher_id
       WHERE e.student_id = ?
       ORDER BY e.created_at DESC`,
      [studentId]
    );
  },

  async listStudents(courseId) {
    return query(
      `SELECT u.id, u.full_name, u.email, e.created_at AS enrolled_at
       FROM enrollments e
       INNER JOIN users u ON u.id = e.student_id
       WHERE e.course_id = ?
       ORDER BY e.created_at DESC`,
      [courseId]
    );
  }
};
