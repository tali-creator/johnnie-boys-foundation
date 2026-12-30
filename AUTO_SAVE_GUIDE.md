# Auto-Save Feature Guide

## ✅ Fully Implemented and Deployed

Your initiatives now have **dual auto-save protection** to prevent data loss!

---

## 🔄 How Auto-Save Works

### Option 1: Browser Storage (localStorage)
- **Saves every 10 seconds** to your browser
- **Fast and instant** - no network required
- **Survives page refresh** in the same browser
- **Restoration prompt**: "Found an unsaved draft. Would you like to restore it?"

### Option 2: Database Drafts
- **Saves every 30 seconds** to PostgreSQL database
- **Status: DRAFT** - visible only in admin panel
- **Cross-device sync** - access from any computer
- **Hidden from public** - DRAFT initiatives don't appear on the website

---

## 📝 Using the Feature

### Creating a New Initiative

1. Go to `/admin/initiatives` and click "New Initiative"
2. Start filling in the form (name, tagline, summary, etc.)
3. **After 10 seconds**: Auto-saved to browser storage
4. **After 30 seconds**: Auto-saved to database as DRAFT
5. Watch the header for indicators:
   - "Saving draft..." (while saving)
   - "Last saved: 2:30:45 PM" (after save)

### If You Refresh the Page

1. **Browser draft found**: Prompt asks "Would you like to restore it?"
   - Click "OK" to restore your work
   - Click "Cancel" to start fresh

2. **Database draft exists**: The form loads your auto-saved draft from the database

### Publishing Your Initiative

1. When ready, choose a status:
   - **DRAFT** - Keep working, stays hidden from public
   - **ACTIVE** - Publish and show on website
   - **FUNDRAISING** - Show with progress bar
   - **UPCOMING** - Show as coming soon
   - **COMPLETED** - Show as finished

2. Click **"Publish"** button
3. Browser draft automatically clears
4. Database record updates with your chosen status

---

## 🎨 Visual Indicators

### Header Shows:
- **"Saving draft..."** with spinner - Auto-save in progress
- **"Last saved: [time]"** - Confirms when last saved
- **"Publish" button** - Save and go live

### Status Badge in Preview:
- **DRAFT** - Gray badge
- **ACTIVE** - Green badge
- **FUNDRAISING** - Amber badge
- **UPCOMING** - Blue badge
- **COMPLETED** - Gray badge

---

## 🔒 Privacy & Security

- **DRAFT initiatives are private** - Only visible in admin panel
- **Public API filtered** - `/api/initiatives` excludes drafts
- **Slug protection** - Cannot change slug after creation (prevents breaking links)
- **Admin authentication required** - Only logged-in admins can see drafts

---

## 🛠️ Technical Details

### Database Schema
```typescript
enum InitiativeStatus {
  DRAFT       // ← New! Auto-saved drafts
  ACTIVE      // Live on website
  FUNDRAISING // Live with progress bar
  UPCOMING    // Coming soon
  COMPLETED   // Finished
}
```

### Auto-Save Intervals
- **localStorage**: Every 10 seconds
- **Database**: Every 30 seconds
- **Manual save**: Click "Publish" button anytime

### Storage Locations
- **Browser**: `localStorage` key: `initiative-draft-{id}`
- **Database**: `Initiative` table with `status = 'DRAFT'`

---

## 🧪 Testing the Feature

1. **Create a new initiative**
2. **Type some content** (name + tagline)
3. **Wait 30 seconds** - You'll see "Saving draft..."
4. **Refresh the page** - Prompt appears to restore draft
5. **Check public site** - Draft shouldn't appear on `/initiatives`
6. **Change status to ACTIVE** - Now visible on public site

---

## 📊 Database Migrations Applied

✅ Migration 1: Added `DRAFT` to enum  
✅ Migration 2: Set default status to `DRAFT`

Both migrations successfully deployed to production database on Neon.

---

## 🚀 Deployment Status

- ✅ Frontend: Deployed to Vercel
- ✅ Backend: Deployed to Render
- ✅ Database: Migrated on Neon
- ✅ All changes pushed to master branch

---

## 💡 Tips

- **Save often**: While auto-save helps, clicking "Publish" ensures immediate save
- **Use DRAFT status**: Work on initiatives over multiple sessions
- **Status control**: Change status anytime to show/hide from public
- **Browser drafts expire**: Clearing browser data removes localStorage drafts
- **Database drafts persist**: Survive browser clears and device switches

---

**You're all set! Your work is now protected with dual auto-save.** 🎉
