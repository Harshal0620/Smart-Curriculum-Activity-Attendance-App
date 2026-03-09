import { query } from "../config/db.js";

export const DashboardModel = {
  async getTeacherStats(teacherId) {
    const [courseCountRow] = await query(
      `SELECT COUNT(*) AS total_courses
       FROM courses
       WHERE teacher_id = ?`,
      [teacherId]
    );

    const [sessionCountRow] = await query(
      `SELECT COUNT(*) AS total_sessions
       FROM attendance_sessions
       WHERE teacher_id = ? AND status <> 'deleted'`,
      [teacherId]
    );

    const [attendedRow] = await query(
      `SELECT COUNT(*) AS attended_records
       FROM attendance_records ar
       INNER JOIN courses c ON c.id = ar.course_id
       WHERE c.teacher_id = ?`,
      [teacherId]
    );

    const [possibleRow] = await query(
      `SELECT COALESCE(SUM(session_count * enrolled_count), 0) AS possible_records
       FROM (
          SELECT c.id,
                 (
                   SELECT COUNT(*)
                   FROM attendance_sessions s
                   WHERE s.course_id = c.id AND s.status <> 'deleted'
                 ) AS session_count,
                 (
                   SELECT COUNT(*)
                   FROM enrollments e
                   WHERE e.course_id = c.id
                 ) AS enrolled_count
          FROM courses c
          WHERE c.teacher_id = ?
       ) counts`,
      [teacherId]
    );

    const [activityCountRow] = await query(
      `SELECT COUNT(*) AS total_activities
       FROM activities
       WHERE teacher_id = ?`,
      [teacherId]
    );

    const [submissionCountRow] = await query(
      `SELECT COUNT(*) AS total_submissions
       FROM submissions s
       INNER JOIN activities a ON a.id = s.activity_id
       WHERE a.teacher_id = ?`,
      [teacherId]
    );

    const [recentActivity] = await query(
      `SELECT a.id, a.title, a.course_id, c.course_code, a.created_at
       FROM activities a
       INNER JOIN courses c ON c.id = a.course_id
       WHERE a.teacher_id = ?
       ORDER BY a.created_at DESC
       LIMIT 5`,
      [teacherId]
    );

    const attended = Number(attendedRow?.attended_records || 0);
    const possible = Number(possibleRow?.possible_records || 0);
    const attendanceRate = possible === 0 ? 0 : Number(((attended / possible) * 100).toFixed(2));

    return {
      totalCourses: Number(courseCountRow?.total_courses || 0),
      totalSessions: Number(sessionCountRow?.total_sessions || 0),
      attendanceRate,
      totalActivities: Number(activityCountRow?.total_activities || 0),
      totalSubmissions: Number(submissionCountRow?.total_submissions || 0),
      recentActivity
    };
  },

  async getStudentStats(studentId) {
    const [enrolledCoursesRow] = await query(
      `SELECT COUNT(*) AS enrolled_courses
       FROM enrollments
       WHERE student_id = ?`,
      [studentId]
    );

    const [totalSessionsRow] = await query(
      `SELECT COUNT(*) AS total_sessions
       FROM attendance_sessions s
       INNER JOIN enrollments e ON e.course_id = s.course_id
       WHERE e.student_id = ? AND s.status <> 'deleted'`,
      [studentId]
    );

    const [attendedSessionsRow] = await query(
      `SELECT COUNT(*) AS attended_sessions
       FROM attendance_records
       WHERE student_id = ?`,
      [studentId]
    );

    const [submittedRow] = await query(
      `SELECT COUNT(*) AS submitted_activities
       FROM submissions
       WHERE student_id = ?`,
      [studentId]
    );

    const [pendingRow] = await query(
      `SELECT COUNT(*) AS pending_activities
       FROM activities a
       INNER JOIN enrollments e ON e.course_id = a.course_id
       LEFT JOIN submissions s ON s.activity_id = a.id AND s.student_id = ?
       WHERE e.student_id = ?
         AND s.id IS NULL
         AND a.due_date >= NOW()`,
      [studentId, studentId]
    );

    const [recentAttendance] = await query(
      `SELECT ar.id, ar.marked_at, c.course_code, c.course_name
       FROM attendance_records ar
       INNER JOIN courses c ON c.id = ar.course_id
       WHERE ar.student_id = ?
       ORDER BY ar.marked_at DESC
       LIMIT 5`,
      [studentId]
    );

    const attended = Number(attendedSessionsRow?.attended_sessions || 0);
    const totalSessions = Number(totalSessionsRow?.total_sessions || 0);
    const attendanceRate = totalSessions === 0 ? 0 : Number(((attended / totalSessions) * 100).toFixed(2));

    return {
      enrolledCourses: Number(enrolledCoursesRow?.enrolled_courses || 0),
      totalSessions,
      attendedSessions: attended,
      attendanceRate,
      submittedActivities: Number(submittedRow?.submitted_activities || 0),
      pendingActivities: Number(pendingRow?.pending_activities || 0),
      recentAttendance
    };
  }
};
