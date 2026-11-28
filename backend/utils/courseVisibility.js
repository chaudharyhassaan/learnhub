const { fail } = require('./dashboardAccess');

// Older courses without a status were public before drafts were added.
const published = { status: { $ne: 'draft' } };

function visibleCourses(user) {
  if (user?.role === 'admin') return {};
  if (user?.role === 'instructor') return { $or: [published, { instructor: user.id }] };
  return published;
}

function requireVisibleCourse(course, user) {
  if (!course || (course.status === 'draft' && user?.role !== 'admin' &&
      !(user?.role === 'instructor' && String(course.instructor?._id ?? course.instructor) === user.id))) {
    fail(404, 'Course not found');
  }
}

module.exports = { published, visibleCourses, requireVisibleCourse };
