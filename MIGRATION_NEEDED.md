# Database Migration Required

## Run this migration on your production database

The auto-save feature requires adding a `DRAFT` status to the `InitiativeStatus` enum.

### For Render.com:

1. SSH into your Render service or use their shell
2. Run: `npx prisma migrate deploy`

### Or manually run this SQL on Neon:

```sql
-- Add DRAFT value to InitiativeStatus enum
ALTER TYPE "InitiativeStatus" ADD VALUE IF NOT EXISTS 'DRAFT';

-- Update default status for new initiatives
ALTER TABLE "Initiative" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
```

### Verify migration:

After running the migration, test by:
1. Creating a new initiative in admin panel
2. Wait 30 seconds to see auto-save indicator
3. Refresh the page and verify draft restoration prompt appears
4. Check that draft initiatives don't appear on the public /initiatives page

Migration file location:
`backend/prisma/migrations/20261230135237_add_draft_status/migration.sql`
