const { Schema, model } = require('mongoose');

// The same stored file can also be referenced by any number of lessons.
const schema = new Schema({
  instructor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  folder: { type: Schema.Types.ObjectId, ref: 'LibraryFolder', default: null },
  originalName: { type: String, required: true, maxlength: 255 },
  storedName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true, min: 0, max: 50 * 1024 * 1024 },
}, { timestamps: true });
schema.index({ instructor: 1, folder: 1 });
schema.index({ storedName: 1 });
module.exports = model('LibraryFile', schema);
