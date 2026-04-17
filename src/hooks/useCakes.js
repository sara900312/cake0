import { useEffect, useState } from 'react';
import { getCakes } from '../lib/cakeService';

export const useCakes = (filters = {}) => {
  const [cakes, setCakes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCakes = async () => {
      try {
        setIsLoading(true);
        const data = await getCakes(filters);
        setCakes(data);
      } catch (err) {
        setError(err.message);
        console.error('Error fetching cakes:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCakes();
  }, [JSON.stringify(filters)]);

  return { cakes, isLoading, error };
};
