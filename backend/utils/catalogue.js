const Course = require('../models/Course');

// Compute sortable statistics in MongoDB before applying pagination.
function countLookup(collection, field, source = '_id', foreign = 'course') {
  return {
    $lookup: {
      from: collection, localField: source, foreignField: foreign,
      pipeline: [{ $count: 'value' }], as: field,
    },
  };
}

const firstCount = field => ({ $ifNull: [{ $arrayElemAt: ['$' + field + '.value', 0] }, 0] });

const ranking = [
  countLookup('enrollments', 'counts'),
  { $lookup: { from: 'reviews', localField: '_id', foreignField: 'course',
    as: 'ratings', pipeline: [{ $group: { _id: null, average: { $avg: '$rating' } } }] } },
  { $set: { students: firstCount('counts'), rating: { $ifNull: [{ $arrayElemAt: ['$ratings.average', 0] }, 0] } } },
];

const sorts = {
  newest: { createdAt: -1 }, price_asc: { price: 1 }, price_desc: { price: -1 },
  rating: { rating: -1, students: -1 }, students: { students: -1, rating: -1 },
};

async function catalogue(filter, query, page, limit) {
  const needsMetrics = query.minRating !== undefined || ['rating', 'students'].includes(query.sort);
  const [result] = await Course.aggregate([
    { $match: filter },
    ...(needsMetrics ? ranking : []),
    ...(query.minRating !== undefined ? [{ $match: { rating: { $gte: Number(query.minRating) } } }] : []),
    { $facet: {
      courses: [
        { $sort: { ...(sorts[query.sort] || sorts.newest), _id: -1 } },
        { $skip: (page - 1) * limit }, { $limit: limit },
        { $unset: ['counts', 'ratings', 'rating', 'students'] },
      ],
      total: [{ $count: 'value' }],
    } },
  ]);
  await Course.populate(result.courses, { path: 'instructor', select: 'name headline' });
  return { courses: result.courses, total: result.total[0]?.value ?? 0 };
}

module.exports = { catalogue, countLookup, firstCount };
