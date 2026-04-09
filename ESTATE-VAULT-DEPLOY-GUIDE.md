# Estate Vault Pro — Non-Technical Deployment Playbook

## How to ship a real product without writing code yourself

This guide assumes you have zero engineering background. Every step is written in plain English. When you need to talk to Claude Code, I've written the exact prompts. When you need to click buttons in a dashboard, I've told you which ones.

---

## What You're Building

A web app where users can:
- Create an account and log in
- Upload and categorize estate planning documents
- See a dashboard of their estate plan status
- Get alerts when documents need review
- Share read-only access with family or attorneys

## What You'll Use

| Tool | What It Does | Cost |
|------|-------------|------|
| **GitHub** | Stores your code (like a filing cabinet for the project) | Free |
| **Claude Code** | Writes and manages all the code for you | Requires Claude Pro/Max subscription |
| **Supabase** | Your database + user accounts + file storage (all visual dashboard) | Free tier is generous |
| **Vercel** | Hosts your app and makes it live on the internet | Free tier works for launch |
| **Namecheap or Google Domains** | Your custom domain (estatevault.com, etc.) | ~$12/year |

**Total cost to launch: $0-30/month** (before custom domain)

---

## PHASE 0: Set Up Your Accounts (30 minutes)

Do all of this before touching Claude Code.

### Step 1: GitHub Account
- Go to **github.com** and create a free account
- You don't need to understand Git — Claude Code handles it all
- Pick a username that's professional (your name or your company)

