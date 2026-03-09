import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import { getSocket } from "../sockets/socket";

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const loadStats = async () => {
    try {
      const response = await api.get("/dashboard/teacher");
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
      if (payload?.scope === "teacher" && Number(payload.teacherId) === Number(user.id)) {
        loadStats();
      }
    };

    socket.on("dashboard:stats_updated", onStatsUpdate);

    return () => {
      socket.off("dashboard:stats_updated", onStatsUpdate);
    };
  }, [user.id]);

  return (
    <Layout title="Teacher Dashboard">
      {error ? <p className="error-text">{error}</p> : null}

      <div className="stats-grid">
        <StatCard title="Total Courses" value={stats?.totalCourses ?? "-"} />
        <StatCard title="Attendance Sessions" value={stats?.totalSessions ?? "-"} />
        <StatCard title="Attendance Rate" value={`${stats?.attendanceRate ?? 0}%`} />
        <StatCard title="Submissions" value={stats?.totalSubmissions ?? "-"} />
      </div>

      <div className="panel">
        <h3>Recent Activities</h3>
        {stats?.recentActivity?.length ? (
          <ul className="simple-list">
            {stats.recentActivity.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong> ({item.course_code})
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No activities yet.</p>
        )}
      </div>
    </Layout>
  );
};

export default TeacherDashboard;
