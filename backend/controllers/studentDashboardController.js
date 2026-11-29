const { Types } = require('mongoose');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const DailyActivity = require('../models/DailyActivity');
const Review = require('../models/Review');
const Group = require('../models/Group');
const Wishlist = require('../models/Wishlist');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const asyncHandler = require('../utils/asyncHandler');
const courseMetrics = require('../utils/courseMetrics');
const { catalogue } = require('../utils/catalogue');
const { published } = require('../utils/courseVisibility');
const { fail } = require('../utils/dashboardAccess');
const { quizScores, leaderboard } = require('../utils/studentScores');
const studentUpcoming = require('../utils/studentUpcoming');
const { dayKey, startOfDay } = require('../utils/locale');

const populatedCourse = { path: 'course', match: published, populate: { path: 'instructor', select: 'name headline' } };

async function enrollmentsFor(student) {
  const rows = await Enrollment.find({ student }).sort({ lastAccessedAt: -1, createdAt: -1 })
    .populate(populatedCourse).lean();
  return rows.filter(row => row.course);
}

function activityWindow(period) {
  if (period === 'all') return {};
  const now = new Date();
  const first = startOfDay(now, period === 'month' ? 29 : 6);
  return { day: { $gte: dayKey(first), $lte: dayKey(now) } };
}

function hasCertificate(row) {
  return row.progress === 100 && row.certificateCode && row.course.hasCertificate !== false;
}

function buildBadges({ enrollments, lessons, completed, reviewed, best, duration }) {
  const stats = [
    ['first_steps', 'First steps', 'Enroll in your first course.', enrollments > 0],
    ['on_a_roll', 'On a roll', 'Complete five lessons.', lessons >= 5],
    ['finisher', 'Finisher', 'Complete one course.', completed >= 1],
    ['scholar', 'Scholar', 'Complete three courses.', completed >= 3],
    ['reviewer', 'Reviewer', 'Review a course.', reviewed],
    ['quiz_ace', 'Quiz ace', 'Score 90 or higher in a quiz.', best >= 90],
    ['dedicated', 'Dedicated', 'Spend ten hours learning.', duration >= 36000],
  ];
  return stats.map(([key, title, description, earned]) => ({ key, title, description, earned }));
}

// Read only the current student's enrollment records and group memberships.
const overview = asyncHandler(async (req, res) => {
  const student = new Types.ObjectId(req.user.id);
  const rows = await enrollmentsFor(student);
  const courseIds = rows.map(row => row.course._id);
  const [activity, scores, reviewed, groups, leaders, cards] = await Promise.all([
    DailyActivity.aggregate([{ $match: { student, course: { $in: courseIds }, ...activityWindow(req.query.period || 'all') } },
      { $group: { _id: null, seconds: { $sum: '$seconds' } } }]),
    quizScores(student, courseIds),
    Review.exists({ student, course: { $in: courseIds } }),
    Group.find({ members: student, course: { $in: courseIds } }).populate('course', 'title').populate('members', 'name').lean(),
    leaderboard(rows.find(row => row.lastAccessedAt)?.course ?? rows[0]?.course, student),
    courseMetrics(rows.slice(0, 3).map(row => row.course), req.user),
  ]);
  const completed = rows.filter(row => row.progress === 100).length;
  const lessons = rows.reduce((count, row) => count + row.completedLessons.length, 0);
  const points = lessons * 10 + completed * 100 + scores.reduce((sum, row) => sum + row.score, 0);
  const badges = buildBadges({
    enrollments: rows.length, lessons, completed, reviewed: Boolean(reviewed),
    best: scores.reduce((best, row) => Math.max(best, row.score), 0),
    duration: rows.reduce((sum, row) => sum + (row.totalSeconds ?? 0), 0),
  });
  res.json({
    stats: { inProgress: rows.filter(row => row.progress < 100).length, completed,
      learningSeconds: activity[0]?.seconds ?? 0, certificates: rows.filter(hasCertificate).length },
    achievements: { badges, points, leaderboard: leaders },
    courses: cards.map((course, index) => ({ ...course, progress: rows[index].progress })),
    groups: groups.slice(0, 4),
    upcoming: await studentUpcoming(courseIds, groups.map(group => group._id)),
  });
});

const tracking = asyncHandler(async (req, res) => {
  const student = new Types.ObjectId(req.user.id);
  const rows = await enrollmentsFor(student);
  const courseIds = rows.map(row => row.course._id);
  const [scores, assignments] = await Promise.all([
    quizScores(student, courseIds),
    Assignment.find({ course: { $in: courseIds } }).select('_id course').lean(),
  ]);
  const submitted = await Submission.distinct('assignment', { student, assignment: { $in: assignments.map(item => item._id) } });
  const submittedIds = new Set(submitted.map(String));
  res.json({ courses: rows.map(row => {
    const id = String(row.course._id);
    const marks = scores.filter(score => score.course === id);
    const tasks = assignments.filter(item => String(item.course) === id);
    return {
      course: row.course, progress: row.progress, totalSeconds: row.totalSeconds ?? 0,
      quizAverage: marks.length ? Math.round(marks.reduce((sum, mark) => sum + mark.score, 0) / marks.length) : 0,
      assignmentsSubmitted: tasks.filter(task => submittedIds.has(String(task._id))).length,
      assignmentsTotal: tasks.length, lastAccessedAt: row.lastAccessedAt ?? null,
    };
  }) });
});

const browse = asyncHandler(async (req, res) => {
  if (req.user && req.user.role !== 'student') fail(403, 'This browse view is for students and visitors.');
  const student = req.user?.id;
  const [enrolled, wished] = student ? await Promise.all([
    Enrollment.distinct('course', { student }), Wishlist.distinct('course', { student }),
  ]) : [[], []];
  const categories = await Course.distinct('category', { _id: { $in: [...enrolled, ...wished] }, ...published });
  const eligible = { ...published, _id: { $nin: enrolled } };
  const recommendations = categories.length
    ? (await catalogue({ ...eligible, category: { $in: categories } }, { sort: 'rating' }, 1, 8)).courses
    : [];
  if (recommendations.length < 8) {
    const rest = await catalogue({ ...published, _id: { $nin: [...enrolled, ...recommendations.map(course => course._id)] } },
      { sort: 'newest' }, 1, 8 - recommendations.length);
    recommendations.push(...rest.courses);
  }
  const { courses: best } = await catalogue(published, { sort: 'students' }, 1, 8);
  const cards = await courseMetrics([...recommendations, ...best], req.user);
  res.json({ recommended: cards.slice(0, recommendations.length), bestSellers: cards.slice(recommendations.length) });
});

function certificateDetails(user, row) {
  return {
    studentName: user.name, courseTitle: row.course.title, instructorName: row.course.instructor?.name || '',
    completedAt: row.completedAt, certificateCode: row.certificateCode,
  };
}

const certificates = asyncHandler(async (req, res) => {
  const rows = await enrollmentsFor(req.user.id);
  res.json({ certificates: rows.filter(hasCertificate).map(row => ({
    courseId: row.course._id, ...certificateDetails(req.user, row),
  })) });
});

const certificate = asyncHandler(async (req, res) => {
  const row = await Enrollment.findOne({ student: req.user.id, course: req.params.courseId, progress: 100 })
    .populate(populatedCourse).lean();
  if (!row?.course || !hasCertificate(row)) fail(404, 'Certificate not found.');
  res.json(certificateDetails(req.user, row));
});

module.exports = { overview, tracking, browse, certificates, certificate };
