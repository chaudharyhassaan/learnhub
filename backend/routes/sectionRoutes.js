const express = require('express');
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');
const { validate, validateObjectId } = require('../middleware/validate');
const { text } = require('../middleware/dashboardFields');
const { idList } = require('../utils/v2Validation');
const sections = require('../controllers/sectionController');

// Only the metadata route is public, with draft ownership checked in the controller.
const router = express.Router();
const manager = authorize('instructor', 'admin');
const sectionId = validateObjectId('id');
const courseId = validateObjectId('courseId');

router.get('/courses/:id/content', optionalAuth, sectionId, sections.content);
router.post('/courses/:courseId/sections', protect, manager, courseId,
  text('title', 2, 80), text('description', 0, 1000).optional(), validate, sections.create);
router.put('/sections/:id', protect, manager, sectionId,
  text('title', 2, 80).optional(), text('description', 0, 1000).optional(), validate, sections.update);
router.delete('/sections/:id', protect, manager, sectionId, sections.remove);
router.patch('/courses/:courseId/sections/reorder', protect, manager, courseId,
  idList('ids', 0, 1000), validate, sections.reorderSections);
router.patch('/sections/:id/lessons/reorder', protect, manager, sectionId,
  idList('ids', 0, 1000), validate, sections.reorderLessons);

module.exports = router;
