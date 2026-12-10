const mongoose = require('mongoose');

// [VIVA: MONGODB] Order collection. Items keep a price snapshot; 'user' links to the User document.
const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: String,
        image: String,
        price: Number, // snapshot of the price at purchase time
        quantity: { type: Number, min: 1, required: true },
      },
    ],
    shipping: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    paymentMethod: { type: String, enum: ['COD', 'UPI', 'Card'], default: 'COD' },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Order Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Order Placed',
    },
  },
  { timestamps: true }
);

orderSchema.pre('validate', function () {
  if (!this.orderId) this.orderId = 'AP' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);
});

module.exports = mongoose.model('Order', orderSchema);
