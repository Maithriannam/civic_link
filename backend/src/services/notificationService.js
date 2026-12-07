const Notification = require('../models/Notification');

async function createNotification({ recipient, actor = null, type, title, message, link = '' }) {
  if (!recipient) return null;
  if (actor && String(recipient) === String(actor)) return null;
  try {
    return await Notification.create({
      recipient,
      actor,
      type,
      title,
      message,
      link,
    });
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
}

module.exports = { createNotification };
