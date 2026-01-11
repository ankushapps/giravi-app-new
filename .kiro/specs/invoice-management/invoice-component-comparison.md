# Invoice Component Comparison

## Overview
Two invoice components are now available for displaying and printing invoices.

## Components

### 1. Invoice.tsx (Original)
**Location**: `apps/web/src/components/invoice/Invoice.tsx`

**Features**:
- Displays invoice without rate column
- Table columns: Description, Weight, Total
- 4 empty rows for spacing
- Designed for loan-related invoices where rate might not be relevant

**Use Case**:
- Loan invoices where only total matters
- Simpler invoice format

---

### 2. NewInvoice.tsx (New - WITH RATE)
**Location**: `apps/web/src/components/invoice/NewInvoice.tsx`

**Features**:
- ✅ **Includes Rate column** in items table
- Table columns: Description, Weight, **Rate**, Total
- 3 empty rows for spacing (more compact)
- Better space utilization for A4 printing
- All other features same as original

**Use Case**:
- Standard invoices where rate per gram/unit is important
- More detailed pricing breakdown
- **Currently used in InvoiceDetails page**

---

## Table Structure Comparison

### Original Invoice.tsx
```
| Description | Weight | Total |
|-------------|--------|-------|
| Item 1      | 10g    | ₹500  |
```

### NewInvoice.tsx (Current)
```
| Description | Weight | Rate   | Total |
|-------------|--------|--------|-------|
| Item 1      | 10g    | ₹50/g  | ₹500  |
```

---

## Current Implementation

**InvoiceDetails.tsx** currently uses **NewInvoice.tsx** to display the rate column.

To switch back to the original (without rate), change the import in `InvoiceDetails.tsx`:
```typescript
// Current (with rate)
import NewInvoice from '../components/invoice/NewInvoice'

// To switch to original (without rate)
import Invoice from '../components/invoice/Invoice'
```

---

## Print Optimization

Both components are optimized for A4 single-page printing with:
- Responsive scaling for print media
- Hidden print button when printing
- Compact spacing in print mode
- Page break prevention
- Professional layout with business branding

**NewInvoice.tsx** has slightly more compact spacing to accommodate the extra rate column while maintaining single-page printing.
