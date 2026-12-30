import { NavLink } from 'react-router-dom';
import UserMenu from './UserMenu.jsx';

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/actions', label: 'Action Centre' },
  { to: '/targets', label: 'Targets' },
];

export default function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-left">
        <span className="navbar-brand">NextHop</span>
      </div>

      <div className="navbar-center">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className="navbar-right">
        <UserMenu />
      </div>
    </nav>
  );
}