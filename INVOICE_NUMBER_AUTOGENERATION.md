# Invoice Number Auto-Generation

## Overview
Invoice numbers are now automatically generated starting from 1 and incrementing for each new invoice within a tenant.

## Changes Made

### Backend Changes

1. **InvoiceService.ts** - Added `getNextInvoiceNumber()` method
   - Queries the latest invoice for the tenant
   - Extracts the numeric part and increments it
   - Returns "1" for the first invoice or if no number is found

2. **InvoiceController.ts** - Added `getNextInvoiceNumber()` endpoint handler
   - Validates tenant access
   - Calls the service method
   - Returns the next invoice number

3. **invoiceRoutes.ts** - Added new route
   - `GET /v1/invoices/next-number` - Returns the next invoice number
   - Must be placed BEFORE the `/:id` route to avoid conflicts

### Frontend Changes

1. **invoiceService.ts** - Added `getNextInvoiceNumber()` method
   - Calls the backend API endpoint
   - Returns the next invoice number

2. **CreateInvoice.tsx** - Updated component
   - Added `useEffect` hook to fetch invoice number on mount
   - Added `loadingInvoiceNumber` state
   - Made invoice number field read-only
   - Shows "Auto-generated" helper text
   - Updated validation message

## How It Works

1. When the Create Invoice page loads, it automatically fetches the next invoice number
2. The invoice number field is read-only and displays the auto-generated number
3. Each tenant has their own sequence starting from 1
4. The system extracts numeric values from existing invoice numbers and increments them
5. If the last invoice was "5", the next will be "6"

## Testing

1. Create your first invoice - should get number "1"
2. Create another invoice - should get number "2"
3. The sequence continues incrementing automatically

## Notes

- Invoice numbers are tenant-isolated (each tenant has their own sequence)
- The system is flexible and can handle invoice numbers with prefixes (e.g., "INV-5" → "6")
- If you want to add a prefix, you can modify the backend to format the number (e.g., return "INV-1" instead of "1")
