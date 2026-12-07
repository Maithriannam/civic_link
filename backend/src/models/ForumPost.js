const mongoose = require('mongoose');

const FORUM_CATEGORIES = [
  'Community Update',
  'Local Event / Fest',
  'Problem Discussion',
  'Daily Help Callout',
  'Success Story',
  'General',
];

const forumPostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      trim: true,
      minlength: [10, 'Content must be at least 10 characters'],
      maxlength: [6000, 'Content cannot exceed 6000 characters'],
    },
    category: {
      type: String,
      enum: FORUM_CATEGORIES,
      default: 'Community Update',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    commentsCount: {
      type: Number,
      default: 0,
    },
    isModeratedHidden: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

forumPostSchema.index({ isModeratedHidden: 1, createdAt: -1 });
forumPostSchema.index({ category: 1, createdAt: -1 });
forumPostSchema.index({ author: 1 });
forumPostSchema.index({ title: 'text', content: 'text', location: 'text' });

const ForumPost = mongoose.model('ForumPost', forumPostSchema);
ForumPost.CATEGORIES = FORUM_CATEGORIES;
module.exports = ForumPost;
