import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Layout from "../components/Layout";
import { getSocket } from "../sockets/socket";

const defaultActivityForm = {
  title: "",
  description: "",
  dueDate: "",
  maxMarks: 100
};

const ActivitiesPage = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [activities, setActivities] = useState([]);
  const [activityForm, setActivityForm] = useState(defaultActivityForm);
  const [submissionsByActivity, setSubmissionsByActivity] = useState({});
  const [scoreDrafts, setScoreDrafts] = useState({});
  const [submissionDrafts, setSubmissionDrafts] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadTeacherData = async () => {
    const coursesRes = await api.get("/courses");
    const teacherCourses = coursesRes.data.data || [];
    setCourses(teacherCourses);

    if (teacherCourses.length > 0) {
      const courseId = selectedCourseId || String(teacherCourses[0].id);
      setSelectedCourseId(courseId);
      await loadActivitiesByCourse(courseId);
    } else {
      setActivities([]);
    }
  };

  const loadActivitiesByCourse = async (courseId) => {
    if (!courseId) {
      setActivities([]);
      return;
    }

    const response = await api.get(`/activities/course/${courseId}`);
    setActivities(response.data.data || []);
  };

  const loadStudentActivities = async () => {
    const response = await api.get("/activities/enrolled/me");
    setActivities(response.data.data || []);
  };

  const loadPageData = async () => {
    try {
      if (user.role === "teacher") {
        await loadTeacherData();
      } else {
        await loadStudentActivities();
      }
      setError("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load activities");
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

    socket.on("activity:created", refresh);
    socket.on("submission:created", refresh);

    return () => {
      socket.off("activity:created", refresh);
      socket.off("submission:created", refresh);
    };
  }, [user.role, selectedCourseId]);

  const onActivityFormChange = (event) => {
    const { name, value } = event.target;
    setActivityForm((prev) => ({ ...prev, [name]: value }));
  };

  const createActivity = async (event) => {
    event.preventDefault();

    try {
      await api.post("/activities", {
        courseId: Number(selectedCourseId),
        title: activityForm.title,
        description: activityForm.description,
        dueDate: new Date(activityForm.dueDate).toISOString(),
        maxMarks: Number(activityForm.maxMarks)
      });

      setActivityForm(defaultActivityForm);
      setMessage("Activity created");
      setError("");
      await loadActivitiesByCourse(selectedCourseId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create activity");
    }
  };

  const loadSubmissions = async (activityId) => {
    try {
      const response = await api.get(`/activities/${activityId}/submissions`);
      setSubmissionsByActivity((prev) => ({
        ...prev,
        [activityId]: response.data.data || []
      }));
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load submissions");
    }
  };

  const saveScore = async (submissionId, activityId) => {
    const draft = scoreDrafts[submissionId] || { score: 0, feedback: "" };

    try {
      await api.patch(`/activities/submissions/${submissionId}/score`, {
        score: Number(draft.score),
        feedback: draft.feedback || ""
      });
      setMessage("Score updated");
      await loadSubmissions(activityId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save score");
    }
  };

  const submitActivity = async (activityId) => {
    const content = submissionDrafts[activityId] || "";
    if (!content.trim()) {
      setError("Submission text cannot be empty");
      return;
    }

    try {
      await api.post(`/activities/${activityId}/submit`, {
        content
      });
      setSubmissionDrafts((prev) => ({ ...prev, [activityId]: "" }));
      setMessage("Activity submitted");
      await loadStudentActivities();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit activity");
    }
  };

  return (
    <Layout title="Activities">
      {error ? <p className="error-text">{error}</p> : null}
      {message ? <p className="success-text">{message}</p> : null}

      {user.role === "teacher" ? (
        <>
          <div className="panel form-grid">
            <h3>Select Course</h3>
            <select
              value={selectedCourseId}
              onChange={async (event) => {
                const courseId = event.target.value;
                setSelectedCourseId(courseId);
                await loadActivitiesByCourse(courseId);
              }}
            >
              <option value="">Select Course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_code} - {course.course_name}
                </option>
              ))}
            </select>
          </div>

          <form className="panel form-grid" onSubmit={createActivity}>
            <h3>Create Activity</h3>
            <input
              name="title"
              value={activityForm.title}
              onChange={onActivityFormChange}
              placeholder="Title"
              required
            />
            <textarea
              name="description"
              rows={3}
              value={activityForm.description}
              onChange={onActivityFormChange}
              placeholder="Description"
              required
            />
            <input
              type="datetime-local"
              name="dueDate"
              value={activityForm.dueDate}
              onChange={onActivityFormChange}
              required
            />
            <input
              type="number"
              min={1}
              name="maxMarks"
              value={activityForm.maxMarks}
              onChange={onActivityFormChange}
              required
            />
            <button className="btn btn-primary" type="submit" disabled={!selectedCourseId}>
              Create Activity
            </button>
          </form>

          <div className="panel">
            <h3>Course Activities</h3>
            {activities.length ? (
              <ul className="simple-list">
                {activities.map((activity) => (
                  <li key={activity.id} className="list-column-item">
                    <div>
                      <strong>{activity.title}</strong> | Due: {new Date(activity.due_date).toLocaleString()} | Max:{" "}
                      {activity.max_marks}
                    </div>
                    <div className="inline-actions">
                      <button className="btn btn-secondary" onClick={() => loadSubmissions(activity.id)}>
                        View Submissions ({activity.submission_count})
                      </button>
                    </div>

                    {submissionsByActivity[activity.id]?.length ? (
                      <ul className="simple-list">
                        {submissionsByActivity[activity.id].map((submission) => (
                          <li key={submission.id} className="list-column-item">
                            <div>
                              {submission.student_name} | Submitted: {new Date(submission.submitted_at).toLocaleString()}
                            </div>
                            <p>{submission.content}</p>
                            <div className="inline-fields">
                              <input
                                type="number"
                                min={0}
                                max={activity.max_marks}
                                placeholder="Score"
                                value={
                                  scoreDrafts[submission.id]?.score ??
                                  (typeof submission.score === "number" ? submission.score : "")
                                }
                                onChange={(event) =>
                                  setScoreDrafts((prev) => ({
                                    ...prev,
                                    [submission.id]: {
                                      ...(prev[submission.id] || {}),
                                      score: event.target.value
                                    }
                                  }))
                                }
                              />
                              <input
                                placeholder="Feedback"
                                value={scoreDrafts[submission.id]?.feedback ?? submission.feedback ?? ""}
                                onChange={(event) =>
                                  setScoreDrafts((prev) => ({
                                    ...prev,
                                    [submission.id]: {
                                      ...(prev[submission.id] || {}),
                                      feedback: event.target.value
                                    }
                                  }))
                                }
                              />
                              <button
                                className="btn btn-primary"
                                onClick={() => saveScore(submission.id, activity.id)}
                              >
                                Save Score
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No activities yet.</p>
            )}
          </div>
        </>
      ) : (
        <div className="panel">
          <h3>My Activities</h3>
          {activities.length ? (
            <ul className="simple-list">
              {activities.map((activity) => {
                const hasSubmitted = Boolean(activity.submission_id);
                const deadlinePassed = new Date(activity.due_date).getTime() < Date.now();

                return (
                  <li key={activity.id} className="list-column-item">
                    <div>
                      <strong>{activity.title}</strong> ({activity.course_code})
                    </div>
                    <p>{activity.description}</p>
                    <p className="muted">
                      Due: {new Date(activity.due_date).toLocaleString()} | Max: {activity.max_marks}
                    </p>
                    {hasSubmitted ? (
                      <p className="success-text">
                        Submitted {activity.submitted_at ? new Date(activity.submitted_at).toLocaleString() : ""}
                        {typeof activity.score === "number" ? ` | Score: ${activity.score}` : ""}
                      </p>
                    ) : (
                      <div className="form-grid">
                        <textarea
                          rows={3}
                          value={submissionDrafts[activity.id] || ""}
                          onChange={(event) =>
                            setSubmissionDrafts((prev) => ({
                              ...prev,
                              [activity.id]: event.target.value
                            }))
                          }
                          placeholder="Write your submission"
                          disabled={deadlinePassed}
                        />
                        <button
                          className="btn btn-primary"
                          disabled={deadlinePassed}
                          onClick={() => submitActivity(activity.id)}
                        >
                          {deadlinePassed ? "Deadline Passed" : "Submit Activity"}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">No activities assigned yet.</p>
          )}
        </div>
      )}
    </Layout>
  );
};

export default ActivitiesPage;
