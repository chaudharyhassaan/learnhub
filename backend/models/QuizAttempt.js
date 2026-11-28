const { Schema, model } = require('mongoose');
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });

// Persist learning records independently of the editable course content.
const schema = new Schema({
  quiz: reference('Quiz'),
  student: reference('User'),
  answers: [Number],
  score: { type: Number, required: true, min: 0, max: 100 },
  passed: { type: Boolean, required: true },
}, { timestamps: true });
schema.index({ quiz: 1, student: 1, score: -1 });
schema.index({ student: 1, quiz: 1 });
module.exports = model('QuizAttempt', schema);
