const mongoose = require('mongoose');

const SERVICE_CATEGORIES = [
  'Electrician',
  'Plumber',
  'Tutor',
  'Tailor',
  'Carpenter',
  'Cleaning',
  'Repair',
  'Home assistance',
  'Other services',
];

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: [true, 'Category is required'],
    },
    price: {
      type: Number,
      min: [0, 'Price cannot be negative'],
      default: 0,
    },
    isFree: {
      type: Boolean,
      default: false,
    },
    priceUnit: {
      type: String,
      trim: true,
      maxlength: [40, 'Price unit cannot exceed 40 characters'],
      default: 'per visit',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    availability: {
      type: String,
      required: [true, 'Availability is required'],
      trim: true,
      maxlength: [120, 'Availability cannot exceed 120 characters'],
    },
    image: {
      type: String,
      default: '',
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isModeratedHidden: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

serviceSchema.index({ category: 1, location: 1, isActive: 1, isModeratedHidden: 1 });
serviceSchema.index({ provider: 1, createdAt: -1 });
serviceSchema.index({ title: 'text', description: 'text', location: 'text', category: 'text' });

const Service = mongoose.model('Service', serviceSchema);
Service.CATEGORIES = SERVICE_CATEGORIES;
module.exports = Service;
