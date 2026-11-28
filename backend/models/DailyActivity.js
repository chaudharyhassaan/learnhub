const { Schema, model } = require('mongoose');
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });

// Persist learning records independently of the editable course content.
const schema = new Schema({
  student: reference('User'),
  course: reference('Course'),
  day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  seconds: { type: Number, min: 0, default: 0 },
}, { timestamps: true });
schema.index({ student: 1, course: 1, day: 1 }, { unique: true });
schema.index({ student: 1, day: 1 });
module.exports = model('DailyActivity', schema);
