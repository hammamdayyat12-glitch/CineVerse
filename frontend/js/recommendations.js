const API             = 'http://localhost:8000';
const ANTHROPIC_API_KEY = 'YOUR_API_KEY_HERE';
let allMovies         = [];
let currentMood       = null;

// Mood → what AI should look for
const MOOD_PROMPTS = {
  'date-night':   { label: '💑 Date Night',    prompt: 'romantic, enchanting, emotional, beautiful love stories or fantasy romances' },
  'adrenaline':   { label: '⚡ Adrenaline',    prompt: 'action-packed, high octane, thrilling, fast-paced, explosive sequences' },
  'mind-bending': { label: '🌀 Mind-Bending',  prompt: 'psychological thriller, plot twists, reality-bending, complex narratives, suspense' },
  'feel-good':    { label: '😊 Feel Good',     prompt: 'uplifting, light-hearted, fun, comedy, heartwarming, positive energy' },
  'scared':       { label: '😱 Scare Me',      prompt: 'horror, suspense, scary, terrifying, creepy atmosphere' },
  'epic':         { label: '🔥 Epic Journey',  prompt: 'grand adventure, epic scale, fantasy worlds, sci-fi exploration, hero journeys' },
  'family':       { label: '👨‍👩‍👧‍👦 Family Night', prompt: 'family-friendly, fun for all ages, adventure, animation, wholesome' },
  'deep':         { label: '🎭 Deep & Dramatic', prompt: 'emotional drama, character-driven, thought-provoking, powerful performances' },
};

// ===== CREATE PARTICLES =====
function createParticles() {
  const container = document.getElementById('ai-particles');
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left              = `${Math.random() * 100}%`;
    p.style.animationDuration = `${Math.random() * 10 + 5}s`;
    p.style.animationDelay    = `${Math.random() * 5}s`;
    p.style.width             = `${Math.random() * 4 + 2}px`;
    p.style.height            = p.style.width;
    container.appendChild(p);
  }
}

// ===== LOAD MOVIES =====
async function loadMovies() {
  try {
    const res = await fetch(`${API}/movies`);
    allMovies = await res.json();
    renderTrending(allMovies);
  } catch (err) {
    console.error('Failed to load movies:', err);
  }
}

// ===== SELECT MOOD =====
async function selectMood(card) {
  const mood = card.getAttribute('data-mood');
  currentMood = mood;

  // Highlight selected card
  document.querySelectorAll('.mood-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');

  // Show AI thinking
  document.getElementById('results-section').style.display = 'none';
  showAIThinking();

  try {
    const moodInfo   = MOOD_PROMPTS[mood];
    const movieList  = allMovies.map(m =>
      `- ID:${m.id} | ${m.title} | Genre: ${m.genre} | Score: ${m.score}/10 | ${m.description?.substring(0, 80) || ''}`
    ).join('\n');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':            'application/json',
        'x-api-key':               ANTHROPIC_KEY,
        'anthropic-version':       '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model:      'claude-haiku-4-5-20251001',
        max_tokens: 600,
        messages: [{
          role: 'user',
          content: `You are a cinema expert. A user is in the mood for: "${moodInfo.label}" — they want ${moodInfo.prompt}.

Here are the available movies:
${movieList}

Pick the TOP 3 best matches for this mood. Respond ONLY with valid JSON, no explanation, no markdown:
{
  "explanation": "one warm sentence about why these movies fit the mood",
  "movies": [
    { "id": <movie_id>, "reason": "one sentence why this fits the mood" },
    { "id": <movie_id>, "reason": "one sentence why this fits the mood" },
    { "id": <movie_id>, "reason": "one sentence why this fits the mood" }
  ]
}`
        }]
      })
    });

    const data     = await response.json();
    const rawText  = data.content?.[0]?.text || '{}';
    const cleaned  = rawText.replace(/```json|```/g, '').trim();
    const result   = JSON.parse(cleaned);

    hideAIThinking();
    renderResults(result, moodInfo.label);

  } catch (err) {
    console.error('Mood picker error:', err);
    hideAIThinking();
    // Fallback — show top rated movies
    renderResults({
      explanation: 'Here are our top rated movies right now.',
      movies: allMovies
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(m => ({ id: m.id, reason: 'Highly rated by our audience.' }))
    }, MOOD_PROMPTS[mood]?.label || 'Top Picks');
  }
}

