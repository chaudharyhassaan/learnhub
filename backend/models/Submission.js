const { Schema, model } = require('mongoose');
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });

// Persist learning records independently of the editable course content.
const schema = new Schema({
  assignment: reference('Assignment'),
  student: reference('User'),
  text: { type: String, trim: true, maxlength: 2000, default: '' },
  filePath: { type: String, default: '' },
  originalName: { type: String, default: '' },
  mimeType: { type: String, default: '' },
  size: { type: Number, default: 0 },
  score: { type: Number, min: 0 },
  feedback: { type: String, trim: true, maxlength: 500, default: '' },
  gradedAt: Date,
}, { timestamps: true });
schema.index({ assignment: 1, student: 1 }, { unique: true });
schema.index({ filePath: 1 });
module.exports = model('Submission', schema);
