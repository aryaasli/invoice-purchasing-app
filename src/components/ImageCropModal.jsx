import React, { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import { quickScan, highContrastScan, grayscaleScan, colorScan } from '../services/documentScanService';
import { detectDocumentEdges } from '../services/documentDetectionService';
import { 
  X, 
  Check, 
  RotateCw, 
  ZoomIn, 
  ZoomOut,
  Maximize,
  Square,
  Smartphone,
  Sparkles,
  Contrast,
  Palette,
  Filter,
  Scan,
  Loader2
} from 'lucide-react';

/**
 * Image Crop Modal Component
 * Allows users to crop, rotate, and adjust photos before adding to invoice
 */
const ImageCropModal = ({ image, onClose, onCropComplete }) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [aspectRatio, setAspectRatio] = useState(null); // null = free crop
  const [scanFilter, setScanFilter] = useState('none'); // Changed default to 'none' for safety
  const [processing, setProcessing] = useState(false);
  // DISABLED AUTO-DETECT - Causing issues
  // const [autoDetecting, setAutoDetecting] = useState(false);
  // const [detectedCorners, setDetectedCorners] = useState(null);
  // const [useAutoDetect, setUseAutoDetect] = useState(false);

  // Auto-detect document edges on mount
  // DISABLED - Causing issues with Apply button
  /*
  useEffect(() => {
    if (useAutoDetect && image && !detectedCorners) {
      detectDocument();
    }
  }, [image, useAutoDetect]);

  // Auto-detect document edges on mount
  useEffect(() => {
    if (useAutoDetect && image && !detectedCorners) {
      detectDocument();
    }
  }, [image, useAutoDetect]);

  // Detect document edges
  const detectDocument = async () => {
    setAutoDetecting(true);
    try {
      const result = await detectDocumentEdges(image.preview);
      setDetectedCorners(result.corners);
      
      // If detection successful, adjust crop to match detected area
      if (!result.detectionFailed && result.corners) {
        // Calculate bounding box of detected corners
        const xs = result.corners.map(c => c.x);
        const ys = result.corners.map(c => c.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        
        // Set crop area to detected document
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        setCrop({
          x: (centerX / result.width - 0.5) * 100,
          y: (centerY / result.height - 0.5) * 100,
        });
      }
    } catch (error) {
      console.error('Document detection error:', error);
      // Don't block user, just log error
      setUseAutoDetect(false); // Disable auto-detect on error
    } finally {
      setAutoDetecting(false);
    }
  };
  */

  // Handle crop complete
  const onCropCompleteHandler = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // Create cropped image
  const createCroppedImage = async () => {
    setProcessing(true);
    
    try {
      // 1. Get cropped image
      const croppedImage = await getCroppedImg(
        image.preview,
        croppedAreaPixels,
        rotation
      );
      
      // Convert blob to file
      let file = new File([croppedImage], image.name || 'cropped-invoice.jpg', {
        type: 'image/jpeg',
      });

      // 2. Apply document scan effect based on selected filter
      let scannedFile = file;
      
      if (scanFilter !== 'none') {
        try {
          switch (scanFilter) {
            case 'quick':
              scannedFile = await quickScan(file);
              break;
            case 'highContrast':
              scannedFile = await highContrastScan(file);
              break;
            case 'grayscale':
              scannedFile = await grayscaleScan(file);
              break;
            case 'color':
              scannedFile = await colorScan(file);
              break;
            default:
              scannedFile = file; // No filter
          }
        } catch (scanError) {
          console.error('Scan filter error:', scanError);
          // Fallback to cropped file without filter
          scannedFile = file;
          console.log('Using cropped image without scan filter');
        }
      }

      onCropComplete(scannedFile);
      onClose();
    } catch (error) {
      console.error('Crop error:', error);
      alert(`Failed to process image: ${error.message || 'Unknown error'}. Please try again.`);
    } finally {
      setProcessing(false);
    }
  };

  // Aspect ratio presets
  const aspectRatios = [
    { label: 'Free', icon: Maximize, value: null },
    { label: 'Square', icon: Square, value: 1 },
    { label: 'A4', icon: Smartphone, value: 210 / 297 }, // A4 portrait ratio
  ];

  // Document scan filter presets
  const scanFilters = [
    { label: 'None', value: 'none', icon: X, description: 'No filter' },
    { label: 'Quick Scan', value: 'quick', icon: Sparkles, description: 'Auto enhance' },
    { label: 'High Contrast', value: 'highContrast', icon: Contrast, description: 'Sharp & clear' },
    { label: 'Grayscale', value: 'grayscale', icon: Filter, description: 'B&W document' },
    { label: 'Color', value: 'color', icon: Palette, description: 'Keep colors' },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header - Fixed */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-medium text-slate-900">Crop Photo</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Adjust, rotate, and crop your invoice photo
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" strokeWidth={1.5} />
          </button>
        </div>

        {/* Cropper Area - Fixed */}
        <div className="relative flex-shrink-0 bg-slate-900" style={{ minHeight: '250px', height: '40vh', maxHeight: '400px' }}>
          <Cropper
            image={image.preview}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspectRatio}
            onCropChange={setCrop}
            onCropComplete={onCropCompleteHandler}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            objectFit="contain"
            showGrid={true}
            style={{
              containerStyle: {
                width: '100%',
                height: '100%',
                backgroundColor: '#0f172a',
              },
              cropAreaStyle: {
                border: '2px solid #fff',
              },
            }}
          />
        </div>

        {/* Controls - Scrollable */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 border-t border-slate-200 space-y-4">
          {/* AUTO-DETECT REMOVED - Was causing Apply button to fail */}
          
          {/* Scan Filter */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Document Scan Filter
            </label>
            <div className="grid grid-cols-2 gap-2">
              {scanFilters.map((filter) => {
                const Icon = filter.icon;
                return (
                  <button
                    key={filter.value}
                    onClick={() => setScanFilter(filter.value)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                      scanFilter === filter.value
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3" strokeWidth={1.5} />
                    <div className="text-left">
                      <div className="font-medium">{filter.label}</div>
                      <div className={`text-[10px] ${scanFilter === filter.value ? 'text-slate-300' : 'text-slate-500'}`}>
                        {filter.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Aspect Ratio
            </label>
            <div className="grid grid-cols-3 gap-2">
              {aspectRatios.map((ratio) => {
                const Icon = ratio.icon;
                return (
                  <button
                    key={ratio.label}
                    onClick={() => setAspectRatio(ratio.value)}
                    className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                      aspectRatio === ratio.value
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3" strokeWidth={1.5} />
                    <span className="hidden sm:inline">{ratio.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zoom Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-700">Zoom</label>
              <span className="text-xs text-slate-500">{Math.round(zoom * 100)}%</span>
            </div>
            <div className="flex items-center gap-3">
              <ZoomOut className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
              />
              <ZoomIn className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
            </div>
          </div>

          {/* Rotation Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-700">Rotation</label>
              <span className="text-xs text-slate-500">{rotation}°</span>
            </div>
            <div className="flex items-center gap-3">
              <RotateCw className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(parseInt(e.target.value))}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
              />
              <span className="text-xs text-slate-500 w-8 text-right">{rotation}°</span>
            </div>
          </div>

          {/* Quick Rotation Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => setRotation(0)}
              className="flex-1 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200 transition-colors"
            >
              Reset
            </button>
            <button
              onClick={() => setRotation((prev) => (prev + 90) % 360)}
              className="flex-1 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200 transition-colors"
            >
              Rotate 90°
            </button>
          </div>
        </div>

        {/* Footer - Action Buttons - Fixed at bottom */}
        <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-md transition-colors order-2 sm:order-1 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={createCroppedImage}
            disabled={processing}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors order-1 sm:order-2 disabled:opacity-50"
          >
            {processing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" strokeWidth={2} />
                Apply & Scan
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Helper function to create cropped image from canvas
 */
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

/**
 * Get cropped image as blob
 */
const getCroppedImg = async (imageSrc, pixelCrop, rotation = 0) => {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!pixelCrop || pixelCrop.width === 0 || pixelCrop.height === 0) {
    throw new Error('Invalid crop area');
  }

  const maxSize = Math.max(image.width, image.height);
  const safeArea = 2 * ((maxSize / 2) * Math.sqrt(2));

  canvas.width = safeArea;
  canvas.height = safeArea;

  ctx.translate(safeArea / 2, safeArea / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-safeArea / 2, -safeArea / 2);

  ctx.drawImage(
    image,
    safeArea / 2 - image.width * 0.5,
    safeArea / 2 - image.height * 0.5
  );

  const data = ctx.getImageData(0, 0, safeArea, safeArea);

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.putImageData(
    data,
    Math.round(0 - safeArea / 2 + image.width * 0.5 - pixelCrop.x),
    Math.round(0 - safeArea / 2 + image.height * 0.5 - pixelCrop.y)
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty or failed to create blob'));
        return;
      }
      console.log('Blob created successfully:', blob.size, 'bytes');
      resolve(blob);
    }, 'image/jpeg', 0.95);
  });
};

export default ImageCropModal;
