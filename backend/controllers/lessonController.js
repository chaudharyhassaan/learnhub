const path = require('path');
const jwt = require('jsonwebtoken');

const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Section = require('../models/Section');
const LibraryFile = require('../models/LibraryFile');
const asyncHandler = require('../utils/asyncHandler');
const removeFile = require('../utils/files');
const removeUnusedFile = require('../utils/sharedFiles');
const recalculateProgress = require('../utils/progress');
const lessonSummary = require('../utils/lessonSummary');
const { requireVisibleCourse } = require('../utils/courseVisibility');
const { ownedCourse, fail, auditAdmin } = require('../utils/dashboardAccess');
const { UPLOAD_DIR } = require('../middleware/upload');

// The lesson type is decided on the server from the uploaded mimetype, never by the client.
const TYPE_BY_MIME = {
  'video/mp4': 'video',
  'application/pdf': 'pdf',
  'image/png': 'image',
  'image/jpeg': 'image',
};

// IDOR helper: the owner id always comes from the token, never from the body.
function isOwner(course, user) {
  return String(course.instructor) === String(user.id);
}

// A lesson can only be assigned to a section of its own course.
async function sectionFor(course, sectionId) {
  if (!sectionId) return null;
  if (!await Section.exists({ _id: sectionId, course })) fail(400, 'Choose a section from this course.');
  return sectionId;
}

// GET /api/courses/:courseId/lessons (public)
const getCourseLessons = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId).select('status instructor');
  requireVisibleCourse(course, req.user);

  const lessons = await Lesson.find({ course: course._id })
    .select('_id title type order isPreview durationMinutes')
    .sort({ order: 1 })
    .lean();

  // Map the result explicitly too, so file names and URLs can never leak
  // even if the select projection is changed later.
  return res.status(200).json(lessons.map(lessonSummary));
});

// POST /api/courses/:courseId/lessons (owner instructor or admin)
const createLesson = asyncHandler(async (req, res) => {
  // Multer already saved the file before this runs, so every early exit must clean it up.
  async function removeUploadedFile() {
    if (req.file) {
      await removeFile(req.file.filename);
    }
  }

  const course = await Course.findById(req.params.courseId);

  if (!course) {
    await removeUploadedFile();
    return res.status(404).json({ message: 'Course not found' });
  }

  if (!isOwner(course, req.user) && req.user.role !== 'admin') {
    await removeUploadedFile();
    return res.status(403).json({ message: 'You can only add lessons to your own courses.' });
  }

  let lesson;

  try {
    const { title, contentUrl = '', sectionId, libraryFileId, isPreview, durationMinutes } = req.body;
    if ([req.file, contentUrl, libraryFileId].filter(Boolean).length !== 1) {
      fail(400, 'Choose one source: an upload, a library file, or a link.');
    }
    const section = await sectionFor(course._id, sectionId);
    const library = libraryFileId
      ? await LibraryFile.findOne({ _id: libraryFileId, instructor: course.instructor }).lean()
      : null;
    if (libraryFileId && !library) fail(404, 'Library file not found.');
    const latest = await Lesson.findOne({ course: course._id, section }).sort({ order: -1 }).select('order').lean();
    const mimeType = req.file?.mimetype || library?.mimeType || '';
    lesson = await Lesson.create({
      course: course._id, title, section, isPreview, durationMinutes, contentUrl, mimeType,
      type: mimeType ? TYPE_BY_MIME[mimeType] : 'link',
      filePath: req.file?.filename || library?.storedName || '',
      originalName: req.file?.originalname || library?.originalName || '',
      size: req.file?.size ?? library?.size ?? 0,
      order: (latest?.order ?? 0) + 1,
    });
  } catch (error) {
    // Do not leave an orphan file behind when the database rejects the lesson.
    await removeUploadedFile();
    throw error;
  }

  await auditAdmin(req, 'create_lesson', 'Lesson', lesson.id, 'Created a course lesson.');
  return res.status(201).json(lessonSummary(lesson));
});

// Preserve order unless moving the lesson to a different section.
const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) fail(404, 'Lesson not found');
  await ownedCourse(req.user, lesson.course);
  for (const field of ['title', 'isPreview', 'durationMinutes']) {
    if (req.body[field] !== undefined) lesson[field] = req.body[field];
  }
  if (req.body.sectionId !== undefined) {
    const section = await sectionFor(lesson.course, req.body.sectionId);
    if (String(lesson.section) !== String(section)) {
      const latest = await Lesson.findOne({ course: lesson.course, section }).sort({ order: -1 }).select('order').lean();
      lesson.section = section;
      lesson.order = (latest?.order ?? 0) + 1;
    }
  }
  await lesson.save();
  await auditAdmin(req, 'update_lesson', 'Lesson', lesson.id, 'Updated a course lesson.');
  res.json(lessonSummary(lesson));
});

