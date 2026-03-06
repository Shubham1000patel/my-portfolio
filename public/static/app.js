/**
 * ═══════════════════════════════════════════════════════════════════
 * SHUBHAM PATEL PORTFOLIO - MAIN JAVASCRIPT
 * 
 * This file handles all interactive features:
 * 
 * 1.  Loader Dismissal         - Hides the splash screen after load
 * 2.  Theme Toggle             - Dark ↔ Light mode with localStorage
 * 3.  Navbar Scroll Effects    - Becomes opaque + active link highlight
 * 4.  Mobile Menu              - Hamburger toggle for mobile nav
 * 5.  Typewriter Effect        - Hero section animated role text
 * 6.  Particle Background      - Floating dots in hero section
 * 7.  Scroll Animations (AOS)  - Elements animate in as you scroll
 * 8.  Skill Bar Animations     - Progress bars fill when in viewport
 * 9.  Counter Animation        - Numbers count up when in viewport
 * 10. Contact Form             - AJAX submission to /api/contact
 * 11. Back to Top Button       - Shows/hides and scrolls to top
 * 12. Active Nav Highlight     - Highlights current section in navbar
 * ═══════════════════════════════════════════════════════════════════
 */

'use strict';

// ─────────────────────────────────────────────────────────────────
// 1. LOADER - Hide the splash screen after page loads
// ─────────────────────────────────────────────────────────────────
/**
 * The loader is shown by default in HTML. After the page finishes
 * loading (DOMContentLoaded), we wait 1.8s then fade it out.
 * The CSS handles the actual fade animation via .hidden class.
 */
window.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('loader');
  if (loader) {
    setTimeout(() => {
      loader.classList.add('hidden');
      // Remove from DOM after animation completes to avoid blocking clicks
      setTimeout(() => loader.remove(), 600);
    }, 1800);
  }

  // Initialize all features when DOM is ready
  initTheme();
  initNavbar();
  initMobileMenu();
  initTypewriter();
  initParticles();
  initScrollAnimations();
  initSkillBars();
  initCounters();
  initContactForm();
  initBackToTop();
  initSmoothScroll();
});


// ─────────────────────────────────────────────────────────────────
// 2. THEME TOGGLE - Dark ↔ Light Mode
// ─────────────────────────────────────────────────────────────────
/**
 * Theme is stored in localStorage so it persists between page visits.
 * We toggle the [data-theme] attribute on the <html> element.
 * All CSS colors are defined as variables that change based on this attribute.
 */
function initTheme() {
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const htmlEl = document.documentElement;

  // Read saved theme from localStorage, default to 'dark'
  const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
  htmlEl.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme, themeIcon);

  if (!themeToggle) return;

  themeToggle.addEventListener('click', () => {
    const currentTheme = htmlEl.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    // Apply theme with a smooth transition
    htmlEl.setAttribute('data-theme', newTheme);
    localStorage.setItem('portfolio-theme', newTheme);
    updateThemeIcon(newTheme, themeIcon);

    // Add a brief "press" animation to the button
    themeToggle.style.transform = 'scale(0.85) rotate(20deg)';
    setTimeout(() => {
      themeToggle.style.transform = '';
    }, 200);
  });
}

/**
 * Updates the icon inside the theme toggle button.
 * Shows 🌙 moon icon when in dark mode (click to switch to light)
 * Shows ☀️ sun icon when in light mode (click to switch to dark)
 */
function updateThemeIcon(theme, iconEl) {
  if (!iconEl) return;
  if (theme === 'dark') {
    iconEl.className = 'fas fa-sun';  // In dark mode, show sun to switch to light
    iconEl.parentElement.title = 'Switch to light mode';
  } else {
    iconEl.className = 'fas fa-moon'; // In light mode, show moon to switch to dark
    iconEl.parentElement.title = 'Switch to dark mode';
  }
}


