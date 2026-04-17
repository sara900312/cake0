import { useEffect, useState } from 'react';
import { getCakeById, getCakeOptions } from '../lib/cakeService';

export const useCakeDetails = (cakeId) => {
  const [cake, setCake] = useState(null);
  const [options, setOptions] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCakeDetails = async () => {
      if (!cakeId) {
        setCake(null);
        setOptions({});
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const [cakeData, optionsData] = await Promise.all([
          getCakeById(cakeId),
          getCakeOptions(cakeId),
        ]);

        setCake(cakeData);
        setOptions(optionsData);
      } catch (err) {
        setError(err.message);
        console.error('Error fetching cake details:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCakeDetails();
  }, [cakeId]);

  return { cake, options, isLoading, error };
};
