import React, { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { updateInvoice, addInvoicePhoto, deleteInvoicePhoto } from '../services/invoiceService';
import { compressImage } from '../services/imageService';
import { supabase } from '../lib/supabase';
import {
  X,
  Hash,
  Building,
  Calendar,
  DollarSign,
  FileText,
  Upload,
  Trash2,
  Loader2,
  CheckCircle,
  AlertCircle,
  Plus,
} from 'lucide-react';

const EditInvoiceModal = ({ invoice, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    invoiceNumber: invoice.invoice_number,
    poNumber: invoice.po_number || '', // NEW: PO Number
    vendorName: invoice.vendor_name,
    invoiceDate: invoice.invoice_date,
    totalAmount: invoice.total_amount?.toLocaleString('id-ID') || '',
    notes: invoice.notes || '',
  });
  const [photos, setPhotos] = useState(invoice.invoice_photos || []);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notification, setNotification] = useState({
    show: false,
    type: '',
    message: '',
  });

  const fileInputRef = useRef(null);

  // Handle form change
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle file upload
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    setNotification({
      show: true,
      type: 'info',
      message: 'Compressing and uploading photos...',
    });

    try {
      for (const file of files) {
        // Compress image
        const compressedFile = await compressImage(file);

        // Upload photo
        const result = await addInvoicePhoto(invoice.id, compressedFile, user.id);

        if (!result.success) {
          throw new Error(result.error);
        }
      }

      // Refresh photos
      const { data, error } = await supabase
        .from('invoice_photos')
        .select('*')
        .eq('invoice_id', invoice.id)
        .order('photo_order', { ascending: true });

      if (!error) {
        setPhotos(data);
      }

      setNotification({
        show: true,
        type: 'success',
        message: 'Photos added successfully',
      });

      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 2000);
    } catch (error) {
      console.error('Upload error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Failed to upload photos',
      });
    } finally {
      setUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  // Handle delete photo
  const handleDeletePhoto = async (photoId) => {
    if (!confirm('Delete this photo?')) return;

    try {
      const result = await deleteInvoicePhoto(photoId, invoice.id, user.id);

      if (!result.success) {
        throw new Error(result.error);
      }

      // Remove from local state
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));

      setNotification({
        show: true,
        type: 'success',
        message: 'Photo deleted',
      });

      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 2000);
    } catch (error) {
      console.error('Delete photo error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Failed to delete photo',
      });
    }
  };

  // Get photo URL
  const getPhotoUrl = (photoPath) => {
    const { data } = supabase.storage
      .from('invoice-photos')
      .getPublicUrl(photoPath);
    return data.publicUrl;
  };

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotification({
      show: true,
      type: 'info',
      message: 'Updating invoice...',
    });

    try {
      const result = await updateInvoice(invoice.id, formData, user.id);

      if (!result.success) {
        throw new Error(result.error);
      }

      setNotification({
        show: true,
        type: 'success',
        message: 'Invoice updated successfully!',
      });

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1000);
    } catch (error) {
      console.error('Update error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Failed to update invoice',
      });
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base sm:text-lg font-medium text-slate-900">Edit Invoice</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Update invoice details and manage photos
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={loading || uploading}
            className="p-2 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-slate-500" strokeWidth={1.5} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="space-y-4 sm:space-y-6">
            {/* Notification */}
            {notification.show && (
              <div
                className={`flex items-start gap-3 p-4 rounded-lg border ${
                  notification.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200'
                    : notification.type === 'info'
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-rose-50 border-rose-200'
                }`}
              >
                {notification.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                ) : notification.type === 'info' ? (
                  <Loader2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5 animate-spin" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                )}
                <p
                  className={`text-sm font-medium ${
                    notification.type === 'success'
                      ? 'text-emerald-900'
                      : notification.type === 'info'
                      ? 'text-blue-900'
                      : 'text-rose-900'
                  }`}
                >
                  {notification.message}
                </p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Invoice Number */}
              <div>
                <label htmlFor="invoiceNumber" className="block text-sm font-medium text-slate-700 mb-2">
                  Invoice Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Hash className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                  </div>
                  <input
                    type="text"
                    id="invoiceNumber"
                    name="invoiceNumber"
                    value={formData.invoiceNumber}
                    onChange={handleFormChange}
                    className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    placeholder="INV-2024-001"
                    required
                  />
                </div>
              </div>

              {/* PO Number - NEW FIELD */}
              <div>
                <label htmlFor="poNumber" className="block text-sm font-medium text-slate-700 mb-2">
                  Nomor PO
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FileText className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                  </div>
                  <input
                    type="text"
                    id="poNumber"
                    name="poNumber"
                    value={formData.poNumber}
                    onChange={handleFormChange}
                    className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    placeholder="PO-2024-001"
                  />
                </div>
              </div>

              {/* Vendor Name */}
              <div>
                <label htmlFor="vendorName" className="block text-sm font-medium text-slate-700 mb-2">
                  Vendor Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Building className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                  </div>
                  <input
                    type="text"
                    id="vendorName"
                    name="vendorName"
                    value={formData.vendorName}
                    onChange={handleFormChange}
                    className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    placeholder="PT Maju Jaya"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Invoice Date */}
                <div>
                  <label htmlFor="invoiceDate" className="block text-sm font-medium text-slate-700 mb-2">
                    Invoice Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                    </div>
                    <input
                      type="date"
                      id="invoiceDate"
                      name="invoiceDate"
                      value={formData.invoiceDate}
                      onChange={handleFormChange}
                      className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                {/* Total Amount */}
                <div>
                  <label htmlFor="totalAmount" className="block text-sm font-medium text-slate-700 mb-2">
                    Total Amount (Rp)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <DollarSign className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                    </div>
                    <input
                      type="text"
                      id="totalAmount"
                      name="totalAmount"
                      value={formData.totalAmount}
                      onChange={handleFormChange}
                      className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                      placeholder="15,750,000"
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-2">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleFormChange}
                  rows="3"
                  className="block w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
                  placeholder="Additional notes..."
                />
              </div>

              {/* Photos Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-slate-700">
                    Invoice Photos ({photos.length})
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md hover:bg-slate-800 transition-colors disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" strokeWidth={2} />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" strokeWidth={2} />
                        Add Photo
                      </>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                {/* Photo Grid */}
                {photos.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative group aspect-square rounded-lg overflow-hidden border-2 border-slate-200"
                      >
                        <img
                          src={getPhotoUrl(photo.photo_path)}
                          alt={`Photo ${photo.photo_order}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photo.id)}
                          className="absolute top-1 right-1 p-1.5 bg-rose-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" strokeWidth={2} />
                        </button>
                        <div className="absolute bottom-1 left-1 px-2 py-0.5 bg-slate-900/70 text-white text-xs rounded">
                          {photo.photo_order}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-slate-200 rounded-lg p-8">
                    <div className="text-center">
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" strokeWidth={1.5} />
                      <p className="text-sm text-slate-500">No photos available</p>
                    </div>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            disabled={loading || uploading}
            className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-md transition-colors disabled:opacity-50 order-2 sm:order-1"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || uploading}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors disabled:opacity-50 order-1 sm:order-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" strokeWidth={1.5} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditInvoiceModal;
