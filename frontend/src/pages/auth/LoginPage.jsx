import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../../api/axios';
import { Alert, Wordmark, usePageTitle } from '../../components/ui';
import { portalHomeFor } from '../../utils/portal';
import {
  IconMail, IconLock, IconEye, IconEyeOff, IconArrowRight,
  IconShield, IconCheck, IconHeart, IconHospital, IconClipboard,
} from '../../components/icons';
import './LoginPage.css';

const ROLE_LINKS = [
  { role: 'DONOR', label: 'Donor', icon: <IconHeart /> },
  { role: 'RECEIVER', label: 'Receiver', icon: <IconClipboard /> },
  { role: 'HOSPITAL', label: 'Hospital', icon: <IconHospital /> },
];

function LoginPage({ onLogin }) {
  usePageTitle('Sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const sessionExpired = params.get('sessionExpired');
  const registeredRole = params.get('registered');
  const prefillEmail = params.get('email') || '';

  const [formData, setFormData] = useState({ email: prefillEmail, password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    axiosInstance.get('/api/accounts/stats/')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  const handleChange = (e) => setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email.trim() || !formData.password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.post('/api/accounts/login/', {
        email: formData.email.trim(),
        password: formData.password,
      });
      const { access, refresh, user } = res.data;
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('current_user', JSON.stringify(user));
      if (onLogin) onLogin(user);
      navigate(portalHomeFor(user?.role), { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'We could not sign you in. Please check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth-aside" aria-hidden="true">
        <div className="auth-aside-inner">
          <Wordmark light />
          <h1>Coordinated blood care, built for speed and trust.</h1>
          <p>
            One unified portal for donors, patients, and hospital blood banks—aligned with
            clinical safety and real-time stock traceability.
          </p>

          <ul className="auth-points">
            <li><IconShield /> Role-based clinical access control</li>
            <li><IconCheck /> Verified hospital &amp; donor registry</li>
            <li><IconCheck /> Live blood inventory &amp; request tracking</li>
          </ul>

          {stats && (
            <div className="auth-stats">
              <div className="auth-stat">
                <strong>{stats.donors ?? 0}</strong>
                <span>Registered donors</span>
              </div>
              <div className="auth-stat">
                <strong>{stats.hospitals ?? 0}</strong>
                <span>Verified hospitals</span>
              </div>
              <div className="auth-stat">
                <strong>{stats.receivers ?? 0}</strong>
                <span>Active receivers</span>
              </div>
            </div>
          )}
        </div>
      </aside>

      <div className="auth-main">
        <div className="auth-card">
          <header className="auth-head">
            <span className="eyebrow">Secure Portal Access</span>
            <h2>Sign in to your account</h2>
            <p className="muted">Enter your credentials to open your Donor, Receiver, Hospital, or Admin console.</p>
          </header>

          {sessionExpired && (
            <Alert tone="warning">Your session expired. Please sign in again to continue.</Alert>
          )}
          {registeredRole && (
            <Alert tone="success">
              {registeredRole.toUpperCase()} account created! Sign in below to access your portal.
            </Alert>
          )}
          {error && <Alert tone="error">{error}</Alert>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="email">Email address</label>
              <div className="input-affix">
                <span className="input-icon"><IconMail /></span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="input with-icon"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="password">Password</label>
              <div className="input-affix">
                <span className="input-icon"><IconLock /></span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="input with-icon with-trailing"
                  placeholder="Your password"
                  value={formData.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="input-trailing"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
              {loading ? 'Signing in…' : <>Sign in <IconArrowRight /></>}
            </button>
          </form>

          <div className="auth-divider">
            <span>New to Cloud Blood Bank? Register as</span>
          </div>

          <div className="auth-role-links">
            {ROLE_LINKS.map((item) => (
              <Link
                key={item.role}
                to={`/auth/register?role=${item.role}`}
                className="auth-role-pill"
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
