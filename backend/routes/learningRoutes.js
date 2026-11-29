const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, query } = require('express-validator');
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');
const { validate, validateObjectId } = require('../middleware/validate');
const { text, id, number, queryId } = require('../middleware/dashboardFields');
const { upload } = require('../middleware/upload');
const quizzes = require('../controllers/quizController');
const assignments = require('../controllers/assignmentController');
const studentDashboard = require('../controllers/studentDashboardController');
const { hasExplicitTimeZone } = require('../utils/locale');

const router = express.Router();
const manager = authorize('instructor', 'admin');
const student = authorize('student');
const courseId = validateObjectId('courseId');
const recordId = validateObjectId('id');
const date = name => body(name).isString().bail().isISO8601({ strict: true }).bail()
  .custom(hasExplicitTimeZone).withMessage('Enter an ISO date and time with Z or a UTC offset such as +05:00.');

function validQuestion(question) {
  if (!question || typeof question.text !== 'string' || question.text.trim().length < 3 ||
      question.text.trim().length > 300 || !Array.isArray(question.options) ||
      question.options.length < 2 || question.options.length > 5) return false;
  return question.options.every(option => typeof option === 'string' && option.trim().length > 0 && option.trim().length <= 300) &&
    Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < question.options.length;
}

// Student writes are scoped by the resource's course as well as the caller's role.
const quizFields = [
  text('title', 2, 120), id('sectionId').optional({ values: 'null' }),
  date('dueAt').optional({ values: 'null' }), number('passMark', 0, 100).optional(),
  body('questions').isArray({ min: 1, max: 20 }).bail()
    .custom(questions => questions.every(validQuestion)).withMessage('Enter valid questions, options and correct answers.'),
];
const assignmentFields = [text('title', 2, 120), text('description', 0, 1000).optional(),
  date('dueAt'), number('maxScore', 1, 10000).optional()];
const attemptsLimit = rateLimit({
  windowMs: 10 * 60000, limit: 10, standardHeaders: true, legacyHeaders: false,
  keyGenerator: req => req.user.id,
  handler: (req, res) => res.status(429).json({ message: 'Too many quiz attempts. Try again later.' }),
});

router.post('/courses/:courseId/quizzes', protect, manager, courseId, quizFields, validate, quizzes.create);
router.put('/quizzes/:id', protect, manager, recordId, quizFields, validate, quizzes.update);
router.delete('/quizzes/:id', protect, manager, recordId, quizzes.remove);
router.get('/quizzes', protect, manager, queryId('courseId'), validate, quizzes.list);
router.get('/quizzes/:id/attempts', protect, manager, recordId, quizzes.attempts);
router.get('/my-quizzes', protect, student, quizzes.mine);
router.post('/quizzes/:id/attempts', protect, student, attemptsLimit, recordId,
  body('answers').isArray({ min: 1, max: 20 }).bail().custom(answers => answers.every(answer =>
    Number.isInteger(answer) && answer >= 0 && answer < 5
  )).withMessage('Choose one valid option for each question.'), validate, quizzes.submit);

router.post('/courses/:courseId/assignments', protect, manager, courseId, assignmentFields, validate, assignments.create);
router.put('/assignments/:id', protect, manager, recordId, assignmentFields, validate, assignments.update);
router.delete('/assignments/:id', protect, manager, recordId, assignments.remove);
router.get('/assignments', protect, manager, queryId('courseId'), validate, assignments.list);
router.get('/my-assignments', protect, student, assignments.mine);
router.post('/assignments/:id/submit', protect, student, recordId, upload.single('file'),
  text('text', 0, 2000).optional(), validate, assignments.submit);
router.get('/assignments/:id/submissions', protect, manager, recordId, assignments.submissions);
router.put('/submissions/:id/grade', protect, manager, recordId, number('score', 0, 10000),
  text('feedback', 0, 500).optional(), validate, assignments.grade);
router.get('/submissions/:id/access', protect, recordId, assignments.access);

router.get('/student/overview', protect, student, query('period').optional().isString().bail()
  .isIn(['week', 'month', 'all']), validate, studentDashboard.overview);
router.get('/student/tracking', protect, student, studentDashboard.tracking);
router.get('/browse', optionalAuth, studentDashboard.browse);
router.get('/my-certificates', protect, student, studentDashboard.certificates);
router.get('/my-certificates/:courseId', protect, student, courseId, studentDashboard.certificate);

module.exports = router;
