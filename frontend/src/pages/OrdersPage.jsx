import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FiPackage,
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiMapPin,
  FiCreditCard,
  FiArrowRight,
  FiShoppingBag
} from 'react-icons/fi';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState({});

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        // Try standard endpoints
        let data;
        try {
          data = await api.get('/orders/myorders');
        } catch {
          data = await api.get('/orders');
        }

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.orders)
          ? data.orders
          : [];
        setOrders(list);
      } catch (err) {
        console.warn('Unable to load orders from API:', err.message);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const toggleExpand = (orderId) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const getStatusBadgeClass = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('deliver')) return 'badge-success';
    if (s.includes('ship')) return 'badge-accent';
    if (s.includes('process') || s.includes('pend')) return 'badge-warning';
    if (s.includes('cancel')) return 'badge-danger';
    return 'badge-secondary';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Recent';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="orders-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Orders</h1>
            <p className="page-subtitle">Track, view history, and manage your recent purchases</p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Retrieving your orders history..." />
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-box">
              <FiPackage size={48} />
            </div>
            <h2 className="empty-title">No orders found</h2>
            <p className="empty-description">
              You haven't placed any orders yet. Discover our collection and make your first purchase!
            </p>
            <Link to="/products" className="btn btn-primary btn-lg">
              <FiShoppingBag className="btn-icon" /> Start Shopping
            </Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const orderId = order._id || order.id || 'N/A';
              const shortId = orderId.length > 8 ? orderId.substring(orderId.length - 8) : orderId;
              const isExpanded = !!expandedOrders[orderId];
              const items = order.orderItems || order.items || [];
              const status = order.status || (order.isDelivered ? 'Delivered' : order.isPaid ? 'Processing' : 'Pending');
              const total = Number(order.totalPrice || order.total || 0).toFixed(2);
              const address = order.shippingAddress || {};

              return (
                <div key={orderId} className={`order-card ${isExpanded ? 'order-card-expanded' : ''}`}>
                  {/* Order Card Header */}
                  <div className="order-card-summary" onClick={() => toggleExpand(orderId)}>
                    <div className="order-summary-left">
                      <div className="order-id-block">
                        <span className="order-id-label">Order</span>
                        <span className="order-id-value">#{shortId.toUpperCase()}</span>
                      </div>

                      <div className="order-meta-info">
                        <span className="order-date">
                          <FiClock className="meta-icon" /> {formatDate(order.createdAt || order.date)}
                        </span>
                        <span className={`badge ${getStatusBadgeClass(status)}`}>
                          {status}
                        </span>
                      </div>
                    </div>

                    <div className="order-summary-right">
                      <div className="order-amount">
                        <span className="amount-label">Total</span>
                        <span className="amount-value">${total}</span>
                      </div>

                      <button
                        className="toggle-expand-btn"
                        aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                      >
                        {isExpanded ? <FiChevronUp size={20} /> : <FiChevronDown size={20} />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Order Details Drawer */}
                  {isExpanded && (
                    <div className="order-card-details">
                      <div className="order-details-divider"></div>

                      <div className="order-details-grid">
                        {/* Items Sub-table */}
                        <div className="order-items-sublist">
                          <h4 className="details-subheading">Purchased Items ({items.length})</h4>
                          <div className="items-table-wrapper">
                            {items.map((item, idx) => {
                              const product = item.product || {};
                              const name = item.name || product.name || 'Product';
                              const image =
                                item.image ||
                                product.image ||
                                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=200&q=80';
                              const qty = item.quantity || item.qty || 1;
                              const price = Number(item.price || product.price || 0).toFixed(2);

                              return (
                                <div key={idx} className="order-sub-item">
                                  <img src={image} alt={name} className="sub-item-img" />
                                  <div className="sub-item-info">
                                    <div className="sub-item-name">{name}</div>
                                    <div className="sub-item-meta">
                                      Qty: {qty} × ${price}
                                    </div>
                                  </div>
                                  <div className="sub-item-total">${(qty * price).toFixed(2)}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Shipping & Payment Specs */}
                        <div className="order-info-sidebar">
                          <div className="info-block">
                            <h4 className="details-subheading">
                              <FiMapPin className="subheading-icon" /> Shipping Address
                            </h4>
                            <p className="info-text">
                              {address.street || 'Address not provided'}
                              <br />
                              {address.city ? `${address.city}, ` : ''}
                              {address.state ? `${address.state} ` : ''}
                              {address.zipCode || ''}
                              <br />
                              {address.country || ''}
                            </p>
                          </div>

                          <div className="info-block">
                            <h4 className="details-subheading">
                              <FiCreditCard className="subheading-icon" /> Payment Details
                            </h4>
                            <p className="info-text">
                              Method: {order.paymentMethod || 'Credit Card'}
                              <br />
                              Status:{' '}
                              <span className={order.isPaid ? 'text-success' : 'text-warning'}>
                                {order.isPaid ? 'Paid in Full' : 'Pending Payment'}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
