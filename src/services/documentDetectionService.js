/**
 * Document Detection Service
 * Auto-detect document edges and apply perspective correction
 * Similar to CamScanner, Adobe Scan, etc.
 */

/**
 * Detect document edges in image
 * Returns 4 corner points of detected document
 * 
 * @param {string} imageSrc - Image data URL or src
 * @returns {Promise<Object>} { corners, imageData }
 */
export const detectDocumentEdges = async (imageSrc) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    img.onload = () => {
      // Set canvas size
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw original image
      ctx.drawImage(img, 0, 0);
      
      // Get image data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      try {
        // Detect corners using edge detection
        const corners = findDocumentCorners(imageData, canvas.width, canvas.height);
        
        resolve({
          corners,
          imageData,
          width: canvas.width,
          height: canvas.height,
        });
      } catch (error) {
        // If detection fails, use full image corners
        const fallbackCorners = [
          { x: 0, y: 0 },                           // top-left
          { x: canvas.width, y: 0 },                // top-right
          { x: canvas.width, y: canvas.height },    // bottom-right
          { x: 0, y: canvas.height },               // bottom-left
        ];
        
        resolve({
          corners: fallbackCorners,
          imageData,
          width: canvas.width,
          height: canvas.height,
          detectionFailed: true,
        });
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = imageSrc;
  });
};

/**
 * Find document corners using edge detection
 * Algorithm:
 * 1. Convert to grayscale
 * 2. Apply Gaussian blur
 * 3. Edge detection (Canny-like)
 * 4. Find contours
 * 5. Find largest rectangular contour
 * 6. Get 4 corners
 */
const findDocumentCorners = (imageData, width, height) => {
  const data = imageData.data;
  
  // 1. Convert to grayscale
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i += 4) {
    const idx = i / 4;
    gray[idx] = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }
  
  // 2. Apply Gaussian blur (simple 3x3 blur)
  const blurred = applyGaussianBlur(gray, width, height);
  
  // 3. Edge detection (Sobel operator)
  const edges = detectEdges(blurred, width, height);
  
  // 4. Find contours and largest rectangle
  const corners = findLargestRectangle(edges, width, height);
  
  return corners;
};

/**
 * Apply Gaussian blur (3x3 kernel)
 */
const applyGaussianBlur = (data, width, height) => {
  const kernel = [
    1/16, 2/16, 1/16,
    2/16, 4/16, 2/16,
    1/16, 2/16, 1/16
  ];
  
  const result = new Uint8Array(data.length);
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let sum = 0;
      
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const weight = kernel[(ky + 1) * 3 + (kx + 1)];
          sum += data[idx] * weight;
        }
      }
      
      result[y * width + x] = sum;
    }
  }
  
  return result;
};

/**
 * Detect edges using Sobel operator
 */
const detectEdges = (data, width, height) => {
  const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
  
  const result = new Uint8Array(data.length);
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0;
      let gy = 0;
      
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const kernelIdx = (ky + 1) * 3 + (kx + 1);
          
          gx += data[idx] * sobelX[kernelIdx];
          gy += data[idx] * sobelY[kernelIdx];
        }
      }
      
      const magnitude = Math.sqrt(gx * gx + gy * gy);
      result[y * width + x] = Math.min(255, magnitude);
    }
  }
  
  return result;
};

/**
 * Find largest rectangle in edge-detected image
 * Uses simplified contour detection and polygon approximation
 */
const findLargestRectangle = (edges, width, height) => {
  // Apply threshold to get binary image
  const threshold = 40; // Lower threshold for better edge detection
  const binary = new Uint8Array(edges.length);
  for (let i = 0; i < edges.length; i++) {
    binary[i] = edges[i] > threshold ? 255 : 0;
  }
  
  // Find edge points with better sampling
  const edgePoints = [];
  const sampleRate = 3; // Denser sampling for better accuracy
  
  for (let y = 0; y < height; y += sampleRate) {
    for (let x = 0; x < width; x += sampleRate) {
      if (binary[y * width + x] > 0) {
        edgePoints.push({ x, y });
      }
    }
  }
  
  // If too few edge points, use full image with margin
  if (edgePoints.length < 50) {
    const margin = 0.03; // Smaller margin
    return [
      { x: width * margin, y: height * margin },
      { x: width * (1 - margin), y: height * margin },
      { x: width * (1 - margin), y: height * (1 - margin) },
      { x: width * margin, y: height * (1 - margin) },
    ];
  }
  
  // Divide image into quadrants for better corner detection
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  
  // Filter points by quadrant
  const topLeftQuad = edgePoints.filter(p => p.x < halfWidth && p.y < halfHeight);
  const topRightQuad = edgePoints.filter(p => p.x >= halfWidth && p.y < halfHeight);
  const bottomRightQuad = edgePoints.filter(p => p.x >= halfWidth && p.y >= halfHeight);
  const bottomLeftQuad = edgePoints.filter(p => p.x < halfWidth && p.y >= halfHeight);
  
  // Find best corner in each quadrant
  const topLeft = findCornerInQuadrant(topLeftQuad, 'top-left', width, height);
  const topRight = findCornerInQuadrant(topRightQuad, 'top-right', width, height);
  const bottomRight = findCornerInQuadrant(bottomRightQuad, 'bottom-right', width, height);
  const bottomLeft = findCornerInQuadrant(bottomLeftQuad, 'bottom-left', width, height);
  
  const corners = [topLeft, topRight, bottomRight, bottomLeft];
  
  // Validate detected corners
  const validCorners = validateAndAdjustCorners(corners, width, height);
  
  return validCorners;
};