### Step 2: Supabase Account
- Go to **supabase.com** and sign up (use your GitHub account to sign in — one click)
- Click **"New Project"**
- Name it `estate-vault`
- Set a strong database password — **save this password somewhere safe, you'll need it**
- Choose the region closest to you (East US if you're in Ohio)
- Wait 2 minutes for it to provision
- Once it's ready, go to **Settings → API** and keep this tab open — you'll need the `URL` and `anon key` soon

### Step 3: Vercel Account
- Go to **vercel.com** and sign up with your GitHub account
- That's it for now — you'll connect it to your project later

### Step 4: Get Your Anthropic API Key (for AI document parsing)
- Go to **console.anthropic.com**
- Create an account and add a payment method
- Go to **API Keys** and create a new key
- Save it somewhere safe — starts with `sk-ant-`
- You can skip this step initially and add AI features later

### Step 5: Install Claude Code
- Open your computer's Terminal (Mac: search "Terminal" in Spotlight) or Command Prompt (Windows)
- If you don't have Node.js, go to **nodejs.org** and download the LTS version, install it
- Then in your terminal, type:
```
npm install -g @anthropic-ai/claude-code
```
- Launch it by typing:
```
claude
```

---

## PHASE 1: Scaffold the Project (1-2 hours)

This is where Claude Code does the heavy lifting.

### Step 6: Create the Project

Open your terminal. Navigate to where you want the project to live (your Desktop is fine to start):

```
cd ~/Desktop
```

Launch Claude Code:

```
claude
```

Then give it this prompt — copy and paste the entire thing:

```
Create a new Next.js project called "estate-vault" with TypeScript and Tailwind CSS. 

Set it up with:
- Next.js App Router
- Supabase for auth and database (install @supabase/supabase-js and @supabase/ssr)
- shadcn/ui for components (initialize it and add: button, input, select, textarea, dialog, card, badge, avatar, separator, tabs, dropdown-menu, scroll-area)

Create a .env.local file with placeholder values for:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY

After creating the project, initialize a git repository and make the first commit.
```

Claude Code will run for several minutes, installing everything. Let it finish.

### Step 7: Add Your Supabase Keys

Tell Claude Code:

```
Open the .env.local file and I'll give you my Supabase credentials to fill in.

My Supabase URL is: [paste your URL from the Supabase dashboard]
My Supabase anon key is: [paste your anon key from the Supabase dashboard]
```

### Step 8: Set Up the Database

Tell Claude Code:

```
Connect to my Supabase project and create the database tables for an estate planning document vault app. I need these tables:

1. profiles - extends Supabase auth, stores user name, email, phone, state
2. documents - name, category, file_type, file_path, status (current/review/expired/draft), notes, attorney name, firm, page count, file size, dates
3. provisions - key provisions linked to documents (text, sort order)
4. beneficiaries - people named in documents (name, relationship)
5. document_beneficiaries - links documents to beneficiaries (designation, percentage)

Set up Row Level Security so users can only see their own data.
Create a Supabase Storage bucket called "documents" that's private.

Generate a SQL migration file and run it against my Supabase project.
```

If Claude Code asks for your Supabase service role key, give it the one from **Settings → API → service_role key** (the secret one, not the anon key).

### Step 9: Build the Auth Flow

```
Build the authentication flow:

1. A login page at /login with email and password
2. A signup page at /signup with full name, email, password
3. A forgot password page
4. Middleware that redirects unauthenticated users to /login
5. After login, redirect to /dashboard

Use Supabase Auth with email/password. Style everything with the dark theme I'll describe:

Background: #0C0B0A
Card backgrounds: #161514  
Borders: #2A2825
Gold accent: #C9A84C
Text: #F0ECE2
Muted text: #9C9585

Use Cormorant Garamond for headings, Outfit for body text (both from Google Fonts).
```

### Step 10: Build the App Shell

```
Create the main app layout with:

1. A sidebar on the left with navigation links:
   - Dashboard (icon: ◈)
   - Documents (icon: ◇)
   - Timeline (icon: ◆)
   - Checklist (icon: ☐)
   - Settings (icon: ⚙)

2. The sidebar should show "Estate Vault" with a gold ⚜️ logo at the top
3. Show the logged-in user's initials and name at the bottom of the sidebar
4. The sidebar should be collapsible
5. A sticky header showing the current page title and an "+ Add Document" button
6. Use the same dark theme colors from before

The sidebar should highlight the active page with a gold left border and gold icon color.
```

### Step 11: Build the Document Management Pages

This is the big one. Give Claude Code this prompt:

```
Build the document management system. Here are the 15 estate planning categories:

wills, trusts, poa_financial, poa_healthcare, advance_directive, insurance, deeds, beneficiary, business, tax, digital_assets, letters, guardianship, funeral, other

Each with a label, icon emoji, and description (I can provide these if needed).

Build these features:

1. DOCUMENTS PAGE (/documents):
   - Grid view showing document cards with: category icon, name, status badge, notes preview, file type chip, page count, date
   - List/table view as alternative
   - Search bar that filters by name, notes, attorney
   - Sort by: newest, name, status
   - Category filter pills at the top
   - Each card is clickable to open detail view

2. ADD DOCUMENT MODAL:
   - Triggered by "+ Add Document" button
   - File upload drop zone (uploads to Supabase Storage)
   - Fields: document name, category dropdown, file type, attorney name, firm, beneficiaries (comma separated), key provisions (one per line), notes
   - Save creates the document record and uploads the file

3. DOCUMENT DETAIL PAGE (/documents/[id]):
   - Full document metadata
   - Status badge with buttons to change status
   - Key provisions list with gold diamond bullets
   - Beneficiaries with avatar initials
   - Editable notes field
   - Document preview area (placeholder for now, we'll add PDF rendering later)
   - Delete button with confirmation
   - Attorney and firm info

4. Status types: current (green), review (amber), expired (red), draft (blue)

All data should read/write from Supabase. Use the dark gold theme.
```

### Step 12: Build the Dashboard

```
Build the dashboard page (/dashboard) with:

1. Stats cards in a row:
   - Total Documents (gold accent)
   - Current & Valid (green, show percentage)
   - Needs Review (amber if >0, green if 0)
   - Coverage (blue, show X/15 categories)

2. Alert banner if any documents need review:
   - Amber background, warning icon
   - "X documents need review" with a "Review Now" button that goes to documents page sorted by status

3. Two-column section:
   - Left: Named Beneficiaries list with initials avatars and doc count
   - Right: Legal Team list with attorney names, firms, doc count

4. Recent Activity section:
   - Last 5 modified documents in a list
   - Each row shows icon, name, modified date, status badge
   - Clickable to go to document detail

All data from Supabase. Dark gold theme.
```

### Step 13: Build Checklist and Timeline

```
Build two more pages:

CHECKLIST PAGE (/checklist):
- Progress bar showing X/15 categories covered (green to gold gradient)
- Grid of all 15 categories, each showing:
  - Checkmark icon (green) if user has documents in that category
  - Category icon if not
  - Category name and description
  - "X documents on file" count if they have docs
  - "+ Add" button if they don't (opens add document modal with category pre-selected)

TIMELINE PAGE (/timeline):
- Vertical timeline with a gold-to-dark gradient line on the left
- Each document as a node, sorted by last modified date (newest first)
- Color-coded dots matching document status
- Each node shows: category icon, document name, status badge, date, page count, file type, notes
- Clickable to go to document detail
```

### Step 14: Build Settings

```
Build the settings page (/settings) with:

1. Vault Owner section:
   - Editable fields: full name, email, phone, state, county
   - Auto-saves to the profiles table

2. Primary Attorney section:
   - Editable fields: attorney name, firm, phone, email

3. Sharing & Access section:
   - List of people with access, showing: initials avatar, name, role, access level
   - Access levels color-coded: Full (green), Read Only (blue), Emergency (amber)
   - (Invite functionality can be a placeholder button for now)

4. Danger Zone:
   - Red background section
   - "Delete Account" button (with confirmation dialog)
```

---

## PHASE 2: Deploy to the Internet (30 minutes)

### Step 15: Push to GitHub

Tell Claude Code:

```
Create a new GitHub repository called "estate-vault" and push all the code to it. Make it a private repository.
```

Claude Code will either do this automatically or walk you through connecting to GitHub. Follow its instructions.

### Step 16: Deploy on Vercel

- Go to **vercel.com/dashboard**
- Click **"Add New → Project"**
- It will show your GitHub repositories — select **estate-vault**
- Vercel auto-detects it's a Next.js project
- Before deploying, click **"Environment Variables"** and add:
  - `NEXT_PUBLIC_SUPABASE_URL` → your Supabase URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → your anon key
  - `SUPABASE_SERVICE_ROLE_KEY` → your service role key
- Click **"Deploy"**
- Wait 2-3 minutes
- Vercel gives you a URL like `estate-vault-abc123.vercel.app` — **your app is live**

### Step 17: Connect a Custom Domain (Optional)

- Buy a domain on **Namecheap** or **Google Domains** (e.g., `estatevault.app`)
- In Vercel dashboard, go to your project → **Settings → Domains**
- Add your domain and follow the DNS instructions (Vercel tells you exactly what to set)
- SSL certificate is automatic — your site will be `https://` within minutes

---

## PHASE 3: Configure Supabase Auth for Production

### Step 18: Set Up Email Confirmation

- In Supabase dashboard, go to **Authentication → Providers**
- Make sure Email is enabled
- Go to **Authentication → URL Configuration**
- Set your **Site URL** to your Vercel domain (e.g., `https://estatevault.app`)
- Add your Vercel URL to **Redirect URLs** as well

### Step 19: Customize Auth Emails (Optional)

- In Supabase → **Authentication → Email Templates**
- Customize the confirmation, password reset, and magic link emails
- Add your branding / Estate Vault name

---

## PHASE 4: Iterate and Improve

Once the base is live, you can keep talking to Claude Code to add features. Here are prompts for common next steps:

### Add PDF Preview
```
Add inline PDF preview to the document detail page. When a user clicks on a PDF document, render the PDF in the browser using react-pdf. Show page navigation controls. For DOCX files, extract and display the text content using mammoth.js.
```

### Add AI Document Parsing
```
Add an "AI Parse" button to the document detail page. When clicked, it should:
1. Download the document from Supabase Storage
2. Extract text (pdf-parse for PDFs, mammoth for DOCX)
3. Send the text to the Anthropic Claude API (claude-sonnet-4-20250514)
4. Ask Claude to extract: key provisions, beneficiaries, important dates, attorney info, and a summary
5. Save the extracted provisions and beneficiaries to the database
6. Show a loading spinner while processing

My Anthropic API key is: [your key]
```

### Add Review Reminders
```
Add automatic review flagging: any document that hasn't been reviewed in 12 months should automatically get its status set to "review". Run this check when the user loads their dashboard. Also add a "Mark as Reviewed" button on documents that resets the last_reviewed date to today and sets status back to "current".
```

### Add Email Sharing
```
Add the ability to share the vault with other people:
1. In settings, add an "Invite" button that takes an email, name, and access level
2. Store the share in the vault_shares table
3. Send an email invite using Resend (API key: [your key])
4. Create a read-only shared view at /shared/[token] that shows the vault without edit capabilities
```

---

## Ongoing Maintenance

### When Something Breaks
Open Claude Code in your project folder and describe the problem:
```
When I try to log in, I get a blank white screen. The URL changes to /dashboard but nothing renders. Can you check what's wrong and fix it?
```

### When You Want to Update
Push changes the same way every time:
```
Push these changes to GitHub with the message "added PDF preview feature"
```
Vercel auto-deploys from GitHub — your live site updates in 2-3 minutes.

### Monitoring
- **Vercel Dashboard** → shows deployment status, errors, traffic
- **Supabase Dashboard** → shows database usage, auth users, storage usage
- Check both weekly

---

## Checklist: What "Done" Looks Like

After completing Phases 0-2, you should have:

- [ ] A live URL anyone can visit
- [ ] User signup and login working
- [ ] Ability to add, edit, and delete documents
- [ ] File upload storing files in Supabase
- [ ] Dashboard showing stats, alerts, and recent activity
- [ ] Checklist showing estate plan completeness
- [ ] Timeline of all document activity
- [ ] Settings page with owner and attorney info
- [ ] Mobile-responsive (works on phone)
- [ ] All data persists between sessions (real database)

That's your MVP. Show it to people. Get feedback. Then decide what to build next.

---

## Estimated Timeline

| Phase | Time | What You Get |
|-------|------|-------------|
| Phase 0: Accounts | 30 min | All tools set up |
| Phase 1: Build | 4-8 hours spread across a few days | Working app locally |
| Phase 2: Deploy | 30 min | Live on the internet |
| Phase 3: Auth config | 15 min | Production-ready login |
| Phase 4: Iterate | Ongoing | Features as needed |

**Total to first deploy: ~1 weekend**

You'll hit snags. Things will error out. That's normal. Describe the error to Claude Code and it will fix it. The key is persistence, not technical skill.
