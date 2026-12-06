const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/auth');

// @route   GET /api/products
// @desc    Get all products with search, filter, sort, and pagination
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const { category, search, sort } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const skip = (page - 1) * limit;

    const filter = {};

    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.name = { $regex: search.trim(), $options: 'i' };
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') {
      sortOption = { price: 1 };
    } else if (sort === 'price_desc') {
      sortOption = { price: -1 };
    } else if (sort === 'newest') {
      sortOption = { createdAt: -1 };
    }

    const totalProducts = await Product.countDocuments(filter);
    const totalPages = Math.ceil(totalProducts / limit) || (totalProducts === 0 ? 0 : 1);

    const products = await Product.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    return res.json({
      products,
      page,
      totalPages,
      totalProducts,
    });
  } catch (error) {
    return next(error);
  }
});

// @route   GET /api/products/:id
// @desc    Get single product by ID
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json(product);
  } catch (error) {
    return next(error);
  }
});

// @route   POST /api/products
// @desc    Create a product
// @access  Protected/Admin
router.post('/', protect, admin, async (req, res, next) => {
  try {
    const { name, description, price, image, category, stock, rating, numReviews } = req.body;

    if (!name || !description || price === undefined || !image || !category) {
      return res.status(400).json({
        message: 'Please provide all required fields: name, description, price, image, category',
      });
    }

    const product = new Product({
      name,
      description,
      price,
      image,
      category,
      stock: stock !== undefined ? stock : 0,
      rating: rating !== undefined ? rating : 0,
      numReviews: numReviews !== undefined ? numReviews : 0,
    });

    const createdProduct = await product.save();
    return res.status(201).json(createdProduct);
  } catch (error) {
    return next(error);
  }
});

// @route   PUT /api/products/:id
// @desc    Update a product
// @access  Protected/Admin
router.put('/:id', protect, admin, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const allowedUpdates = [
      'name',
      'description',
      'price',
      'image',
      'category',
      'stock',
      'rating',
      'numReviews',
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    const updatedProduct = await product.save();
    return res.json(updatedProduct);
  } catch (error) {
    return next(error);
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete a product
// @access  Protected/Admin
router.delete('/:id', protect, admin, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await Product.findByIdAndDelete(id);
    return res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
