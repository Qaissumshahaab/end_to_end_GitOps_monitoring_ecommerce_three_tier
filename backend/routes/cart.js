const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

// @route   GET /api/cart
// @desc    Get current user's cart with populated product details
// @access  Protected
router.get('/', protect, async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate(
      'items.product',
      'name price image stock'
    );

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    return res.json(cart);
  } catch (error) {
    return next(error);
  }
});

// @route   POST /api/cart
// @desc    Add item to cart or update quantity if already exists
// @access  Protected
router.post('/', protect, async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'A valid product ID is required' });
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive integer' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );

    const targetQuantity = itemIndex > -1 ? cart.items[itemIndex].quantity + qty : qty;

    if (targetQuantity > product.stock) {
      return res.status(400).json({
        message: `Insufficient stock. Only ${product.stock} items available.`,
      });
    }

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = targetQuantity;
    } else {
      cart.items.push({ product: productId, quantity: qty });
    }

    await cart.save();
    await cart.populate('items.product', 'name price image stock');

    return res.status(200).json(cart);
  } catch (error) {
    return next(error);
  }
});

// @route   PUT /api/cart/:itemId
// @desc    Update item quantity in cart
// @access  Protected
router.put('/:itemId', protect, async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const { itemId } = req.params;

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty < 0) {
      return res.status(400).json({ message: 'Valid non-negative quantity is required' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    // Support both subdocument _id and product _id
    const itemIndex = cart.items.findIndex(
      (item) => item._id.toString() === itemId || item.product.toString() === itemId
    );

    if (itemIndex === -1) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    if (qty === 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      const product = await Product.findById(cart.items[itemIndex].product);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      if (qty > product.stock) {
        return res.status(400).json({
          message: `Insufficient stock. Only ${product.stock} items available.`,
        });
      }

      cart.items[itemIndex].quantity = qty;
    }

    await cart.save();
    await cart.populate('items.product', 'name price image stock');

    return res.json(cart);
  } catch (error) {
    return next(error);
  }
});

// @route   DELETE /api/cart/:itemId
// @desc    Remove an item from cart
// @access  Protected
router.delete('/:itemId', protect, async (req, res, next) => {
  try {
    const { itemId } = req.params;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const initialLength = cart.items.length;
    cart.items = cart.items.filter(
      (item) => item._id.toString() !== itemId && item.product.toString() !== itemId
    );

    if (cart.items.length === initialLength) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    await cart.save();
    await cart.populate('items.product', 'name price image stock');

    return res.json(cart);
  } catch (error) {
    return next(error);
  }
});

// @route   DELETE /api/cart
// @desc    Clear entire cart
// @access  Protected
router.delete('/', protect, async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    } else {
      cart.items = [];
      await cart.save();
    }

    return res.json({ message: 'Cart cleared successfully', items: [] });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
