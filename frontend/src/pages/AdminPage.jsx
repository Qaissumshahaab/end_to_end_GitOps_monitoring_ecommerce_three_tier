import React, { useState, useEffect } from 'react';
import {
  FiBox,
  FiShoppingBag,
  FiDollarSign,
  FiUsers,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiCheck,
  FiRefreshCw
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

// Must stay in sync with the `category` enum defined in backend/models/Product.js
const categoriesList = ['Electronics', 'Clothing', 'Books', 'Home & Kitchen', 'Sports', 'Toys'];

const defaultProductForm = {
  name: '',
  description: '',
  price: '',
  image: '',
  category: 'Electronics',
  stock: 10,
};

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'orders'
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(defaultProductForm);
  const [savingProduct, setSavingProduct] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalUsers: 1,
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Products
      let productsData = [];
      try {
        // Request a high limit so the admin dashboard shows the full catalog
        // instead of being silently capped at the backend's default page size.
        const pRes = await api.get('/products?limit=1000');
        productsData = Array.isArray(pRes)
          ? pRes
          : Array.isArray(pRes.products)
          ? pRes.products
          : [];
      } catch (err) {
        console.warn('Could not fetch products from API:', err.message);
      }
      setProducts(productsData);

      // Fetch Orders
      let ordersData = [];
      try {
        const oRes = await api.get('/orders/all');
        ordersData = Array.isArray(oRes)
          ? oRes
          : Array.isArray(oRes.orders)
          ? oRes.orders
          : [];
      } catch (err) {
        console.warn('Could not fetch orders from API:', err.message);
      }
      setOrders(ordersData);

      // Compute Stats
      const totalRevenue = ordersData.reduce(
        (sum, order) => sum + (Number(order.totalPrice || order.total) || 0),
        0
      );

      // Count unique users if available
      const uniqueUsers = new Set(
        ordersData.map((o) => o.user?._id || o.user?.name || o.user || 'Guest')
      ).size;

      setStats({
        totalProducts: productsData.length,
        totalOrders: ordersData.length,
        totalRevenue,
        totalUsers: Math.max(uniqueUsers, 1),
      });
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData(defaultProductForm);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price ?? '',
      image: product.image || '',
      category: categoriesList.includes(product.category) ? product.category : 'Electronics',
      stock: product.stock ?? 0,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
    setFormData(defaultProductForm);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();

    const trimmedName = formData.name.trim();
    const trimmedDescription = formData.description.trim();
    const price = Number(formData.price);
    const stock = formData.stock === '' ? 0 : Number(formData.stock);

    if (!trimmedName) {
      toast.error('Please enter a product name');
      return;
    }
    if (!trimmedDescription) {
      toast.error('Please enter a product description');
      return;
    }
    if (formData.price === '' || Number.isNaN(price) || price < 0) {
      toast.error('Please enter a valid, non-negative price');
      return;
    }
    if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      toast.error('Stock must be a whole, non-negative number');
      return;
    }
    if (!categoriesList.includes(formData.category)) {
      toast.error('Please choose a valid category');
      return;
    }

    setSavingProduct(true);
    const payload = {
      name: trimmedName,
      description: trimmedDescription,
      price,
      image: formData.image.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
      category: formData.category,
      stock,
    };

    try {
      if (editingProduct) {
        const id = editingProduct._id || editingProduct.id;
        await api.put(`/products/${id}`, payload);
        toast.success('Product updated successfully!');
      } else {
        await api.post('/products', payload);
        toast.success('Product added successfully!');
      }
      closeModal();
      fetchData();
    } catch (err) {
      console.error('Product save error:', err);
      toast.error(err.message || 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      await api.delete(`/products/${productId}`);
      toast.success('Product deleted successfully');
      setProducts((prev) => prev.filter((p) => (p._id || p.id) !== productId));
      setStats((prev) => ({ ...prev, totalProducts: Math.max(0, prev.totalProducts - 1) }));
    } catch (err) {
      console.error('Delete product error:', err);
      toast.error(err.message || 'Failed to delete product');
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: newStatus });

      toast.success(`Order status updated to ${newStatus}`);
      setOrders((prev) =>
        prev.map((ord) =>
          (ord._id || ord.id) === orderId ? { ...ord, status: newStatus } : ord
        )
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error(err.message || 'Failed to update order status');
    }
  };

  return (
    <div className="admin-page">
      <div className="container">
        {/* Page Header */}
        <div className="admin-header">
          <div>
            <span className="badge badge-accent">Admin Portal</span>
            <h1 className="page-title">Store Management</h1>
            <p className="page-subtitle">Monitor key store metrics, products catalog, and customer orders</p>
          </div>
          <button onClick={fetchData} className="btn btn-secondary btn-sm" title="Refresh data">
            <FiRefreshCw className="btn-icon" /> Refresh Data
          </button>
        </div>

        {/* Stats Grid */}
        <div className="admin-stats-grid">
          <div className="stat-card">
            <div className="stat-card-icon icon-products">
              <FiBox />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">Total Products</span>
              <span className="stat-card-value">{stats.totalProducts}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon icon-orders">
              <FiShoppingBag />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">Total Orders</span>
              <span className="stat-card-value">{stats.totalOrders}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon icon-revenue">
              <FiDollarSign />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">Total Revenue</span>
              <span className="stat-card-value">${stats.totalRevenue.toFixed(2)}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon icon-users">
              <FiUsers />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">Active Customers</span>
              <span className="stat-card-value">{stats.totalUsers}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="admin-tabs">
          <button
            className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <FiBox className="tab-icon" /> Products Catalog ({products.length})
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <FiShoppingBag className="tab-icon" /> Customer Orders ({orders.length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading management dashboard..." />
        ) : (
          <>
            {/* TAB 1: PRODUCTS */}
            {activeTab === 'products' && (
              <div className="admin-tab-content">
                <div className="tab-action-bar">
                  <h3 className="tab-heading">All Inventory Items</h3>
                  <button onClick={openAddModal} className="btn btn-primary">
                    <FiPlus className="btn-icon" /> Add New Product
                  </button>
                </div>

                {products.length === 0 ? (
                  <div className="empty-state">
                    <p>No products found in the database. Click above to add your first product.</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock Level</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((p) => {
                          const id = p._id || p.id;
                          const image =
                            p.image ||
                            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=150&q=80';
                          const stock = p.stock ?? 0;

                          return (
                            <tr key={id}>
                              <td>
                                <div className="product-table-item">
                                  <img src={image} alt={p.name} className="table-img" />
                                  <span className="table-product-name">{p.name}</span>
                                </div>
                              </td>
                              <td>
                                <span className="badge badge-category">{p.category || 'General'}</span>
                              </td>
                              <td className="table-price font-semibold">${Number(p.price || 0).toFixed(2)}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    stock > 5 ? 'badge-success' : stock > 0 ? 'badge-warning' : 'badge-danger'
                                  }`}
                                >
                                  {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                                </span>
                              </td>
                              <td className="text-right">
                                <div className="table-action-buttons">
                                  <button
                                    onClick={() => openEditModal(p)}
                                    className="btn-table-icon edit"
                                    title="Edit Product"
                                  >
                                    <FiEdit2 />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteProduct(id)}
                                    className="btn-table-icon delete"
                                    title="Delete Product"
                                  >
                                    <FiTrash2 />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ORDERS */}
            {activeTab === 'orders' && (
              <div className="admin-tab-content">
                <div className="tab-action-bar">
                  <h3 className="tab-heading">Recent Customer Orders</h3>
                </div>

                {orders.length === 0 ? (
                  <div className="empty-state">
                    <p>No customer orders placed yet.</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th>Total</th>
                          <th>Status Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => {
                          const orderId = order._id || order.id || 'N/A';
                          const shortId = orderId.length > 8 ? orderId.substring(orderId.length - 8) : orderId;
                          const customerName =
                            order.user?.name || order.shippingAddress?.fullName || 'Customer';
                          const customerEmail = order.user?.email || '';
                          const itemsCount =
                            order.orderItems?.length || order.items?.length || 1;
                          const currentStatus = order.status || (order.isDelivered ? 'Delivered' : 'Processing');

                          return (
                            <tr key={orderId}>
                              <td className="font-mono text-accent">#{shortId.toUpperCase()}</td>
                              <td>
                                <div>
                                  <div className="font-semibold">{customerName}</div>
                                  {customerEmail && <div className="table-subtext">{customerEmail}</div>}
                                </div>
                              </td>
                              <td className="table-subtext">
                                {new Date(order.createdAt || Date.now()).toLocaleDateString()}
                              </td>
                              <td>{itemsCount} items</td>
                              <td className="font-semibold text-white">
                                ${Number(order.totalPrice || order.total || 0).toFixed(2)}
                              </td>
                              <td>
                                <select
                                  value={currentStatus}
                                  onChange={(e) => handleUpdateOrderStatus(orderId, e.target.value)}
                                  className="admin-status-select"
                                >

                                  <option value="Processing">Processing</option>
                                  <option value="Shipped">Shipped</option>
                                  <option value="Delivered">Delivered</option>
                                  <option value="Cancelled">Cancelled</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Modal: Add or Edit Product */}
        {modalOpen && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
                <button onClick={closeModal} className="modal-close-btn" aria-label="Close modal">
                  <FiX size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="modal-form">
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Aura Wireless Headphones"
                    value={formData.name}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleFormChange}
                      className="form-select"
                    >
                      {categoriesList.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Price ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      name="price"
                      required
                      placeholder="199.99"
                      value={formData.price}
                      onChange={handleFormChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Stock Inventory *</label>
                    <input
                      type="number"
                      name="stock"
                      min="0"
                      required
                      placeholder="15"
                      value={formData.stock}
                      onChange={handleFormChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Image URL</label>
                    <input
                      type="url"
                      name="image"
                      placeholder="https://images.unsplash.com/..."
                      value={formData.image}
                      onChange={handleFormChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    name="description"
                    required
                    rows="3"
                    placeholder="Detail key product features, build materials, specs..."
                    value={formData.description}
                    onChange={handleFormChange}
                    className="form-textarea"
                  ></textarea>
                </div>

                <div className="modal-actions">
                  <button type="button" onClick={closeModal} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={savingProduct} className="btn btn-primary">
                    <FiCheck className="btn-icon" />
                    {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
