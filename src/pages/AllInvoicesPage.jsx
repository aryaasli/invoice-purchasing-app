import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import InvoiceTable from '../components/dashboard/InvoiceTable';
import { useAuth } from '../contexts/AuthContext';
import { getInvoices } from '../services/invoiceService';
import { Filter, Download, Calendar, Loader2, AlertCircle } from 'lucide-react';

const AllInvoicesPage = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all',
    search: '',
    dateFrom: '',
    dateTo: '',
  });

  // Fetch invoices
  useEffect(() => {
    fetchInvoices();
  }, [user]);

  const fetchInvoices = async () => {
    if (!user) {
      console.log('No user logged in');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('Fetching invoices for user:', user.id);
      
      const data = await getInvoices(user.id, {
        status: filters.status === 'all' ? null : filters.status,
        search: filters.search || null,
      });

      console.log('Fetched invoices:', data);

      // Transform data to match InvoiceTable format
      const transformedData = data.map((invoice) => ({
        id: invoice.invoice_number,
        vendor: invoice.vendor_name,
        date: new Date(invoice.invoice_date).toLocaleDateString('id-ID'),
        amount: invoice.total_amount
          ? `Rp ${parseFloat(invoice.total_amount).toLocaleString('id-ID')}`
          : 'N/A',
        status: invoice.status,
        uploadDate: getRelativeTime(invoice.created_at),
        rawData: invoice, // Keep original data for reference
      }));

      setInvoices(transformedData);
    } catch (err) {
      console.error('Fetch invoices error:', err);
      setError(err.message || 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  // Get relative time (e.g., "2 hours ago")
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

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleApplyFilters = () => {
    fetchInvoices();
  };

  const handleViewAll = () => {
    console.log('Export or pagination logic');
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-medium text-slate-900">All Invoices</h2>
            <p className="text-sm text-slate-500 mt-1">
              View and manage all archived invoices
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchInvoices}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-700 text-sm font-medium border border-slate-200 rounded-md hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
              ) : (
                <Filter className="w-4 h-4" strokeWidth={1.5} />
              )}
              {loading ? 'Loading...' : 'Refresh'}
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors">
              <Download className="w-4 h-4" strokeWidth={1.5} />
              Export
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-rose-900">Failed to load invoices</p>
                <p className="text-sm text-rose-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Filter Panel */}
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Search
              </label>
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Invoice number or vendor..."
                className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Status
              </label>
              <select
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="review">In Review</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Date From
              </label>
              <input
                type="date"
                name="dateFrom"
                value={filters.dateFrom}
                onChange={handleFilterChange}
                className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleApplyFilters}
                disabled={loading}
                className="w-full px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && invoices.length === 0 && (
          <div className="bg-white rounded-lg border border-slate-200 p-12">
            <div className="flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 text-slate-400 animate-spin mb-4" strokeWidth={1.5} />
              <p className="text-sm text-slate-500">Loading invoices...</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && invoices.length === 0 && !error && (
          <div className="bg-white rounded-lg border border-slate-200 p-12">
            <div className="flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <Filter className="w-8 h-8 text-slate-400" strokeWidth={1.5} />
              </div>
              <p className="text-base font-medium text-slate-900 mb-1">No invoices found</p>
              <p className="text-sm text-slate-500">
                Start by uploading your first invoice
              </p>
            </div>
          </div>
        )}

        {/* Invoice Table */}
        {!loading && invoices.length > 0 && (
          <InvoiceTable invoices={invoices} onViewAll={handleViewAll} />
        )}
      </div>
    </DashboardLayout>
  );
};

export default AllInvoicesPage;
