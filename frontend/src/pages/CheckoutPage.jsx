import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FiLock,
  FiTruck,
  FiCreditCard,
  FiCheckCircle,
  FiArrowLeft,
  FiShoppingBag,
  FiAlertCircle
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartItems, cartTotal, clearCart } = useCart();

  const [formData, setFormData] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'United States',
    paymentMethod: 'Credit Card',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const shipping = cartTotal >= 50 || cartTotal === 0 ? 0 : 10.0;
  const tax = cartTotal * 0.08;
  const totalAmount = cartTotal + shipping + tax;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.street.trim()) newErrors.street = 'Street address is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.state.trim()) newErrors.state = 'State / Province is required';
    if (!formData.zipCode.trim()) newErrors.zipCode = 'ZIP / Postal code is required';
    if (!formData.country.trim()) newErrors.country = 'Country is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();

    if (cartItems.length === 0) {
      toast.error('Your cart is empty. Add items before placing an order.');
      navigate('/products');
      return;
    }

    if (!validate()) {
      toast.error('Please complete all required shipping fields');
      return;
    }

    setSubmitting(true);

    try {
      // Prepare payload matching standard order schemas
      const orderPayload = {
        orderItems: cartItems.map((item) => {
          const productObj = item.product || item;
          const productId = productObj._id || productObj.id || item._id;
          return {
            product: productId,
            name: productObj.name || 'Product',
            quantity: Number(item.quantity) || 1,
            price: Number(productObj.price ?? item.price ?? 0),
            image: productObj.image || productObj.imageUrl,
          };
        }),
        shippingAddress: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          zipCode: formData.zipCode,
          country: formData.country,
        },
        paymentMethod: formData.paymentMethod,
        itemsPrice: cartTotal,
        shippingPrice: shipping,
        taxPrice: tax,
        totalPrice: totalAmount,
      };

      await api.post('/orders', orderPayload);
      await clearCart();
      toast.success('Order placed successfully! Thank you for your purchase.');
      navigate('/orders');
    } catch (err) {
      console.error('Order creation error:', err);
      toast.error(err.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="checkout-page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-icon-box">
              <FiShoppingBag size={48} />
            </div>
            <h2 className="empty-title">Cannot proceed to checkout</h2>
            <p className="empty-description">
              Your cart is currently empty. Please add items to your cart before proceeding to checkout.
            </p>
            <Link to="/products" className="btn btn-primary btn-lg">
              Return to Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <div className="checkout-header">
          <Link to="/cart" className="back-link">
            <FiArrowLeft /> Return to Cart
          </Link>
          <h1 className="page-title">Secure Checkout</h1>
          <p className="page-subtitle">Complete your shipping and payment information</p>
        </div>

        <form onSubmit={handleSubmitOrder} className="checkout-layout">
          {/* Left Column: Shipping & Payment Form */}
          <div className="checkout-form-column">
            {/* Step 1: Shipping Address */}
            <div className="checkout-card">
              <div className="card-section-header">
                <div className="step-badge">1</div>
                <div>
                  <h3 className="section-heading">Shipping Address</h3>
                  <p className="section-subtext">Where should we deliver your order?</p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group full-width">
                  <label htmlFor="street" className="form-label">
                    Street Address <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="street"
                    name="street"
                    placeholder="e.g. 742 Evergreen Terrace, Apt 4B"
                    value={formData.street}
                    onChange={handleInputChange}
                    className={`form-input ${errors.street ? 'input-error' : ''}`}
                  />
                  {errors.street && <span className="error-text">{errors.street}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="city" className="form-label">
                    City <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    placeholder="e.g. San Francisco"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={`form-input ${errors.city ? 'input-error' : ''}`}
                  />
                  {errors.city && <span className="error-text">{errors.city}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="state" className="form-label">
                    State / Province <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="state"
                    name="state"
                    placeholder="e.g. CA"
                    value={formData.state}
                    onChange={handleInputChange}
                    className={`form-input ${errors.state ? 'input-error' : ''}`}
                  />
                  {errors.state && <span className="error-text">{errors.state}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="zipCode" className="form-label">
                    ZIP / Postal Code <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="zipCode"
                    name="zipCode"
                    placeholder="e.g. 94103"
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    className={`form-input ${errors.zipCode ? 'input-error' : ''}`}
                  />
                  {errors.zipCode && <span className="error-text">{errors.zipCode}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="country" className="form-label">
                    Country <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="country"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    className={`form-input ${errors.country ? 'input-error' : ''}`}
                  />
                  {errors.country && <span className="error-text">{errors.country}</span>}
                </div>
              </div>
            </div>

            {/* Step 2: Payment Method */}
            <div className="checkout-card">
              <div className="card-section-header">
                <div className="step-badge">2</div>
                <div>
                  <h3 className="section-heading">Payment Method</h3>
                  <p className="section-subtext">Select your preferred payment gateway</p>
                </div>
              </div>

              <div className="payment-options-grid">
                <label
                  className={`payment-option ${
                    formData.paymentMethod === 'Credit Card' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Credit Card"
                    checked={formData.paymentMethod === 'Credit Card'}
                    onChange={handleInputChange}
                    className="radio-input"
                  />
                  <div className="payment-option-content">
                    <FiCreditCard className="payment-icon" />
                    <div>
                      <div className="payment-title">Credit or Debit Card</div>
                      <div className="payment-desc">Visa, Mastercard, Amex, Discover</div>
                    </div>
                  </div>
                </label>

                <label
                  className={`payment-option ${
                    formData.paymentMethod === 'PayPal' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="PayPal"
                    checked={formData.paymentMethod === 'PayPal'}
                    onChange={handleInputChange}
                    className="radio-input"
                  />
                  <div className="payment-option-content">
                    <FiLock className="payment-icon" />
                    <div>
                      <div className="payment-title">PayPal Express</div>
                      <div className="payment-desc">Safe and rapid digital checkout</div>
                    </div>
                  </div>
                </label>

                <label
                  className={`payment-option ${
                    formData.paymentMethod === 'Cash on Delivery' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Cash on Delivery"
                    checked={formData.paymentMethod === 'Cash on Delivery'}
                    onChange={handleInputChange}
                    className="radio-input"
                  />
                  <div className="payment-option-content">
                    <FiTruck className="payment-icon" />
                    <div>
                      <div className="payment-title">Cash on Delivery (COD)</div>
                      <div className="payment-desc">Pay upon physical package handover</div>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Order Review & Place Order Button */}
          <div className="checkout-summary-column">
            <div className="order-summary-card">
              <h3 className="summary-title">Order Review</h3>

              {/* Items List Preview */}
              <div className="checkout-items-preview">
                {cartItems.map((item) => {
                  const productObj = item.product || item;
                  const name = productObj.name || 'Product';
                  const price =
                    typeof productObj.price === 'number'
                      ? productObj.price
                      : typeof item.price === 'number'
                      ? item.price
                      : 0;
                  const qty = Number(item.quantity) || 1;
                  const image =
                    productObj.image ||
                    productObj.imageUrl ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=200&q=80';

                  return (
                    <div key={item._id || item.id} className="checkout-preview-item">
                      <img src={image} alt={name} className="preview-item-img" />
                      <div className="preview-item-info">
                        <div className="preview-item-name">{name}</div>
                        <div className="preview-item-qty">Qty: {qty}</div>
                      </div>
                      <div className="preview-item-price">${(price * qty).toFixed(2)}</div>
                    </div>
                  );
                })}
              </div>

              <div className="summary-divider"></div>

              {/* Price Calculations */}
              <div className="summary-row">
                <span className="summary-label">Subtotal:</span>
                <span className="summary-value">${cartTotal.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Shipping:</span>
                <span className="summary-value">
                  {shipping === 0 ? <span className="free-shipping-tag">FREE</span> : `$${shipping.toFixed(2)}`}
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Estimated Tax:</span>
                <span className="summary-value">${tax.toFixed(2)}</span>
              </div>

              <div className="summary-divider"></div>

              <div className="summary-total-row">
                <span className="total-label">Total to Pay:</span>
                <span className="total-value">${totalAmount.toFixed(2)}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-block btn-lg checkout-btn"
              >
                {submitting ? (
                  <span>Processing Order...</span>
                ) : (
                  <>
                    <FiCheckCircle className="btn-icon" /> Place Order Now (${totalAmount.toFixed(2)})
                  </>
                )}
              </button>

              <div className="security-guarantee">
                <FiLock className="lock-icon" />
                <span>Encrypted checkout. Your payment details are protected.</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;
