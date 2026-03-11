import { useState } from 'react';
import { motion } from 'framer-motion';
import { dashboardAPI } from '../services/api';
import { PageHeader, LoadingSpinner } from '../components/ui/SharedComponents';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import toast from 'react-hot-toast';
import { HiOutlineDocumentReport, HiOutlineDownload } from 'react-icons/hi';

const COLORS = ['#6366f1', '#22d3ee', '#f97316', '#10b981', '#f43f5e', '#a78bfa'];

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await dashboardAPI.getMonthlyReport({ month, year });
      setReport(res.data);
    } catch (err) {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (!report) return;
    const rows = [
      ['Metric', 'Value'],
      ['Month', `${report.month}/${report.year}`],
      ['Total Shipments', report.totalShipments],
      ['Delivered', report.deliveredShipments],
      ['Cancelled', report.cancelledShipments],
      ['New Inventory Items', report.newInventoryItems],
      ['Stock Movements', report.stockMovements],
      ['New Warehouses', report.newWarehouses],
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${report.year}-${String(report.month).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shipmentPieData = report ? [
    { name: 'Delivered', value: report.deliveredShipments || 0 },
    { name: 'Cancelled', value: report.cancelledShipments || 0 },
    { name: 'In Progress', value: Math.max(0, (report.totalShipments || 0) - (report.deliveredShipments || 0) - (report.cancelledShipments || 0)) },
  ].filter(d => d.value > 0) : [];

  const barData = report ? [
    { name: 'Shipments', value: report.totalShipments || 0 },
    { name: 'Delivered', value: report.deliveredShipments || 0 },
    { name: 'Inventory', value: report.newInventoryItems || 0 },
    { name: 'Stock Moves', value: report.stockMovements || 0 },
    { name: 'Warehouses', value: report.newWarehouses || 0 },
  ] : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Monthly operational reports" />

      {/* Report Generator */}
      <div className="glass-card">
        <h3 className="text-sm font-semibold mb-4 flex items-center gap-2"><HiOutlineDocumentReport /> Generate Report</h3>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1">Month</label>
            <select className="select-field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1">Year</label>
            <select className="select-field" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {Array.from({ length: 5 }, (_, i) => {
                const y = new Date().getFullYear() - 2 + i;
                return <option key={y} value={y}>{y}</option>;
              })}
            </select>
          </div>
          <button onClick={fetchReport} className="btn-primary" disabled={loading}>
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
          {report && (
            <button onClick={exportCSV} className="btn-secondary">
              <HiOutlineDownload /> Export CSV
            </button>
          )}
        </div>
      </div>

      {loading && <LoadingSpinner />}

      {report && !loading && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Shipments', value: report.totalShipments, color: '#6366f1' },
              { label: 'Delivered', value: report.deliveredShipments, color: '#10b981' },
              { label: 'Cancelled', value: report.cancelledShipments, color: '#f43f5e' },
              { label: 'Stock Movements', value: report.stockMovements, color: '#22d3ee' },
            ].map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }} className="glass-card text-center">
                <p className="text-3xl font-bold" style={{ color: s.color }}>{s.value || 0}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{s.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bar Chart */}
            <div className="glass-card">
              <h4 className="text-sm font-semibold mb-4">Monthly Overview</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#e2e8f0' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {barData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Chart */}
            <div className="glass-card">
              <h4 className="text-sm font-semibold mb-4">Shipment Status Distribution</h4>
              <div className="h-64">
                {shipmentPieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={shipmentPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90}
                        paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                        {shipmentPieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#e2e8f0' }} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-[var(--text-secondary)]">No shipment data for this period</div>
                )}
              </div>
            </div>
          </div>

          {/* Detailed Summary */}
          <div className="glass-card">
            <h4 className="text-sm font-semibold mb-4">Detailed Summary</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {[
                { label: 'New Inventory Items', value: report.newInventoryItems || 0 },
                { label: 'Stock Movements', value: report.stockMovements || 0 },
                { label: 'New Warehouses', value: report.newWarehouses || 0 },
                { label: 'Delivery Rate', value: report.totalShipments > 0 ? `${((report.deliveredShipments / report.totalShipments) * 100).toFixed(1)}%` : 'N/A' },
                { label: 'Cancellation Rate', value: report.totalShipments > 0 ? `${((report.cancelledShipments / report.totalShipments) * 100).toFixed(1)}%` : 'N/A' },
                { label: 'Report Period', value: `${new Date(2000, report.month - 1).toLocaleString('default', { month: 'long' })} ${report.year}` },
              ].map(item => (
                <div key={item.label} className="flex justify-between p-3 rounded-lg bg-white/[0.03]">
                  <span className="text-[var(--text-secondary)]">{item.label}</span>
                  <span className="font-semibold">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {!report && !loading && (
        <div className="glass-card text-center py-16 text-[var(--text-secondary)]">
          <HiOutlineDocumentReport className="text-4xl mx-auto mb-3 opacity-50" />
          <p>Select a month and year to generate a report.</p>
        </div>
      )}
    </div>
  );
}
