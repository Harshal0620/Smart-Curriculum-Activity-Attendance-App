import { query } from "../config/db.js";

export const AttendanceModel = {
  async createSession({ courseId, teacherId, sessionToken, qrPayload, durationMinutes }) {
    const result = await query(
      `INSERT INTO attendance_sessions (
          course_id, teacher_id, session_token, qr_payload, started_at, expires_at, status
       ) VALUES (
          ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? MINUTE), 'active'
       )`,
      [courseId, teacherId, sessionToken, qrPayload, durationMinutes]
    );

    return this.findSessionById(result.insertId);
  },

  async findSessionById(sessionId) {
    const rows = await query(
      `SELECT s.id, s.course_id, s.teacher_id, s.session_token, s.qr_payload,
              s.started_at, s.expires_at, s.status, s.created_at,
              c.course_name, c.course_code,
              COUNT(ar.id) AS attendance_count
       FROM attendance_sessions s
       INNER JOIN courses c ON c.id = s.course_id
       LEFT JOIN attendance_records ar ON ar.session_id = s.id
       WHERE s.id = ?
       GROUP BY s.id, s.course_id, s.teacher_id, s.session_token, s.qr_payload,
                s.started_at, s.expires_at, s.status, s.created_at,
                c.course_name, c.course_code
       LIMIT 1`,
      [sessionId]
    );

    return rows[0] || null;
  },

  async findSessionByToken(sessionToken) {
    const rows = await query(
      `SELECT s.id, s.course_id, s.teacher_id, s.session_token, s.qr_payload,
              s.started_at, s.expires_at, s.status,
              c.course_name, c.course_code
       FROM attendance_sessions s
       INNER JOIN courses c ON c.id = s.course_id
       WHERE s.session_token = ?
       LIMIT 1`,
      [sessionToken]
    );

    return rows[0] || null;
  },

  async listSessionsByCourse(courseId) {
    return query(
      `SELECT s.id, s.course_id, s.teacher_id, s.session_token,
              s.started_at, s.expires_at, s.status, s.created_at,
              COUNT(ar.id) AS attendance_count
       FROM attendance_sessions s
       LEFT JOIN attendance_records ar ON ar.session_id = s.id
       WHERE s.course_id = ? AND s.status <> 'deleted'
       GROUP BY s.id, s.course_id, s.teacher_id, s.session_token,
                s.started_at, s.expires_at, s.status, s.created_at
       ORDER BY s.created_at DESC`,
      [courseId]
    );
  },

  async listActiveSessionsForStudent(studentId) {
    return query(
      `SELECT s.id, s.course_id, s.session_token, s.started_at, s.expires_at, s.status,
              c.course_name, c.course_code
       FROM attendance_sessions s
       INNER JOIN enrollments e ON e.course_id = s.course_id
       INNER JOIN courses c ON c.id = s.course_id
       WHERE e.student_id = ? AND s.status = 'active' AND s.expires_at > NOW()
       ORDER BY s.expires_at ASC`,
      [studentId]
    );
  },

  async hasAttendance(sessionId, studentId) {
    const rows = await query(
      `SELECT id
       FROM attendance_records
       WHERE session_id = ? AND student_id = ?
       LIMIT 1`,
      [sessionId, studentId]
    );

    return Boolean(rows[0]);
  },

  async markAttendance({ sessionId, courseId, studentId, markedBy }) {
    const result = await query(
      `INSERT INTO attendance_records (session_id, course_id, student_id, marked_by, marked_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [sessionId, courseId, studentId, markedBy]
    );

    const rows = await query(
      `SELECT ar.id, ar.session_id, ar.course_id, ar.student_id, ar.marked_by, ar.marked_at,
              c.course_name, c.course_code, u.full_name AS student_name
       FROM attendance_records ar
       INNER JOIN courses c ON c.id = ar.course_id
       INNER JOIN users u ON u.id = ar.student_id
       WHERE ar.id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return rows[0] || null;
  },

  async deleteSession(sessionId, teacherId) {
    const result = await query(
      `UPDATE attendance_sessions
       SET status = 'deleted', updated_at = NOW()
       WHERE id = ? AND teacher_id = ? AND status <> 'deleted'`,
      [sessionId, teacherId]
    );

    return result.affectedRows > 0;
  },

  async expireOverdueSessions() {
    const expiredCandidates = await query(
      `SELECT id, course_id, teacher_id
       FROM attendance_sessions
       WHERE status = 'active' AND expires_at <= NOW()`
    );

    if (expiredCandidates.length === 0) {
      return [];
    }

    await query(
      `UPDATE attendance_sessions
       SET status = 'expired', updated_at = NOW()
       WHERE status = 'active' AND expires_at <= NOW()`
    );

    return expiredCandidates;
  },

  async getStudentHistory(studentId) {
    return query(
      `SELECT ar.id, ar.session_id, ar.course_id, ar.marked_by, ar.marked_at,
              c.course_name, c.course_code,
              s.started_at, s.expires_at
       FROM attendance_records ar
       INNER JOIN attendance_sessions s ON s.id = ar.session_id
       INNER JOIN courses c ON c.id = ar.course_id
       WHERE ar.student_id = ?
       ORDER BY ar.marked_at DESC`,
      [studentId]
    );
  },

  async getCourseAttendanceRecords(courseId) {
    return query(
      `SELECT ar.id, ar.session_id, ar.course_id, ar.student_id, ar.marked_by, ar.marked_at,
              u.full_name AS student_name, u.email AS student_email
       FROM attendance_records ar
       INNER JOIN users u ON u.id = ar.student_id
       WHERE ar.course_id = ?
       ORDER BY ar.marked_at DESC`,
      [courseId]
    );
  },

  async countTotalSessionsForStudent(studentId) {
    const rows = await query(
      `SELECT COUNT(s.id) AS total
       FROM attendance_sessions s
       INNER JOIN enrollments e ON e.course_id = s.course_id
       WHERE e.student_id = ? AND s.status <> 'deleted'`,
      [studentId]
    );

    return Number(rows[0]?.total || 0);
  },

  async countAttendedSessionsForStudent(studentId) {
    const rows = await query(
      `SELECT COUNT(*) AS total
       FROM attendance_records
       WHERE student_id = ?`,
      [studentId]
    );

    return Number(rows[0]?.total || 0);
  }
};
