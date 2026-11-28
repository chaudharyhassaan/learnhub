const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const { published } = require('./courseVisibility');

// A course moved to draft is hidden even from its previous students.
module.exports = async function publishedEnrollments(student) {
  const ids = await Enrollment.distinct('course', { student });
  return Course.distinct('_id', { _id: { $in: ids }, ...published });
};
