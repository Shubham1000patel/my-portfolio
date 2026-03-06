/**
 * Main Hono Application Entry Point
 * 
 * This is the central backend file that:
 * 1. Sets up the Hono web framework
 * 2. Defines all API routes for the portfolio
 * 3. Handles contact form submissions (stored in D1 SQLite database)
 * 4. Serves the main HTML page
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

// ─── Type Definitions ──────────────────────────────────────────────────────────
// Define the shape of Cloudflare bindings (environment variables, D1 database, etc.)
type Bindings = {
  DB: D1Database      // Cloudflare D1 SQLite database binding
}

// ─── App Initialization ────────────────────────────────────────────────────────
// Create a new Hono app with our custom Bindings type
const app = new Hono<{ Bindings: Bindings }>()

// ─── Middleware ────────────────────────────────────────────────────────────────
// Enable CORS for all API routes so the frontend can call the API
app.use('/api/*', cors())

// Serve static files from the public/static directory
// Files placed in public/static/ are served at /static/* URL path
app.use('/static/*', serveStatic({ root: './' }))

// ─── Database Initialization ───────────────────────────────────────────────────
/**
 * Creates the contacts table if it doesn't already exist.
 * This ensures our database schema is always ready before any request.
 * 
 * Table: contacts
 * - id: Auto-incrementing primary key
 * - name: Sender's full name
 * - email: Sender's email address
 * - subject: Message subject
 * - message: Full message content
 * - created_at: Timestamp of when the message was sent
 */
async function initDB(db: D1Database) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run()
}

// ─── API Routes ─────────────────────────────────────────────────────────────────

/**
 * POST /api/contact
 * 
 * Handles contact form submissions.
 * - Validates all required fields (name, email, subject, message)
 * - Sanitizes input to prevent injection attacks
 * - Stores the message in the D1 database
 * - Returns JSON success/error response
 */
app.post('/api/contact', async (c) => {
  try {
    // Initialize the database table if it doesn't exist
    await initDB(c.env.DB)

    // Parse the JSON body sent from the contact form
    const body = await c.req.json()
    const { name, email, subject, message } = body

    // ── Input Validation ──
    // Check that all required fields are present and not empty
    if (!name || !email || !subject || !message) {
      return c.json(
        { success: false, error: 'All fields are required.' },
        400  // HTTP 400 Bad Request
      )
    }

    // Validate email format using a simple regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return c.json(
        { success: false, error: 'Please provide a valid email address.' },
        400
      )
    }

    // Validate field length limits to prevent database overflow
    if (name.length > 100 || email.length > 255 || subject.length > 200 || message.length > 5000) {
      return c.json(
        { success: false, error: 'One or more fields exceed the maximum allowed length.' },
        400
      )
    }

    // ── Database Insert ──
    // Use parameterized queries (the ? placeholders) to prevent SQL injection
    await c.env.DB.prepare(`
      INSERT INTO contacts (name, email, subject, message) 
      VALUES (?, ?, ?, ?)
    `).bind(name.trim(), email.trim(), subject.trim(), message.trim()).run()

    // Return success response
    return c.json({
      success: true,
      message: "Thank you for reaching out! I'll get back to you within 24 hours."
    })

  } catch (error) {
    // Log the error for debugging (visible in Cloudflare Workers logs)
    console.error('Contact form error:', error)
    return c.json(
      { success: false, error: 'Something went wrong. Please try again later.' },
      500  // HTTP 500 Internal Server Error
    )
  }
})

/**
 * GET /api/contact
 * 
 * Admin endpoint to retrieve all contact form submissions.
 * In production, you'd protect this with authentication.
 * Returns all messages ordered by most recent first.
 */
app.get('/api/contact', async (c) => {
  try {
    await initDB(c.env.DB)

    const { results } = await c.env.DB.prepare(`
      SELECT id, name, email, subject, message, created_at 
      FROM contacts 
      ORDER BY created_at DESC
    `).all()

    return c.json({ success: true, data: results, count: results.length })
  } catch (error) {
    console.error('Error fetching contacts:', error)
    return c.json({ success: false, error: 'Failed to fetch messages.' }, 500)
  }
})

/**
 * GET /api/health
 * 
 * Health check endpoint to verify the API is running correctly.
 * Useful for monitoring and deployment verification.
 */
app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    message: 'Shubham Patel Portfolio API is running!'
  })
})

// ─── Main HTML Route ───────────────────────────────────────────────────────────
/**
 * GET /
 * 
 * Serves the main portfolio HTML page.
 * The entire frontend is a Single Page Application (SPA) loaded here.
 * All CSS styles and JavaScript are in separate files in public/static/
 */
