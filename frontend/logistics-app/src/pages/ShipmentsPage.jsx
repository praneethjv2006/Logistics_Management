import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { shipmentAPI, warehouseAPI, inventoryAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Modal, FormField, StatusBadge, LoadingSpinner } from '../components/ui/SharedComponents';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch } from 'react-icons/hi';

export default function ShipmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [searchTrack, setSearchTrack] = useState('');

  const [form, setForm] = useState({
    type: 'Outbound', originWarehouseId: '', destinationWarehouseId: '',
    clientName: '', clientContact: '', deliveryAddress: '',
    items: [{ inventoryItemId: '', name: '', quantity: '' }],
    assignedTo: '', estimatedDelivery: '', notes: ''
  });

  const canCreate = ['OperationsHead', 'WarehouseManager'].includes(user.role);

  useEffect(() => { loadData(); }, [filterStatus, filterType]);

  const loadData = async () => {
    try {
      const warehouseId = (user.role === 'GroundStaff' || user.role === 'WarehouseManager')
        ? user.assignedWarehouseId : undefined;
      const [shipRes, whRes] = await Promise.all([
        shipmentAPI.getAll({ status: filterStatus || undefined, type: filterType || undefined, warehouseId }),
        warehouseAPI.getAll()
      ]);
      setShipments(shipRes.data);
      setWarehouses(whRes.data);
    } catch (err) {
      toast.error('Failed to load shipments');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        items: form.items.filter(i => i.name && i.quantity).map(i => ({ ...i, quantity: parseInt(i.quantity) })),
        estimatedDelivery: form.estimatedDelivery || undefined,
      };
      await shipmentAPI.create(payload);
      toast.success('Shipment created');
      setShowCreateModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create shipment');
    }
  };

  const handleTrack = async () => {
    if (!searchTrack.trim()) return;
    try {
      const res = await shipmentAPI.track(searchTrack.trim());
      if (res.data) navigate(`/shipments/${res.data.id}`);
    } catch {
      toast.error('Shipment not found');
    }
  };

  const addItem = () => {
    setForm({ ...form, items: [...form.items, { inventoryItemId: '', name: '', quantity: '' }] });
  };

  const updateItem = (idx, field, value) => {
    const newItems = [...form.items];
    newItems[idx] = { ...newItems[idx], [field]: value };
    setForm({ ...form, items: newItems });
  };

  const removeItem = (idx) => {
    if (form.items.length <= 1) return;
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  };

  const columns = [
    { key: 'trackingId', label: 'Tracking ID', render: (v) => <span className="font-mono text-blue-400 font-semibold">{v}</span> },
    { key: 'type', label: 'Type', render: (v) => (
      <span className={`status-badge ${v === 'Inbound' ? 'status-intransit' : v === 'Outbound' ? 'status-dispatched' : 'status-atwarehouse'}`}>{v}</span>
    )},
    { key: 'clientName', label: 'Client', render: (v) => <span className="font-semibold">{v}</span> },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'createdAt', label: 'Created', render: (v) => new Date(v).toLocaleDateString() },
    { key: 'estimatedDelivery', label: 'Est. Delivery', render: (v) => v ? new Date(v).toLocaleDateString() : '-' },
    { key: 'items', label: 'Items', render: (v) => `${v?.length || 0} items` },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shipments"
        subtitle={`${shipments.length} shipments`}
        actions={canCreate && (
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">
            <HiOutlinePlus /> New Shipment
          </button>
        )}
      />

      {/* Track & Filter */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input className="input-field pl-10" placeholder="Track by ID..." value={searchTrack}
            onChange={(e) => setSearchTrack(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleTrack()} />
        </div>
        <select className="select-field w-auto" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {['Created', 'InTransit', 'AtWarehouse', 'Dispatched', 'Delivered', 'Delayed', 'Cancelled'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="select-field w-auto" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          {['Inbound', 'Outbound', 'LastMile'].map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <DataTable columns={columns} data={shipments} onRowClick={(row) => navigate(`/shipments/${row.id}`)} emptyMessage="No shipments found" />

      {/* Create Shipment Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Shipment" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Type">
              <select className="select-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
                <option value="Inbound">Inbound</option>
                <option value="Outbound">Outbound</option>
                <option value="LastMile">Last Mile</option>
              </select>
            </FormField>
            <FormField label="Client Name">
              <input className="input-field" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} required />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Origin Warehouse">
              <select className="select-field" value={form.originWarehouseId} onChange={(e) => setForm({ ...form, originWarehouseId: e.target.value })}>
                <option value="">Select (optional)</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Destination Warehouse">
              <select className="select-field" value={form.destinationWarehouseId} onChange={(e) => setForm({ ...form, destinationWarehouseId: e.target.value })}>
                <option value="">Select (optional)</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Client Contact">
              <input className="input-field" value={form.clientContact} onChange={(e) => setForm({ ...form, clientContact: e.target.value })} />
            </FormField>
            <FormField label="Est. Delivery">
              <input type="date" className="input-field" value={form.estimatedDelivery} onChange={(e) => setForm({ ...form, estimatedDelivery: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Delivery Address">
            <input className="input-field" value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} />
          </FormField>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label">Items</label>
              <button type="button" onClick={addItem} className="text-xs text-blue-400 hover:text-blue-300">+ Add Item</button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-end">
                  <input className="input-field flex-1" placeholder="Item ID" value={item.inventoryItemId}
                    onChange={(e) => updateItem(idx, 'inventoryItemId', e.target.value)} />
                  <input className="input-field flex-1" placeholder="Name" value={item.name}
                    onChange={(e) => updateItem(idx, 'name', e.target.value)} required />
                  <input type="number" className="input-field w-20" placeholder="Qty" value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)} required min="1" />
                  {form.items.length > 1 && (
                    <button type="button" onClick={() => removeItem(idx)} className="text-red-400 hover:text-red-300 px-2">&times;</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <FormField label="Notes">
            <input className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Shipment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
