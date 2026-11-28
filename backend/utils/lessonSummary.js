// The public summary exposes metadata only. Access uses a separate endpoint.
module.exports = function lessonSummary(lesson) {
  return {
    _id: lesson._id, title: lesson.title, type: lesson.type, order: lesson.order,
    durationMinutes: lesson.durationMinutes ?? 0, isPreview: lesson.isPreview ?? false,
  };
};
