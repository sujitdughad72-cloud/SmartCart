import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function OAuth2Callback() {
  const { completeGoogleLogin } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    if (searchParams.has('error')) {
      setError('Google sign-in could not be completed. Please try again.');
      return;
    }
    let active = true;
    completeGoogleLogin()
      .then(() => { if (active) navigate('/', { replace: true }); })
      .catch(() => {
        if (active) setError('Google sign-in failed or expired. Please start again.');
      });
    return () => { active = false; };
  }, [completeGoogleLogin, navigate, searchParams]);

  return (
    <main className="container section auth-page">
      <section className="card auth-card auth-callback">
        {error ? (
          <>
            <div className="auth-brand-icon auth-error-icon"><ShieldAlert size={24} /></div>
            <h1>Google sign-in failed</h1>
            <p className="muted">{error}</p>
            <Link className="btn btn-cta auth-submit" to="/login">Return to sign in</Link>
          </>
        ) : (
          <>
            <Loader2 size={30} className="spin" />
            <h1>Completing sign-in</h1>
            <p className="muted">Securely connecting your SmartCart account…</p>
          </>
        )}
      </section>
    </main>
  );
}
