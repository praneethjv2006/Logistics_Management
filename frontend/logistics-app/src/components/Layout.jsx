import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const roleMenuItems = {
  OperationsHead: [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/warehouses', label: 'Warehouses' },
    { path: '/inventory', label: 'Inventory' },
    { path: '/shipments', label: 'Shipments' },
    { path: '/users', label: 'Users' },
    { path: '/reports', label: 'Reports' },
    { path: '/audit', label: 'Audit Logs' },
  ],
  WarehouseManager: [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/warehouses', label: 'Warehouses' },
    { path: '/inventory', label: 'Inventory' },
    { path: '/shipments', label: 'Shipments' },
    { path: '/reports', label: 'Reports' },
  ],
  GroundStaff: [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/inventory', label: 'Inventory' },
    { path: '/shipments', label: 'Shipments' },
  ],
  AuditAccounts: [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/reports', label: 'Reports' },
    { path: '/audit', label: 'Audit Logs' },
  ],
};

const roleLabels = {
  OperationsHead: 'Operations Head',
  WarehouseManager: 'Warehouse Manager',
  GroundStaff: 'Ground Staff',
  AuditAccounts: 'Audit & Accounts',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = roleMenuItems[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-dark)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-color)] bg-[var(--bg-dark)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Operations Platform</p>
              <h1 className="text-2xl font-semibold text-white">Warehouse Management</h1>
            </div>
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-panel)] px-4 py-3">
                <p className="text-sm font-medium text-white">{user?.fullName}</p>
                <p className="text-xs text-[var(--text-secondary)]">{roleLabels[user?.role]}{user?.city ? ` · ${user.city}` : ''}</p>
              </div>
              <button onClick={handleLogout} className="btn-secondary justify-center">
                Logout
              </button>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `topnav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
