const Lesson = require('../models/Lesson');
const LibraryFile = require('../models/LibraryFile');
const removeFile = require('./files');

// Remove the upload only after its last database reference has been dropped.
async function removeUnusedFile(storedName) {
  if (!storedName) return;
  const [lesson, library] = await Promise.all([
    Lesson.exists({ filePath: storedName }), LibraryFile.exists({ storedName }),
  ]);
  if (!lesson && !library) await removeFile(storedName);
}

module.exports = removeUnusedFile;
