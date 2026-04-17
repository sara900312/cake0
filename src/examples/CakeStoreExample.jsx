import React, { useState } from 'react';
import { useCakes } from '../hooks/useCakes';
import { useCakeDetails } from '../hooks/useCakeDetails';
import { useCakeReservations } from '../hooks/useCakeReservations';
import { useCakeStoreStatus } from '../hooks/useCakeStoreStatus';

/**
 * Example Component - Demonstrates how to use the new Cake Service
 * 
 * The app now connects to these cake tables:
 * - cakes: Main cake products
 * - cake_options: Size, shape, flavor, decoration options
 * - cake_reservations: Customer reservations
 * - cake_commission: Commission info per cake
 * - cake_store_schedule: Store hours and status
 */

export const CakeStoreExample = () => {
  const [selectedCakeId, setSelectedCakeId] = useState(null);
  const [userId, setUserId] = useState(null);

  // Hook 1: Fetch all cakes
  const { cakes, isLoading: cakesLoading, error: cakesError } = useCakes({
    available: true,
  });

  // Hook 2: Fetch specific cake details and its options
  const { cake, options, isLoading: detailsLoading } = useCakeDetails(selectedCakeId);

  // Hook 3: Fetch user reservations
  const { 
    reservations, 
    isLoading: reservationsLoading, 
    addReservation,
    updateStatus,
  } = useCakeReservations(userId);

  // Hook 4: Fetch store schedule and status
  const { 
    schedule, 
    storeOpen, 
    isLoading: statusLoading, 
    updateStatus: updateStoreStatus 
  } = useCakeStoreStatus();

  const handleSelectCake = (cakeId) => {
    setSelectedCakeId(cakeId);
  };

  const handleCreateReservation = async (cakeId, quantity, selectedOptions) => {
    try {
      await addReservation({
        cake_id: cakeId,
        user_id: userId,
        quantity,
        selected_options: selectedOptions,
      });
      alert('Reservation created successfully!');
    } catch (error) {
      alert('Error creating reservation: ' + error.message);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Cake Store - Database Connection Example</h1>

      {/* Store Status Section */}
      <section className="mb-8 p-4 bg-blue-50 rounded-lg">
        <h2 className="text-xl font-semibold mb-3">Store Status</h2>
        {statusLoading ? (
          <p>Loading store status...</p>
        ) : (
          <div>
            <p className="text-lg">
              Store is currently: <strong>{storeOpen ? '🟢 OPEN' : '🔴 CLOSED'}</strong>
            </p>
            <button
              onClick={() => updateStoreStatus(!storeOpen)}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded"
            >
              Toggle Store Status
            </button>
          </div>
        )}
      </section>

      {/* All Cakes Section */}
      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-4">All Available Cakes</h2>
        {cakesLoading ? (
          <p>Loading cakes...</p>
        ) : cakesError ? (
          <p className="text-red-600">Error: {cakesError}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cakes.map(cake => (
              <div
                key={cake.id}
                onClick={() => handleSelectCake(cake.id)}
                className={`p-4 border rounded-lg cursor-pointer transition ${
                  selectedCakeId === cake.id
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-400'
                }`}
              >
                {cake.image && (
                  <img
                    src={cake.image}
                    alt={cake.name}
                    className="w-full h-40 object-cover rounded mb-2"
                  />
                )}
                <h3 className="font-semibold">{cake.name}</h3>
                <p className="text-sm text-gray-600">{cake.name_ar}</p>
                <p className="text-lg font-bold mt-2">
                  ${cake.price.toFixed(2)}
                </p>
                <p className="text-xs text-gray-500">
                  Max qty: {cake.max_quantity}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Selected Cake Details */}
      {selectedCakeId && (
        <section className="mb-8 p-4 bg-gray-50 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Cake Details & Options</h2>
          {detailsLoading ? (
            <p>Loading details...</p>
          ) : cake ? (
            <div>
              <div className="mb-4">
                <h3 className="text-lg font-semibold">{cake.name}</h3>
                <p className="text-gray-600">{cake.description}</p>
                <p className="text-2xl font-bold mt-2">
                  Base Price: ${cake.base_price.toFixed(2)}
                </p>
              </div>

              {/* Cake Options */}
              {Object.keys(options).length > 0 && (
                <div className="mt-4">
                  <h4 className="font-semibold mb-3">Available Options:</h4>
                  {Object.entries(options).map(([optionType, optionList]) => (
                    <div key={optionType} className="mb-3">
                      <p className="font-medium capitalize">{optionType}</p>
                      <ul className="list-disc list-inside ml-2">
                        {optionList.map(option => (
                          <li key={option.id} className="text-sm">
                            {option.name}
                            {option.price_modifier > 0 && (
                              <span className="ml-2 text-green-600">
                                +${option.price_modifier.toFixed(2)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* Create Reservation Button */}
              <button
                onClick={() => handleCreateReservation(cake.id, 1, {})}
                className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Create Reservation
              </button>
            </div>
          ) : (
            <p>Cake not found</p>
          )}
        </section>
      )}

      {/* Reservations Section */}
      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-4">User Reservations</h2>
        {reservationsLoading ? (
          <p>Loading reservations...</p>
        ) : reservations.length > 0 ? (
          <div className="space-y-3">
            {reservations.map(reservation => (
              <div key={reservation.id} className="p-3 border rounded bg-white">
                <div className="flex justify-between">
                  <div>
                    <p className="font-semibold">
                      {reservation.cakes?.name_en || 'Unknown Cake'}
                    </p>
                    <p className="text-sm text-gray-600">
                      Quantity: {reservation.quantity} | Status: {reservation.status}
                    </p>
                    <p className="text-xs text-gray-500">
                      Created: {new Date(reservation.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {reservation.status === 'Pending' && (
                    <button
                      onClick={() => updateStatus(reservation.id, 'Confirmed')}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm"
                    >
                      Confirm
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>No reservations yet</p>
        )}
      </section>

      {/* API Endpoint Reference */}
      <section className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
        <h3 className="font-semibold mb-2">📚 API Reference</h3>
        <p className="text-sm text-gray-700 mb-2">Import and use these from src/lib/cakeService.js:</p>
        <ul className="text-xs space-y-1 font-mono text-gray-600">
          <li>✓ getCakes(filters)</li>
          <li>✓ getCakeById(cakeId)</li>
          <li>✓ getCakeOptions(cakeId)</li>
          <li>✓ createReservation(data)</li>
          <li>✓ getReservations(userId, filters)</li>
          <li>✓ updateReservationStatus(id, status)</li>
          <li>✓ getCommission(cakeId)</li>
          <li>✓ getStoreSchedule()</li>
          <li>✓ getStoreStatus()</li>
          <li>✓ updateStoreStatus(isOpen)</li>
        </ul>
      </section>
    </div>
  );
};

export default CakeStoreExample;
