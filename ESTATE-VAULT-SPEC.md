# Estate Vault Pro — Project Specification & Build Guide

## For Claude Code: Read this entire document before scaffolding. This is the complete product spec.

---

## 1. Product Overview

**Estate Vault Pro** is a digital estate planning document management application. It lets individuals (and eventually their attorneys, executors, and family members) organize, track, and manage all estate planning documents in a single secure interface.

**Target users:** Individuals with estate plans, estate planning attorneys, financial advisors, family offices.

**Core value proposition:** Most people have estate documents scattered across attorney offices, filing cabinets, email attachments, and cloud drives. Estate Vault gives them one organized, always-current view with smart alerts when something needs attention.

**Revenue model (future):** SaaS subscription — Free tier (5 docs), Pro ($9.99/mo, unlimited), Family ($19.99/mo, sharing + multiple vaults), Advisor ($49.99/mo, manage client vaults).

---

## 2. Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | **Next.js 14+ (App Router)** | SSR, API routes, file-based routing, Vercel deploy |
| Language | **TypeScript** | Type safety for complex document/beneficiary models |
| Styling | **Tailwind CSS** | Utility-first, matches our dark theme token system |
| UI Components | **shadcn/ui** | Accessible, composable, Tailwind-native |
| Database | **Supabase (Postgres + Auth + Storage)** | Auth, RLS, file storage, realtime — all in one |
| File Storage | **Supabase Storage** | Encrypted at rest, signed URLs for secure access |
| PDF Rendering | **react-pdf (@react-pdf/renderer)** or **pdf.js** | Inline document preview |
| DOCX Parsing | **mammoth.js** | Extract text/HTML from Word documents |
| AI Integration | **Anthropic Claude API** | Document parsing, provision extraction, smart summaries |
| Deployment | **Vercel** | Zero-config Next.js deploy, edge functions |
| Email | **Resend** | Transactional emails for sharing invites, review reminders |

---

## 3. Project Structure

```
estate-vault/
├── app/
│   ├── layout.tsx                  # Root layout, fonts, providers
│   ├── page.tsx                    # Landing/marketing page
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── forgot-password/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx              # App shell: sidebar + header
│   │   ├── dashboard/page.tsx
│   │   ├── documents/
│   │   │   ├── page.tsx            # Document list (grid/list views)
│   │   │   └── [id]/page.tsx       # Document detail view
│   │   ├── timeline/page.tsx
│   │   ├── checklist/page.tsx
│   │   ├── settings/
│   │   │   ├── page.tsx            # Profile & attorney info
│   │   │   ├── sharing/page.tsx    # Access control
│   │   │   └── reminders/page.tsx  # Review schedule
│   │   └── shared/                 # Read-only shared vault view
│   │       └── [token]/page.tsx
│   └── api/
│       ├── documents/
│       │   ├── route.ts            # CRUD
│       │   ├── [id]/route.ts
│       │   └── [id]/parse/route.ts # AI document parsing
│       ├── upload/route.ts         # File upload to Supabase Storage
│       ├── share/route.ts          # Generate/manage share links
│       └── reminders/route.ts      # Reminder scheduling
├── components/
│   ├── ui/                         # shadcn components
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── MobileNav.tsx
│   ├── documents/
│   │   ├── DocumentCard.tsx
│   │   ├── DocumentRow.tsx
│   │   ├── DocumentDetail.tsx
│   │   ├── DocumentPreview.tsx     # PDF/DOCX inline viewer
│   │   ├── UploadModal.tsx
│   │   ├── CategoryFilter.tsx
│   │   └── StatusBadge.tsx
│   ├── dashboard/
│   │   ├── StatsCards.tsx
│   │   ├── AlertBanner.tsx
│   │   ├── BeneficiaryList.tsx
│   │   ├── LegalTeamList.tsx
│   │   └── RecentActivity.tsx
│   ├── checklist/
│   │   ├── ProgressBar.tsx
│   │   └── CategoryChecklist.tsx
│   └── shared/
│       ├── Badge.tsx
│       ├── FileChip.tsx
│       ├── Modal.tsx
│       └── EmptyState.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser client
│   │   ├── server.ts               # Server client
│   │   └── middleware.ts            # Auth middleware
│   ├── ai/
│   │   └── parse-document.ts       # Claude API integration
│   ├── utils/
│   │   ├── dates.ts
│   │   ├── format.ts
│   │   └── categories.ts           # Category definitions
│   └── types/
│       ├── document.ts
│       ├── user.ts
│       └── sharing.ts
├── hooks/
│   ├── useDocuments.ts
│   ├── useSettings.ts
│   ├── useUpload.ts
│   └── useSharing.ts
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_rls_policies.sql
│       └── 003_storage_buckets.sql
├── public/
│   └── og-image.png
├── .env.local.example
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

---

## 4. Database Schema

### Tables

```sql
-- Users (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  date_of_birth DATE,
  state TEXT,
  county TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attorney / advisor info
CREATE TABLE attorneys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  firm TEXT,
  phone TEXT,
  email TEXT,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Documents (metadata — files stored in Supabase Storage)
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,           -- e.g. 'trusts', 'wills', 'poa_financial'
  file_type TEXT NOT NULL,          -- 'pdf', 'docx', 'xlsx', 'img'
  file_path TEXT,                   -- Supabase Storage path
  file_size TEXT,
  page_count INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'current',  -- 'current', 'review', 'expired', 'draft'
  notes TEXT DEFAULT '',
  attorney_id UUID REFERENCES attorneys(id),
  firm TEXT,
  date_added DATE DEFAULT CURRENT_DATE,
  last_modified DATE DEFAULT CURRENT_DATE,
  last_reviewed DATE,
  review_due DATE,                  -- When next review is needed
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Key provisions extracted from documents
CREATE TABLE provisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  ai_extracted BOOLEAN DEFAULT false  -- Whether AI parsed this
);

