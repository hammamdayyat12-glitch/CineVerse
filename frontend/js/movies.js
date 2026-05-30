const API = 'http://localhost:8000';
let allMovies = [];

// ===== LOAD MOVIES =====
async function loadMovies() {
  const grid = document.getElementById('movies-grid-large');
  const count = document.getElementById('movies-count');

  // Show skeletons
  grid.innerHTML = Array(8).fill(`
    <div class="movie-card">
      <div class="skeleton" style="width:100%;aspect-ratio:2/3;"></div>
    </div>
  `).join('');

  try {
    const res = await fetch(`${API}/movies`);
    allMovies = await res.json();
    renderMovies(allMovies);
  } catch (err) {
    grid.innerHTML = `
      <div class="no-results">
        <i class="fa-solid fa-circle-exclamation"></i>
        <h3>Could Not Load Movies</h3>
        <p>Make sure the server is running on port 8000</p>
      </div>
    `;
  }
}

// ===== RENDER MOVIES =====
function renderMovies(movies) {
  const grid = document.getElementById('movies-grid-large');
  const count = document.getElementById('movies-count');

  count.textContent = `${movies.length} Movies Found`;

  if (movies.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <i class="fa-solid fa-film"></i>
        <h3>No Movies Found</h3>
        <p>Try adjusting your search or filters</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = movies.map(movie => `
    <div class="movie-card reveal" onclick="window.location.href='movie.html?id=${movie.id}'">
      ${movie.is_coming_soon ? '<div class="movie-badge" style="background:#6c35de">Soon</div>' : '<div class="movie-badge">Now</div>'}
      <img class="movie-poster" src="${movie.poster}" alt="${movie.title}" loading="lazy" />
      <div class="movie-overlay">
        <div class="movie-info">
          <h3>${movie.title}</h3>
          <div class="movie-meta">
            <span class="movie-score"><i class="fa-solid fa-star"></i> ${movie.score}</span>
            <span>${movie.duration}</span>
            <span>${movie.rating}</span>
          </div>
          <div class="movie-genre" style="margin-bottom:0.8rem;font-size:0.7rem;color:var(--accent);letter-spacing:1px;">${movie.genre}</div>
          ${!movie.is_coming_soon ? `
            <button class="btn-book" onclick="event.stopPropagation(); window.location.href='booking.html?id=${movie.id}'">
              <i class="fa-solid fa-ticket"></i> Book Now
            </button>
          ` : `
            <button class="btn-book" style="background:rgba(108,53,222,0.3);color:#a78bfa;border:1px solid #6c35de;" disabled>
              Coming Soon
            </button>
          `}
        </div>
      </div>
    </div>
  `).join('');

  // Observe reveal elements
  document.querySelectorAll('.reveal').forEach(el => {
    revealObserver.observe(el);
  });
}

// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });

// ===== SEARCH =====
document.getElementById('search-input').addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase();
  const filtered = allMovies.filter(m =>
    m.title.toLowerCase().includes(query) ||
    m.genre.toLowerCase().includes(query) ||
    m.director.toLowerCase().includes(query)
  );
  renderMovies(filtered);
});

// ===== FILTERS =====
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.getAttribute('data-filter');
    let filtered = allMovies;

    if (filter === 'now-playing') {
      filtered = allMovies.filter(m => !m.is_coming_soon);
    } else if (filter === 'coming-soon') {
      filtered = allMovies.filter(m => m.is_coming_soon);
    } else if (filter !== 'all') {
      filtered = allMovies.filter(m => m.genre.toLowerCase() === filter.toLowerCase());
    }

    // Keep search query
    const query = document.getElementById('search-input').value.toLowerCase();
    if (query) {
      filtered = filtered.filter(m =>
        m.title.toLowerCase().includes(query) ||
        m.genre.toLowerCase().includes(query)
      );
    }

    renderMovies(filtered);
  });
});

// ===== SORT =====
document.getElementById('sort-select').addEventListener('change', (e) => {
  const sort = e.target.value;
  let sorted = [...allMovies];

  if (sort === 'score') {
    sorted.sort((a, b) => b.score - a.score);
  } else if (sort === 'title') {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sort === 'year') {
    sorted.sort((a, b) => b.year - a.year);
  }

  renderMovies(sorted);
});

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
document.addEventListener('DOMContentLoaded', loadMovies);