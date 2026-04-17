import { useEffect, useState } from 'react';
import { getReservations, createReservation, updateReservationStatus } from '../lib/cakeService';

export const useCakeReservations = (userId = null) => {
  const [reservations, setReservations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReservations = async () => {
    try {
      setIsLoading(true);
      const data = await getReservations(userId);
      setReservations(data);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching reservations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, [userId]);

  const addReservation = async (reservationData) => {
    try {
      const newReservation = await createReservation(reservationData);
      setReservations([newReservation, ...reservations]);
      return newReservation;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateStatus = async (reservationId, status) => {
    try {
      const updated = await updateReservationStatus(reservationId, status);
      setReservations(
        reservations.map(res => res.id === reservationId ? updated : res)
      );
      return updated;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    reservations,
    isLoading,
    error,
    addReservation,
    updateStatus,
    refetch: fetchReservations,
  };
};