-- Beneficiaries
CREATE TABLE beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT,                -- 'spouse', 'child', 'sibling', 'trust', 'other'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Many-to-many: documents <-> beneficiaries
CREATE TABLE document_beneficiaries (
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  beneficiary_id UUID REFERENCES beneficiaries(id) ON DELETE CASCADE,
  designation TEXT,                 -- 'primary', 'contingent', 'per stirpes'
  percentage NUMERIC(5,2),
  PRIMARY KEY (document_id, beneficiary_id)
);

-- Sharing / access control
CREATE TABLE vault_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shared_with_email TEXT NOT NULL,
  shared_with_name TEXT,
  role TEXT NOT NULL,               -- 'full', 'read_only', 'emergency'
  access_token TEXT UNIQUE,         -- For emergency access links
  emergency_delay_hours INTEGER DEFAULT 48,  -- Time before emergency access activates
  emergency_requested_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Review reminders
CREATE TABLE reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  frequency TEXT NOT NULL,          -- 'annual', 'biannual', 'quarterly', 'custom'
  next_due DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activity log for timeline
CREATE TABLE activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  action TEXT NOT NULL,             -- 'created', 'updated', 'deleted', 'reviewed', 'shared', 'status_changed'
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Row Level Security (RLS)

```sql
-- Users can only access their own data
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own documents"
  ON documents FOR ALL
  USING (auth.uid() = user_id);

-- Shared access (read-only for shared users)
CREATE POLICY "Shared users can view documents"
  ON documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM vault_shares
      WHERE vault_shares.user_id = documents.user_id
        AND vault_shares.shared_with_email = auth.email()
        AND vault_shares.is_active = true
    )
  );

-- Apply similar policies to all tables
```

### Storage Buckets

```sql
-- Create secure document storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false);

-- Only authenticated users can access their own files
CREATE POLICY "Users can upload own documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
```

---

## 5. Design System

### Theme: Dark Luxury Fintech

The existing prototype uses a refined dark theme with warm gold accents. Port these tokens to Tailwind.

```typescript
// tailwind.config.ts - extend theme
const colors = {
  vault: {
    bg: '#0C0B0A',
    card: '#161514',
    elevated: '#1E1D1B',
    hover: '#252320',
    border: '#2A2825',
    'border-light': '#333028',
  },
  gold: {
    DEFAULT: '#C9A84C',
    light: '#E2C97E',
    dim: '#8B6914',
    text: '#D4B85C',
  },
  status: {
    green: '#5CB87A',
    amber: '#D4A03C',
    red: '#C75C5C',
    blue: '#5C8BC7',
  },
  text: {
    primary: '#F0ECE2',
    muted: '#9C9585',
    dim: '#6B6459',
  },
};
```

### Typography

```
Display: Cormorant Garamond (serif) — headings, page titles, large numbers
Body: Outfit (sans-serif) — UI text, labels, descriptions
Mono: IBM Plex Mono — metadata, dates, file sizes, code
```

Import via Google Fonts in `app/layout.tsx`.

### Component Patterns

