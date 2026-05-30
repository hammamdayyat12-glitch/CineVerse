const API = 'http://localhost:8000';

// ===== AUTH CHECK =====
const user = JSON.parse(localStorage.getItem('user'));
if (!user) window.location.href = 'login.html';

// ===== MEMBERSHIP TIERS =====
const MEMBERSHIP_TIERS = {
  none: {
    label:    'Standard',
    icon:     'fa-user',
    color:    '#a0aec0',
    gradient: 'linear-gradient(135deg, #2d3748, #1a202c)',
    benefits: [
      'Access to all regular screenings',
      'Online ticket booking',
      'Standard customer support',
    ],
    next: 'silver'
  },
  silver: {
    label:    'Silver',
    icon:     'fa-medal',
    color:    '#cbd5e0',
    gradient: 'linear-gradient(135deg, #4a5568, #2d3748)',
    benefits: [
      '2 tickets per month',
      '10% discount on all tickets',
      'Early access to new releases',
      'Priority customer support',
    ],
    next: 'gold'
  },
  gold: {
    label:    'Gold',
    icon:     'fa-crown',
    color:    '#f5a623',
    gradient: 'linear-gradient(135deg, #b7791f, #744210)',
    benefits: [
      '4 tickets per month',
      '20% discount on all tickets',
      'VIP lounge access',
      'Free popcorn on every visit',
      'Advance screening invitations',
    ],
    next: 'platinum'
  },
  platinum: {
    label:    'Platinum',
    icon:     'fa-gem',
    color:    '#b794f4',
    gradient: 'linear-gradient(135deg, #6b46c1, #44337a)',
    benefits: [
      'Unlimited tickets',
      'Private screening room access',
      'Dedicated concierge support',
      'Free food & drinks on every visit',
      'Exclusive premiere invitations',
      'Bring a guest for free monthly',
    ],
    next: null
  }
};

// ===== LOAD PROFILE HEADER =====
function loadProfile() {
  document.getElementById('profile-name').textContent  = user.name  || 'Cinema Lover';
  document.getElementById('profile-email').textContent = user.email || '';
  document.getElementById('settings-name').value  = user.name  || '';
  document.getElementById('settings-email').value = user.email || '';

  if (user.avatar) {
    document.getElementById('profile-avatar').innerHTML =
      `<img src="${user.avatar}" alt="${user.name}" />`;
  }

  const tier = (user.membership || 'none').toLowerCase();
  if (tier !== 'none') {
    const t = MEMBERSHIP_TIERS[tier] || MEMBERSHIP_TIERS.none;
    document.getElementById('profile-membership').innerHTML = `
      <i class="fa-solid ${t.icon}" style="color:${t.color}"></i>
      <span>${t.label} Member</span>
    `;
  }

  loadStats();
}



