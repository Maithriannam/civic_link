const mongoose = require('mongoose');

const PRODUCT_CATEGORIES = [
  'Fresh Produce',
  'Handmade & Crafts',
  'Electronics',
  'Furniture',
  'Clothing',
  'Books & Study',
  'Tools & Equipment',
  'Household',
  'Other',
];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [120, 'Product name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    image: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isAvailable: {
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

productSchema.index({ category: 1, location: 1, isAvailable: 1, isModeratedHidden: 1 });
productSchema.index({ seller: 1, createdAt: -1 });
productSchema.index({ name: 'text', description: 'text', location: 'text', category: 'text' });

const Product = mongoose.model('Product', productSchema);
Product.CATEGORIES = PRODUCT_CATEGORIES;
module.exports = Product;
