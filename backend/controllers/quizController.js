const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Course = require('../models/Course');
const Section = require('../models/Section');
const asyncHandler = require('../utils/asyncHandler');
const { fail, ownedCourse, courseScope, auditAdmin } = require('../utils/dashboardAccess');
const { manage, enrolledCourse } = require('../utils/learningAccess');
const publishedEnrollments = require('../utils/publishedEnrollments');
const notify = require('../utils/notify');

async function fields(body, course) {
  const { title, questions, sectionId = null, dueAt, passMark } = body;
  if (sectionId && !await Section.exists({ _id: sectionId, course })) fail(400, 'Choose a section from this course.');
  return {
    title, section: sectionId, dueAt: dueAt || undefined, passMark,
    questions: questions.map(({ text, options, correctIndex }) => ({ text: text.trim(), options: options.map(option => option.trim()), correctIndex })),
  };
}

// Course ownership is checked when authoring or reviewing attempts.
const create = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req.user, req.params.courseId);
  const quiz = await Quiz.create({ ...await fields(req.body, course._id), course: course._id, createdBy: req.user.id });
  await auditAdmin(req, 'create_quiz', 'Quiz', quiz.id, 'Created a quiz.');
  res.status(201).json({ quiz });
});

const update = asyncHandler(async (req, res) => {
  const quiz = await manage(Quiz, req.params.id, req.user, 'Quiz');
  const values = await fields(req.body, quiz.course);
  if (req.body.passMark === undefined) delete values.passMark;
  quiz.set(values);
  await quiz.save();
  await auditAdmin(req, 'update_quiz', 'Quiz', quiz.id, 'Updated a quiz.');
  res.json({ quiz });
});

const remove = asyncHandler(async (req, res) => {
  const quiz = await manage(Quiz, req.params.id, req.user, 'Quiz');
  await QuizAttempt.deleteMany({ quiz: quiz._id });
  await quiz.deleteOne();
  await auditAdmin(req, 'delete_quiz', 'Quiz', quiz.id, 'Deleted a quiz.');
  res.json({ message: 'Quiz deleted.' });
});

const list = asyncHandler(async (req, res) => {
  const ids = req.query.courseId ? [(await ownedCourse(req.user, req.query.courseId))._id]
    : await Course.distinct('_id', courseScope(req.user));
  const quizzes = await Quiz.find({ course: { $in: ids } }).sort({ createdAt: -1 }).lean();
  const rows = await QuizAttempt.aggregate([
    { $match: { quiz: { $in: quizzes.map(quiz => quiz._id) } } },
    { $group: { _id: '$quiz', attemptCount: { $sum: 1 }, averageScore: { $avg: '$score' } } },
  ]);
  const summaries = new Map(rows.map(({ _id, ...metrics }) => [String(_id), metrics]));
  res.json({ quizzes: quizzes.map(quiz => ({ ...quiz, attemptCount: 0, averageScore: 0, ...summaries.get(String(quiz._id)) })) });
});

const attempts = asyncHandler(async (req, res) => {
  const quiz = await manage(Quiz, req.params.id, req.user, 'Quiz');
  const attempts = await QuizAttempt.find({ quiz: quiz._id }).sort({ createdAt: -1 }).populate('student', 'name').lean();
  res.json({ attempts });
});

const mine = asyncHandler(async (req, res) => {
  const ids = await publishedEnrollments(req.user.id);
  const quizzes = await Quiz.find({ course: { $in: ids } }).select('-questions.correctIndex')
    .populate('course', 'title').sort({ dueAt: 1 }).lean();
  const attempts = await QuizAttempt.find({ student: req.user.id, quiz: { $in: quizzes.map(quiz => quiz._id) } })
    .select('quiz score passed createdAt').sort({ score: -1, createdAt: -1 }).lean();
  const best = new Map();
  for (const attempt of attempts) if (!best.has(String(attempt.quiz))) best.set(String(attempt.quiz), attempt);
  res.json({ quizzes: quizzes.map(quiz => ({
    ...quiz,
    questions: quiz.questions.map(({ text, options }) => ({ text, options })),
    bestAttempt: best.get(String(quiz._id)) ?? null,
  })) });
});

const submit = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz) fail(404, 'Quiz not found.');
  const course = await enrolledCourse(req.user.id, quiz.course);
  const { answers } = req.body;
  if (answers.length !== quiz.questions.length ||
      answers.some((answer, index) => answer >= quiz.questions[index].options.length)) {
    fail(400, 'Submit one valid answer for each question.');
  }
  const correctIndexes = quiz.questions.map(question => question.correctIndex);
  const correct = answers.filter((answer, index) => answer === correctIndexes[index]).length;
  const score = Math.round(correct / correctIndexes.length * 100);
  const passed = score >= quiz.passMark;
  await QuizAttempt.create({ quiz: quiz._id, student: req.user.id, answers, score, passed });
  await notify([course.instructor], 'quiz_attempt', 'New attempt for ' + quiz.title, '/dashboard/instructor/evaluate');
  res.status(201).json({ score, passed, correctIndexes });
});

module.exports = { create, update, remove, list, attempts, mine, submit };
