/* ════════════════════════════════════════════════════════════
   ADMIN DASHBOARD JAVASCRIPT  (admin.js)
   Features: Login gate, Tab switching, CRUD for Projects,
   Blog Posts, Contact message management
════════════════════════════════════════════════════════════ */

'use strict';

let TOKEN = '';

// ── Escape HTML ──
function esc(s) {
  if (typeof s !== 'string') return s ?? '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Clock ──
function startClock() {
  const el = document.getElementById('admTime');
  if (!el) return;
  const tick = () => el.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  tick();
  setInterval(tick, 1000);
}

// ════════════════════════════════════════════════════════════
// LOGIN
// ════════════════════════════════════════════════════════════
function doLogin() {
  const pass = document.getElementById('loginPass').value.trim();
  const err  = document.getElementById('loginErr');
  if (!pass) { err.textContent = 'Please enter your password.'; return; }

  TOKEN = pass;

  // Test credentials with a real API call
  fetch('/api/admin/contacts', {
    headers: { 'Authorization': 'Bearer ' + TOKEN }
  }).then(r => {
    if (r.ok) {
      document.getElementById('loginGate').style.display = 'none';
      document.getElementById('dashboard').style.display = 'grid';
      startClock();
      initDashboard();
    } else {
      TOKEN = '';
      err.textContent = 'Invalid password. Please try again.';
      document.getElementById('loginPass').value = '';
    }
  }).catch(() => {
    err.textContent = 'Connection error. Please try again.';
  });
}

// Allow Enter key in password field
document.getElementById('loginPass')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});

function doLogout() {
  TOKEN = '';
  document.getElementById('dashboard').style.display = 'none';
  document.getElementById('loginGate').style.display = 'flex';
  document.getElementById('loginPass').value = '';
  document.getElementById('loginErr').textContent = '';
}

window.doLogin  = doLogin;
window.doLogout = doLogout;

// ════════════════════════════════════════════════════════════
// TABS
// ════════════════════════════════════════════════════════════
function initTabs() {
  document.querySelectorAll('.adm-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.adm-link').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.adm-tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + tab)?.classList.add('active');
      document.getElementById('pageTitle').textContent =
        { overview:'Overview', messages:'Messages', projects:'Projects', blog:'Blog Posts' }[tab] || tab;

      if (tab === 'messages') loadMessages();
      else if (tab === 'projects') loadAdmProjects();
      else if (tab === 'blog') loadAdmBlog();
    });
  });

  // Sidebar toggle (mobile)
  document.getElementById('sidebarToggle')?.addEventListener('click', () => {
    document.getElementById('admSidebar').classList.toggle('open');
  });
}

// ════════════════════════════════════════════════════════════
// DASHBOARD INIT
// ════════════════════════════════════════════════════════════
async function initDashboard() {
  initTabs();
  await loadOverview();
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json', ...(opts.headers || {}) }
  });
  return res.json();
}

// ════════════════════════════════════════════════════════════
// OVERVIEW
// ════════════════════════════════════════════════════════════
async function loadOverview() {
  try {
    const [contData, projData, blogData] = await Promise.all([
      api('/api/admin/contacts'),
      api('/api/projects'),
      api('/api/blog')
    ]);

    const contacts = contData.data || [];
    const unread   = contacts.filter(c => !c.is_read).length;

    document.getElementById('ov-msg').textContent    = contacts.length;
    document.getElementById('ov-unread').textContent = unread;
    document.getElementById('ov-proj').textContent   = (projData.data || []).length;
    document.getElementById('ov-posts').textContent  = (blogData.data || []).length;
    document.getElementById('unreadBadge').textContent = unread;
    document.getElementById('unreadBadge').style.display = unread > 0 ? 'flex' : 'none';

    // Recent messages (latest 5)
    const recent = contacts.slice(0, 5);
    const wrap   = document.getElementById('recentMsgs');
    wrap.innerHTML = recent.length
      ? recent.map(m => msgCardHTML(m)).join('')
      : '<p style="color:var(--t3);font-size:.88rem">No messages yet.</p>';

    attachMsgClick(wrap);
  } catch (e) {
    console.error(e);
  }
}

// ════════════════════════════════════════════════════════════
// MESSAGES
// ════════════════════════════════════════════════════════════
async function loadMessages() {
  const wrap = document.getElementById('msgList');
  wrap.innerHTML = '<p style="color:var(--t3);padding:20px">Loading...</p>';

  try {
    const data = await api('/api/admin/contacts');
    const msgs = data.data || [];
    wrap.innerHTML = msgs.length
      ? msgs.map(m => msgCardHTML(m)).join('')
      : '<p style="color:var(--t3);padding:20px">No messages received yet.</p>';
    attachMsgClick(wrap);
  } catch {
    wrap.innerHTML = '<p style="color:#ef4444;padding:20px">Failed to load messages.</p>';
  }
}

