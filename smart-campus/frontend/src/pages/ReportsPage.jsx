import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";

const ReportsPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [details, setDetails] = useState([]);
  const [error, setError] = useState("");

  const loadTeacherReports = async () => {
    const [statsRes, coursesRes] = await Promise.all([
      api.get("/dashboard/teacher"),
      api.get("/courses")
    ]);

    setStats(statsRes.data.data);
    setDetails(coursesRes.data.data || []);
  };

  const loadStudentReports = async () => {
    const [statsRes, historyRes] = await Promise.all([
      api.get("/dashboard/student"),
      api.get("/attendance/history/me")
    ]);

    setStats(statsRes.data.data);
    setDetails(historyRes.data.data?.history || []);
  };

  const loadData = async () => {
    try {
      setError("");
      if (user.role === "teacher") {
        await loadTeacherReports();
      } else {
        await loadStudentReports();
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load reports");
    }
  };

  useEffect(() => {
    loadData();
  }, [user.role]);

  return (
    <Layout title="Reports">
      {error ? <p className="error-text">{error}</p> : null}

      {user.role === "teacher" ? (
        <>
          <div className="stats-grid">
            <StatCard title="Total Courses" value={stats?.totalCourses ?? 0} />
            <StatCard title="Total Sessions" value={stats?.totalSessions ?? 0} />
            <StatCard title="Attendance Rate" value={`${stats?.attendanceRate ?? 0}%`} />
            <StatCard title="Submissions" value={stats?.totalSubmissions ?? 0} />
          </div>

          <div className="panel">
            <h3>Course Summary</h3>
            {details.length ? (
              <ul className="simple-list">
                {details.map((course) => (
                  <li key={course.id}>
                    {course.course_code} - {course.course_name} | Enrolled: {course.enrolled_count}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No courses found.</p>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard title="Enrolled Courses" value={stats?.enrolledCourses ?? 0} />
            <StatCard title="Attendance Rate" value={`${stats?.attendanceRate ?? 0}%`} />
            <StatCard title="Submitted" value={stats?.submittedActivities ?? 0} />
            <StatCard title="Pending" value={stats?.pendingActivities ?? 0} />
          </div>

          <div className="panel">
            <h3>Attendance Timeline</h3>
            {details.length ? (
              <ul className="simple-list">
                {details.map((item) => (
                  <li key={item.id}>
                    {item.course_code} - {new Date(item.marked_at).toLocaleString()} ({item.marked_by})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No attendance history available.</p>
            )}
          </div>
        </>
      )}
    </Layout>
  );
};

export default ReportsPage;
