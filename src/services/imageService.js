import imageCompression from 'browser-image-compression';

/**
 * Image Service - Compress and process images
 */

/**
 * Compress image file
 * @param {File} file - Image file
 * @param {Object} options - Compression options
 * @returns {Promise<File>} Compressed file
 */
export const compressImage = async (file, options = {}) => {
  try {
    const defaultOptions = {
      maxSizeMB: 0.5, // Max file size in MB
      maxWidthOrHeight: 1920, // Max width or height
      useWebWorker: true, // Use web worker for better performance
      fileType: 'image/jpeg', // Output format
      initialQuality: 0.8, // Initial quality (0-1)
    };

    const compressionOptions = { ...defaultOptions, ...options };

    console.log('Compressing image:', {
      original: `${(file.size / 1024).toFixed(2)} KB`,
      options: compressionOptions,
    });

    const compressedFile = await imageCompression(file, compressionOptions);

    console.log('Compression complete:', {
      original: `${(file.size / 1024).toFixed(2)} KB`,
      compressed: `${(compressedFile.size / 1024).toFixed(2)} KB`,
      reduction: `${(((file.size - compressedFile.size) / file.size) * 100).toFixed(1)}%`,
    });

    return compressedFile;
  } catch (error) {
    console.error('Image compression error:', error);
    throw new Error(`Failed to compress image: ${error.message}`);
  }
};

/**
 * Compress multiple images
 * @param {Array<File>} files - Array of image files
 * @param {Object} options - Compression options
 * @returns {Promise<Array<File>>} Array of compressed files
 */
export const compressMultipleImages = async (files, options = {}) => {
  try {
    const compressionPromises = files.map((file) => compressImage(file, options));
    const compressedFiles = await Promise.all(compressionPromises);
    return compressedFiles;
  } catch (error) {
    console.error('Multiple compression error:', error);
    throw new Error(`Failed to compress images: ${error.message}`);
  }
};

/**
 * Create thumbnail from image
 * @param {File} file - Image file
 * @returns {Promise<File>} Thumbnail file
 */
export const createThumbnail = async (file) => {
  try {
    const thumbnailOptions = {
      maxSizeMB: 0.1, // Very small
      maxWidthOrHeight: 300, // Thumbnail size
      useWebWorker: true,
      fileType: 'image/jpeg',
      initialQuality: 0.7,
    };

    const thumbnail = await imageCompression(file, thumbnailOptions);
    return thumbnail;
  } catch (error) {
    console.error('Thumbnail creation error:', error);
    throw new Error(`Failed to create thumbnail: ${error.message}`);
  }
};

/**
 * Resize image to specific dimensions
 * @param {File} file - Image file
 * @param {number} maxWidth - Max width
 * @param {number} maxHeight - Max height
 * @returns {Promise<File>} Resized file
 */
export const resizeImage = async (file, maxWidth, maxHeight) => {
  try {
    const resizeOptions = {
      maxSizeMB: 2, // Allow larger size for quality
      maxWidthOrHeight: Math.max(maxWidth, maxHeight),
      useWebWorker: true,
      fileType: 'image/jpeg',
      initialQuality: 0.9, // High quality
    };

    const resizedFile = await imageCompression(file, resizeOptions);
    return resizedFile;
  } catch (error) {
    console.error('Image resize error:', error);
    throw new Error(`Failed to resize image: ${error.message}`);
  }
};

/**
 * Get image dimensions
 * @param {File} file - Image file
 * @returns {Promise<Object>} Dimensions {width, height}
 */
export const getImageDimensions = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          width: img.width,
          height: img.height,
          aspectRatio: img.width / img.height,
        });
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Convert image to specific format
 * @param {File} file - Image file
 * @param {string} format - Target format ('image/jpeg', 'image/png', 'image/webp')
 * @returns {Promise<File>} Converted file
 */
export const convertImageFormat = async (file, format = 'image/jpeg') => {
  try {
    const options = {
      maxSizeMB: 2,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: format,
      initialQuality: 0.9,
    };

    const convertedFile = await imageCompression(file, options);
    return convertedFile;
  } catch (error) {
    console.error('Format conversion error:', error);
    throw new Error(`Failed to convert format: ${error.message}`);
  }
};

/**
 * Batch process images for upload
 * @param {Array<File>} files - Image files
 * @returns {Promise<Array<File>>} Processed files
 */
export const processImagesForUpload = async (files) => {
  try {
    console.log(`Processing ${files.length} images for upload...`);

    const processedFiles = await Promise.all(
      files.map(async (file) => {
        // Check file size
        if (file.size > 5 * 1024 * 1024) {
          // If > 5MB, compress aggressively
          return await compressImage(file, {
            maxSizeMB: 0.5,
            maxWidthOrHeight: 1920,
          });
        } else if (file.size > 1 * 1024 * 1024) {
          // If > 1MB, compress moderately
          return await compressImage(file, {
            maxSizeMB: 0.8,
            maxWidthOrHeight: 1920,
          });
        } else {
          // Keep original if already small
          return file;
        }
      })
    );

    console.log('Image processing complete');
    return processedFiles;
  } catch (error) {
    console.error('Batch processing error:', error);
    throw new Error(`Failed to process images: ${error.message}`);
  }
};

export default {
  compressImage,
  compressMultipleImages,
  createThumbnail,
  resizeImage,
  getImageDimensions,
  convertImageFormat,
  processImagesForUpload,
};
