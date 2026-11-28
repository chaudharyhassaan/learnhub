const { Schema, model } = require('mongoose');

// Scope each parent link to its instructor in the controller.
const schema = new Schema({
  instructor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
  parent: { type: Schema.Types.ObjectId, ref: 'LibraryFolder', default: null },
}, { timestamps: true });
schema.index({ instructor: 1, parent: 1 });
module.exports = model('LibraryFolder', schema);
