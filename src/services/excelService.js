/**
 * Excel Export Service
 * Export invoice data to Excel format (.xlsx) with images
 */

import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * Export invoices to Excel file with photos as ZIP
 * @param {Array} invoices - Array of invoice objects
 * @param {Function} getPhotoUrl - Function to get photo URL from path
 * @param {string} filename - Output filename (without extension)
 * @returns {Promise<Object>} Result
 */
export const exportInvoicesWithPhotos = async (invoices, getPhotoUrl, filename = 'invoices') => {
  try {
    console.log('Starting export with photos...', invoices.length, 'invoices');

    // Create ZIP file
    const zip = new JSZip();

    // 1. Create Excel file
    const excelBlob = await createExcelFile(invoices, filename);
    zip.file(`${filename}.xlsx`, excelBlob);

    // 2. Add photos to ZIP
    const imagesFolder = zip.folder('invoice_photos');
    let photoCount = 0;

    for (let i = 0; i < invoices.length; i++) {
      const invoice = invoices[i];
      const photos = invoice.rawData?.invoice_photos || [];
      const invoiceNumber = invoice.rawData?.invoice_number || `invoice_${i + 1}`;
      
      // Create folder for each invoice
      const invoiceFolder = imagesFolder.folder(invoiceNumber);

      for (let j = 0; j < photos.length; j++) {
        const photo = photos[j];
        try {
          // Get photo URL
          const photoUrl = getPhotoUrl(photo.photo_path);
          
          // Fetch photo as blob
          const response = await fetch(photoUrl);
          if (!response.ok) {
            console.warn(`Failed to fetch photo: ${photoUrl}`);
            continue;
          }
          
          const blob = await response.blob();
          
          // Add to ZIP with organized naming
          const photoFilename = `photo_${j + 1}.jpg`;
          invoiceFolder.file(photoFilename, blob);
          photoCount++;
          
          console.log(`Added photo ${photoCount}: ${invoiceNumber}/${photoFilename}`);
        } catch (photoError) {
          console.error(`Error adding photo for ${invoiceNumber}:`, photoError);
        }
      }
    }

    // 3. Generate ZIP file
    console.log('Generating ZIP file...');
    const zipBlob = await zip.generateAsync({ 
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    // 4. Download ZIP
    const timestamp = new Date().toISOString().split('T')[0];
    const finalFilename = `${filename}_with_photos_${timestamp}.zip`;
    saveAs(zipBlob, finalFilename);

    console.log('Export completed!', photoCount, 'photos exported');

    return {
      success: true,
      filename: finalFilename,
      count: invoices.length,
      photoCount: photoCount,
    };
  } catch (error) {
    console.error('Excel export with photos error:', error);
    throw new Error(`Failed to export: ${error.message}`);
  }
};

/**
 * Create Excel file as blob
 */
const createExcelFile = async (invoices, filename) => {
  // Transform invoice data to Excel format
  const excelData = invoices.map((invoice, index) => ({
    'No': index + 1,
    'Invoice Number': invoice.rawData?.invoice_number || invoice.id || 'N/A',
    'PO Number': invoice.rawData?.po_number || 'N/A',
    'Vendor Name': invoice.vendor || invoice.rawData?.vendor_name || 'N/A',
    'Invoice Date': invoice.date || formatDate(invoice.rawData?.invoice_date),
    'Total Amount': formatCurrency(invoice.rawData?.total_amount) || invoice.amount || 'N/A',
    'Photo Count': invoice.photoCount || invoice.rawData?.photo_count || 0,
    'Photo Folder': invoice.rawData?.invoice_number || `invoice_${index + 1}`,
    'Upload Date': invoice.uploadDate || formatDate(invoice.rawData?.created_at),
    'Notes': invoice.rawData?.notes || '-',
  }));

  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(excelData);

  // Set column widths
  worksheet['!cols'] = [
    { wch: 5 },  // No
    { wch: 20 }, // Invoice Number
    { wch: 20 }, // PO Number
    { wch: 30 }, // Vendor Name
    { wch: 15 }, // Invoice Date
    { wch: 20 }, // Total Amount
    { wch: 12 }, // Photo Count
    { wch: 25 }, // Photo Folder
    { wch: 20 }, // Upload Date
    { wch: 40 }, // Notes
  ];

  // Create workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoices');

  // Add summary sheet
  const summaryData = generateSummaryData(invoices);
  const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData);
  summaryWorksheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary');

  // Convert to blob
  const excelBuffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};

/**
 * Export invoices to Excel file (without photos - faster)
 * @param {Array} invoices - Array of invoice objects  
 * @param {string} filename - Output filename (without extension)
 * @returns {Object} Result
 */
export const exportInvoicesToExcel = (invoices, filename = 'invoices') => {
  try {
    // Transform invoice data to Excel format
    const excelData = invoices.map((invoice, index) => ({
      'No': index + 1,
      'Invoice Number': invoice.rawData?.invoice_number || invoice.id || 'N/A',
      'PO Number': invoice.rawData?.po_number || 'N/A',
      'Vendor Name': invoice.vendor || invoice.rawData?.vendor_name || 'N/A',
      'Invoice Date': invoice.date || formatDate(invoice.rawData?.invoice_date),
      'Total Amount': formatCurrency(invoice.rawData?.total_amount) || invoice.amount || 'N/A',
      'Photo Count': invoice.photoCount || invoice.rawData?.photo_count || 0,
      'Upload Date': invoice.uploadDate || formatDate(invoice.rawData?.created_at),
      'Notes': invoice.rawData?.notes || '-',
    }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const columnWidths = [
      { wch: 5 },  // No
      { wch: 20 }, // Invoice Number
      { wch: 20 }, // PO Number
      { wch: 30 }, // Vendor Name
      { wch: 15 }, // Invoice Date
      { wch: 20 }, // Total Amount
      { wch: 12 }, // Photo Count
      { wch: 20 }, // Upload Date
      { wch: 40 }, // Notes
    ];
    worksheet['!cols'] = columnWidths;

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoices');

    // Add summary sheet
    const summaryData = generateSummaryData(invoices);
    const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData);
    summaryWorksheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary');

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const finalFilename = `${filename}_${timestamp}.xlsx`;

    // Write file
    XLSX.writeFile(workbook, finalFilename);

    return {
      success: true,
      filename: finalFilename,
      count: invoices.length,
    };
  } catch (error) {
    console.error('Excel export error:', error);
    throw new Error(`Failed to export Excel: ${error.message}`);
  }
};

/**
 * Generate summary data for summary sheet
 */
const generateSummaryData = (invoices) => {
  const total = invoices.length;
  const pending = invoices.filter(inv => inv.status === 'pending').length;
  const approved = invoices.filter(inv => inv.status === 'approved').length;
  const rejected = invoices.filter(inv => inv.status === 'rejected').length;
  const review = invoices.filter(inv => inv.status === 'review').length;

  // Calculate total amount
  const totalAmount = invoices.reduce((sum, inv) => {
    if (inv.rawData?.total_amount) {
      return sum + parseFloat(inv.rawData.total_amount);
    }
    return sum;
  }, 0);

  return [
    { 'Metric': 'Total Invoices', 'Value': total },
    { 'Metric': 'Pending', 'Value': pending },
    { 'Metric': 'Approved', 'Value': approved },
    { 'Metric': 'Under Review', 'Value': review },
    { 'Metric': 'Rejected', 'Value': rejected },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Total Amount', 'Value': formatCurrency(totalAmount) },
    { 'Metric': 'Average Amount', 'Value': formatCurrency(totalAmount / (total || 1)) },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Export Date', 'Value': new Date().toLocaleDateString('id-ID') },
    { 'Metric': 'Export Time', 'Value': new Date().toLocaleTimeString('id-ID') },
  ];
};

/**
 * Format date to ID locale
 */
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('id-ID');
  } catch {
    return 'N/A';
  }
};

