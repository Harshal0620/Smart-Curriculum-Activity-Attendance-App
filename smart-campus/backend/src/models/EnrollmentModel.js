import { query } from "../config/db.js";

export const EnrollmentModel = {
  async create({ courseId, studentId }) {
    const result = await query(
      `INSERT INTO enrollments (course_id, student_id)
       VALUES (?, ?)`,
      [courseId, studentId]
    );

    const rows = await query(
      `SELECT e.id, e.course_id, e.student_id, e.created_at,
              c.course_name, c.course_code,
              u.full_name AS student_name
       FROM enrollments e
       INNER JOIN courses c ON c.id = e.course_id
       INNER JOIN users u ON u.id = e.student_id
       WHERE e.id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return rows[0] || null;
  },

  async findOne(courseId, studentId) {
    const rows = await query(
      `SELECT id, course_id, student_id, created_at
       FROM enrollments
       WHERE course_id = ? AND student_id = ?
       LIMIT 1`,
      [courseId, studentId]
    );

    return rows[0] || null;
  },

  async countByCourse(courseId) {
    const rows = await query(
      `SELECT COUNT(*) AS total
       FROM enrollments
       WHERE course_id = ?`,
      [courseId]
    );

    return Number(rows[0]?.total || 0);
  }
};
