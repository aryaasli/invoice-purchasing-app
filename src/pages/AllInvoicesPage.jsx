import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import InvoiceTable from '../components/dashboard/InvoiceTable';
import EditInvoiceModal from '../components/EditInvoiceModal';
import ViewPhotosModal from '../components/ViewPhotosModal';
import { useAuth } from '../contexts/AuthContext';
import { getInvoices, deleteInvoice, getInvoiceById } from '../services/invoiceService';
import { generateAndDownloadPDF } from '../services/pdfService';
import { supabase } from '../lib/supabase';
import { Filter, Download, Calendar, Loader2, AlertCircle } from 'lucide-react';

const AllInvoicesPage = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [viewingPhotos, setViewingPhotos] = useState(null);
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
        photoCount: invoice.photo_count || 0,
        firstPhotoUrl: invoice.invoice_photos?.[0]?.photo_path 
          ? getPhotoUrl(invoice.invoice_photos[0].photo_path)
          : null,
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

  // Get photo URL (for thumbnails and viewing)
  const getPhotoUrl = (photoPath) => {
    const { data } = supabase.storage
      .from('invoice-photos')
      .getPublicUrl(photoPath);
    return data.publicUrl;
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

  // Handle download PDF
  const handleDownload = async (invoice) => {
    if (downloading) return;

    setDownloading(true);
    try {
      // Get full invoice data with photos
      const fullInvoice = await getInvoiceById(invoice.rawData.id, user.id);

      // Get photo URLs
      const photoPromises = fullInvoice.invoice_photos
        .sort((a, b) => a.photo_order - b.photo_order)
        .map(async (photo) => {
          const { data } = supabase.storage
            .from('invoice-photos')
            .getPublicUrl(photo.photo_path);

          // Fetch image as blob
          const response = await fetch(data.publicUrl);
          const blob = await response.blob();
          const file = new File([blob], photo.photo_path, { type: 'image/jpeg' });

          return {
            file,
            preview: data.publicUrl,
          };
        });

      const photos = await Promise.all(photoPromises);

      // Generate and download PDF
      await generateAndDownloadPDF(photos, {
        invoiceNumber: fullInvoice.invoice_number,
        poNumber: fullInvoice.po_number || 'N/A', // NEW: PO Number
        vendorName: fullInvoice.vendor_name,
        invoiceDate: fullInvoice.invoice_date,
        totalAmount: fullInvoice.total_amount?.toLocaleString('id-ID'),
        notes: fullInvoice.notes,
      });

    } catch (err) {
      console.error('Download error:', err);
      alert(`Failed to download PDF: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };

  // Handle delete invoice
  const handleDelete = async (invoice) => {
    if (!confirm(`Are you sure you want to delete invoice ${invoice.id}?`)) {
      return;
    }

    try {
      const result = await deleteInvoice(invoice.rawData.id, user.id);

      if (result.success) {
        // Refresh list
        await fetchInvoices();
        alert('Invoice deleted successfully');
      } else {
        throw new Error(result.error);
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert(`Failed to delete invoice: ${err.message}`);
    }
  };

  // Handle view invoice
  const handleView = (invoice) => {
    console.log('View invoice:', invoice);
    // TODO: Navigate to detail page or show modal
  };

  // Handle edit invoice
  const handleEdit = async (invoice) => {
    try {
      // Get full invoice data with photos
      const fullInvoice = await getInvoiceById(invoice.rawData.id, user.id);
      setEditingInvoice(fullInvoice);
    } catch (err) {
      console.error('Get invoice error:', err);
      alert(`Failed to load invoice: ${err.message}`);
    }
  };

  // Handle edit success
  const handleEditSuccess = () => {
    fetchInvoices();
  };

  // Handle view photos
  const handleViewPhotos = async (invoice) => {
    try {
      // Get full invoice data with photos
      const fullInvoice = await getInvoiceById(invoice.rawData.id, user.id);
      
      // Get photo signed URLs (more secure than public URLs)
      const photosWithUrls = await Promise.all(
        fullInvoice.invoice_photos
          .sort((a, b) => a.photo_order - b.photo_order)
          .map(async (photo) => {
            // Try signed URL first, fallback to public URL
            let url;
            try {
              const { data, error } = await supabase.storage
                .from('invoice-photos')
                .createSignedUrl(photo.photo_path, 3600); // 1 hour expiry
              
              if (error) throw error;
              url = data.signedUrl;
            } catch (err) {
              console.warn('Signed URL failed, using public URL:', err);
              url = getPhotoUrl(photo.photo_path);
            }
            
            return {
              ...photo,
              url,
            };
          })
      );

      setViewingPhotos({
        invoice: fullInvoice,
        photos: photosWithUrls,
      });
    } catch (err) {
      console.error('Get photos error:', err);
      alert(`Failed to load photos: ${err.message}`);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-medium text-slate-900">All Invoices</h2>
            <p className="text-sm text-slate-500 mt-1">
              View and manage all archived invoices
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={fetchInvoices}
              disabled={loading}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-700 text-sm font-medium border border-slate-200 rounded-md hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
              ) : (
                <Filter className="w-4 h-4" strokeWidth={1.5} />
              )}
              <span className="hidden sm:inline">{loading ? 'Loading...' : 'Refresh'}</span>
            </button>
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors">
              <Download className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Export</span>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Search
              </label>
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Invoice or vendor..."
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
                Apply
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
          <>
            {downloading && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-blue-900">
                    Generating PDF, please wait...
                  </p>
                </div>
              </div>
            )}
            <InvoiceTable 
              invoices={invoices} 
              onViewAll={handleViewAll}
              onDownload={handleDownload}
              onDelete={handleDelete}
              onView={handleView}
              onEdit={handleEdit}
              onViewPhotos={handleViewPhotos}
            />
          </>
        )}

        {/* Edit Modal */}
        {editingInvoice && (
          <EditInvoiceModal
            invoice={editingInvoice}
            onClose={() => setEditingInvoice(null)}
            onSuccess={handleEditSuccess}
          />
        )}

        {/* View Photos Modal */}
        {viewingPhotos && (
          <ViewPhotosModal
            invoice={viewingPhotos.invoice}
            photos={viewingPhotos.photos}
            onClose={() => setViewingPhotos(null)}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default AllInvoicesPage;
