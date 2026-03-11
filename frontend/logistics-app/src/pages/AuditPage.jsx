import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { auditAPI } from '../services/api';
import { PageHeader, LoadingSpinner } from '../components/ui/SharedComponents';
import toast from 'react-hot-toast';
import { HiOutlineSearch, HiOutlineFilter, HiOutlineDocumentText, HiOutlineChevronDown, HiOutlineChevronUp } from 'react-icons/hi';

const entityTypes = ['All', 'User', 'Warehouse', 'InventoryItem', 'Shipment', 'StockMovement'];

export default function AuditPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const [filters, setFilters] = useState({ entityType: 'All', startDate: '', endDate: '', userId: '' });
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => { loadLogs(); }, [filters, page]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = { skip: (page - 1) * pageSize, limit: pageSize };
      if (filters.entityType !== 'All') params.entityType = filters.entityType;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.userId) params.userId = filters.userId;

      const [logsRes, countRes] = await Promise.all([auditAPI.getLogs(params), auditAPI.getCount(params)]);
      setLogs(logsRes.data);
      setTotalCount(countRes.data);
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const actionColor = (action) => {
    if (action?.includes('Created') || action?.includes('Register')) return 'status-created';
    if (action?.includes('Updated') || action?.includes('Status')) return 'status-intransit';
    if (action?.includes('Deleted') || action?.includes('Deactivat')) return 'status-cancelled';
    if (action?.includes('Login')) return 'status-delivered';
    return 'status-atwarehouse';
  };

  const formatDate = (d) => d ? new Date(d).toLocaleString() : '-';

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Trail" subtitle={`${totalCount} log entries`} />

      {/* Filters */}
      <div className="glass-card">
        <div className="flex items-center gap-2 mb-4 text-sm text-[var(--text-secondary)]">
          <HiOutlineFilter /> Filters
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1">Entity Type</label>
            <select className="select-field" value={filters.entityType}
              onChange={(e) => { setFilters({ ...filters, entityType: e.target.value }); setPage(1); }}>
              {entityTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1">From Date</label>
            <input type="date" className="input-field" value={filters.startDate}
              onChange={(e) => { setFilters({ ...filters, startDate: e.target.value }); setPage(1); }} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1">To Date</label>
            <input type="date" className="input-field" value={filters.endDate}
              onChange={(e) => { setFilters({ ...filters, endDate: e.target.value }); setPage(1); }} />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1">User ID</label>
            <input className="input-field" placeholder="Filter by user ID" value={filters.userId}
              onChange={(e) => { setFilters({ ...filters, userId: e.target.value }); setPage(1); }} />
          </div>
        </div>
      </div>

      {/* Logs */}
      {loading ? <LoadingSpinner /> : (
        <div className="space-y-2">
          <AnimatePresence>
            {logs.map((log, i) => (
              <motion.div key={log.id || i}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02 }}
                className="glass-card cursor-pointer hover:border-[var(--primary)]/40 transition-colors"
                onClick={() => setExpanded(expanded === i ? null : i)}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                      <HiOutlineDocumentText className="text-lg" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`status-badge ${actionColor(log.action)}`}>{log.action}</span>
                        <span className="text-sm font-medium">{log.entityType}</span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 truncate">{log.details || 'No details'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-[var(--text-secondary)] hidden sm:block">{formatDate(log.timestamp)}</span>
                    {expanded === i ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
                  </div>
                </div>

                <AnimatePresence>
                  {expanded === i && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden">
                      <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div><span className="text-[var(--text-secondary)]">Log ID:</span> <span className="ml-2 font-mono text-xs">{log.id}</span></div>
                        <div><span className="text-[var(--text-secondary)]">Entity ID:</span> <span className="ml-2 font-mono text-xs">{log.entityId || '-'}</span></div>
                        <div><span className="text-[var(--text-secondary)]">Performed By:</span> <span className="ml-2">{log.performedByName || log.performedBy || '-'}</span></div>
                        <div><span className="text-[var(--text-secondary)]">Timestamp:</span> <span className="ml-2">{formatDate(log.timestamp)}</span></div>
                        <div className="sm:col-span-2"><span className="text-[var(--text-secondary)]">Details:</span> <span className="ml-2">{log.details || 'No additional details'}</span></div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>

          {logs.length === 0 && (
            <div className="glass-card text-center py-12 text-[var(--text-secondary)]">
              No audit logs found matching your filters.
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-4">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40">Previous</button>
              <span className="text-sm text-[var(--text-secondary)]">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
