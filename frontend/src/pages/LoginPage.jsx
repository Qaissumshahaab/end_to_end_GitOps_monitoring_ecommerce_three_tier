import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMail, FiLock, FiArrowRight, FiAlertCircle, FiEye, FiEyeOff, FiCheck, FiShield } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [touched, setTouched] = useState({ email: false, password: false });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Destination after login
  const from = location.state?.from?.pathname || '/';

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const emailIsInvalid = touched.email && formData.email.trim() && !EMAIL_PATTERN.test(formData.email.trim());

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setTouched({ email: true, password: true });

    if (!formData.email.trim() || !formData.password) {
      setErrorMessage('Please provide both email and password');
      return;
    }
    if (!EMAIL_PATTERN.test(formData.email.trim())) {
      setErrorMessage('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      await login(formData.email.trim(), formData.password);
      setSuccess(true);
      toast.success('Welcome back to ShopVerse!');
      // A brief, deliberate pause lets the success state register before
      // navigating away, instead of an instant jump-cut.
      setTimeout(() => navigate(from, { replace: true }), 550);
    } catch (err) {
      console.error('Login failure:', err);
      const msg = err.message || 'Invalid credentials. Please verify your email and password.';
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Immersive brand panel */}
      <div className="auth-visual-panel">
        <div className="auth-blob auth-blob-1"></div>
        <div className="auth-blob auth-blob-2"></div>
        <div className="auth-blob auth-blob-3"></div>

        <div className="auth-visual-top">
          <Link to="/" className="navbar-logo">
            <img src="/Hustle%20Vendor.jpg" alt="" className="navbar-logo-image" />
            <span className="logo-text">ShopVerse</span>
          </Link>
        </div>

        <div className="auth-visual-content">
          <span className="auth-visual-eyebrow">Welcome back</span>
          <h1 className="auth-visual-title">
            Good to see you <em>again.</em>
          </h1>
          <p className="auth-visual-desc">
            Your cart, your orders, your favorites — exactly where you left them.
            Sign in to pick up right where you left off.
          </p>
        </div>

        <div className="auth-visual-bottom">
          <div className="auth-avatar-stack" aria-hidden="true">
            <span className="mini-avatar" style={{ background: 'var(--accent)' }}>JD</span>
            <span className="mini-avatar" style={{ background: 'var(--success)' }}>AM</span>
            <span className="mini-avatar" style={{ background: 'var(--warning)' }}>KL</span>
            <span className="mini-avatar" style={{ background: 'var(--accent-dark)' }}>RS</span>
          </div>
          <div className="auth-proof-card">
            <span className="auth-proof-score">4.8/5</span>
            <span className="auth-proof-text">
              <strong>Loved by 50,000+ shoppers</strong>
              <br />
              across 2,100+ reviews
            </span>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="navbar-logo">
              <img src="/Hustle%20Vendor.jpg" alt="" className="navbar-logo-image" />
              <span className="logo-text">ShopVerse</span>
            </Link>
            <h1 className="auth-title">Sign in</h1>
            <p className="auth-subtitle">Enter your details to access your account.</p>
          </div>

          {errorMessage && (
            <div className="auth-error-alert" role="alert">
              <FiAlertCircle className="error-icon" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="field-group">
              <div className={`field-shell ${emailIsInvalid ? 'field-invalid' : ''}`}>
                <FiMail className="field-icon" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder=" "
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="field-input"
                  autoComplete="email"
                />
                <label htmlFor="email" className="field-label">
                  Email address
                </label>
              </div>
              {emailIsInvalid && <span className="field-hint is-invalid">Please enter a valid email address</span>}
            </div>

            <div className="field-group">
              <div className="field-shell">
                <FiLock className="field-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  placeholder=" "
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="field-input"
                  autoComplete="current-password"
                  style={{ paddingRight: '46px' }}
                />
                <label htmlFor="password" className="field-label">
                  Password
                </label>
                <button
                  type="button"
                  className="field-toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`btn btn-primary btn-block btn-lg auth-submit-btn ${success ? 'is-success' : ''}`}
            >
              {success ? (
                <>
                  <FiCheck className="btn-icon" /> Signed in
                </>
              ) : loading ? (
                <>
                  <span className="btn-spinner"></span> Authenticating...
                </>
              ) : (
                <>
                  Sign In <FiArrowRight className="btn-icon" />
                </>
              )}
            </button>
          </form>

          <div className="auth-trust-note">
            <FiShield /> Your information is encrypted and never shared.
          </div>

          <div className="auth-footer">
            <p>
              Don't have an account yet?{' '}
              <Link to="/register" className="auth-switch-link">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
