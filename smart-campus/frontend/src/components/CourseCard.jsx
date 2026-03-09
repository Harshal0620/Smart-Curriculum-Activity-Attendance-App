const CourseCard = ({ course, actionLabel, onAction, disabled = false, children }) => {
  return (
    <article className="panel card">
      <div className="card-header-row">
        <div>
          <h3>{course.course_name}</h3>
          <p className="muted">{course.course_code}</p>
        </div>
        {actionLabel ? (
          <button className="btn btn-primary" disabled={disabled} onClick={() => onAction?.(course)}>
            {actionLabel}
          </button>
        ) : null}
      </div>
      <p>{course.description}</p>
      <p className="muted">Teacher: {course.teacher_name}</p>
      {typeof course.enrolled_count !== "undefined" ? (
        <p className="muted">Enrolled Students: {course.enrolled_count}</p>
      ) : null}
      {children}
    </article>
  );
};

export default CourseCard;
