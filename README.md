# Shubham Patel – Portfolio Website

> **Live URL (Dev):** https://3000-izb8dprkzq26tfhfp94iq-5c13a017.sandbox.novita.ai

A modern, professional portfolio website for **Shubham Patel**, Python Backend Developer based in Indore, India.

---

## ✅ Completed Features

| Feature | Status |
|---|---|
| Responsive SPA (Single Page Application) | ✅ |
| Dark / Light mode toggle (persisted in localStorage) | ✅ |
| Loading splash screen with progress bar | ✅ |
| Hero section with typewriter animation | ✅ |
| Python code card visual in hero | ✅ |
| Floating animated badge elements | ✅ |
| About section with profile card + education timeline | ✅ |
| Skills section with animated progress bars (4 categories) | ✅ |
| Core concepts tag cloud | ✅ |
| Projects section with work experience card + 3 project cards | ✅ |
| Resume download button (links to PDF) | ✅ |
| Career timeline in Resume section | ✅ |
| Contact form with AJAX (no page reload) | ✅ |
| D1 SQLite database storing contact messages | ✅ |
| Input validation (client-side + server-side) | ✅ |
| Professional footer with quick links & tech stack | ✅ |
| Back-to-top button | ✅ |
| Scroll animations (AOS-style, custom implementation) | ✅ |
| SEO meta tags (title, description, Open Graph, Twitter Card) | ✅ |
| Mobile-first responsive layout | ✅ |
| Navbar active state tracking per section | ✅ |

---

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Main portfolio HTML page |
| `GET` | `/api/health` | Health check endpoint |
| `POST` | `/api/contact` | Submit contact form (saves to D1 DB) |
| `GET` | `/api/contact` | Retrieve all contact messages (admin) |
| `GET` | `/static/styles.css` | Main CSS stylesheet |
| `GET` | `/static/app.js` | Main JavaScript file |

### POST `/api/contact` – Request Body

```json
{
  "name": "string (required, max 100 chars)",
  "email": "string (valid email, required)",
  "subject": "string (required, max 200 chars)",
  "message": "string (required, max 5000 chars)"
}
```

### POST `/api/contact` – Response (Success)

```json
{
  "success": true,
  "message": "Thank you for reaching out! I'll get back to you within 24 hours."
}
```

---

## 🗃️ Data Architecture

### Storage: Cloudflare D1 (SQLite)
- **Binding name:** `DB`
- **Database name:** `shubham-portfolio-db`
- Used to persistently store contact form submissions

### Database Schema

```sql
CREATE TABLE contacts (
  id         INTEGER  PRIMARY KEY AUTOINCREMENT,
  name       TEXT     NOT NULL,
  email      TEXT     NOT NULL,
  subject    TEXT     NOT NULL,
  message    TEXT     NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend Framework** | [Hono](https://hono.dev/) (TypeScript) |
| **Runtime** | Cloudflare Workers (Edge) |
| **Database** | Cloudflare D1 (SQLite) |
| **Build Tool** | Vite + `@hono/vite-build` |
| **Frontend** | Vanilla HTML + CSS + JavaScript |
| **Icons** | Font Awesome 6 (CDN) |
| **Fonts** | Google Fonts (Inter + JetBrains Mono) |
| **Dev Server** | Wrangler Pages Dev |
| **Process Manager** | PM2 |

---

## 📁 Project Structure

```
webapp/
├── src/
│   ├── index.tsx           # Main Hono app (API routes + HTML)
│   └── renderer.tsx        # Template renderer
├── public/
│   └── static/
│       ├── styles.css      # All CSS (6+ sections, dark/light, responsive)
│       └── app.js          # All JS (12 features fully commented)
├── migrations/
│   └── 0001_initial_schema.sql   # D1 SQLite schema
├── dist/                   # Build output (auto-generated)
├── .wrangler/              # Local dev state (D1 SQLite)
├── ecosystem.config.cjs    # PM2 process config
├── wrangler.jsonc          # Cloudflare config (D1 binding)
├── package.json            # Scripts + dependencies
├── vite.config.ts          # Vite build config
└── tsconfig.json           # TypeScript config
```

---

## 🛠️ Running Locally

### Prerequisites
- Node.js 18+
- npm

### Steps

```bash
# 1. Install dependencies
cd /home/user/webapp
npm install

# 2. Build the project
npm run build

# 3. Apply D1 migrations
npm run db:migrate:local

# 4. Start dev server with PM2
pm2 start ecosystem.config.cjs

# 5. Open in browser
open http://localhost:3000

# View API health
curl http://localhost:3000/api/health

# View logs
pm2 logs webapp --nostream
```

---

## ☁️ Deployment to Cloudflare Pages

```bash
# 1. Create D1 database on Cloudflare
npx wrangler d1 create shubham-portfolio-db

# 2. Copy the database_id to wrangler.jsonc

# 3. Apply migrations to production
npm run db:migrate:prod

# 4. Deploy
npm run deploy:prod
```

---

## 📧 Contact Info in Website

| Channel | Value |
|---------|-------|
| Email | patelshubham1000@gmail.com |
| Phone | +91 9669004503 |
| GitHub | [Shubham1000patel](https://github.com/Shubham1000patel) |
| Location | Indore, Madhya Pradesh, India |

---

## 🔧 Next Steps / Potential Improvements

- [ ] Add LinkedIn profile URL when available
- [ ] Add more projects as they are completed
- [ ] Add Google Analytics for visitor tracking
- [ ] Add a blog section for technical articles
- [ ] Add contact email notification via Resend/SendGrid API
- [ ] Add certifications section when acquired
- [ ] Add project screenshots/demo videos

---

**Platform:** Cloudflare Pages | **Status:** ✅ Active | **Last Updated:** March 2025
