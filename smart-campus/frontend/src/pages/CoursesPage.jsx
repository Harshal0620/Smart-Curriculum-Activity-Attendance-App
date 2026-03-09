import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Layout from "../components/Layout";
import CourseCard from "../components/CourseCard";
import { getSocket } from "../sockets/socket";

const defaultCourseForm = {
  courseName: "",
  courseCode: "",
  description: ""
};

const CoursesPage = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState(new Set());
  const [courseForm, setCourseForm] = useState(defaultCourseForm);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const title = useMemo(() => (user.role === "teacher" ? "My Courses" : "Available Courses"), [user.role]);

  const loadCourses = async () => {
    try {
      if (user.role === "teacher") {
        const response = await api.get("/courses");
        setCourses(response.data.data || []);
      } else {
        const [allCoursesRes, enrolledRes] = await Promise.all([
          api.get("/courses"),
          api.get("/courses/enrolled/me")
        ]);

        const allCourses = allCoursesRes.data.data || [];
        const enrolled = enrolledRes.data.data || [];

        setCourses(allCourses);
        setEnrolledCourseIds(new Set(enrolled.map((course) => Number(course.id))));
      }

      setError("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load courses");
    }
  };

  const loadStudents = async (courseId) => {
    try {
      const response = await api.get(`/courses/${courseId}/students`);
      setStudents(response.data.data || []);
      setSelectedCourse(courseId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load students");
    }
  };

  useEffect(() => {
    loadCourses();
  }, [user.role]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      return undefined;
    }

    const onEnrollment = () => loadCourses();

    socket.on("enrollment:created", onEnrollment);

    return () => {
      socket.off("enrollment:created", onEnrollment);
    };
  }, []);

  const onCourseFormChange = (event) => {
    const { name, value } = event.target;
    setCourseForm((prev) => ({ ...prev, [name]: value }));
  };

  const createCourse = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await api.post("/courses", courseForm);
      setCourseForm(defaultCourseForm);
      setMessage("Course created successfully");
      await loadCourses();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create course");
    } finally {
      setLoading(false);
    }
  };

  const enroll = async (course) => {
    try {
      await api.post(`/enrollments/${course.id}`);
      setMessage(`Enrolled in ${course.course_code}`);
      await loadCourses();
    } catch (err) {
      setError(err?.response?.data?.message || "Enrollment failed");
    }
  };

  return (
    <Layout title={title}>
      {error ? <p className="error-text">{error}</p> : null}
      {message ? <p className="success-text">{message}</p> : null}

      {user.role === "teacher" ? (
        <form className="panel form-grid" onSubmit={createCourse}>
          <h3>Create Course</h3>
          <input
            name="courseName"
            value={courseForm.courseName}
            onChange={onCourseFormChange}
            placeholder="Course Name"
            required
          />
          <input
            name="courseCode"
            value={courseForm.courseCode}
            onChange={onCourseFormChange}
            placeholder="Course Code"
            required
          />
          <textarea
            name="description"
            value={courseForm.description}
            onChange={onCourseFormChange}
            placeholder="Description"
            required
            rows={3}
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Course"}
          </button>
        </form>
      ) : null}

      <div className="cards-grid">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            actionLabel={
              user.role === "teacher"
                ? "View Students"
                : enrolledCourseIds.has(Number(course.id))
                  ? "Enrolled"
                  : "Enroll"
            }
            disabled={user.role === "student" && enrolledCourseIds.has(Number(course.id))}
            onAction={user.role === "teacher" ? () => loadStudents(course.id) : enroll}
          />
        ))}
      </div>

      {user.role === "teacher" && selectedCourse ? (
        <div className="panel">
          <h3>Enrolled Students (Course ID: {selectedCourse})</h3>
          {students.length ? (
            <ul className="simple-list">
              {students.map((student) => (
                <li key={student.id}>
                  {student.full_name} - {student.email}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No students enrolled yet.</p>
          )}
        </div>
      ) : null}
    </Layout>
  );
};

export default CoursesPage;
