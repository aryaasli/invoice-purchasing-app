import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getInvoiceStats, getInvoices } from '../services/invoiceService';
import { supabase } from '../lib/supabase';
import DashboardLayout from './layout/DashboardLayout';
import KPICard from './dashboard/KPICard';
import InvoiceTable from './dashboard/InvoiceTable';
import { 
  FileText, 
  Clock, 
  CheckCircle,
  Archive,
  Loader2,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch stats and recent invoices on mount
  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch stats
      const statsData = await getInvoiceStats(user.id);
      setStats(statsData);

      // Fetch recent 5 invoices
      const invoicesData = await getInvoices(user.id, {
        limit: 5,
        orderBy: 'created_at',
        orderDirection: 'desc',
      });

      // Transform data
      const transformedInvoices = invoicesData.map((invoice) => ({
        id: invoice.invoice_number,
        vendor: invoice.vendor_name,
        date: new Date(invoice.invoice_date).toLocaleDateString('id-ID'),
        amount: invoice.total_amount
          ? `Rp ${parseFloat(invoice.total_amount).toLocaleString('id-ID')}`
          : 'N/A',
        status: invoice.status,
        uploadDate: getRelativeTime(invoice.created_at),
        photoCount: invoice.photo_count || 0,
        firstPhotoUrl: invoice.invoice_photos?.[0]?.photo_path 
          ? getPhotoUrl(invoice.invoice_photos[0].photo_path)
          : null,
        rawData: invoice,
      }));

      setRecentInvoices(transformedInvoices);
    } catch (error) {
      console.error('Fetch dashboard data error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get photo URL
  const getPhotoUrl = (photoPath) => {
    const { data } = supabase.storage
      .from('invoice-photos')
      .getPublicUrl(photoPath);
    return data.publicUrl;
  };

  // Get relative time
  const getRelativeTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString('id-ID');
    }
  };

  // Data KPI (from real stats)
  const kpiData = stats
    ? [
        {
          label: 'Total Invoices',
          value: stats.total.toLocaleString('id-ID'),
          change: stats.todayCount > 0 ? `+${stats.todayCount} today` : 'No new today',
          trend: stats.todayCount > 0 ? 'up' : 'neutral',
          icon: FileText,
        },
        {
          label: 'Pending Review',
          value: stats.pending.toLocaleString('id-ID'),
          change: stats.pending > 0 ? 'Needs attention' : 'All clear',
          trend: stats.pending > 0 ? 'up' : 'down',
          icon: Clock,
        },
        {
          label: 'Approved',
          value: stats.approved.toLocaleString('id-ID'),
          change: `${stats.approved} processed`,
          trend: 'up',
          icon: CheckCircle,
        },
        {
          label: 'Total Amount',
          value: `Rp ${(stats.totalAmount / 1000000).toFixed(1)}M`,
          change: `From ${stats.total} invoices`,
          trend: 'up',
          icon: Archive,
        },
      ]
    : [
        {
          label: 'Total Invoices',
          value: '0',
          change: 'No data yet',
          trend: 'neutral',
          icon: FileText,
        },
        {
          label: 'Pending Review',
          value: '0',
          change: 'All clear',
          trend: 'down',
          icon: Clock,
        },
        {
          label: 'Approved',
          value: '0',
          change: '0 processed',
          trend: 'neutral',
          icon: CheckCircle,
        },
        {
          label: 'Total Amount',
          value: 'Rp 0',
          change: 'No data',
          trend: 'neutral',
          icon: Archive,
        },
      ];

  const handleViewAllInvoices = () => {
    navigate('/invoices');
  };

  return (
    <DashboardLayout>
      {/* Dashboard Content */}
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Page Title */}
        <div>
          <h2 className="text-xl sm:text-2xl font-medium text-slate-900 mb-1">Invoice Overview</h2>
          <p className="text-sm text-slate-500">Monitor and manage your invoice archive system</p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-slate-400 animate-spin" strokeWidth={1.5} />
          </div>
        )}

        {/* KPI Cards */}
        {!loading && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
            {recentInvoices.length > 0 ? (
              <InvoiceTable 
                invoices={recentInvoices}
                onViewAll={handleViewAllInvoices}
              />
            ) : (
              <div className="bg-white rounded-lg border border-slate-200 p-12">
                <div className="text-center">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" strokeWidth={1.5} />
                  <h3 className="text-base font-medium text-slate-900 mb-1">No invoices yet</h3>
                  <p className="text-sm text-slate-500 mb-4">
                    Start by uploading your first invoice
                  </p>
                  <button
                    onClick={() => navigate('/upload')}
                    className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors"
                  >
                    Upload Invoice
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
