const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const asyncHandler = require('../utils/asyncHandler');
const logAdminAction = require('../utils/audit');
const removeUnusedFile = require('../utils/sharedFiles');
const courseMetrics = require('../utils/courseMetrics');
const Review = require('../models/Review');
const Evaluation = require('../models/Evaluation');
const Event = require('../models/Event');
const Group = require('../models/Group');
const LearningPath = require('../models/LearningPath');
const { courseScope, ownedCourse, fail, auditAdmin } = require('../utils/dashboardAccess');
const { catalogue } = require('../utils/catalogue');
const { published, requireVisibleCourse } = require('../utils/courseVisibility');
const Section = require('../models/Section');
const Wishlist = require('../models/Wishlist');
const CartItem = require('../models/CartItem');
const DailyActivity = require('../models/DailyActivity');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');

// Why: a user search is plain text, so regex symbols must be escaped before
// they reach the database. Otherwise "c++" or "(" would break the query.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/courses (public)
const listCourses = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 12;
  const filter = { ...published };

  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.level) filter.level = req.query.level === 'Basic' ? { $in: ['Basic', null] } : req.query.level;
  const durations = { under5: { $lt: 5 }, '5to10': { $gte: 5, $lte: 10 }, over10: { $gt: 10 } };
  const prices = { free: 0, under25: { $gt: 0, $lt: 25 }, '25to50': { $gte: 25, $lte: 50 }, over50: { $gt: 50 } };
  if (req.query.duration === 'under5') {
    filter.$and = [{ $or: [{ durationHours: durations.under5 }, { durationHours: null }] }];
  } else if (req.query.duration) filter.durationHours = durations[req.query.duration];
  if (req.query.price) filter.price = prices[req.query.price];
  const { courses, total } = await catalogue(filter, req.query, page, limit);
  const coursesWithCounts = await courseMetrics(courses, req.user);

  return res.status(200).json({
    courses: coursesWithCounts,
    page,
    pages: Math.ceil(total / limit),
    total,
  });
});

// GET /api/courses/mine (instructor and admin)
const listMyCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find(courseScope(req.user))
    .populate('instructor', 'name headline')
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({ courses: await courseMetrics(courses, req.user) });
});

// GET /api/courses/:id (public)
const getCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('instructor', 'name headline')
    .lean();

  requireVisibleCourse(course, req.user);
  const [details] = await courseMetrics([course], req.user);
  return res.status(200).json({ course: details });
});

// POST /api/courses (instructor and admin)
const createCourse = asyncHandler(async (req, res) => {
  // Whitelisted fields only. The instructor always comes from the token,
  // so a client cannot create a course for somebody else.
  const course = await Course.create({
    title: String(req.body.title).trim(),
    description: String(req.body.description).trim(),
    category: req.body.category,
    price:
      req.body.price === undefined || req.body.price === ''
        ? 0
        : Number(req.body.price),
    thumbnail: req.body.thumbnail ? String(req.body.thumbnail).trim() : '',
    instructor: req.user.id,
    level: req.body.level,
    durationHours: req.body.durationHours,
    originalPrice: req.body.originalPrice,
    status: req.body.status,
    language: req.body.language,
    subtitles: req.body.subtitles,
    learningOutcomes: req.body.learningOutcomes,
    hasCertificate: req.body.hasCertificate,
  });

  // Populate before responding so the new course looks like the list items.
  await course.populate('instructor', 'name headline');

  return res.status(201).json({ course });
});

// PUT /api/courses/:id (owner or admin)
const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return res.status(404).json({ message: 'Course not found' });
  }

  // IDOR guard: an instructor may only change a course they own.
  const isOwner = String(course.instructor) === String(req.user.id);

  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only edit your own courses.' });
  }

  // Explicit whitelist. instructor is never read from the body.
  if (req.body.title !== undefined) {
    course.title = String(req.body.title).trim();
  }

  if (req.body.description !== undefined) {
    course.description = String(req.body.description).trim();
  }

  if (req.body.category !== undefined) {
    course.category = req.body.category;
  }

  if (req.body.price !== undefined && req.body.price !== '') {
    course.price = Number(req.body.price);
  }

  if (req.body.thumbnail !== undefined) {
    course.thumbnail = String(req.body.thumbnail).trim();
  }

  for (const field of ['level', 'durationHours', 'originalPrice', 'language', 'subtitles', 'learningOutcomes', 'hasCertificate']) {
    if (req.body[field] !== undefined) course[field] = req.body[field];
  }
  await course.save();
  await course.populate('instructor', 'name headline');

  return res.status(200).json({ course });
});

// A draft can be published once it has content ready to show.
const updateStatus = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req.user, req.params.id);
  if (req.body.status === 'published' && !await Lesson.exists({ course: course._id })) {
    fail(400, 'Add at least one lesson before publishing.');
  }
  const updated = await Course.findByIdAndUpdate(course._id, { status: req.body.status }, { new: true }).lean();
  await auditAdmin(req, 'update_course_status', 'Course', course._id, 'Updated course visibility.');
  res.json({ course: updated });
});

// DELETE /api/courses/:id (owner or admin)
const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return res.status(404).json({ message: 'Course not found' });
  }

  const isOwner = String(course.instructor) === String(req.user.id);

  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only delete your own courses.' });
  }

  // Cascade: remove lesson files first, then the records that point at the course.
  const related = { course: course._id };
  const [lessonFiles, assignmentIds, quizIds] = await Promise.all([
    Lesson.distinct('filePath', related), Assignment.distinct('_id', related), Quiz.distinct('_id', related),
  ]);
  const submissionFilter = { assignment: { $in: assignmentIds } };
  const submissionFiles = await Submission.distinct('filePath', submissionFilter);
  await Promise.all([
    Lesson.deleteMany(related), Submission.deleteMany(submissionFilter),
    QuizAttempt.deleteMany({ quiz: { $in: quizIds } }),
  ]);
  for (const name of new Set([...lessonFiles, ...submissionFiles])) await removeUnusedFile(name);
  await Enrollment.deleteMany({ course: course._id });
  await Promise.all([
    Section.deleteMany({ course: course._id }),
    DailyActivity.deleteMany(related),
    Assignment.deleteMany(related),
    Quiz.deleteMany(related),
    Wishlist.deleteMany({ course: course._id }),
    CartItem.deleteMany({ course: course._id }),
    Review.deleteMany({ course: course._id }),
    Evaluation.deleteMany({ course: course._id }),
    Event.deleteMany({ course: course._id }),
    Group.deleteMany({ course: course._id }),
    LearningPath.deleteMany({ courses: course._id, 'courses.2': { $exists: false } }),
  ]);
  await LearningPath.updateMany({ courses: course._id }, { $pull: { courses: course._id } });
  await course.deleteOne();

  // Only an admin acting on someone else's course is an admin action worth logging.
  if (req.user.role === 'admin' && !isOwner) {
    await logAdminAction(
      req,
      'delete_course',
      'Course',
      course._id,
      `Deleted course "${course.title}"`
    );
  }

  return res.status(200).json({ message: 'Course deleted' });
});

module.exports = {
  listCourses,
  listMyCourses,
  getCourse,
  createCourse,
  updateCourse,
  updateStatus,
  deleteCourse,
};
