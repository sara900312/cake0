# Cake Database Setup Guide

This document explains the new cake database connection and how to use it in your app.

## Overview

Your app has been reconfigured to connect to the following cake-related tables instead of the previous beauty/cosmetics product tables:

### Tables Structure

#### 1. **cakes** - Main cake products
```sql
id (PRIMARY KEY)
name_ar (Arabic name)
name_en (English name)
description
base_price (NUMERIC)
image (URL or path)
max_quantity (default: 6)
available (BOOLEAN)
```

#### 2. **cake_options** - Size, shape, flavor, decoration
```sql
id (PRIMARY KEY)
cake_id (FOREIGN KEY → cakes.id)
option_type (size, shape, flavor, decoration)
option_name
additional_price (NUMERIC, price modifier)
```

#### 3. **cake_reservations** - Customer reservations
```sql
id (PRIMARY KEY)
cake_id (FOREIGN KEY → cakes.id)
user_id (customer ID)
quantity (1-6)
selected_options (JSONB - stores customization choices)
payment_proof (image URL)
status (Pending, Confirmed, Cancelled)
created_at
confirmed_at
```

#### 4. **cake_commission** - Commission per cake
```sql
id (PRIMARY KEY)
cake_id (FOREIGN KEY → cakes.id)
commission_percent (NUMERIC)
created_at
```

#### 5. **cake_store_schedule** - Store hours and status
```sql
id (PRIMARY KEY)
store_open (BOOLEAN)
open_datetime (TIMESTAMP)
close_datetime (TIMESTAMP)
```

---

## New Files Created

### 1. **src/lib/cakeService.js** - Core service layer
This is the main service that handles all database operations for cakes. It includes:

```javascript
// Cake operations
getCakes(filters)           // Get all available cakes
getCakeById(cakeId)         // Get specific cake details

// Options
getCakeOptions(cakeId)      // Get customization options for a cake

// Reservations
createReservation(data)     // Create new reservation
getReservations(userId)     // Get user's reservations
updateReservationStatus()   // Change reservation status

// Commission
getCommission(cakeId)       // Get commission info

// Store Status
getStoreSchedule()          // Get store hours
getStoreStatus()            // Get if store is open
updateStoreStatus(isOpen)   // Update store status
```

### 2. **src/hooks/** - React hooks for easy integration

#### `useCakes(filters)`
Fetches all cakes with optional filters
```javascript
const { cakes, isLoading, error } = useCakes({ available: true });
```

#### `useCakeDetails(cakeId)`
Fetches specific cake and its options
```javascript
const { cake, options, isLoading, error } = useCakeDetails(cakeId);
```

#### `useCakeReservations(userId)`
Manages user reservations
```javascript
const { 
  reservations, 
  isLoading, 
  addReservation,
  updateStatus,
  refetch 
} = useCakeReservations(userId);
```

#### `useCakeStoreStatus()`
Manages store schedule and status
```javascript
const { 
  schedule, 
  storeOpen, 
  isLoading, 
  updateStatus 
} = useCakeStoreStatus();
```

---

## How to Use in Your Components

### Example 1: Display all cakes
```javascript
import { useCakes } from '../hooks/useCakes';

export function CakesGrid() {
  const { cakes, isLoading } = useCakes();

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="grid grid-cols-3 gap-4">
      {cakes.map(cake => (
        <div key={cake.id}>
          <img src={cake.image} alt={cake.name} />
          <h3>{cake.name}</h3>
          <p>${cake.price}</p>
        </div>
      ))}
    </div>
  );
}
```

### Example 2: Show cake details with options
```javascript
import { useCakeDetails } from '../hooks/useCakeDetails';

export function CakeDetail({ cakeId }) {
  const { cake, options, isLoading } = useCakeDetails(cakeId);

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <h1>{cake.name}</h1>
      <p>{cake.description}</p>
      
      {Object.entries(options).map(([type, items]) => (
        <div key={type}>
          <h4 className="capitalize">{type}</h4>
          {items.map(item => (
            <label key={item.id}>
              <input type="radio" name={type} value={item.id} />
              {item.name} {item.price_modifier > 0 && `+$${item.price_modifier}`}
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}
```

### Example 3: Create and manage reservations
```javascript
import { useCakeReservations } from '../hooks/useCakeReservations';

export function ReservationForm({ cakeId, userId }) {
  const { reservations, addReservation, updateStatus } = useCakeReservations(userId);

  const handleReserve = async (quantity, options) => {
    await addReservation({
      cake_id: cakeId,
      user_id: userId,
      quantity,
      selected_options: options,
    });
  };

  return (
    <div>
      <button onClick={() => handleReserve(2, {})}>
        Reserve this cake
      </button>
      
      <h3>Your Reservations</h3>
      {reservations.map(res => (
        <div key={res.id}>
          <p>Status: {res.status}</p>
          {res.status === 'Pending' && (
            <button onClick={() => updateStatus(res.id, 'Confirmed')}>
              Confirm
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
```

---

## Data Mapping

The `cakeService.js` automatically maps database fields to app format:

| Database Field | Mapped To | Notes |
|---|---|---|
| `cakes.name_en` | `cake.name` | Default name for app |
| `cakes.base_price` | `cake.price` | Converted to number |
| `cakes.image` | `cake.image_url` | Both fields available |
| `cake_options.additional_price` | `option.price_modifier` | For calculating totals |

---

## Store Status Management

The store schedule table lets you control when the store is open/closed:

```javascript
import { useCakeStoreStatus } from '../hooks/useCakeStoreStatus';

export function StoreStatus() {
  const { storeOpen, updateStatus } = useCakeStoreStatus();

  return (
    <button onClick={() => updateStatus(!storeOpen)}>
      Store is {storeOpen ? 'OPEN' : 'CLOSED'}
    </button>
  );
}
```

---

## Real-time Updates

The service uses Supabase real-time subscriptions:

- **Store Schedule**: Auto-updates when `cake_store_schedule` changes
- **Reservations**: Use `refetch()` to manually update
- **Cakes**: Use `refetch()` to manually update

---

## Next Steps

1. **Make sure your tables exist** in Supabase (run the SQL provided earlier)
2. **Insert sample data** (cakes, options, schedule)
3. **Replace old product queries** with the new cake hooks
4. **Test the connection** using the example component in `src/examples/CakeStoreExample.jsx`

---

## Troubleshooting

### Error: "Table not found"
- Check that all tables are created in your Supabase database
- Verify table names match exactly (case-sensitive)

### Error: "Column not found"
- Check column names in your database match the schema
- Ensure JSON is valid for JSONB fields

### No data appearing
- Check the Supabase URL and keys in `src/lib/supabaseClient.js`
- Open browser DevTools → Network tab to see API requests
- Check Supabase logs for query errors

---

## Database Connection Info

**Supabase Project**: https://ykyzviqwscrjjkucorlp.supabase.co  
**Config File**: `src/lib/supabaseClient.js`

The connection is automatically established when your app loads.

---

## Example Component

See `src/examples/CakeStoreExample.jsx` for a complete working example of:
- Displaying cakes
- Showing options
- Creating reservations
- Managing store status

You can copy and adapt this component for your needs!
