import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function PasswordField({ value, onChange, autoComplete, label = 'Password' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor="password">{label}</label>
      <div className="row">
        <input id="password" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} required minLength={8} />
        <button type="button" className="btn ghost small" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
      </div>
    </div>
  );
}

function useAuthForm(action, initial) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await action(form);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return { form, set, error, busy, submit };
}

export function Login() {
  const { login } = useAuth();
  const f = useAuthForm(login, { email: '', password: '' });
  return (
    <form className="card form narrow" onSubmit={f.submit}>
      <h1>Log in</h1>
      {f.error && <div className="notice error" role="alert">{f.error}</div>}
      <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={f.form.email} onChange={f.set('email')} autoComplete="email" required /></div>
      <PasswordField value={f.form.password} onChange={f.set('password')} autoComplete="current-password" />
      <button className="btn" disabled={f.busy}>{f.busy ? 'Logging in…' : 'Log in'}</button>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
    </form>
  );
}

export function Register() {
  const { register } = useAuth();
  const f = useAuthForm(register, { name: '', email: '', password: '' });
  return (
    <form className="card form narrow" onSubmit={f.submit}>
      <h1>Create your account</h1>
      {f.error && <div className="notice error" role="alert">{f.error}</div>}
      <div className="field"><label htmlFor="name">Name</label><input id="name" value={f.form.name} onChange={f.set('name')} autoComplete="name" required minLength={2} maxLength={50} /></div>
      <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={f.form.email} onChange={f.set('email')} autoComplete="email" required /></div>
      <PasswordField value={f.form.password} onChange={f.set('password')} autoComplete="new-password" />
      <p className="muted small">Use at least 8 characters. Your email is never shown publicly.</p>
      <button className="btn" disabled={f.busy}>{f.busy ? 'Creating…' : 'Create account'}</button>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}
