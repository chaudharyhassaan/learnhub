const express = require('express');
const { body, query } = require('express-validator');

const {
  listCourses,
  listMyCourses,
  getCourse,
  createCourse,
  updateCourse,
  updateStatus,
  deleteCourse,
} = require('../controllers/courseController');
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');
const { validate, validateObjectId } = require('../middleware/validate');
const { CATEGORIES } = require('../utils/constants');

const router = express.Router();
const courseMetadata = [
  body('level').optional().isString().bail().isIn(['Basic', 'Intermediate', 'Advanced']),
  body('durationHours').optional().custom(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)
    .withMessage('Enter a duration of 0 or more.'),
  body('originalPrice').optional().custom(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)
    .withMessage('Enter an original price of 0 or more.'),
  body('language').optional().isString().bail().trim().isLength({ min: 1, max: 60 }),
  body('subtitles').optional().isArray({ max: 6 }),
  body('subtitles.*').isString().bail().trim().isLength({ min: 1, max: 60 }),
  body('learningOutcomes').optional().isArray({ max: 8 }),
  body('learningOutcomes.*').isString().bail().trim().isLength({ min: 1, max: 120 }),
  body('hasCertificate').optional().custom(value => typeof value === 'boolean'),
];

// Query rules for the public course list. Bad values are rejected instead of
// silently ignored, so the frontend can show the problem.
const listRules = [
  query('search')
    .optional({ values: 'falsy' })
    .isString().bail().trim().isLength({ max: 120 })
    .withMessage('Search must be text.'),
  query('level').optional().isString().bail().isIn(['Basic', 'Intermediate', 'Advanced']),
  query('duration').optional().isString().bail().isIn(['under5', '5to10', 'over10']),
  query('price').optional().isString().bail().isIn(['free', 'under25', '25to50', 'over50']),
  query('minRating').optional().isString().bail().isFloat({ min: 0, max: 5 }),
  query('category')
    .optional({ values: 'falsy' })
    .isIn(CATEGORIES)
    .withMessage('Please choose a valid category.'),
  query('sort')
    .optional({ values: 'falsy' })
    .isIn(['newest', 'price_asc', 'price_desc', 'rating', 'students'])
    .withMessage('Choose a supported sort.'),
  query('page')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('Page must be a whole number of 1 or more.')
    .toInt(),
  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be a whole number from 1 to 50.')
    .toInt(),
];

// Rules for creating a course. Every required field is checked here.
const createRules = [
  body('title')
    .isString()
    .withMessage('Title is required.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Title must be 3 to 120 characters.'),
  body('description')
    .isString()
    .withMessage('Description is required.')
    .bail()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be 10 to 2000 characters.'),
  body('category')
    .isIn(CATEGORIES)
    .withMessage('Please choose a valid category.'),
  body('price')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('Price must be a number of 0 or more.')
    .toFloat(),
  body('thumbnail')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Thumbnail must be a link.')
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Thumbnail must start with http:// or https://.'),
];

// Rules for editing. Every field is optional, but anything sent is still checked.
const updateRules = [
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be text.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Title must be 3 to 120 characters.'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be text.')
    .bail()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be 10 to 2000 characters.'),
  body('category')
    .optional()
    .isIn(CATEGORIES)
    .withMessage('Please choose a valid category.'),
  body('price')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('Price must be a number of 0 or more.')
    .toFloat(),
  body('thumbnail')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Thumbnail must be a link.')
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Thumbnail must start with http:// or https://.'),
];

// Public list. /mine must be declared before /:id or Express would treat
// "mine" as an id.
router.get('/', optionalAuth, listRules, validate, listCourses);

router.get('/mine', protect, authorize('instructor', 'admin'), listMyCourses);

router.get('/:id', optionalAuth, validateObjectId('id'), getCourse);

router.patch('/:id/status', protect, authorize('instructor', 'admin'), validateObjectId('id'),
  body('status').isString().bail().isIn(['draft', 'published']), validate, updateStatus);

router.post(
  '/',
  protect,
  authorize('instructor', 'admin'),
  createRules,
  body('status').optional().isString().bail().isIn(['draft', 'published']),
  courseMetadata,
  validate,
  createCourse
);

router.put(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  validateObjectId('id'),
  updateRules,
  courseMetadata,
  validate,
  updateCourse
);

router.delete(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  validateObjectId('id'),
  deleteCourse
);

module.exports = router;