// ─────────────────────────────────────────────────────────────────
// 3. NAVBAR - Scroll effects and active link management
// ─────────────────────────────────────────────────────────────────
/**
 * The navbar becomes "sticky" with a glass-morphism background
 * when the user scrolls down past a threshold.
 * 
 * We also track which section is currently visible using
 * IntersectionObserver to highlight the correct nav link.
 */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  // Add glass background when scrolled down more than 50px
  const handleNavScroll = () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll(); // Run once on load in case page starts scrolled

  // Track active section for nav link highlighting
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('data-section') === id);
          });
        }
      });
    },
    {
      rootMargin: '-20% 0px -70% 0px', // Trigger when section is 20% into view
      threshold: 0
    }
  );

  sections.forEach(section => sectionObserver.observe(section));
}


// ─────────────────────────────────────────────────────────────────
// 4. MOBILE MENU - Hamburger toggle
// ─────────────────────────────────────────────────────────────────
/**
 * On mobile, the nav links are hidden by default.
 * Clicking the hamburger button slides them down.
 * Clicking a nav link or outside the menu closes it.
 */
function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  if (!hamburger || !navLinks) return;

  // Toggle menu open/closed
  hamburger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = navLinks.classList.contains('open');
    navLinks.classList.toggle('open', !isOpen);
    hamburger.classList.toggle('active', !isOpen);
    hamburger.setAttribute('aria-expanded', String(!isOpen));
  });

  // Close menu when a nav link is clicked (navigate to section)
  navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.classList.remove('active');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });

  // Close menu when clicking outside of it
  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
      navLinks.classList.remove('open');
      hamburger.classList.remove('active');
    }
  });
}


// ─────────────────────────────────────────────────────────────────
// 5. TYPEWRITER EFFECT - Hero section animated roles
// ─────────────────────────────────────────────────────────────────
/**
 * Cycles through an array of role descriptions in the hero section.
 * Creates a realistic typing effect by adding/removing characters
 * one at a time with randomized delays.
 * 
 * Loop: Type full word → Pause → Delete → Next word → Repeat
 */
function initTypewriter() {
  const roleTextEl = document.getElementById('roleText');
  if (!roleTextEl) return;

  // Roles to cycle through
  const roles = [
    'Python Developer',
    'Backend Engineer',
    'Flask Framework Expert',
    'REST API Builder',
    'Database Architect',
    'Problem Solver'
  ];

  let roleIndex = 0;       // Which role we're currently typing
  let charIndex = 0;       // Which character we're at in the current role
  let isDeleting = false;  // Whether we're currently deleting
  let isPaused = false;    // Whether we're pausing between type/delete phases

  function type() {
    const currentRole = roles[roleIndex];

    if (isPaused) {
      isPaused = false;
      setTimeout(type, 500);
      return;
    }

    if (isDeleting) {
      // Remove one character
      charIndex--;
      roleTextEl.textContent = currentRole.substring(0, charIndex);

      if (charIndex === 0) {
        // Finished deleting → move to next role
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        setTimeout(type, 400); // Pause before typing next role
        return;
      }

      // Delete at slightly faster speed than typing
      setTimeout(type, 50 + Math.random() * 30);

    } else {
      // Add one character
      charIndex++;
      roleTextEl.textContent = currentRole.substring(0, charIndex);

      if (charIndex === currentRole.length) {
        // Finished typing → pause, then start deleting
        isPaused = true;
        isDeleting = true;
        setTimeout(type, 2000); // Pause 2s before deleting
        return;
      }

      // Type with natural variation in speed
      setTimeout(type, 80 + Math.random() * 60);
    }
  }

  // Start after a brief initial delay
  setTimeout(type, 1500);
}


// ─────────────────────────────────────────────────────────────────
// 6. PARTICLE BACKGROUND - Hero floating dots
// ─────────────────────────────────────────────────────────────────
/**
 * Creates small floating particle dots in the hero section.
 * Each particle has a random position, size, speed, and delay.
 * They float upward and fade out using CSS animations.
 */