// DELETE /api/lessons/:id (owner instructor or admin)
const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);

  if (!lesson) {
    return res.status(404).json({ message: 'Lesson not found' });
  }

  const course = await Course.findById(lesson.course);

  if (!course) {
    return res.status(404).json({ message: 'Course not found' });
  }

  if (!isOwner(course, req.user) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only delete your own lessons.' });
  }

  await lesson.deleteOne();
  await removeUnusedFile(lesson.filePath);

  // Remove the id from every enrollment and recalculate so progress stays honest.
  const enrollments = await Enrollment.find({ course: lesson.course });

  for (const enrollment of enrollments) {
    enrollment.completedLessons = enrollment.completedLessons.filter(
      (id) => String(id) !== String(lesson._id)
    );
    await recalculateProgress(enrollment);
    await enrollment.save();
  }

  await auditAdmin(req, 'delete_lesson', 'Lesson', lesson.id, 'Deleted a course lesson.');
  return res.status(200).json({ message: 'Lesson deleted' });
});

function lessonAccess(lesson, purpose, allowDraft = false) {
  let fileUrl = null;
  if (lesson.filePath && lesson.type !== 'link') {
    const token = jwt.sign({ lessonId: String(lesson._id), purpose, allowDraft }, process.env.JWT_SECRET, { expiresIn: '5m' });
    fileUrl = `/api/files/${token}`;
  }
  return { lesson: { ...lessonSummary(lesson), contentUrl: lesson.contentUrl }, fileUrl };
}

// Preview tokens are rechecked when streaming in case the lesson is unpublished.
const getLessonPreview = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findOne({ _id: req.params.id, isPreview: true });
  if (!lesson) fail(404, 'Preview not found.');
  const course = await Course.findById(lesson.course).select('status instructor');
  requireVisibleCourse(course);
  res.json(lessonAccess(lesson, 'lesson-preview'));
});

// GET /api/lessons/:id/access (enrolled student, owner instructor or admin)
const getLessonAccess = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);

  if (!lesson) {
    return res.status(404).json({ message: 'Lesson not found' });
  }

  const course = await Course.findById(lesson.course).select('instructor status');

  if (!course) {
    return res.status(404).json({ message: 'Course not found' });
  }

  let allowed = req.user.role === 'admin' || isOwner(course, req.user);
  requireVisibleCourse(course, req.user);
  const allowDraft = allowed;

  if (!allowed && req.user.role === 'student') {
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: lesson.course,
    }).select('_id');

    allowed = Boolean(enrollment);
  }

  if (!allowed) {
    return res.status(403).json({ message: 'Enrol in this course to open its lessons.' });
  }

  return res.json(lessonAccess(lesson, 'file', allowDraft));
});

// GET /api/files/:token (the signed token is the authorisation)
const getFile = asyncHandler(async (req, res) => {
  let payload;

  try {
    payload = jwt.verify(req.params.token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: 'This file link is invalid or has expired.' });
  }

  if (!['file', 'lesson-preview'].includes(payload.purpose) || !payload.lessonId) {
    return res.status(401).json({ message: 'This file link is invalid or has expired.' });
  }

  const lesson = await Lesson.findById(payload.lessonId);

  if (!lesson || !lesson.filePath) {
    return res.status(404).json({ message: 'File not found' });
  }
  const course = await Course.findById(lesson.course).select('status');
  if (!course || (payload.purpose === 'lesson-preview' && (!lesson.isPreview || course.status === 'draft')) ||
      (course.status === 'draft' && payload.allowDraft !== true)) {
    return res.status(404).json({ message: 'File not found' });
  }

  // basename plus resolve keeps the path inside uploads, even if the database
  // ever held something like ../../.env.
  const filePath = path.resolve(UPLOAD_DIR, path.basename(lesson.filePath));

  // Inline so the browser can show the PDF or play the video instead of downloading it.
  res.set('Content-Disposition', 'inline');
  res.set('Cache-Control', 'private, no-store');

  // Only this route relaxes the Helmet defaults so the frontend origin can embed
  // the file. Every other route keeps the strict defaults.
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.removeHeader('X-Frame-Options');

  const frameAncestors = process.env.CLIENT_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .join(' ');

  res.set('Content-Security-Policy', `frame-ancestors ${frameAncestors}`);

  // sendFile streams the file and supports Range requests, which video playback needs.
  return res.sendFile(filePath, (error) => {
    if (error && !res.headersSent) {
      res.status(404).json({ message: 'File not found' });
    }
  });
});

module.exports = {
  getCourseLessons,
  createLesson,
  deleteLesson,
  getLessonAccess,
  getFile,
  updateLesson,
  getLessonPreview,
};
