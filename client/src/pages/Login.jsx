import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login({ showToast }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await login(email, password);
      showToast('Welcome back!');
      nav('/');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form card" onSubmit={submit}>
      <h1>Welcome back</h1>
      {err && <div className="error">{err}</div>}
      <div className="form-row">
        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div className="form-row">
        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      <button className="btn" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      <p className="muted" style={{ marginTop: 16, fontSize: '0.88rem' }}>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}
