import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import { getSocket } from "../sockets/socket";

const StudentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const loadStats = async () => {
    try {
      const response = await api.get("/dashboard/student");
      setStats(response.data.data);
      setError("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load dashboard");
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      return undefined;
    }

    const onStatsUpdate = (payload) => {
      if (payload?.scope === "student" && Number(payload.studentId) === Number(user.id)) {
        loadStats();
      }
    };

    socket.on("dashboard:stats_updated", onStatsUpdate);

    return () => {
      socket.off("dashboard:stats_updated", onStatsUpdate);
    };
  }, [user.id]);

  return (
    <Layout title="Student Dashboard">
      {error ? <p className="error-text">{error}</p> : null}

      <div className="stats-grid">
        <StatCard title="Enrolled Courses" value={stats?.enrolledCourses ?? "-"} />
        <StatCard title="Attendance" value={`${stats?.attendanceRate ?? 0}%`} />
        <StatCard title="Submitted Activities" value={stats?.submittedActivities ?? "-"} />
        <StatCard title="Pending Activities" value={stats?.pendingActivities ?? "-"} />
      </div>

      <div className="panel">
        <h3>Recent Attendance</h3>
        {stats?.recentAttendance?.length ? (
          <ul className="simple-list">
            {stats.recentAttendance.map((item) => (
              <li key={item.id}>
                <strong>{item.course_code}</strong> - {new Date(item.marked_at).toLocaleString()}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No attendance records yet.</p>
        )}
      </div>
    </Layout>
  );
};

export default StudentDashboard;
