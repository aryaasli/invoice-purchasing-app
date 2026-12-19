import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { getInvoices } from '../services/invoiceService';
import { 
  TrendingUp, 
  FileText, 
  DollarSign, 
  Calendar,
  PieChart,
  BarChart3,
  Loader2,
  Download,
  Filter
} from 'lucide-react';

const ReportsPage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [dateRange, setDateRange] = useState({
    from: '',
    to: '',
  });

  // Statistics
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalAmount: 0,
    averageAmount: 0,
    byStatus: {
      pending: 0,
      approved: 0,
      rejected: 0,
      review: 0,
    },
    byMonth: [],
    topVendors: [],
  });

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const data = await getInvoices(user.id);
      setInvoices(data);
      calculateStats(data);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    // Filter by date range if set
    let filtered = data;
    if (dateRange.from) {
      filtered = filtered.filter(inv => 
        new Date(inv.invoice_date) >= new Date(dateRange.from)
      );
    }
    if (dateRange.to) {
      filtered = filtered.filter(inv => 
        new Date(inv.invoice_date) <= new Date(dateRange.to)
      );
    }

    // Total invoices
    const totalInvoices = filtered.length;

    // Total amount
    const totalAmount = filtered.reduce((sum, inv) => 
      sum + (parseFloat(inv.total_amount) || 0), 0
    );

    // Average amount
    const averageAmount = totalInvoices > 0 ? totalAmount / totalInvoices : 0;

    // By status
    const byStatus = {
      pending: filtered.filter(inv => inv.status === 'pending').length,
      approved: filtered.filter(inv => inv.status === 'approved').length,
      rejected: filtered.filter(inv => inv.status === 'rejected').length,
      review: filtered.filter(inv => inv.status === 'review').length,
    };

    // By month (last 6 months)
    const monthlyData = {};
    filtered.forEach(inv => {
      const month = new Date(inv.invoice_date).toLocaleString('id-ID', { 
        month: 'short', 
        year: 'numeric' 
      });
      monthlyData[month] = (monthlyData[month] || 0) + parseFloat(inv.total_amount || 0);
    });
    const byMonth = Object.entries(monthlyData)
      .map(([month, amount]) => ({ month, amount }))
      .slice(-6);

    // Top vendors
    const vendorData = {};
    filtered.forEach(inv => {
      const vendor = inv.vendor_name;
      vendorData[vendor] = (vendorData[vendor] || 0) + parseFloat(inv.total_amount || 0);
    });
    const topVendors = Object.entries(vendorData)
      .map(([vendor, amount]) => ({ vendor, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    setStats({
      totalInvoices,
      totalAmount,
      averageAmount,
      byStatus,
      byMonth,
      topVendors,
    });
  };

  const handleDateFilter = () => {
    calculateStats(invoices);
  };

  const formatCurrency = (amount) => {
    return `Rp ${parseFloat(amount).toLocaleString('id-ID')}`;
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-medium text-slate-900">Reports & Analytics</h2>
          <p className="text-sm text-slate-500 mt-1">
            View statistics and insights about your invoices
          </p>
        </div>

        {/* Date Filter */}
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-2">
                From Date
              </label>
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-2">
                To Date
              </label>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleDateFilter}
                className="px-6 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Invoices */}
              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <FileText className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-1">Total Invoices</p>
                <p className="text-2xl font-semibold text-slate-900">{stats.totalInvoices}</p>
              </div>

              {/* Total Amount */}
              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-emerald-50 rounded-lg">
                    <DollarSign className="w-5 h-5 text-emerald-600" strokeWidth={1.5} />
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-1">Total Amount</p>
                <p className="text-2xl font-semibold text-slate-900">
                  {formatCurrency(stats.totalAmount)}
                </p>
              </div>

              {/* Average Amount */}
              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-amber-50 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-amber-600" strokeWidth={1.5} />
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-1">Average Amount</p>
                <p className="text-2xl font-semibold text-slate-900">
                  {formatCurrency(stats.averageAmount)}
                </p>
              </div>

              {/* Approved */}
              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-purple-50 rounded-lg">
                    <PieChart className="w-5 h-5 text-purple-600" strokeWidth={1.5} />
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-1">Approved</p>
                <p className="text-2xl font-semibold text-slate-900">{stats.byStatus.approved}</p>
              </div>
            </div>

            {/* Status Breakdown */}
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <h3 className="text-lg font-medium text-slate-900 mb-4">By Status</h3>
              <div className="space-y-3">
                {Object.entries(stats.byStatus).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${
                        status === 'approved' ? 'bg-emerald-500' :
                        status === 'pending' ? 'bg-amber-500' :
                        status === 'review' ? 'bg-blue-500' :
                        'bg-rose-500'
                      }`} />
                      <span className="text-sm font-medium text-slate-700 capitalize">
                        {status}
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Vendors */}
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <h3 className="text-lg font-medium text-slate-900 mb-4">Top 5 Vendors</h3>
              <div className="space-y-3">
                {stats.topVendors.map((vendor, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-slate-700">{vendor.vendor}</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(vendor.amount)}
                    </span>
                  </div>
                ))}
                {stats.topVendors.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-4">No data available</p>
                )}
              </div>
            </div>

            {/* Monthly Trend */}
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <h3 className="text-lg font-medium text-slate-900 mb-4">Monthly Trend</h3>
              <div className="space-y-3">
                {stats.byMonth.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-slate-700">{item.month}</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
                {stats.byMonth.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-4">No data available</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;
