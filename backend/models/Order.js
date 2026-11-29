const { Schema, model } = require('mongoose');

// Keep purchase prices and ownership as they were at checkout.
const item = new Schema({
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  instructor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
}, { _id: false });

const schema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [item],
  total: { type: Number, required: true, min: 0 },
  currency: { type: String, enum: ['PKR'], default: 'PKR', required: true },
  method: { type: String, enum: ['demo'], default: 'demo' },
  status: { type: String, enum: ['paid'], default: 'paid' },
}, { timestamps: true });
schema.index({ student: 1, createdAt: -1 });
schema.index({ 'items.instructor': 1, createdAt: -1 });
module.exports = model('Order', schema);
