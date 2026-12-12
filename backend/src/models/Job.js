const mongoose = require('mongoose');

const JOB_CATEGORIES = [
  'Agriculture & Farming',
  'Construction & Labor',
  'Domestic & Care',
  'Delivery & Driving',
  'Retail & Shop',
  'Teaching & Tutoring',
  'Skilled Trade',
  'Office & Admin',
  'Events & Hospitality',
  'Other',
];

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Job title must be at least 3 characters'],
      maxlength: [120, 'Job title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    category: {
      type: String,
      enum: JOB_CATEGORIES,
      required: [true, 'Category is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    salary: {
      type: String,
      required: [true, 'Salary or compensation is required'],
      trim: true,
      maxlength: [80, 'Salary string is too long'],
    },
    jobType: {
      type: String,
      enum: ['Daily Wage', 'Hourly', 'Part-Time', 'Full-Time', 'Contract'],
      default: 'Full-Time',
    },
    image: {
      type: String,
      default: '',
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Completed'],
      default: 'Open',
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    isModeratedHidden: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, isArchived: 1, isModeratedHidden: 1, createdAt: -1 });
jobSchema.index({ category: 1, location: 1 });
jobSchema.index({ creator: 1, createdAt: -1 });
jobSchema.index({ title: 'text', description: 'text', location: 'text', category: 'text' });

const Job = mongoose.model('Job', jobSchema);
Job.CATEGORIES = JOB_CATEGORIES;
module.exports = Job;
