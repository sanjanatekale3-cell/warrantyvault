import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.title = `${isLogin ? 'Log in' : 'Create account'} | WarrantyVault`;
  }, [isLogin]);

  const set = (k) => (e) => {
    setError('');
    setForm((current) => ({ ...current, [k]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const email = form.email.trim().toLowerCase();
      if (isLogin) await login(email, form.password);
      else await register(form.name.trim(), email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message
        || (err.response
          ? 'The sign-in service is temporarily unavailable. Please try again.'
          : 'Unable to reach the sign-in service. Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="brand brand-light">
          <span className="brand-mark"><i className="bi bi-shield-check" /></span>
          <div>
            <strong>WarrantyVault</strong>
            <small>Digital warranty manager</small>
          </div>
        </div>

        <div className="auth-hero">
          <h2>Every warranty.<br />Every invoice.<br />One vault.</h2>
          <p>Track product warranties, store invoices and keep your repair history in a single secure place.</p>
          <ul className="auth-features">
            <li><i className="bi bi-shield-check" /> Warranty expiry tracking</li>
            <li><i className="bi bi-receipt" /> Invoice & certificate storage</li>
            <li><i className="bi bi-tools" /> Service and repair history</li>
            <li><i className="bi bi-graph-up-arrow" /> Expense summaries</li>
          </ul>
        </div>

        <small className="auth-copy">© {new Date().getFullYear()} WarrantyVault. Built with the MERN stack.</small>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <Link to="/" className="auth-back-link"><i className="bi bi-arrow-left" /> Back to sample vault</Link>
          <span className="auth-eyebrow">{isLogin ? 'YOUR VAULT IS WAITING' : 'GET STARTED FOR FREE'}</span>
          <h3>{isLogin ? 'Welcome back' : 'Create your account'}</h3>
          <p className="text-muted mb-4">
            {isLogin ? 'Log in to access your warranty vault.' : 'Start organizing your warranties in seconds.'}
          </p>

          {error && <div id="auth-error" className="auth-error" role="alert">
            <i className="bi bi-exclamation-circle-fill" aria-hidden="true" />
            <span>{error}</span>
          </div>}

          <form onSubmit={submit} className="d-grid gap-3">
            {!isLogin && (
              <div>
                <label className="form-label" htmlFor="auth-name">Full name</label>
                <input id="auth-name" name="name" autoComplete="name" className="form-control" value={form.name} onChange={set('name')} required placeholder="Your name" />
              </div>
            )}
            <div>
              <label className="form-label" htmlFor="auth-email">Email address</label>
              <input id="auth-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck="false" className="form-control" value={form.email} onChange={set('email')} required placeholder="you@example.com" aria-describedby={error ? 'auth-error' : undefined} />
            </div>
            <div>
              <label className="form-label" htmlFor="auth-password">Password</label>
              <div className="auth-password-wrap">
                <input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={isLogin ? 'current-password' : 'new-password'} className="form-control" value={form.password} onChange={set('password')} required minLength={6} placeholder={isLogin ? 'Enter your password' : 'At least 6 characters'} aria-describedby={error ? 'auth-error' : undefined} />
                <button className="auth-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                </button>
              </div>
            </div>
            <button className="btn btn-primary w-100 py-2 mt-1 auth-submit" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              {loading ? 'Signing you in…' : isLogin ? 'Log in' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-muted small mt-4 mb-0">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <Link to={isLogin ? '/register' : '/login'} className="fw-semibold text-decoration-none">
              {isLogin ? 'Sign up' : 'Log in'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
