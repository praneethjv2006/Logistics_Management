import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { authAPI, warehouseAPI } from '../services/api';
import { PageHeader, DataTable, Modal, FormField, LoadingSpinner } from '../components/ui/SharedComponents';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineBan, HiOutlineCheckCircle } from 'react-icons/hi';

const roles = [
  { value: 'OperationsHead', label: 'Operations Head' },
  { value: 'WarehouseManager', label: 'Warehouse Manager' },
  { value: 'GroundStaff', label: 'Ground Staff' },
  { value: 'AuditAccounts', label: 'Audit & Accounts' },
];

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'GroundStaff', assignedWarehouseId: '', city: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [usersRes, whRes] = await Promise.all([authAPI.getUsers(), warehouseAPI.getAll()]);
      setUsers(usersRes.data);
      setWarehouses(whRes.data);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await authAPI.register(form);
      toast.success('User created');
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleToggle = async (id) => {
    try {
      await authAPI.toggleUser(id);
      toast.success('User status updated');
      loadData();
    } catch (err) {
      toast.error('Failed to toggle user status');
    }
  };

  const roleLabel = (role) => roles.find(r => r.value === role)?.label || role;

  const columns = [
    { key: 'fullName', label: 'Name', render: (v) => <span className="font-semibold">{v}</span> },
    { key: 'email', label: 'Email', render: (v) => <span className="text-[var(--text-secondary)]">{v}</span> },
    { key: 'role', label: 'Role', render: (v) => (
      <span className={`status-badge ${v === 'OperationsHead' ? 'status-dispatched' : v === 'WarehouseManager' ? 'status-atwarehouse' : v === 'GroundStaff' ? 'status-intransit' : 'status-created'}`}>
        {roleLabel(v)}
      </span>
    )},
    { key: 'city', label: 'City', render: (v) => v || '-' },
    { key: 'isActive', label: 'Status', render: (v) => (
      <span className={`status-badge ${v ? 'status-delivered' : 'status-cancelled'}`}>{v ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'actions', label: 'Actions', render: (_, row) => (
      <button onClick={(e) => { e.stopPropagation(); handleToggle(row.id); }}
        className={`${row.isActive ? 'btn-danger' : 'btn-success'} text-xs py-1 px-3`}>
        {row.isActive ? <><HiOutlineBan /> Deactivate</> : <><HiOutlineCheckCircle /> Activate</>}
      </button>
    )}
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle={`${users.length} users registered`}
        actions={
          <button onClick={() => { setForm({ fullName: '', email: '', password: '', role: 'GroundStaff', assignedWarehouseId: '', city: '' }); setShowModal(true); }} className="btn-primary">
            <HiOutlinePlus /> Add User
          </button>
        }
      />

      {/* Role Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {roles.map(r => (
          <motion.div key={r.value} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card text-center">
            <p className="text-2xl font-bold">{users.filter(u => u.role === r.value).length}</p>
            <p className="text-xs text-[var(--text-secondary)]">{r.label}</p>
          </motion.div>
        ))}
      </div>

      <DataTable columns={columns} data={users} emptyMessage="No users found" />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create User">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Full Name">
            <input className="input-field" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </FormField>
          <FormField label="Email">
            <input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </FormField>
          <FormField label="Password">
            <input type="password" className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Role">
              <select className="select-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required>
                {roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </FormField>
            <FormField label="City">
              <input className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Optional" />
            </FormField>
          </div>
          {(form.role === 'WarehouseManager' || form.role === 'GroundStaff') && (
            <FormField label="Assign Warehouse">
              <select className="select-field" value={form.assignedWarehouseId} onChange={(e) => setForm({ ...form, assignedWarehouseId: e.target.value })}>
                <option value="">Select warehouse</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.name} - {w.city}</option>)}
              </select>
            </FormField>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create User</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
