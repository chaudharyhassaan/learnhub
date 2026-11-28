const { Schema, model } = require('mongoose');

// Section order is independent of the lesson order inside each section.
const schema = new Schema({
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  order: { type: Number, min: 1, required: true },
}, { timestamps: true });
schema.index({ course: 1, order: 1 });
module.exports = model('Section', schema);
