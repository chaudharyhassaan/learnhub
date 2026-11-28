const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Course = require('../models/Course');
const asyncHandler = require('../utils/asyncHandler');
const { fail, ownedCourse, courseScope, auditAdmin } = require('../utils/dashboardAccess');
const { manage, enrolledCourse } = require('../utils/learningAccess');
const { requireVisibleCourse } = require('../utils/courseVisibility');
const publishedEnrollments = require('../utils/publishedEnrollments');
const notify = require('../utils/notify');
const removeUnusedFile = require('../utils/sharedFiles');
const { signedFile } = require('../utils/signedFiles');

function fields({ title, description, dueAt, maxScore }) {
  return { title, description, dueAt, ...(maxScore === undefined ? {} : { maxScore }) };
}

function summary(submission) {
  return {
    _id: submission._id, assignment: submission.assignment, student: submission.student, text: submission.text,
    originalName: submission.originalName, mimeType: submission.mimeType, size: submission.size,
    hasFile: Boolean(submission.filePath), score: submission.score, feedback: submission.feedback,
    gradedAt: submission.gradedAt, updatedAt: submission.updatedAt,
  };
}

const create = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req.user, req.params.courseId);
  const assignment = await Assignment.create({ ...fields(req.body), course: course._id });
  await auditAdmin(req, 'create_assignment', 'Assignment', assignment.id, 'Created an assignment.');
  res.status(201).json({ assignment });
});

const update = asyncHandler(async (req, res) => {
  const assignment = await manage(Assignment, req.params.id, req.user, 'Assignment');
  const data = fields(req.body);
  if (data.maxScore !== undefined && await Submission.exists({ assignment: assignment._id, score: { $gt: data.maxScore } })) {
    fail(400, 'The maximum score cannot be below a grade already given.');
  }
  assignment.set(data);
  await assignment.save();
  await auditAdmin(req, 'update_assignment', 'Assignment', assignment.id, 'Updated an assignment.');
  res.json({ assignment });
});

const remove = asyncHandler(async (req, res) => {
  const assignment = await manage(Assignment, req.params.id, req.user, 'Assignment');
  const filter = { assignment: assignment._id };
  const names = await Submission.distinct('filePath', filter);
  await Submission.deleteMany(filter);
  await assignment.deleteOne();
  for (const name of names) await removeUnusedFile(name);
  await auditAdmin(req, 'delete_assignment', 'Assignment', assignment.id, 'Deleted an assignment.');
  res.json({ message: 'Assignment deleted.' });
});

const list = asyncHandler(async (req, res) => {
  const ids = req.query.courseId ? [(await ownedCourse(req.user, req.query.courseId))._id]
    : await Course.distinct('_id', courseScope(req.user));
  const assignments = await Assignment.find({ course: { $in: ids } }).sort({ dueAt: 1 }).lean();
  const counts = await Submission.aggregate([
    { $match: { assignment: { $in: assignments.map(item => item._id) } } },
    { $group: { _id: '$assignment', count: { $sum: 1 } } },
  ]);
  const index = new Map(counts.map(row => [String(row._id), row.count]));
  res.json({ assignments: assignments.map(item => ({ ...item, submissionCount: index.get(String(item._id)) ?? 0 })) });
});

const mine = asyncHandler(async (req, res) => {
  const ids = await publishedEnrollments(req.user.id);
  const assignments = await Assignment.find({ course: { $in: ids } }).populate('course', 'title').sort({ dueAt: 1 }).lean();
  const submissions = await Submission.find({ assignment: { $in: assignments.map(item => item._id) }, student: req.user.id }).lean();
  const index = new Map(submissions.map(row => [String(row.assignment), row]));
  const now = new Date();
  res.json({ assignments: assignments.map(item => {
    const submission = index.get(String(item._id));
    const status = submission ? (submission.gradedAt ? 'graded' : 'submitted') : item.dueAt < now ? 'overdue' : 'not submitted';
    return { ...item, status, submission: submission ? summary(submission) : null };
  }) });
});

