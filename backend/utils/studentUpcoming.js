const Quiz = require('../models/Quiz');
const Assignment = require('../models/Assignment');
const Event = require('../models/Event');

// Merge the earliest upcoming items from each content type.
module.exports = async function studentUpcoming(courseIds, groupIds) {
  const now = new Date();
  const upcoming = { course: { $in: courseIds }, dueAt: { $gte: now } };
  const [assignments, quizzes, events] = await Promise.all([
    Assignment.find(upcoming).sort({ dueAt: 1 }).limit(3).populate('course', 'title').lean(),
    Quiz.find(upcoming).select('course title dueAt').sort({ dueAt: 1 }).limit(3).populate('course', 'title').lean(),
    Event.find({ course: { $in: courseIds }, startsAt: { $gte: now }, $or: [{ group: null }, { group: { $in: groupIds } }] })
      .sort({ startsAt: 1 }).limit(3).populate('course', 'title').lean(),
  ]);
  function describe(item, type, dueAt, link) {
    return { type, title: item.title, courseTitle: item.course?.title || '', dueAt, link };
  }
  return [
    ...assignments.map(item => describe(item, 'assignment', item.dueAt, '/dashboard/student/assignments')),
    ...quizzes.map(item => describe(item, 'quiz', item.dueAt, '/dashboard/student/assignments?tab=quizzes')),
    ...events.map(item => describe(item, 'event', item.startsAt, '/dashboard/schedule')),
  ].sort((first, second) => first.dueAt - second.dueAt).slice(0, 3);
};
