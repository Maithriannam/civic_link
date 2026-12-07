const Product = require('../models/Product');
const Request = require('../models/Request');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex, isValidObjectId, validateImageInput, publicUserSummary } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12);
  const { search, category, location, availableOnly, mine } = req.query;

  const filter = {};
  if (mine === 'true' && req.user) {
    filter.seller = req.user._id;
  } else {
    filter.isModeratedHidden = false;
    if (availableOnly === 'true') filter.isAvailable = true;
  }

  if (category && category !== 'All') filter.category = category;
  if (location && location.trim()) {
    filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
  }
  if (search && search.trim()) {
    const rx = escapeRegex(search.trim());
    filter.$or = [
      { name: { $regex: rx, $options: 'i' } },
      { description: { $regex: rx, $options: 'i' } },
      { category: { $regex: rx, $options: 'i' } },
      { location: { $regex: rx, $options: 'i' } },
    ];
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('seller', 'name role location avatar'),
    Product.countDocuments(filter),
  ]);

  const formatted = products.map((product) => {
    const obj = product.toObject();
    obj.seller = publicUserSummary(product.seller);
    return obj;
  });

  sendSuccess(
    res,
    { products: formatted, categories: Product.CATEGORIES },
    'Products fetched successfully.',
    200,
    buildPaginationMeta(total, page, limit)
  );
});

const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid product ID.', 400);

  const product = await Product.findById(id).populate(
    'seller',
    'name role location bio avatar phone email'
  );
  if (!product) throw new AppError('Product not found.', 404);

  if (
    product.isModeratedHidden &&
    (!req.user || (req.user.role !== 'admin' && String(product.seller._id) !== String(req.user._id)))
  ) {
    throw new AppError('This product is currently unavailable.', 404);
  }

  let existingRequest = null;
  let canSeeContact = false;

  if (req.user) {
    const isOwnerOrAdmin =
      String(product.seller._id) === String(req.user._id) || req.user.role === 'admin';
    existingRequest = await Request.findOne({
      requestType: 'product',
      fromUser: req.user._id,
      product: product._id,
    }).sort({ createdAt: -1 });

    if (
      isOwnerOrAdmin ||
      (existingRequest && ['Accepted', 'Completed'].includes(existingRequest.status))
    ) {
      canSeeContact = true;
    }
  }

  const obj = product.toObject();
  const sellerSummary = publicUserSummary(product.seller);
  if (canSeeContact && product.seller) {
    sellerSummary.phone = product.seller.phone || '';
    sellerSummary.email = product.seller.email || '';
  }
  obj.seller = sellerSummary;
  obj.contactUnlocked = canSeeContact;

  sendSuccess(res, { product: obj, existingRequest });
});

const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, category, image, location, isAvailable } = req.body;

  if (!name || !description || price === undefined || !category || !location) {
    throw new AppError('Name, description, price, category, and location are required.', 400);
  }

  const safeImage = validateImageInput(image);
  const numericPrice = Math.max(0, Number(price));
  if (Number.isNaN(numericPrice)) {
    throw new AppError('Price must be a valid number.', 400);
  }

  const product = await Product.create({
    name,
    description,
    price: numericPrice,
    category,
    image: safeImage,
    location,
    seller: req.user._id,
    isAvailable: isAvailable === undefined ? true : Boolean(isAvailable),
  });

  await product.populate('seller', 'name role location avatar');
  const obj = product.toObject();
  obj.seller = publicUserSummary(product.seller);

  sendSuccess(res, { product: obj }, 'Product listed successfully.', 201);
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid product ID.', 400);

  const product = await Product.findById(id);
  if (!product) throw new AppError('Product not found.', 404);

  const isOwner = String(product.seller) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the seller or administrator can update this product.', 403);
  }

  const { name, description, price, category, image, location, isAvailable } = req.body;
  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) {
    const num = Math.max(0, Number(price));
    if (Number.isNaN(num)) throw new AppError('Invalid price value.', 400);
    product.price = num;
  }
  if (category !== undefined) product.category = category;
  if (image !== undefined) product.image = validateImageInput(image);
  if (location !== undefined) product.location = location;
  if (isAvailable !== undefined) product.isAvailable = Boolean(isAvailable);

  await product.save();
  await product.populate('seller', 'name role location avatar');
  const obj = product.toObject();
  obj.seller = publicUserSummary(product.seller);

  sendSuccess(res, { product: obj }, 'Product updated successfully.');
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid product ID.', 400);

  const product = await Product.findById(id);
  if (!product) throw new AppError('Product not found.', 404);

  const isOwner = String(product.seller) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the seller or administrator can delete this product.', 403);
  }

  await Request.deleteMany({ product: product._id });
  await product.deleteOne();

  sendSuccess(res, {}, 'Product deleted successfully.');
});

const contactSeller = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid product ID.', 400);

  const product = await Product.findById(id);
  if (!product || product.isModeratedHidden || !product.isAvailable) {
    throw new AppError('Product is not currently available.', 404);
  }
  if (String(product.seller) === String(req.user._id)) {
    throw new AppError('You cannot send a buyer inquiry for your own product.', 400);
  }

  const existing = await Request.findOne({
    requestType: 'product',
    fromUser: req.user._id,
    product: product._id,
    status: { $in: ['Pending', 'Accepted'] },
  });
  if (existing) {
    throw new AppError('You already have an active inquiry for this product.', 409);
  }

  const message = String(req.body.message || '').trim();
  if (!message) {
    throw new AppError('Please include a message for the seller.', 400);
  }

  const requestDoc = await Request.create({
    requestType: 'product',
    fromUser: req.user._id,
    toUser: product.seller,
    product: product._id,
    message,
    offeredAmount: req.body.offeredAmount ? Math.max(0, Number(req.body.offeredAmount)) : product.price,
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        note: 'Product purchase inquiry submitted',
      },
    ],
  });

  await createNotification({
    recipient: product.seller,
    actor: req.user._id,
    type: 'product_request',
    title: 'New Product Inquiry',
    message: `${req.user.name} is interested in buying "${product.name}".`,
    link: '/requests',
  });

  sendSuccess(
    res,
    { request: requestDoc },
    'Inquiry sent to seller! Contact details unlock once the seller accepts.',
    201
  );
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  contactSeller,
};
