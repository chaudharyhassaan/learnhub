const { Schema, model } = require('mongoose');
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });

// Persist learning records independently of the editable course content.
const question = new Schema({
  text: { type: String, required: true, trim: true, minlength: 3, maxlength: 300 },
  options: { type: [{ type: String, trim: true, maxlength: 300 }], validate: value => value.length >= 2 && value.length <= 5 },
  correctIndex: { type: Number, required: true, validate(value) {
    return Number.isInteger(value) && value >= 0 && value < this.options.length;
  } },
}, { _id: false });

const schema = new Schema({
  course: reference('Course'),
  section: { type: Schema.Types.ObjectId, ref: 'Section', default: null },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  questions: { type: [question], validate: value => value.length >= 1 && value.length <= 20 },
  dueAt: Date,
  passMark: { type: Number, min: 0, max: 100, default: 60 },
  createdBy: reference('User'),
}, { timestamps: true });
schema.index({ course: 1 });
module.exports = model('Quiz', schema);
