# Deploy Firestore Indexes

This guide explains how to deploy the Firestore indexes for the payment schedule feature.

## Overview

The payment schedule feature requires two composite indexes on the `paymentSchedules` collection:

1. **loanId + isActive**: Used to query active payment schedules for a specific loan
2. **tenantId + loanId**: Used for tenant-isolated queries of payment schedules

## Prerequisites

- Firebase CLI installed (`npm install -g firebase-tools`)
- Authenticated with Firebase (`firebase login`)
- Correct Firebase project selected

## Deployment Steps

### 1. Verify Current Project

```bash
firebase use
```

Make sure you're deploying to the correct project (dev, staging, or production).

### 2. Deploy Indexes Only

To deploy only the Firestore indexes without affecting other resources:

```bash
firebase deploy --only firestore:indexes
```

### 3. Monitor Index Creation

After deployment, indexes will be created in the background. This can take several minutes to hours depending on the size of your data.

Monitor the status:
- Go to Firebase Console → Firestore Database → Indexes
- Check the status of the new `paymentSchedules` indexes
- Wait until status shows "Enabled" (green checkmark)

### 4. Verify Indexes

Once enabled, verify the indexes are working:

```bash
# The following queries should work without errors:
# 1. Query by loanId and isActive
# 2. Query by tenantId and loanId
```

## Index Definitions

The following indexes have been added to `infra/firestore.indexes.json`:

### Index 1: loanId + isActive
```json
{
  "collectionGroup": "paymentSchedules",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "loanId", "order": "ASCENDING" },
    { "fieldPath": "isActive", "order": "ASCENDING" }
  ]
}
```

**Purpose**: Efficiently query the active payment schedule for a specific loan.

**Used by**: `PaymentScheduleService.getScheduleByLoanId()`

### Index 2: tenantId + loanId
```json
{
  "collectionGroup": "paymentSchedules",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "tenantId", "order": "ASCENDING" },
    { "fieldPath": "loanId", "order": "ASCENDING" }
  ]
}
```

**Purpose**: Ensure tenant isolation when querying payment schedules.

**Used by**: All payment schedule queries with tenant validation.

## Troubleshooting

### Index Creation Failed

If index creation fails:
1. Check Firebase Console for error messages
2. Verify the index definitions in `infra/firestore.indexes.json`
3. Ensure no duplicate indexes exist
4. Try deploying again

### Index Taking Too Long

Index creation time depends on:
- Number of documents in the collection
- Complexity of the index
- Current Firebase load

For large collections (>100k documents), indexes can take several hours.

### Query Still Requires Index

If you get "The query requires an index" error after deployment:
1. Wait for index status to show "Enabled" in Firebase Console
2. Check that the query matches the index definition exactly
3. Verify field names and order directions match

## Rollback

If you need to remove the indexes:

1. Remove the index definitions from `infra/firestore.indexes.json`
2. Deploy again: `firebase deploy --only firestore:indexes`
3. Or manually delete from Firebase Console → Firestore → Indexes

## Production Deployment Checklist

Before deploying to production:

- [ ] Indexes tested in development environment
- [ ] Migration script run successfully (if applicable)
- [ ] Backup of current Firestore data taken
- [ ] Team notified of deployment
- [ ] Monitoring in place for index creation progress
- [ ] Rollback plan documented

## Related Documentation

- [Firebase Indexes Documentation](https://firebase.google.com/docs/firestore/query-data/indexing)
- [DEPLOYMENT.md](./DEPLOYMENT.md) - General deployment guide
- [Payment Schedule Design](./kiro/specs/loan-interest-payment-management/design.md)
