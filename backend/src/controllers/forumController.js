const ForumPost = require('../models/ForumPost');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex, isValidObjectId, validateImageInput, publicUserSummary } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

const listPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10);
  const { search, category, location, mine } = req.query;

  const filter = {};
  if (mine === 'true' && req.user) {
    filter.author = req.user._id;
  } else {
    filter.isModeratedHidden = false;
  }

  if (category && category !== 'All') filter.category = category;
  if (location && location.trim()) {
    filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
  }
  if (search && search.trim()) {
    const rx = escapeRegex(search.trim());
    filter.$or = [
      { title: { $regex: rx, $options: 'i' } },
      { content: { $regex: rx, $options: 'i' } },
      { location: { $regex: rx, $options: 'i' } },
    ];
  }

  const [posts, total] = await Promise.all([
    ForumPost.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name role location avatar'),
    ForumPost.countDocuments(filter),
  ]);

  const formatted = posts.map((post) => {
    const obj = post.toObject();
    obj.author = publicUserSummary(post.author);
    obj.likesCount = post.likes.length;
    obj.isLikedByMe = req.user ? post.likes.some((id) => String(id) === String(req.user._id)) : false;
    return obj;
  });

  sendSuccess(
    res,
    { posts: formatted, categories: ForumPost.CATEGORIES },
    'Forum posts fetched successfully.',
    200,
    buildPaginationMeta(total, page, limit)
  );
});

const getPost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid post ID.', 400);

  const post = await ForumPost.findById(id).populate('author', 'name role location avatar');
  if (!post) throw new AppError('Forum post not found.', 404);

  if (
    post.isModeratedHidden &&
    (!req.user || (req.user.role !== 'admin' && String(post.author._id) !== String(req.user._id)))
  ) {
    throw new AppError('This post is currently unavailable.', 404);
  }

  const comments = await Comment.find({ post: post._id, isModeratedHidden: false })
    .sort({ createdAt: 1 })
    .populate('author', 'name role location avatar');

  const obj = post.toObject();
  obj.author = publicUserSummary(post.author);
  obj.likesCount = post.likes.length;
  obj.isLikedByMe = req.user ? post.likes.some((uid) => String(uid) === String(req.user._id)) : false;

  const formattedComments = comments.map((c) => {
    const cObj = c.toObject();
    cObj.author = publicUserSummary(c.author);
    return cObj;
  });

  sendSuccess(res, { post: obj, comments: formattedComments });
});

const createPost = asyncHandler(async (req, res) => {
  const { title, content, category, location, image } = req.body;
  if (!title || !content) {
    throw new AppError('Post title and content are required.', 400);
  }

  const safeImage = validateImageInput(image);
  const post = await ForumPost.create({
    author: req.user._id,
    title,
    content,
    category: category || 'Community Update',
    location: location || req.user.location || '',
    image: safeImage,
  });

  await post.populate('author', 'name role location avatar');
  const obj = post.toObject();
  obj.author = publicUserSummary(post.author);
  obj.likesCount = 0;
  obj.isLikedByMe = false;

  sendSuccess(res, { post: obj }, 'Community post published.', 201);
});

const updatePost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid post ID.', 400);

  const post = await ForumPost.findById(id);
  if (!post) throw new AppError('Post not found.', 404);

  const isOwner = String(post.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the post author or administrator can edit this post.', 403);
  }

  const { title, content, category, location, image } = req.body;
  if (title !== undefined) post.title = title;
  if (content !== undefined) post.content = content;
  if (category !== undefined) post.category = category;
  if (location !== undefined) post.location = location;
  if (image !== undefined) post.image = validateImageInput(image);

  await post.save();
  await post.populate('author', 'name role location avatar');
  const obj = post.toObject();
  obj.author = publicUserSummary(post.author);
  obj.likesCount = post.likes.length;

  sendSuccess(res, { post: obj }, 'Post updated successfully.');
});

const deletePost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid post ID.', 400);

  const post = await ForumPost.findById(id);
  if (!post) throw new AppError('Post not found.', 404);

  const isOwner = String(post.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the post author or administrator can delete this post.', 403);
  }

  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();

  sendSuccess(res, {}, 'Post deleted successfully.');
});

const toggleLike = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid post ID.', 400);

  const post = await ForumPost.findById(id);
  if (!post || post.isModeratedHidden) throw new AppError('Post not found.', 404);

  const userIdStr = String(req.user._id);
  const alreadyLiked = post.likes.some((uid) => String(uid) === userIdStr);

  if (alreadyLiked) {
    post.likes = post.likes.filter((uid) => String(uid) !== userIdStr);
  } else {
    post.likes.push(req.user._id);
  }
  await post.save();

  sendSuccess(res, {
    likesCount: post.likes.length,
    isLikedByMe: !alreadyLiked,
  });
});

const addComment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid post ID.', 400);

  const post = await ForumPost.findById(id);
  if (!post || post.isModeratedHidden) throw new AppError('Post not found.', 404);

  const content = String(req.body.content || '').trim();
  if (!content) throw new AppError('Comment cannot be empty.', 400);

  const comment = await Comment.create({
    post: post._id,
    author: req.user._id,
    content,
  });

  post.commentsCount = await Comment.countDocuments({ post: post._id, isModeratedHidden: false });
  await post.save();

  await comment.populate('author', 'name role location avatar');
  const cObj = comment.toObject();
  cObj.author = publicUserSummary(comment.author);

  await createNotification({
    recipient: post.author,
    actor: req.user._id,
    type: 'post_comment',
    title: 'New Comment on Your Post',
    message: `${req.user.name} commented on "${post.title}".`,
    link: `/forum/${post._id}`,
  });

  sendSuccess(res, { comment: cObj, commentsCount: post.commentsCount }, 'Comment added.', 201);
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!isValidObjectId(commentId)) throw new AppError('Invalid comment ID.', 400);

  const comment = await Comment.findById(commentId);
  if (!comment) throw new AppError('Comment not found.', 404);

  const isOwner = String(comment.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the comment author can edit this comment.', 403);
  }

  const content = String(req.body.content || '').trim();
  if (!content) throw new AppError('Comment cannot be empty.', 400);

  comment.content = content;
  await comment.save();
  await comment.populate('author', 'name role location avatar');

  const cObj = comment.toObject();
  cObj.author = publicUserSummary(comment.author);

  sendSuccess(res, { comment: cObj }, 'Comment updated.');
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!isValidObjectId(commentId)) throw new AppError('Invalid comment ID.', 400);

  const comment = await Comment.findById(commentId);
  if (!comment) throw new AppError('Comment not found.', 404);

  const isOwner = String(comment.author) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the comment author or administrator can delete this comment.', 403);
  }

  const postId = comment.post;
  await comment.deleteOne();
  const count = await Comment.countDocuments({ post: postId, isModeratedHidden: false });
  await ForumPost.findByIdAndUpdate(postId, { commentsCount: count });

  sendSuccess(res, { commentsCount: count }, 'Comment deleted.');
});

const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details = '' } = req.body;
  if (!targetType || !targetId || !reason) {
    throw new AppError('Target type, target ID, and reason are required.', 400);
  }
  if (!isValidObjectId(targetId)) {
    throw new AppError('Invalid target ID.', 400);
  }

  const existing = await Report.findOne({
    reporter: req.user._id,
    targetType,
    targetId,
  });
  if (existing) {
    throw new AppError('You have already reported this content.', 409);
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details,
  });

  sendSuccess(res, { report }, 'Report submitted for administrator review.', 201);
});

module.exports = {
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  addComment,
  updateComment,
  deleteComment,
  createReport,
};