function msgCardHTML(m) {
  const date = new Date(m.created_at).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
  return `
    <div class="msg-card${!m.is_read ? ' unread' : ''}" data-id="${m.id}" data-read="${m.is_read}">
      <div class="msg-hdr">
        ${!m.is_read ? '<span class="msg-unread-dot"></span>' : ''}
        <span class="msg-name">${esc(m.name)}</span>
        <span class="msg-email">${esc(m.email)}</span>
        <span class="msg-date">${date}</span>
      </div>
      <div class="msg-subject">${esc(m.subject)}</div>
      <div class="msg-body">${esc(m.message)}</div>
    </div>`;
}

function attachMsgClick(wrap) {
  wrap.querySelectorAll('.msg-card').forEach(card => {
    card.addEventListener('click', async () => {
      const id   = card.dataset.id;
      const read = card.dataset.read === '1';
      if (!read) {
        await api(`/api/admin/contacts/${id}/read`, { method: 'PUT' });
        card.classList.remove('unread');
        card.dataset.read = '1';
        card.querySelector('.msg-unread-dot')?.remove();
        // Update badge
        const badge = document.getElementById('unreadBadge');
        const cur   = parseInt(badge.textContent || '0');
        const next  = Math.max(0, cur - 1);
        badge.textContent = next;
        badge.style.display = next > 0 ? 'flex' : 'none';
        document.getElementById('ov-unread').textContent = next;
      }
    });
  });
}

// ════════════════════════════════════════════════════════════
// PROJECTS ADMIN
// ════════════════════════════════════════════════════════════
async function loadAdmProjects() {
  const wrap = document.getElementById('projAdmList');
  wrap.innerHTML = '<p style="color:var(--t3);padding:20px">Loading...</p>';

  try {
    const data = await api('/api/projects');
    const list = data.data || [];
    wrap.innerHTML = list.length
      ? list.map(p => `
        <div class="adm-item-card">
          <div class="aic-info">
            <div class="aic-title">${esc(p.title)}</div>
            <div class="aic-meta">
              <span><i class="fas fa-tag"></i>${p.category}</span>
              <span><i class="fas fa-code"></i>${(p.tech_stack || []).slice(0,3).join(', ')}</span>
              ${p.featured ? '<span class="featured-badge">⭐ Featured</span>' : ''}
            </div>
          </div>
          <div class="aic-actions">
            <button class="aic-btn" onclick="editProject(${p.id})"><i class="fas fa-edit"></i> Edit</button>
            <button class="aic-btn del" onclick="deleteProject(${p.id}, this)"><i class="fas fa-trash"></i> Delete</button>
          </div>
        </div>`).join('')
      : '<p style="color:var(--t3);padding:20px">No projects yet.</p>';
  } catch {
    wrap.innerHTML = '<p style="color:#ef4444;padding:20px">Failed to load projects.</p>';
  }
}

// Add project button
document.getElementById('addProjBtn')?.addEventListener('click', () => {
  document.getElementById('projModalTitle').textContent = 'Add Project';
  document.getElementById('projForm').reset();
  document.getElementById('pId').value = '';
  document.getElementById('pFeatured').checked = false;
  openModal('projModal');
});

async function editProject(id) {
  const data = await api('/api/projects');
  const proj = (data.data || []).find(p => p.id == id);
  if (!proj) return;

  document.getElementById('projModalTitle').textContent = 'Edit Project';
  document.getElementById('pId').value         = proj.id;
  document.getElementById('pTitle').value      = proj.title;
  document.getElementById('pDesc').value       = proj.description;
  document.getElementById('pTech').value       = (proj.tech_stack || []).join(', ');
  document.getElementById('pGithub').value     = proj.github_url || '';
  document.getElementById('pLive').value       = proj.live_url || '';
  document.getElementById('pCat').value        = proj.category;
  document.getElementById('pOrder').value      = proj.sort_order || 0;
  document.getElementById('pFeatured').checked = !!proj.featured;
  openModal('projModal');
}

async function deleteProject(id, btn) {
  if (!confirm('Delete this project? This cannot be undone.')) return;
  btn.disabled = true; btn.textContent = '...';
  await api(`/api/admin/projects/${id}`, { method: 'DELETE' });
  loadAdmProjects();
}

