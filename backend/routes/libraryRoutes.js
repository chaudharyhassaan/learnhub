const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');
const { validate, validateObjectId } = require('../middleware/validate');
const { text, id, queryId } = require('../middleware/dashboardFields');
const { upload } = require('../middleware/upload');
const library = require('../controllers/libraryController');

// Library writes are limited to managers with a separate upload quota.
const router = express.Router();
const manager = authorize('admin', 'instructor');
const recordId = validateObjectId('id');
const uploadLimit = rateLimit({
  windowMs: 15 * 60000, limit: 20, standardHeaders: true, legacyHeaders: false,
  keyGenerator: req => req.user.id,
  handler: (req, res) => res.status(429).json({ message: 'Too many uploads. Try again later.' }),
});
const parent = id('parentId').optional({ values: 'null' });
const folder = id('folderId').optional({ values: 'null' });

router.get('/library/folders', protect, manager, library.folders);
router.post('/library/folders', protect, manager, text('name', 1, 60), parent, validate, library.createFolder);
router.put('/library/folders/:id', protect, manager, recordId, text('name', 1, 60).optional(), parent, validate, library.updateFolder);
router.delete('/library/folders/:id', protect, manager, recordId, library.deleteFolder);
router.get('/library/files', protect, manager, queryId('folderId'), validate, library.files);
router.post('/library/files', protect, manager, uploadLimit, upload.single('file'), folder, validate, library.createFile);
router.patch('/library/files/:id', protect, manager, recordId, folder,
  text('originalName', 1, 255).optional().bail().matches(/^[^\/\\\u0000-\u001f]+$/), validate, library.updateFile);
router.delete('/library/files/:id', protect, manager, recordId, library.deleteFile);
router.get('/library/files/:id/access', protect, manager, recordId, library.access);

module.exports = router;
