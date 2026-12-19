import React, { useState, useRef } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import ImageCropModal from '../components/ImageCropModal';
import { useAuth } from '../contexts/AuthContext';
import { uploadInvoice } from '../services/invoiceService';
import { processImagesForUpload } from '../services/imageService';
import { getHighResolutionCameraConstraints } from '../services/documentScanService';
import { autoDetectAndCrop } from '../services/documentDetectionService';
import { 
  Camera, 
  Upload, 
  X, 
  FileText, 
  Calendar,
  DollarSign,
  Building,
  Hash,
  CheckCircle,
  AlertCircle,
  Trash2,
  Image as ImageIcon,
  Loader2,
  Crop,
  Zap
} from 'lucide-react';

const UploadInvoicePage = () => {
  const { user } = useAuth();
  const [photos, setPhotos] = useState([]);
  const [currentPhoto, setCurrentPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState(null);
  const [formData, setFormData] = useState({
    invoiceNumber: '',
    poNumber: '', // NEW: PO Number field
    vendorName: '',
    invoiceDate: '',
    totalAmount: '',
    notes: '',
  });
  const [notification, setNotification] = useState({
    show: false,
    type: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // Start camera
  const startCamera = async () => {
    try {
      // Use high resolution camera constraints
      const constraints = getHighResolutionCameraConstraints();
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      setCameraStream(stream);
      setShowCamera(true);
      
      // Set video stream setelah component render
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (error) {
      console.error('Camera error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: 'Failed to access camera. Please check permissions.',
      });
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  // Capture photo from camera
  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas) {
      const context = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);

      canvas.toBlob((blob) => {
        const file = new File([blob], `invoice-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        
        // Open crop modal instead of directly adding photo
        openCropModal(file);
        stopCamera();
      }, 'image/jpeg', 0.9);
    }
  };

  // Handle file upload
  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        openCropModal(file);
      }
    });
    e.target.value = ''; // Reset input
  };

  // Open crop modal
  const openCropModal = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageToCrop({
        file: file,
        preview: e.target.result,
        name: file.name,
      });
      setShowCropModal(true);
    };
    reader.readAsDataURL(file);
  };

  // Handle crop complete
  const handleCropComplete = (croppedFile) => {
    // Validate cropped file
    if (!croppedFile || croppedFile.size === 0) {
      console.error('Invalid cropped file:', croppedFile);
      setNotification({
        show: true,
        type: 'error',
        message: 'Failed to process image. Please try again.',
      });
      setShowCropModal(false);
      setImageToCrop(null);
      return;
    }

    console.log('Cropped file received:', {
      name: croppedFile.name,
      size: croppedFile.size,
      type: croppedFile.type,
    });

    if (imageToCrop.editingId) {
      // Replace existing photo
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotos((prev) =>
          prev.map((photo) => {
            if (photo.id === imageToCrop.editingId) {
              return {
                ...photo,
                file: croppedFile,
                preview: e.target.result,
                name: croppedFile.name,
                size: croppedFile.size,
              };
            }
            return photo;
          })
        );
        
        // Update current photo if it's being edited
        if (currentPhoto?.id === imageToCrop.editingId) {
          setCurrentPhoto({
            id: imageToCrop.editingId,
            file: croppedFile,
            preview: e.target.result,
            name: croppedFile.name,
            size: croppedFile.size,
          });
        }
      };
      reader.onerror = (error) => {
        console.error('FileReader error:', error);
        setNotification({
          show: true,
          type: 'error',
          message: 'Failed to read cropped image.',
        });
      };
      reader.readAsDataURL(croppedFile);
    } else {
      // Add new photo
      addPhoto(croppedFile);
    }
    
    setShowCropModal(false);
    setImageToCrop(null);
  };

  // Add photo to list
  const addPhoto = (file) => {
    if (!file || file.size === 0) {
      console.error('Invalid file in addPhoto:', file);
      setNotification({
        show: true,
        type: 'error',
        message: 'Invalid image file. Please try again.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const newPhoto = {
        id: Date.now() + Math.random(),
        file: file,
        preview: e.target.result,
        name: file.name,
        size: file.size,
      };
      setPhotos((prev) => [...prev, newPhoto]);
      setCurrentPhoto(newPhoto);
      console.log('Photo added successfully:', newPhoto.name, newPhoto.size);
    };
    reader.onerror = (error) => {
      console.error('FileReader error in addPhoto:', error);
      setNotification({
        show: true,
        type: 'error',
        message: 'Failed to read image file.',
      });
    };
    reader.readAsDataURL(file);
  };

  // Remove photo
  const removePhoto = (id) => {
    setPhotos((prev) => prev.filter((photo) => photo.id !== id));
    if (currentPhoto?.id === id) {
      setCurrentPhoto(null);
    }
  };

  // Edit/Crop existing photo
  const editPhoto = (photo) => {
    setImageToCrop({
      file: photo.file,
      preview: photo.preview,
      name: photo.name,
      editingId: photo.id, // Track which photo is being edited
    });
    setShowCropModal(true);
  };

  // Handle form change
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Submit upload
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (photos.length === 0) {
      setNotification({
        show: true,
        type: 'error',
        message: 'Please add at least one invoice photo',
      });
      return;
    }

    setLoading(true);
    setCompressing(true);

    try {
      // 1. Compress images
      setNotification({
        show: true,
        type: 'info',
        message: `Compressing ${photos.length} photos...`,
      });

      const compressedFiles = await processImagesForUpload(
        photos.map(p => p.file)
      );

      // Update photos with compressed files
      const compressedPhotos = photos.map((photo, i) => ({
        ...photo,
        file: compressedFiles[i],
      }));

      setCompressing(false);
      setNotification({
        show: true,
        type: 'info',
        message: 'Uploading invoice...',
      });

      // 2. Upload to Supabase
      const result = await uploadInvoice(formData, compressedPhotos, user.id);

      if (result.success) {
        setNotification({
          show: true,
          type: 'success',
          message: `Invoice ${formData.invoiceNumber} uploaded successfully!`,
        });

        // Reset form
        setTimeout(() => {
          setPhotos([]);
          setCurrentPhoto(null);
          setFormData({
            invoiceNumber: '',
            poNumber: '',
            vendorName: '',
            invoiceDate: '',
            totalAmount: '',
            notes: '',
          });
          setNotification({ show: false, type: '', message: '' });
        }, 2000);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Failed to upload invoice. Please try again.',
      });
    } finally {
      setLoading(false);
      setCompressing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Page Header */}
        <div>
          <h2 className="text-xl sm:text-2xl font-medium text-slate-900">Upload Invoice</h2>
          <p className="text-sm text-slate-500 mt-1">
            Capture or upload invoice photos and add details
          </p>
        </div>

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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Left Column - Photo Capture */}
          <div className="space-y-4">
            {/* Capture Options */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 sm:p-6">
              <h3 className="text-base font-medium text-slate-900 mb-4">
                Capture Invoice Photo
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={startCamera}
                  disabled={showCamera}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Camera className="w-4 h-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Open Camera</span>
                  <span className="sm:hidden">Camera</span>
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-white text-slate-700 text-sm font-medium border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
                >
                  <Upload className="w-4 h-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Choose File</span>
                  <span className="sm:hidden">Upload</span>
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

              {/* Camera View */}
              {showCamera && (
                <div className="mt-4 space-y-3">
                  <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={capturePhoto}
                      className="flex-1 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-md hover:bg-emerald-700 transition-colors"
                    >
                      Capture Photo
                    </button>
                    <button
                      onClick={stopCamera}
                      className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-200 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Photo Preview */}
            {currentPhoto && (
              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium text-slate-900">Current Preview</h4>
                  <button
                    onClick={() => setCurrentPhoto(null)}
                    className="p-1 hover:bg-slate-100 rounded transition-colors"
                  >
                    <X className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                  </button>
                </div>
                <img
                  src={currentPhoto.preview}
                  alt="Preview"
                  className="w-full rounded-lg border border-slate-200"
                />
                <p className="text-xs text-slate-500 mt-2">
                  {currentPhoto.name} • {(currentPhoto.size / 1024).toFixed(2)} KB
                </p>
              </div>
            )}

            {/* Photo Thumbnails */}
            {photos.length > 0 && (
              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <h4 className="text-sm font-medium text-slate-900 mb-3">
                  Captured Photos ({photos.length})
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="relative group aspect-square rounded-lg overflow-hidden border-2 border-slate-200 cursor-pointer hover:border-slate-400 transition-colors"
                      onClick={() => setCurrentPhoto(photo)}
                    >
                      <img
                        src={photo.preview}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            editPhoto(photo);
                          }}
                          className="p-1 bg-slate-900 text-white rounded-md hover:bg-slate-800"
                          title="Crop/Edit"
                        >
                          <Crop className="w-3 h-3" strokeWidth={2} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removePhoto(photo.id);
                          }}
                          className="p-1 bg-rose-600 text-white rounded-md hover:bg-rose-700"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" strokeWidth={2} />
                        </button>
                      </div>
                      {currentPhoto?.id === photo.id && (
                        <div className="absolute inset-0 border-2 border-slate-900 pointer-events-none" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Invoice Details */}
          <div className="bg-white rounded-lg border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-medium text-slate-900 mb-4">
              Invoice Details
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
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

              {/* Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <ImageIcon className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                  <p className="text-xs text-blue-700">
                    You can add multiple photos for multi-page invoices. All photos will be merged into a single PDF file.
                  </p>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || photos.length === 0}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                    Uploading...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" strokeWidth={1.5} />
                    Upload Invoice
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Image Crop Modal */}
      {showCropModal && imageToCrop && (
        <ImageCropModal
          image={imageToCrop}
          onClose={() => {
            setShowCropModal(false);
            setImageToCrop(null);
          }}
          onCropComplete={handleCropComplete}
        />
      )}
    </DashboardLayout>
  );
};

export default UploadInvoicePage;