- **Cards**: `bg-vault-card border border-vault-border rounded-2xl` with subtle top gradient line
- **Hover lift**: `transition-all duration-250 hover:-translate-y-0.5 hover:shadow-xl`
- **Gold accent lines**: 1px gradient `transparent → gold/30 → transparent` at top of cards
- **Status badges**: Colored background + border + dot indicator
- **Modals**: Backdrop blur, max-height 88vh, scroll internal, rounded-2xl

---

## 6. Document Categories

These are the 15 estate planning document categories. Store as a constant — they define the checklist and filtering system.

```typescript
export const CATEGORIES = [
  { id: 'wills', label: 'Last Will & Testament', icon: '📜', description: 'Final wishes for asset distribution' },
  { id: 'trusts', label: 'Trusts', icon: '🏛', description: 'Revocable, irrevocable, and special-purpose trusts' },
  { id: 'poa_financial', label: 'Financial Power of Attorney', icon: '⚖️', description: 'Authority to manage financial affairs' },
  { id: 'poa_healthcare', label: 'Healthcare Power of Attorney', icon: '🩺', description: 'Authority to make medical decisions' },
  { id: 'advance_directive', label: 'Advance Directives', icon: '📋', description: 'Living will and end-of-life preferences' },
  { id: 'insurance', label: 'Life Insurance', icon: '🛡', description: 'Term, whole life, and group policies' },
  { id: 'deeds', label: 'Deeds & Titles', icon: '🏠', description: 'Real estate, vehicle, and property titles' },
  { id: 'beneficiary', label: 'Beneficiary Designations', icon: '👥', description: 'IRA, 401(k), and account beneficiaries' },
  { id: 'business', label: 'Business Succession', icon: '🏢', description: 'Operating agreements, buy-sell, succession plans' },
  { id: 'tax', label: 'Tax & Financial Records', icon: '📊', description: 'Returns, statements, and gift tax filings' },
  { id: 'digital_assets', label: 'Digital Assets', icon: '🔐', description: 'Crypto wallets, online accounts, digital property' },
  { id: 'letters', label: 'Letters of Intent', icon: '✉️', description: 'Personal instructions and wishes not in will' },
  { id: 'guardianship', label: 'Guardianship Nominations', icon: '🧒', description: 'Minor children and dependent care' },
  { id: 'funeral', label: 'Funeral & Burial Wishes', icon: '🕊', description: 'Prepaid plans, preferences, and instructions' },
  { id: 'other', label: 'Other Documents', icon: '📁', description: 'Supporting documentation' },
] as const;
```

---

## 7. Core Features — Build Order

### Phase 1: Foundation (Week 1)

1. **Scaffold Next.js project** with TypeScript, Tailwind, shadcn/ui
2. **Set up Supabase** — create project, run migrations, configure auth
3. **Auth flow** — signup, login, forgot password (Supabase Auth + email)
4. **App shell** — sidebar navigation, header, responsive layout
5. **Profile settings** — vault owner info, primary attorney

### Phase 2: Document Management (Week 2)

6. **Document CRUD** — create, read, update, delete with Supabase
7. **File upload** — drag-and-drop to Supabase Storage, file type detection
8. **Document list** — grid and list views, search, sort, category filter pills
9. **Document detail** — metadata, provisions, beneficiaries, notes (editable), status changes
10. **Upload modal** — name, category, file type, attorney, beneficiaries, provisions, notes

### Phase 3: Intelligence (Week 3)

11. **Dashboard** — stats cards, alerts, beneficiary summary, legal team, recent activity
12. **Checklist** — 15-category progress tracker with completion percentage
13. **Timeline** — chronological activity log
14. **AI document parsing** — upload PDF/DOCX → Claude extracts provisions, beneficiaries, dates, attorney info
15. **Review alerts** — flag documents past review date, beneficiary mismatches

### Phase 4: Sharing & Polish (Week 4)

16. **Sharing system** — invite by email, permission tiers (full, read-only, emergency)
17. **Emergency access** — time-delayed unlock with owner notification
18. **Shared vault view** — read-only interface for shared users
19. **Email notifications** — Resend for share invites, review reminders, emergency access alerts
20. **Document preview** — inline PDF rendering (pdf.js), DOCX text extraction (mammoth)

### Phase 5: Launch Prep

21. **Landing page** — marketing page with pricing tiers
22. **Stripe integration** — subscription billing (Free / Pro / Family / Advisor)
23. **Mobile responsive** — full mobile experience
24. **SEO & meta** — OG images, structured data
25. **Analytics** — PostHog or Vercel Analytics

---

## 8. AI Document Parsing

This is the key differentiator. When a user uploads a PDF or DOCX, optionally run it through Claude to extract structured data.

### API Route: `/api/documents/[id]/parse`

