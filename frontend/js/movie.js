const API = 'http://localhost:8000';

// ===== GET MOVIE ID FROM URL =====
const params = new URLSearchParams(window.location.search);
const movieId = params.get('id');

if (!movieId) window.location.href = 'movies.html';

// ===== LOAD MOVIE =====
async function loadMovie() {
  try {
    const res = await fetch(`${API}/movies/${movieId}`);
    const movie = await res.json();

    document.title = `${movie.title} – CineVerse`;

    // Set backdrop
    const heroBg = document.getElementById('movie-hero-bg');
    heroBg.style.backgroundImage = `url('${movie.backdrop || movie.poster}')`;

    // Render poster
    const posterContainer = document.getElementById('movie-poster-container');
    posterContainer.innerHTML = `
      <img src="${movie.poster}" alt="${movie.title}" style="width:100%;height:100%;object-fit:cover;" />
    `;

    // Render details
    const details = document.getElementById('movie-details');
    details.innerHTML = `
      <div class="movie-detail-badge">
        <i class="fa-solid fa-film"></i>
        ${movie.is_coming_soon ? 'Coming Soon' : 'Now Playing'}
      </div>
      <h1 class="movie-detail-title">${movie.title}</h1>
      <p class="movie-detail-tagline">"${movie.tagline || ''}"</p>
      <div class="movie-detail-meta">
        <div class="meta-item score">
          <i class="fa-solid fa-star"></i>
          ${movie.score} / 10
        </div>
        <div class="meta-item">
          <i class="fa-solid fa-clock"></i>
          ${movie.duration}
        </div>
        <div class="meta-item">
          <i class="fa-solid fa-calendar"></i>
          ${movie.year}
        </div>
        <div class="meta-item">
          <i class="fa-solid fa-shield"></i>
          ${movie.rating}
        </div>
        <div class="meta-item">
          <i class="fa-solid fa-user"></i>
          ${movie.director}
        </div>
      </div>
      <div class="movie-genres">
        <span class="genre-tag">${movie.genre}</span>
      </div>
      <p class="movie-description">${movie.description}</p>
      <div class="movie-actions">
        ${!movie.is_coming_soon ? `
          <button class="btn-primary" onclick="window.location.href='booking.html?id=${movie.id}'">
            <i class="fa-solid fa-ticket"></i> Book Tickets
          </button>
        ` : `
          <button class="btn-primary" style="opacity:0.5;cursor:not-allowed;" disabled>
            <i class="fa-solid fa-clock"></i> Coming Soon
          </button>
        `}
        <button class="btn-secondary">
          <i class="fa-solid fa-play"></i> Watch Trailer
        </button>
        <button class="btn-secondary" onclick="toggleFavorite(${movie.id})">
          <i class="fa-regular fa-heart" id="fav-icon"></i> Favorite
        </button>
      </div>
    `;

    // Load showtimes
    loadShowtimes(movie.id);

    // Load similar movies
    loadSimilarMovies(movie.genre, movie.id);

    // Check if already favorited (after details render so fav-icon exists)
    checkIfFavorited(movie.id);

  } catch (err) {
    console.error(err);
    window.location.href = 'movies.html';
  }
}

// ===== LOAD SHOWTIMES =====
async function loadShowtimes(id) {
  const grid = document.getElementById('showtimes-grid');

  try {
    const res = await fetch(`${API}/showtimes/${id}`);
    const showtimes = await res.json();

    if (!showtimes || showtimes.length === 0) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No showtimes available for this movie.</p>`;
      return;
    }

    grid.innerHTML = showtimes.map(st => {
      const pct = ((st.total_seats - st.available_seats) / st.total_seats) * 100;
      const isLow = st.available_seats < 20;
      const formatClass = st.format === 'IMAX' ? 'format-imax' : st.format === 'Dolby Atmos' ? 'format-dolby' : 'format-2d';

      return `
        <div class="showtime-card">
          <div class="showtime-time">${st.show_time}</div>
          <div class="showtime-hall">${st.hall}</div>
          <div class="showtime-format ${formatClass}">${st.format}</div>
          <div class="showtime-availability">
            <div class="availability-bar">
              <div class="availability-fill ${isLow ? 'low' : ''}" style="width:${pct}%"></div>
            </div>
            <span class="availability-text ${isLow ? 'style=color:#ef4444' : ''}">${st.available_seats} left</span>
          </div>
          <button class="btn-book-showtime" onclick="window.location.href='booking.html?id=${id}&showtime=${st.id}'">
            <i class="fa-solid fa-ticket"></i> Select Seats
          </button>
        </div>
      `;
    }).join('');

  } catch (err) {
    grid.innerHTML = `<p style="color:var(--text-muted)">No showtimes available.</p>`;
  }
}

// ===== LOAD SIMILAR MOVIES =====
async function loadSimilarMovies(genre, currentId) {
  const grid = document.getElementById('similar-movies');

  try {
    const res = await fetch(`${API}/movies`);
    const movies = await res.json();

    const similar = movies
      .filter(m => m.genre === genre && m.id != currentId)
      .slice(0, 4);

    if (similar.length === 0) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No similar movies found.</p>`;
      return;
    }

    grid.innerHTML = similar.map(movie => `
      <div class="movie-card" onclick="window.location.href='movie.html?id=${movie.id}'">
        <img class="movie-poster" src="${movie.poster}" alt="${movie.title}" loading="lazy" />
        <div class="movie-overlay">
          <div class="movie-info">
            <h3>${movie.title}</h3>
            <div class="movie-meta">
              <span class="movie-score"><i class="fa-solid fa-star"></i> ${movie.score}</span>
              <span>${movie.duration}</span>
            </div>
            <button class="btn-book" onclick="event.stopPropagation(); window.location.href='movie.html?id=${movie.id}'">
              View Details
            </button>
          </div>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error(err);
  }
}

// ===== FAVORITES =====
let isFavorited = false;

async function checkIfFavorited(movieId) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return;
  try {
    const res  = await fetch(`${API}/favorites/user/${user.id}`);
    const favs = await res.json();
    isFavorited = favs.some(f => f.movie_id === parseInt(movieId));
    const icon = document.getElementById('fav-icon');
    if (icon) {
      icon.classList.toggle('fa-regular', !isFavorited);
      icon.classList.toggle('fa-solid',    isFavorited);
      icon.style.color = isFavorited ? 'var(--accent)' : '';
    }
  } catch (err) {
    console.error('Could not check favorites:', err);
  }
}

async function toggleFavorite(movieId) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { window.location.href = 'login.html'; return; }

  const icon = document.getElementById('fav-icon');

  try {
    if (isFavorited) {
      await fetch(`${API}/favorites/${user.id}/${movieId}`, { method: 'DELETE' });
      isFavorited = false;
      icon.classList.replace('fa-solid', 'fa-regular');
      icon.style.color = '';
    } else {
      await fetch(`${API}/favorites`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ user_id: user.id, movie_id: parseInt(movieId) })
      });
      isFavorited = true;
      icon.classList.replace('fa-regular', 'fa-solid');
      icon.style.color = 'var(--accent)';
    }
  } catch (err) {
    console.error('Failed to toggle favorite:', err);
  }
}

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ===== INIT =====
document.addEventListener('DOMContentLoaded', loadMovie);