/**
 * Format currency to IDR
 */
const formatCurrency = (amount) => {
  if (!amount || isNaN(amount)) return 'Rp 0';
  return `Rp ${parseFloat(amount).toLocaleString('id-ID')}`;
};

/**
 * Capitalize first letter
 */
const capitalizeFirst = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Export invoices to CSV file
 * @param {Array} invoices - Array of invoice objects
 * @param {string} filename - Output filename (without extension)
 * @returns {Object} Result
 */
export const exportInvoicesToCSV = (invoices, filename = 'invoices') => {
  try {
    if (invoices.length === 0) {
      throw new Error('No invoices to export');
    }

    // Transform invoice data to CSV format
    const csvData = invoices.map((invoice) => ({
      'No': invoices.indexOf(invoice) + 1,
      'Invoice Number': invoice.rawData?.invoice_number || invoice.id || 'N/A',
      'PO Number': invoice.rawData?.po_number || 'N/A',
      'Vendor Name': invoice.vendor || invoice.rawData?.vendor_name || 'N/A',
      'Invoice Date': invoice.date || formatDate(invoice.rawData?.invoice_date),
      'Total Amount': invoice.rawData?.total_amount || extractAmount(invoice.amount) || 'N/A',
      'Photo Count': invoice.photoCount || invoice.rawData?.photo_count || 0,
      'Upload Date': invoice.uploadDate || formatDate(invoice.rawData?.created_at),
      'Notes': (invoice.rawData?.notes || '-').replace(/,/g, ';').replace(/\n/g, ' '),
    }));

    // Convert to CSV string
    const headers = Object.keys(csvData[0]);
    const csvRows = [
      headers.join(','), // Header row
      ...csvData.map(row => 
        headers.map(header => {
          const value = row[header];
          // Escape values containing commas or quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ];

    const csvString = csvRows.join('\n');

    // Create blob and download
    const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' }); // \uFEFF for UTF-8 BOM
    const timestamp = new Date().toISOString().split('T')[0];
    const finalFilename = `${filename}_${timestamp}.csv`;
    
    saveAs(blob, finalFilename);

    return {
      success: true,
      filename: finalFilename,
      count: invoices.length,
    };
  } catch (error) {
    console.error('CSV export error:', error);
    throw new Error(`Failed to export CSV: ${error.message}`);
  }
};

/**
 * Extract numeric amount from formatted string
 */
const extractAmount = (amountString) => {
  if (!amountString) return 'N/A';
  if (typeof amountString === 'number') return amountString;
  
  // Remove "Rp" and dots, keep only numbers
  const cleaned = amountString.replace(/Rp\s*/g, '').replace(/\./g, '').replace(/,/g, '');
  const number = parseFloat(cleaned);
  return isNaN(number) ? 'N/A' : number;
};

/**
 * Export filtered invoices with custom columns
 * @param {Array} invoices - Array of invoices
 * @param {Object} options - Export options
 * @returns {Object} Result
 */
export const exportCustomInvoices = (invoices, options = {}) => {
  const {
    filename = 'invoices',
    columns = null, // null = all columns, array = selected columns
    includeNotes = true,
    includeSummary = true,
  } = options;

  try {
    let excelData = invoices.map((invoice, index) => {
      const baseData = {
        'No': index + 1,
        'Invoice Number': invoice.rawData?.invoice_number || invoice.id || 'N/A',
        'PO Number': invoice.rawData?.po_number || 'N/A',
        'Vendor Name': invoice.vendor || invoice.rawData?.vendor_name || 'N/A',
        'Invoice Date': invoice.date || formatDate(invoice.rawData?.invoice_date),
        'Total Amount': formatCurrency(invoice.rawData?.total_amount) || invoice.amount || 'N/A',
        'Photo Count': invoice.photoCount || invoice.rawData?.photo_count || 0,
        'Upload Date': invoice.uploadDate || formatDate(invoice.rawData?.created_at),
      };

      if (includeNotes) {
        baseData['Notes'] = invoice.rawData?.notes || '-';
      }

      // Filter columns if specified
      if (columns && Array.isArray(columns)) {
        const filtered = {};
        columns.forEach(col => {
          if (baseData[col] !== undefined) {
            filtered[col] = baseData[col];
          }
        });
        return filtered;
      }

      return baseData;
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 5 },
      { wch: 20 },
      { wch: 20 },
      { wch: 30 },
      { wch: 15 },
      { wch: 20 },
      { wch: 12 },
      { wch: 20 },
      ...(includeNotes ? [{ wch: 40 }] : []),
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoices');

    if (includeSummary) {
      const summaryData = generateSummaryData(invoices);
      const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData);
      summaryWorksheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary');
    }

    const timestamp = new Date().toISOString().split('T')[0];
    const finalFilename = `${filename}_${timestamp}.xlsx`;

    XLSX.writeFile(workbook, finalFilename);

    return {
      success: true,
      filename: finalFilename,
      count: invoices.length,
    };
  } catch (error) {
    console.error('Custom export error:', error);
    throw new Error(`Failed to export: ${error.message}`);
  }
};

export default {
  exportInvoicesToExcel,
  exportInvoicesWithPhotos,
  exportInvoicesToCSV,
  exportCustomInvoices,
};