// ===== RENDER RESULTS =====
function renderResults(result, moodLabel) {
  const section    = document.getElementById('results-section');
  const grid       = document.getElementById('results-grid');
  const explanation = document.getElementById('ai-explanation');
  const moodTag    = document.getElementById('result-mood-tag');

  moodTag.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> ${moodLabel}`;

  explanation.innerHTML = `
    <div class="ai-explanation-inner">
      <i class="fa-solid fa-robot"></i>
      <p>${result.explanation || ''}</p>
    </div>
  `;

  const pickedMovies = (result.movies || [])
    .map(pick => {
      const movie = allMovies.find(m => m.id == pick.id);
      return movie ? { ...movie, reason: pick.reason } : null;
    })
    .filter(Boolean);

  if (!pickedMovies.length) {
    grid.innerHTML = `<p style="color:var(--text-muted)">No matches found. Try another mood!</p>`;
  } else {
grid.innerHTML = pickedMovies.map((movie, i) => `
      <div class="movie-card" style="animation-delay:${i * 0.1}s"
        onclick="window.location.href='movie.html?id=${movie.id}'">
        <div class="movie-badge" style="background:rgba(245,166,35,0.85);color:#000;">
          <i class="fa-solid fa-wand-magic-sparkles"></i> AI Pick
        </div>
        <img class="movie-poster" src="${movie.poster}" alt="${movie.title}" loading="lazy" />
        <div class="movie-overlay">
          <div class="movie-info">
            <h3>${movie.title}</h3>
            <div class="movie-meta">
              <span class="movie-score"><i class="fa-solid fa-star"></i> ${movie.score}</span>
              <span>${movie.genre}</span>
            </div>
            <div class="ai-reason">
              <i class="fa-solid fa-brain"></i> ${movie.reason}
            </div>
            <button class="btn-book" onclick="event.stopPropagation(); window.location.href='booking.html?id=${movie.id}'">
              <i class="fa-solid fa-ticket"></i> Book Now
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== RESET MOOD =====
function resetMood() {
  document.getElementById('results-section').style.display = 'none';
  document.querySelectorAll('.mood-card').forEach(c => c.classList.remove('selected'));
  document.querySelector('.mood-section').scrollIntoView({ behavior: 'smooth' });
}

// ===== AI THINKING ANIMATION =====
function showAIThinking() {
  const thinking   = document.getElementById('ai-thinking');
  const progressBar = document.getElementById('ai-progress-bar');

  thinking.classList.add('visible');
  progressBar.style.width = '0%';

  let progress = 0;
  window._thinkingInterval = setInterval(() => {
    progress += Math.random() * 8;
    if (progress >= 85) { progress = 85; clearInterval(window._thinkingInterval); }
    progressBar.style.width = `${progress}%`;
  }, 150);
}

function hideAIThinking() {
  const thinking    = document.getElementById('ai-thinking');
  const progressBar = document.getElementById('ai-progress-bar');
  clearInterval(window._thinkingInterval);
  progressBar.style.width = '100%';
  setTimeout(() => thinking.classList.remove('visible'), 400);
}

// ===== RENDER TRENDING =====
function renderTrending(movies) {
  const list   = document.getElementById('trending-list');
  const sorted = [...movies].sort((a, b) => b.score - a.score).slice(0, 5);

  list.innerHTML = sorted.map((movie, index) => `
    <div class="trending-item" onclick="window.location.href='movie.html?id=${movie.id}'">
      <div class="trending-rank">${String(index + 1).padStart(2, '0')}</div>
      <img class="trending-poster" src="${movie.poster}" alt="${movie.title}" />
      <div class="trending-info">
        <h3>${movie.title}</h3>
        <p>${movie.genre} • ${movie.duration} • ${movie.rating}</p>
      </div>
      <div class="trending-score">
        <i class="fa-solid fa-star"></i> ${movie.score}
      </div>
    </div>
  `).join('');
}

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  createParticles();
  loadMovies();
});