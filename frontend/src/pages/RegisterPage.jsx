import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiUser,
  FiMail,
  FiLock,
  FiArrowRight,
  FiAlertCircle,
  FiEye,
  FiEyeOff,
  FiCheck,
  FiX,
  FiShield,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Purely informational quality signal — the only real, enforced rule is
// the 6-character minimum (see the live checklist below), so this never
// implies a requirement the backend doesn't actually check.
const getPasswordStrength = (password) => {
  if (!password) return { score: 0, label: '', className: '' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[0-9]/.test(password) && /[a-zA-Z]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password))) score += 1;
  score = Math.min(score, 4);

  const levels = {
    1: { label: 'Weak', className: 'weak' },
    2: { label: 'Fair', className: 'fair' },
    3: { label: 'Good', className: 'good' },
    4: { label: 'Strong', className: 'strong' },
  };
  return { score, ...(levels[score] || { label: '', className: '' }) };
};

const RegisterPage = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({ name: false, email: false, password: false, confirmPassword: false });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const emailIsInvalid = touched.email && formData.email.trim() && !EMAIL_PATTERN.test(formData.email.trim());
  const meetsMinLength = formData.password.length >= 6;
  const passwordsMatch = formData.confirmPassword.length > 0 && formData.confirmPassword === formData.password;
  const passwordsMismatch = formData.confirmPassword.length > 0 && formData.confirmPassword !== formData.password;

  const strength = useMemo(() => getPasswordStrength(formData.password), [formData.password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setTouched({ name: true, email: true, password: true, confirmPassword: true });

    if (!formData.name.trim()) {
      setErrorMessage('Full name is required');
      return;
    }
    if (!formData.email.trim() || !EMAIL_PATTERN.test(formData.email.trim())) {
      setErrorMessage('A valid email address is required');
      return;
    }
    if (formData.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await register(formData.name.trim(), formData.email.trim(), formData.password);
      setSuccess(true);
      toast.success('Account created successfully! Welcome to ShopVerse.');
      setTimeout(() => navigate('/', { replace: true }), 550);
    } catch (err) {
      console.error('Registration failure:', err);
      const msg = err.message || 'Registration failed. The email may already be in use.';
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
          <span className="auth-visual-eyebrow">Join ShopVerse</span>
          <h1 className="auth-visual-title">
            Your next favorite <em>thing</em> is one click away.
          </h1>
          <p className="auth-visual-desc">
            Create a free account for early access to new arrivals, a welcome
            credit on your first order, and a faster checkout every time after.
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
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">It takes less than a minute.</p>
          </div>

          {errorMessage && (
            <div className="auth-error-alert" role="alert">
              <FiAlertCircle className="error-icon" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="field-group">
              <div className="field-shell">
                <FiUser className="field-icon" />
                <input
                  type="text"
                  id="name"
                  name="name"
                  placeholder=" "
                  value={formData.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="field-input"
                  autoComplete="name"
                />
                <label htmlFor="name" className="field-label">
                  Full name
                </label>
              </div>
            </div>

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
                  autoComplete="new-password"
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

              {formData.password && (
                <div className="pw-strength">
                  <div className="pw-strength-track">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`pw-strength-seg ${i < strength.score ? `filled-${strength.className}` : ''}`}
                      ></span>
                    ))}
                  </div>
                  {strength.label && (
                    <span className={`pw-strength-label ${strength.className}`}>
                      Password strength: {strength.label}
                    </span>
                  )}
                </div>
              )}

              <div className={`pw-requirement ${meetsMinLength ? 'met' : ''}`}>
                <span className="pw-requirement-dot">{meetsMinLength && <FiCheck />}</span>
                At least 6 characters
              </div>
            </div>

            <div className="field-group">
              <div
                className={`field-shell ${passwordsMismatch ? 'field-invalid' : ''} ${
                  passwordsMatch ? 'field-valid' : ''
                }`}
              >
                <FiLock className="field-icon" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder=" "
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="field-input"
                  autoComplete="new-password"
                  style={{ paddingRight: '72px' }}
                />
                <label htmlFor="confirmPassword" className="field-label">
                  Confirm password
                </label>
                {passwordsMatch && (
                  <span className="field-end-icon is-valid" style={{ right: '46px' }}>
                    <FiCheck />
                  </span>
                )}
                {passwordsMismatch && (
                  <span className="field-end-icon is-invalid" style={{ right: '46px' }}>
                    <FiX />
                  </span>
                )}
                <button
                  type="button"
                  className="field-toggle-btn"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {passwordsMismatch && <span className="field-hint is-invalid">Passwords do not match</span>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`btn btn-primary btn-block btn-lg auth-submit-btn ${success ? 'is-success' : ''}`}
            >
              {success ? (
                <>
                  <FiCheck className="btn-icon" /> Account created
                </>
              ) : loading ? (
                <>
                  <span className="btn-spinner"></span> Creating account...
                </>
              ) : (
                <>
                  Create Account <FiArrowRight className="btn-icon" />
                </>
              )}
            </button>
          </form>

          <div className="auth-trust-note">
            <FiShield /> Your information is encrypted and never shared.
          </div>

          <div className="auth-footer">
            <p>
              Already have an account?{' '}
              <Link to="/login" className="auth-switch-link">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
