const crypto = require('node:crypto');
const Enrollment = require('../models/Enrollment');
const notify = require('./notify');

// Calculate completion and issue its first certificate in the same atomic update.
async function saveLessonProgress(filter, lessonIds, lesson, completed, course) {
  const prior = { $ifNull: ['$completedLessons', []] };
  const changed = completed ? { $setUnion: [prior, [lesson]] } : { $setDifference: [prior, [lesson]] };
  const count = { $size: '$completedLessons' };
  const eligible = { $and: [{ $eq: ['$progress', 100] }, { $eq: [{ $ifNull: ['$completedAt', null] }, null] }] };
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = crypto.randomBytes(5).toString('hex').toUpperCase();
    try {
      const row = await Enrollment.findOneAndUpdate(filter, [
        { $set: { completedLessons: { $setIntersection: [changed, lessonIds] } } },
        { $set: { progress: { $cond: [{ $eq: [count, lessonIds.length] }, 100,
          { $min: [99, { $floor: { $add: [0.5, { $divide: [{ $multiply: [count, 100] }, lessonIds.length] }] } }] },
        ] } } },
        { $set: {
          completedAt: { $cond: [eligible, '$$NOW', '$completedAt'] },
          certificateCode: { $cond: [eligible, code, '$certificateCode'] },
        } },
      ], { new: true, updatePipeline: true }).select('progress certificateCode').lean();
      if (row?.certificateCode === code) {
        await notify([filter.student], 'course_completed', 'You completed ' + course.title, '/dashboard/student/certificates');
      }
      return row;
    } catch (error) {
      if (error.code !== 11000 || attempt === 2) throw error;
    }
  }
}

module.exports = { saveLessonProgress };
