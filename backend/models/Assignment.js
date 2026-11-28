const { Schema, model } = require('mongoose');
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });

// Persist learning records independently of the editable course content.
const schema = new Schema({
  course: reference('Course'),
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  dueAt: { type: Date, required: true },
  maxScore: { type: Number, min: 1, default: 100 },
}, { timestamps: true });
schema.index({ course: 1, dueAt: 1 });
module.exports = model('Assignment', schema);
