const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Review = require('../models/Review');
const Wishlist = require('../models/Wishlist');
const CartItem = require('../models/CartItem');
const { countLookup, firstCount } = require('./catalogue');
const { published } = require('./courseVisibility');

const contentTypes = { lessons: 'lessonCount', sections: 'sectionCount', assignments: 'assignmentCount', quizzes: 'quizCount' };
const contentCounts = Object.entries(contentTypes);

// Use one set of aggregates for the cards, whichever page displays them.
async function courseMetrics(courses, user) {
  if (!courses.length) return courses;
  const ids = courses.map(course => course._id);
  const filter = { $match: { course: { $in: ids } } };
  const personal = user?.role === 'student' ? { course: { $in: ids }, student: user.id } : null;
  const [content, students, reviews, best, wishes, cart] = await Promise.all([
    Course.aggregate([
      { $match: { _id: { $in: ids } } },
      ...contentCounts.map(([collection]) => countLookup(collection, collection)),
      { $project: Object.fromEntries(contentCounts.map(([collection, key]) => [key, firstCount(collection)])) },
    ]),
    Enrollment.aggregate([filter, { $group: { _id: '$course', count: { $sum: 1 }, progress: { $avg: '$progress' } } }]),
    Review.aggregate([filter, { $group: { _id: '$course', count: { $sum: 1 }, average: { $avg: '$rating' } } }]),
    Course.aggregate([{ $match: published }, countLookup('enrollments', 'counts'),
      { $project: { students: firstCount('counts') } }, { $match: { students: { $gt: 0 } } },
      { $sort: { students: -1, _id: -1 } }, { $limit: 3 }]),
    personal ? Wishlist.distinct('course', personal) : [],
    personal ? CartItem.distinct('course', personal) : [],
  ]);
  const index = rows => new Map(rows.map(row => [String(row._id), row]));
  const counts = index(content);
  const studentCounts = index(students);
  const ratings = index(reviews);
  const bestIds = new Set(best.map(row => String(row._id)));
  const wished = new Set(wishes.map(String));
  const cartIds = new Set(cart.map(String));
  return courses.map(course => {
    const id = String(course._id);
    const studentCount = studentCounts.get(id)?.count ?? 0;
    const countsForCourse = counts.get(id);
    return {
      ...course, status: course.status ?? 'published', language: course.language ?? 'English',
      subtitles: course.subtitles ?? [], learningOutcomes: course.learningOutcomes ?? [], hasCertificate: course.hasCertificate ?? true,
      level: course.level ?? 'Basic', durationHours: course.durationHours ?? 0, originalPrice: course.originalPrice ?? 0,
      lessonCount: countsForCourse?.lessonCount ?? 0, sectionCount: countsForCourse?.sectionCount ?? 0,
      assignmentCount: countsForCourse?.assignmentCount ?? 0, quizCount: countsForCourse?.quizCount ?? 0,
      studentCount, enrolledCount: studentCount, isBestSeller: bestIds.has(id),
      completionRate: Math.round(studentCounts.get(id)?.progress ?? 0),
      ratingCount: ratings.get(id)?.count ?? 0, ratingAverage: Math.round((ratings.get(id)?.average ?? 0) * 10) / 10,
      ...(personal ? { wishlisted: wished.has(id), inCart: cartIds.has(id) } : {}),
    };
  });
}

module.exports = courseMetrics;