/**
 * Find best corner point in a quadrant
 */
const findCornerInQuadrant = (points, quadrant, width, height) => {
  if (points.length === 0) {
    // Return default corner for empty quadrant
    switch (quadrant) {
      case 'top-left':
        return { x: width * 0.03, y: height * 0.03 };
      case 'top-right':
        return { x: width * 0.97, y: height * 0.03 };
      case 'bottom-right':
        return { x: width * 0.97, y: height * 0.97 };
      case 'bottom-left':
        return { x: width * 0.03, y: height * 0.97 };
      default:
        return { x: 0, y: 0 };
    }
  }
  
  // Find corner based on quadrant type
  let bestPoint = points[0];
  let bestScore = Infinity;
  
  for (const p of points) {
    let score;
    switch (quadrant) {
      case 'top-left':
        score = p.x + p.y; // Minimize both
        break;
      case 'top-right':
        score = (width - p.x) + p.y; // Minimize distance from right, minimize y
        break;
      case 'bottom-right':
        score = (width - p.x) + (height - p.y); // Minimize both distances
        break;
      case 'bottom-left':
        score = p.x + (height - p.y); // Minimize x, minimize distance from bottom
        break;
      default:
        score = 0;
    }
    
    if (score < bestScore) {
      bestScore = score;
      bestPoint = p;
    }
  }
  
  return bestPoint;
};

/**
 * Validate and adjust corner points to ensure valid quadrilateral
 */
const validateAndAdjustCorners = (corners, width, height) => {
  const [tl, tr, br, bl] = corners;
  
  // Check minimum distances between corners
  const minDistance = Math.min(width, height) * 0.15; // 15% minimum
  
  const distance = (p1, p2) => Math.sqrt(
    Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)
  );
  
  // Validate horizontal and vertical spans
  const topWidth = distance(tl, tr);
  const bottomWidth = distance(bl, br);
  const leftHeight = distance(tl, bl);
  const rightHeight = distance(tr, br);
  
  if (topWidth < minDistance || bottomWidth < minDistance || 
      leftHeight < minDistance || rightHeight < minDistance) {
    // Use safe default with small margin
    const margin = 0.03;
    return [
      { x: width * margin, y: height * margin },
      { x: width * (1 - margin), y: height * margin },
      { x: width * (1 - margin), y: height * (1 - margin) },
      { x: width * margin, y: height * (1 - margin) },
    ];
  }
  
  // Check if corners form proper rectangle (not inverted)
  if (tl.x > tr.x || tl.y > bl.y || br.x < bl.x || br.y < tr.y) {
    // Corners are inverted, use defaults
    const margin = 0.03;
    return [
      { x: width * margin, y: height * margin },
      { x: width * (1 - margin), y: height * margin },
      { x: width * (1 - margin), y: height * (1 - margin) },
      { x: width * margin, y: height * (1 - margin) },
    ];
  }
  
  return corners;
};

/**
 * Apply perspective transform to crop document
 * Takes 4 corner points and transforms to rectangle
 * 
 * @param {string} imageSrc - Original image
 * @param {Array} corners - 4 corner points [topLeft, topRight, bottomRight, bottomLeft]
 * @returns {Promise<File>} Cropped and perspective-corrected image
 */
