import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { inventoryAPI, warehouseAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Modal, FormField, StatusBadge, LoadingSpinner } from '../components/ui/SharedComponents';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineArrowDown, HiOutlineArrowUp, HiOutlineExclamation } from 'react-icons/hi';

export default function InventoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [movementItem, setMovementItem] = useState(null);

  const [form, setForm] = useState({ sku: '', name: '', description: '', category: '', warehouseId: '', quantity: '', minStockLevel: '', unit: 'pcs' });
  const [movementForm, setMovementForm] = useState({ type: 'Inbound', quantity: '', notes: '' });

  const canManage = ['OperationsHead', 'WarehouseManager'].includes(user.role);
  const canRecord = ['OperationsHead', 'WarehouseManager', 'GroundStaff'].includes(user.role);

  useEffect(() => { loadData(); }, [selectedWarehouse]);

  const loadData = async () => {
    try {
      const whId = selectedWarehouse || (user.role === 'GroundStaff' ? user.assignedWarehouseId : undefined);
      const [invRes, whRes] = await Promise.all([
        inventoryAPI.getAll(whId),
        warehouseAPI.getAll()
      ]);
      setItems(invRes.data);
      setWarehouses(whRes.data);
    } catch (err) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await inventoryAPI.create({ ...form, quantity: parseInt(form.quantity), minStockLevel: parseInt(form.minStockLevel) });
      toast.success('Item added to inventory');
      setShowCreateModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create item');
    }
  };

  const handleMovement = async (e) => {
    e.preventDefault();
    try {
      await inventoryAPI.recordMovement({
        inventoryItemId: movementItem.id,
        warehouseId: movementItem.warehouseId,
        type: movementForm.type,
        quantity: parseInt(movementForm.quantity),
        notes: movementForm.notes
      });
      toast.success(`${movementForm.type} movement recorded`);
      setShowMovementModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record movement');
    }
  };

  const openMovement = (item, type) => {
    setMovementItem(item);
    setMovementForm({ type, quantity: '', notes: '' });
    setShowMovementModal(true);
  };

  const categories = [...new Set(items.map(i => i.category))];
  const filteredItems = filterCategory ? items.filter(i => i.category === filterCategory) : items;

  const columns = [
    { key: 'sku', label: 'SKU', render: (v) => <span className="font-mono text-blue-400">{v}</span> },
    { key: 'name', label: 'Name', render: (v) => <span className="font-semibold">{v}</span> },
    { key: 'category', label: 'Category', render: (v) => <span className="status-badge status-atwarehouse">{v}</span> },
    { key: 'quantity', label: 'Quantity', render: (v, row) => (
      <div className="flex items-center gap-2">
        <span className={v <= row.minStockLevel ? 'text-red-400 font-bold' : ''}>{v} {row.unit}</span>
        {v <= row.minStockLevel && <HiOutlineExclamation className="text-red-400" title="Low stock" />}
      </div>
    )},
    { key: 'minStockLevel', label: 'Min Level', render: (v, row) => `${v} ${row.unit}` },
    ...(canRecord ? [{
      key: 'actions', label: 'Actions', render: (_, row) => (
        <div className="flex gap-2">
          <button onClick={(e) => { e.stopPropagation(); openMovement(row, 'Inbound'); }}
            className="btn-success text-xs py-1 px-2" title="Inbound">
            <HiOutlineArrowDown />
          </button>
          <button onClick={(e) => { e.stopPropagation(); openMovement(row, 'Outbound'); }}
            className="btn-danger text-xs py-1 px-2" title="Outbound">
            <HiOutlineArrowUp />
          </button>
        </div>
      )
    }] : [])
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle={`${items.length} items across warehouses`}
        actions={canManage && (
          <button onClick={() => { setForm({ sku: '', name: '', description: '', category: '', warehouseId: '', quantity: '', minStockLevel: '', unit: 'pcs' }); setShowCreateModal(true); }} className="btn-primary">
            <HiOutlinePlus /> Add Item
          </button>
        )}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        {user.role !== 'GroundStaff' && (
          <select className="select-field w-auto" value={selectedWarehouse} onChange={(e) => setSelectedWarehouse(e.target.value)}>
            <option value="">All Warehouses</option>
            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name} - {w.city}</option>)}
          </select>
        )}
        <select className="select-field w-auto" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Low Stock Alert */}
      {items.filter(i => i.quantity <= i.minStockLevel).length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="glass-card border-l-4 border-orange-500 flex items-center gap-3">
          <HiOutlineExclamation className="text-orange-400 text-xl flex-shrink-0" />
          <p className="text-sm">
            <strong className="text-orange-400">{items.filter(i => i.quantity <= i.minStockLevel).length} items</strong> are at or below minimum stock level
          </p>
        </motion.div>
      )}

      <DataTable columns={columns} data={filteredItems} emptyMessage="No inventory items found" />

      {/* Create Item Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Add Inventory Item" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="SKU">
              <input className="input-field" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required placeholder="e.g. WH-001" />
            </FormField>
            <FormField label="Name">
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </FormField>
          </div>
          <FormField label="Description">
            <input className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Category">
              <input className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required placeholder="e.g. Electronics" />
            </FormField>
            <FormField label="Warehouse">
              <select className="select-field" value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} required>
                <option value="">Select warehouse</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.name} - {w.city}</option>)}
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <FormField label="Quantity">
              <input type="number" className="input-field" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required min="0" />
            </FormField>
            <FormField label="Min Stock Level">
              <input type="number" className="input-field" value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })} required min="0" />
            </FormField>
            <FormField label="Unit">
              <input className="input-field" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            </FormField>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Add Item</button>
          </div>
        </form>
      </Modal>

      {/* Stock Movement Modal */}
      <Modal isOpen={showMovementModal} onClose={() => setShowMovementModal(false)} title={`${movementForm.type} Movement`}>
        <form onSubmit={handleMovement} className="space-y-4">
          {movementItem && (
            <div className="p-3 rounded-lg bg-white/5 mb-2">
              <p className="font-semibold">{movementItem.name}</p>
              <p className="text-sm text-[var(--text-secondary)]">Current: {movementItem.quantity} {movementItem.unit} | SKU: {movementItem.sku}</p>
            </div>
          )}
          <FormField label="Quantity">
            <input type="number" className="input-field" value={movementForm.quantity}
              onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value })} required min="1" />
          </FormField>
          <FormField label="Notes">
            <input className="input-field" value={movementForm.notes}
              onChange={(e) => setMovementForm({ ...movementForm, notes: e.target.value })} placeholder="Optional notes" />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowMovementModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className={movementForm.type === 'Inbound' ? 'btn-success' : 'btn-danger'}>
              Record {movementForm.type}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