// A conditional update prevents a resubmission from overwriting a grade.
const submit = asyncHandler(async (req, res) => {
  const uploaded = req.file?.filename;
  let submission;
  let previous;
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) fail(404, 'Assignment not found.');
    await enrolledCourse(req.user.id, assignment.course);
    const content = req.body.text || '';
    if (!content && !uploaded) fail(400, 'Enter a response or attach a file.');
    const filter = { assignment: assignment._id, student: req.user.id };
    const values = { text: content, filePath: uploaded || '', originalName: req.file?.originalname || '',
      mimeType: req.file?.mimetype || '', size: req.file?.size ?? 0 };
    previous = await Submission.findOneAndUpdate({ ...filter, gradedAt: null }, { $set: values },
      { returnDocument: 'before' });
    if (previous) submission = await Submission.findById(previous._id);
    else submission = await Submission.create({ ...filter, ...values });
  } catch (error) {
    await removeUnusedFile(uploaded);
    if (error.code === 11000) fail(409, 'This submission changed. Refresh and try again if it is not graded.');
    throw error;
  }
  await removeUnusedFile(previous?.filePath);
  res.status(previous ? 200 : 201).json({ submission: summary(submission) });
});

const submissions = asyncHandler(async (req, res) => {
  const assignment = await manage(Assignment, req.params.id, req.user, 'Assignment');
  const rows = await Submission.find({ assignment: assignment._id }).populate('student', 'name').sort({ updatedAt: -1 }).lean();
  res.json({ submissions: rows.map(summary) });
});

async function withAssignment(id) {
  const submission = await Submission.findById(id);
  const assignment = submission && await Assignment.findById(submission.assignment);
  if (!assignment) fail(404, 'Submission not found.');
  return { submission, assignment };
}

const grade = asyncHandler(async (req, res) => {
  const { submission, assignment } = await withAssignment(req.params.id);
  await ownedCourse(req.user, assignment.course);
  const { score, feedback = '' } = req.body;
  if (score > assignment.maxScore) fail(400, 'Enter a score no higher than ' + assignment.maxScore + '.');
  const graded = await Submission.findOneAndUpdate(
    { _id: submission._id, updatedAt: submission.updatedAt },
    { $set: { score, feedback, gradedAt: new Date() } }, { new: true }
  );
  if (!graded) fail(409, 'This submission changed. Refresh it before grading.');
  await notify([submission.student], 'assignment_grade', 'New grade for ' + assignment.title, '/dashboard/student/assignments');
  await auditAdmin(req, 'grade_submission', 'Submission', submission.id, 'Graded a submission.');
  res.json({ submission: summary(graded) });
});

const access = asyncHandler(async (req, res) => {
  const { submission, assignment } = await withAssignment(req.params.id);
  if (req.user.role === 'student' && req.user.id === String(submission.student)) {
    await enrolledCourse(req.user.id, assignment.course);
  } else await ownedCourse(req.user, assignment.course);
  const fileUrl = submission.filePath ? signedFile({ purpose: 'submission', submissionId: submission.id,
    viewerId: req.user.id, file: submission.filePath }) : null;
  res.json({ fileUrl });
});

// Recheck the record and current visibility before opening a signed submission.
async function submissionFile(payload) {
  const User = require('../models/User');
  const submission = await Submission.findById(payload.submissionId);
  const assignment = submission && await Assignment.findById(submission.assignment);
  const course = assignment && await Course.findById(assignment.course);
  const user = await User.findById(payload.viewerId);
  if (!submission || !course || !user || !submission.filePath || submission.filePath !== payload.file) fail(404, 'File not found');
  requireVisibleCourse(course, user);
  if (user.role !== 'admin' && !(user.role === 'instructor' && String(course.instructor) === user.id) &&
      !(user.role === 'student' && String(submission.student) === user.id)) fail(404, 'File not found');
  return submission.filePath;
}

module.exports = { create, update, remove, list, mine, submit, submissions, grade, access, submissionFile };
