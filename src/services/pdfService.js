import { jsPDF } from 'jspdf';

/**
 * PDF Service - Generate PDF from multiple images
 */

/**
 * Generate PDF from photo array
 * @param {Array} photos - Array of photo objects with preview (base64) or file
 * @param {Object} metadata - Invoice metadata
 * @returns {Promise<Blob>} PDF blob
 */
export const generatePDFFromPhotos = async (photos, metadata) => {
  try {
    // Create new PDF (A4 portrait)
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // A4 dimensions
    const pageWidth = 210; // mm
    const pageHeight = 297; // mm
    const margin = 10;
    const contentWidth = pageWidth - (margin * 2);
    const contentHeight = pageHeight - (margin * 2);

    // Add metadata page
    pdf.setFontSize(20);
    pdf.text('Invoice', margin, margin + 10);
    
    pdf.setFontSize(12);
    let yPos = margin + 25;
    
    if (metadata.invoiceNumber) {
      pdf.text(`Invoice Number: ${metadata.invoiceNumber}`, margin, yPos);
      yPos += 8;
    }
    
    if (metadata.poNumber) {
      pdf.text(`PO Number: ${metadata.poNumber}`, margin, yPos);
      yPos += 8;
    }
    
    if (metadata.vendorName) {
      pdf.text(`Vendor: ${metadata.vendorName}`, margin, yPos);
      yPos += 8;
    }
    
    if (metadata.invoiceDate) {
      pdf.text(`Date: ${metadata.invoiceDate}`, margin, yPos);
      yPos += 8;
    }
    
    if (metadata.totalAmount) {
      pdf.text(`Amount: Rp ${metadata.totalAmount}`, margin, yPos);
      yPos += 8;
    }
    
    if (metadata.notes) {
      pdf.setFontSize(10);
      pdf.text(`Notes: ${metadata.notes}`, margin, yPos, {
        maxWidth: contentWidth,
      });
    }

    // Add photos
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      
      // Add new page for each photo
      pdf.addPage();

      try {
        // Get image data
        let imgData;
        if (photo.preview) {
          imgData = photo.preview; // Base64 data URL
        } else if (photo.file) {
          imgData = await readFileAsDataURL(photo.file);
        }

        // Get image dimensions
        const img = await loadImage(imgData);
        const imgWidth = img.width;
        const imgHeight = img.height;

        // Calculate scaled dimensions to fit page
        let scaledWidth = contentWidth;
        let scaledHeight = (imgHeight * contentWidth) / imgWidth;

        // If height exceeds page, scale by height instead
        if (scaledHeight > contentHeight) {
          scaledHeight = contentHeight;
          scaledWidth = (imgWidth * contentHeight) / imgHeight;
        }

        // Center image on page
        const xPos = (pageWidth - scaledWidth) / 2;
        const yPos = (pageHeight - scaledHeight) / 2;

        // Add image to PDF
        pdf.addImage(
          imgData,
          'JPEG',
          xPos,
          yPos,
          scaledWidth,
          scaledHeight,
          undefined,
          'FAST' // Compression
        );

        // Add page number
        pdf.setFontSize(8);
        pdf.setTextColor(128, 128, 128);
        pdf.text(
          `Page ${i + 1} of ${photos.length}`,
          pageWidth / 2,
          pageHeight - 5,
          { align: 'center' }
        );
        pdf.setTextColor(0, 0, 0);

      } catch (error) {
        console.error(`Error adding photo ${i + 1}:`, error);
        // Add error page
        pdf.setFontSize(12);
        pdf.text(
          `Error loading photo ${i + 1}`,
          pageWidth / 2,
          pageHeight / 2,
          { align: 'center' }
        );
      }
    }

    // Generate PDF blob
    const pdfBlob = pdf.output('blob');
    return pdfBlob;

  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
};

/**
 * Download PDF file
 * @param {Blob} pdfBlob - PDF blob
 * @param {string} fileName - File name without extension
 */
export const downloadPDF = (pdfBlob, fileName) => {
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Generate and download PDF in one step
 * @param {Array} photos - Array of photos
 * @param {Object} metadata - Invoice metadata
 */
export const generateAndDownloadPDF = async (photos, metadata) => {
  try {
    const pdfBlob = await generatePDFFromPhotos(photos, metadata);
    const fileName = `Invoice_${metadata.invoiceNumber}_${metadata.invoiceDate}`.replace(/\//g, '-');
    downloadPDF(pdfBlob, fileName);
  } catch (error) {
    console.error('Generate and download error:', error);
    throw error;
  }
};

/**
 * Helper: Read file as data URL
 */
const readFileAsDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Helper: Load image to get dimensions
 */
const loadImage = (src) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export default {
  generatePDFFromPhotos,
  downloadPDF,
  generateAndDownloadPDF,
};
