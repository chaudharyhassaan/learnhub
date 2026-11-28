const Lesson = require('../models/Lesson');
const LibraryFile = require('../models/LibraryFile');
const Submission = require('../models/Submission');
const removeFile = require('./files');

// Remove the upload only after its last database reference has been dropped.
async function removeUnusedFile(storedName) {
  if (!storedName) return;
  const [lesson, library, submission] = await Promise.all([
    Lesson.exists({ filePath: storedName }), LibraryFile.exists({ storedName }), Submission.exists({ filePath: storedName }),
  ]);
  if (!lesson && !library && !submission) await removeFile(storedName);
}

module.exports = removeUnusedFile;
