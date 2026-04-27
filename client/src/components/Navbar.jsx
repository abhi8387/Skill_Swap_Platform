import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="nav">
      <div className="nav-inner">
        <NavLink to="/" className="brand">
          <span className="brand-dot" /> SkillSwap
        </NavLink>

        <div className="nav-links">
          <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Browse
          </NavLink>
          {user && (
            <>
              <NavLink to="/me" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                My Skills
              </NavLink>
              <NavLink to="/swaps" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                Swaps
              </NavLink>
            </>
          )}
        </div>

        <div className="nav-right">
          {user ? (
            <>
              <span className="muted" style={{ fontSize: '0.88rem' }}>
                {user.first_name}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-ghost btn-sm">Login</NavLink>
              <NavLink to="/register" className="btn btn-sm">Sign up</NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
