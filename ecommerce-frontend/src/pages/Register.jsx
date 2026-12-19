import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, UserRoundPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/format';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [details, setDetails] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await register(details);
      toast.success('Account created. Sign in to continue.');
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError, 'Registration failed. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container section auth-page">
      <section className="card auth-card">
        <div className="auth-brand-icon"><UserRoundPlus size={24} /></div>
        <p className="eyebrow">Join SmartCart</p>
        <h1>Create your account</h1>
        <p className="muted">Your account is ready for smarter shopping.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <form className="auth-form" onSubmit={submit}>
          <label className="field">
            <span>Username</span>
            <input autoComplete="username" minLength={1} maxLength={100} required value={details.username}
              onChange={(event) => setDetails({ ...details, username: event.target.value })} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="new-password" minLength={12} maxLength={72} required
              value={details.password}
              onChange={(event) => setDetails({ ...details, password: event.target.value })} />
            <small>Use at least 12 characters.</small>
          </label>
          <button className="btn btn-cta auth-submit" type="submit" disabled={submitting}>
            {submitting ? <><Loader2 size={17} className="spin" /> Creating account…</> : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
