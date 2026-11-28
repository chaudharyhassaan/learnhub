const Course = require('../models/Course');
const { fail, ownedCourse, requireEnrollment } = require('./dashboardAccess');
const { requireVisibleCourse } = require('./courseVisibility');

// Validate both the resource and its current course access.
async function manage(model, id, user, label) {
  const record = await model.findById(id);
  if (!record) fail(404, label + ' not found.');
  await ownedCourse(user, record.course);
  return record;
}

async function enrolledCourse(student, courseId) {
  const course = await Course.findById(courseId).lean();
  requireVisibleCourse(course);
  await requireEnrollment(courseId, student);
  return course;
}

module.exports = { manage, enrolledCourse };
