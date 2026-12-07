const Job = require('../models/Job');
const Service = require('../models/Service');
const Product = require('../models/Product');
const ForumPost = require('../models/ForumPost');
const HelpRequest = require('../models/HelpRequest');
const Application = require('../models/Application');
const Request = require('../models/Request');
const Notification = require('../models/Notification');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { validateImageInput } = require('../utils/sanitize');

const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user.toSafeObject() }, 'Profile loaded.');
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, location, bio, skills, avatar } = req.body;

  if (name !== undefined) {
    if (!String(name).trim() || String(name).trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    req.user.name = String(name).trim();
  }
  if (phone !== undefined) req.user.phone = String(phone).trim();
  if (location !== undefined) req.user.location = String(location).trim();
  if (bio !== undefined) req.user.bio = String(bio).trim();
  if (skills !== undefined) {
    const parsedSkills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    req.user.skills = parsedSkills.slice(0, 15);
  }
  if (avatar !== undefined) {
    req.user.avatar = validateImageInput(avatar);
  }

  await req.user.save();
  sendSuccess(res, { user: req.user.toSafeObject() }, 'Profile updated successfully.');
});

const getDashboardOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    myJobsCount,
    myApplicationsCount,
    myServicesCount,
    myProductsCount,
    myPostsCount,
    myHelpRequestsCount,
    sentRequestsCount,
    receivedPendingRequestsCount,
    unreadNotificationsCount,
    recentApplications,
    recentRequests,
  ] = await Promise.all([
    Job.countDocuments({ creator: userId }),
    Application.countDocuments({ applicant: userId }),
    Service.countDocuments({ provider: userId }),
    Product.countDocuments({ seller: userId }),
    ForumPost.countDocuments({ author: userId }),
    HelpRequest.countDocuments({ requester: userId }),
    Request.countDocuments({ fromUser: userId }),
    Request.countDocuments({ toUser: userId, status: 'Pending' }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
    Application.find({ applicant: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('job', 'title location status salary'),
    Request.find({ $or: [{ fromUser: userId }, { toUser: userId }] })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('fromUser', 'name role location')
      .populate('toUser', 'name role location')
      .populate('service', 'title category')
      .populate('product', 'name price')
      .populate('helpRequest', 'title category'),
  ]);

  sendSuccess(res, {
    stats: {
      myJobsCount,
      myApplicationsCount,
      myServicesCount,
      myProductsCount,
      myPostsCount,
      myHelpRequestsCount,
      sentRequestsCount,
      receivedPendingRequestsCount,
      unreadNotificationsCount,
    },
    recentApplications,
    recentRequests,
  });
});

module.exports = { getProfile, updateProfile, getDashboardOverview };
