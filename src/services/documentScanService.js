/**
 * Document Scan Service
 * Apply document scanner effects to make photos look like scanned documents
 */

/**
 * Apply document scanner effect to image
 * - Increase contrast
 * - Adjust brightness
 * - Sharpen edges
 * - Remove shadows
 * - Convert to high-quality document look
 * 
 * @param {File|Blob} imageFile - Original image file
 * @param {Object} options - Processing options
 * @returns {Promise<File>} Processed image file
 */
export const applyDocumentScanEffect = async (imageFile, options = {}) => {
  const {
    contrast = 1.3,        // Increase contrast (1.0 = normal, 1.3 = enhanced)
    brightness = 1.1,      // Slight brightness boost (1.0 = normal)
    saturation = 0.8,      // Reduce color saturation for document look
    sharpness = 1.5,       // Sharpen edges
    quality = 0.95,        // JPEG quality (0.95 = high quality)
    maxWidth = 2400,       // Max width for high resolution
    maxHeight = 3200,      // Max height for high resolution
  } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    img.onload = () => {
      // Calculate dimensions (maintain aspect ratio, increase resolution)
      let width = img.width;
      let height = img.height;

      // Scale up if image is too small (minimum 1200px width)
      const minWidth = 1200;
      if (width < minWidth) {
        const scale = minWidth / width;
        width = minWidth;
        height = height * scale;
      }

      // Scale down if image is too large
      if (width > maxWidth || height > maxHeight) {
        const scale = Math.min(maxWidth / width, maxHeight / height);
        width = width * scale;
        height = height * scale;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw image at high resolution
      ctx.drawImage(img, 0, 0, width, height);

      // Get image data for processing
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Apply document scanner effects
      for (let i = 0; i < data.length; i += 4) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];

        // 1. Adjust brightness
        r *= brightness;
        g *= brightness;
        b *= brightness;

        // 2. Adjust contrast (around midpoint 128)
        r = ((r - 128) * contrast) + 128;
        g = ((g - 128) * contrast) + 128;
        b = ((b - 128) * contrast) + 128;

        // 3. Reduce saturation for document look
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = gray + (r - gray) * saturation;
        g = gray + (g - gray) * saturation;
        b = gray + (b - gray) * saturation;

        // 4. Auto white balance (remove color cast)
        const avg = (r + g + b) / 3;
        if (avg > 200) { // If bright area, push towards pure white
          const whitePush = 0.2;
          r = r + (255 - r) * whitePush;
          g = g + (255 - g) * whitePush;
          b = b + (255 - b) * whitePush;
        }

        // Clamp values to 0-255
        data[i] = Math.max(0, Math.min(255, r));
        data[i + 1] = Math.max(0, Math.min(255, g));
        data[i + 2] = Math.max(0, Math.min(255, b));
      }

      // Apply sharpening filter
      if (sharpness > 1) {
        applySharpen(imageData, sharpness);
      }

      // Put processed data back to canvas
      ctx.putImageData(imageData, 0, 0);

      // Convert to blob with high quality
      canvas.toBlob(
        (blob) => {
          const fileName = imageFile.name || 'scanned-document.jpg';
          const file = new File([blob], fileName, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(file);
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      reject(new Error('Failed to load image for document scan processing'));
    };

    // Load image
    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
    };
    reader.onerror = () => {
      reject(new Error('Failed to read image file'));
    };
    reader.readAsDataURL(imageFile);
  });
};

/**
 * Apply sharpening filter to image data
 * Uses convolution matrix for edge enhancement
 */
const applySharpen = (imageData, strength = 1.5) => {
  const { width, height, data } = imageData;
  const original = new Uint8ClampedArray(data);

  // Sharpening kernel (3x3)
  const kernel = [
    0, -1, 0,
    -1, 5, -1,
    0, -1, 0
  ];

  // Apply convolution
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      for (let c = 0; c < 3; c++) { // RGB channels only
        let sum = 0;
        
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const pixel = ((y + ky) * width + (x + kx)) * 4 + c;
            const weight = kernel[(ky + 1) * 3 + (kx + 1)];
            sum += original[pixel] * weight;
          }
        }

        const idx = (y * width + x) * 4 + c;
        const originalValue = original[idx];
        const sharpenedValue = sum;
        
        // Blend original and sharpened based on strength
        data[idx] = originalValue + (sharpenedValue - originalValue) * (strength - 1);
      }
    }
  }
};

/**
 * Quick scan preset - Apply document scan effect with default settings
 * @param {File|Blob} imageFile - Image to process
 * @returns {Promise<File>} Scanned image
 */
export const quickScan = async (imageFile) => {
  return applyDocumentScanEffect(imageFile, {
    contrast: 1.3,
    brightness: 1.1,
    saturation: 0.8,
    sharpness: 1.5,
    quality: 0.95,
  });
};

/**
 * High contrast scan preset - For faded or low contrast documents
 * @param {File|Blob} imageFile - Image to process
 * @returns {Promise<File>} Scanned image
 */
export const highContrastScan = async (imageFile) => {
  return applyDocumentScanEffect(imageFile, {
    contrast: 1.5,
    brightness: 1.15,
    saturation: 0.7,
    sharpness: 2.0,
    quality: 0.95,
  });
};

/**
 * Grayscale scan preset - Convert to black & white document
 * @param {File|Blob} imageFile - Image to process
 * @returns {Promise<File>} Grayscale scanned image
 */
export const grayscaleScan = async (imageFile) => {
  return applyDocumentScanEffect(imageFile, {
    contrast: 1.4,
    brightness: 1.1,
    saturation: 0.0, // Complete grayscale
    sharpness: 1.8,
    quality: 0.95,
  });
};

/**
 * Color scan preset - Maintain colors but enhance document clarity
 * @param {File|Blob} imageFile - Image to process
 * @returns {Promise<File>} Color scanned image
 */
export const colorScan = async (imageFile) => {
  return applyDocumentScanEffect(imageFile, {
    contrast: 1.2,
    brightness: 1.05,
    saturation: 1.0, // Keep full color
    sharpness: 1.3,
    quality: 0.95,
  });
};

/**
 * Get camera constraints for high resolution capture
 * @returns {Object} Media constraints
 */
export const getHighResolutionCameraConstraints = () => {
  return {
    video: {
      facingMode: 'environment', // Rear camera on mobile
      width: { ideal: 1920, max: 4096 },
      height: { ideal: 1080, max: 2160 },
      aspectRatio: { ideal: 16/9 },
      frameRate: { ideal: 30 },
    },
  };
};

export default {
  applyDocumentScanEffect,
  quickScan,
  highContrastScan,
  grayscaleScan,
  colorScan,
  getHighResolutionCameraConstraints,
};