app.get('/', async (c) => {
  const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <!-- ═══════════════════════════════════════════
       META & SEO TAGS
       These tags help search engines and social 
       media platforms understand this page.
  ═══════════════════════════════════════════ -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  
  <!-- Primary SEO Meta Tags -->
  <title>Shubham Patel | Python Backend Developer</title>
  <meta name="description" content="Shubham Patel is a Python Backend Developer specializing in Flask, REST APIs, and database-driven web applications. Based in Indore, India.">
  <meta name="keywords" content="Shubham Patel, Python Developer, Backend Developer, Flask Developer, REST API, Indore, Software Engineer, Web Developer">
  <meta name="author" content="Shubham Patel">
  <meta name="robots" content="index, follow">
  
  <!-- Open Graph / Facebook Meta Tags (for link previews on social media) -->
  <meta property="og:type" content="website">
  <meta property="og:title" content="Shubham Patel | Python Backend Developer">
  <meta property="og:description" content="Python Backend Developer specializing in Flask, REST APIs, and scalable web applications.">
  <meta property="og:image" content="/static/images/og-preview.png">
  
  <!-- Twitter Card Meta Tags -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Shubham Patel | Python Backend Developer">
  <meta name="twitter:description" content="Python Backend Developer specializing in Flask, REST APIs, and scalable web applications.">

  <!-- ═══════════════════════════════════════════
       EXTERNAL LIBRARIES (loaded from CDN)
       CDNs deliver files faster by serving them
       from servers closest to the user.
  ═══════════════════════════════════════════ -->
  <!-- Font Awesome 6 - Icon library for social icons, skill icons etc. -->
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
  <!-- Google Fonts - Professional typography (Inter + JetBrains Mono for code) -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  
  <!-- ═══════════════════════════════════════════
       CUSTOM STYLESHEET
       Our main CSS file with all styles, 
       animations, dark/light mode variables etc.
  ═══════════════════════════════════════════ -->
  <link rel="stylesheet" href="/static/styles.css">
  
  <!-- Favicon -->
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>👨‍💻</text></svg>">
</head>

<body>
  <!-- ═══════════════════════════════════════════
       LOADING SCREEN
       Shown while the page loads, fades out 
       after everything is ready.
  ═══════════════════════════════════════════ -->
  <div id="loader" class="loader">
    <div class="loader-content">
      <div class="loader-logo">SP</div>
      <div class="loader-bar"><div class="loader-progress"></div></div>
      <p class="loader-text">Loading Portfolio...</p>
    </div>
  </div>

  <!-- ═══════════════════════════════════════════
       NAVIGATION BAR
       Fixed top navigation with smooth scroll links,
       theme toggle, and mobile hamburger menu.
  ═══════════════════════════════════════════ -->
  <nav class="navbar" id="navbar">
    <div class="nav-container">
      <!-- Logo / Brand -->
      <a href="#home" class="nav-logo">
        <span class="logo-text">Shubham<span class="accent">.</span></span>
      </a>
      
      <!-- Desktop Navigation Links -->
      <ul class="nav-links" id="navLinks">
        <li><a href="#home" class="nav-link active" data-section="home">Home</a></li>
        <li><a href="#about" class="nav-link" data-section="about">About</a></li>
        <li><a href="#skills" class="nav-link" data-section="skills">Skills</a></li>
        <li><a href="#projects" class="nav-link" data-section="projects">Projects</a></li>
        <li><a href="#resume" class="nav-link" data-section="resume">Resume</a></li>
        <li><a href="#contact" class="nav-link" data-section="contact">Contact</a></li>
      </ul>
      
      <!-- Right-side Controls -->
      <div class="nav-controls">
        <!-- Dark/Light Mode Toggle Button -->
        <button class="theme-toggle" id="themeToggle" title="Toggle dark/light mode" aria-label="Toggle theme">
          <i class="fas fa-moon" id="themeIcon"></i>
        </button>
        <!-- Mobile Menu Hamburger Button -->
        <button class="hamburger" id="hamburger" aria-label="Toggle mobile menu">
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </div>
  </nav>

  <!-- ═══════════════════════════════════════════
       HERO SECTION (HOME)
       First thing visitors see. Contains name,
       animated role title, CTA buttons, and 
       a decorative code snippet visual.
  ═══════════════════════════════════════════ -->
  <section class="hero" id="home">
    <!-- Animated Background Particles -->
    <div class="hero-particles" id="heroParticles"></div>
    
    <div class="hero-container">
      <!-- Left side: Text Content -->
      <div class="hero-content">
        <div class="hero-badge">
          <span class="badge-dot"></span>
          Available for Work
        </div>
        
        <h1 class="hero-title">
          <span class="hero-greeting">Hello, I'm</span>
          <span class="hero-name">Shubham Patel</span>
        </h1>
        
        <!-- Animated Role Text (cycles through different roles) -->
        <div class="hero-role">
          <span class="role-prefix">I'm a </span>
          <span class="role-text" id="roleText"></span>
          <span class="role-cursor">|</span>
        </div>
        
        <p class="hero-description">
          Motivated Python Backend Developer crafting robust REST APIs, 
          database-driven web applications, and scalable backend systems.
          Based in Indore, India 🇮🇳
        </p>
        
        <!-- Call-to-Action Buttons -->
        <div class="hero-cta">
          <a href="#projects" class="btn btn-primary">
            <i class="fas fa-folder-open"></i>
            View My Work
          </a>
          <a href="#contact" class="btn btn-outline">
            <i class="fas fa-paper-plane"></i>
            Let's Connect
          </a>
        </div>
        
        <!-- Social Media Links -->
        <div class="hero-socials">
          <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="social-icon" title="GitHub Profile">
            <i class="fab fa-github"></i>
          </a>
          <a href="mailto:patelshubham1000@gmail.com" class="social-icon" title="Send Email">
            <i class="fas fa-envelope"></i>
          </a>
          <a href="https://www.linkedin.com/in/shubham-patel" target="_blank" rel="noopener noreferrer" class="social-icon" title="LinkedIn Profile">
            <i class="fab fa-linkedin"></i>
          </a>
          <a href="tel:+919669004503" class="social-icon" title="Call Me">
            <i class="fas fa-phone"></i>
          </a>
        </div>
      </div>
      
      <!-- Right side: Code Snippet Visual Card -->
      <div class="hero-visual">
        <div class="code-card">
          <!-- Code Editor-style Header with colored dots -->
          <div class="code-header">
            <div class="code-dots">
              <span class="dot red"></span>
              <span class="dot yellow"></span>
              <span class="dot green"></span>
            </div>
            <span class="code-filename">shubham.py</span>
          </div>
          <!-- Syntax-highlighted Python code snippet -->
          <div class="code-body">
            <pre><code><span class="code-comment"># About Me in Python 🐍</span>
<span class="code-keyword">class</span> <span class="code-class">ShubhamPatel</span>:
    <span class="code-keyword">def</span> <span class="code-func">__init__</span>(<span class="code-param">self</span>):
        <span class="code-param">self</span>.name = <span class="code-string">"Shubham Patel"</span>
        <span class="code-param">self</span>.role = <span class="code-string">"Python Developer"</span>
        <span class="code-param">self</span>.location = <span class="code-string">"Indore, India"</span>
        <span class="code-param">self</span>.skills = [
            <span class="code-string">"Python"</span>, <span class="code-string">"Flask"</span>,
            <span class="code-string">"REST APIs"</span>, <span class="code-string">"SQLite"</span>,
            <span class="code-string">"MySQL"</span>, <span class="code-string">"Git"</span>
        ]

    <span class="code-keyword">def</span> <span class="code-func">get_goal</span>(<span class="code-param">self</span>):
        <span class="code-keyword">return</span> <span class="code-string">"Build impactful solutions"</span>

<span class="code-var">me</span> = <span class="code-class">ShubhamPatel</span>()
<span class="code-func">print</span>(<span class="code-var">me</span>.get_goal())</code></pre>
          </div>
          <!-- Terminal-style output -->
          <div class="code-output">
            <span class="output-prompt">▶</span>
            <span class="output-text"> Build impactful solutions</span>
          </div>
        </div>
        
        <!-- Floating Stat Badges around the code card -->
        <div class="floating-badge badge-1">
          <i class="fas fa-code"></i>
          <span>Python Dev</span>
        </div>
        <div class="floating-badge badge-2">
          <i class="fas fa-database"></i>
          <span>Backend Focus</span>
        </div>
        <div class="floating-badge badge-3">
          <i class="fab fa-github"></i>
          <span>Open Source</span>
        </div>
      </div>
    </div>
    
    <!-- Scroll Down Indicator -->
    <div class="scroll-indicator">
      <span>Scroll Down</span>
      <div class="scroll-arrow">
        <i class="fas fa-chevron-down"></i>
      </div>
    </div>
  </section>

  <!-- ═══════════════════════════════════════════
       ABOUT SECTION
       Personal info, bio, education timeline,
       and fun facts/stats.
  ═══════════════════════════════════════════ -->
  <section class="about section" id="about">
    <div class="container">
      <!-- Section Header (used across all sections) -->
      <div class="section-header" data-aos="fade-up">
        <span class="section-tag">Get to know me</span>
        <h2 class="section-title">About <span class="accent">Me</span></h2>
        <p class="section-subtitle">Passionate developer turning ideas into elegant code</p>
      </div>
      
      <div class="about-grid">
        <!-- Left: Profile Card -->
        <div class="about-image-wrapper" data-aos="fade-right">
          <div class="profile-card">
            <!-- Avatar with initials -->
            <div class="profile-avatar">
              <div class="avatar-initials">SP</div>
              <div class="avatar-ring"></div>
              <div class="avatar-status">
                <span class="status-dot"></span>
                <span>Available</span>
              </div>
            </div>
            
            <!-- Quick Info Grid -->
            <div class="profile-info">
              <div class="info-item">
                <i class="fas fa-map-marker-alt"></i>
                <span>Indore, MP, India</span>
              </div>
              <div class="info-item">
                <i class="fas fa-briefcase"></i>
                <span>System Engineer</span>
              </div>
              <div class="info-item">
                <i class="fas fa-graduation-cap"></i>
                <span>B.Tech CS (2018-2022)</span>
              </div>
              <div class="info-item">
                <i class="fas fa-language"></i>
                <span>Hindi & English</span>
              </div>
            </div>
            
            <!-- Stats Row -->
            <div class="profile-stats">
              <div class="stat">
                <span class="stat-num counter" data-target="3">0</span>
                <span class="stat-label">Projects</span>
              </div>
              <div class="stat">
                <span class="stat-num">1+</span>
                <span class="stat-label">Year Exp.</span>
              </div>
              <div class="stat">
                <span class="stat-num">99.9%</span>
                <span class="stat-label">Uptime</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Right: Bio and Education Timeline -->
        <div class="about-content" data-aos="fade-left">
          <div class="about-bio">
            <h3>A Bit About Myself</h3>
            <p>
              I'm a <strong>Python Backend Developer</strong> based in Indore, Madhya Pradesh. 
              I specialize in building robust, scalable web applications and REST APIs that 
              power real-world products.
            </p>
            <p>
              Currently working as a <strong>System Engineer at Siddhaye Consultancy Services</strong>, 
              where I engineer and maintain internal web applications handling 
              <strong>10,000+ daily transactions</strong> with 99.9% system reliability.
            </p>
            <p>
              I'm driven by clean code principles, the MVC pattern, and delivering 
              efficient solutions to complex backend challenges. Always eager to learn 
              and contribute to meaningful projects.
            </p>
          </div>
          
          <!-- Education Timeline -->
          <div class="education-timeline">
            <h3><i class="fas fa-graduation-cap"></i> Education</h3>
            
            <div class="timeline-item">
              <div class="timeline-dot"></div>
              <div class="timeline-content">
                <span class="timeline-year">2018 – 2022</span>
                <h4>B.Tech in Computer Science Engineering</h4>
                <p>Chameli Devi Group of Institutions, Indore</p>
                <div class="timeline-tag">Computer Science</div>
              </div>
            </div>
            
            <div class="timeline-item">
              <div class="timeline-dot"></div>
              <div class="timeline-content">
                <span class="timeline-year">2018</span>
                <h4>Higher Secondary (12th Grade)</h4>
                <p>Student Ideal Academy High School</p>
                <div class="timeline-tag">Science Stream</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══════════════════════════════════════════
       SKILLS SECTION
       Technical skills displayed with animated
       progress bars and grouped by category.
  ═══════════════════════════════════════════ -->
  <section class="skills section" id="skills">
    <div class="container">
      <div class="section-header" data-aos="fade-up">
        <span class="section-tag">What I work with</span>
        <h2 class="section-title">Technical <span class="accent">Skills</span></h2>
        <p class="section-subtitle">Tools and technologies I use to bring ideas to life</p>
      </div>
      
      <!-- Skills Categories Grid -->
      <div class="skills-grid">
        <!-- Programming Languages -->
        <div class="skill-category" data-aos="fade-up" data-aos-delay="100">
          <div class="skill-category-header">
            <div class="skill-icon-wrap">
              <i class="fas fa-code"></i>
            </div>
            <h3>Programming</h3>
          </div>
          <div class="skill-items">
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fab fa-python skill-lang-icon python"></i>
                  <span>Python</span>
                </div>
                <span class="skill-percent">85%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="85"></div>
              </div>
            </div>
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fas fa-database skill-lang-icon sql"></i>
                  <span>SQL</span>
                </div>
                <span class="skill-percent">80%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="80"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Web Technologies -->
        <div class="skill-category" data-aos="fade-up" data-aos-delay="200">
          <div class="skill-category-header">
            <div class="skill-icon-wrap">
              <i class="fas fa-globe"></i>
            </div>
            <h3>Web Technologies</h3>
          </div>
          <div class="skill-items">
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fab fa-html5 skill-lang-icon html"></i>
                  <span>HTML5</span>
                </div>
                <span class="skill-percent">90%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="90"></div>
              </div>
            </div>
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fab fa-css3-alt skill-lang-icon css"></i>
                  <span>CSS3 & Bootstrap</span>
                </div>
                <span class="skill-percent">80%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="80"></div>
              </div>
            </div>
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fab fa-wordpress skill-lang-icon wp"></i>
                  <span>WordPress</span>
                </div>
                <span class="skill-percent">70%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="70"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Frameworks & Tools -->
        <div class="skill-category" data-aos="fade-up" data-aos-delay="300">
          <div class="skill-category-header">
            <div class="skill-icon-wrap">
              <i class="fas fa-tools"></i>
            </div>
            <h3>Frameworks & Tools</h3>
          </div>
          <div class="skill-items">
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fas fa-flask skill-lang-icon flask"></i>
                  <span>Flask</span>
                </div>
                <span class="skill-percent">82%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="82"></div>
              </div>
            </div>
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fab fa-git-alt skill-lang-icon git"></i>
                  <span>Git & GitHub</span>
                </div>
                <span class="skill-percent">78%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="78"></div>
              </div>
            </div>
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fas fa-terminal skill-lang-icon postman"></i>
                  <span>VS Code & Postman</span>
                </div>
                <span class="skill-percent">85%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="85"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Databases -->
        <div class="skill-category" data-aos="fade-up" data-aos-delay="400">
          <div class="skill-category-header">
            <div class="skill-icon-wrap">
              <i class="fas fa-database"></i>
            </div>
            <h3>Databases</h3>
          </div>
          <div class="skill-items">
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fas fa-database skill-lang-icon mysql"></i>
                  <span>MySQL</span>
                </div>
                <span class="skill-percent">80%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="80"></div>
              </div>
            </div>
            <div class="skill-item">
              <div class="skill-info">
                <div class="skill-name-wrap">
                  <i class="fas fa-leaf skill-lang-icon sqlite"></i>
                  <span>SQLite</span>
                </div>
                <span class="skill-percent">85%</span>
              </div>
              <div class="skill-bar">
                <div class="skill-fill" data-width="85"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Core Concepts as Tags -->
        <div class="skill-category concepts-card" data-aos="fade-up" data-aos-delay="500">
          <div class="skill-category-header">
            <div class="skill-icon-wrap">
              <i class="fas fa-brain"></i>
            </div>
            <h3>Core Concepts</h3>
          </div>
          <div class="concept-tags">
            <span class="concept-tag"><i class="fas fa-cube"></i> OOP</span>
            <span class="concept-tag"><i class="fas fa-network-wired"></i> REST API</span>
            <span class="concept-tag"><i class="fas fa-layer-group"></i> MVC Pattern</span>
            <span class="concept-tag"><i class="fas fa-sitemap"></i> Data Structures</span>
            <span class="concept-tag"><i class="fas fa-shield-alt"></i> Debugging</span>
            <span class="concept-tag"><i class="fas fa-project-diagram"></i> System Design</span>
            <span class="concept-tag"><i class="fas fa-code-branch"></i> Version Control</span>
            <span class="concept-tag"><i class="fas fa-exchange-alt"></i> CRUD Operations</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══════════════════════════════════════════
       PROJECTS SECTION
       Showcase of work experience and personal
       projects with tech stacks and GitHub links.
  ═══════════════════════════════════════════ -->
  <section class="projects section" id="projects">
    <div class="container">
      <div class="section-header" data-aos="fade-up">
        <span class="section-tag">What I've built</span>
        <h2 class="section-title">My <span class="accent">Projects</span></h2>
        <p class="section-subtitle">A showcase of my work, skills, and problem-solving abilities</p>
      </div>
      
      <!-- Work Experience Card (Featured) -->
      <div class="work-experience" data-aos="fade-up">
        <div class="work-badge">💼 Work Experience</div>
        <div class="work-card">
          <div class="work-header">
            <div class="work-logo">
              <i class="fas fa-building"></i>
            </div>
            <div class="work-meta">
              <h3>System Engineer</h3>
              <span class="work-company">Siddhaye Consultancy Services</span>
              <span class="work-period">Aug 2025 – Present</span>
            </div>
            <span class="work-status">Current</span>
          </div>
          <div class="work-achievements">
            <div class="achievement">
              <i class="fas fa-check-circle"></i>
              <span>Engineered and maintained <strong>3 internal web applications</strong>, improving team efficiency by <strong>20%</strong></span>
            </div>
            <div class="achievement">
              <i class="fas fa-check-circle"></i>
              <span>Designed backend solutions handling <strong>10,000+ daily user transactions</strong></span>
            </div>
            <div class="achievement">
              <i class="fas fa-check-circle"></i>
              <span>Implemented <strong>RESTful APIs</strong> supporting frontend and system integrations</span>
            </div>
            <div class="achievement">
              <i class="fas fa-check-circle"></i>
              <span>Maintained <strong>99.9% system reliability</strong> through proactive debugging and issue resolution</span>
            </div>
          </div>
          <div class="work-tech">
            <span class="tech-badge">Python</span>
            <span class="tech-badge">Flask</span>
            <span class="tech-badge">REST APIs</span>
            <span class="tech-badge">MySQL</span>
            <span class="tech-badge">SQLite</span>
            <span class="tech-badge">Git</span>
          </div>
        </div>
      </div>
      
      <!-- Personal Projects Grid -->
      <div class="projects-grid">
        <!-- Project 1: Personal Finance Manager -->
        <div class="project-card featured-project" data-aos="fade-up" data-aos-delay="100">
          <div class="project-header">
            <div class="project-icon">
              <i class="fas fa-wallet"></i>
            </div>
            <div class="project-links">
              <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="project-link" title="View on GitHub">
                <i class="fab fa-github"></i>
              </a>
              <span class="project-star">⭐ Featured</span>
            </div>
          </div>
          
          <div class="project-content">
            <h3>Personal Finance Manager</h3>
            <p class="project-type">Full-Stack Web Application</p>
            <p class="project-desc">
              A comprehensive personal finance management web application built with Python/Flask 
              and SQLite. Features complete CRUD operations for transactions, automated database 
              backup/restore functionality, and data export capabilities.
            </p>
            
            <ul class="project-features">
              <li><i class="fas fa-check"></i> Full CRUD for financial transactions</li>
              <li><i class="fas fa-check"></i> Automated database backup & restore</li>
              <li><i class="fas fa-check"></i> Data export functionality</li>
              <li><i class="fas fa-check"></i> Form validation & exception handling</li>
              <li><i class="fas fa-check"></i> Responsive Bootstrap UI</li>
            </ul>
          </div>
          
          <div class="project-tech">
            <span class="tech-tag python">Python</span>
            <span class="tech-tag flask">Flask</span>
            <span class="tech-tag sqlite">SQLite</span>
            <span class="tech-tag html">HTML</span>
            <span class="tech-tag css">Bootstrap</span>
          </div>
          
          <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="project-cta">
            <i class="fab fa-github"></i>
            View on GitHub
            <i class="fas fa-arrow-right"></i>
          </a>
        </div>
        
        <!-- Project 2: Influencer Hub -->
        <div class="project-card" data-aos="fade-up" data-aos-delay="200">
          <div class="project-header">
            <div class="project-icon">
              <i class="fas fa-users"></i>
            </div>
            <div class="project-links">
              <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="project-link" title="View on GitHub">
                <i class="fab fa-github"></i>
              </a>
              <span class="project-college-tag">🎓 College Project</span>
            </div>
          </div>
          
          <div class="project-content">
            <h3>Influencer Hub</h3>
            <p class="project-type">Web Design & CMS</p>
            <p class="project-desc">
              A responsive web platform for influencer profiles and campaign management. 
              Built with HTML/CSS and integrated with WordPress CMS for easy content 
              management and user interaction features.
            </p>
            
            <ul class="project-features">
              <li><i class="fas fa-check"></i> Responsive influencer profile pages</li>
              <li><i class="fas fa-check"></i> WordPress CMS integration</li>
              <li><i class="fas fa-check"></i> Campaign management system</li>
              <li><i class="fas fa-check"></i> User interaction features</li>
            </ul>
          </div>
          
          <div class="project-tech">
            <span class="tech-tag html">HTML</span>
            <span class="tech-tag css">CSS</span>
            <span class="tech-tag wp">WordPress</span>
          </div>
          
          <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="project-cta">
            <i class="fab fa-github"></i>
            View on GitHub
            <i class="fas fa-arrow-right"></i>
          </a>
        </div>
        
        <!-- Project 3: REST API Systems (Work) -->
        <div class="project-card" data-aos="fade-up" data-aos-delay="300">
          <div class="project-header">
            <div class="project-icon">
              <i class="fas fa-server"></i>
            </div>
            <div class="project-links">
              <span class="work-project-tag">🏢 Professional</span>
            </div>
          </div>
          
          <div class="project-content">
            <h3>Internal Web Applications</h3>
            <p class="project-type">Enterprise Backend Systems</p>
            <p class="project-desc">
              Engineered 3 internal web applications at Siddhaye Consultancy Services. 
              Built customized backend solutions for data processing and implemented RESTful 
              APIs to support frontend integrations.
            </p>
            
            <ul class="project-features">
              <li><i class="fas fa-check"></i> 10,000+ daily transactions processed</li>
              <li><i class="fas fa-check"></i> RESTful API architecture</li>
              <li><i class="fas fa-check"></i> 99.9% system uptime maintained</li>
              <li><i class="fas fa-check"></i> 20% team efficiency improvement</li>
            </ul>
          </div>
          
          <div class="project-tech">
            <span class="tech-tag python">Python</span>
            <span class="tech-tag flask">Flask</span>
            <span class="tech-tag mysql">MySQL</span>
            <span class="tech-tag rest">REST API</span>
          </div>
          
          <div class="project-cta-private">
            <i class="fas fa-lock"></i>
            Private / Confidential
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══════════════════════════════════════════
       RESUME SECTION
       Resume download, key highlights, and
       a visual summary of experience.
  ═══════════════════════════════════════════ -->
  <section class="resume section" id="resume">
    <div class="container">
      <div class="section-header" data-aos="fade-up">
        <span class="section-tag">Career overview</span>
        <h2 class="section-title">My <span class="accent">Resume</span></h2>
        <p class="section-subtitle">A snapshot of my professional journey and qualifications</p>
      </div>
      
      <div class="resume-layout">
        <!-- Left: Download Card -->
        <div class="resume-download-card" data-aos="fade-right">
          <div class="resume-icon-big">
            <i class="fas fa-file-pdf"></i>
          </div>
          <h3>Shubham Patel</h3>
          <p class="resume-subtitle">Python Backend Developer</p>
          <p class="resume-desc">
            My full resume includes detailed work experience, projects, skills, 
            and educational background. 
          </p>
          <a href="https://www.genspark.ai/api/files/s/d50Ov76s" download="Shubham_Patel_Resume.pdf" class="btn btn-primary btn-download" id="downloadBtn">
            <i class="fas fa-download"></i>
            Download Resume (PDF)
          </a>
          <div class="resume-format-note">
            <i class="fas fa-info-circle"></i>
            PDF format • Updated 2025
          </div>
        </div>
        
        <!-- Right: Career Timeline -->
        <div class="career-timeline" data-aos="fade-left">
          <h3>Career Highlights</h3>
          
          <!-- Work Experience Item -->
          <div class="career-item experience">
            <div class="career-indicator">
              <div class="career-dot work-dot"></div>
              <div class="career-line"></div>
            </div>
            <div class="career-details">
              <span class="career-type">💼 Work Experience</span>
              <h4>System Engineer</h4>
              <p class="career-org">Siddhaye Consultancy Services</p>
              <span class="career-period">Aug 2025 – Present</span>
              <p class="career-summary">
                Building and maintaining web applications, REST APIs, and backend systems 
                in a professional environment.
              </p>
            </div>
          </div>
          
          <!-- Education Item -->
          <div class="career-item education">
            <div class="career-indicator">
              <div class="career-dot edu-dot"></div>
              <div class="career-line"></div>
            </div>
            <div class="career-details">
              <span class="career-type">🎓 Education</span>
              <h4>B.Tech – Computer Science</h4>
              <p class="career-org">Chameli Devi Group of Institutions</p>
              <span class="career-period">2018 – 2022</span>
              <p class="career-summary">
                Four-year degree in Computer Science Engineering with focus on 
                software development, databases, and system design.
              </p>
            </div>
          </div>
          
          <!-- Key Achievements -->
          <div class="career-item achievement-item">
            <div class="career-indicator">
              <div class="career-dot achievement-dot"></div>
            </div>
            <div class="career-details">
              <span class="career-type">🏆 Key Achievements</span>
              <h4>Notable Milestones</h4>
              <div class="achievement-list">
                <div class="achievement-pill">📈 20% Efficiency Boost</div>
                <div class="achievement-pill">⚡ 10K+ Daily Transactions</div>
                <div class="achievement-pill">✅ 99.9% System Uptime</div>
                <div class="achievement-pill">🔧 3 Apps Engineered</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══════════════════════════════════════════
       CONTACT SECTION
       Contact form (submits to /api/contact),
       direct contact info, and social links.
  ═══════════════════════════════════════════ -->
  <section class="contact section" id="contact">
    <div class="container">
      <div class="section-header" data-aos="fade-up">
        <span class="section-tag">Get in touch</span>
        <h2 class="section-title">Contact <span class="accent">Me</span></h2>
        <p class="section-subtitle">Have a project in mind? Let's talk. I respond within 24 hours.</p>
      </div>
      
      <div class="contact-layout">
        <!-- Left: Contact Info Cards -->
        <div class="contact-info" data-aos="fade-right">
          <div class="contact-greeting">
            <h3>Let's Build Something Great Together!</h3>
            <p>
              I'm currently open to new opportunities, freelance projects, or just a friendly 
              chat about technology. Feel free to reach out through any of the channels below.
            </p>
          </div>
          
          <div class="contact-cards">
            <div class="contact-card">
              <div class="contact-card-icon email-icon">
                <i class="fas fa-envelope"></i>
              </div>
              <div>
                <p class="contact-card-label">Email</p>
                <a href="mailto:patelshubham1000@gmail.com" class="contact-card-value">patelshubham1000@gmail.com</a>
              </div>
            </div>
            
            <div class="contact-card">
              <div class="contact-card-icon phone-icon">
                <i class="fas fa-phone"></i>
              </div>
              <div>
                <p class="contact-card-label">Phone</p>
                <a href="tel:+919669004503" class="contact-card-value">+91 9669004503</a>
              </div>
            </div>
            
            <div class="contact-card">
              <div class="contact-card-icon location-icon">
                <i class="fas fa-map-marker-alt"></i>
              </div>
              <div>
                <p class="contact-card-label">Location</p>
                <span class="contact-card-value">Indore, Madhya Pradesh, India</span>
              </div>
            </div>
            
            <div class="contact-card">
              <div class="contact-card-icon github-icon">
                <i class="fab fa-github"></i>
              </div>
              <div>
                <p class="contact-card-label">GitHub</p>
                <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="contact-card-value">Shubham1000patel</a>
              </div>
            </div>
          </div>
          
          <!-- Response Time Banner -->
          <div class="response-banner">
            <i class="fas fa-clock"></i>
            <span>Typical response time: <strong>within 24 hours</strong></span>
          </div>
        </div>
        
        <!-- Right: Contact Form -->
        <div class="contact-form-wrapper" data-aos="fade-left">
          <div class="form-card">
            <h3><i class="fas fa-paper-plane"></i> Send a Message</h3>
            
            <!-- 
              Contact Form
              - Submits to POST /api/contact via JavaScript (no page reload)
              - Data is stored in Cloudflare D1 SQLite database
              - Displays success/error messages inline
            -->
            <form class="contact-form" id="contactForm" novalidate>
              <!-- Name & Email side by side on desktop -->
              <div class="form-row">
                <div class="form-group">
                  <label for="name">
                    <i class="fas fa-user"></i> Full Name
                  </label>
                  <input 
                    type="text" 
                    id="name" 
                    name="name" 
                    placeholder="e.g. John Doe" 
                    required 
                    maxlength="100"
                    autocomplete="name"
                  >
                  <span class="field-error" id="nameError"></span>
                </div>
                <div class="form-group">
                  <label for="email">
                    <i class="fas fa-envelope"></i> Email Address
                  </label>
                  <input 
                    type="email" 
                    id="email" 
                    name="email" 
                    placeholder="e.g. john@company.com" 
                    required 
                    maxlength="255"
                    autocomplete="email"
                  >
                  <span class="field-error" id="emailError"></span>
                </div>
              </div>
              
              <!-- Subject -->
              <div class="form-group">
                <label for="subject">
                  <i class="fas fa-tag"></i> Subject
                </label>
                <input 
                  type="text" 
                  id="subject" 
                  name="subject" 
                  placeholder="e.g. Job Opportunity / Project Collaboration" 
                  required 
                  maxlength="200"
                >
                <span class="field-error" id="subjectError"></span>
              </div>
              
              <!-- Message -->
              <div class="form-group">
                <label for="message">
                  <i class="fas fa-comment-alt"></i> Message
                </label>
                <textarea 
                  id="message" 
                  name="message" 
                  rows="6" 
                  placeholder="Tell me about your project, opportunity, or just say hi..." 
                  required 
                  maxlength="5000"
                ></textarea>
                <div class="char-counter">
                  <span id="charCount">0</span>/5000 characters
                </div>
                <span class="field-error" id="messageError"></span>
              </div>
              
              <!-- Submit Button -->
              <button type="submit" class="btn btn-primary btn-full" id="submitBtn">
                <i class="fas fa-paper-plane"></i>
                <span id="submitText">Send Message</span>
              </button>
              
              <!-- Success / Error Alert -->
              <div class="form-alert" id="formAlert" role="alert"></div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══════════════════════════════════════════
       FOOTER
       Professional footer with social links,
       quick navigation, and copyright notice.
  ═══════════════════════════════════════════ -->
  <footer class="footer">
    <div class="footer-container">
      <div class="footer-grid">
        <!-- Brand Column -->
        <div class="footer-brand">
          <div class="footer-logo">Shubham<span class="accent">.</span></div>
          <p class="footer-tagline">Python Backend Developer building robust, scalable solutions.</p>
          <div class="footer-socials">
            <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener noreferrer" class="footer-social" title="GitHub">
              <i class="fab fa-github"></i>
            </a>
            <a href="mailto:patelshubham1000@gmail.com" class="footer-social" title="Email">
              <i class="fas fa-envelope"></i>
            </a>
            <a href="https://www.linkedin.com/in/shubham-patel" target="_blank" rel="noopener noreferrer" class="footer-social" title="LinkedIn">
              <i class="fab fa-linkedin"></i>
            </a>
            <a href="tel:+919669004503" class="footer-social" title="Phone">
              <i class="fas fa-phone"></i>
            </a>
          </div>
        </div>
        
        <!-- Quick Links Column -->
        <div class="footer-links">
          <h4>Quick Links</h4>
          <ul>
            <li><a href="#home"><i class="fas fa-chevron-right"></i> Home</a></li>
            <li><a href="#about"><i class="fas fa-chevron-right"></i> About</a></li>
            <li><a href="#skills"><i class="fas fa-chevron-right"></i> Skills</a></li>
            <li><a href="#projects"><i class="fas fa-chevron-right"></i> Projects</a></li>
            <li><a href="#contact"><i class="fas fa-chevron-right"></i> Contact</a></li>
          </ul>
        </div>
        
        <!-- Tech Stack Column -->
        <div class="footer-tech">
          <h4>Tech Stack</h4>
          <ul>
            <li><i class="fab fa-python"></i> Python & Flask</li>
            <li><i class="fas fa-database"></i> MySQL & SQLite</li>
            <li><i class="fas fa-code"></i> HTML, CSS, Bootstrap</li>
            <li><i class="fab fa-git-alt"></i> Git & GitHub</li>
            <li><i class="fas fa-network-wired"></i> REST APIs</li>
          </ul>
        </div>
      </div>
      
      <div class="footer-bottom">
        <p>&copy; 2025 <strong>Shubham Patel</strong>. All rights reserved.</p>
        <p class="footer-built">
          <i class="fas fa-heart" style="color: #ef4444;"></i> 
          Built with Hono & TypeScript on Cloudflare Pages
        </p>
      </div>
    </div>
  </footer>
  
  <!-- Back to Top Button -->
  <button class="back-to-top" id="backToTop" title="Back to top" aria-label="Back to top">
    <i class="fas fa-chevron-up"></i>
  </button>

  <!-- ═══════════════════════════════════════════
       JAVASCRIPT
       Our main JS file handles:
       - Theme toggle (dark/light mode)
       - Navigation active states & scroll effects
       - Typewriter animation for hero section
       - Skill bar animations (triggered on scroll)
       - Contact form AJAX submission
       - Back-to-top button
       - Loading screen dismissal
  ═══════════════════════════════════════════ -->
  <script src="/static/app.js"></script>
</body>
</html>`

  return c.html(html)
})

export default app
