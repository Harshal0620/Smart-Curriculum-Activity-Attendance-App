import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Layout from "../components/Layout";
import { getSocket } from "../sockets/socket";

const AttendancePage = () => {
  const { user } = useAuth();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [sessions, setSessions] = useState([]);
  const [records, setRecords] = useState([]);
  const [qrPreview, setQrPreview] = useState(null);
  const [manualForm, setManualForm] = useState({ sessionId: "", studentId: "" });

  const [activeSessions, setActiveSessions] = useState([]);
  const [history, setHistory] = useState([]);
  const [historySummary, setHistorySummary] = useState(null);
  const [manualQrData, setManualQrData] = useState("");

  const [scannerActive, setScannerActive] = useState(false);
  const scannerRef = useRef(null);

  const loadTeacherBase = async () => {
    const coursesRes = await api.get("/courses");
    const teacherCourses = coursesRes.data.data || [];
    setCourses(teacherCourses);

    if (teacherCourses.length > 0) {
      const courseId = selectedCourseId || String(teacherCourses[0].id);
      setSelectedCourseId(courseId);
      await Promise.all([loadTeacherSessions(courseId), loadTeacherRecords(courseId)]);
    } else {
      setSessions([]);
      setRecords([]);
    }
  };

  const loadTeacherSessions = async (courseId) => {
    if (!courseId) {
      setSessions([]);
      return;
    }

    const sessionsRes = await api.get(`/attendance/sessions/course/${courseId}`);
    setSessions(sessionsRes.data.data || []);
  };

  const loadTeacherRecords = async (courseId) => {
    if (!courseId) {
      setRecords([]);
      return;
    }

    const recordsRes = await api.get(`/attendance/records/course/${courseId}`);
    setRecords(recordsRes.data.data || []);
  };

  const loadStudentData = async () => {
    const [activeRes, historyRes] = await Promise.all([
      api.get("/attendance/sessions/active/me"),
      api.get("/attendance/history/me")
    ]);

    setActiveSessions(activeRes.data.data || []);
    setHistory(historyRes.data.data?.history || []);
    setHistorySummary(historyRes.data.data?.summary || null);
  };

  const loadPageData = async () => {
    try {
      setError("");

      if (user.role === "teacher") {
        await loadTeacherBase();
      } else {
        await loadStudentData();
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load attendance data");
    }
  };

  useEffect(() => {
    loadPageData();
  }, [user.role]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      return undefined;
    }

    const refresh = () => loadPageData();

    socket.on("attendance:session_created", refresh);
    socket.on("attendance:marked", refresh);
    socket.on("attendance:session_expired", refresh);

    if (selectedCourseId) {
      socket.emit("room:join_course", selectedCourseId);
    }

    return () => {
      socket.off("attendance:session_created", refresh);
      socket.off("attendance:marked", refresh);
      socket.off("attendance:session_expired", refresh);

      if (selectedCourseId) {
        socket.emit("room:leave_course", selectedCourseId);
      }
    };
  }, [selectedCourseId, user.role]);

  const createSession = async (event) => {
    event.preventDefault();

    try {
      const response = await api.post("/attendance/sessions", {
        courseId: Number(selectedCourseId),
        durationMinutes: Number(durationMinutes)
      });

      setQrPreview(response.data.data);
      setMessage("Attendance session created");
      setError("");
      await loadTeacherSessions(selectedCourseId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create session");
    }
  };

  const deleteSession = async (sessionId) => {
    try {
      await api.delete(`/attendance/sessions/${sessionId}`);
      setMessage("Session deleted");
      await loadTeacherSessions(selectedCourseId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete session");
    }
  };

  const markManualAttendance = async (event) => {
    event.preventDefault();

    try {
      await api.post(`/attendance/manual/${manualForm.sessionId}`, {
        studentId: Number(manualForm.studentId)
      });
      setManualForm({ sessionId: "", studentId: "" });
      setMessage("Manual attendance marked");
      await Promise.all([loadTeacherSessions(selectedCourseId), loadTeacherRecords(selectedCourseId)]);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to mark manual attendance");
    }
  };

  const stopScanner = async () => {
    if (!scannerRef.current) {
      return;
    }

    try {
      await scannerRef.current.stop();
      await scannerRef.current.clear();
    } catch (_error) {
      // Safe no-op if scanner was already stopped.
    } finally {
      scannerRef.current = null;
      setScannerActive(false);
    }
  };

  const submitQrData = async (qrData) => {
    try {
      await api.post("/attendance/scan", { qrData });
      setMessage("Attendance marked successfully");
      setError("");
      await loadStudentData();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to mark attendance");
    }
  };

  const startScanner = async () => {
    try {
      await stopScanner();
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || cameras.length === 0) {
        setError("No camera detected");
        return;
      }

      setScannerActive(true);

      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 260, height: 260 } },
        async (decodedText) => {
          await stopScanner();
          await submitQrData(decodedText);
        },
        () => {
          // Keep scanning, ignore decode errors.
        }
      );
    } catch (_error) {
      setScannerActive(false);
      setError("Unable to start camera scanner");
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const onCourseChange = async (event) => {
    const nextCourseId = event.target.value;
    setSelectedCourseId(nextCourseId);

    try {
      await Promise.all([loadTeacherSessions(nextCourseId), loadTeacherRecords(nextCourseId)]);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load selected course");
    }
  };

  return (
    <Layout title="Attendance">
      {error ? <p className="error-text">{error}</p> : null}
      {message ? <p className="success-text">{message}</p> : null}

      {user.role === "teacher" ? (
        <>
          <form className="panel form-grid" onSubmit={createSession}>
            <h3>Create Attendance Session</h3>
            <select value={selectedCourseId} onChange={onCourseChange} required>
              <option value="">Select Course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_code} - {course.course_name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={240}
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(event.target.value)}
              required
              placeholder="Duration in minutes"
            />
            <button className="btn btn-primary" type="submit" disabled={!selectedCourseId}>
              Generate QR Session
            </button>
          </form>

          {qrPreview ? (
            <div className="panel">
              <h3>Latest QR Session</h3>
              <p>
                Session ID: <strong>{qrPreview.id}</strong>
              </p>
              <p>
                Expires: <strong>{new Date(qrPreview.expires_at).toLocaleString()}</strong>
              </p>
              <img className="qr-image" src={qrPreview.qrCodeDataUrl} alt="Attendance QR" />
            </div>
          ) : null}

          <div className="panel">
            <h3>Attendance Sessions</h3>
            {sessions.length ? (
              <ul className="simple-list">
                {sessions.map((session) => (
                  <li key={session.id}>
                    <strong>Session #{session.id}</strong> ({session.status}) - {session.attendance_count} marked
                    <button className="btn btn-danger" onClick={() => deleteSession(session.id)}>
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No sessions created yet.</p>
            )}
          </div>

          <form className="panel form-grid" onSubmit={markManualAttendance}>
            <h3>Manual Attendance</h3>
            <input
              type="number"
              placeholder="Session ID"
              value={manualForm.sessionId}
              onChange={(event) => setManualForm((prev) => ({ ...prev, sessionId: event.target.value }))}
              required
            />
            <input
              type="number"
              placeholder="Student ID"
              value={manualForm.studentId}
              onChange={(event) => setManualForm((prev) => ({ ...prev, studentId: event.target.value }))}
              required
            />
            <button className="btn btn-primary" type="submit">
              Mark Manually
            </button>
          </form>

          <div className="panel">
            <h3>Attendance Records</h3>
            {records.length ? (
              <ul className="simple-list">
                {records.map((record) => (
                  <li key={record.id}>
                    #{record.session_id} - {record.student_name} ({record.marked_by}) at {" "}
                    {new Date(record.marked_at).toLocaleString()}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No records yet.</p>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="panel">
            <h3>Scan QR Attendance</h3>
            <div className="scan-controls">
              {!scannerActive ? (
                <button className="btn btn-primary" onClick={startScanner}>
                  Start Camera Scan
                </button>
              ) : (
                <button className="btn btn-secondary" onClick={stopScanner}>
                  Stop Scanner
                </button>
              )}
            </div>
            <div id="qr-reader" className="qr-reader" />
            <div className="manual-qr-row">
              <input
                value={manualQrData}
                onChange={(event) => setManualQrData(event.target.value)}
                placeholder="Paste QR payload/session token"
              />
              <button
                className="btn btn-secondary"
                onClick={() => {
                  if (manualQrData.trim()) {
                    submitQrData(manualQrData.trim());
                    setManualQrData("");
                  }
                }}
              >
                Submit Manually
              </button>
            </div>
          </div>

          <div className="panel">
            <h3>Active Sessions</h3>
            {activeSessions.length ? (
              <ul className="simple-list">
                {activeSessions.map((session) => (
                  <li key={session.id}>
                    {session.course_code} - expires {new Date(session.expires_at).toLocaleString()}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No active sessions for your enrolled courses.</p>
            )}
          </div>

          <div className="panel">
            <h3>Attendance History</h3>
            <p className="muted">
              Total: {historySummary?.totalSessions || 0} | Attended: {historySummary?.attendedSessions || 0} | Rate:{" "}
              {historySummary?.attendancePercentage || 0}%
            </p>
            {history.length ? (
              <ul className="simple-list">
                {history.map((item) => (
                  <li key={item.id}>
                    {item.course_code} - {new Date(item.marked_at).toLocaleString()} ({item.marked_by})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No attendance marked yet.</p>
            )}
          </div>
        </>
      )}
    </Layout>
  );
};

export default AttendancePage;
