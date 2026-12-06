import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiShoppingCart,
  FiCheck,
  FiStar,
  FiTruck,
  FiShield,
  FiRefreshCw,
  FiMinus,
  FiPlus,
  FiAlertCircle
} from 'react-icons/fi';
import api from '../utils/api';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/LoadingSpinner';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.get(`/products/${id}`);
        const found = data.product || data;
        if (found && (found.name || found._id)) {
          setProduct(found);
        } else {
          setError('Product not found in our catalog');
        }
      } catch (err) {
        console.error('Failed to load product details:', err.message);
        setError(err.message || 'Unable to load product details');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  if (loading) {
    return <LoadingSpinner message="Loading product details..." fullScreen />;
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="empty-state">
          <div className="empty-icon-box" style={{ color: 'var(--danger)' }}>
            <FiAlertCircle size={48} />
          </div>
          <h2 className="empty-title">Product Not Found</h2>
          <p className="empty-description">
            The product you are looking for may have been retired or does not exist.
          </p>
          <button onClick={() => navigate('/products')} className="btn btn-primary">
            <FiArrowLeft className="btn-icon" /> Return to Products
          </button>
        </div>
      </div>
    );
  }

  const stock = product.countInStock ?? product.stock ?? 15;
  const isOutOfStock = stock <= 0;
  const price =
    typeof product.price === 'number'
      ? product.price.toFixed(2)
      : Number(product.price || 0).toFixed(2);

  const ratingValue =
    typeof product.rating === 'object' && product.rating !== null
      ? product.rating.rate || 0
      : Number(product.rating) || 4.8;

  const reviewsCount =
    typeof product.rating === 'object' && product.rating !== null
      ? product.rating.count || 0
      : product.numReviews || 34;

  const handleQuantityChange = (delta) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > stock) return stock;
      return next;
    });
  };

  const handleAddToCart = async () => {
    if (isOutOfStock || adding) return;
    setAdding(true);
    try {
      const result = await addToCart(product._id || product.id || id, quantity);
      // addToCart resolves to `false` (without throwing) when the user
      // isn't logged in, so only show the success state on a real success.
      if (result) {
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="product-detail-page">
      <div className="container">
        {/* Breadcrumbs */}
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/products">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{product.name}</span>
        </nav>

        <div className="product-detail-layout">
          {/* Left Column: Image */}
          <div className="product-detail-image-box">
            <img
              src={
                product.image ||
                product.imageUrl ||
                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80'
              }
              alt={product.name}
              className="product-detail-img"
            />
          </div>

          {/* Right Column: Info & Purchase */}
          <div className="product-detail-info">
            <div className="product-badge-group">
              <span className="badge badge-accent">{product.category || 'General'}</span>
              <span className={`badge ${isOutOfStock ? 'badge-danger' : 'badge-success'}`}>
                {isOutOfStock ? 'Out of Stock' : `In Stock (${stock} available)`}
              </span>
            </div>

            <h1 className="product-detail-title">{product.name}</h1>

            <div className="product-detail-rating">
              <div className="stars">
                {[...Array(5)].map((_, i) => (
                  <FiStar
                    key={i}
                    className={`star-icon ${
                      i < Math.floor(ratingValue) ? 'star-filled' : 'star-empty'
                    }`}
                  />
                ))}
              </div>
              <span className="rating-score">
                {ratingValue.toFixed(1)} <span className="review-count">({reviewsCount} customer reviews)</span>
              </span>
            </div>

            <div className="product-detail-price">
              <span className="price-symbol">$</span>
              <span className="price-amount">{price}</span>
            </div>

            <div className="product-detail-description">
              <p>{product.description || 'Premium quality construction with attention to every ergonomic and aesthetic detail.'}</p>
            </div>

            {/* Quantity and CTA */}
            <div className="product-detail-actions">
              <div className="quantity-controller">
                <span className="quantity-label">Quantity:</span>
                <div className="quantity-input-group">
                  <button
                    className="qty-btn"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1 || isOutOfStock}
                    aria-label="Decrease quantity"
                  >
                    <FiMinus />
                  </button>
                  <span className="qty-value">{quantity}</span>
                  <button
                    className="qty-btn"
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= stock || isOutOfStock}
                    aria-label="Increase quantity"
                  >
                    <FiPlus />
                  </button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || adding}
                className={`btn btn-primary btn-lg btn-block ${added ? 'btn-success-active' : ''}`}
              >
                {added ? (
                  <>
                    <FiCheck className="btn-icon" /> Added to Cart!
                  </>
                ) : (
                  <>
                    <FiShoppingCart className="btn-icon" />
                    {isOutOfStock ? 'Currently Out of Stock' : `Add ${quantity} to Cart`}
                  </>
                )}
              </button>
            </div>

            {/* Value Propositions */}
            <div className="product-perks-list">
              <div className="perk-item">
                <FiTruck className="perk-icon" />
                <div>
                  <strong>Free Express Shipping</strong>
                  <p>Guaranteed 2-3 business day delivery</p>
                </div>
              </div>
              <div className="perk-item">
                <FiShield className="perk-icon" />
                <div>
                  <strong>2-Year Official Warranty</strong>
                  <p>Comprehensive coverage with no hassle</p>
                </div>
              </div>
              <div className="perk-item">
                <FiRefreshCw className="perk-icon" />
                <div>
                  <strong>30-Day Money Back Guarantee</strong>
                  <p>Try it at home risk-free</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
