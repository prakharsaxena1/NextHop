import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login, logout } from '../../store/uiSlice.js';

export default function UserMenu() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.ui.user);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  return (
    <div className="user-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className="user-btn"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="user-avatar">
          {(user || '?').charAt(0).toUpperCase()}
        </span>
        <span className="user-name">{user || 'Signed out'}</span>
        <span className="user-caret">▾</span>
      </button>

      {open && (
        <div className="user-dropdown">
          <div className="user-dropdown-name">{user || 'Not signed in'}</div>

          <button
            type="button"
            className="dropdown-item"
            onClick={() => {
              navigate('/settings');
              setOpen(false);
            }}
          >
            Settings
          </button>

          {user ? (
            <button
              type="button"
              className="dropdown-item danger"
              onClick={() => {
                dispatch(logout());
                setOpen(false);
              }}
            >
              Logout
            </button>
          ) : (
            <button
              type="button"
              className="dropdown-item"
              onClick={() => {
                dispatch(login());
                setOpen(false);
              }}
            >
              Sign in
            </button>
          )}
        </div>
      )}
    </div>
  );
}