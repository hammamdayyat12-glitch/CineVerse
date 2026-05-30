const API = 'http://localhost:8000';
let movies = [];
let editingMovieId = null;
let deletingMovieId = null;

// ===== SHOW SECTION =====
function showSection(section) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));

  document.getElementById(`section-${section}`).classList.add('active');
  event.currentTarget.classList.add('active');

  if (section === 'stats') loadStats();
}

// ===== LOAD MOVIES =====
async function loadMovies() {
  try {
    const res = await fetch(`${API}/movies`);
    movies = await res.json();
    renderMoviesTable();
  } catch (err) {
    console.error(err);
  }
}

// ===== RENDER MOVIES TABLE =====
function renderMoviesTable() {
  const tbody = document.getElementById('movies-tbody');
  tbody.innerHTML = movies.map(movie => `
    <tr>
      <td><img src="${movie.poster}" alt="${movie.title}" class="table-poster" /></td>
      <td style="font-weight:600;">${movie.title}</td>
      <td>${movie.genre}</td>
      <td><span style="color:var(--accent);">⭐ ${movie.score}</span></td>
      <td>
        <span class="status-badge ${movie.is_coming_soon ? 'status-soon' : 'status-playing'}">
          ${movie.is_coming_soon ? 'Coming Soon' : 'Now Playing'}
        </span>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn-edit" onclick="editMovie(${movie.id})">
            <i class="fa-solid fa-pen"></i> Edit
          </button>
          <button class="btn-delete" onclick="showDeleteModal(${movie.id})">
            <i class="fa-solid fa-trash"></i> Delete
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ===== LOAD SHOWTIMES =====
async function loadShowtimes() {
  const tbody = document.getElementById('showtimes-tbody');
  try {
    const allShowtimes = [];
    for (const movie of movies) {
      const res = await fetch(`${API}/showtimes/${movie.id}`);
      const showtimes = await res.json();
      showtimes.forEach(st => allShowtimes.push({ ...st, movie_title: movie.title }));
    }

    tbody.innerHTML = allShowtimes.map(st => `
      <tr>
        <td style="font-weight:600;">${st.movie_title}</td>
        <td>${st.show_date || '-'}</td>
        <td style="color:var(--accent);font-family:'Bebas Neue';font-size:1.1rem;">${st.show_time}</td>
        <td>${st.hall}</td>
        <td><span class="status-badge status-playing">${st.format}</span></td>
        <td>${st.available_seats} / ${st.total_seats}</td>
        <td>
          <button class="btn-delete" onclick="deleteShowtime(${st.id})">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">Error loading showtimes</td></tr>`;
  }
}

// ===== LOAD STATS =====
async function loadStats() {
  document.getElementById('total-movies').textContent = movies.length;
  document.getElementById('now-playing').textContent = movies.filter(m => !m.is_coming_soon).length;
  document.getElementById('coming-soon').textContent = movies.filter(m => m.is_coming_soon).length;

  let totalShowtimes = 0;
  for (const movie of movies) {
    try {
      const res = await fetch(`${API}/showtimes/${movie.id}`);
      const sts = await res.json();
      totalShowtimes += sts.length;
    } catch {}
  }
  document.getElementById('total-showtimes').textContent = totalShowtimes;
}

// ===== SHOW ADD MOVIE MODAL =====
function showAddMovieModal() {
  editingMovieId = null;
  document.getElementById('movie-modal-title').textContent = 'Add Movie';
  document.getElementById('movie-form').reset();
  document.getElementById('movie-id').value = '';
  document.getElementById('movie-modal').classList.remove('hidden');
}

// ===== EDIT MOVIE =====
function editMovie(id) {
  const movie = movies.find(m => m.id === id);
  if (!movie) return;

  editingMovieId = id;
  document.getElementById('movie-modal-title').textContent = 'Edit Movie';
  document.getElementById('movie-id').value = id;
  document.getElementById('movie-title').value = movie.title;
  document.getElementById('movie-genre').value = movie.genre;
  document.getElementById('movie-rating').value = movie.rating;
  document.getElementById('movie-score').value = movie.score;
  document.getElementById('movie-duration').value = movie.duration;
  document.getElementById('movie-year').value = movie.year;
  document.getElementById('movie-director').value = movie.director;
  document.getElementById('movie-poster').value = movie.poster;
  document.getElementById('movie-description').value = movie.description || '';
  document.getElementById('movie-featured').checked = movie.is_featured || false;
  document.getElementById('movie-coming-soon').checked = movie.is_coming_soon || false;

  document.getElementById('movie-modal').classList.remove('hidden');
}

// ===== CLOSE MOVIE MODAL =====
function closeMovieModal() {
  document.getElementById('movie-modal').classList.add('hidden');
}

// ===== SAVE MOVIE =====
document.getElementById('movie-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const movieData = {
    title: document.getElementById('movie-title').value,
    genre: document.getElementById('movie-genre').value,
    rating: document.getElementById('movie-rating').value,
    score: parseFloat(document.getElementById('movie-score').value),
    duration: document.getElementById('movie-duration').value,
    year: parseInt(document.getElementById('movie-year').value),
    director: document.getElementById('movie-director').value,
    poster: document.getElementById('movie-poster').value,
    backdrop: document.getElementById('movie-poster').value,
    description: document.getElementById('movie-description').value,
    is_featured: document.getElementById('movie-featured').checked,
    is_coming_soon: document.getElementById('movie-coming-soon').checked,
  };

  try {
    const url = editingMovieId
      ? `${API}/movies/${editingMovieId}`
      : `${API}/movies`;
    const method = editingMovieId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(movieData)
    });

    if (res.ok) {
      closeMovieModal();
      await loadMovies();
      alert(editingMovieId ? 'Movie updated!' : 'Movie added!');
    } else {
      alert('Error saving movie.');
    }
  } catch (err) {
    console.error(err);
    alert('Server error.');
  }
});

// ===== DELETE MOVIE =====
function showDeleteModal(id) {
  deletingMovieId = id;
  document.getElementById('delete-modal').classList.remove('hidden');
  document.getElementById('confirm-delete-btn').onclick = async () => {
    try {
      await fetch(`${API}/movies/${deletingMovieId}`, { method: 'DELETE' });
      closeDeleteModal();
      await loadMovies();
      alert('Movie deleted!');
    } catch (err) {
      alert('Error deleting movie.');
    }
  };
}

function closeDeleteModal() {
  document.getElementById('delete-modal').classList.add('hidden');
}

// ===== ADD SHOWTIME MODAL =====
function showAddShowtimeModal() {
  alert('Add showtime feature — coming soon!');
}

// ===== CLOSE MODALS ON BACKDROP =====
document.getElementById('movie-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeMovieModal();
});

document.getElementById('delete-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeDeleteModal();
});

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
  await loadMovies();
  await loadShowtimes();
});