const { Types } = require('mongoose');
const Order = require('../models/Order');

// Total purchases by item owner, even when an order spans multiple instructors.
module.exports = async function orderSales(user, includeRecent = false) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const scope = user.role === 'admin' ? [] : [{ $match: { 'items.instructor': new Types.ObjectId(user.id) } }];
  const [result] = await Order.aggregate([
    { $match: { status: 'paid' } }, ...scope, { $unwind: '$items' }, ...scope,
    { $facet: {
      totals: [{ $group: { _id: null, total: { $sum: '$items.price' },
        today: { $sum: { $cond: [{ $gte: ['$createdAt', today] }, '$items.price', 0] } } } }],
      recent: includeRecent ? [{ $sort: { createdAt: -1, _id: -1 } }, { $limit: 20 },
        { $project: { _id: 0, course: { _id: '$items.course', title: '$items.title' },
          student: 1, amount: '$items.price', date: '$createdAt' } }] : [{ $match: { _id: null } }],
    } },
  ]);
  await Order.populate(result.recent, { path: 'student', select: 'name' });
  return {
    total: Math.round((result.totals[0]?.total ?? 0) * 100) / 100,
    today: Math.round((result.totals[0]?.today ?? 0) * 100) / 100,
    recent: result.recent.map(({ student, ...item }) => ({
      ...item, studentFirstName: student?.name.trim().split(/\s+/)[0] || 'Learner',
    })),
  };
};
