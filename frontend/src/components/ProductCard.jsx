import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiShoppingCart, FiStar, FiCheck } from 'react-icons/fi';
import { useCart } from '../context/CartContext';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const id = product._id || product.id;
  const name = product.name || 'Untitled Product';
  const price = typeof product.price === 'number' ? product.price.toFixed(2) : Number(product.price || 0).toFixed(2);
  const category = product.category || 'General';
  const stock = product.countInStock ?? product.stock ?? 10;
  const isOutOfStock = stock <= 0;

  // Handle rating representation
  const ratingValue =
    typeof product.rating === 'object' && product.rating !== null
      ? product.rating.rate || 0
      : Number(product.rating) || 4.5;
  const reviewsCount =
    typeof product.rating === 'object' && product.rating !== null
      ? product.rating.count || 0
      : product.numReviews || 12;

  // Image fallback
  const defaultImage =
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';
  const imageUrl = product.image || product.imageUrl || defaultImage;

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || adding) return;

    setAdding(true);
    try {
      const result = await addToCart(id, 1);
      // addToCart resolves to `false` (without throwing) when the user
      // isn't logged in, so only show the success state on a real success.
      if (result) {
        setAdded(true);
        setTimeout(() => setAdded(false), 1800);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="product-card">
      <Link to={`/products/${id}`} className="product-card-link">
        <div className="product-image-wrapper">
          <img
            src={imageUrl}
            alt={name}
            loading="lazy"
            className="product-image"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = defaultImage;
            }}
          />
          <div className="product-category-badge">{category}</div>
          {isOutOfStock && <div className="product-stock-badge out">Out of Stock</div>}
        </div>

        <div className="product-info">
          <div className="product-rating">
            <div className="stars">
              {[...Array(5)].map((_, index) => (
                <FiStar
                  key={index}
                  className={`star-icon ${index < Math.floor(ratingValue) ? 'star-filled' : 'star-empty'}`}
                />
              ))}
            </div>
            <span className="rating-score">
              {ratingValue.toFixed(1)} <span className="review-count">({reviewsCount})</span>
            </span>
          </div>

          <h3 className="product-title" title={name}>
            {name}
          </h3>

          <div className="product-footer">
            <div className="product-price">
              <span className="price-symbol">$</span>
              <span className="price-amount">{price}</span>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock || adding}
              className={`product-add-btn ${added ? 'btn-success-active' : ''}`}
              title={isOutOfStock ? 'Out of stock' : 'Add to cart'}
              aria-label={`Add ${name} to cart`}
            >
              {added ? (
                <>
                  <FiCheck className="btn-icon" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <FiShoppingCart className="btn-icon" />
                  <span>{isOutOfStock ? 'Sold Out' : 'Add'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default ProductCard;
