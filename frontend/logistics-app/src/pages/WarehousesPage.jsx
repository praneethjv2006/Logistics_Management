import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { warehouseAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Modal, FormField, LoadingSpinner } from '../components/ui/SharedComponents';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineOfficeBuilding } from 'react-icons/hi';

export default function WarehousesPage() {
  const { user } = useAuth();
  const [warehouses, setWarehouses] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [form, setForm] = useState({ name: '', city: '', address: '', capacity: '', managerId: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [whRes, mgRes] = await Promise.all([
        warehouseAPI.getAll(),
        user.role === 'OperationsHead' ? authAPI.getUsersByRole('WarehouseManager') : Promise.resolve({ data: [] })
      ]);
      setWarehouses(whRes.data);
      setManagers(mgRes.data);
    } catch (err) {
      toast.error('Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingWarehouse(null);
    setForm({ name: '', city: '', address: '', capacity: '', managerId: '' });
    setShowModal(true);
  };

  const openEdit = (wh) => {
    setEditingWarehouse(wh);
    setForm({ name: wh.name, city: wh.city, address: wh.address, capacity: String(wh.capacity), managerId: wh.managerId || '' });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, capacity: parseInt(form.capacity) };
      if (editingWarehouse) {
        await warehouseAPI.update(editingWarehouse.id, payload);
        toast.success('Warehouse updated');
      } else {
        await warehouseAPI.create(payload);
        toast.success('Warehouse created');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const columns = [
    { key: 'name', label: 'Name', render: (v) => <span className="font-semibold">{v}</span> },
    { key: 'city', label: 'City' },
    { key: 'address', label: 'Address', render: (v) => <span className="text-[var(--text-secondary)] truncate max-w-[200px] block">{v}</span> },
    { key: 'capacity', label: 'Capacity', render: (_, row) => (
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm">{row.currentOccupancy}/{row.capacity}</span>
          <span className="text-xs text-[var(--text-secondary)]">
            ({row.capacity > 0 ? Math.round((row.currentOccupancy / row.capacity) * 100) : 0}%)
          </span>
        </div>
        <div className="w-24 h-1.5 bg-[var(--bg-input)] rounded-full mt-1">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
            style={{ width: `${row.capacity > 0 ? Math.min(100, (row.currentOccupancy / row.capacity) * 100) : 0}%` }}
          />
        </div>
      </div>
    )},
    { key: 'isActive', label: 'Status', render: (v) => (
      <span className={`status-badge ${v ? 'status-delivered' : 'status-cancelled'}`}>
        {v ? 'Active' : 'Inactive'}
      </span>
    )},
    ...(user.role === 'OperationsHead' ? [{
      key: 'actions', label: 'Actions', render: (_, row) => (
        <button onClick={(e) => { e.stopPropagation(); openEdit(row); }} className="btn-secondary text-xs py-1.5 px-3">
          <HiOutlinePencil /> Edit
        </button>
      )
    }] : [])
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouses"
        subtitle={`${warehouses.length} warehouses across all cities`}
        actions={user.role === 'OperationsHead' && (
          <button onClick={openCreate} className="btn-primary">
            <HiOutlinePlus /> Add Warehouse
          </button>
        )}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card text-center">
          <p className="text-3xl font-bold text-blue-400">{warehouses.length}</p>
          <p className="text-sm text-[var(--text-secondary)]">Total Warehouses</p>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="glass-card text-center">
          <p className="text-3xl font-bold text-green-400">{warehouses.filter(w => w.isActive).length}</p>
          <p className="text-sm text-[var(--text-secondary)]">Active</p>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="glass-card text-center">
          <p className="text-3xl font-bold text-purple-400">{[...new Set(warehouses.map(w => w.city))].length}</p>
          <p className="text-sm text-[var(--text-secondary)]">Cities</p>
        </motion.div>
      </div>

      <DataTable columns={columns} data={warehouses} emptyMessage="No warehouses found" />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingWarehouse ? 'Edit Warehouse' : 'Create Warehouse'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Warehouse Name">
            <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="City">
              <input className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
            </FormField>
            <FormField label="Capacity">
              <input type="number" className="input-field" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} required min="1" />
            </FormField>
          </div>
          <FormField label="Address">
            <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
          </FormField>
          {managers.length > 0 && (
            <FormField label="Assign Manager">
              <select className="select-field" value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })}>
                <option value="">No manager assigned</option>
                {managers.map(m => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
            </FormField>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editingWarehouse ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
