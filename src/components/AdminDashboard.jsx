import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getInvoiceStats } from '../services/invoiceService';
import DashboardLayout from './layout/DashboardLayout';
import KPICard from './dashboard/KPICard';
import InvoiceTable from './dashboard/InvoiceTable';
import { 
  FileText, 
  Clock, 
  CheckCircle,
  Archive,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch stats on mount
  useEffect(() => {
    fetchStats();
  }, [user]);

  const fetchStats = async () => {
    if (!user) return;

    try {
      const data = await getInvoiceStats(user.id);
      setStats(data);
    } catch (error) {
      console.error('Fetch stats error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Data KPI (akan diupdate dari stats)
  const kpiData = stats
    ? [
        {
          label: 'Total Invoices',
          value: stats.total.toLocaleString('id-ID'),
          change: '+0%',
          trend: 'up',
          icon: FileText,
        },
        {
          label: 'Pending Review',
          value: stats.pending.toLocaleString('id-ID'),
          change: stats.pending > 0 ? '+' + stats.pending : '0',
          trend: stats.pending > 0 ? 'up' : 'down',
          icon: Clock,
        },
        {
          label: 'Processed Today',
          value: stats.todayCount.toLocaleString('id-ID'),
          change: '+' + stats.todayCount,
          trend: 'up',
          icon: CheckCircle,
        },
        {
          label: 'Total Amount',
          value: `Rp ${(stats.totalAmount / 1000000).toFixed(1)}M`,
          change: '+0%',
          trend: 'up',
          icon: Archive,
        },
      ]
    : [
        {
          label: 'Total Invoices',
          value: '0',
          change: '+0%',
          trend: 'up',
          icon: FileText,
        },
        {
          label: 'Pending Review',
          value: '0',
          change: '0',
          trend: 'down',
          icon: Clock,
        },
        {
          label: 'Processed Today',
          value: '0',
          change: '+0',
          trend: 'up',
          icon: CheckCircle,
        },
        {
          label: 'Total Amount',
          value: 'Rp 0',
          change: '+0%',
          trend: 'up',
          icon: Archive,
        },
      ];

  // Data tabel invoice terbaru
  const recentInvoices = [
    {
      id: 'INV-2024-001',
      vendor: 'PT Maju Jaya',
      date: '2024-01-15',
      amount: 'Rp 15,750,000',
      status: 'approved',
      uploadDate: '2 hours ago',
    },
    {
      id: 'INV-2024-002',
      vendor: 'CV Berkah Sejahtera',
      date: '2024-01-14',
      amount: 'Rp 8,250,000',
      status: 'pending',
      uploadDate: '5 hours ago',
    },
    {
      id: 'INV-2024-003',
      vendor: 'UD Sentosa Makmur',
      date: '2024-01-14',
      amount: 'Rp 23,500,000',
      status: 'approved',
      uploadDate: '1 day ago',
    },
    {
      id: 'INV-2024-004',
      vendor: 'PT Karya Abadi',
      date: '2024-01-13',
      amount: 'Rp 12,900,000',
      status: 'review',
      uploadDate: '1 day ago',
    },
    {
      id: 'INV-2024-005',
      vendor: 'CV Makmur Sentosa',
      date: '2024-01-13',
      amount: 'Rp 6,450,000',
      status: 'approved',
      uploadDate: '2 days ago',
    },
  ];

  const handleViewAllInvoices = () => {
    console.log('View all invoices clicked');
    // TODO: Navigate to all invoices page
  };

  return (
    <DashboardLayout>
      {/* Dashboard Content */}
      <div className="p-6 space-y-6">
        {/* Page Title */}
        <div>
          <h2 className="text-2xl font-medium text-slate-900 mb-1">Invoice Overview</h2>
          <p className="text-sm text-slate-500">Monitor and manage your invoice archive system</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiData.map((kpi, index) => (
            <KPICard
              key={index}
              label={kpi.label}
              value={kpi.value}
              change={kpi.change}
              trend={kpi.trend}
              icon={kpi.icon}
            />
          ))}
        </div>

        {/* Recent Invoices Table */}
        <InvoiceTable 
          invoices={recentInvoices}
          onViewAll={handleViewAllInvoices}
        />
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
