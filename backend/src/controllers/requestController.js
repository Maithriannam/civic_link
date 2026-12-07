const Request = require('../models/Request');
const HelpRequest = require('../models/HelpRequest');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { isValidObjectId, publicUserSummary } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

function formatRequestWithPrivacy(doc, viewerId) {
  const obj = doc.toObject();
  const isUnlocked = ['Accepted', 'Completed'].includes(doc.status);
  const viewerIsSender = String(doc.fromUser._id || doc.fromUser) === String(viewerId);

  const safeFrom = publicUserSummary(doc.fromUser);
  const safeTo = publicUserSummary(doc.toUser);

  if (isUnlocked && doc.fromUser) {
    safeFrom.phone = doc.fromUser.phone || '';
    safeFrom.email = doc.fromUser.email || '';
  }

  if (doc.requestType === 'help' && doc.helpRequest?.isAnonymous && viewerIsSender && !isUnlocked) {
    safeTo.name = 'Community Member (Anonymous)';
    safeTo.avatar = '';
  } else if (isUnlocked && doc.toUser) {
    safeTo.phone = doc.toUser.phone || '';
    safeTo.email = doc.toUser.email || '';
  }

  obj.fromUser = safeFrom;
  obj.toUser = safeTo;
  obj.contactUnlocked = isUnlocked;
  return obj;
}

const getMyRequests = asyncHandler(async (req, res) => {
  const { type, status } = req.query;
  const baseFilter = {};
  if (type && ['service', 'product', 'help'].includes(type)) {
    baseFilter.requestType = type;
  }
  if (status && ['Pending', 'Accepted', 'Rejected', 'Completed'].includes(status)) {
    baseFilter.status = status;
  }

  const populateFields = [
    { path: 'fromUser', select: 'name role location avatar phone email' },
    { path: 'toUser', select: 'name role location avatar phone email' },
    { path: 'service', select: 'title category price isFree priceUnit location' },
    { path: 'product', select: 'name category price location image' },
    { path: 'helpRequest', select: 'title category helpType budget location isAnonymous status' },
  ];

  const [sentDocs, receivedDocs] = await Promise.all([
    Request.find({ ...baseFilter, fromUser: req.user._id })
      .sort({ createdAt: -1 })
      .populate(populateFields),
    Request.find({ ...baseFilter, toUser: req.user._id })
      .sort({ createdAt: -1 })
      .populate(populateFields),
  ]);

  const sent = sentDocs.map((doc) => formatRequestWithPrivacy(doc, req.user._id));
  const received = receivedDocs.map((doc) => formatRequestWithPrivacy(doc, req.user._id));

  sendSuccess(res, { sent, received });
});

const updateRequestStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, note = '' } = req.body;

  if (!isValidObjectId(id)) throw new AppError('Invalid request ID.', 400);
  if (!['Accepted', 'Rejected', 'Completed'].includes(status)) {
    throw new AppError('Status must be Accepted, Rejected, or Completed.', 400);
  }

  const requestDoc = await Request.findById(id)
    .populate('service', 'title')
    .populate('product', 'name')
    .populate('helpRequest', 'title');

  if (!requestDoc) throw new AppError('Request not found.', 404);

  const isRecipient = String(requestDoc.toUser) === String(req.user._id);
  const isSender = String(requestDoc.fromUser) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  // Authorization rules:
  // - Only recipient (or admin) can Accept or Reject a Pending request.
  // - Only recipient (or admin, or for help request the accepted sender/helper) can mark Completed once Accepted.
  if (['Accepted', 'Rejected'].includes(status)) {
    if (!isRecipient && !isAdmin) {
      throw new AppError('Only the request recipient can accept or reject this request.', 403);
    }
    if (requestDoc.status !== 'Pending') {
      throw new AppError(`Cannot change a ${requestDoc.status} request to ${status}.`, 400);
    }
  }

  if (status === 'Completed') {
    if (requestDoc.status !== 'Accepted') {
      throw new AppError('Only an Accepted request can be marked as Completed.', 400);
    }
    const canComplete = isRecipient || isAdmin || (requestDoc.requestType === 'help' && isSender);
    if (!canComplete) {
      throw new AppError('You are not authorized to complete this request.', 403);
    }
  }

  requestDoc.status = status;
  requestDoc.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: String(note || '').trim(),
  });
  await requestDoc.save();

  // Sync HelpRequest lifecycle when help offer is accepted/completed
  if (requestDoc.requestType === 'help' && requestDoc.helpRequest) {
    if (status === 'Accepted') {
      await HelpRequest.findByIdAndUpdate(requestDoc.helpRequest._id, {
        status: 'Accepted',
        acceptedHelper: requestDoc.fromUser,
      });
    } else if (status === 'Completed') {
      await HelpRequest.findByIdAndUpdate(requestDoc.helpRequest._id, {
        status: 'Completed',
      });
    }
  }

  const itemTitle =
    requestDoc.service?.title ||
    requestDoc.product?.name ||
    requestDoc.helpRequest?.title ||
    'your request';

  const notifyRecipient = isRecipient ? requestDoc.fromUser : requestDoc.toUser;
  await createNotification({
    recipient: notifyRecipient,
    actor: req.user._id,
    type: 'request_status',
    title: `Request ${status}`,
    message: `Your request regarding "${itemTitle}" is now ${status}.`,
    link: '/requests',
  });

  const populated = await Request.findById(requestDoc._id)
    .populate('fromUser', 'name role location avatar phone email')
    .populate('toUser', 'name role location avatar phone email')
    .populate('service', 'title category price isFree priceUnit location')
    .populate('product', 'name category price location image')
    .populate('helpRequest', 'title category helpType budget location isAnonymous status');

  sendSuccess(
    res,
    { request: formatRequestWithPrivacy(populated, req.user._id) },
    `Request marked as ${status}.`
  );
});

module.exports = { getMyRequests, updateRequestStatus };
