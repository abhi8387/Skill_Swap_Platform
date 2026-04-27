import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register({ showToast }) {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await register(form);
      showToast('Account created!');
      nav('/me');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form card" onSubmit={submit}>
      <h1>Create account</h1>
      {err && <div className="error">{err}</div>}
      <div className="row" style={{ gap: 10 }}>
        <div className="form-row" style={{ flex: 1 }}>
          <label>First name</label>
          <input value={form.first_name} onChange={onChange('first_name')} required />
        </div>
        <div className="form-row" style={{ flex: 1 }}>
          <label>Last name</label>
          <input value={form.last_name} onChange={onChange('last_name')} required />
        </div>
      </div>
      <div className="form-row">
        <label>Email</label>
        <input type="email" value={form.email} onChange={onChange('email')} required />
      </div>
      <div className="form-row">
        <label>Password</label>
        <input type="password" value={form.password} onChange={onChange('password')} required minLength={6} />
      </div>
      <button className="btn" disabled={loading}>{loading ? 'Creating…' : 'Create account'}</button>
      <p className="muted" style={{ marginTop: 16, fontSize: '0.88rem' }}>
        Already a member? <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}
