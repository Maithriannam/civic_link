const Job = require('../models/Job');
const Service = require('../models/Service');
const Product = require('../models/Product');
const ForumPost = require('../models/ForumPost');
const HelpRequest = require('../models/HelpRequest');
const User = require('../models/User');
const { asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { escapeRegex, publicUserSummary } = require('../utils/sanitize');

const getHomeHighlights = asyncHandler(async (req, res) => {
  const [
    featuredJobs,
    featuredServices,
    featuredProducts,
    communityHighlights,
    helpHighlights,
    activeJobsCount,
    servicesCount,
    productsCount,
    membersCount,
  ] = await Promise.all([
    Job.find({ isModeratedHidden: false, isArchived: false, status: { $ne: 'Completed' } })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('creator', 'name role location avatar'),
    Service.find({ isModeratedHidden: false, isActive: true })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('provider', 'name role location avatar'),
    Product.find({ isModeratedHidden: false, isAvailable: true })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('seller', 'name role location avatar'),
    ForumPost.find({ isModeratedHidden: false })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('author', 'name role location avatar'),
    HelpRequest.find({ isModeratedHidden: false, status: 'Pending' })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('requester', 'name role location avatar'),
    Job.countDocuments({ isModeratedHidden: false, isArchived: false, status: { $ne: 'Completed' } }),
    Service.countDocuments({ isModeratedHidden: false, isActive: true }),
    Product.countDocuments({ isModeratedHidden: false, isAvailable: true }),
    User.countDocuments({ isActive: true }),
  ]);

  sendSuccess(res, {
    featuredJobs: featuredJobs.map((j) => ({ ...j.toObject(), creator: publicUserSummary(j.creator) })),
    featuredServices: featuredServices.map((s) => ({
      ...s.toObject(),
      provider: publicUserSummary(s.provider),
    })),
    featuredProducts: featuredProducts.map((p) => ({
      ...p.toObject(),
      seller: publicUserSummary(p.seller),
    })),
    communityHighlights: communityHighlights.map((c) => ({
      ...c.toObject(),
      author: publicUserSummary(c.author),
      likesCount: c.likes.length,
    })),
    helpHighlights: helpHighlights.map((h) => ({
      ...h.toObject(),
      requester: h.isAnonymous
        ? { _id: null, name: 'Community Member (Anonymous)', location: h.location }
        : publicUserSummary(h.requester),
    })),
    stats: {
      activeJobsCount,
      servicesCount,
      productsCount,
      membersCount,
    },
  });
});

const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return sendSuccess(res, { jobs: [], services: [], products: [], posts: [], helpRequests: [] });
  }
  const rx = escapeRegex(q);
  const regex = { $regex: rx, $options: 'i' };

  const [jobs, services, products, posts, helpRequests] = await Promise.all([
    Job.find({
      isModeratedHidden: false,
      isArchived: false,
      $or: [{ title: regex }, { description: regex }, { location: regex }, { category: regex }],
    })
      .limit(5)
      .select('title category location salary status'),
    Service.find({
      isModeratedHidden: false,
      isActive: true,
      $or: [{ title: regex }, { description: regex }, { location: regex }, { category: regex }],
    })
      .limit(5)
      .select('title category location price isFree'),
    Product.find({
      isModeratedHidden: false,
      isAvailable: true,
      $or: [{ name: regex }, { description: regex }, { location: regex }, { category: regex }],
    })
      .limit(5)
      .select('name category location price image'),
    ForumPost.find({
      isModeratedHidden: false,
      $or: [{ title: regex }, { content: regex }, { location: regex }],
    })
      .limit(5)
      .select('title category location createdAt'),
    HelpRequest.find({
      isModeratedHidden: false,
      $or: [{ title: regex }, { description: regex }, { location: regex }],
    })
      .limit(5)
      .select('title category helpType location status'),
  ]);

  sendSuccess(res, { jobs, services, products, posts, helpRequests });
});

module.exports = { getHomeHighlights, globalSearch };
