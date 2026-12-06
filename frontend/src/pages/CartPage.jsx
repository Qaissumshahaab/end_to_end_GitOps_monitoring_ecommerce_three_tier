import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiShoppingCart,
  FiTrash2,
  FiMinus,
  FiPlus,
  FiArrowRight,
  FiShoppingBag,
  FiLock,
  FiLogIn
} from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const CartPage = () => {
  const { user } = useAuth();
  const { cartItems, loading, updateQuantity, removeFromCart, clearCart, cartTotal, cartCount } =
    useCart();
  const navigate = useNavigate();

  // If not logged in, prompt user to log in
  if (!user) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="empty-state auth-required-state">
            <div className="empty-icon-box">
              <FiLogIn size={48} />
            </div>
            <h2 className="empty-title">Your Cart is Waiting</h2>
            <p className="empty-description">
              Please sign in to access your saved cart, view exclusive member discounts, and check out seamlessly.
            </p>
            <div className="empty-actions">
              <Link to="/login" className="btn btn-primary btn-lg">
                Sign In to View Cart
              </Link>
              <Link to="/products" className="btn btn-secondary btn-lg">
                Continue Browsing
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading && cartItems.length === 0) {
    return <LoadingSpinner message="Retrieving your cart..." fullScreen />;
  }

  // Shipping calculation: Free over $50, else $10
  const shipping = cartTotal >= 50 || cartTotal === 0 ? 0 : 10.0;
  const estimatedTax = cartTotal * 0.08; // 8% estimated sales tax
  const orderTotal = cartTotal + shipping + (cartTotal > 0 ? estimatedTax : 0);

  return (
    <div className="cart-page">
      <div className="container">
        <div className="cart-header">
          <h1 className="page-title">Shopping Cart</h1>
          <p className="page-subtitle">
            You have {cartCount} {cartCount === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-box">
              <FiShoppingCart size={48} />
            </div>
            <h2 className="empty-title">Your cart is empty</h2>
            <p className="empty-description">
              Looks like you haven't added anything to your cart yet. Discover cutting-edge products
              and fill your bag!
            </p>
            <Link to="/products" className="btn btn-primary btn-lg">
              <FiShoppingBag className="btn-icon" /> Start Shopping
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Left Column: Cart Items List */}
            <div className="cart-items-column">
              <div className="cart-items-header">
                <span>Product Details</span>
                <button onClick={clearCart} className="clear-cart-link">
                  <FiTrash2 /> Clear Entire Cart
                </button>
              </div>

              <div className="cart-items-list">
                {cartItems.map((item) => {
                  const itemId = item._id || item.id;
                  const productObj = item.product || item;
                  const productId = productObj._id || productObj.id || itemId;
                  const name = productObj.name || 'Product';
                  const price =
                    typeof productObj.price === 'number'
                      ? productObj.price
                      : typeof item.price === 'number'
                      ? item.price
                      : 0;
                  const qty = Number(item.quantity) || 1;
                  const itemTotal = price * qty;
                  const image =
                    productObj.image ||
                    productObj.imageUrl ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80';

                  return (
                    <div key={itemId} className="cart-item-card">
                      <Link to={`/products/${productId}`} className="cart-item-image-wrapper">
                        <img src={image} alt={name} className="cart-item-img" />
                      </Link>

                      <div className="cart-item-details">
                        <Link to={`/products/${productId}`} className="cart-item-title">
                          {name}
                        </Link>
                        <div className="cart-item-unit-price">${price.toFixed(2)} each</div>

                        <div className="cart-item-actions-row">
                          {/* Quantity control */}
                          <div className="cart-quantity-controller">
                            <button
                              className="qty-btn"
                              onClick={() => updateQuantity(itemId, qty - 1)}
                              aria-label="Decrease quantity"
                            >
                              <FiMinus />
                            </button>
                            <span className="qty-number">{qty}</span>
                            <button
                              className="qty-btn"
                              onClick={() => updateQuantity(itemId, qty + 1)}
                              aria-label="Increase quantity"
                            >
                              <FiPlus />
                            </button>
                          </div>

                          <button
                            onClick={() => removeFromCart(itemId)}
                            className="remove-btn"
                            aria-label={`Remove ${name} from cart`}
                          >
                            <FiTrash2 className="remove-icon" /> Remove
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-subtotal">
                        <span className="subtotal-label">Subtotal</span>
                        <span className="subtotal-value">${itemTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Order Summary Sidebar */}
            <div className="cart-summary-column">
              <div className="order-summary-card">
                <h3 className="summary-title">Order Summary</h3>

                <div className="summary-row">
                  <span className="summary-label">Items Subtotal ({cartCount}):</span>
                  <span className="summary-value">${cartTotal.toFixed(2)}</span>
                </div>

                <div className="summary-row">
                  <span className="summary-label">Estimated Shipping:</span>
                  <span className="summary-value">
                    {shipping === 0 ? (
                      <span className="free-shipping-tag">FREE</span>
                    ) : (
                      `$${shipping.toFixed(2)}`
                    )}
                  </span>
                </div>

                <div className="summary-row">
                  <span className="summary-label">Estimated Sales Tax (8%):</span>
                  <span className="summary-value">${estimatedTax.toFixed(2)}</span>
                </div>

                {shipping > 0 && (
                  <div className="free-shipping-promo">
                    Add ${(50 - cartTotal).toFixed(2)} more to qualify for <strong>FREE Shipping</strong>!
                  </div>
                )}

                <div className="summary-divider"></div>

                <div className="summary-total-row">
                  <span className="total-label">Estimated Total:</span>
                  <span className="total-value">${orderTotal.toFixed(2)}</span>
                </div>

                <button
                  onClick={() => navigate('/checkout')}
                  className="btn btn-primary btn-block btn-lg checkout-btn"
                >
                  <FiLock className="btn-icon" /> Proceed to Checkout
                </button>

                <div className="security-guarantee">
                  <FiLock className="lock-icon" />
                  <span>256-Bit SSL Encrypted & Secure Checkout</span>
                </div>

                <div className="continue-shopping-box">
                  <Link to="/products" className="continue-shopping-link">
                    Continue Shopping <FiArrowRight />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