document.getElementById('projForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const id   = document.getElementById('pId').value;
  const tech = document.getElementById('pTech').value.split(',').map(s => s.trim()).filter(Boolean);
  const body = {
    title:       document.getElementById('pTitle').value,
    description: document.getElementById('pDesc').value,
    tech_stack:  tech,
    github_url:  document.getElementById('pGithub').value,
    live_url:    document.getElementById('pLive').value,
    category:    document.getElementById('pCat').value,
    sort_order:  parseInt(document.getElementById('pOrder').value) || 0,
    featured:    document.getElementById('pFeatured').checked,
  };

  try {
    if (id) {
      await api(`/api/admin/projects/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api('/api/admin/projects', { method: 'POST', body: JSON.stringify(body) });
    }
    closeModal('projModal');
    loadAdmProjects();
  } catch {
    alert('Failed to save project.');
  }
});

window.editProject   = editProject;
window.deleteProject = deleteProject;

// ════════════════════════════════════════════════════════════
// BLOG ADMIN
// ════════════════════════════════════════════════════════════
async function loadAdmBlog() {
  const wrap = document.getElementById('blogAdmList');
  wrap.innerHTML = '<p style="color:var(--t3);padding:20px">Loading...</p>';

  try {
    // Get all posts (admin, so use a direct query workaround via /api/blog)
    const data = await api('/api/blog');
    const list = data.data || [];
    wrap.innerHTML = list.length
      ? list.map(p => {
          const date = new Date(p.created_at).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
          return `
            <div class="adm-item-card">
              <div class="aic-info">
                <div class="aic-title">${esc(p.title)}</div>
                <div class="aic-meta">
                  <span><i class="fas fa-calendar"></i>${date}</span>
                  <span><i class="fas fa-eye"></i>${p.views || 0} views</span>
                  <span class="aic-published ${p.published ? 'published' : 'draft'}">${p.published ? '✅ Published' : '📝 Draft'}</span>
                </div>
              </div>
              <div class="aic-actions">
                <button class="aic-btn" onclick="editPost(${p.id})"><i class="fas fa-edit"></i> Edit</button>
                <button class="aic-btn del" onclick="deletePost(${p.id}, this)"><i class="fas fa-trash"></i> Delete</button>
              </div>
            </div>`;
        }).join('')
      : '<p style="color:var(--t3);padding:20px">No blog posts yet. Create your first post!</p>';
  } catch {
    wrap.innerHTML = '<p style="color:#ef4444;padding:20px">Failed to load blog posts.</p>';
  }
}

document.getElementById('addPostBtn')?.addEventListener('click', () => {
  document.getElementById('blogModalTitle').textContent = 'New Blog Post';
  document.getElementById('blogForm').reset();
  document.getElementById('bId').value = '';
  document.getElementById('bPublished').checked = false;
  openModal('blogModal');
});

async function editPost(id) {
  const data = await api('/api/blog');
  const post = (data.data || []).find(p => p.id == id);
  if (!post) return;

  // Fetch full post content
  const full = await api(`/api/blog/${post.slug}`);
  const p    = full.data || post;

  document.getElementById('blogModalTitle').textContent = 'Edit Post';
  document.getElementById('bId').value          = p.id;
  document.getElementById('bTitle').value       = p.title;
  document.getElementById('bExcerpt').value     = p.excerpt;
  document.getElementById('bContent').value     = p.content;
  document.getElementById('bTags').value        = (p.tags || []).join(', ');
  document.getElementById('bPublished').checked = !!p.published;
  openModal('blogModal');
}

async function deletePost(id, btn) {
  if (!confirm('Delete this blog post permanently?')) return;
  btn.disabled = true; btn.textContent = '...';
  await api(`/api/admin/blog/${id}`, { method: 'DELETE' });
  loadAdmBlog();
}

document.getElementById('blogForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const id   = document.getElementById('bId').value;
  const tags = document.getElementById('bTags').value.split(',').map(s => s.trim()).filter(Boolean);
  const body = {
    title:     document.getElementById('bTitle').value,
    excerpt:   document.getElementById('bExcerpt').value,
    content:   document.getElementById('bContent').value,
    tags:      tags,
    published: document.getElementById('bPublished').checked,
  };

  try {
    if (id) {
      await api(`/api/admin/blog/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api('/api/admin/blog', { method: 'POST', body: JSON.stringify(body) });
    }
    closeModal('blogModal');
    loadAdmBlog();
  } catch (err) {
    alert('Failed to save post: ' + (err.message || 'Unknown error'));
  }
});

window.editPost   = editPost;
window.deletePost = deletePost;

// ════════════════════════════════════════════════════════════
// MODAL HELPERS
// ════════════════════════════════════════════════════════════
function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.style.display = 'flex'; document.body.style.overflow = 'hidden'; }
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) { m.style.display = 'none'; document.body.style.overflow = ''; }
}

window.openModal  = openModal;
window.closeModal = closeModal;

// Close modals on overlay click
document.querySelectorAll('.adm-modal').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); });
});

// ESC to close
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.adm-modal').forEach(m => closeModal(m.id));
  }
});
