import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const roleLabels = {
  OperationsHead: 'Operations Head',
  WarehouseManager: 'Warehouse Manager',
  GroundStaff: 'Ground Staff',
  AuditAccounts: 'Audit & Accounts',
};

export default function LoginPage() {
  const [access, setAccess] = useState({ warehouses: [], users: [] });
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingAccess, setLoadingAccess] = useState(true);
  const { directLogin, getDemoAccess } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const loadAccess = async () => {
      setLoadingAccess(true);
      try {
        const data = await getDemoAccess();
        setAccess(data);
        const firstRole = [...new Set(data.users.map((user) => user.role))][0] || '';
        setSelectedRole(firstRole);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load sign-in users');
      } finally {
        setLoadingAccess(false);
      }
    };

    loadAccess();
  }, [getDemoAccess]);

  const availableRoles = useMemo(
    () => [...new Set(access.users.map((user) => user.role))],
    [access.users]
  );

  const filteredUsers = useMemo(
    () => access.users.filter((user) => user.role === selectedRole),
    [access.users, selectedRole]
  );

  useEffect(() => {
    setSelectedUserId(filteredUsers[0]?.id || '');
  }, [filteredUsers]);

  const selectedUser = filteredUsers.find((user) => user.id === selectedUserId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      toast.error('Select a user to continue');
      return;
    }

    setLoading(true);
    try {
      await directLogin(selectedUserId);
      toast.success(`Signed in as ${selectedUser?.fullName || 'user'}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-dark)] text-[var(--text-primary)]">
      <div className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-10">
        <div className="grid w-full gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">Unified Operations</p>
              <h1 className="max-w-xl text-4xl font-semibold leading-tight text-white">
                Warehouse Management
              </h1>
              <p className="max-w-2xl text-base leading-7 text-[var(--text-secondary)]">
                Direct access for management, warehouse teams, ground staff, and audit stakeholders across five default warehouse locations.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-5">
                <p className="text-sm text-[var(--text-secondary)]">Warehouses</p>
                <p className="mt-2 text-3xl font-semibold text-white">{access.warehouses.length}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-5">
                <p className="text-sm text-[var(--text-secondary)]">Stakeholders</p>
                <p className="mt-2 text-3xl font-semibold text-white">{access.users.length}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-5">
                <p className="text-sm text-[var(--text-secondary)]">Roles</p>
                <p className="mt-2 text-3xl font-semibold text-white">{availableRoles.length}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-6">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-white">Default warehouse roster</h2>
                <span className="text-sm text-[var(--text-secondary)]">Preloaded for quick access</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {access.warehouses.map((warehouse) => (
                  <div key={warehouse.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-soft)] p-4">
                    <p className="font-medium text-white">{warehouse.name}</p>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">{warehouse.city}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass-card relative mx-auto w-full max-w-lg"
          >
            <div className="mb-8 space-y-2">
              <h2 className="text-2xl font-semibold text-white">Sign in</h2>
              <p className="text-sm leading-6 text-[var(--text-secondary)]">
                Select a role and stakeholder name. Passwords are disabled for this seeded access flow.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label">Role</label>
                <select
                  className="select-field"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  disabled={loadingAccess}
                >
                  {availableRoles.map((role) => (
                    <option key={role} value={role}>{roleLabels[role] || role}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">User</label>
                <select
                  className="select-field"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={loadingAccess || filteredUsers.length === 0}
                >
                  {filteredUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName}{user.warehouseName ? ` - ${user.warehouseName}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-soft)] p-4 text-sm text-[var(--text-secondary)]">
                <p className="font-medium text-white">Selected access</p>
                <p className="mt-2">Role: {selectedUser ? roleLabels[selectedUser.role] || selectedUser.role : 'Select a role'}</p>
                <p className="mt-1">Warehouse: {selectedUser?.warehouseName || 'Global access'}</p>
                <p className="mt-1">City: {selectedUser?.city || 'Multi-city'}</p>
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={loading || loadingAccess || !selectedUserId}
                className="btn-primary w-full justify-center py-3 text-base"
              >
                {loading || loadingAccess ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  'Sign In'
                )}
              </motion.button>
            </form>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
