/* ═══════════════════════════════════════════════════════════════
   SHUBHAM PATEL PORTFOLIO — MAIN JAVASCRIPT v3.0 (app.js)
   Features: Particle canvas, Typewriter, Animated skill bars,
   AOS scroll animations, GitHub API integration, Blog modal,
   Contact form, Dark/Light theme, Custom cursor, Smooth UX
═══════════════════════════════════════════════════════════════ */
'use strict';

// ── BOOT ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initCursor();
  initNavbar();
  initTheme();
  initHeroCanvas();
  initTypewriter();
  initAOS();
  initSkillBars();
  initStatCounters();
  initProjects();
  initGitHub();
  initBlog();
  initContactForm();
  initBackToTop();
  initBlogModal();
  initMobileMenu();
  initParallax();
});

/* ════════════════════════════════════════════════════════════
   LOADER
════════════════════════════════════════════════════════════ */
function initLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;
  const hide = () => loader.classList.add('out');
  window.addEventListener('load', () => setTimeout(hide, 600));
  setTimeout(hide, 3500);
}

/* ════════════════════════════════════════════════════════════
   CUSTOM CURSOR
════════════════════════════════════════════════════════════ */
function initCursor() {
  const cur = document.getElementById('cursor');
  const fol = document.getElementById('cursor-follower');
  if (!cur || !fol || window.matchMedia('(pointer:coarse)').matches) return;

  let mx = -200, my = -200, fx = -200, fy = -200;
  let raf;

  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  const tick = () => {
    cur.style.left = mx + 'px'; cur.style.top = my + 'px';
    fx += (mx - fx) * 0.11;
    fy += (my - fy) * 0.11;
    fol.style.left = fx + 'px'; fol.style.top = fy + 'px';
    raf = requestAnimationFrame(tick);
  };
  tick();

  document.addEventListener('mouseleave', () => {
    cur.style.opacity = '0'; fol.style.opacity = '0';
  });
  document.addEventListener('mouseenter', () => {
    cur.style.opacity = '1'; fol.style.opacity = '1';
  });

  // grow on hover
  document.addEventListener('mouseover', e => {
    if (e.target.closest('a,button,.tc,.proj-card,.blog-card,.pf-btn,.cinfo-item')) {
      cur.style.width  = '18px'; cur.style.height = '18px';
      fol.style.width  = '52px'; fol.style.height = '52px';
      fol.style.opacity = '.4';
    } else {
      cur.style.width  = '10px'; cur.style.height = '10px';
      fol.style.width  = '34px'; fol.style.height = '34px';
      fol.style.opacity = '1';
    }
  });
}

/* ════════════════════════════════════════════════════════════
   NAVBAR
════════════════════════════════════════════════════════════ */
function initNavbar() {
  const nav = document.getElementById('navbar');
  const links = document.querySelectorAll('.nl');
  if (!nav) return;

  // scrolled class for glass effect
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
    // active link highlight
    const sections = document.querySelectorAll('section[id]');
    let current = '';
    sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - 120) current = s.id;
    });
    links.forEach(l => l.classList.toggle('active', l.dataset.s === current));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // smooth scroll on link click
  links.forEach(l => {
    l.addEventListener('click', e => {
      e.preventDefault();
      const target = document.getElementById(l.dataset.s);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      // close mobile menu
      const nl = document.getElementById('navLinks');
      const mb = document.getElementById('menuBtn');
      if (nl) { nl.classList.remove('open'); if (mb) mb.classList.remove('open'); }
    });
  });
}

/* ════════════════════════════════════════════════════════════
   MOBILE MENU
════════════════════════════════════════════════════════════ */
function initMobileMenu() {
  const btn = document.getElementById('menuBtn');
  const nl  = document.getElementById('navLinks');
  if (!btn || !nl) return;
  btn.addEventListener('click', () => {
    btn.classList.toggle('open');
    nl.classList.toggle('open');
  });
}

/* ════════════════════════════════════════════════════════════
   THEME TOGGLE
════════════════════════════════════════════════════════════ */
function initTheme() {
  const btn = document.getElementById('themeBtn');
  const ico = document.getElementById('themeIco');
  if (!btn) return;

  const apply = (t) => {
    document.documentElement.setAttribute('data-theme', t);
    if (ico) {
      ico.className = t === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
    localStorage.setItem('theme', t);
  };

  const saved = localStorage.getItem('theme') ||
    (window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  apply(saved);

  btn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    apply(cur === 'dark' ? 'light' : 'dark');
  });
}

