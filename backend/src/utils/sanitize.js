const mongoose = require('mongoose');

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

function validateImageInput(image) {
  if (!image || typeof image !== 'string') return '';
  const trimmed = image.trim();
  if (!trimmed) return '';
  if (trimmed.length > 2 * 1024 * 1024) {
    throw Object.assign(new Error('Image payload is too large. Please keep images under 1.5MB.'), {
      statusCode: 400,
    });
  }
  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) return trimmed;
  if (/^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  throw Object.assign(new Error('Invalid image format. Upload a PNG/JPG/WEBP image or provide an https:// URL.'), {
    statusCode: 400,
  });
}

function publicUserSummary(userDoc) {
  if (!userDoc) return null;
  return {
    _id: userDoc._id,
    name: userDoc.name,
    role: userDoc.role,
    location: userDoc.location || '',
    bio: userDoc.bio || '',
    skills: Array.isArray(userDoc.skills) ? userDoc.skills : [],
    avatar: userDoc.avatar || '',
  };
}

module.exports = {
  escapeRegex,
  isValidObjectId,
  validateImageInput,
  publicUserSummary,
};
