import { supabase } from '../lib/supabase';

/**
 * Invoice Service - Handle all invoice operations with Supabase
 */

/**
 * Upload multiple photos to Supabase Storage
 * @param {Array} photos - Array of photo objects with file property
 * @param {string} userId - User ID for folder structure
 * @returns {Promise<Array>} Array of uploaded photo paths
 */
export const uploadPhotos = async (photos, userId) => {
  const uploadedPaths = [];

  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const timestamp = Date.now();
    const fileName = `${timestamp}-${i}.jpg`;
    const filePath = `${userId}/${fileName}`;

    try {
      const { data, error } = await supabase.storage
        .from('invoice-photos')
        .upload(filePath, photo.file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        console.error('Upload error for photo', i, error);
        throw error;
      }

      uploadedPaths.push({
        path: data.path,
        order: i + 1,
        size: photo.file.size,
      });
    } catch (error) {
      // Rollback: delete previously uploaded photos
      for (const uploaded of uploadedPaths) {
        await supabase.storage
          .from('invoice-photos')
          .remove([uploaded.path]);
      }
      throw new Error(`Failed to upload photo ${i + 1}: ${error.message}`);
    }
  }

  return uploadedPaths;
};

/**
 * Create invoice record in database
 * @param {Object} invoiceData - Invoice details
 * @param {Array} photoPaths - Array of uploaded photo paths
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Created invoice data
 */
export const createInvoice = async (invoiceData, photoPaths, userId) => {
  try {
    // 1. Insert invoice record
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert({
        user_id: userId,
        invoice_number: invoiceData.invoiceNumber,
        vendor_name: invoiceData.vendorName,
        invoice_date: invoiceData.invoiceDate,
        total_amount: invoiceData.totalAmount ? parseFloat(invoiceData.totalAmount.replace(/,/g, '')) : null,
        notes: invoiceData.notes || null,
        photo_count: photoPaths.length,
        storage_path: `${userId}`,
        status: 'pending',
      })
      .select()
      .single();

    if (invoiceError) {
      throw invoiceError;
    }

    // 2. Insert photo records
    const photoRecords = photoPaths.map((photo) => ({
      invoice_id: invoice.id,
      photo_path: photo.path,
      photo_order: photo.order,
      file_size: photo.size,
    }));

    const { error: photosError } = await supabase
      .from('invoice_photos')
      .insert(photoRecords);

    if (photosError) {
      // Rollback: delete invoice
      await supabase.from('invoices').delete().eq('id', invoice.id);
      throw photosError;
    }

    return invoice;
  } catch (error) {
    // Rollback: delete uploaded photos
    for (const photo of photoPaths) {
      await supabase.storage
        .from('invoice-photos')
        .remove([photo.path]);
    }
    throw new Error(`Failed to create invoice: ${error.message}`);
  }
};

/**
 * Upload invoice with photos (complete flow)
 * @param {Object} formData - Invoice form data
 * @param {Array} photos - Array of photo objects
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Created invoice
 */
export const uploadInvoice = async (formData, photos, userId) => {
  try {
    // 1. Upload photos to storage
    const photoPaths = await uploadPhotos(photos, userId);

    // 2. Create invoice record with photos
    const invoice = await createInvoice(formData, photoPaths, userId);

    return {
      success: true,
      invoice,
      message: 'Invoice uploaded successfully',
    };
  } catch (error) {
    console.error('Upload invoice error:', error);
    return {
      success: false,
      error: error.message,
      message: 'Failed to upload invoice',
    };
  }
};

/**
 * Get all invoices for current user
 * @param {string} userId - User ID
 * @param {Object} options - Query options (limit, offset, orderBy, filter)
 * @returns {Promise<Array>} Array of invoices
 */
