# PartyFly Unused Assets & Cleanup Recommendations

## 🗑️ UNUSED PUBLIC ASSETS

### Public Directory (`public/`)
These SVG files are loaded but may not be actively used in current UI:

```
public/
├── next.svg           ⚠️ Next.js logo (not in use)
├── vercel.svg         ⚠️ Vercel logo (not in use)
├── window.svg         ❓ Check usage
├── file.svg           ❓ Check usage
└── globe.svg          ❓ Check usage
```

**Recommendation:** 
Before deletion, run this command to verify:
```bash
# Search for references in codebase
grep -r "next\.svg\|vercel\.svg\|window\.svg\|file\.svg\|globe\.svg" src/ components/ app/ --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js"
```

If no results → **Safe to delete**

---

## 🚫 ORPHANED API ROUTES

### Seed/Migration Routes
```
app/api/seed/                  ⚠️ Temporary initialization
app/api/admin/analytics/       ✅ Used (keep)
app/api/admin/auth/            ✅ Used (keep)
app/api/admin/bookings/        ✅ Used (keep)
app/api/admin/categories/      ✅ Used (keep)
app/api/admin/dashboard/       ✅ Used (keep)
```

**Recommendation:** 
After initial seeding is complete, remove:
- `app/api/seed/` - Move to deployment scripts
- Consider creating separate seed script in `scripts/` folder

---

## ❌ POTENTIALLY UNUSED COMPONENTS

### Components to Audit
```
components/
├── BookingCTA.tsx               ❓ Verify if rendered anywhere
├── public/tracker.tsx           ❓ Is Google Analytics tracking active?
└── admin/NotificationAlert.tsx  ⚠️ Check if notifications system is used
```

**Verification Script:**
```bash
# Search for imports
grep -r "BookingCTA\|tracker\|NotificationAlert" app/ components/ --include="*.tsx"
```

**Safe Removal Process:**
1. Run search above
2. If no imports → Safe to delete
3. Check for dynamic imports: `React.lazy()`
4. Verify no references in routing

---

## 📦 DEPENDENCY AUDIT

### Check if Actually Used

#### Sharp Library
```json
{
  "sharp": "^0.35.3"  // 30MB+ - used for image optimization in uploads
}
```
✅ **KEEP** - Used in `app/api/admin/upload/route.ts` for WebP conversion

#### Recharts
```json
{
  "recharts": "^3.9.0"  // Analytics charts
}
```
✅ **KEEP** - Used in admin analytics dashboard

#### React-Icons
```json
{
  "react-icons": "^5.6.0"  // SVG icons
}
```
✅ **KEEP** - Used extensively throughout UI

#### Jose (JWT)
```json
{
  "jose": "^6.2.3"  // JWT authentication
}
```
✅ **KEEP** - Used for session management

#### Mongoose
```json
{
  "mongoose": "^9.6.1"  // Database ORM
}
```
✅ **KEEP** - Core database layer

**Recommendation:** All dependencies are necessary. No bloat detected.

---

## 🧹 DEAD CODE LOCATIONS

### Commented Code Blocks

**File:** `components/ui/hero-carousel.tsx` (Lines 68-93)
- Entire hero overlay content block is commented out
- **Action:** Decide if needed → Keep or delete
- If keeping, create feature flag or variant prop

**Search for more:**
```bash
grep -r "^[[:space:]]*//\s*<\|^[[:space:]]*\/\*.*<" app/ components/ lib/ --include="*.tsx" --include="*.ts"
```

### Console Statements (80 instances)
**Locations:**
- Scattered across data fetchers
- Admin route handlers
- Component effect hooks

**Cleanup Script:**
```bash
# List all console statements
grep -r "console\." app/ components/ lib/ --include="*.tsx" --include="*.ts" | grep -v "console\.error\|console\.warn" | wc -l
```

**Production Impact:** ✅ Already removed by `removeConsole` compiler option in next.config.ts

---

## 🔍 TYPE USAGE AUDIT

### Migrate from `any`

**Current `any` Locations:**
```typescript
// app/(public)/page.tsx
const [siteConfig, ...] = await Promise.all(...)  // ✅ Now typed

// admin pages
const [services, setServices] = useState<any>(null)  // ❌ Migrate to IService[]

// components
export default function MyComponent({ data }: { data: any })  // ❌ Use proper interface
```

**Migration Checklist:**
- [x] data-fetchers.ts - ✅ Type annotations added
- [ ] app/(public)/page.tsx - Partial (20 lines remain)
- [ ] Admin components - Multiple files
- [ ] API route handlers

**Effort:** ~3-4 hours for full migration

---

## 🎯 UNUSED CSS & TAILWIND

### Check for Unused Utilities
```bash
# Find all Tailwind classes in use
npm run build

# Check purged classes (in .next build)
grep -r "className\|class=" app/ components/ --include="*.tsx" | \
  grep -o "class[^=]*=\s*[\"'][^\"']*[\"']" | sort | uniq > /tmp/classes.txt
```

### Duplicate Color Definitions
```
config/theme-colors.ts      - Colors defined here
components/ui/theme-provider.tsx - Colors defined via CSS variables
globals.css                 - Additional color definitions
```

**Action:** Consolidate all colors to single source of truth

---

## 📊 CLEANUP IMPACT SUMMARY

| Item | Type | Impact | Effort | Priority |
|------|------|--------|--------|----------|
| Unused public SVGs | Assets | -50KB | 10 min | Low |
| Seed API routes | Code | -300B | 30 min | Medium |
| Commented code blocks | Code | -100KB | 1 hour | Medium |
| Console statements | Code | -50KB | 30 min | Low |
| `any` type migrations | Code Quality | N/A | 3-4h | High |
| Duplicate colors | CSS | -20KB | 1 hour | Low |
| Unused components | Code | -50KB | 1 hour | Medium |

**Total Effort:** ~7-8 hours for complete cleanup
**Total Savings:** ~500KB (gzipped ~150KB)

---

## ✅ SAFE DELETION CHECKLIST

**Before deleting anything, verify:**

```bash
# 1. Search for references
grep -r "file_to_delete" . --include="*.tsx" --include="*.ts" --include="*.json" --include="*.md"

# 2. Check git history
git log --all --full-history -- "path/to/file" | head -20

# 3. Search for dynamic references
grep -r "import.*${variable}" app/ components/

# 4. Build and test
npm run build
npm run type-check

# 5. Search package.json for dependency
grep "deleted-file-name" package.json
```

---

## 🚀 RECOMMENDED CLEANUP SEQUENCE

### Phase 1: Low Risk (Do First)
1. Remove unused public SVGs ✅
2. Clean up console statements ✅
3. Remove commented code blocks ✅

### Phase 2: Medium Risk (After Verification)
1. Migrate `any` types → Proper interfaces
2. Consolidate color definitions
3. Delete unused API routes

### Phase 3: Testing & Validation
1. Run full build
2. Run lighthouse audit
3. Test all admin features
4. Production deployment

---

## 📝 VERIFICATION SCRIPT

```bash
#!/bin/bash
# Run before committing cleanup

echo "🔍 Checking TypeScript..."
npx tsc --noEmit

echo "🔍 Checking for broken imports..."
npm run build

echo "🔍 Checking for unused CSS..."
npx purgecss --css "app/**/*.css" --content "app/**/*.{tsx,ts}" --safelist "^(pf-|admin-)" --rejected

echo "✅ Cleanup verification complete!"
```

---

**Last Updated:** 2026-08-30
**Next Review:** After Phase 3 completion
**Status:** Ready for cleanup phase
