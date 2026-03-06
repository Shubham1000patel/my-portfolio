/**
 * ═══════════════════════════════════════════════════════════════
 *  SHUBHAM PATEL PORTFOLIO  –  Hono Backend  (src/index.tsx)
 *
 *  Routes:
 *    GET  /                 → Portfolio SPA
 *    GET  /blog/:slug       → Single blog post page
 *    GET  /admin            → Admin dashboard
 *
 *  API:
 *    POST /api/contact      → Save contact form message
 *    GET  /api/projects     → List all projects
 *    GET  /api/blog         → List published posts
 *    GET  /api/blog/:slug   → Single post (+ increment views)
 *    GET  /api/github       → GitHub profile & repos via GitHub API
 *    GET  /api/health       → Health-check
 *
 *  Admin API (password protected):
 *    GET    /api/admin/contacts          → All messages
 *    PUT    /api/admin/contacts/:id/read → Mark as read
 *    POST   /api/admin/projects          → Create project
 *    PUT    /api/admin/projects/:id      → Update project
 *    DELETE /api/admin/projects/:id      → Delete project
 *    POST   /api/admin/blog              → Create blog post
 *    PUT    /api/admin/blog/:id          → Update blog post
 *    DELETE /api/admin/blog/:id          → Delete blog post
 * ═══════════════════════════════════════════════════════════════
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

// ── Type Definitions ──────────────────────────────────────────
type Bindings = {
  DB: D1Database
  ADMIN_PASSWORD?: string   // Optional Cloudflare secret
}

const app = new Hono<{ Bindings: Bindings }>()

// ── Middleware ────────────────────────────────────────────────
app.use('/api/*', cors())
app.use('/static/*', serveStatic({ root: './' }))

// ── DB Helpers ────────────────────────────────────────────────
async function ensureTables(db: D1Database) {
  // Use individual statements (D1 exec can be fragile with multi-statement strings)
  const stmts = [
    `CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT NOT NULL,
      subject TEXT NOT NULL, message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL, description TEXT NOT NULL,
      tech_stack TEXT NOT NULL DEFAULT '[]',
      github_url TEXT, live_url TEXT, image_url TEXT,
      category TEXT NOT NULL DEFAULT 'personal',
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
      excerpt TEXT NOT NULL, content TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      cover_image TEXT, published INTEGER NOT NULL DEFAULT 0,
      views INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
  ]
  for (const sql of stmts) {
    await db.prepare(sql).run()
  }
}

// ── Admin Auth Middleware ─────────────────────────────────────
const adminAuth = async (c: any, next: any) => {
  const auth  = c.req.header('Authorization') || ''
  const token = auth.replace('Bearer ', '').trim()
  const pass  = c.env.ADMIN_PASSWORD || 'shubham@admin2025'
  if (token !== pass) {
    return c.json({ success: false, error: 'Unauthorized' }, 401)
  }
  await next()
}

// ════════════════════════════════════════════════════════════════
//  PUBLIC API ROUTES
// ════════════════════════════════════════════════════════════════

/** GET /api/health */
app.get('/api/health', (c) =>
  c.json({ status: 'ok', timestamp: new Date().toISOString(), message: 'Portfolio API running 🚀' })
)

/** POST /api/contact – save contact form */
app.post('/api/contact', async (c) => {
  try {
    await ensureTables(c.env.DB)
    const { name, email, subject, message } = await c.req.json()
    if (!name || !email || !subject || !message)
      return c.json({ success: false, error: 'All fields are required.' }, 400)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return c.json({ success: false, error: 'Invalid email address.' }, 400)
    await c.env.DB.prepare(
      'INSERT INTO contacts (name,email,subject,message) VALUES (?,?,?,?)'
    ).bind(name.trim(), email.trim(), subject.trim(), message.trim()).run()
    return c.json({ success: true, message: "Message received! I'll reply within 24 hours. 🙌" })
  } catch (e) {
    console.error(e)
    return c.json({ success: false, error: 'Server error. Please try again.' }, 500)
  }
})

/** GET /api/projects */
app.get('/api/projects', async (c) => {
  try {
    await ensureTables(c.env.DB)
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM projects ORDER BY featured DESC, sort_order ASC, created_at DESC'
    ).all()
    const projects = results.map((r: any) => ({
      ...r,
      tech_stack: JSON.parse(r.tech_stack || '[]'),
      live_url:   r.live_url   === 'null' ? null : r.live_url,
      github_url: r.github_url === 'null' ? null : r.github_url,
      image_url:  r.image_url  === 'null' ? null : r.image_url,
    }))
    return c.json({ success: true, data: projects })
  } catch (e: any) {
    console.error('projects error:', e?.message || e)
    return c.json({ success: false, error: 'Failed to load projects.' }, 500)
  }
})

/** GET /api/blog */
app.get('/api/blog', async (c) => {
  try {
    await ensureTables(c.env.DB)
    const { results } = await c.env.DB.prepare(
      'SELECT id,title,slug,excerpt,tags,cover_image,views,created_at FROM blog_posts WHERE published=1 ORDER BY created_at DESC'
    ).all()
    const posts = results.map((r: any) => ({
      ...r, tags: JSON.parse(r.tags || '[]')
    }))
    return c.json({ success: true, data: posts })
  } catch (e: any) {
    console.error('blog error:', e?.message || e)
    return c.json({ success: false, error: 'Failed to load posts.' }, 500)
  }
})

