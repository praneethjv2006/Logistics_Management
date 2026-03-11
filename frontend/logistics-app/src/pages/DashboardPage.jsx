import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI } from '../services/api';
import { StatCard, PageHeader, LoadingSpinner } from '../components/ui/SharedComponents';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import {
  HiOutlineOfficeBuilding, HiOutlineCube, HiOutlineTruck,
  HiOutlineClock, HiOutlineExclamation, HiOutlineCheckCircle,
  HiOutlineUsers, HiOutlineTrendingDown
} from 'react-icons/hi';

const COLORS = ['#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4', '#10b981', '#ef4444', '#6b7280'];

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const warehouseId = (user.role === 'WarehouseManager' || user.role === 'GroundStaff')
        ? user.assignedWarehouseId : null;
      const [statsRes, monthlyRes] = await Promise.all([
        dashboardAPI.getStats(warehouseId),
        dashboardAPI.getMonthlyReport(6, warehouseId),
      ]);
      setStats(statsRes.data);
      setMonthlyData(monthlyRes.data);
    } catch (err) {
      console.error('Failed to load dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const roleGreeting = {
    OperationsHead: 'Operations Overview',
    WarehouseManager: 'Warehouse Overview',
    GroundStaff: 'Task Dashboard',
    AuditAccounts: 'Audit & Reports Overview',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user.fullName}`}
        subtitle={roleGreeting[user.role]}
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(user.role === 'OperationsHead' || user.role === 'WarehouseManager') && (
          <StatCard title="Warehouses" value={stats?.totalWarehouses || 0} icon={HiOutlineOfficeBuilding} color="blue" />
        )}
        <StatCard title="Inventory Items" value={stats?.totalInventoryItems || 0} icon={HiOutlineCube} color="purple" />
        <StatCard title="Active Shipments" value={stats?.activeShipments || 0} icon={HiOutlineTruck} color="cyan" />
        <StatCard title="Delayed" value={stats?.delayedShipments || 0} icon={HiOutlineExclamation} color="red" />
        <StatCard title="Delivered Today" value={stats?.deliveredToday || 0} icon={HiOutlineCheckCircle} color="green" />
        <StatCard title="Low Stock Items" value={stats?.lowStockItems || 0} icon={HiOutlineTrendingDown} color="orange" />
        {user.role === 'OperationsHead' && (
          <>
            <StatCard title="Total Shipments" value={stats?.totalShipments || 0} icon={HiOutlineClock} color="indigo" />
            <StatCard title="Total Users" value={stats?.totalUsers || 0} icon={HiOutlineUsers} color="yellow" />
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shipments by Status - Pie Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card">
          <h3 className="text-lg font-semibold mb-4">Shipments by Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stats?.shipmentsByStatus || []}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ status, count }) => `${status}: ${count}`}
              >
                {(stats?.shipmentsByStatus || []).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Warehouse Occupancy - Bar Chart */}
        {(user.role === 'OperationsHead' || user.role === 'WarehouseManager') && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card">
            <h3 className="text-lg font-semibold mb-4">Warehouse Occupancy</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats?.warehouseOccupancy || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="warehouseName" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
                <Bar dataKey="occupancy" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Current" />
                <Bar dataKey="capacity" fill="#334155" radius={[4, 4, 0, 0]} name="Capacity" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </div>

      {/* Monthly Trend */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card">
        <h3 className="text-lg font-semibold mb-4">Monthly Shipment Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
            <YAxis stroke="#94a3b8" fontSize={12} />
            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
            <Legend />
            <Line type="monotone" dataKey="totalShipments" stroke="#3b82f6" strokeWidth={2} name="Total" dot={{ r: 4 }} />
            <Line type="monotone" dataKey="delivered" stroke="#10b981" strokeWidth={2} name="Delivered" dot={{ r: 4 }} />
            <Line type="monotone" dataKey="delayed" stroke="#ef4444" strokeWidth={2} name="Delayed" dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Recent Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-card">
        <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {(stats?.recentActivities || []).length === 0 ? (
            <p className="text-[var(--text-secondary)] text-center py-8">No recent activity</p>
          ) : (
            stats.recentActivities.map((activity, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                className="flex items-start gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
              >
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{activity.details}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    by {activity.performedBy} &middot; {new Date(activity.timestamp).toLocaleString()}
                  </p>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
