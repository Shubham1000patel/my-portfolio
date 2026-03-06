# Shubham Patel — Professional Portfolio v3.0

Award-winning Python Backend Developer portfolio website with modern dark/light UI,
interactive animations, GitHub integration, blog system, and admin dashboard.

---

## 🚀 Live Preview
- **Local Dev**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin (password: `shubham@admin2025`)

---

## ✅ Features

### Public Site
| Feature | Details |
|---------|---------|
| **Hero Section** | Particle canvas, animated typewriter, floating code window |
| **Dark / Light Mode** | System-aware, persisted in localStorage |
| **Custom Cursor** | Smooth follower with hover effects (desktop) |
| **Animated Skill Bars** | IntersectionObserver-triggered with counter |
| **Work Experience** | Timeline with achievements and tech tags |
| **Projects Showcase** | DB-driven cards with category filter (All/Professional/Personal/College) |
| **GitHub Integration** | Live profile + repos via `/api/github` proxy |
| **Blog Section** | Full posts from DB, read in modal, view counter |
| **Contact Form** | Validation, DB storage, JSON API |
| **Resume Download** | Direct link to PDF |
| **SEO Optimized** | Meta tags, OG tags, Twitter card |
| **Responsive** | Mobile-first, hamburger menu |
| **Scroll Animations** | Lightweight AOS (custom, no library) |
| **Loader** | Branded loading screen |

### Admin Dashboard (`/admin`)
| Tab | Features |
|-----|---------|
| **Overview** | Stats: messages, projects, blog posts |
| **Messages** | All contact form submissions, mark as read |
| **Projects** | Create, edit, delete projects |
| **Blog** | Create, edit, publish/unpublish posts |

---

## 🌐 API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/contact` | Submit contact form |
| `GET` | `/api/projects` | List all projects |
| `GET` | `/api/blog` | List published posts |
| `GET` | `/api/blog/:slug` | Single post + view increment |
| `GET` | `/api/github` | GitHub profile & repos |
| `GET` | `/api/admin/contacts` | All messages (auth) |
| `PUT` | `/api/admin/contacts/:id/read` | Mark message read (auth) |
| `POST` | `/api/admin/projects` | Create project (auth) |
| `PUT` | `/api/admin/projects/:id` | Update project (auth) |
| `DELETE` | `/api/admin/projects/:id` | Delete project (auth) |
| `POST` | `/api/admin/blog` | Create blog post (auth) |
| `PUT` | `/api/admin/blog/:id` | Update blog post (auth) |
| `DELETE` | `/api/admin/blog/:id` | Delete post (auth) |

---

## 🗄️ Database Schema (Cloudflare D1 / SQLite)

```sql
-- Contact form submissions
contacts: id, name, email, subject, message, is_read, created_at

-- Portfolio projects
projects: id, title, description, tech_stack (JSON), github_url, live_url,
          image_url, category, featured, sort_order, created_at

-- Blog posts
blog_posts: id, title, slug, excerpt, content, tags (JSON),
            cover_image, published, views, created_at, updated_at
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Cloudflare Workers (Edge) |
| Framework | Hono v4 (TypeScript) |
| Database | Cloudflare D1 (SQLite) |
| Fonts | Inter + JetBrains Mono (Google Fonts) |
| Icons | Font Awesome 6.5 |
| Build | Vite + @hono/vite-cloudflare-pages |
| Process Manager | PM2 (local dev) |

---

## ▶️ Running Locally

```bash
# 1. Install dependencies
cd webapp && npm install

# 2. Apply DB schema + seed data
npx wrangler d1 execute shubham-portfolio-db --local \
  --file=./migrations/0001_initial_schema.sql

# 3. Build
npm run build

# 4. Start with PM2
pm2 start ecosystem.config.cjs

# 5. Open in browser
open http://localhost:3000
```

---

## 📁 Project Structure

```
webapp/
├── src/
│   └── index.tsx          # Hono backend: API routes + HTML templates
├── public/
│   └── static/
│       ├── styles.css     # Master stylesheet (44KB, all themes)
│       ├── app.js         # Frontend logic (30KB)
│       ├── admin.css      # Admin dashboard styles
│       └── admin.js       # Admin dashboard logic
├── migrations/
│   └── 0001_initial_schema.sql  # DB schema + seed data
├── dist/                  # Build output (auto-generated)
├── ecosystem.config.cjs   # PM2 configuration
├── wrangler.jsonc         # Cloudflare config
├── vite.config.ts         # Build config
└── package.json
```

---

## 🚢 Deploy to Cloudflare Pages

```bash
# 1. Create a real D1 database on Cloudflare
npx wrangler d1 create shubham-portfolio-db
# Copy the database_id into wrangler.jsonc

# 2. Apply migrations to production
npx wrangler d1 migrations apply shubham-portfolio-db

# 3. Deploy
npm run deploy:prod
```

---

## 📝 Contact
- **Email**: patelshubham1000@gmail.com
- **GitHub**: https://github.com/Shubham1000patel
- **Phone**: +91 9669004503

---

*Last updated: March 2026 | Built with Hono + TypeScript on Cloudflare Workers*