/* ════════════════════════════════════════════════════════════
   HERO CANVAS — interactive particle web
════════════════════════════════════════════════════════════ */
function initHeroCanvas() {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [], mouse = { x: -1000, y: -1000 };

  const resize = () => {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
    buildParticles();
  };

  const buildParticles = () => {
    const count = Math.floor((W * H) / 14000);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .5, vy: (Math.random() - .5) * .5,
      r: Math.random() * 2 + 1,
      alpha: Math.random() * .6 + .2,
    }));
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const pColor = isDark ? '165,180,252' : '99,102,241';

    particles.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;

      // mouse repulsion
      const dx = p.x - mouse.x, dy = p.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 100) {
        p.x += dx * .04; p.y += dy * .04;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${pColor},${p.alpha})`;
      ctx.fill();

      // lines to nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const d = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (d < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y); ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(${pColor},${(1 - d/130) * .18})`;
          ctx.lineWidth = .8;
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(draw);
  };

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  resize();
  draw();
}

/* ════════════════════════════════════════════════════════════
   TYPEWRITER EFFECT
════════════════════════════════════════════════════════════ */
function initTypewriter() {
  const el = document.getElementById('roleTyped');
  if (!el) return;
  const phrases = [
    'REST APIs',
    'Flask Apps',
    'Python Scripts',
    'Database Systems',
    'Scalable Backends',
    'Clean Code',
  ];
  let pi = 0, ci = 0, del = false;
  const speed = { type: 80, delete: 40, pause: 1800 };

  const tick = () => {
    const word = phrases[pi];
    if (!del) {
      el.textContent = word.slice(0, ++ci);
      if (ci === word.length) { del = true; return setTimeout(tick, speed.pause); }
    } else {
      el.textContent = word.slice(0, --ci);
      if (ci === 0) { del = false; pi = (pi + 1) % phrases.length; return setTimeout(tick, 400); }
    }
    setTimeout(tick, del ? speed.delete : speed.type);
  };
  setTimeout(tick, 800);
}

/* ════════════════════════════════════════════════════════════
   AOS — Animate On Scroll (lightweight custom impl)
════════════════════════════════════════════════════════════ */
function initAOS() {
  const els = document.querySelectorAll('[data-aos]');
  if (!els.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const delay = e.target.dataset.aosDelay || 0;
        setTimeout(() => e.target.classList.add('aos-animate'), Number(delay));
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach(el => io.observe(el));
}

/* ════════════════════════════════════════════════════════════
   SKILL BARS
════════════════════════════════════════════════════════════ */
function initSkillBars() {
  const bars = document.querySelectorAll('.sk-bar');
  if (!bars.length) return;

  const animate = (bar) => {
    const w = bar.dataset.width;
    bar.style.width = w + '%';
    const pctEl = bar.closest('.sk-item')?.querySelector('.sk-pct');
    if (pctEl) {
      const target = parseInt(w);
      let curr = 0;
      const step = () => {
        curr = Math.min(curr + 2, target);
        pctEl.textContent = curr + '%';
        if (curr < target) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  };

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const delay = e.target.closest('.sk-item')?.dataset.aosDelay || 0;
        setTimeout(() => animate(e.target), Number(delay) + 200);
        io.unobserve(e.target);
      }
    });
  }, { threshold: .3 });

  bars.forEach(b => io.observe(b));
}

/* ════════════════════════════════════════════════════════════
   STAT COUNTERS
════════════════════════════════════════════════════════════ */
function initStatCounters() {
  const items = document.querySelectorAll('.stat-n[data-count]');
  if (!items.length) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el      = e.target;
      const target  = parseFloat(el.dataset.count);
      const suffix  = el.dataset.suffix || '';
      const dur     = 2000;
      const start   = performance.now();
      const isInt   = Number.isInteger(target);

      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        const val  = target * ease;
        el.textContent = (isInt ? Math.round(val) : val.toFixed(1)) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      io.unobserve(el);
    });
  }, { threshold:.4 });

  items.forEach(el => io.observe(el));
}

/* ════════════════════════════════════════════════════════════
   PARALLAX (subtle)
════════════════════════════════════════════════════════════ */
function initParallax() {
  const glow1 = document.querySelector('.hero-glow-1');
  const glow2 = document.querySelector('.hero-glow-2');
  if (!glow1 || !glow2) return;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    glow1.style.transform = `translateY(${y * .12}px)`;
    glow2.style.transform = `translateY(${y * -.08}px)`;
  }, { passive: true });
}

