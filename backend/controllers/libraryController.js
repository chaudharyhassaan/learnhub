const LibraryFolder = require('../models/LibraryFolder');
const LibraryFile = require('../models/LibraryFile');
const asyncHandler = require('../utils/asyncHandler');
const { courseScope, fail, auditAdmin } = require('../utils/dashboardAccess');
const removeUnusedFile = require('../utils/sharedFiles');
const { signedFile } = require('../utils/signedFiles');

const fileFields = '_id instructor folder originalName mimeType size createdAt updatedAt';

// Never send storage names to the library client.
function fileResponse(file) {
  return { _id: file._id, instructor: file.instructor, folder: file.folder, originalName: file.originalName,
    mimeType: file.mimeType, size: file.size, createdAt: file.createdAt, updatedAt: file.updatedAt };
}

async function managed(model, id, user, name) {
  const item = await model.findOne({ _id: id, ...courseScope(user) });
  if (!item) fail(404, name + ' not found.');
  return item;
}

async function destination(user, id, instructor) {
  if (!id) return null;
  const folder = await managed(LibraryFolder, id, user, 'Folder');
  if (instructor && String(folder.instructor) !== String(instructor)) fail(400, 'Choose a folder owned by the same instructor.');
  return folder;
}

const folders = asyncHandler(async (req, res) => {
  const folders = await LibraryFolder.find(courseScope(req.user)).sort({ name: 1, _id: 1 }).lean();
  res.json({ folders });
});

const createFolder = asyncHandler(async (req, res) => {
  const parent = await destination(req.user, req.body.parentId);
  const folder = await LibraryFolder.create({ name: req.body.name,
    instructor: parent?.instructor ?? req.user.id, parent: parent?._id ?? null });
  await auditAdmin(req, 'create_library_folder', 'LibraryFolder', folder.id, 'Created a library folder.');
  res.status(201).json({ folder });
});

const updateFolder = asyncHandler(async (req, res) => {
  const folder = await managed(LibraryFolder, req.params.id, req.user, 'Folder');
  if (req.body.parentId !== undefined) {
    const parent = await destination(req.user, req.body.parentId, folder.instructor);
    // Check the complete ancestry so a move cannot create a cycle.
    if (parent) {
      const tree = await LibraryFolder.find({ instructor: folder.instructor }).select('parent').lean();
      const parents = new Map(tree.map(node => [String(node._id), node.parent]));
      const seen = new Set([folder.id]);
      let current = parent._id;
      while (current) {
        const id = String(current);
        if (seen.has(id)) fail(400, 'A folder cannot be moved inside itself or its descendants.');
        seen.add(id);
        current = parents.get(id);
      }
    }
    folder.parent = parent?._id ?? null;
  }
  if (req.body.name !== undefined) folder.name = req.body.name;
  await folder.save();
  await auditAdmin(req, 'update_library_folder', 'LibraryFolder', folder.id, 'Updated a library folder.');
  res.json({ folder });
});

const deleteFolder = asyncHandler(async (req, res) => {
  const folder = await managed(LibraryFolder, req.params.id, req.user, 'Folder');
  const [child, file] = await Promise.all([
    LibraryFolder.exists({ parent: folder._id }), LibraryFile.exists({ folder: folder._id }),
  ]);
  if (child || file) fail(400, 'Move or delete the folder contents first.');
  await folder.deleteOne();
  await auditAdmin(req, 'delete_library_folder', 'LibraryFolder', folder.id, 'Deleted a library folder.');
  res.json({ message: 'Folder deleted.' });
});

const files = asyncHandler(async (req, res) => {
  const filter = { ...courseScope(req.user) };
  if (req.query.folderId) {
    const folder = await destination(req.user, req.query.folderId);
    filter.folder = folder._id;
  }
  const files = await LibraryFile.find(filter).select(fileFields).sort({ createdAt: -1 }).lean();
  res.json({ files });
});

const createFile = asyncHandler(async (req, res) => {
  if (!req.file) fail(400, 'Choose a file to upload.');
  let file;
  try {
    const folder = await destination(req.user, req.body.folderId);
    file = await LibraryFile.create({
      instructor: folder?.instructor ?? req.user.id, folder: folder?._id ?? null,
      originalName: req.file.originalname, storedName: req.file.filename, mimeType: req.file.mimetype, size: req.file.size,
    });
  } catch (error) {
    await removeUnusedFile(req.file.filename);
    throw error;
  }
  await auditAdmin(req, 'upload_library_file', 'LibraryFile', file.id, 'Uploaded a library file.');
  res.status(201).json({ file: fileResponse(file) });
});

const updateFile = asyncHandler(async (req, res) => {
  const file = await managed(LibraryFile, req.params.id, req.user, 'File');
  if (req.body.folderId !== undefined) {
    const folder = await destination(req.user, req.body.folderId, file.instructor);
    file.folder = folder?._id ?? null;
  }
  if (req.body.originalName !== undefined) file.originalName = req.body.originalName;
  await file.save();
  await auditAdmin(req, 'update_library_file', 'LibraryFile', file.id, 'Updated a library file.');
  res.json({ file: fileResponse(file) });
});

const deleteFile = asyncHandler(async (req, res) => {
  const file = await managed(LibraryFile, req.params.id, req.user, 'File');
  await file.deleteOne();
  await removeUnusedFile(file.storedName);
  await auditAdmin(req, 'delete_library_file', 'LibraryFile', file.id, 'Deleted a library file.');
  res.json({ message: 'File deleted.' });
});

const access = asyncHandler(async (req, res) => {
  const file = await managed(LibraryFile, req.params.id, req.user, 'File');
  res.json({ fileUrl: signedFile({ purpose: 'library', fileId: file.id, viewerId: req.user.id }) });
});

async function libraryFile(payload) {
  const User = require('../models/User');
  const user = await User.findById(payload.viewerId);
  if (!user || !['admin', 'instructor'].includes(user.role)) fail(404, 'File not found');
  return (await managed(LibraryFile, payload.fileId, user, 'File')).storedName;
}

module.exports = { folders, createFolder, updateFolder, deleteFolder, files, createFile, updateFile, deleteFile, access, libraryFile };
