const Service = require('../models/Service');
const Request = require('../models/Request');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex, isValidObjectId, publicUserSummary } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

const listServices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12);
  const { search, category, location, isFree, mine } = req.query;

  const filter = {};
  if (mine === 'true' && req.user) {
    filter.provider = req.user._id;
  } else {
    filter.isModeratedHidden = false;
    filter.isActive = true;
  }

  if (category && category !== 'All') filter.category = category;
  if (isFree === 'true') filter.isFree = true;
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

  const [services, total] = await Promise.all([
    Service.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('provider', 'name role location bio skills avatar'),
    Service.countDocuments(filter),
  ]);

  const formatted = services.map((service) => {
    const obj = service.toObject();
    // Privacy: never expose provider email/phone in public listings
    obj.provider = publicUserSummary(service.provider);
    return obj;
  });

  sendSuccess(
    res,
    { services: formatted, categories: Service.CATEGORIES },
    'Services fetched successfully.',
    200,
    buildPaginationMeta(total, page, limit)
  );
});

const getService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid service ID.', 400);

  const service = await Service.findById(id).populate(
    'provider',
    'name role location bio skills avatar phone email'
  );
  if (!service) throw new AppError('Service listing not found.', 404);

  if (
    service.isModeratedHidden &&
    (!req.user || (req.user.role !== 'admin' && String(service.provider._id) !== String(req.user._id)))
  ) {
    throw new AppError('This service listing is currently unavailable.', 404);
  }

  let existingRequest = null;
  let canSeeContact = false;

  if (req.user) {
    const isOwnerOrAdmin =
      String(service.provider._id) === String(req.user._id) || req.user.role === 'admin';
    existingRequest = await Request.findOne({
      requestType: 'service',
      fromUser: req.user._id,
      service: service._id,
    }).sort({ createdAt: -1 });

    if (
      isOwnerOrAdmin ||
      (existingRequest && ['Accepted', 'Completed'].includes(existingRequest.status))
    ) {
      canSeeContact = true;
    }
  }

  const obj = service.toObject();
  const providerSummary = publicUserSummary(service.provider);
  if (canSeeContact && service.provider) {
    providerSummary.phone = service.provider.phone || '';
    providerSummary.email = service.provider.email || '';
  }
  obj.provider = providerSummary;
  obj.contactUnlocked = canSeeContact;

  sendSuccess(res, { service: obj, existingRequest });
});

const createService = asyncHandler(async (req, res) => {
  const { title, description, category, price, isFree, priceUnit, location, availability, image } = req.body;

  if (!title || !description || !category || !location || !availability) {
    throw new AppError('Title, description, category, location, and availability are required.', 400);
  }

  const freeFlag = Boolean(isFree);
  const numericPrice = freeFlag ? 0 : Math.max(0, Number(price) || 0);

  const service = await Service.create({
    title,
    description,
    category,
    price: numericPrice,
    isFree: freeFlag,
    priceUnit: priceUnit || (freeFlag ? 'Free' : 'per visit'),
    location,
    availability,
    image: image || '',
    provider: req.user._id,
  });

  await service.populate('provider', 'name role location bio skills avatar');
  const obj = service.toObject();
  obj.provider = publicUserSummary(service.provider);

  sendSuccess(res, { service: obj }, 'Service listing created successfully.', 201);
});

const updateService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid service ID.', 400);

  const service = await Service.findById(id);
  if (!service) throw new AppError('Service listing not found.', 404);

  const isOwner = String(service.provider) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the service provider or administrator can update this service.', 403);
  }

  const { title, description, category, price, isFree, priceUnit, location, availability, image, isActive } = req.body;
  if (title !== undefined) service.title = title;
  if (description !== undefined) service.description = description;
  if (category !== undefined) service.category = category;
  if (isFree !== undefined) service.isFree = Boolean(isFree);
  if (price !== undefined) service.price = service.isFree ? 0 : Math.max(0, Number(price) || 0);
  if (service.isFree) service.price = 0;
  if (priceUnit !== undefined) service.priceUnit = priceUnit;
  if (location !== undefined) service.location = location;
  if (availability !== undefined) service.availability = availability;
  if (image !== undefined) service.image = image;
  if (isActive !== undefined) service.isActive = Boolean(isActive);

  await service.save();
  await service.populate('provider', 'name role location bio skills avatar');
  const obj = service.toObject();
  obj.provider = publicUserSummary(service.provider);

  sendSuccess(res, { service: obj }, 'Service updated successfully.');
});

const deleteService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid service ID.', 400);

  const service = await Service.findById(id);
  if (!service) throw new AppError('Service listing not found.', 404);

  const isOwner = String(service.provider) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the service provider or administrator can delete this service.', 403);
  }

  await Request.deleteMany({ service: service._id });
  await service.deleteOne();

  sendSuccess(res, {}, 'Service deleted successfully.');
});

const requestService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid service ID.', 400);

  const service = await Service.findById(id);
  if (!service || service.isModeratedHidden || !service.isActive) {
    throw new AppError('Service is not available.', 404);
  }
  if (String(service.provider) === String(req.user._id)) {
    throw new AppError('You cannot request your own service.', 400);
  }

  const existing = await Request.findOne({
    requestType: 'service',
    fromUser: req.user._id,
    service: service._id,
    status: { $in: ['Pending', 'Accepted'] },
  });
  if (existing) {
    throw new AppError('You already have an active request for this service.', 409);
  }

  const message = String(req.body.message || '').trim();
  if (!message) {
    throw new AppError('Please describe what you need help with.', 400);
  }

  const requestDoc = await Request.create({
    requestType: 'service',
    fromUser: req.user._id,
    toUser: service.provider,
    service: service._id,
    message,
    preferredDate: String(req.body.preferredDate || '').trim(),
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        note: 'Service request submitted',
      },
    ],
  });

  await createNotification({
    recipient: service.provider,
    actor: req.user._id,
    type: 'service_request',
    title: 'New Service Request',
    message: `${req.user.name} requested your service "${service.title}".`,
    link: '/requests',
  });

  sendSuccess(
    res,
    { request: requestDoc },
    'Service request sent! Provider contact details will unlock once accepted.',
    201
  );
});

module.exports = {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
  requestService,
};