// ===== LOAD STATS =====
async function loadStats() {
  try {
    const res  = await fetch(`${API}/bookings/user/${user.id}`);
    const data = await res.json();

    const bookingCount = data.length;
    const totalSpent   = data.reduce((sum, b) => sum + parseFloat(b.total_price || 0), 0);

    document.getElementById('stat-bookings').textContent = bookingCount;
    document.getElementById('stat-movies').textContent   = bookingCount;
    document.getElementById('stat-spent').textContent    = `$${totalSpent.toFixed(0)}`;
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

// ===== TAB SWITCHER =====
function showTab(tab, btn) {
  document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.profile-nav-btn').forEach(b => b.classList.remove('active'));

  document.getElementById(`tab-${tab}`).classList.add('active');
  if (btn) btn.classList.add('active');

  if (tab === 'bookings')   loadBookings();
  if (tab === 'favorites')  loadFavorites();
  if (tab === 'membership') loadMembership();
}

// ===== MY BOOKINGS TAB =====
async function loadBookings() {
  const container = document.getElementById('bookings-list');
  if (!container) return;
  if (container.dataset.loaded === 'true') return;

  container.innerHTML = skeletonCards(3);

  try {
    const res  = await fetch(`${API}/bookings/user/${user.id}`);
    const data = await res.json();

    if (!data.length) {
      container.innerHTML = emptyState('fa-ticket', "No bookings yet", "Your confirmed bookings will appear here.");
      return;
    }

    container.innerHTML = data.map(b => {
      const statusClass = b.status === 'confirmed' ? 'status-confirmed' : 'status-pending';
const dateStr = b.show_date
  ? `${new Date(b.show_date + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric'
    })} at ${b.show_time || ''}`
  : (b.created_at ? new Date(b.created_at).toLocaleDateString() : '—');

      return `
        <div class="booking-card">
          <div class="booking-poster">
            ${b.movie_poster
              ? `<img src="${b.movie_poster}" alt="${b.movie_title}" />`
              : `<div class="poster-placeholder"><i class="fa-solid fa-film"></i></div>`}
          </div>
          <div class="booking-info">
            <h3 class="booking-movie">${b.movie_title || 'Unknown Movie'}</h3>
            <p class="booking-meta"><i class="fa-solid fa-calendar-days"></i> ${dateStr}</p>
            ${b.hall ? `<p class="booking-meta"><i class="fa-solid fa-door-open"></i> ${b.hall}</p>` : ''}
            <p class="booking-meta">
              <i class="fa-solid fa-couch"></i>
              ${Array.isArray(b.seats) ? b.seats.join(', ') : b.seats}
            </p>
            <div class="booking-footer">
              <span class="booking-ref">${b.booking_ref || '—'}</span>
              <span class="booking-price">$${parseFloat(b.total_price).toFixed(2)}</span>
              <span class="booking-status ${statusClass}">${b.status}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.dataset.loaded = 'true';
  } catch (err) {
    console.error('Failed to load bookings:', err);
    container.innerHTML = errorState('Could not load bookings. Please try again.');
  }
}

// ===== FAVORITES TAB =====
async function loadFavorites() {
  const container = document.getElementById('favorites-list');
  if (!container) return;
  if (container.dataset.loaded === 'true') return;

  container.innerHTML = skeletonCards(4);

  try {
    const res  = await fetch(`${API}/favorites/user/${user.id}`);
    const data = await res.json();

    if (!data.length) {
      container.innerHTML = emptyState('fa-heart', "No favorites yet", "Heart a movie on its detail page to save it here.");
      return;
    }

    container.innerHTML = data.map(m => `
      <div class="fav-card">
        <div class="fav-poster">
          ${m.poster
            ? `<img src="${m.poster}" alt="${m.title}" />`
            : `<div class="poster-placeholder"><i class="fa-solid fa-film"></i></div>`}
          <button class="fav-remove-btn" onclick="removeFavorite(${m.movie_id}, this)"
            title="Remove from favorites">
            <i class="fa-solid fa-heart-crack"></i>
          </button>
        </div>
        <div class="fav-info">
          <h4>${m.title}</h4>
          ${m.genre  ? `<p class="fav-genre">${m.genre}</p>`            : ''}
          ${m.rating ? `<p class="fav-rating"><i class="fa-solid fa-star"></i> ${m.rating}</p>` : ''}
        </div>
      </div>
    `).join('');

    container.dataset.loaded = 'true';
  } catch (err) {
    console.error('Failed to load favorites:', err);
    container.innerHTML = errorState('Could not load favorites. Please try again.');
  }
}

// ===== REMOVE FAVORITE =====
async function removeFavorite(movieId, btn) {
  try {
    await fetch(`${API}/favorites/${user.id}/${movieId}`, { method: 'DELETE' });
    btn.closest('.fav-card').remove();

    const container = document.getElementById('favorites-list');
    if (!container.querySelector('.fav-card')) {
      container.innerHTML = emptyState('fa-heart', "No favorites yet", "Heart a movie on its detail page to save it here.");
      container.dataset.loaded = 'false';
    }
  } catch (err) {
    console.error('Failed to remove favorite:', err);
  }
}

// ===== MEMBERSHIP TAB =====
function loadMembership() {
  const container = document.getElementById('membership-content');
  if (!container) return;
  if (container.dataset.loaded === 'true') return;

  const tierKey = (user.membership || 'none').toLowerCase();
  const tier    = MEMBERSHIP_TIERS[tierKey] || MEMBERSHIP_TIERS.none;
  const nextKey = tier.next;
  const next    = nextKey ? MEMBERSHIP_TIERS[nextKey] : null;

  container.innerHTML = `
    <div class="membership-card" style="background: ${tier.gradient}; border-color: ${tier.color}40;">
      <div class="membership-icon" style="color: ${tier.color};">
        <i class="fa-solid ${tier.icon}"></i>
      </div>
      <div class="membership-label">
        <p class="membership-tier-name" style="color: ${tier.color};">${tier.label}</p>
        <p class="membership-subtitle">Your current membership</p>
      </div>
    </div>

    <div class="membership-benefits">
      <h4><i class="fa-solid fa-check-circle" style="color:${tier.color};"></i> Your Benefits</h4>
      <ul>
        ${tier.benefits.map(b => `
          <li><i class="fa-solid fa-check" style="color:${tier.color};"></i> ${b}</li>
        `).join('')}
      </ul>
    </div>

${tierKey === 'none' ? `
      <div class="membership-upgrade">
        <p>Upgrade to <strong style="color:${next.color};">${next.label}</strong> to unlock more perks</p>
        <button class="btn-primary" onclick="window.location.href='membership.html'">
          <i class="fa-solid ${next.icon}"></i> Upgrade to ${next.label}
        </button>
      </div>
    ` : ''}
  `;

  container.dataset.loaded = 'true';
}

// ===== SAVE SETTINGS =====
function saveSettings() {
  const name  = document.getElementById('settings-name').value.trim();
  const email = document.getElementById('settings-email').value.trim();

  const updatedUser = { ...user, name, email };
  localStorage.setItem('user', JSON.stringify(updatedUser));

  document.getElementById('profile-name').textContent = name;
  alert('Settings saved successfully!');
}

// ===== DELETE ACCOUNT =====
function deleteAccount() {
  if (confirm('Are you sure you want to delete your account? This cannot be undone.')) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '../index.html';
  }
}

// ===== LOGOUT =====
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '../index.html';
}

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    if (window.scrollY > 50) navbar.classList.add('scrolled');
    else                     navbar.classList.remove('scrolled');
  }
});

// ===== HELPERS =====
function skeletonCards(n) {
  return Array.from({ length: n }, () => `
    <div class="skeleton-card">
      <div class="skeleton" style="height:140px;border-radius:10px;margin-bottom:0.75rem;"></div>
      <div class="skeleton" style="height:16px;width:70%;margin-bottom:0.5rem;"></div>
      <div class="skeleton" style="height:12px;width:50%;"></div>
    </div>
  `).join('');
}

function emptyState(icon, title, subtitle) {
  return `
    <div class="empty-state">
      <i class="fa-solid ${icon}"></i>
      <h3>${title}</h3>
      <p>${subtitle}</p>
    </div>
  `;
}

function errorState(msg) {
  return `
    <div class="empty-state" style="color:#fc8181;">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <p>${msg}</p>
    </div>
  `;
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', loadProfile);