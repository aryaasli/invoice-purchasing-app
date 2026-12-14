import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react';

const ViewPhotosModal = ({ invoice, photos, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoom, setZoom] = useState(1);

  const currentPhoto = photos[currentIndex];

  // Navigate to next photo
  const handleNext = () => {
    if (currentIndex < photos.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setZoom(1); // Reset zoom
    }
  };

  // Navigate to previous photo
  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setZoom(1); // Reset zoom
    }
  };

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex]);

  // Zoom controls
  const handleZoomIn = () => {
    if (zoom < 3) setZoom(zoom + 0.5);
  };

  const handleZoomOut = () => {
    if (zoom > 0.5) setZoom(zoom - 0.5);
  };

  // Download current photo
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = currentPhoto.url;
    link.download = `${invoice.invoice_number}_photo_${currentIndex + 1}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-sm z-50 flex items-center justify-center">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 bg-slate-900/50 backdrop-blur-md border-b border-slate-700/50 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="text-white min-w-0 flex-1 mr-4">
            <h3 className="text-sm sm:text-lg font-medium truncate">{invoice.invoice_number}</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 truncate">
              Photo {currentIndex + 1} of {photos.length} • {invoice.vendor_name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white hover:bg-white/10 rounded-md transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Main Image */}
      <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-20">
        <div className="relative overflow-auto max-w-full max-h-full">
          <img
            src={currentPhoto.url}
            alt={`Photo ${currentIndex + 1}`}
            className="max-w-full max-h-full object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
          />
        </div>

        {/* Navigation Buttons */}
        {photos.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="absolute left-2 sm:left-6 p-2 sm:p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors disabled:opacity-30 disabled:cursor-not-allowed backdrop-blur-sm"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex === photos.length - 1}
              className="absolute right-2 sm:right-6 p-2 sm:p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors disabled:opacity-30 disabled:cursor-not-allowed backdrop-blur-sm"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />
            </button>
          </>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 bg-slate-900/50 backdrop-blur-md border-t border-slate-700/50 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0">
            {/* Thumbnails */}
            <div className="flex items-center gap-2 overflow-x-auto max-w-full sm:max-w-2xl pb-2 sm:pb-0">
              {photos.map((photo, index) => (
                <button
                  key={photo.id}
                  onClick={() => {
                    setCurrentIndex(index);
                    setZoom(1);
                  }}
                  className={`relative flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 rounded-md overflow-hidden border-2 transition-all ${
                    index === currentIndex
                      ? 'border-white scale-110'
                      : 'border-slate-600 hover:border-slate-400'
                  }`}
                >
                  <img
                    src={photo.url}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {index === currentIndex && (
                    <div className="absolute inset-0 bg-white/20" />
                  )}
                </button>
              ))}
            </div>

            {/* Zoom & Download Controls */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-end">
              <button
                onClick={handleZoomOut}
                disabled={zoom <= 0.5}
                className="p-2 text-white hover:bg-white/10 rounded-md transition-colors disabled:opacity-30"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.5} />
              </button>
              <span className="text-white text-xs sm:text-sm font-medium min-w-[50px] sm:min-w-[60px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                disabled={zoom >= 3}
                className="p-2 text-white hover:bg-white/10 rounded-md transition-colors disabled:opacity-30"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.5} />
              </button>
              <div className="w-px h-6 bg-slate-600 mx-1 sm:mx-2" />
              <button
                onClick={handleDownload}
                className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium rounded-md transition-colors"
              >
                <Download className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Download</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Info Overlay - Hidden on mobile */}
      <div className="hidden sm:block absolute top-20 right-6 bg-slate-900/80 backdrop-blur-md text-white text-xs p-3 rounded-md border border-slate-700/50">
        <div className="space-y-1">
          <div>
            <span className="text-slate-400">Order:</span>{' '}
            <span className="font-medium">{currentPhoto.photo_order}</span>
          </div>
          <div>
            <span className="text-slate-400">Size:</span>{' '}
            <span className="font-medium">
              {(currentPhoto.file_size / 1024).toFixed(2)} KB
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewPhotosModal;