export const applyPerspectiveTransform = async (imageSrc, corners, fileName = 'document.jpg') => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Calculate output dimensions
      const [tl, tr, br, bl] = corners;
      
      const widthTop = Math.sqrt(Math.pow(tr.x - tl.x, 2) + Math.pow(tr.y - tl.y, 2));
      const widthBottom = Math.sqrt(Math.pow(br.x - bl.x, 2) + Math.pow(br.y - bl.y, 2));
      const outputWidth = Math.max(widthTop, widthBottom);
      
      const heightLeft = Math.sqrt(Math.pow(bl.x - tl.x, 2) + Math.pow(bl.y - tl.y, 2));
      const heightRight = Math.sqrt(Math.pow(br.x - tr.x, 2) + Math.pow(br.y - tr.y, 2));
      const outputHeight = Math.max(heightLeft, heightRight);
      
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      
      // Apply perspective transform using manual mapping
      const srcCorners = corners;
      const dstCorners = [
        { x: 0, y: 0 },
        { x: outputWidth, y: 0 },
        { x: outputWidth, y: outputHeight },
        { x: 0, y: outputHeight },
      ];
      
      // Simple bilinear transformation for each pixel
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      tempCanvas.width = img.width;
      tempCanvas.height = img.height;
      tempCtx.drawImage(img, 0, 0);
      const srcImageData = tempCtx.getImageData(0, 0, img.width, img.height);
      
      const dstImageData = ctx.createImageData(outputWidth, outputHeight);
      
      // Perform perspective transform (simplified)
      for (let y = 0; y < outputHeight; y++) {
        for (let x = 0; x < outputWidth; x++) {
          // Map destination point to source point
          const srcPoint = inversePerspectiveMap(
            { x, y },
            dstCorners,
            srcCorners,
            outputWidth,
            outputHeight
          );
          
          // Bilinear interpolation
          const sx = Math.floor(srcPoint.x);
          const sy = Math.floor(srcPoint.y);
          
          if (sx >= 0 && sx < img.width - 1 && sy >= 0 && sy < img.height - 1) {
            const fx = srcPoint.x - sx;
            const fy = srcPoint.y - sy;
            
            const dstIdx = (y * outputWidth + x) * 4;
            
            for (let c = 0; c < 4; c++) {
              const tl = srcImageData.data[((sy * img.width + sx) * 4) + c];
              const tr = srcImageData.data[((sy * img.width + sx + 1) * 4) + c];
              const bl = srcImageData.data[(((sy + 1) * img.width + sx) * 4) + c];
              const br = srcImageData.data[(((sy + 1) * img.width + sx + 1) * 4) + c];
              
              const top = tl * (1 - fx) + tr * fx;
              const bottom = bl * (1 - fx) + br * fx;
              const value = top * (1 - fy) + bottom * fy;
              
              dstImageData.data[dstIdx + c] = value;
            }
          }
        }
      }
      
      ctx.putImageData(dstImageData, 0, 0);
      
      // Convert to blob
      canvas.toBlob((blob) => {
        const file = new File([blob], fileName, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        resolve(file);
      }, 'image/jpeg', 0.95);
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.src = imageSrc;
  });
};

/**
 * Inverse perspective mapping (simplified bilinear)
 */
const inversePerspectiveMap = (dstPoint, dstCorners, srcCorners, width, height) => {
  // Normalize coordinates
  const u = dstPoint.x / width;
  const v = dstPoint.y / height;
  
  // Bilinear interpolation of corner positions
  const [tl, tr, br, bl] = srcCorners;
  
  const top = {
    x: tl.x * (1 - u) + tr.x * u,
    y: tl.y * (1 - u) + tr.y * u,
  };
  
  const bottom = {
    x: bl.x * (1 - u) + br.x * u,
    y: bl.y * (1 - u) + br.y * u,
  };
  
  return {
    x: top.x * (1 - v) + bottom.x * v,
    y: top.y * (1 - v) + bottom.y * v,
  };
};

/**
 * Auto-detect and crop document
 * Complete pipeline: detect edges → perspective transform
 * 
 * @param {File} imageFile - Original image file
 * @returns {Promise<Object>} { croppedFile, corners, detectionFailed }
 */
export const autoDetectAndCrop = async (imageFile) => {
  try {
    // Load image
    const imageSrc = await fileToDataURL(imageFile);
    
    // Detect document edges
    const detection = await detectDocumentEdges(imageSrc);
    
    // Apply perspective transform
    const croppedFile = await applyPerspectiveTransform(
      imageSrc,
      detection.corners,
      imageFile.name
    );
    
    return {
      croppedFile,
      corners: detection.corners,
      detectionFailed: detection.detectionFailed || false,
    };
  } catch (error) {
    console.error('Auto-detect error:', error);
    throw error;
  }
};

/**
 * Helper: Convert File to Data URL
 */
const fileToDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export default {
  detectDocumentEdges,
  applyPerspectiveTransform,
  autoDetectAndCrop,
};
