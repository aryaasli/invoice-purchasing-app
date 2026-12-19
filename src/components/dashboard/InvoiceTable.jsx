import React from 'react';
import { Download, Trash2, Eye, Edit, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const InvoiceTable = ({ invoices, onViewAll, onDownload, onDelete, onView, onEdit, onViewPhotos }) => {
  const { isMasterAdmin } = useAuth();
  const isAdmin = isMasterAdmin();

  // Status badge styling
  const getStatusStyle = (status) => {
    const styles = {
      approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      pending: 'bg-amber-50 text-amber-700 border-amber-200',
      review: 'bg-blue-50 text-blue-700 border-blue-200',
      rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    };
    return styles[status] || styles.pending;
  };

  const getStatusLabel = (status) => {
    const labels = {
      approved: 'Approved',
      pending: 'Pending',
      review: 'In Review',
      rejected: 'Rejected',
    };
    return labels[status] || status;
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-slate-900">Recent Invoices</h3>
          <p className="text-sm text-slate-500 mt-0.5 hidden sm:block">Latest uploaded invoices from the archive</p>
        </div>
        <button 
          onClick={onViewAll}
          className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors w-full sm:w-auto"
        >
          View All
        </button>
      </div>

      {/* Mobile Card View */}
      <div className="block md:hidden divide-y divide-slate-200">
        {invoices.map((invoice, index) => (
          <div key={index} className="p-4 hover:bg-slate-50 transition-colors">
            {/* Top Row: Photo + Invoice Info */}
            <div className="flex items-start gap-3 mb-3">
              {/* Photo Thumbnail */}
              <div className="flex-shrink-0">
                {invoice.photoCount > 0 ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewPhotos && onViewPhotos(invoice);
                    }}
                    className="relative group"
                  >
                    {invoice.firstPhotoUrl ? (
                      <div className="relative w-16 h-16 rounded-md overflow-hidden border border-slate-200">
                        <img
                          src={invoice.firstPhotoUrl}
                          alt="Thumbnail"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-md bg-slate-100 flex items-center justify-center border border-slate-200">
                        <ImageIcon className="w-6 h-6 text-slate-400" strokeWidth={1.5} />
                      </div>
                    )}
                    {invoice.photoCount > 1 && (
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-slate-900 text-white text-xs font-medium rounded-full flex items-center justify-center border-2 border-white">
                        {invoice.photoCount}
                      </div>
                    )}
                  </button>
                ) : (
                  <div className="w-16 h-16 rounded-md bg-slate-50 flex items-center justify-center border border-slate-200">
                    <ImageIcon className="w-6 h-6 text-slate-300" strokeWidth={1.5} />
                  </div>
                )}
              </div>

              {/* Invoice Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="text-sm font-medium text-slate-900 truncate">{invoice.id}</h4>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border flex-shrink-0 ${getStatusStyle(
                      invoice.status
                    )}`}
                  >
                    {getStatusLabel(invoice.status)}
                  </span>
                </div>
                <p className="text-sm text-slate-600 truncate mb-1">{invoice.vendor}</p>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>{invoice.date}</span>
                  <span>•</span>
                  <span>{invoice.uploadDate}</span>
                </div>
              </div>
            </div>

            {/* Amount */}
            <div className="mb-3">
              <span className="text-base font-medium text-slate-900 tabular-nums">
                {invoice.amount}
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              {onView && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onView(invoice);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md text-sm font-medium transition-colors"
                >
                  <Eye className="w-4 h-4" strokeWidth={1.5} />
                  <span>View</span>
                </button>
              )}
              {onEdit && isAdmin && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(invoice);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md text-sm font-medium transition-colors"
                >
                  <Edit className="w-4 h-4" strokeWidth={1.5} />
                  <span>Edit</span>
                </button>
              )}
              {onDownload && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownload(invoice);
                  }}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                  title="Download PDF"
                >
                  <Download className="w-5 h-5" strokeWidth={1.5} />
                </button>
              )}
              {onDelete && isAdmin && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(invoice);
                  }}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-5 h-5" strokeWidth={1.5} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Photos
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Invoice ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Vendor
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Uploaded
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoices.map((invoice, index) => (
              <tr
                key={index}
                className="hover:bg-slate-50 transition-colors"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  {invoice.photoCount > 0 ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewPhotos && onViewPhotos(invoice);
                      }}
                      className="relative group"
                    >
                      {invoice.firstPhotoUrl ? (
                        <div className="relative w-12 h-12 rounded-md overflow-hidden border border-slate-200 hover:border-slate-400 transition-colors">
                          <img
                            src={invoice.firstPhotoUrl}
                            alt="Thumbnail"
                            className="w-full h-full object-cover"
                          />
                          {invoice.photoCount > 1 && (
                            <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-white text-xs font-medium">
                                +{invoice.photoCount - 1}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-md bg-slate-100 flex items-center justify-center border border-slate-200">
                          <ImageIcon className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
                        </div>
                      )}
                      {invoice.photoCount > 1 && (
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-slate-900 text-white text-xs font-medium rounded-full flex items-center justify-center border-2 border-white">
                          {invoice.photoCount}
                        </div>
                      )}
                    </button>
                  ) : (
                    <div className="w-12 h-12 rounded-md bg-slate-50 flex items-center justify-center border border-slate-200">
                      <ImageIcon className="w-5 h-5 text-slate-300" strokeWidth={1.5} />
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-slate-900 tabular-nums">
                    {invoice.id}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-slate-600">{invoice.vendor}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-slate-600 tabular-nums">{invoice.date}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-slate-900 tabular-nums">
                    {invoice.amount}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${getStatusStyle(
                      invoice.status
                    )}`}
                  >
                    {getStatusLabel(invoice.status)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-slate-500">{invoice.uploadDate}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <div className="flex items-center justify-end gap-2">
                    {onView && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onView(invoice);
                        }}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                    {onEdit && isAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(invoice);
                        }}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded transition-colors"
                        title="Edit Invoice"
                      >
                        <Edit className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                    {onDownload && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownload(invoice);
                        }}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Download PDF"
                      >
                        <Download className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                    {onDelete && isAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(invoice);
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors"
                        title="Delete Invoice"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InvoiceTable;
