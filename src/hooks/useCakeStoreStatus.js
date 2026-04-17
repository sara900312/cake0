import { useEffect, useState } from 'react';
import { getStoreSchedule, getStoreStatus, updateStoreStatus } from '../lib/cakeService';
import { supabase } from '../lib/supabaseClient';

export const useCakeStoreStatus = () => {
  const [schedule, setSchedule] = useState([]);
  const [storeOpen, setStoreOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSchedule = async () => {
    try {
      setIsLoading(true);
      const [scheduleData, statusData] = await Promise.all([
        getStoreSchedule(),
        getStoreStatus(),
      ]);

      setSchedule(scheduleData);
      setStoreOpen(statusData);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching store schedule:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();

    // Subscribe to real-time updates
    const subscription = supabase
      .channel('cake_store_schedule')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'cake_store_schedule' },
        () => fetchSchedule()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const updateStatus = async (isOpen) => {
    try {
      await updateStoreStatus(isOpen);
      setStoreOpen(isOpen);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    schedule,
    storeOpen,
    isLoading,
    error,
    updateStatus,
    refetch: fetchSchedule,
  };
};