/** GET /api/blog/:slug */
app.get('/api/blog/:slug', async (c) => {
  try {
    await ensureTables(c.env.DB)
    const slug = c.req.param('slug')
    const post = await c.env.DB.prepare(
      'SELECT * FROM blog_posts WHERE slug=? AND published=1'
    ).bind(slug).first()
    if (!post) return c.json({ success: false, error: 'Post not found.' }, 404)
    await c.env.DB.prepare('UPDATE blog_posts SET views=views+1 WHERE slug=?').bind(slug).run()
    return c.json({ success: true, data: { ...post, tags: JSON.parse((post as any).tags || '[]') } })
  } catch (e) {
    return c.json({ success: false, error: 'Failed to load post.' }, 500)
  }
})

/** GET /api/github – proxy to avoid CORS / rate limit on frontend */
app.get('/api/github', async (c) => {
  try {
    const username = 'Shubham1000patel'
    const headers: HeadersInit = { 'User-Agent': 'portfolio-app', 'Accept': 'application/vnd.github.v3+json' }
    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, { headers }),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=6`, { headers })
    ])
    const profile: any = await profileRes.json()
    const repos: any[]  = await reposRes.json()
    if (profile.message === 'Not Found') throw new Error('GitHub user not found')
    const cleanRepos = Array.isArray(repos)
      ? repos.filter(r => !r.fork).slice(0, 6).map(r => ({
          id: r.id, name: r.name, description: r.description,
          url: r.html_url, stars: r.stargazers_count, forks: r.forks_count,
          language: r.language, updated_at: r.updated_at,
          topics: r.topics || []
        }))
      : []
    return c.json({
      success: true,
      data: {
        login: profile.login, name: profile.name, bio: profile.bio,
        avatar_url: profile.avatar_url, html_url: profile.html_url,
        public_repos: profile.public_repos, followers: profile.followers,
        following: profile.following, repos: cleanRepos
      }
    })
  } catch (e) {
    return c.json({ success: false, error: 'GitHub API unavailable.', data: null }, 200)
  }
})

// ════════════════════════════════════════════════════════════════
//  ADMIN API ROUTES  (protected)
// ════════════════════════════════════════════════════════════════

/** GET /api/admin/contacts */
app.get('/api/admin/contacts', adminAuth, async (c) => {
  await ensureTables(c.env.DB)
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM contacts ORDER BY created_at DESC'
  ).all()
  return c.json({ success: true, data: results })
})

/** PUT /api/admin/contacts/:id/read */
app.put('/api/admin/contacts/:id/read', adminAuth, async (c) => {
  await ensureTables(c.env.DB)
  const id = c.req.param('id')
  await c.env.DB.prepare('UPDATE contacts SET is_read=1 WHERE id=?').bind(id).run()
  return c.json({ success: true })
})

/** POST /api/admin/projects */
app.post('/api/admin/projects', adminAuth, async (c) => {
  try {
    await ensureTables(c.env.DB)
    const b = await c.req.json()
    const result = await c.env.DB.prepare(
      `INSERT INTO projects (title,description,tech_stack,github_url,live_url,image_url,category,featured,sort_order)
       VALUES (?,?,?,?,?,?,?,?,?)`
    ).bind(
      b.title, b.description,
      JSON.stringify(b.tech_stack || []),
      b.github_url || null, b.live_url || null, b.image_url || null,
      b.category || 'personal', b.featured ? 1 : 0, b.sort_order || 0
    ).run()
    return c.json({ success: true, id: result.meta.last_row_id })
  } catch (e) {
    return c.json({ success: false, error: 'Failed to create project.' }, 500)
  }
})

/** PUT /api/admin/projects/:id */
app.put('/api/admin/projects/:id', adminAuth, async (c) => {
  try {
    await ensureTables(c.env.DB)
    const id = c.req.param('id')
    const b = await c.req.json()
    await c.env.DB.prepare(
      `UPDATE projects SET title=?,description=?,tech_stack=?,github_url=?,live_url=?,
       image_url=?,category=?,featured=?,sort_order=? WHERE id=?`
    ).bind(
      b.title, b.description,
      JSON.stringify(b.tech_stack || []),
      b.github_url || null, b.live_url || null, b.image_url || null,
      b.category || 'personal', b.featured ? 1 : 0, b.sort_order || 0, id
    ).run()
    return c.json({ success: true })
  } catch (e) {
    return c.json({ success: false, error: 'Failed to update project.' }, 500)
  }
})

/** DELETE /api/admin/projects/:id */
app.delete('/api/admin/projects/:id', adminAuth, async (c) => {
  await ensureTables(c.env.DB)
  await c.env.DB.prepare('DELETE FROM projects WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ success: true })
})

/** POST /api/admin/blog */
app.post('/api/admin/blog', adminAuth, async (c) => {
  try {
    await ensureTables(c.env.DB)
    const b = await c.req.json()
    const slug = b.slug || b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const result = await c.env.DB.prepare(
      `INSERT INTO blog_posts (title,slug,excerpt,content,tags,cover_image,published)
       VALUES (?,?,?,?,?,?,?)`
    ).bind(
      b.title, slug, b.excerpt, b.content,
      JSON.stringify(b.tags || []),
      b.cover_image || null, b.published ? 1 : 0
    ).run()
    return c.json({ success: true, id: result.meta.last_row_id, slug })
  } catch (e: any) {
    return c.json({ success: false, error: e.message || 'Failed to create post.' }, 500)
  }
})

/** PUT /api/admin/blog/:id */
app.put('/api/admin/blog/:id', adminAuth, async (c) => {
  try {
    await ensureTables(c.env.DB)
    const id = c.req.param('id')
    const b  = await c.req.json()
    await c.env.DB.prepare(
      `UPDATE blog_posts SET title=?,excerpt=?,content=?,tags=?,cover_image=?,
       published=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`
    ).bind(
      b.title, b.excerpt, b.content,
      JSON.stringify(b.tags || []),
      b.cover_image || null, b.published ? 1 : 0, id
    ).run()
    return c.json({ success: true })
  } catch (e) {
    return c.json({ success: false, error: 'Failed to update post.' }, 500)
  }
})

/** DELETE /api/admin/blog/:id */
app.delete('/api/admin/blog/:id', adminAuth, async (c) => {
  await ensureTables(c.env.DB)
  await c.env.DB.prepare('DELETE FROM blog_posts WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ success: true })
})

// ════════════════════════════════════════════════════════════════
//  PAGE ROUTES
// ════════════════════════════════════════════════════════════════

/** GET /admin  – Admin Dashboard */
app.get('/admin', (c) => c.html(adminHTML()))

/** GET /blog/:slug – Blog Post Page */
app.get('/blog/:slug', (c) => c.html(portfolioHTML()))

/** GET /  – Portfolio SPA */
app.get('/', (c) => c.html(portfolioHTML()))

// ════════════════════════════════════════════════════════════════
//  HTML TEMPLATES
// ════════════════════════════════════════════════════════════════

function portfolioHTML(): string {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Shubham Patel | Python Backend Developer</title>
<meta name="description" content="Shubham Patel – Python Backend Developer. Flask, REST APIs, SQLite, MySQL. Based in Indore, India.">
<meta name="keywords" content="Shubham Patel, Python Developer, Flask, REST API, Backend, Indore, Software Engineer">
<meta name="author" content="Shubham Patel">
<meta property="og:title" content="Shubham Patel | Python Backend Developer">
<meta property="og:description" content="Python Backend Developer specializing in Flask, REST APIs, and scalable web applications.">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🚀</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300;0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;0,14..32,800;0,14..32,900;1,14..32,400&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="/static/styles.css">
</head>
<body>

<!-- ── LOADER ── -->
<div id="loader">
  <div class="ld-inner">
    <div class="ld-logo"><span>S</span><span>P</span></div>
    <div class="ld-bar"><div class="ld-fill"></div></div>
    <p class="ld-txt">Initializing Portfolio<span class="ld-dots"></span></p>
  </div>
</div>

<!-- ── CURSOR ── -->
<div id="cursor"></div>
<div id="cursor-follower"></div>

<!-- ── NAVBAR ── -->
<nav id="navbar">
  <div class="nav-wrap">
    <a href="#home" class="nav-brand">
      <span class="brand-box">SP</span>
      <span class="brand-name">Shubham<span class="dot">.</span></span>
    </a>
    <ul class="nav-links" id="navLinks">
      <li><a href="#home"       class="nl active" data-s="home">Home</a></li>
      <li><a href="#about"      class="nl" data-s="about">About</a></li>
      <li><a href="#skills"     class="nl" data-s="skills">Skills</a></li>
      <li><a href="#experience" class="nl" data-s="experience">Experience</a></li>
      <li><a href="#projects"   class="nl" data-s="projects">Projects</a></li>
      <li><a href="#github"     class="nl" data-s="github">GitHub</a></li>
      <li><a href="#blog"       class="nl" data-s="blog">Blog</a></li>
      <li><a href="#contact"    class="nl" data-s="contact">Contact</a></li>
    </ul>
    <div class="nav-right">
      <button id="themeBtn" class="icon-btn" title="Toggle theme"><i class="fas fa-moon" id="themeIco"></i></button>
      <a href="#contact" class="hire-btn"><i class="fas fa-briefcase"></i> Hire Me</a>
      <button id="menuBtn" class="icon-btn hamburger" aria-label="Menu">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</nav>

<!-- ── HERO ── -->
<section id="home" class="hero">
  <canvas id="heroCanvas"></canvas>
  <div class="hero-glow-1"></div>
  <div class="hero-glow-2"></div>
  <div class="hero-wrap">
    <div class="hero-left">
      <div class="hero-status"><span class="pulse-dot"></span>Open to opportunities</div>
      <h1 class="hero-h1">
        <span class="h1-hi">Hello, I'm</span>
        <span class="h1-name" id="heroName">Shubham Patel</span>
      </h1>
      <div class="hero-role-wrap">
        <span class="role-pre">I build </span>
        <span class="role-typed" id="roleTyped"></span><span class="role-cur">|</span>
      </div>
      <p class="hero-bio">
        Python Backend Developer crafting robust REST APIs & database-driven applications.
        Turning complex problems into clean, efficient code. 🇮🇳 Indore, India.
      </p>
      <div class="hero-actions">
        <a href="#projects" class="btn-primary"><i class="fas fa-rocket"></i> View Projects</a>
        <a href="#contact"  class="btn-ghost"><i class="fas fa-paper-plane"></i> Let's Talk</a>
        <a href="https://www.genspark.ai/api/files/s/d50Ov76s" download="Shubham_Patel_Resume.pdf" class="btn-ghost"><i class="fas fa-download"></i> Resume</a>
      </div>
      <div class="hero-socials">
        <a href="https://github.com/Shubham1000patel" target="_blank" class="soc-link" title="GitHub"><i class="fab fa-github"></i></a>
        <a href="mailto:patelshubham1000@gmail.com" class="soc-link" title="Email"><i class="fas fa-envelope"></i></a>
        <a href="https://linkedin.com/in/shubham-patel" target="_blank" class="soc-link" title="LinkedIn"><i class="fab fa-linkedin"></i></a>
        <a href="tel:+919669004503" class="soc-link" title="Phone"><i class="fas fa-phone"></i></a>
      </div>
    </div>
    <div class="hero-right">
      <div class="code-window">
        <div class="cw-bar">
          <span class="cw-dot r"></span><span class="cw-dot y"></span><span class="cw-dot g"></span>
          <span class="cw-file">shubham.py</span>
          <span class="cw-badge">Python 3.11</span>
        </div>
        <div class="cw-body">
<pre><code><span class="c"># ✦ Shubham Patel – Developer Profile</span>
<span class="k">class</span> <span class="cn">BackendDeveloper</span>:
    <span class="k">def</span> <span class="fn">__init__</span>(<span class="p">self</span>):
        <span class="p">self</span>.name     = <span class="s">"Shubham Patel"</span>
        <span class="p">self</span>.role     = <span class="s">"Python Backend Dev"</span>
        <span class="p">self</span>.location = <span class="s">"Indore, India  🇮🇳"</span>
        <span class="p">self</span>.stack    = {
            <span class="s">"backend"</span> : [<span class="s">"Python"</span>, <span class="s">"Flask"</span>],
            <span class="s">"database"</span>: [<span class="s">"MySQL"</span>, <span class="s">"SQLite"</span>],
            <span class="s">"tools"</span>   : [<span class="s">"Git"</span>, <span class="s">"Postman"</span>]
        }

    <span class="k">def</span> <span class="fn">get_passion</span>(<span class="p">self</span>):
        <span class="k">return</span> <span class="s">"Building scalable APIs  🚀"</span>

<span class="v">me</span> = <span class="cn">BackendDeveloper</span>()
<span class="fn">print</span>(<span class="v">me</span>.get_passion())</code></pre>
        </div>
        <div class="cw-out">
          <span class="out-arrow">▶</span>
          <span class="out-txt">Building scalable APIs  🚀</span>
        </div>
      </div>
      <div class="hero-chips">
        <div class="chip chip1"><i class="fab fa-python"></i> Python</div>
        <div class="chip chip2"><i class="fas fa-server"></i> Flask</div>
        <div class="chip chip3"><i class="fas fa-database"></i> SQL</div>
        <div class="chip chip4"><i class="fas fa-code-branch"></i> Git</div>
      </div>
    </div>
  </div>
  <div class="scroll-cue"><span>Scroll</span><i class="fas fa-chevron-down bounce"></i></div>
</section>

<!-- ── STATS BAND ── -->
<section class="stats-band">
  <div class="stats-wrap">
    <div class="stat-item" data-aos="zoom-in" data-aos-delay="0">
      <span class="stat-n" data-count="3">0</span>
      <span class="stat-l">Apps Built</span>
    </div>
    <div class="stat-sep"></div>
    <div class="stat-item" data-aos="zoom-in" data-aos-delay="100">
      <span class="stat-n" data-count="10000" data-suffix="k+">0</span>
      <span class="stat-l">Daily Transactions</span>
    </div>
    <div class="stat-sep"></div>
    <div class="stat-item" data-aos="zoom-in" data-aos-delay="200">
      <span class="stat-n" data-suffix="%">99.9</span>
      <span class="stat-l">System Uptime</span>
    </div>
    <div class="stat-sep"></div>
    <div class="stat-item" data-aos="zoom-in" data-aos-delay="300">
      <span class="stat-n" data-suffix="%">20</span>
      <span class="stat-l">Efficiency Boost</span>
    </div>
  </div>
</section>

<!-- ── ABOUT ── -->
<section id="about" class="section about-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Who I Am</span>
      <h2>About <span class="grad">Me</span></h2>
      <p class="sec-sub">Passionate developer turning complex ideas into elegant solutions</p>
    </div>
    <div class="about-grid">
      <div class="about-card" data-aos="fade-right">
        <div class="av-ring">
          <div class="av-core">SP</div>
          <div class="av-orbit"></div>
        </div>
        <div class="av-name">Shubham Patel</div>
        <div class="av-role">Python Backend Developer</div>
        <div class="av-status"><span class="g-dot"></span> Available for Work</div>
        <div class="av-details">
          <div class="av-row"><i class="fas fa-map-marker-alt"></i><span>Indore, MP, India</span></div>
          <div class="av-row"><i class="fas fa-briefcase"></i><span>System Engineer @ SCS</span></div>
          <div class="av-row"><i class="fas fa-graduation-cap"></i><span>B.Tech CS — 2022</span></div>
          <div class="av-row"><i class="fas fa-envelope"></i><span>patelshubham1000@gmail.com</span></div>
        </div>
        <a href="https://www.genspark.ai/api/files/s/d50Ov76s" download="Shubham_Patel_Resume.pdf" class="btn-primary w100"><i class="fas fa-download"></i> Download CV</a>
      </div>
      <div class="about-right" data-aos="fade-left">
        <div class="about-text">
          <h3>Building the Backend That Powers the Web</h3>
          <p>I'm a <strong>Python Backend Developer</strong> based in Indore, Madhya Pradesh. I specialize in building robust, scalable web applications and RESTful APIs that power real-world products at scale.</p>
          <p>Currently working as a <strong>System Engineer at Siddhaye Consultancy Services</strong>, where I engineer internal web applications handling <strong>10,000+ daily transactions</strong>, implement RESTful APIs, and maintain <strong>99.9% system reliability</strong>.</p>
          <p>I'm driven by clean code principles, the MVC architecture, and a deep love for Python. I'm always looking for opportunities to grow and contribute to impactful projects.</p>
        </div>
        <div class="edu-timeline">
          <h4><i class="fas fa-graduation-cap"></i> Education</h4>
          <div class="et-item">
            <div class="et-dot grad-dot"></div>
            <div class="et-body">
              <span class="et-yr">2018 – 2022</span>
              <strong>B.Tech in Computer Science Engineering</strong>
              <span>Chameli Devi Group of Institutions, Indore</span>
            </div>
          </div>
          <div class="et-item">
            <div class="et-dot"></div>
            <div class="et-body">
              <span class="et-yr">2018</span>
              <strong>Higher Secondary (12th)</strong>
              <span>Student Ideal Academy High School</span>
            </div>
          </div>
        </div>
        <div class="lang-row">
          <div class="lang-badge"><i class="fas fa-language"></i> Hindi — Native</div>
          <div class="lang-badge"><i class="fas fa-globe"></i> English — Professional</div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ── SKILLS ── -->
<section id="skills" class="section skills-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Expertise</span>
      <h2>Technical <span class="grad">Skills</span></h2>
      <p class="sec-sub">Tools and technologies I use to bring ideas to life</p>
    </div>
    <div class="skills-layout">
      <!-- Skill Bars -->
      <div class="skill-bars-col" data-aos="fade-right">
        <h3 class="sk-col-title"><i class="fas fa-chart-bar"></i> Proficiency</h3>
        <div class="sk-list">
          <div class="sk-item" data-aos="fade-right" data-aos-delay="0">
            <div class="sk-top"><span class="sk-name"><i class="fab fa-python py"></i> Python</span><span class="sk-pct" data-pct="85">0%</span></div>
            <div class="sk-track"><div class="sk-bar" data-width="85" style="--clr:#3b82f6"></div></div>
          </div>
          <div class="sk-item" data-aos="fade-right" data-aos-delay="80">
            <div class="sk-top"><span class="sk-name"><i class="fas fa-flask fl"></i> Flask</span><span class="sk-pct" data-pct="82">0%</span></div>
            <div class="sk-track"><div class="sk-bar" data-width="82" style="--clr:#8b5cf6"></div></div>
          </div>
          <div class="sk-item" data-aos="fade-right" data-aos-delay="160">
            <div class="sk-top"><span class="sk-name"><i class="fas fa-database db"></i> SQL / MySQL</span><span class="sk-pct" data-pct="80">0%</span></div>
            <div class="sk-track"><div class="sk-bar" data-width="80" style="--clr:#06b6d4"></div></div>
          </div>
          <div class="sk-item" data-aos="fade-right" data-aos-delay="240">
            <div class="sk-top"><span class="sk-name"><i class="fab fa-html5 ht"></i> HTML5</span><span class="sk-pct" data-pct="90">0%</span></div>
            <div class="sk-track"><div class="sk-bar" data-width="90" style="--clr:#f97316"></div></div>
          </div>
          <div class="sk-item" data-aos="fade-right" data-aos-delay="320">
            <div class="sk-top"><span class="sk-name"><i class="fab fa-css3-alt cs"></i> CSS3 / Bootstrap</span><span class="sk-pct" data-pct="78">0%</span></div>
            <div class="sk-track"><div class="sk-bar" data-width="78" style="--clr:#38bdf8"></div></div>
          </div>
          <div class="sk-item" data-aos="fade-right" data-aos-delay="400">
            <div class="sk-top"><span class="sk-name"><i class="fab fa-git-alt gt"></i> Git / GitHub</span><span class="sk-pct" data-pct="78">0%</span></div>
            <div class="sk-track"><div class="sk-bar" data-width="78" style="--clr:#f43f5e"></div></div>
          </div>
        </div>
      </div>
      <!-- Tech Cards -->
      <div class="tech-cards-col" data-aos="fade-left">
        <h3 class="sk-col-title"><i class="fas fa-layer-group"></i> Tech Stack</h3>
        <div class="tech-grid">
          <div class="tc" data-aos="zoom-in" data-aos-delay="0"><div class="tc-ico" style="background:rgba(59,130,246,.15);color:#3b82f6"><i class="fab fa-python"></i></div><span>Python</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="60"><div class="tc-ico" style="background:rgba(139,92,246,.15);color:#8b5cf6"><i class="fas fa-flask"></i></div><span>Flask</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="120"><div class="tc-ico" style="background:rgba(6,182,212,.15);color:#06b6d4"><i class="fas fa-database"></i></div><span>MySQL</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="180"><div class="tc-ico" style="background:rgba(16,185,129,.15);color:#10b981"><i class="fas fa-leaf"></i></div><span>SQLite</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="240"><div class="tc-ico" style="background:rgba(249,115,22,.15);color:#f97316"><i class="fab fa-html5"></i></div><span>HTML5</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="300"><div class="tc-ico" style="background:rgba(56,189,248,.15);color:#38bdf8"><i class="fab fa-css3-alt"></i></div><span>CSS3</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="360"><div class="tc-ico" style="background:rgba(244,63,94,.15);color:#f43f5e"><i class="fab fa-git-alt"></i></div><span>Git</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="420"><div class="tc-ico" style="background:rgba(245,158,11,.15);color:#f59e0b"><i class="fas fa-terminal"></i></div><span>Postman</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="480"><div class="tc-ico" style="background:rgba(99,102,241,.15);color:#6366f1"><i class="fab fa-wordpress"></i></div><span>WordPress</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="540"><div class="tc-ico" style="background:rgba(168,85,247,.15);color:#a855f7"><i class="fas fa-network-wired"></i></div><span>REST API</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="600"><div class="tc-ico" style="background:rgba(236,72,153,.15);color:#ec4899"><i class="fas fa-cube"></i></div><span>OOP</span></div>
          <div class="tc" data-aos="zoom-in" data-aos-delay="660"><div class="tc-ico" style="background:rgba(20,184,166,.15);color:#14b8a6"><i class="fas fa-layer-group"></i></div><span>MVC</span></div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ── WORK EXPERIENCE ── -->
<section id="experience" class="section exp-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Career</span>
      <h2>Work <span class="grad">Experience</span></h2>
      <p class="sec-sub">Professional journey building real-world systems at scale</p>
    </div>
    <div class="exp-timeline">
      <div class="exp-item" data-aos="fade-up">
        <div class="exp-icon"><i class="fas fa-building"></i></div>
        <div class="exp-body">
          <div class="exp-meta">
            <span class="exp-role">System Engineer</span>
            <span class="exp-company">@ Siddhaye Consultancy Services</span>
            <span class="exp-period">Aug 2025 – Present</span>
          </div>
          <p class="exp-desc">Working as a System Engineer, responsible for building and maintaining production-grade internal web applications that power daily business operations.</p>
          <ul class="exp-achievements">
            <li>Built and maintained <strong>3 internal web applications</strong> from scratch using Python/Flask</li>
            <li>Engineered backend systems processing <strong>10,000+ daily transactions</strong> reliably</li>
            <li>Implemented RESTful API architecture following MVC design patterns</li>
            <li>Achieved and maintained <strong>99.9% system uptime</strong> through robust error handling</li>
            <li>Optimized database queries reducing response times by ~20%</li>
            <li>Collaborated with cross-functional teams to deliver features on schedule</li>
          </ul>
          <div class="exp-tags">
            <span class="exp-tag">Python</span>
            <span class="exp-tag">Flask</span>
            <span class="exp-tag">MySQL</span>
            <span class="exp-tag">REST API</span>
            <span class="exp-tag">MVC</span>
            <span class="exp-tag">Git</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ── PROJECTS ── -->
<section id="projects" class="section proj-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Portfolio</span>
      <h2>My <span class="grad">Projects</span></h2>
      <p class="sec-sub">Real-world applications I've designed, built & shipped</p>
    </div>
    <!-- Filter tabs -->
    <div class="proj-filters" data-aos="fade-up">
      <button class="pf-btn active" data-filter="all">All</button>
      <button class="pf-btn" data-filter="professional">Professional</button>
      <button class="pf-btn" data-filter="personal">Personal</button>
      <button class="pf-btn" data-filter="college">College</button>
    </div>
    <div class="proj-grid" id="projGrid">
      <div class="proj-loading"><i class="fas fa-spinner fa-spin"></i> Loading projects...</div>
    </div>
  </div>
</section>

<!-- ── GITHUB ── -->
<section id="github" class="section gh-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Open Source</span>
      <h2>GitHub <span class="grad">Activity</span></h2>
      <p class="sec-sub">My open-source contributions and repositories</p>
    </div>
    <div id="ghContent">
      <div class="gh-loading"><i class="fas fa-spinner fa-spin"></i> Fetching GitHub data...</div>
    </div>
  </div>
</section>

<!-- ── BLOG ── -->
<section id="blog" class="section blog-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Articles</span>
      <h2>Dev <span class="grad">Blog</span></h2>
      <p class="sec-sub">Thoughts on Python, backend development & software engineering</p>
    </div>
    <div class="blog-grid" id="blogGrid">
      <div class="blog-loading"><i class="fas fa-spinner fa-spin"></i> Loading articles...</div>
    </div>
  </div>
</section>

<!-- ── CONTACT ── -->
<section id="contact" class="section contact-sec">
  <div class="container">
    <div class="sec-hdr" data-aos="fade-up">
      <span class="sec-tag">Get In Touch</span>
      <h2>Contact <span class="grad">Me</span></h2>
      <p class="sec-sub">Have a project or opportunity? Let's talk. I reply within 24 hours.</p>
    </div>
    <div class="contact-grid">
      <div class="contact-left" data-aos="fade-right">
        <div class="contact-intro">
          <h3>Let's Build Something Great!</h3>
          <p>I'm open to new roles, freelance projects, and collaboration on interesting ideas. Don't hesitate to reach out.</p>
        </div>
        <div class="cinfo-list">
          <a href="mailto:patelshubham1000@gmail.com" class="cinfo-item">
            <div class="ci-ico" style="background:rgba(99,102,241,.12);color:#818cf8"><i class="fas fa-envelope"></i></div>
            <div><p class="ci-lbl">Email</p><p class="ci-val">patelshubham1000@gmail.com</p></div>
          </a>
          <a href="tel:+919669004503" class="cinfo-item">
            <div class="ci-ico" style="background:rgba(16,185,129,.12);color:#34d399"><i class="fas fa-phone"></i></div>
            <div><p class="ci-lbl">Phone</p><p class="ci-val">+91 9669004503</p></div>
          </a>
          <div class="cinfo-item">
            <div class="ci-ico" style="background:rgba(239,68,68,.12);color:#f87171"><i class="fas fa-map-marker-alt"></i></div>
            <div><p class="ci-lbl">Location</p><p class="ci-val">Indore, Madhya Pradesh, India</p></div>
          </div>
          <a href="https://github.com/Shubham1000patel" target="_blank" class="cinfo-item">
            <div class="ci-ico" style="background:rgba(100,116,139,.12);color:#94a3b8"><i class="fab fa-github"></i></div>
            <div><p class="ci-lbl">GitHub</p><p class="ci-val">Shubham1000patel</p></div>
          </a>
        </div>
        <div class="resp-card"><i class="fas fa-clock"></i> Typical response: <strong>within 24 hours</strong></div>
      </div>
      <div class="contact-right" data-aos="fade-left">
        <div class="form-card">
          <h3><i class="fas fa-paper-plane"></i> Send a Message</h3>
          <form id="contactForm" novalidate>
            <div class="form-row">
              <div class="fg"><label><i class="fas fa-user"></i> Full Name</label><input type="text" id="fname" placeholder="John Doe" required maxlength="100"><span class="ferr" id="fnameErr"></span></div>
              <div class="fg"><label><i class="fas fa-envelope"></i> Email</label><input type="email" id="femail" placeholder="john@example.com" required maxlength="255"><span class="ferr" id="femailErr"></span></div>
            </div>
            <div class="fg"><label><i class="fas fa-tag"></i> Subject</label><input type="text" id="fsubject" placeholder="Job Opportunity / Project Idea" required maxlength="200"><span class="ferr" id="fsubjectErr"></span></div>
            <div class="fg"><label><i class="fas fa-comment"></i> Message</label><textarea id="fmessage" rows="5" placeholder="Tell me about your project..." required maxlength="5000"></textarea><div class="fchar"><span id="fcharCnt">0</span>/5000</div><span class="ferr" id="fmsgErr"></span></div>
            <button type="submit" class="btn-primary w100" id="fsubmit"><i class="fas fa-paper-plane"></i><span id="fsubmitTxt">Send Message</span></button>
            <div id="fAlert" class="f-alert"></div>
          </form>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ── FOOTER ── -->
<footer class="footer">
  <div class="footer-wrap">
    <div class="ft-grid">
      <div class="ft-brand">
        <div class="ft-logo">Shubham<span class="dot">.</span></div>
        <p>Python Backend Developer building robust APIs & scalable systems.</p>
        <div class="ft-socials">
          <a href="https://github.com/Shubham1000patel" target="_blank" class="ft-soc"><i class="fab fa-github"></i></a>
          <a href="mailto:patelshubham1000@gmail.com" class="ft-soc"><i class="fas fa-envelope"></i></a>
          <a href="https://linkedin.com/in/shubham-patel" target="_blank" class="ft-soc"><i class="fab fa-linkedin"></i></a>
        </div>
      </div>
      <div class="ft-col">
        <h4>Navigate</h4>
        <a href="#home">Home</a><a href="#about">About</a><a href="#skills">Skills</a>
        <a href="#experience">Experience</a><a href="#projects">Projects</a><a href="#blog">Blog</a><a href="#contact">Contact</a>
      </div>
      <div class="ft-col">
        <h4>Tech Stack</h4>
        <span><i class="fab fa-python"></i> Python & Flask</span>
        <span><i class="fas fa-database"></i> MySQL & SQLite</span>
        <span><i class="fab fa-html5"></i> HTML/CSS/Bootstrap</span>
        <span><i class="fab fa-git-alt"></i> Git & GitHub</span>
      </div>
    </div>
    <div class="ft-bottom">
      <p>© 2025 <strong>Shubham Patel</strong>. All rights reserved.</p>
      <p><i class="fas fa-heart" style="color:#ef4444"></i> Built with Hono + TypeScript on Cloudflare</p>
    </div>
  </div>
</footer>

<!-- Blog Post Modal -->
<div id="blogModal" class="modal-overlay" style="display:none">
  <div class="modal-box">
    <button class="modal-close" id="modalClose"><i class="fas fa-times"></i></button>
    <div id="modalContent"></div>
  </div>
</div>

<!-- Back to Top -->
<button id="btt" title="Back to top"><i class="fas fa-chevron-up"></i></button>

<script src="/static/app.js"></script>
</body>
</html>`
}

function adminHTML(): string {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Admin Dashboard | Shubham Portfolio</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚙️</text></svg>">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="/static/styles.css">
<link rel="stylesheet" href="/static/admin.css">
</head>
<body class="admin-body">

<!-- Login Gate -->
<div id="loginGate" class="login-gate">
  <div class="login-box">
    <div class="login-logo"><span>SP</span></div>
    <h2>Admin Access</h2>
    <p>Enter your admin password to continue</p>
    <div class="lg-group">
      <input type="password" id="loginPass" placeholder="Admin password" autocomplete="current-password">
      <button onclick="doLogin()" class="btn-primary w100"><i class="fas fa-unlock"></i> Login</button>
    </div>
    <p id="loginErr" class="login-err"></p>
    <a href="/" class="back-link"><i class="fas fa-arrow-left"></i> Back to Portfolio</a>
  </div>
</div>

<!-- Dashboard -->
<div id="dashboard" style="display:none">
  <!-- Sidebar -->
  <aside class="adm-sidebar" id="admSidebar">
    <div class="adm-brand">
      <div class="adm-logo">SP</div>
      <div>
        <div class="adm-name">Shubham Patel</div>
        <div class="adm-role">Administrator</div>
      </div>
    </div>
    <nav class="adm-nav">
      <button class="adm-link active" data-tab="overview"><i class="fas fa-home"></i> Overview</button>
      <button class="adm-link" data-tab="messages"><i class="fas fa-envelope"></i> Messages <span class="adm-badge" id="unreadBadge">0</span></button>
      <button class="adm-link" data-tab="projects"><i class="fas fa-folder"></i> Projects</button>
      <button class="adm-link" data-tab="blog"><i class="fas fa-pen-nib"></i> Blog Posts</button>
    </nav>
    <div class="adm-footer-links">
      <a href="/" target="_blank" class="adm-ext-link"><i class="fas fa-external-link-alt"></i> View Portfolio</a>
      <button onclick="doLogout()" class="adm-ext-link logout-btn"><i class="fas fa-sign-out-alt"></i> Logout</button>
    </div>
  </aside>

  <!-- Main -->
  <main class="adm-main">
    <div class="adm-topbar">
      <button class="icon-btn" id="sidebarToggle"><i class="fas fa-bars"></i></button>
      <h1 class="adm-page-title" id="pageTitle">Overview</h1>
      <div class="adm-topbar-right">
        <span class="adm-time" id="admTime"></span>
      </div>
    </div>

    <!-- Overview Tab -->
    <div id="tab-overview" class="adm-tab active">
      <div class="adm-stats-row">
        <div class="adm-stat-card"><div class="asc-ico" style="background:rgba(99,102,241,.15);color:#818cf8"><i class="fas fa-envelope"></i></div><div><span class="asc-n" id="ov-msg">-</span><span class="asc-l">Total Messages</span></div></div>
        <div class="adm-stat-card"><div class="asc-ico" style="background:rgba(239,68,68,.15);color:#f87171"><i class="fas fa-bell"></i></div><div><span class="asc-n" id="ov-unread">-</span><span class="asc-l">Unread</span></div></div>
        <div class="adm-stat-card"><div class="asc-ico" style="background:rgba(16,185,129,.15);color:#34d399"><i class="fas fa-folder"></i></div><div><span class="asc-n" id="ov-proj">-</span><span class="asc-l">Projects</span></div></div>
        <div class="adm-stat-card"><div class="asc-ico" style="background:rgba(245,158,11,.15);color:#fbbf24"><i class="fas fa-pen-nib"></i></div><div><span class="asc-n" id="ov-posts">-</span><span class="asc-l">Blog Posts</span></div></div>
      </div>
      <div class="adm-recent">
        <h3>Recent Messages</h3>
        <div id="recentMsgs"></div>
      </div>
    </div>

    <!-- Messages Tab -->
    <div id="tab-messages" class="adm-tab">
      <div class="tab-toolbar">
        <h3>All Messages</h3>
        <span class="toolbar-hint">Click a message to mark as read</span>
      </div>
      <div id="msgList"></div>
    </div>

    <!-- Projects Tab -->
    <div id="tab-projects" class="adm-tab">
      <div class="tab-toolbar">
        <h3>Projects</h3>
        <button class="btn-primary sm" id="addProjBtn"><i class="fas fa-plus"></i> Add Project</button>
      </div>
      <div id="projAdmList"></div>
    </div>

    <!-- Blog Tab -->
    <div id="tab-blog" class="adm-tab">
      <div class="tab-toolbar">
        <h3>Blog Posts</h3>
        <button class="btn-primary sm" id="addPostBtn"><i class="fas fa-plus"></i> New Post</button>
      </div>
      <div id="blogAdmList"></div>
    </div>
  </main>
</div>

<!-- Project Modal -->
<div id="projModal" class="adm-modal" style="display:none">
  <div class="adm-modal-box">
    <div class="adm-modal-hdr">
      <h3 id="projModalTitle">Add Project</h3>
      <button onclick="closeModal('projModal')" class="icon-btn"><i class="fas fa-times"></i></button>
    </div>
    <form id="projForm" class="adm-form">
      <input type="hidden" id="pId">
      <div class="form-row"><div class="fg"><label>Title *</label><input id="pTitle" required placeholder="Project name"></div><div class="fg"><label>Category</label><select id="pCat"><option value="personal">Personal</option><option value="professional">Professional</option><option value="college">College</option></select></div></div>
      <div class="fg"><label>Description *</label><textarea id="pDesc" rows="3" required placeholder="What does this project do?"></textarea></div>
      <div class="form-row"><div class="fg"><label>Tech Stack (comma separated)</label><input id="pTech" placeholder="Python, Flask, SQLite"></div><div class="fg"><label>GitHub URL</label><input id="pGithub" type="url" placeholder="https://github.com/..."></div></div>
      <div class="form-row"><div class="fg"><label>Live URL</label><input id="pLive" type="url" placeholder="https://..."></div><div class="fg"><label>Sort Order</label><input id="pOrder" type="number" value="0"></div></div>
      <div class="fg-check"><label><input type="checkbox" id="pFeatured"> Mark as Featured</label></div>
      <div class="adm-modal-ftr">
        <button type="button" onclick="closeModal('projModal')" class="btn-ghost">Cancel</button>
        <button type="submit" class="btn-primary"><i class="fas fa-save"></i> Save Project</button>
      </div>
    </form>
  </div>
</div>

<!-- Blog Post Modal -->
<div id="blogModal" class="adm-modal" style="display:none">
  <div class="adm-modal-box lg">
    <div class="adm-modal-hdr">
      <h3 id="blogModalTitle">New Blog Post</h3>
      <button onclick="closeModal('blogModal')" class="icon-btn"><i class="fas fa-times"></i></button>
    </div>
    <form id="blogForm" class="adm-form">
      <input type="hidden" id="bId">
      <div class="form-row"><div class="fg fg2"><label>Title *</label><input id="bTitle" required placeholder="Post title"></div><div class="fg"><label>Tags (comma separated)</label><input id="bTags" placeholder="Python, Tutorial, Flask"></div></div>
      <div class="fg"><label>Excerpt *</label><textarea id="bExcerpt" rows="2" required placeholder="Short summary shown in blog listing..."></textarea></div>
      <div class="fg"><label>Content (Markdown) *</label><textarea id="bContent" rows="12" required placeholder="# Heading&#10;&#10;Write your post here in Markdown format..."></textarea></div>
      <div class="fg-check"><label><input type="checkbox" id="bPublished"> Publish immediately</label></div>
      <div class="adm-modal-ftr">
        <button type="button" onclick="closeModal('blogModal')" class="btn-ghost">Cancel</button>
        <button type="submit" class="btn-primary"><i class="fas fa-save"></i> Save Post</button>
      </div>
    </form>
  </div>
</div>

<script src="/static/admin.js"></script>
</body>
</html>`
}

export default app