function initParticles() {
  const container = document.getElementById('heroParticles');
  if (!container) return;

  const particleCount = 25; // Number of particles

  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';

    // Random properties for each particle
    const size = Math.random() * 3 + 1;      // Size: 1-4px
    const left = Math.random() * 100;         // Left position: 0-100%
    const delay = Math.random() * 15;         // Animation start delay: 0-15s
    const duration = Math.random() * 10 + 8; // Animation duration: 8-18s
    const opacity = Math.random() * 0.5 + 0.1; // Opacity: 0.1-0.6

    particle.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${left}%;
      bottom: -10px;
      opacity: ${opacity};
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
    `;

    container.appendChild(particle);
  }
}


// ─────────────────────────────────────────────────────────────────
// 7. SCROLL ANIMATIONS (Custom AOS - Animate On Scroll)
// ─────────────────────────────────────────────────────────────────
/**
 * We implement a lightweight custom AOS (Animate on Scroll) system
 * instead of using the full AOS library to keep bundle size small.
 * 
 * Elements with [data-aos] attribute start hidden (defined in CSS)
 * and get the .aos-animate class when they enter the viewport.
 * The CSS transitions handle the actual animation.
 */
function initScrollAnimations() {
  const animatedElements = document.querySelectorAll('[data-aos]');
  if (!animatedElements.length) return;

  const observerOptions = {
    threshold: 0.1,                  // Trigger when 10% of element is visible
    rootMargin: '0px 0px -60px 0px'  // Slight bottom offset
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = entry.target.getAttribute('data-aos-delay') || 0;
        setTimeout(() => {
          entry.target.classList.add('aos-animate');
        }, parseInt(delay));
        // Stop observing after animation plays (better performance)
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  animatedElements.forEach(el => observer.observe(el));
}


// ─────────────────────────────────────────────────────────────────
// 8. SKILL BAR ANIMATIONS - Progress bars fill on scroll
// ─────────────────────────────────────────────────────────────────
/**
 * Skill progress bars start at 0% width (CSS default).
 * When the skills section scrolls into view, we animate
 * the bars to their target width (stored in data-width attribute).
 * 
 * CSS transition handles the smooth animation:
 * transition: width 1.2s cubic-bezier(0.4, 0, 0.2, 1)
 */
function initSkillBars() {
  const skillFills = document.querySelectorAll('.skill-fill');
  if (!skillFills.length) return;

  const skillObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const skillSection = entry.target;
          // Find all skill bars within this section and animate them
          skillSection.querySelectorAll('.skill-fill').forEach((bar, index) => {
            const targetWidth = bar.getAttribute('data-width') || 0;
            // Stagger the animations slightly for a nice cascading effect
            setTimeout(() => {
              bar.style.width = targetWidth + '%';
            }, index * 120);
          });
          skillObserver.unobserve(skillSection);
        }
      });
    },
    { threshold: 0.2 }
  );

  // Observe the skills section container
  const skillsSection = document.getElementById('skills');
  if (skillsSection) {
    skillObserver.observe(skillsSection);
  }
}


// ─────────────────────────────────────────────────────────────────
// 9. COUNTER ANIMATION - Numbers count up on scroll
// ─────────────────────────────────────────────────────────────────
/**
 * Elements with class .counter and data-target="N" will animate
 * from 0 to N when they enter the viewport.
 * Uses requestAnimationFrame for smooth 60fps animation.
 */
function initCounters() {
  const counters = document.querySelectorAll('.counter');
  if (!counters.length) return;

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach(counter => counterObserver.observe(counter));
}

/**
 * Animates a counter element from 0 to its data-target value.
 * @param {HTMLElement} el - The element to animate
 */
function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target') || '0', 10);
  const duration = 1500; // Animation duration in ms
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease-out: fast at start, slows at end
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(eased * target);

    el.textContent = current;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}


// ─────────────────────────────────────────────────────────────────
// 10. CONTACT FORM - AJAX submission with validation
// ─────────────────────────────────────────────────────────────────
/**
 * Handles the contact form without page reload (AJAX).
 * 
 * Flow:
 * 1. User fills form and clicks Submit
 * 2. We validate all fields client-side (immediate feedback)
 * 3. If valid, send POST request to /api/contact
 * 4. Show success or error message
 * 5. Reset form on success
 * 
 * The backend stores the message in Cloudflare D1 (SQLite) database.
 */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const nameInput    = document.getElementById('name');
  const emailInput   = document.getElementById('email');
  const subjectInput = document.getElementById('subject');
  const messageInput = document.getElementById('message');
  const submitBtn    = document.getElementById('submitBtn');
  const submitText   = document.getElementById('submitText');
  const formAlert    = document.getElementById('formAlert');
  const charCount    = document.getElementById('charCount');

  // ── Character Counter for Message ──
  if (messageInput && charCount) {
    messageInput.addEventListener('input', () => {
      const count = messageInput.value.length;
      charCount.textContent = count;
      // Turn red when approaching limit
      charCount.style.color = count > 4500 ? 'var(--error)' : 'var(--text-muted)';
    });
  }

  // ── Real-time Input Validation ──
  // Show errors as user types (after first blur/touch)
  [nameInput, emailInput, subjectInput, messageInput].forEach(input => {
    if (!input) return;
    let hasBlurred = false;

    input.addEventListener('blur', () => {
      hasBlurred = true;
      validateField(input);
    });

    input.addEventListener('input', () => {
      if (hasBlurred) validateField(input);
    });
  });

  // ── Form Submit Handler ──
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // Prevent default HTML form submission

    // Validate all fields and collect any errors
    const isNameValid    = validateField(nameInput);
    const isEmailValid   = validateField(emailInput);
    const isSubjectValid = validateField(subjectInput);
    const isMessageValid = validateField(messageInput);

    // If any field is invalid, stop here
    if (!isNameValid || !isEmailValid || !isSubjectValid || !isMessageValid) {
      // Shake the form to indicate error
      form.style.animation = 'none';
      form.offsetHeight; // Trigger reflow
      form.style.animation = 'shake 0.4s ease';
      return;
    }

    // ── Send Request ──
    setSubmitLoading(true, submitBtn, submitText);
    hideAlert(formAlert);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name:    nameInput.value.trim(),
          email:   emailInput.value.trim(),
          subject: subjectInput.value.trim(),
          message: messageInput.value.trim(),
        }),
      });

      const data = await response.json();

      if (data.success) {
        // ✅ Success
        showAlert(formAlert, 'success', '✅ ' + data.message);
        form.reset();
        if (charCount) charCount.textContent = '0';
        // Scroll to the alert so user sees the success message
        formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        // ❌ API returned an error
        showAlert(formAlert, 'error', '❌ ' + (data.error || 'Something went wrong. Please try again.'));
      }

    } catch (error) {
      // ❌ Network error
      console.error('Contact form error:', error);
      showAlert(formAlert, 'error', '❌ Network error. Please check your connection and try again.');
    } finally {
      setSubmitLoading(false, submitBtn, submitText);
    }
  });
}

/**
 * Validates a single form field and shows/hides its error message.
 * @param {HTMLElement} input - The input/textarea element to validate
 * @returns {boolean} - Whether the field is valid
 */
function validateField(input) {
  if (!input) return false;

  const fieldId = input.id;
  const errorEl = document.getElementById(fieldId + 'Error');
  const value = input.value.trim();

  let errorMessage = '';

  switch (fieldId) {
    case 'name':
      if (!value) {
        errorMessage = 'Please enter your full name.';
      } else if (value.length < 2) {
        errorMessage = 'Name must be at least 2 characters.';
      } else if (value.length > 100) {
        errorMessage = 'Name cannot exceed 100 characters.';
      }
      break;

    case 'email':
      if (!value) {
        errorMessage = 'Please enter your email address.';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errorMessage = 'Please enter a valid email address.';
      }
      break;

    case 'subject':
      if (!value) {
        errorMessage = 'Please enter a subject.';
      } else if (value.length < 3) {
        errorMessage = 'Subject must be at least 3 characters.';
      } else if (value.length > 200) {
        errorMessage = 'Subject cannot exceed 200 characters.';
      }
      break;

    case 'message':
      if (!value) {
        errorMessage = 'Please enter your message.';
      } else if (value.length < 10) {
        errorMessage = 'Message must be at least 10 characters.';
      } else if (value.length > 5000) {
        errorMessage = 'Message cannot exceed 5000 characters.';
      }
      break;
  }

  // Update UI
  if (errorEl) {
    errorEl.textContent = errorMessage;
  }

  if (errorMessage) {
    input.classList.add('error');
    return false;
  } else {
    input.classList.remove('error');
    return true;
  }
}

/**
 * Shows/hides the loading state on the submit button.
 */
function setSubmitLoading(isLoading, btn, textEl) {
  if (!btn || !textEl) return;
  if (isLoading) {
    btn.classList.add('loading');
    btn.disabled = true;
    textEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
    textEl.innerHTML = 'Send Message';
  }
}

/**
 * Shows the form alert with success or error styling.
 */
function showAlert(alertEl, type, message) {
  if (!alertEl) return;
  alertEl.className = 'form-alert ' + type;
  alertEl.innerHTML = message;
  alertEl.style.display = 'flex';
}

/**
 * Hides the form alert.
 */
function hideAlert(alertEl) {
  if (!alertEl) return;
  alertEl.style.display = 'none';
  alertEl.className = 'form-alert';
}


// ─────────────────────────────────────────────────────────────────
// 11. BACK TO TOP BUTTON
// ─────────────────────────────────────────────────────────────────
/**
 * A "scroll to top" button appears in the bottom-right corner
 * when the user has scrolled down more than 400px.
 * Clicking it smoothly scrolls back to the top.
 */
function initBackToTop() {
  const backToTopBtn = document.getElementById('backToTop');
  if (!backToTopBtn) return;

  // Show/hide based on scroll position
  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add('visible');
    } else {
      backToTopBtn.classList.remove('visible');
    }
  }, { passive: true });

  // Scroll to top when clicked
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}


// ─────────────────────────────────────────────────────────────────
// 12. SMOOTH SCROLL - Enhanced scroll for anchor links
// ─────────────────────────────────────────────────────────────────
/**
 * Intercepts clicks on # anchor links and adds smooth scrolling
 * with proper offset for the fixed navbar height.
 */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();

      // Account for the fixed navbar height
      const navbarHeight = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--navbar-height') || '70'
      );

      const targetPos = targetEl.getBoundingClientRect().top + window.scrollY - navbarHeight;
      window.scrollTo({ top: targetPos, behavior: 'smooth' });
    });
  });
}


// ─────────────────────────────────────────────────────────────────
// UTILITY: Add keyframe animation for form shake effect
// ─────────────────────────────────────────────────────────────────
/**
 * We inject a shake keyframe animation into the page for form error feedback.
 * This is done in JavaScript since it's a one-time utility animation.
 */
(function addShakeAnimation() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0);   }
      20%       { transform: translateX(-6px); }
      40%       { transform: translateX(6px);  }
      60%       { transform: translateX(-4px); }
      80%       { transform: translateX(4px);  }
    }
  `;
  document.head.appendChild(style);
})();


// ─────────────────────────────────────────────────────────────────
// UTILITY: Debounce function for performance-sensitive listeners
// ─────────────────────────────────────────────────────────────────
/**
 * Debounce limits how often a function can fire.
 * Useful for scroll/resize events that fire many times per second.
 * 
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} - Debounced version
 */
function debounce(fn, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

// Performance: Use passive event listeners for scroll
// (already done above with { passive: true })

// ─────────────────────────────────────────────────────────────────
// ANALYTICS / EASTER EGG (console greeting for devs)
// ─────────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  console.log('%c👋 Hi there, fellow developer!', 'font-size: 18px; font-weight: bold; color: #6366f1;');
  console.log('%cYou found the console! This portfolio is built with:', 'color: #94a3b8;');
  console.log('%c• Hono (Edge Framework) + TypeScript', 'color: #10b981;');
  console.log('%c• Cloudflare Pages (Edge Deployment)', 'color: #f97316;');
  console.log('%c• Cloudflare D1 (SQLite Database)', 'color: #3b82f6;');
  console.log('%c• Vanilla JS (No frameworks needed!)', 'color: #a855f7;');
  console.log('%cCheck out the code at: github.com/Shubham1000patel', 'color: #6366f1; font-weight: bold;');
});
