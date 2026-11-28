const path = require('node:path');
const jwt = require('jsonwebtoken');
const { UPLOAD_DIR } = require('../middleware/upload');

// Only server-generated names can reach the private uploads directory.
function signedFile(payload) {
  return '/api/files/' + jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5m' });
}

function serveFile(res, storedName) {
  if (!storedName || !/^[a-f0-9]{32}\.(pdf|mp4|png|jpe?g)$/i.test(storedName)) {
    return res.status(404).json({ message: 'File not found' });
  }
  res.set('Content-Disposition', 'inline');
  res.set('Cache-Control', 'private, no-store');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.removeHeader('X-Frame-Options');
  const origins = process.env.CLIENT_URL.split(',').map(origin => origin.trim()).filter(Boolean).join(' ');
  res.set('Content-Security-Policy', 'frame-ancestors ' + origins);
  return res.sendFile(path.join(UPLOAD_DIR, storedName), error => {
    if (error && !res.headersSent) res.status(404).json({ message: 'File not found' });
  });
}

module.exports = { signedFile, serveFile };
