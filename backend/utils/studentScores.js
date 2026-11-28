const QuizAttempt = require('../models/QuizAttempt');
const Quiz = require('../models/Quiz');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');

// Only the best attempt for each quiz contributes to points.
async function quizScores(student, courseIds) {
  const quizzes = await Quiz.find({ course: { $in: courseIds } }).select('_id course').lean();
  const attempts = await QuizAttempt.aggregate([
    { $match: { student, quiz: { $in: quizzes.map(quiz => quiz._id) } } },
    { $group: { _id: '$quiz', score: { $max: '$score' } } },
  ]);
  const courses = new Map(quizzes.map(quiz => [String(quiz._id), String(quiz.course)]));
  return attempts.map(attempt => ({ course: courses.get(String(attempt._id)), score: attempt.score }));
}

async function leaderboard(course, student) {
  if (!course) return { courseTitle: '', rows: [], me: { rank: null, points: 0 } };
  const quizIds = await Quiz.distinct('_id', { course: course._id });
  const [result] = await Enrollment.aggregate([
    { $match: { course: course._id } },
    { $lookup: { from: 'quizattempts', localField: 'student', foreignField: 'student', as: 'quizPoints',
      pipeline: [{ $match: { quiz: { $in: quizIds } } }, { $group: { _id: '$quiz', score: { $max: '$score' } } },
        { $group: { _id: null, score: { $sum: '$score' } } }] } },
    { $project: { student: 1, points: { $add: [
      { $multiply: [10, { $size: { $ifNull: ['$completedLessons', []] } }] },
      { $cond: [{ $eq: ['$progress', 100] }, 100, 0] }, { $sum: '$quizPoints.score' },
    ] } } },
    { $setWindowFields: { sortBy: { points: -1 }, output: { rank: { $rank: {} } } } },
    { $facet: { rows: [{ $sort: { rank: 1, _id: 1 } }, { $limit: 5 }], me: [{ $match: { student } }, { $limit: 1 }] } },
  ]);
  await User.populate(result.rows, { path: 'student', model: User, select: 'name' });
  return {
    courseTitle: course.title,
    rows: result.rows.map(({ student: user, rank, points }) => ({ rank, name: user?.name.trim().split(/\s+/)[0] || 'Learner', points })),
    me: { rank: result.me[0]?.rank ?? null, points: result.me[0]?.points ?? 0 },
  };
}

module.exports = { quizScores, leaderboard };
