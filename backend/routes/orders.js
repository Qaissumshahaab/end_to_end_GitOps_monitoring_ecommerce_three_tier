const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/auth');

// @route   POST /api/orders
// @desc    Create new order from user's cart
// @access  Protected
router.post('/', protect, async (req, res, next) => {
  try {
    const { shippingAddress } = req.body;

    if (
      !shippingAddress ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.zipCode ||
      !shippingAddress.country
    ) {
      return res.status(400).json({
        message: 'Please provide full shipping address: street, city, state, zipCode, country',
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const orderItems = [];
    let totalPrice = 0;
    const productsToUpdate = [];

    for (const item of cart.items) {
      const product = await Product.findById(item.product);

      if (!product) {
        return res.status(404).json({
          message: `Product with ID ${item.product} no longer exists`,
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`,
        });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        quantity: item.quantity,
        price: product.price,
        image: product.image,
      });

      totalPrice += product.price * item.quantity;
      productsToUpdate.push({ product, quantity: item.quantity });
    }

    // Deduct stock for all ordered products. If anything after this point
    // fails (order validation, DB hiccup, etc.), the stock deduction is
    // rolled back below so inventory never silently drifts from reality —
    // a standalone MongoDB instance (no replica set) can't rely on
    // multi-document transactions here, so this is a manual compensating
    // rollback instead.
    let stockDeducted = false;
    try {
      for (const { product, quantity } of productsToUpdate) {
        product.stock -= quantity;
        await product.save();
      }
      stockDeducted = true;

      const order = new Order({
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        totalPrice: Math.round(totalPrice * 100) / 100,
        status: 'Processing',
      });

      const createdOrder = await order.save();

      // Clear user's cart after creating order
      cart.items = [];
      await cart.save();

      return res.status(201).json(createdOrder);
    } catch (innerError) {
      if (stockDeducted) {
        await Promise.all(
          productsToUpdate.map(({ product, quantity }) =>
            Product.findByIdAndUpdate(product._id, { $inc: { stock: quantity } }).catch((rollbackErr) => {
              console.error(`Failed to roll back stock for product ${product._id}:`, rollbackErr.message);
            })
          )
        );
      }
      throw innerError;
    }
  } catch (error) {
    return next(error);
  }
});

// @route   GET /api/orders/all
// @desc    Get all orders (Admin only)
// @access  Protected/Admin
router.get('/all', protect, admin, async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

// @route   GET /api/orders
// @desc    Get logged in user's orders
// @access  Protected
router.get('/', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

// @route   GET /api/orders/:id
// @desc    Get order by ID
// @access  Protected
router.get('/:id', protect, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const order = await Order.findById(id).populate('user', 'name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order belongs to user or user is admin
    if (order.user._id.toString() !== req.user._id.toString() && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    return res.json(order);
  } catch (error) {
    return next(error);
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Protected/Admin
router.put('/:id/status', protect, admin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const allowedStatuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: `Status must be one of: ${allowedStatuses.join(', ')}`,
      });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.status = status;
    const updatedOrder = await order.save();

    return res.json(updatedOrder);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
