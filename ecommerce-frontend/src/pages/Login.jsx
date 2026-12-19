import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LockKeyhole, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/format';

export default function Login() {
  const { login, startGoogleLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(credentials);
      toast.success('Welcome back to SmartCart.');
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (requestError) {
      const message = errorMessage(requestError, 'Sign in failed. Check your username and password.');
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container section auth-page">
      <section className="card auth-card">
        <div className="auth-brand-icon"><ShoppingBag size={24} /></div>
        <p className="eyebrow">Welcome back</p>
        <h1>Sign in to SmartCart</h1>
        <p className="muted">Access your cart, saved products and orders.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <form className="auth-form" onSubmit={submit}>
          <label className="field">
            <span>Username</span>
            <input autoComplete="username" required value={credentials.username}
              onChange={(event) => setCredentials({ ...credentials, username: event.target.value })} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="current-password" required value={credentials.password}
              onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} />
          </label>
          <button className="btn btn-cta auth-submit" type="submit" disabled={submitting}>
            {submitting ? <><Loader2 size={17} className="spin" /> Signing in…</> : <><LockKeyhole size={17} /> Sign in</>}
          </button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        <button className="btn btn-secondary auth-google" type="button" onClick={startGoogleLogin}>
          <span className="google-mark" aria-hidden="true">G</span> Continue with Google
        </button>
        <p className="auth-switch">New to SmartCart? <Link to="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
