const User = require('../models/User');
const Job = require('../models/Job');
const Service = require('../models/Service');
const Product = require('../models/Product');
const ForumPost = require('../models/ForumPost');
const Comment = require('../models/Comment');
const HelpRequest = require('../models/HelpRequest');
const Report = require('../models/Report');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex, isValidObjectId } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

const MODEL_MAP = {
  Job: { model: Job, ownerField: 'creator', label: 'job listing' },
  Service: { model: Service, ownerField: 'provider', label: 'service listing' },
  Product: { model: Product, ownerField: 'seller', label: 'product listing' },
  ForumPost: { model: ForumPost, ownerField: 'author', label: 'forum post' },
  Comment: { model: Comment, ownerField: 'author', label: 'comment' },
  HelpRequest: { model: HelpRequest, ownerField: 'requester', label: 'help request' },
};

const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalJobs,
    activeJobs,
    totalServices,
    totalProducts,
    totalForumPosts,
    totalHelpRequests,
    pendingReports,
    recentUsers,
    recentReports,
  ] = await Promise.all([
    User.countDocuments(),
    Job.countDocuments(),
    Job.countDocuments({ status: { $in: ['Open', 'In Progress'] }, isArchived: false, isModeratedHidden: false }),
    Service.countDocuments(),
    Product.countDocuments(),
    ForumPost.countDocuments(),
    HelpRequest.countDocuments(),
    Report.countDocuments({ status: 'Pending' }),
    User.find().sort({ createdAt: -1 }).limit(5).select('-password'),
    Report.find({ status: 'Pending' })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('reporter', 'name email'),
  ]);

  sendSuccess(res, {
    stats: {
      totalUsers,
      totalJobs,
      activeJobs,
      totalServices,
      totalProducts,
      totalForumPosts,
      totalHelpRequests,
      pendingReports,
    },
    recentUsers,
    recentReports,
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const { search, role, status } = req.query;

  const filter = {};
  if (role && ['citizen', 'provider', 'admin'].includes(role)) filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'disabled') filter.isActive = false;
  if (search && search.trim()) {
    const rx = escapeRegex(search.trim());
    filter.$or = [
      { name: { $regex: rx, $options: 'i' } },
      { email: { $regex: rx, $options: 'i' } },
      { location: { $regex: rx, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-password'),
    User.countDocuments(filter),
  ]);

  sendSuccess(res, { users }, 'Users loaded.', 200, buildPaginationMeta(total, page, limit));
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid user ID.', 400);

  if (String(id) === String(req.user._id)) {
    throw new AppError('You cannot disable your own administrator account.', 400);
  }

  const user = await User.findById(id).select('-password');
  if (!user) throw new AppError('User not found.', 404);

  user.isActive = !user.isActive;
  await user.save();

  sendSuccess(
    res,
    { user },
    `User account ${user.isActive ? 'reactivated' : 'disabled'} successfully.`
  );
});

const listModerationContent = asyncHandler(async (req, res) => {
  const [jobs, services, products, posts, helpRequests] = await Promise.all([
    Job.find().sort({ createdAt: -1 }).limit(30).populate('creator', 'name email'),
    Service.find().sort({ createdAt: -1 }).limit(30).populate('provider', 'name email'),
    Product.find().sort({ createdAt: -1 }).limit(30).populate('seller', 'name email'),
    ForumPost.find().sort({ createdAt: -1 }).limit(30).populate('author', 'name email'),
    HelpRequest.find().sort({ createdAt: -1 }).limit(30).populate('requester', 'name email'),
  ]);

  sendSuccess(res, { jobs, services, products, posts, helpRequests });
});

const moderateContent = asyncHandler(async (req, res) => {
  const { targetType, targetId } = req.params;
  const { action } = req.body; // 'hide', 'unhide', 'delete'

  const config = MODEL_MAP[targetType];
  if (!config) throw new AppError('Invalid target content type.', 400);
  if (!isValidObjectId(targetId)) throw new AppError('Invalid target ID.', 400);
  if (!['hide', 'unhide', 'delete'].includes(action)) {
    throw new AppError('Action must be hide, unhide, or delete.', 400);
  }

  const item = await config.model.findById(targetId);
  if (!item) throw new AppError(`${config.label} not found.`, 404);

  const ownerId = item[config.ownerField];

  if (action === 'delete') {
    await item.deleteOne();
    await createNotification({
      recipient: ownerId,
      actor: req.user._id,
      type: 'moderation',
      title: 'Content Removed by Admin',
      message: `Your ${config.label} was removed following moderation review.`,
      link: '/dashboard',
    });
    return sendSuccess(res, {}, `${config.label} permanently deleted.`);
  }

  item.isModeratedHidden = action === 'hide';
  await item.save();

  if (action === 'hide') {
    await createNotification({
      recipient: ownerId,
      actor: req.user._id,
      type: 'moderation',
      title: 'Content Hidden by Admin',
      message: `Your ${config.label} has been hidden pending community guideline review.`,
      link: '/dashboard',
    });
  }

  sendSuccess(
    res,
    { item },
    `${config.label} ${action === 'hide' ? 'hidden from public view' : 'restored to public view'}.`
  );
});

const listReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reporter', 'name email role')
      .populate('reviewedBy', 'name'),
    Report.countDocuments(filter),
  ]);

  // Attach snippet of target item for context
  const enriched = await Promise.all(
    reports.map(async (r) => {
      const obj = r.toObject();
      const cfg = MODEL_MAP[r.targetType];
      if (cfg) {
        const target = await cfg.model.findById(r.targetId).lean();
        obj.targetPreview = target
          ? target.title || target.name || target.content || 'Content'
          : '[Deleted Content]';
        obj.targetHidden = Boolean(target?.isModeratedHidden);
      }
      return obj;
    })
  );

  sendSuccess(res, { reports: enriched }, 'Reports loaded.', 200, buildPaginationMeta(total, page, limit));
});

const reviewReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, adminNotes = '', hideTarget = false } = req.body;

  if (!isValidObjectId(id)) throw new AppError('Invalid report ID.', 400);
  if (!['Reviewed', 'ActionTaken', 'Dismissed'].includes(status)) {
    throw new AppError('Invalid report status.', 400);
  }

  const report = await Report.findById(id);
  if (!report) throw new AppError('Report not found.', 404);

  report.status = status;
  report.adminNotes = String(adminNotes || '').trim();
  report.reviewedBy = req.user._id;
  report.reviewedAt = new Date();
  await report.save();

  if (hideTarget && MODEL_MAP[report.targetType]) {
    const cfg = MODEL_MAP[report.targetType];
    const target = await cfg.model.findById(report.targetId);
    if (target) {
      target.isModeratedHidden = true;
      await target.save();
      await createNotification({
        recipient: target[cfg.ownerField],
        actor: req.user._id,
        type: 'moderation',
        title: 'Content Hidden After Report',
        message: `Your ${cfg.label} was hidden by moderation due to a reported issue (${report.reason}).`,
        link: '/dashboard',
      });
    }
  }

  sendSuccess(res, { report }, 'Report reviewed successfully.');
});

module.exports = {
  getDashboardStats,
  listUsers,
  toggleUserStatus,
  listModerationContent,
  moderateContent,
  listReports,
  reviewReport,
};