/* ════════════════════════════════════════════════════════════
   PROJECTS
════════════════════════════════════════════════════════════ */
async function initProjects() {
  const grid = document.getElementById('projGrid');
  if (!grid) return;

  let projects = [];

  try {
    const res  = await fetch('/api/projects');
    const data = await res.json();
    if (data.success && data.data.length) {
      projects = data.data;
    } else {
      projects = getDefaultProjects();
    }
  } catch {
    projects = getDefaultProjects();
  }

  renderProjects(projects, 'all');

  // filter buttons
  document.querySelectorAll('.pf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pf-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderProjects(projects, btn.dataset.filter);
    });
  });
}

function getDefaultProjects() {
  return [
    {
      id:1, title:'Personal Finance Manager',
      description:'A full-stack Python/Flask web application for managing personal finances with CRUD operations, CSV export, automated backup/restore, and robust data validation.',
      tech_stack:['Python','Flask','SQLite','HTML','CSS','Bootstrap'],
      github_url:'https://github.com/Shubham1000patel',
      live_url: null, category:'personal', featured:1,
      emoji:'💰'
    },
    {
      id:2, title:'Internal Web Apps @ SCS',
      description:'Built and maintained 3 internal web applications handling 10,000+ daily transactions with REST API integration and 99.9% system uptime.',
      tech_stack:['Python','Flask','MySQL','REST API','Git'],
      github_url: null, live_url: null, category:'professional', featured:1,
      emoji:'🏢'
    },
    {
      id:3, title:'Influencer Hub',
      description:'Responsive influencer profile showcase built with HTML, CSS, and WordPress. Clean design with mobile-first approach and SEO optimization.',
      tech_stack:['HTML','CSS','WordPress','Bootstrap','SEO'],
      github_url:'https://github.com/Shubham1000patel',
      live_url: null, category:'personal', featured:0,
      emoji:'📱'
    },
    {
      id:4, title:'REST API Service',
      description:'Designed and implemented RESTful API endpoints following MVC architecture with proper authentication, error handling, and documentation.',
      tech_stack:['Python','Flask','REST API','JSON','Postman'],
      github_url:'https://github.com/Shubham1000patel',
      live_url: null, category:'professional', featured:0,
      emoji:'🔌'
    },
    {
      id:5, title:'Database Automation Scripts',
      description:'Python automation scripts for database management including automated backups, data validation, and scheduled task execution with error reporting.',
      tech_stack:['Python','SQLite','MySQL','OOP','Automation'],
      github_url:'https://github.com/Shubham1000patel',
      live_url: null, category:'personal', featured:0,
      emoji:'⚙️'
    },
  ];
}

