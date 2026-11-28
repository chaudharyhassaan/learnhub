const mongoose = require('mongoose');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const DailyActivity = require('../models/DailyActivity');
const { published } = require('../utils/courseVisibility');
const asyncHandler = require('../utils/asyncHandler');
const { fail } = require('../utils/dashboardAccess');

// The enrollment counters and the UTC daily bucket must agree after a retry.
module.exports = asyncHandler(async (req, res) => {
  const now = new Date();
  const cutoff = new Date(now.getTime() - 10 * 60 * 1000);
  const { courseId } = req.params;
  const { seconds } = req.body;
  const filter = { course: courseId, student: req.user.id };
  const updated = await mongoose.connection.transaction(async session => {
    if (!await Course.exists({ _id: courseId, ...published }).session(session)) fail(404, 'Course not found');
    const enrollment = await Enrollment.findOneAndUpdate(filter, [{ $set: {
      totalSeconds: { $add: [{ $ifNull: ['$totalSeconds', 0] }, seconds] },
      sessionCount: { $add: [{ $ifNull: ['$sessionCount', 0] }, {
        $cond: [{ $lt: [{ $ifNull: ['$lastAccessedAt', new Date(0)] }, cutoff] }, 1, 0],
      }] },
      lastAccessedAt: { $max: [{ $ifNull: ['$lastAccessedAt', now] }, now] },
    } }], { new: true, updatePipeline: true, session }).select('totalSeconds sessionCount lastAccessedAt').lean();
    if (!enrollment) fail(404, 'You are not enrolled in this course.');
    const day = now.toISOString().slice(0, 10);
    await DailyActivity.updateOne({ ...filter, day }, { $inc: { seconds } }, { upsert: true, session });
    return enrollment;
  });
  res.json(updated);
});
