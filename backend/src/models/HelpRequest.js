const mongoose = require('mongoose');

const HELP_CATEGORIES = [
  'Carrying Groceries',
  'Fetching Gas',
  'Elderly Assistance',
  'Living Alone Support',
  'Event Organization',
  'Household Assistance',
  'Medical / Errands',
  'Other',
];

const helpRequestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Help request title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      enum: HELP_CATEGORIES,
      required: [true, 'Category is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    helpType: {
      type: String,
      enum: ['free', 'paid'],
      default: 'free',
    },
    budget: {
      type: Number,
      min: [0, 'Budget cannot be negative'],
      default: 0,
    },
    urgency: {
      type: String,
      enum: ['Low', 'Normal', 'Urgent'],
      default: 'Normal',
    },
    image: {
      type: String,
      default: '',
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    acceptedHelper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isModeratedHidden: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

helpRequestSchema.index({ status: 1, helpType: 1, isModeratedHidden: 1, createdAt: -1 });
helpRequestSchema.index({ requester: 1, createdAt: -1 });
helpRequestSchema.index({ title: 'text', description: 'text', location: 'text' });

const HelpRequest = mongoose.model('HelpRequest', helpRequestSchema);
HelpRequest.CATEGORIES = HELP_CATEGORIES;
module.exports = HelpRequest;
