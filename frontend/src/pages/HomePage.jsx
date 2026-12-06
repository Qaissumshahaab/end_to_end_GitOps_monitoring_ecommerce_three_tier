import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiArrowUpRight,
  FiTruck,
  FiShield,
  FiHeadphones,
  FiRefreshCw,
  FiSmartphone,
  FiTag,
  FiBook,
  FiHome,
  FiActivity,
  FiShoppingBag,
  FiAlertTriangle,
  FiBox
} from 'react-icons/fi';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import useRevealOnScroll from '../hooks/useRevealOnScroll';

// Must stay in sync with the `category` enum defined in backend/models/Product.js
const categories = [
  { name: 'Electronics', icon: FiSmartphone, query: 'Electronics', tagline: 'Gadgets worth obsessing over' },
  { name: 'Clothing', icon: FiTag, query: 'Clothing', tagline: 'Everyday staples, well made' },
  { name: 'Books', icon: FiBook, query: 'Books', tagline: 'Stories & ideas worth keeping' },
  { name: 'Home & Kitchen', icon: FiHome, query: 'Home & Kitchen', tagline: 'For a home that feels like you' },
  { name: 'Sports', icon: FiActivity, query: 'Sports', tagline: 'Gear built for the long run' },
  { name: 'Toys', icon: FiBox, query: 'Toys', tagline: 'Playtime, thoughtfully designed' },
];

const HomePage = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchFeatured = async () => {
      try {
        const data = await api.get('/products?limit=8&sort=newest');
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
          ? data.products
          : [];
        if (cancelled) return;
        setFeaturedProducts(list.slice(0, 8));
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load featured products:', err.message);
        setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchFeatured();
    return () => {
      cancelled = true;
    };
  }, []);

  // Lightweight scroll-reveal: sections fade/slide into view once as the
  // user scrolls down the page, instead of everything animating at once.
  const heroRef = useRevealOnScroll();
  const featuresRef = useRevealOnScroll();
  const categoriesRef = useRevealOnScroll();
  const featuredRef = useRevealOnScroll();
  const promoRef = useRevealOnScroll();

  return (
    <div className="home-page">
      {/* Hero Section — asymmetric editorial layout instead of a centered
          headline over blurred gradient blobs. */}
      <section className="hero reveal-on-scroll" ref={heroRef}>
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Autumn / Winter Edit</span>
            <h1 className="hero-title">
              Things worth
              <br />
              <span className="hero-title-script">keeping around.</span>
            </h1>
            <p className="hero-subtitle">
              ShopVerse is a small, carefully edited catalog — no infinite scroll of
              look-alike gadgets, just pieces we'd actually buy ourselves. Free returns,
              honest pricing, no surprises at checkout.
            </p>

            <div className="hero-actions">
              <Link to="/products" className="btn btn-primary btn-lg hero-cta">
                Shop the collection <FiArrowRight className="btn-icon" />
              </Link>
              <a href="#featured" className="hero-secondary-link">
                See what's new <FiArrowUpRight />
              </a>
            </div>

            <dl className="hero-facts">
              <div className="hero-fact">
                <dt>Shipping</dt>
                <dd>Free over $50</dd>
              </div>
              <div className="hero-fact">
                <dt>Returns</dt>
                <dd>30 days, no questions</dd>
              </div>
              <div className="hero-fact">
                <dt>Checkout</dt>
                <dd>256-bit encrypted</dd>
              </div>
            </dl>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-tile hero-tile-a">
              <img
                src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80"
                alt=""
                loading="eager"
              />
            </div>
            <div className="hero-tile hero-tile-b">
              <img
                src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80"
                alt=""
                loading="eager"
              />
            </div>
            <div className="hero-note-card">
              <span className="hero-note-kicker">Rated by customers</span>
              <span className="hero-note-score">4.8 / 5</span>
              <span className="hero-note-sub">across 2,100+ reviews</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip — a thin horizontal bar instead of four boxed "feature
          cards", closer to how boutique retail sites present guarantees. */}
      <section className="trust-strip reveal-on-scroll" ref={featuresRef}>
        <div className="container trust-strip-row">
          <div className="trust-item">
            <FiTruck className="trust-icon" />
            <div>
              <strong>Free express shipping</strong>
              <span>On every order over $50</span>
            </div>
          </div>
          <div className="trust-item">
            <FiShield className="trust-icon" />
            <div>
              <strong>Secure checkout</strong>
              <span>256-bit encrypted payments</span>
            </div>
          </div>
          <div className="trust-item">
            <FiHeadphones className="trust-icon" />
            <div>
              <strong>Real human support</strong>
              <span>Here seven days a week</span>
            </div>
          </div>
          <div className="trust-item">
            <FiRefreshCw className="trust-icon" />
            <div>
              <strong>Easy 30-day returns</strong>
              <span>No restocking fees, ever</span>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section — horizontal, numbered editorial list instead
          of a generic icon grid. */}
      <section className="categories-section reveal-on-scroll" ref={categoriesRef}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-tag">Browse</span>
              <h2 className="section-title">Shop by category</h2>
            </div>
            <Link to="/products" className="view-all-link">
              See everything <FiArrowRight />
            </Link>
          </div>

          <div className="categories-row">
            {categories.map((cat, idx) => {
              const IconComponent = cat.icon;
              return (
                <Link
                  key={cat.query}
                  to={`/products?category=${encodeURIComponent(cat.query)}`}
                  className="category-card"
                >
                  <span className="category-index">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="category-icon-box">
                    <IconComponent />
                  </div>
                  <h3 className="category-name">{cat.name}</h3>
                  <span className="category-tagline">{cat.tagline}</span>
                  <span className="category-arrow">
                    <FiArrowUpRight />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="featured-section reveal-on-scroll" id="featured" ref={featuredRef}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-tag">Just in</span>
              <h2 className="section-title">Freshest arrivals</h2>
            </div>
            <Link to="/products" className="btn btn-secondary btn-sm">
              View all products <FiArrowRight className="btn-icon" />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner message="Loading featured products..." />
          ) : loadError ? (
            <div className="empty-state">
              <div className="empty-icon-box" style={{ color: 'var(--danger)' }}>
                <FiAlertTriangle size={40} />
              </div>
              <h3 className="empty-title">Unable to load featured products</h3>
              <p className="empty-description">
                We're having trouble reaching the store. Please try refreshing the page.
              </p>
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon-box">
                <FiShoppingBag size={40} />
              </div>
              <h3 className="empty-title">New arrivals coming soon</h3>
              <p className="empty-description">
                Our catalog is being restocked — check back shortly, or browse the full store.
              </p>
            </div>
          ) : (
            <div className="product-grid">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))}
            </div>
          )}

          <div className="featured-bottom-cta">
            <Link to="/products" className="btn btn-primary btn-lg">
              Explore full catalog <FiArrowRight className="btn-icon" />
            </Link>
          </div>
        </div>
      </section>

      {/* Membership Callout */}
      <section className="promo-banner-section reveal-on-scroll" ref={promoRef}>
        <div className="container">
          <div className="promo-banner">
            <div className="promo-content">
              <span className="promo-tag">ShopVerse Insider</span>
              <h3 className="promo-title">Get $25 off your first order</h3>
              <p className="promo-desc">
                Create a free account for early access to new arrivals, members-only pricing,
                and a one-time welcome credit — no subscription required.
              </p>
              <div className="promo-actions">
                <Link to="/register" className="btn btn-primary">
                  Create free account
                </Link>
                <Link to="/products" className="promo-secondary-link">
                  or keep browsing <FiArrowRight />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
