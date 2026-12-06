import React from 'react';
import { Link } from 'react-router-dom';
import { FiGithub, FiTwitter, FiInstagram, FiMail, FiMapPin, FiPhone, FiHeadphones } from 'react-icons/fi';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="container footer-container">
          {/* Column 1: Brand & About */}
          <div className="footer-col footer-brand">
            <Link to="/" className="navbar-logo">
              <img src="/Hustle%20Vendor.jpg" alt="" className="navbar-logo-image" />
              <span className="logo-text">ShopVerse</span>
            </Link>
            <p className="footer-description">
              Elevating your digital shopping experience. Premium curated collections,
              cutting-edge technology, and seamless doorstep delivery.
            </p>
            <div className="footer-socials">
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="social-link" aria-label="Twitter">
                <FiTwitter />
              </a>
              <a href="https://github.com" target="_blank" rel="noreferrer" className="social-link" aria-label="Github">
                <FiGithub />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-link" aria-label="Instagram">
                <FiInstagram />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="footer-col">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products?category=Electronics">Electronics</Link></li>
              <li><Link to="/products?category=Clothing">Clothing</Link></li>
              <li><Link to="/cart">Shopping Cart</Link></li>
              <li><Link to="/orders">Order Tracking</Link></li>
            </ul>
          </div>

          {/* Column 3: Contact & Info */}
          <div className="footer-col">
            <h4 className="footer-heading">Contact & Support</h4>
            <ul className="footer-contact-list">
              <li>
                <FiMapPin className="footer-icon" />
                <span>100 Innovation Blvd, Tech City, CA 94016</span>
              </li>
              <li>
                <FiMail className="footer-icon" />
                <span>support@shopverse.io</span>
              </li>
              <li>
                <FiPhone className="footer-icon" />
                <span>+1 (800) 555-0199</span>
              </li>
            </ul>
            <div className="footer-badge-box">
              <FiHeadphones className="footer-support-icon" aria-hidden="true" />
              <span>24/7 Concierge Support Live</span>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-container">
          <p className="footer-copyright">
            &copy; {currentYear} ShopVerse Technologies Inc. All rights reserved.
          </p>
          <div className="footer-legal-links">
            <a href="#privacy">Privacy Policy</a>
            <span className="divider-bullet">•</span>
            <a href="#terms">Terms of Service</a>
            <span className="divider-bullet">•</span>
            <a href="#security">Security</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