function renderProjects(projects, filter) {
  const grid = document.getElementById('projGrid');
  if (!grid) return;

  const filtered = filter === 'all'
    ? projects
    : projects.filter(p => p.category === filter);

  if (!filtered.length) {
    grid.innerHTML = `<div class="proj-loading">
      <i class="fas fa-folder-open"></i> No projects in this category yet.
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map((p, i) => {
    const tech = Array.isArray(p.tech_stack)
      ? p.tech_stack
      : (p.tech_stack ? p.tech_stack.split(',').map(t => t.trim()) : []);

    const catColors = {
      professional:'rgba(16,185,129,.8)',
      personal:    'rgba(99,102,241,.8)',
      college:     'rgba(245,158,11,.8)',
    };
    const catBg = catColors[p.category] || catColors.personal;
    const emoji = p.emoji || getProjectEmoji(p.category);

    return `
    <div class="proj-card" data-aos="fade-up" data-aos-delay="${i * 80}">
      <div class="proj-img-wrap">
        <div class="proj-placeholder">${emoji}</div>
        <span class="proj-cat-badge" style="background:${catBg}">${p.category}</span>
        ${p.featured ? '<span class="proj-featured-badge"><i class="fas fa-star"></i> Featured</span>' : ''}
      </div>
      <div class="proj-body">
        <h3 class="proj-title">${escHtml(p.title)}</h3>
        <p class="proj-desc">${escHtml(p.description)}</p>
        <div class="proj-tech">
          ${tech.map(t => `<span class="proj-tech-tag">${escHtml(t)}</span>`).join('')}
        </div>
        <div class="proj-links">
          ${p.github_url
            ? `<a href="${p.github_url}" target="_blank" rel="noopener" class="pl-btn">
                <i class="fab fa-github"></i> Code
               </a>`
            : ''}
          ${p.live_url
            ? `<a href="${p.live_url}" target="_blank" rel="noopener" class="pl-btn primary">
                <i class="fas fa-external-link-alt"></i> Live Demo
               </a>`
            : `<span class="pl-btn" style="opacity:.45;cursor:default"><i class="fas fa-lock"></i> Private</span>`}
        </div>
      </div>
    </div>`;
  }).join('');

  // re-observe new elements
  initAOS();
}

function getProjectEmoji(cat) {
  return { professional:'🏢', personal:'💡', college:'🎓' }[cat] || '🚀';
}

/* ════════════════════════════════════════════════════════════
   GITHUB
════════════════════════════════════════════════════════════ */
async function initGitHub() {
  const el = document.getElementById('ghContent');
  if (!el) return;

  try {
    const res  = await fetch('/api/github');
    const data = await res.json();

    if (!data.success || !data.data) {
      el.innerHTML = renderGhFallback();
      return;
    }

    const { login, name, bio, avatar_url, html_url, public_repos, followers, following, repos } = data.data;

    const langColors = {
      Python:'#3572A5', JavaScript:'#f1e05a', TypeScript:'#2b7489',
      HTML:'#e34c26', CSS:'#563d7c', Shell:'#89e051',
      Java:'#b07219', 'C++':'#f34b7d', Go:'#00ADD8',
    };

    el.innerHTML = `
    <div class="gh-profile-card" data-aos="fade-up">
      ${avatar_url
        ? `<img src="${avatar_url}" alt="${name}" class="gh-avatar" loading="lazy">`
        : `<div class="gh-avatar-placeholder">${(name||login||'S')[0]}</div>`}
      <div class="gh-info">
        <div class="gh-name">${name || login}</div>
        <div class="gh-bio">${bio || 'Python Backend Developer — building robust APIs & systems.'}</div>
        <div class="gh-stats">
          <div class="gh-stat"><span class="gh-stat-n">${public_repos}</span><span class="gh-stat-l">Repositories</span></div>
          <div class="gh-stat"><span class="gh-stat-n">${followers}</span><span class="gh-stat-l">Followers</span></div>
          <div class="gh-stat"><span class="gh-stat-n">${following}</span><span class="gh-stat-l">Following</span></div>
        </div>
      </div>
      <a href="${html_url}" target="_blank" rel="noopener" class="gh-profile-link">
        <i class="fab fa-github"></i> View Profile
      </a>
    </div>

    <div class="gh-repos-grid">
      ${repos.map((r, i) => {
        const lc = langColors[r.language] || '#6366f1';
        return `
        <a href="${r.url}" target="_blank" rel="noopener" class="gh-repo-card" data-aos="zoom-in" data-aos-delay="${i * 80}">
          <div class="gh-repo-name">
            <i class="fas fa-code-branch" style="color:var(--a2)"></i>
            ${escHtml(r.name)}
          </div>
          <p class="gh-repo-desc">${escHtml(r.description || 'No description provided.')}</p>
          <div class="gh-repo-meta">
            ${r.language ? `<span class="gh-repo-lang">
              <span class="lang-dot" style="background:${lc}"></span>${r.language}
            </span>` : ''}
            <span class="gh-repo-stars"><i class="fas fa-star"></i>${r.stars}</span>
            <span class="gh-repo-forks"><i class="fas fa-code-branch"></i>${r.forks}</span>
          </div>
        </a>`;
      }).join('')}
    </div>`;

    initAOS();
  } catch {
    el.innerHTML = renderGhFallback();
  }
}

function renderGhFallback() {
  return `
  <div class="gh-profile-card" data-aos="fade-up">
    <div class="gh-avatar-placeholder">S</div>
    <div class="gh-info">
      <div class="gh-name">Shubham Patel</div>
      <div class="gh-bio">Python Backend Developer — building robust APIs & scalable systems.</div>
      <div class="gh-stats">
        <div class="gh-stat"><span class="gh-stat-n">5+</span><span class="gh-stat-l">Repositories</span></div>
        <div class="gh-stat"><span class="gh-stat-n">—</span><span class="gh-stat-l">Followers</span></div>
      </div>
    </div>
    <a href="https://github.com/Shubham1000patel" target="_blank" rel="noopener" class="gh-profile-link">
      <i class="fab fa-github"></i> View on GitHub
    </a>
  </div>
  <p style="text-align:center;color:var(--t3);padding:32px 0">GitHub data temporarily unavailable.</p>`;
}

/* ════════════════════════════════════════════════════════════
   BLOG
════════════════════════════════════════════════════════════ */
async function initBlog() {
  const grid = document.getElementById('blogGrid');
  if (!grid) return;

  try {
    const res  = await fetch('/api/blog');
    const data = await res.json();

    if (data.success && data.data.length) {
      renderBlog(data.data);
    } else {
      grid.innerHTML = renderBlogPlaceholder();
    }
  } catch {
    grid.innerHTML = renderBlogPlaceholder();
  }
}

function renderBlog(posts) {
  const grid = document.getElementById('blogGrid');
  if (!grid) return;

  grid.innerHTML = posts.map((p, i) => {
    const tags = Array.isArray(p.tags) ? p.tags : JSON.parse(p.tags || '[]');
    const date = new Date(p.created_at).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
    const readTime = Math.ceil((p.excerpt || '').split(' ').length / 200) + ' min read';

    return `
    <article class="blog-card" data-post-id="${p.id}" data-aos="fade-up" data-aos-delay="${i * 90}">
      <div class="blog-cover">
        ${p.cover_image
          ? `<img src="${escHtml(p.cover_image)}" alt="${escHtml(p.title)}" class="blog-cover-img" loading="lazy">`
          : `<div class="blog-cover-placeholder">${getBlogEmoji(tags)}</div>`}
        <span class="blog-views-badge"><i class="fas fa-eye"></i> ${p.views}</span>
      </div>
      <div class="blog-body">
        <div class="blog-tags">
          ${tags.slice(0,3).map(t => `<span class="blog-tag">${escHtml(t)}</span>`).join('')}
        </div>
        <h3 class="blog-title">${escHtml(p.title)}</h3>
        <p class="blog-excerpt">${escHtml(p.excerpt)}</p>
        <div class="blog-meta">
          <span class="blog-date"><i class="fas fa-calendar-alt" style="margin-right:5px;color:var(--a2)"></i>${date}</span>
          <span class="blog-read-more">
            <i class="fas fa-clock" style="color:var(--a2)"></i>${readTime}
            <i class="fas fa-arrow-right" style="color:var(--a2)"></i>
          </span>
        </div>
      </div>
    </article>`;
  }).join('');

  // click to open modal
  document.querySelectorAll('.blog-card').forEach(card => {
    card.addEventListener('click', () => openBlogPost(card.dataset.postId));
  });

  initAOS();
}

function getBlogEmoji(tags) {
  const t = (tags || []).join(' ').toLowerCase();
  if (t.includes('python')) return '🐍';
  if (t.includes('flask'))  return '🌶';
  if (t.includes('sql'))    return '🗄️';
  if (t.includes('git'))    return '🌿';
  if (t.includes('api'))    return '🔌';
  return '📝';
}

function renderBlogPlaceholder() {
  return `
  <div class="blog-empty">
    <i class="fas fa-pen-nib"></i>
    <h3>Blog Posts Coming Soon</h3>
    <p>I'm working on articles about Python, Flask, REST APIs, and backend development.<br>Stay tuned!</p>
  </div>`;
}

/* ════════════════════════════════════════════════════════════
   BLOG MODAL
════════════════════════════════════════════════════════════ */
function initBlogModal() {
  const overlay = document.getElementById('blogModal');
  const closeBtn = document.getElementById('modalClose');
  if (!overlay) return;

  closeBtn?.addEventListener('click', closeBlogModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeBlogModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBlogModal(); });
}

async function openBlogPost(id) {
  const overlay = document.getElementById('blogModal');
  const content = document.getElementById('modalContent');
  if (!overlay || !content) return;

  overlay.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  content.innerHTML = '<div style="text-align:center;padding:60px"><i class="fas fa-spinner fa-spin" style="font-size:2rem;color:var(--a2)"></i></div>';

  try {
    // Try fetching by slug first from the list
    const res  = await fetch('/api/blog');
    const data = await res.json();
    const post = data.data?.find(p => String(p.id) === String(id));

    if (post) {
      const tags = Array.isArray(post.tags) ? post.tags : JSON.parse(post.tags || '[]');
      const date = new Date(post.created_at).toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' });

      // Try to fetch full content
      let fullContent = post.excerpt || '';
      try {
        const pr = await fetch(`/api/blog/${post.slug}`);
        const pd = await pr.json();
        if (pd.success) fullContent = pd.data.content || fullContent;
      } catch {}

      content.innerHTML = `
        <h2 class="modal-post-title">${escHtml(post.title)}</h2>
        <div class="modal-post-meta">
          <span><i class="fas fa-calendar"></i> ${date}</span>
          <span><i class="fas fa-eye"></i> ${post.views} views</span>
          ${tags.map(t => `<span class="blog-tag">${escHtml(t)}</span>`).join('')}
        </div>
        <div class="modal-post-content">${renderMarkdown(fullContent)}</div>`;
    } else {
      content.innerHTML = '<p style="color:var(--t3);text-align:center;padding:40px">Post not found.</p>';
    }
  } catch {
    content.innerHTML = '<p style="color:var(--t3);text-align:center;padding:40px">Could not load post.</p>';
  }
}

function closeBlogModal() {
  const overlay = document.getElementById('blogModal');
  if (overlay) overlay.style.display = 'none';
  document.body.style.overflow = '';
}

// Minimal Markdown → HTML converter
function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/## (.+)/g,'<h2>$1</h2>')
    .replace(/### (.+)/g,'<h3>$1</h3>')
    .replace(/# (.+)/g,'<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/`([^`]+)`/g,'<code>$1</code>')
    .replace(/```[\s\S]*?```/g, m => `<pre><code>${m.slice(3,-3).trim()}</code></pre>`)
    .replace(/\n\n/g,'</p><p>')
    .replace(/^(.)/,'<p>$1')
    .replace(/(.)$/,'$1</p>');
}

/* ════════════════════════════════════════════════════════════
   CONTACT FORM
════════════════════════════════════════════════════════════ */
function initContactForm() {
  const form   = document.getElementById('contactForm');
  const alert  = document.getElementById('fAlert');
  const charEl = document.getElementById('fcharCnt');
  const msgEl  = document.getElementById('fmessage');
  const submitBtn = document.getElementById('fsubmit');
  const submitTxt = document.getElementById('fsubmitTxt');
  if (!form) return;

  // character counter
  msgEl?.addEventListener('input', () => {
    if (charEl) charEl.textContent = msgEl.value.length;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name    = document.getElementById('fname')?.value.trim();
    const email   = document.getElementById('femail')?.value.trim();
    const subject = document.getElementById('fsubject')?.value.trim();
    const message = msgEl?.value.trim();

    // Clear errors
    ['fName','fEmail','fSubject','fMsg'].forEach(id => {
      const el = document.getElementById(id + 'Err');
      if (el) el.textContent = '';
    });
    const nameErr    = document.getElementById('fnameErr');
    const emailErr   = document.getElementById('femailErr');
    const subjectErr = document.getElementById('fsubjectErr');
    const msgErr     = document.getElementById('fmsgErr');

    // Validate
    let valid = true;
    if (!name)    { if (nameErr)    nameErr.textContent    = 'Name is required.';           valid = false; }
    if (!email)   { if (emailErr)   emailErr.textContent   = 'Email is required.';          valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
                  { if (emailErr)   emailErr.textContent   = 'Enter a valid email.';        valid = false; }
    if (!subject) { if (subjectErr) subjectErr.textContent = 'Subject is required.';        valid = false; }
    if (!message) { if (msgErr)     msgErr.textContent     = 'Message is required.';        valid = false; }
    else if (message.length < 10)
                  { if (msgErr)     msgErr.textContent     = 'Message too short (min 10).'; valid = false; }
    if (!valid) return;

    // Submit
    if (submitBtn) submitBtn.disabled = true;
    if (submitTxt) submitTxt.textContent = 'Sending…';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();

      if (data.success) {
        if (alert) {
          alert.className = 'f-alert success';
          alert.innerHTML = `<i class="fas fa-check-circle"></i> ${escHtml(data.message)}`;
        }
        form.reset();
        if (charEl) charEl.textContent = '0';
      } else {
        throw new Error(data.error || 'Failed to send.');
      }
    } catch (err) {
      if (alert) {
        alert.className = 'f-alert error';
        alert.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${escHtml(err.message || 'Something went wrong.')}`;
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitTxt) submitTxt.textContent = 'Send Message';
    }
  });
}

/* ════════════════════════════════════════════════════════════
   BACK TO TOP
════════════════════════════════════════════════════════════ */
function initBackToTop() {
  const btn = document.getElementById('btt');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 500);
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top:0, behavior:'smooth' }));
}

/* ════════════════════════════════════════════════════════════
   UTILITIES
════════════════════════════════════════════════════════════ */
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}
