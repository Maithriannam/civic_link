const HelpRequest = require('../models/HelpRequest');
const Request = require('../models/Request');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex, isValidObjectId, publicUserSummary } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

function formatHelpRequestForViewer(doc, viewer) {
  const obj = doc.toObject();
  const requesterId = doc.requester?._id || doc.requester;
  const helperId = doc.acceptedHelper?._id || doc.acceptedHelper;

  const isOwner = viewer && String(requesterId) === String(viewer._id);
  const isAdmin = viewer && viewer.role === 'admin';
  const isAcceptedHelper = viewer && helperId && String(helperId) === String(viewer._id);

  if (doc.isAnonymous && !isOwner && !isAdmin && !isAcceptedHelper) {
    obj.requester = {
      _id: null,
      name: 'Community Member (Anonymous)',
      role: 'citizen',
      location: doc.location,
      avatar: '',
    };
  } else {
    obj.requester = publicUserSummary(doc.requester);
    if ((isAcceptedHelper || isOwner || isAdmin) && doc.requester) {
      obj.requester.phone = doc.requester.phone || '';
      obj.requester.email = doc.requester.email || '';
    }
  }

  if (doc.acceptedHelper) {
    obj.acceptedHelper = publicUserSummary(doc.acceptedHelper);
  }
  obj.contactUnlocked = Boolean(isOwner || isAdmin || isAcceptedHelper);
  return obj;
}

const listHelpRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12);
  const { search, category, location, helpType, status, mine } = req.query;

  const filter = {};
  if (mine === 'true' && req.user) {
    filter.requester = req.user._id;
  } else {
    filter.isModeratedHidden = false;
  }

  if (category && category !== 'All') filter.category = category;
  if (helpType && ['free', 'paid'].includes(helpType)) filter.helpType = helpType;
  if (status && status !== 'All') filter.status = status;
  if (location && location.trim()) {
    filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
  }
  if (search && search.trim()) {
    const rx = escapeRegex(search.trim());
    filter.$or = [
      { title: { $regex: rx, $options: 'i' } },
      { description: { $regex: rx, $options: 'i' } },
      { category: { $regex: rx, $options: 'i' } },
      { location: { $regex: rx, $options: 'i' } },
    ];
  }

  const [helpRequests, total] = await Promise.all([
    HelpRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('requester', 'name role location avatar phone email')
      .populate('acceptedHelper', 'name role location avatar'),
    HelpRequest.countDocuments(filter),
  ]);

  const formatted = helpRequests.map((item) => formatHelpRequestForViewer(item, req.user));

  sendSuccess(
    res,
    { helpRequests: formatted, categories: HelpRequest.CATEGORIES },
    'Help requests fetched successfully.',
    200,
    buildPaginationMeta(total, page, limit)
  );
});

const getHelpRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid help request ID.', 400);

  const helpReq = await HelpRequest.findById(id)
    .populate('requester', 'name role location avatar phone email')
    .populate('acceptedHelper', 'name role location avatar');

  if (!helpReq) throw new AppError('Help request not found.', 404);

  if (
    helpReq.isModeratedHidden &&
    (!req.user || (req.user.role !== 'admin' && String(helpReq.requester._id) !== String(req.user._id)))
  ) {
    throw new AppError('This help request is currently unavailable.', 404);
  }

  let myOffer = null;
  if (req.user) {
    myOffer = await Request.findOne({
      requestType: 'help',
      fromUser: req.user._id,
      helpRequest: helpReq._id,
    }).sort({ createdAt: -1 });
  }

  sendSuccess(res, {
    helpRequest: formatHelpRequestForViewer(helpReq, req.user),
    myOffer,
  });
});

const createHelpRequest = asyncHandler(async (req, res) => {
  const { title, description, category, location, helpType, budget, urgency, image, isAnonymous } = req.body;
  if (!title || !description || !category || !location) {
    throw new AppError('Title, description, category, and location are required.', 400);
  }

  const type = helpType === 'paid' ? 'paid' : 'free';
  const numericBudget = type === 'paid' ? Math.max(0, Number(budget) || 0) : 0;

  const helpReq = await HelpRequest.create({
    title,
    description,
    category,
    location,
    helpType: type,
    budget: numericBudget,
    urgency: ['Low', 'Normal', 'Urgent'].includes(urgency) ? urgency : 'Normal',
    image: image || '',
    requester: req.user._id,
    isAnonymous: Boolean(isAnonymous),
  });

  await helpReq.populate('requester', 'name role location avatar');
  sendSuccess(
    res,
    { helpRequest: formatHelpRequestForViewer(helpReq, req.user) },
    'Help request posted successfully.',
    201
  );
});

const updateHelpRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid help request ID.', 400);

  const helpReq = await HelpRequest.findById(id);
  if (!helpReq) throw new AppError('Help request not found.', 404);

  const isOwner = String(helpReq.requester) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the requester or administrator can update this request.', 403);
  }

  const { title, description, category, location, helpType, budget, urgency, image, isAnonymous, status } = req.body;
  if (title !== undefined) helpReq.title = title;
  if (description !== undefined) helpReq.description = description;
  if (category !== undefined) helpReq.category = category;
  if (location !== undefined) helpReq.location = location;
  if (helpType !== undefined) helpReq.helpType = helpType === 'paid' ? 'paid' : 'free';
  if (budget !== undefined) helpReq.budget = helpReq.helpType === 'paid' ? Math.max(0, Number(budget) || 0) : 0;
  if (urgency !== undefined) helpReq.urgency = urgency;
  if (image !== undefined) helpReq.image = image;
  if (isAnonymous !== undefined) helpReq.isAnonymous = Boolean(isAnonymous);
  if (status !== undefined) {
    if (!['Pending', 'Accepted', 'Rejected', 'Completed'].includes(status)) {
      throw new AppError('Invalid status value.', 400);
    }
    helpReq.status = status;
  }

  await helpReq.save();
  await helpReq.populate('requester', 'name role location avatar');
  sendSuccess(res, { helpRequest: formatHelpRequestForViewer(helpReq, req.user) }, 'Help request updated.');
});

const deleteHelpRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid help request ID.', 400);

  const helpReq = await HelpRequest.findById(id);
  if (!helpReq) throw new AppError('Help request not found.', 404);

  const isOwner = String(helpReq.requester) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the requester or administrator can delete this request.', 403);
  }

  await Request.deleteMany({ helpRequest: helpReq._id });
  await helpReq.deleteOne();

  sendSuccess(res, {}, 'Help request deleted.');
});

const offerHelp = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid help request ID.', 400);

  const helpReq = await HelpRequest.findById(id);
  if (!helpReq || helpReq.isModeratedHidden) {
    throw new AppError('Help request not found.', 404);
  }
  if (helpReq.status === 'Completed' || helpReq.status === 'Rejected') {
    throw new AppError('This help request is no longer open.', 400);
  }
  if (String(helpReq.requester) === String(req.user._id)) {
    throw new AppError('You cannot volunteer for your own help request.', 400);
  }

  const existing = await Request.findOne({
    requestType: 'help',
    fromUser: req.user._id,
    helpRequest: helpReq._id,
    status: { $in: ['Pending', 'Accepted'] },
  });
  if (existing) {
    throw new AppError('You have already offered help for this request.', 409);
  }

  const message = String(req.body.message || '').trim();
  if (!message) {
    throw new AppError('Please write a short message explaining how you can help.', 400);
  }

  const requestDoc = await Request.create({
    requestType: 'help',
    fromUser: req.user._id,
    toUser: helpReq.requester,
    helpRequest: helpReq._id,
    message,
    offeredAmount: req.body.offeredAmount !== undefined ? Math.max(0, Number(req.body.offeredAmount)) : helpReq.budget,
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        note: 'Volunteer/assistance offer submitted',
      },
    ],
  });

  await createNotification({
    recipient: helpReq.requester,
    actor: req.user._id,
    type: 'help_offer',
    title: 'New Help Offer Received',
    message: `${req.user.name} offered to help with "${helpReq.title}".`,
    link: '/requests',
  });

  sendSuccess(
    res,
    { request: requestDoc },
    'Your offer to help has been sent! Private contact info unlocks once accepted.',
    201
  );
});

module.exports = {
  listHelpRequests,
  getHelpRequest,
  createHelpRequest,
  updateHelpRequest,
  deleteHelpRequest,
  offerHelp,
};