```typescript
// lib/ai/parse-document.ts
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

export async function parseEstateDocument(text: string, category: string) {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    system: `You are an estate planning document analyzer. Extract structured information from the provided document text. Return ONLY valid JSON with no markdown formatting.`,
    messages: [{
      role: 'user',
      content: `Analyze this ${category} document and extract:
      
1. key_provisions: Array of important provisions, clauses, or terms (max 8)
2. beneficiaries: Array of { name, designation, percentage } objects
3. agents_or_trustees: Array of { name, role } objects (trustees, executors, agents, guardians)
4. important_dates: Array of { date, description } objects
5. attorney_info: { name, firm } if mentioned
6. summary: 2-3 sentence plain-English summary
7. review_flags: Array of potential issues to review (e.g. "Beneficiary designation may predate trust")

Document text:
${text}`
    }]
  });

  return JSON.parse(response.content[0].text);
}
```

### Text Extraction Pipeline

```typescript
// For PDFs: use pdf-parse
import pdf from 'pdf-parse';
const text = (await pdf(buffer)).text;

// For DOCX: use mammoth
import mammoth from 'mammoth';
const result = await mammoth.extractRawText({ buffer });
const text = result.value;
```

---

## 9. Sharing & Access Control Model

### Permission Tiers

| Tier | Can View Docs | Can View Notes | Can Download | Can Edit | Activation |
|------|:---:|:---:|:---:|:---:|:---|
| **Full Access** | ✅ | ✅ | ✅ | ❌ | Immediate |
| **Read Only** | ✅ | ✅ | ❌ | ❌ | Immediate |
| **Emergency Only** | ❌ | ❌ | ❌ | ❌ | 48hr delay after request (owner notified, can deny) |

### Emergency Access Flow

1. Emergency contact requests access via unique link
2. Vault owner receives email + in-app notification
3. 48-hour countdown begins
4. Owner can deny access at any time during countdown
5. If no denial after 48 hours, emergency contact gets read-only access
6. Access auto-expires after 30 days

---

## 10. Environment Variables

```env
# .env.local

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Anthropic (server-side only)
ANTHROPIC_API_KEY=sk-ant-...

# Resend (email)
RESEND_API_KEY=re_...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 11. Key Implementation Notes

### File Upload Flow
1. User selects file in modal → client gets presigned upload URL from API
2. File uploads directly to Supabase Storage (user_id/document_id/filename)
3. API creates document record in DB with file_path reference
4. Optional: trigger AI parsing in background

### Document Preview
- PDFs: Use `react-pdf` with pdf.js worker for inline rendering
- DOCX: Extract HTML with mammoth.js, render in sandboxed iframe
- Images: Direct `<img>` tag with signed URL
- Other: Show download button only

### Status Management
- `current` — Document is valid and up to date
- `review` — Needs attention (auto-flagged by age, or manually set)
- `expired` — Past expiration date or superseded
- `draft` — Not yet finalized/signed

Auto-flag logic: If a document hasn't been reviewed in 12+ months and is in a critical category (wills, trusts, POA, beneficiary), auto-set to `review`.

### Mobile Responsive
- Sidebar collapses to bottom nav on mobile
- Grid view becomes single column
- Modals become full-screen sheets
- Touch-friendly tap targets (min 44px)

---

## 12. Seed Data

Use the sample documents from the prototype for development and demo purposes. The prototype includes 12 documents across 10 categories with realistic provisions, beneficiaries, and notes for a fictional "Smith Family" estate plan. See the `INIT_DOCS` constant in the prototype source code.

---

## 13. Getting Started

```bash
# 1. Create the project
npx create-next-app@latest estate-vault --typescript --tailwind --app --src-dir=false

# 2. Install dependencies
npm install @supabase/supabase-js @supabase/ssr
npm install @anthropic-ai/sdk
npm install mammoth react-pdf
npm install resend
npx shadcn@latest init

# 3. Add shadcn components
npx shadcn@latest add button input select textarea badge dialog dropdown-menu
npx shadcn@latest add card tabs tooltip avatar separator scroll-area

# 4. Set up Supabase
npx supabase init
npx supabase db push  # Run migrations

# 5. Configure environment
cp .env.local.example .env.local
# Fill in your keys

# 6. Run dev server
npm run dev
```

---

## 14. Prototype Reference

The working prototype is available as `estate-vault.jsx` — a single-file React component with the complete UI, all 5 views (dashboard, documents, timeline, checklist, settings), document CRUD, status management, and persistent browser storage. Use it as the visual reference for every component and interaction pattern. The design, layout, and UX decisions in the prototype are final — the engineering task is to give them a proper backend.
