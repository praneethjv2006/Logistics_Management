import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { shipmentAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusBadge, Modal, FormField, LoadingSpinner } from '../components/ui/SharedComponents';
import toast from 'react-hot-toast';
import { HiOutlineArrowLeft, HiOutlineTruck, HiOutlineClock, HiOutlineUser, HiOutlineLocationMarker } from 'react-icons/hi';

const statusSteps = ['Created', 'InTransit', 'AtWarehouse', 'Dispatched', 'Delivered'];

export default function ShipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusForm, setStatusForm] = useState({ status: '', reason: '' });

  const canUpdateStatus = ['OperationsHead', 'WarehouseManager', 'GroundStaff'].includes(user.role);

  useEffect(() => { loadShipment(); }, [id]);

  const loadShipment = async () => {
    try {
      const res = await shipmentAPI.getById(id);
      setShipment(res.data);
    } catch {
      toast.error('Shipment not found');
      navigate('/shipments');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    try {
      await shipmentAPI.updateStatus(id, statusForm);
      toast.success('Status updated');
      setShowStatusModal(false);
      loadShipment();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const getNextStatuses = () => {
    if (!shipment) return [];
    const transitions = {
      Created: ['InTransit', 'Cancelled'],
      InTransit: ['AtWarehouse', 'Delayed', 'Cancelled'],
      AtWarehouse: ['Dispatched', 'Delayed', 'Cancelled'],
      Dispatched: ['Delivered', 'Delayed', 'Cancelled'],
      Delayed: ['InTransit', 'AtWarehouse', 'Dispatched', 'Cancelled'],
    };
    return transitions[shipment.status] || [];
  };

  if (loading) return <LoadingSpinner />;
  if (!shipment) return null;

  const currentStep = statusSteps.indexOf(shipment.status);
  const isTerminal = shipment.status === 'Delivered' || shipment.status === 'Cancelled';

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/shipments')} className="btn-secondary p-2">
              <HiOutlineArrowLeft />
            </button>
            <span>Shipment {shipment.trackingId}</span>
          </div>
        }
        actions={canUpdateStatus && !isTerminal && (
          <button onClick={() => { setStatusForm({ status: '', reason: '' }); setShowStatusModal(true); }} className="btn-primary">
            Update Status
          </button>
        )}
      />

      {/* Status Timeline */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <h3 className="text-lg font-semibold mb-6">Shipment Progress</h3>
        <div className="flex items-center justify-between relative">
          {/* Progress Line */}
          <div className="absolute top-5 left-0 right-0 h-1 bg-[var(--bg-input)] rounded-full mx-12">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(Math.max(0, currentStep) / (statusSteps.length - 1)) * 100}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-blue-500 to-green-500 rounded-full"
            />
          </div>

          {statusSteps.map((step, i) => {
            const isActive = i <= currentStep && !isTerminal;
            const isCurrent = step === shipment.status;
            return (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col items-center z-10"
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold
                  ${isCurrent ? 'bg-blue-500 text-white ring-4 ring-blue-500/30 animate-pulse' :
                    isActive ? 'bg-green-500 text-white' : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'}`}>
                  {isActive && !isCurrent ? '✓' : i + 1}
                </div>
                <p className={`text-xs mt-2 ${isCurrent ? 'text-blue-400 font-bold' : isActive ? 'text-green-400' : 'text-[var(--text-secondary)]'}`}>
                  {step}
                </p>
              </motion.div>
            );
          })}
        </div>

        {(shipment.status === 'Delayed' || shipment.status === 'Cancelled') && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className={`mt-4 p-3 rounded-lg text-sm ${shipment.status === 'Delayed' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'}`}>
            <strong>{shipment.status}</strong>{shipment.delayReason && `: ${shipment.delayReason}`}
          </motion.div>
        )}
      </motion.div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shipment Info */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2"><HiOutlineTruck className="text-blue-400" /> Shipment Details</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-[var(--text-secondary)]">Tracking ID</span><p className="font-mono font-bold text-blue-400">{shipment.trackingId}</p></div>
            <div><span className="text-[var(--text-secondary)]">Type</span><p className="font-semibold">{shipment.type}</p></div>
            <div><span className="text-[var(--text-secondary)]">Status</span><p><StatusBadge status={shipment.status} /></p></div>
            <div><span className="text-[var(--text-secondary)]">Created</span><p>{new Date(shipment.createdAt).toLocaleString()}</p></div>
            {shipment.estimatedDelivery && <div><span className="text-[var(--text-secondary)]">Est. Delivery</span><p>{new Date(shipment.estimatedDelivery).toLocaleDateString()}</p></div>}
            {shipment.actualDelivery && <div><span className="text-[var(--text-secondary)]">Actual Delivery</span><p className="text-green-400">{new Date(shipment.actualDelivery).toLocaleString()}</p></div>}
          </div>
          {shipment.notes && <div className="text-sm"><span className="text-[var(--text-secondary)]">Notes</span><p className="mt-1">{shipment.notes}</p></div>}
        </motion.div>

        {/* Client Info */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2"><HiOutlineUser className="text-purple-400" /> Client Details</h3>
          <div className="space-y-3 text-sm">
            <div><span className="text-[var(--text-secondary)]">Client Name</span><p className="font-semibold">{shipment.clientName}</p></div>
            {shipment.clientContact && <div><span className="text-[var(--text-secondary)]">Contact</span><p>{shipment.clientContact}</p></div>}
            {shipment.deliveryAddress && <div><span className="text-[var(--text-secondary)]">Delivery Address</span><p className="flex items-start gap-1"><HiOutlineLocationMarker className="text-red-400 mt-0.5 flex-shrink-0" />{shipment.deliveryAddress}</p></div>}
          </div>
        </motion.div>
      </div>

      {/* Items */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card">
        <h3 className="text-lg font-semibold mb-4">Items ({shipment.items?.length || 0})</h3>
        <div className="space-y-2">
          {shipment.items?.map((item, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="text-xs text-[var(--text-secondary)]">ID: {item.inventoryItemId}</p>
              </div>
              <span className="text-sm font-bold text-blue-400">×{item.quantity}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Status History */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><HiOutlineClock className="text-yellow-400" /> Status History</h3>
        <div className="space-y-3">
          {shipment.statusHistory?.map((change, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 p-3 rounded-lg bg-white/5">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {change.fromStatus && <StatusBadge status={change.fromStatus} />}
                  {change.fromStatus && <span className="text-[var(--text-secondary)]">→</span>}
                  <StatusBadge status={change.toStatus} />
                </div>
                {change.reason && <p className="text-sm text-[var(--text-secondary)] mt-1">{change.reason}</p>}
                <p className="text-xs text-[var(--text-secondary)] mt-1">{new Date(change.timestamp).toLocaleString()}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Status Update Modal */}
      <Modal isOpen={showStatusModal} onClose={() => setShowStatusModal(false)} title="Update Shipment Status">
        <form onSubmit={handleStatusUpdate} className="space-y-4">
          <FormField label="New Status">
            <select className="select-field" value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })} required>
              <option value="">Select status</option>
              {getNextStatuses().map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField label="Reason (required for Delay/Cancel)">
            <input className="input-field" value={statusForm.reason} onChange={(e) => setStatusForm({ ...statusForm, reason: e.target.value })}
              required={statusForm.status === 'Delayed' || statusForm.status === 'Cancelled'} placeholder="Optional reason" />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowStatusModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Update</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
