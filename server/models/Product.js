const mongoose = require('mongoose');

// [VIVA: MONGODB] Product collection (schema with validation: required, enum, min).
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['Engine', 'Brakes', 'Electrical', 'Suspension', 'Tyres', 'Accessories'],
    },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    partNumber: { type: String, required: true, unique: true, trim: true },
    material: String,
    compatibility: String,
    warranty: String,
    weight: String,
    description: { type: String, default: '' },
    image: { type: String, default: '' }, // external URL or /uploads/<file>
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
