import { query } from "../config/db.js";

export const ActivityModel = {
  async create({ courseId, teacherId, title, description, dueDate, maxMarks }) {
    const result = await query(
      `INSERT INTO activities (course_id, teacher_id, title, description, due_date, max_marks)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [courseId, teacherId, title, description, dueDate, maxMarks]
    );

    return this.findById(result.insertId);
  },

  async findById(activityId) {
    const rows = await query(
      `SELECT a.id, a.course_id, a.teacher_id, a.title, a.description, a.due_date,
              a.max_marks, a.created_at, a.updated_at,
              c.course_name, c.course_code
       FROM activities a
       INNER JOIN courses c ON c.id = a.course_id
       WHERE a.id = ?
       LIMIT 1`,
      [activityId]
    );

    return rows[0] || null;
  },

  async listByCourse(courseId) {
    return query(
      `SELECT a.id, a.course_id, a.teacher_id, a.title, a.description,
              a.due_date, a.max_marks, a.created_at,
              COUNT(s.id) AS submission_count
       FROM activities a
       LEFT JOIN submissions s ON s.activity_id = a.id
       WHERE a.course_id = ?
       GROUP BY a.id, a.course_id, a.teacher_id, a.title, a.description,
                a.due_date, a.max_marks, a.created_at
       ORDER BY a.created_at DESC`,
      [courseId]
    );
  },

  async listByStudent(studentId) {
    return query(
      `SELECT a.id, a.course_id, a.teacher_id, a.title, a.description,
              a.due_date, a.max_marks, a.created_at,
              c.course_name, c.course_code,
              s.id AS submission_id, s.submitted_at, s.score
       FROM activities a
       INNER JOIN enrollments e ON e.course_id = a.course_id
       INNER JOIN courses c ON c.id = a.course_id
       LEFT JOIN submissions s ON s.activity_id = a.id AND s.student_id = ?
       WHERE e.student_id = ?
       ORDER BY a.due_date ASC`,
      [studentId, studentId]
    );
  },

  async hasSubmission(activityId, studentId) {
    const rows = await query(
      `SELECT id
       FROM submissions
       WHERE activity_id = ? AND student_id = ?
       LIMIT 1`,
      [activityId, studentId]
    );

    return Boolean(rows[0]);
  },

  async createSubmission({ activityId, studentId, content }) {
    const result = await query(
      `INSERT INTO submissions (activity_id, student_id, content, submitted_at)
       VALUES (?, ?, ?, NOW())`,
      [activityId, studentId, content]
    );

    const rows = await query(
      `SELECT s.id, s.activity_id, s.student_id, s.content,
              s.submitted_at, s.score, s.feedback,
              u.full_name AS student_name
       FROM submissions s
       INNER JOIN users u ON u.id = s.student_id
       WHERE s.id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return rows[0] || null;
  },

  async listSubmissions(activityId) {
    return query(
      `SELECT s.id, s.activity_id, s.student_id, s.content,
              s.submitted_at, s.score, s.feedback,
              u.full_name AS student_name, u.email AS student_email
       FROM submissions s
       INNER JOIN users u ON u.id = s.student_id
       WHERE s.activity_id = ?
       ORDER BY s.submitted_at DESC`,
      [activityId]
    );
  },

  async updateScore({ submissionId, score, feedback }) {
    const result = await query(
      `UPDATE submissions
       SET score = ?, feedback = ?, updated_at = NOW()
       WHERE id = ?`,
      [score, feedback, submissionId]
    );

    if (result.affectedRows === 0) {
      return null;
    }

    const rows = await query(
      `SELECT s.id, s.activity_id, s.student_id, s.score, s.feedback,
              s.submitted_at, u.full_name AS student_name
       FROM submissions s
       INNER JOIN users u ON u.id = s.student_id
       WHERE s.id = ?
       LIMIT 1`,
      [submissionId]
    );

    return rows[0] || null;
  },

  async getSubmissionById(submissionId) {
    const rows = await query(
      `SELECT id, activity_id, student_id, submitted_at, score
       FROM submissions
       WHERE id = ?
       LIMIT 1`,
      [submissionId]
    );

    return rows[0] || null;
  }
};
