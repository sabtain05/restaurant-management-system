const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const uploadDir = path.join(__dirname, '../../uploads');
const mimeExtensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

router.post('/menu/image', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { dataUrl } = req.body;
  const match = typeof dataUrl === 'string' && dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return res.status(400).json({ message: 'Upload a JPG, PNG or WebP image.' });
  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 4 * 1024 * 1024) return res.status(400).json({ message: 'Image must be smaller than 4 MB.' });
  fs.mkdirSync(uploadDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${mimeExtensions[mime]}`;
  fs.writeFileSync(path.join(uploadDir, filename), buffer, { flag: 'wx' });
  res.status(201).json({ imageUrl: `${req.protocol}://${req.get('host')}/uploads/${filename}` });
}));

module.exports = router;
