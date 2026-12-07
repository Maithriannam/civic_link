const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed'],
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    requestType: {
      type: String,
      enum: ['service', 'product', 'help'],
      required: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    helpRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HelpRequest',
      default: null,
    },
    message: {
      type: String,
      required: [true, 'Please include a short message with your request'],
      trim: true,
      maxlength: [1500, 'Message cannot exceed 1500 characters'],
    },
    preferredDate: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    offeredAmount: {
      type: Number,
      min: 0,
      default: null,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

requestSchema.index({ fromUser: 1, createdAt: -1 });
requestSchema.index({ toUser: 1, createdAt: -1 });
requestSchema.index({ requestType: 1, status: 1 });
requestSchema.index(
  { fromUser: 1, service: 1 },
  { unique: true, partialFilterExpression: { service: { $type: 'objectId' }, status: 'Pending' } }
);
requestSchema.index(
  { fromUser: 1, product: 1 },
  { unique: true, partialFilterExpression: { product: { $type: 'objectId' }, status: 'Pending' } }
);
requestSchema.index(
  { fromUser: 1, helpRequest: 1 },
  { unique: true, partialFilterExpression: { helpRequest: { $type: 'objectId' }, status: 'Pending' } }
);

module.exports = mongoose.model('Request', requestSchema);
