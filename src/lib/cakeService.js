import { supabase } from './supabaseClient';

/**
 * Cake Service - Maps cake table data to app format
 * Handles all operations related to cakes, options, reservations, and commission
 */

// ==================== CAKES ====================
export const getCakes = async (filters = {}) => {
  try {
    let query = supabase
      .from('cakes')
      .select('*');

    if (filters.available !== undefined) {
      query = query.eq('available', filters.available);
    }

    if (filters.id) {
      query = query.eq('id', filters.id);
    }

    const { data, error } = await query;

    if (error) throw error;

    // Map cake data to app format
    return data?.map(cake => ({
      id: cake.id,
      name: cake.name_en, // Use English name as default
      name_ar: cake.name_ar,
      name_en: cake.name_en,
      description: cake.description,
      price: parseFloat(cake.base_price),
      base_price: parseFloat(cake.base_price),
      image: cake.image,
      image_url: cake.image,
      available: cake.available,
      max_quantity: cake.max_quantity || 6,
      created_at: cake.created_at,
      updated_at: cake.updated_at,
      // Add type field for app compatibility
      type: 'cake',
    })) || [];
  } catch (error) {
    console.error('Error fetching cakes:', error);
    return [];
  }
};

export const getCakeById = async (cakeId) => {
  try {
    const { data, error } = await supabase
      .from('cakes')
      .select('*')
      .eq('id', cakeId)
      .single();

    if (error) throw error;

    if (!data) return null;

    return {
      id: data.id,
      name: data.name_en,
      name_ar: data.name_ar,
      name_en: data.name_en,
      description: data.description,
      price: parseFloat(data.base_price),
      base_price: parseFloat(data.base_price),
      image: data.image,
      image_url: data.image,
      available: data.available,
      max_quantity: data.max_quantity || 6,
      created_at: data.created_at,
      updated_at: data.updated_at,
      type: 'cake',
    };
  } catch (error) {
    console.error(`Error fetching cake ${cakeId}:`, error);
    return null;
  }
};

// ==================== CAKE OPTIONS ====================
export const getCakeOptions = async (cakeId) => {
  try {
    const { data, error } = await supabase
      .from('cake_options')
      .select('*')
      .eq('cake_id', cakeId);

    if (error) throw error;

    // Group options by type
    const grouped = {};
    data?.forEach(option => {
      if (!grouped[option.option_type]) {
        grouped[option.option_type] = [];
      }
      grouped[option.option_type].push({
        id: option.id,
        type: option.option_type, // size, shape, flavor, decoration
        name: option.option_name,
        name_ar: option.option_name,
        price_modifier: parseFloat(option.additional_price || 0),
        additional_price: parseFloat(option.additional_price || 0),
      });
    });

    return grouped;
  } catch (error) {
    console.error(`Error fetching options for cake ${cakeId}:`, error);
    return {};
  }
};

// ==================== RESERVATIONS ====================
export const createReservation = async (reservationData) => {
  try {
    const payload = {
      cake_id: reservationData.cake_id,
      user_id: reservationData.user_id,
      quantity: reservationData.quantity || 1,
      selected_options: reservationData.selected_options || {},
      payment_proof: reservationData.payment_proof,
      status: 'Pending',
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('cake_reservations')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating reservation:', error);
    throw error;
  }
};

export const getReservations = async (userId = null, filters = {}) => {
  try {
    let query = supabase
      .from('cake_reservations')
      .select(`
        id,
        cake_id,
        user_id,
        quantity,
        selected_options,
        payment_proof,
        status,
        created_at,
        confirmed_at,
        cakes(id, name_ar, name_en, base_price, image)
      `);

    if (userId) {
      query = query.eq('user_id', userId);
    }

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching reservations:', error);
    return [];
  }
};

export const updateReservationStatus = async (reservationId, status) => {
  try {
    const { data, error } = await supabase
      .from('cake_reservations')
      .update({ 
        status,
        confirmed_at: status === 'Confirmed' ? new Date().toISOString() : null 
      })
      .eq('id', reservationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating reservation:', error);
    throw error;
  }
};

// ==================== COMMISSION ====================
export const getCommission = async (cakeId) => {
  try {
    const { data, error } = await supabase
      .from('cake_commission')
      .select('*')
      .eq('cake_id', cakeId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;

    return data ? {
      id: data.id,
      cake_id: data.cake_id,
      commission_percent: parseFloat(data.commission_percent || 0),
      created_at: data.created_at,
    } : null;
  } catch (error) {
    console.error(`Error fetching commission for cake ${cakeId}:`, error);
    return null;
  }
};

// ==================== STORE SCHEDULE ====================
export const getStoreSchedule = async () => {
  try {
    const { data, error } = await supabase
      .from('cake_store_schedule')
      .select('*')
      .order('day_of_week', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching store schedule:', error);
    return [];
  }
};

export const getStoreStatus = async () => {
  try {
    const { data, error } = await supabase
      .from('cake_store_schedule')
      .select('store_open')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') throw error;

    return data?.store_open ?? true;
  } catch (error) {
    console.error('Error fetching store status:', error);
    return true;
  }
};

export const updateStoreStatus = async (isOpen) => {
  try {
    const { data, error } = await supabase
      .from('cake_store_schedule')
      .insert([{
        store_open: isOpen,
        open_datetime: isOpen ? new Date().toISOString() : null,
        close_datetime: !isOpen ? new Date().toISOString() : null,
      }])
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating store status:', error);
    throw error;
  }
};