export const getInvoices = async (userId, options = {}) => {
  try {
    console.log('=== getInvoices called ===');
    console.log('userId:', userId);
    console.log('options:', options);

    const {
      limit = 50,
      offset = 0,
      orderBy = 'created_at',
      orderDirection = 'desc',
      status = null,
      search = null,
    } = options;

    let query = supabase
      .from('invoices')
      .select(`
        *,
        invoice_photos (
          id,
          photo_path,
          photo_order,
          file_size
        )
      `)
      .eq('user_id', userId)
      .order(orderBy, { ascending: orderDirection === 'asc' })
      .range(offset, offset + limit - 1);

    // Filter by status
    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    // Search by invoice number or vendor name
    if (search) {
      query = query.or(`invoice_number.ilike.%${search}%,vendor_name.ilike.%${search}%`);
    }

    console.log('Executing query...');
    const { data, error } = await query;

    console.log('Query result:', { data, error });

    if (error) {
      console.error('Supabase error:', error);
      throw error;
    }

    console.log('Returning data:', data);
    return data;
  } catch (error) {
    console.error('Get invoices error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
    throw new Error(`Failed to fetch invoices: ${error.message}`);
  }
};

/**
 * Get single invoice by ID
 * @param {string} invoiceId - Invoice ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Invoice data
 */
export const getInvoiceById = async (invoiceId, userId) => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .select(`
        *,
        invoice_photos (
          id,
          photo_path,
          photo_order,
          file_size
        )
      `)
      .eq('id', invoiceId)
      .eq('user_id', userId)
      .single();

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Get invoice error:', error);
    throw new Error(`Failed to fetch invoice: ${error.message}`);
  }
};

/**
 * Get public URL for a photo
 * @param {string} photoPath - Photo path in storage
 * @returns {string} Public URL
 */
export const getPhotoUrl = (photoPath) => {
  const { data } = supabase.storage
    .from('invoice-photos')
    .getPublicUrl(photoPath);

  return data.publicUrl;
};

/**
 * Delete invoice and all associated photos
 * @param {string} invoiceId - Invoice ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Result
 */
export const deleteInvoice = async (invoiceId, userId) => {
  try {
    // 1. Get invoice with photos
    const invoice = await getInvoiceById(invoiceId, userId);

    // 2. Delete photos from storage
    const photoPaths = invoice.invoice_photos.map((photo) => photo.photo_path);
    if (photoPaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from('invoice-photos')
        .remove(photoPaths);

      if (storageError) {
        console.error('Storage delete error:', storageError);
      }
    }

    // 3. Delete invoice (photos will be deleted by CASCADE)
    const { error: deleteError } = await supabase
      .from('invoices')
      .delete()
      .eq('id', invoiceId)
      .eq('user_id', userId);

    if (deleteError) {
      throw deleteError;
    }

    return {
      success: true,
      message: 'Invoice deleted successfully',
    };
  } catch (error) {
    console.error('Delete invoice error:', error);
    return {
      success: false,
      error: error.message,
      message: 'Failed to delete invoice',
    };
  }
};

/**
 * Update invoice status
 * @param {string} invoiceId - Invoice ID
 * @param {string} status - New status (pending, approved, rejected, review)
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Result
 */
export const updateInvoiceStatus = async (invoiceId, status, userId) => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .update({ status })
      .eq('id', invoiceId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return {
      success: true,
      data,
      message: 'Invoice status updated',
    };
  } catch (error) {
    console.error('Update status error:', error);
    return {
      success: false,
      error: error.message,
      message: 'Failed to update invoice status',
    };
  }
};

/**
 * Get invoice statistics
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Statistics
 */
export const getInvoiceStats = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .select('status, total_amount, created_at')
      .eq('user_id', userId);

    if (error) {
      throw error;
    }

    const stats = {
      total: data.length,
      pending: data.filter((inv) => inv.status === 'pending').length,
      approved: data.filter((inv) => inv.status === 'approved').length,
      rejected: data.filter((inv) => inv.status === 'rejected').length,
      review: data.filter((inv) => inv.status === 'review').length,
      totalAmount: data.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0),
      todayCount: data.filter((inv) => {
        const today = new Date().toDateString();
        const invDate = new Date(inv.created_at).toDateString();
        return today === invDate;
      }).length,
    };

    return stats;
  } catch (error) {
    console.error('Get stats error:', error);
    throw new Error(`Failed to fetch statistics: ${error.message}`);
  }
};

export default {
  uploadInvoice,
  uploadPhotos,
  createInvoice,
  getInvoices,
  getInvoiceById,
  getPhotoUrl,
  deleteInvoice,
  updateInvoiceStatus,
  getInvoiceStats,
};
