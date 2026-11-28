const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const asyncHandler = require('../utils/asyncHandler');
const lessonSummary = require('../utils/lessonSummary');
const { fail, ownedCourse, auditAdmin } = require('../utils/dashboardAccess');
const { requireVisibleCourse } = require('../utils/courseVisibility');
const { countLookup, firstCount } = require('../utils/catalogue');

async function ownedSection(req) {
  const section = await Section.findById(req.params.id);
  if (!section) fail(404, 'Section not found.');
  await ownedCourse(req.user, section.course);
  return section;
}

// Check visibility before returning any draft content.
const content = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).select('status instructor').lean();
  requireVisibleCourse(course, req.user);
  const [sections, lessons, [counts]] = await Promise.all([
    Section.find({ course: course._id }).select('title description order').sort({ order: 1, _id: 1 }).lean(),
    Lesson.find({ course: course._id }).select('title type order section durationMinutes isPreview').sort({ order: 1, _id: 1 }).lean(),
    Course.aggregate([{ $match: { _id: course._id } }, countLookup('quizzes', 'quizzes'),
      countLookup('assignments', 'assignments'), { $project: { quizCount: firstCount('quizzes'), assignmentCount: firstCount('assignments') } }]),
  ]);
  const bySection = new Map(sections.map(section => {
    section.lessons = [];
    return [String(section._id), section.lessons];
  }));
  const unsectioned = [];
  for (const lesson of lessons) (bySection.get(String(lesson.section)) || unsectioned).push(lessonSummary(lesson));
  res.json({ sections, unsectioned, assignmentCount: counts?.assignmentCount ?? 0, quizCount: counts?.quizCount ?? 0 });
});

const create = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req.user, req.params.courseId);
  const latest = await Section.findOne({ course: course._id }).sort({ order: -1 }).select('order').lean();
  const { title, description } = req.body;
  const section = await Section.create({ course: course._id, title, description, order: (latest?.order ?? 0) + 1 });
  await auditAdmin(req, 'create_section', 'Section', section.id, 'Created a course section.');
  res.status(201).json({ section });
});

const update = asyncHandler(async (req, res) => {
  const section = await ownedSection(req);
  section.title = req.body.title ?? section.title;
  section.description = req.body.description ?? section.description;
  await section.save();
  await auditAdmin(req, 'update_section', 'Section', section.id, 'Updated a course section.');
  res.json({ section });
});

const remove = asyncHandler(async (req, res) => {
  const section = await ownedSection(req);
  if (await Lesson.exists({ course: section.course, section: section._id })) fail(400, 'Move or delete its lessons first.');
  await Quiz.updateMany({ section: section._id, course: section.course }, { $set: { section: null } });
  await section.deleteOne();
  await auditAdmin(req, 'delete_section', 'Section', section.id, 'Deleted a course section.');
  res.json({ message: 'Section deleted.' });
});

// Match the complete set before changing order to prevent IDs from another parent leaking in.
async function reorder(model, parent, ids) {
  const existing = await model.distinct('_id', parent);
  const known = new Set(existing.map(String));
  if (ids.length !== known.size || ids.some(id => !known.has(id))) fail(400, 'Provide exactly the IDs belonging to this parent.');
  if (ids.length) await model.bulkWrite(ids.map((_id, index) =>
    ({ updateOne: { filter: { ...parent, _id }, update: { $set: { order: index + 1 } } } })));
}

const reorderSections = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req.user, req.params.courseId);
  await reorder(Section, { course: course._id }, req.body.ids.map(id => id.toLowerCase()));
  await auditAdmin(req, 'reorder_sections', 'Course', course._id, 'Reordered course sections.');
  res.json({ message: 'Sections reordered.' });
});

const reorderLessons = asyncHandler(async (req, res) => {
  const section = await ownedSection(req);
  await reorder(Lesson, { course: section.course, section: section._id }, req.body.ids.map(id => id.toLowerCase()));
  await auditAdmin(req, 'reorder_lessons', 'Section', section.id, 'Reordered section lessons.');
  res.json({ message: 'Lessons reordered.' });
});

module.exports = { content, create, update, remove, reorderSections, reorderLessons };
