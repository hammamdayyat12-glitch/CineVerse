const API = 'http://localhost:8000';

// ===== NAVBAR SCROLL EFFECT =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ===== ANIMATED COUNTERS =====
function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target'));
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;

  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      el.textContent = target.toLocaleString();
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(current).toLocaleString();
    }
  }, 16);
}

// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });

// ===== COUNTER OBSERVER =====
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

// ===== ENHANCED SCROLL REVEAL =====
const enhancedRevealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, index) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, index * 100);
    }
  });
}, { threshold: 0.1 });

// ===== LOAD MOVIES FROM API =====
async function loadMovies() {
  const grid = document.getElementById('movies-grid');
  const comingSoonGrid = document.getElementById('coming-soon-grid');

  grid.innerHTML = Array(6).fill(`
    <div class="movie-card">
      <div class="skeleton" style="width:100%;aspect-ratio:2/3;"></div>
    </div>
  `).join('');

  try {
    const res = await fetch(`${API}/movies`);
    const movies = await res.json();

    const nowPlaying = movies.filter(m => !m.is_coming_soon);
    const comingSoon = movies.filter(m => m.is_coming_soon);

    grid.innerHTML = nowPlaying.map(movie => `
      <div class="movie-card reveal" onclick="window.location.href='pages/movie.html?id=${movie.id}'">
        ${movie.is_new ? '<div class="movie-badge">New</div>' : ''}
        <img class="movie-poster" src="${movie.poster}" alt="${movie.title}" loading="lazy" />
        <div class="movie-overlay">
          <div class="movie-info">
            <h3>${movie.title}</h3>
            <div class="movie-meta">
              <span class="movie-score"><i class="fa-solid fa-star"></i> ${movie.score}</span>
              <span>${movie.duration}</span>
              <span>${movie.rating}</span>
            </div>
            <button class="btn-book" onclick="event.stopPropagation(); window.location.href='pages/booking.html?id=${movie.id}'">
              <i class="fa-solid fa-ticket"></i> Book Now
            </button>
          </div>
        </div>
      </div>
    `).join('');

    comingSoonGrid.innerHTML = comingSoon.map(movie => `
      <div class="coming-soon-card reveal">
        <img src="${movie.poster}" alt="${movie.title}" loading="lazy" />
        <div class="coming-soon-info">
          <h3>${movie.title}</h3>
          <p>${movie.description?.substring(0, 100)}...</p>
          <span class="release-date">Coming Soon 2026</span>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    grid.innerHTML = `<p style="color:var(--text-muted)">Could not load movies. Make sure the server is running.</p>`;
  }
}

// ===== HAMBURGER MENU =====
const hamburger = document.getElementById('hamburger');
const navLinks = document.querySelector('.nav-links');
let menuOpen = false;

hamburger?.addEventListener('click', () => {
  menuOpen = !menuOpen;
  if (menuOpen) {
    navLinks.classList.add('mobile-open');
    hamburger.innerHTML = '<span style="transform:rotate(45deg);position:absolute"></span><span style="opacity:0"></span><span style="transform:rotate(-45deg);position:absolute"></span>';
  } else {
    navLinks.classList.remove('mobile-open');
    hamburger.innerHTML = '<span></span><span></span><span></span>';
  }
});

navLinks?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    menuOpen = false;
    navLinks.classList.remove('mobile-open');
    hamburger.innerHTML = '<span></span><span></span><span></span>';
  });
});

// ===== TILT EFFECT ON CARDS =====
document.querySelectorAll('[data-tilt]').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = (y - centerY) / 10;
    const rotateY = (centerX - x) / 10;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

// ===== AUTH STATE =====
function updateNavAuth() {
  const user = JSON.parse(localStorage.getItem('user'));
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;

  if (user) {
    navActions.innerHTML = `
      <div class="nav-user" id="nav-user">
        ${user.avatar
          ? `<img src="${user.avatar}" class="nav-avatar" />`
          : `<div class="nav-avatar-placeholder"><i class="fa-solid fa-user"></i></div>`}
        <span class="nav-username">${user.name || user.email}</span>
        <div class="nav-dropdown" id="nav-dropdown">
          <a href="pages/profile.html"><i class="fa-solid fa-user"></i> Profile</a>
          <a href="pages/profile.html"><i class="fa-solid fa-ticket"></i> My Bookings</a>
          <a href="#" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i> Sign Out</a>
        </div>
      </div>
    `;

    const navUser = document.getElementById('nav-user');
    const dropdown = document.getElementById('nav-dropdown');

    navUser.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.style.display = dropdown.style.display === 'flex' ? 'none' : 'flex';
    });

    document.addEventListener('click', () => {
      dropdown.style.display = 'none';
    });
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.reload();
}

// ===== LOADING SCREEN =====
function initLoader() {
  const loader = document.getElementById('loader');
  const fill = document.getElementById('loader-fill');
  if (!loader) return;

  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 15;
    if (progress >= 100) {
      progress = 100;
      fill.style.width = '100%';
      clearInterval(interval);
      setTimeout(() => {
        loader.classList.add('hidden');
      }, 500);
    }
    fill.style.width = `${progress}%`;
  }, 100);
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-xmark',
    info: 'fa-circle-info'
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type]} toast-icon"></i>
    <span class="toast-message">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastOut 0.4s ease forwards';
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.reveal, .reveal-left, .reveal-right').forEach(el => {
    enhancedRevealObserver.observe(el);
  });
  document.querySelectorAll('.stat-number').forEach(el => counterObserver.observe(el));
  updateNavAuth();
  initLoader();
  loadMovies();
});