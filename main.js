/**
 * SD STUDIO — main.js
 * Interactive experience controller
 * Features:
 *  1. Custom lerp cursor with mix-blend-mode: difference
 *  2. Staggered hero letter reveal
 *  3. IntersectionObserver reveal animations
 *  4. Parallax columns with independent speeds + 3D tilt
 *  5. Menu toggle with overlay animation
 *  6. Smooth anchor scroll
 */

;(function () {
  'use strict';

  /* ────────────────────────────────
     2. HERO LETTER REVEAL (STAGGERED)
     ──────────────────────────────── */
  function splitAndRevealHero() {
    const words = document.querySelectorAll('.hero-word');

    words.forEach((wordEl, wordIdx) => {
      const text = wordEl.textContent.trim();
      wordEl.textContent = '';

      const chars = text.split('');
      chars.forEach((char, charIdx) => {
        const wrap = document.createElement('span');
        wrap.className = 'reveal-wrap';
        wrap.style.display = 'inline-block';
        wrap.style.overflow = 'hidden';
        wrap.style.verticalAlign = 'bottom';

        const inner = document.createElement('span');
        inner.className = 'reveal-char';
        inner.textContent = char === ' ' ? '\u00A0' : char;

        // Each word starts after the previous word's last char
        const baseDelay = wordIdx * 80;
        const charDelay = charIdx * 55;
        inner.style.transitionDelay = `${baseDelay + charDelay}ms`;

        wrap.appendChild(inner);
        wordEl.appendChild(wrap);
      });
    });

    // Trigger reveal on next frame (allow DOM to paint)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.querySelectorAll('.reveal-char').forEach(c => {
          c.classList.add('is-visible');
        });
      });
    });
  }

  splitAndRevealHero();


  /* ────────────────────────────────
     3. INTERSECTION OBSERVER REVEALS
  ──────────────────────────────── */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // For word-level reveal spans
        entry.target.querySelectorAll('.reveal-word').forEach((word, i) => {
          setTimeout(() => word.classList.add('is-visible'), i * 120);
        });
        // For fade-in-up elements
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -60px 0px'
  });

  // Observe all reveal-word containers
  document.querySelectorAll('.reveal-wrap').forEach(el => {
    // Assign initial state only to elements NOT in hero (hero triggers immediately)
    if (!el.closest('#hero')) {
      revealObserver.observe(el.parentElement || el);
    }
  });

  // Trigger hero subtitle words immediately after hero chars
  setTimeout(() => {
    document.querySelectorAll('#hero .reveal-word').forEach((word, i) => {
      setTimeout(() => word.classList.add('is-visible'), i * 150 + 600);
    });
  }, 100);

  // Observe fade-in-up elements
  document.querySelectorAll('.fade-in-up').forEach(el => {
    revealObserver.observe(el);
  });

  // Observe section headings with reveal-wrap
  document.querySelectorAll('#intro, #projects, #parallax-grid').forEach(section => {
    const wrapObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.querySelectorAll('.reveal-word').forEach((word, i) => {
            setTimeout(() => word.classList.add('is-visible'), i * 120);
          });
          wrapObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    wrapObserver.observe(section);
  });


  /* ────────────────────────────────
     4. PARALLAX TILT GRID
  ──────────────────────────────── */
  const parallaxCols = document.querySelectorAll('.parallax-col');
  const parallaxSection = document.getElementById('parallax-grid');

  let ticking = false;

  function updateParallax() {
    if (!parallaxSection) return;

    const sectionRect = parallaxSection.getBoundingClientRect();
    const viewH = window.innerHeight;

    // Only run when section is at least partially visible
    if (sectionRect.bottom < 0 || sectionRect.top > viewH) {
      ticking = false;
      return;
    }

    // How far the section center is from viewport center (normalised -1 to 1)
    const sectionCenter = sectionRect.top + sectionRect.height / 2;
    const progress = (viewH / 2 - sectionCenter) / (viewH / 2 + sectionRect.height / 2);

    parallaxCols.forEach(col => {
      const speed = parseFloat(col.dataset.speed) || 1.0;
      // Vertical offset: faster columns move more
      const offset = progress * 80 * (speed - 1.0);
      col.style.transform = `translateY(${offset}px)`;
    });

    // 3D tilt per card: lean forward entering, lean back exiting
    const parallaxItems = parallaxSection.querySelectorAll('.parallax-item');
    parallaxItems.forEach(item => {
      const rect = item.getBoundingClientRect();
      const itemCenter = rect.top + rect.height / 2;

      // 0 = center of viewport, -1 = top, 1 = bottom
      const t = (itemCenter - viewH / 2) / (viewH / 2);

      // Clamp and map: entering from bottom = lean forward (positive rotateX)
      // exiting top = lean back (negative rotateX)
      const tilt = Math.max(-12, Math.min(12, t * -12));
      item.style.transform = `perspective(1000px) rotateX(${tilt}deg)`;
    });

    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateParallax);
      ticking = true;
    }
  }, { passive: true });

  // Initial call
  updateParallax();


  /* ────────────────────────────────
     5. MENU TOGGLE
  ──────────────────────────────── */
  const menuToggle = document.getElementById('menu-toggle');
  const menuOverlay = document.getElementById('menu-overlay');
  let menuOpen = false;

  function openMenu() {
    menuOpen = true;
    if (menuToggle) {
      menuToggle.classList.add('is-open');
      menuToggle.setAttribute('aria-expanded', 'true');
    }
    if (menuOverlay) {
      menuOverlay.classList.add('is-open');
      menuOverlay.setAttribute('aria-hidden', 'false');
    }
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    menuOpen = false;
    if (menuToggle) {
      menuToggle.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
    if (menuOverlay) {
      menuOverlay.classList.remove('is-open');
      menuOverlay.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      menuOpen ? closeMenu() : openMenu();
    });
  }

  // Close menu when clicking nav links
  if (menuOverlay) {
    menuOverlay.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });
  }

  // Close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) closeMenu();
  });


  /* ────────────────────────────────
     6. SMOOTH ANCHOR SCROLL
  ──────────────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const navHeight = document.getElementById('nav').offsetHeight;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    });
  });


  /* ────────────────────────────────
     7. STATS COUNTER ANIMATION
  ──────────────────────────────── */
  function animateCounter(el, target, suffix, duration) {
    const start = performance.now();
    const startValue = 0;

    function update(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out expo
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = Math.round(startValue + (target - startValue) * eased);
      el.textContent = current + suffix;
      if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
  }

  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const statValues = entry.target.querySelectorAll('.stat-value');
        statValues.forEach(el => {
          const text = el.textContent.trim();
          const match = text.match(/^(\d+)(.*)$/);
          if (match) {
            const number = parseInt(match[1]);
            const suffix = match[2];
            animateCounter(el, number, suffix, 1500);
          }
        });
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  const statsSection = document.getElementById('stats');
  if (statsSection) statsObserver.observe(statsSection);




  /* ────────────────────────────────
     8. SHINY TEXT INITIALIZER
     Reads data-shiny-delay and data-shiny-speed
     from each [data-shiny] element and applies
     them as inline CSS custom properties so
     every element can have unique timings.
     ──────────────────────────────── */
  function initShinyText() {
    const elements = document.querySelectorAll('[data-shiny]');
    if (!elements.length) return;

    elements.forEach(el => {
      // Apply delay from data attribute → CSS var
      const delay = el.getAttribute('data-shiny-delay');
      if (delay !== null) {
        el.style.setProperty('--shiny-delay', `${delay}s`);
      }

      // Apply custom speed from data attribute → CSS var
      const speed = el.getAttribute('data-shiny-speed');
      if (speed !== null) {
        el.style.setProperty('--shiny-duration', `${speed}s`);
      }

      // Pause animation until element enters the viewport,
      // then resume — avoids wasted GPU on off-screen elements
      el.style.animationPlayState = 'paused';

      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          el.style.animationPlayState = 'running';
          observer.unobserve(el);
        }
      }, { threshold: 0.1 });

      observer.observe(el);
    });
  }

  /* ────────────────────────────────
     9. SERVICE ICON GRID ENTRANCE
     Mirrors framer-motion staggerChildren
     from service-grid.tsx React component
     ──────────────────────────────── */
  function initServiceIconGrid() {
    const grid = document.querySelector('.service-icon-grid');
    if (!grid) return;

    const items = grid.querySelectorAll('.service-icon-item');
    if (!items.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          // Trigger each item in sequence — CSS transition-delay handles timing
          items.forEach(item => item.classList.add('is-visible'));
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    observer.observe(grid);
  }

  initShinyText();
  initServiceIconGrid();

})();
