const { Schema, model } = require('mongoose');

// A course may appear only once in a student's list.
const schema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
}, { timestamps: true });
schema.index({ student: 1, course: 1 }, { unique: true });
module.exports = model('CartItem', schema);
