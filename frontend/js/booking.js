const API = 'http://localhost:8000';
const params = new URLSearchParams(window.location.search);
const movieId = params.get('id');
const preSelectedShowtime = params.get('showtime');

if (!movieId) window.location.href = 'movies.html';

// ===== STATE =====
let currentStep = 1;
let selectedShowtime = null;
let selectedSeats = [];
let movie = null;

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const COLS = 12;
const PREMIUM_ROWS = ['A', 'B'];

// ===== LOAD MOVIE =====
async function loadMovie() {
  try {
    const res = await fetch(`${API}/movies/${movieId}`);
    movie = await res.json();

    document.getElementById('movie-info-bar').innerHTML = `
      <img src="${movie.poster}" alt="${movie.title}" />
      <div>
        <h3>${movie.title}</h3>
        <p>${movie.duration} • ${movie.rating} • ${movie.genre}</p>
      </div>
    `;

    loadShowtimes();
  } catch (err) {
    console.error(err);
  }
}

// ===== LOAD SHOWTIMES =====
async function loadShowtimes() {
  const list = document.getElementById('showtimes-list');

  try {
    const res = await fetch(`${API}/showtimes/${movieId}`);
    const showtimes = await res.json();

    if (!showtimes || showtimes.length === 0) {
      list.innerHTML = `<p style="color:var(--text-muted)">No showtimes available.</p>`;
      return;
    }

    list.innerHTML = showtimes.map(st => {
      const isLow = st.available_seats < 20;
      const formatClass = st.format === 'IMAX' ? 'format-imax' :
        st.format === 'Dolby Atmos' ? 'format-dolby' : 'format-2d';

      return `
        <div class="showtime-item ${preSelectedShowtime == st.id ? 'selected' : ''}"
          onclick="selectShowtime(${st.id}, '${st.show_time}', '${st.hall}', '${st.format}', ${st.available_seats})">
          <div class="showtime-left">
            <div class="showtime-time">${st.show_time}</div>
            <div>
              <div class="showtime-hall">${st.hall}</div>
              <div class="showtime-format ${formatClass}">${st.format}</div>
            </div>
          </div>
          <div class="showtime-right">
            <span class="seats-left ${isLow ? 'low' : ''}">${st.available_seats} seats left</span>
            <button class="btn-select-showtime">Select</button>
          </div>
        </div>
      `;
    }).join('');

    if (preSelectedShowtime) {
      const st = showtimes.find(s => s.id == preSelectedShowtime);
      if (st) selectShowtime(st.id, st.show_time, st.hall, st.format, st.available_seats);
    }

  } catch (err) {
    list.innerHTML = `<p style="color:var(--text-muted)">Could not load showtimes.</p>`;
  }
}

// ===== SELECT SHOWTIME =====
function selectShowtime(id, time, hall, format, available) {
  selectedShowtime = { id, time, hall, format, available };
  document.querySelectorAll('.showtime-item').forEach(item => item.classList.remove('selected'));
  event?.currentTarget?.classList.add('selected');
  setTimeout(() => goToStep(2), 300);
}

// ===== GO TO STEP =====
function goToStep(step) {
  document.querySelectorAll('.booking-step').forEach(s => s.classList.add('hidden'));
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active', 'completed'));

  document.getElementById(`booking-step-${step}`).classList.remove('hidden');
  document.getElementById(`step-${step}`).classList.add('active');

  for (let i = 1; i < step; i++) {
    document.getElementById(`step-${i}`).classList.add('completed');
  }

  currentStep = step;
  if (step === 2) buildSeatMap();
  if (step === 3) buildOrderSummary();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== BUILD SEAT MAP =====
function buildSeatMap() {
  const map = document.getElementById('seat-map');
  map.innerHTML = '';

  ROWS.forEach(row => {
    const rowEl = document.createElement('div');
    rowEl.className = 'seat-row';

    const label = document.createElement('div');
    label.className = 'row-label';
    label.textContent = row;
    rowEl.appendChild(label);

    for (let col = 1; col <= COLS; col++) {
      const seatId = `${row}${col}`;
      const isPremium = PREMIUM_ROWS.includes(row);
      const isTaken = determineTaken(row, col);

      const seat = document.createElement('div');
      seat.className = `seat ${isPremium ? 'premium' : ''} ${isTaken ? 'taken' : ''}`;
      seat.dataset.seat = seatId;
      seat.dataset.price = isPremium ? 22 : 15;
      seat.title = isTaken ? 'Taken' : `${seatId} - $${isPremium ? 22 : 15}`;

      if (!isTaken) {
        seat.addEventListener('click', () => toggleSeat(seat, seatId, isPremium));
      }

      rowEl.appendChild(seat);

      if (col === 6) {
        const gap = document.createElement('div');
        gap.style.width = '20px';
        rowEl.appendChild(gap);
      }
    }

    const labelEnd = document.createElement('div');
    labelEnd.className = 'row-label';
    labelEnd.textContent = row;
    rowEl.appendChild(labelEnd);

    map.appendChild(rowEl);
  });
}

// ===== DETERMINE TAKEN SEATS =====
function determineTaken(row, col) {
  const seed = (row.charCodeAt(0) + col * 7 + parseInt(movieId) * 3) % 17;
  return seed < 5;
}

// ===== TOGGLE SEAT =====
function toggleSeat(seatEl, seatId, isPremium) {
  if (seatEl.classList.contains('selected')) {
    seatEl.classList.remove('selected');
    selectedSeats = selectedSeats.filter(s => s.id !== seatId);
  } else {
    if (selectedSeats.length >= 8) {
      alert('Maximum 8 seats per booking.');
      return;
    }
    seatEl.classList.add('selected');
    selectedSeats.push({ id: seatId, price: isPremium ? 22 : 15 });
  }
  updateSummary();
}

// ===== UPDATE SUMMARY =====
function updateSummary() {
  const total = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const text = document.getElementById('selected-seats-text');
  const price = document.getElementById('summary-price');
  const btn = document.getElementById('btn-continue-seats');

  text.textContent = selectedSeats.length === 0
    ? 'No seats selected'
    : `${selectedSeats.length} seat(s): ${selectedSeats.map(s => s.id).join(', ')}`;

  price.textContent = `$${total}`;
  btn.disabled = selectedSeats.length === 0;
}

// ===== BUILD ORDER SUMMARY =====
function buildOrderSummary() {
  const total = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  document.getElementById('order-movie').innerHTML = `
    <img src="${movie.poster}" alt="${movie.title}" />
    <div>
      <h3>${movie.title}</h3>
      <p>${movie.genre} • ${movie.rating}</p>
    </div>
  `;

  document.getElementById('order-showtime').textContent = selectedShowtime?.time || '-';
  document.getElementById('order-hall').textContent = selectedShowtime?.hall || '-';
  document.getElementById('order-format').textContent = selectedShowtime?.format || '-';
  document.getElementById('order-seats').textContent = selectedSeats.map(s => s.id).join(', ');
  document.getElementById('order-total').textContent = `$${total}`;
}

// ===== CONFIRM BOOKING =====
async function confirmBooking() {
  const total = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const user = JSON.parse(localStorage.getItem('user'));

// Save booking info for success page
  localStorage.setItem('booking_movie', movie.title);
  localStorage.setItem('booking_movie_id', movie.id);
  localStorage.setItem('booking_showtime_id', selectedShowtime?.id || '');
  localStorage.setItem('booking_seats', JSON.stringify(selectedSeats.map(s => s.id)));
  localStorage.setItem('booking_showtime', selectedShowtime?.time || '');
  localStorage.setItem('booking_hall', selectedShowtime?.hall || '');
  localStorage.setItem('booking_total', total);

  try {
  const numericTotal = parseFloat(total);

const res = await fetch(`${API}/payments/create`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    amount: numericTotal,
    movie_title: movie.title,
    movie_id: movie.id,
    showtime_id: selectedShowtime?.id || '',
    user_email: user?.email || '',
    user_name: user?.name || 'Guest',
    user_id: user?.id || '',
    seats: selectedSeats.map(s => s.id).join(','),
    showtime: selectedShowtime?.time || '',
    hall: selectedShowtime?.hall || ''
  })
});

    const data = await res.json();

    if (data.approval_url) {
      const popup = window.open(
        data.approval_url,
        'PayPal Checkout',
        'width=600,height=700,left=400,top=100'
      );

      const checkPopup = setInterval(() => {
        try {
          if (popup.location.href.includes('booking-success.html')) {
            clearInterval(checkPopup);
            const successUrl = popup.location.href;
            popup.close();
            window.location.href = successUrl;
          }
        } catch (e) {
          // Still on PayPal domain
        }
        if (popup.closed) clearInterval(checkPopup);
      }, 500);
    }
  } catch (err) {
    console.error(err);
    alert('Server error. Please try again.');
  }
}

// ===== DATE BUTTONS =====
document.querySelectorAll('.date-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ===== INIT =====
document.addEventListener('DOMContentLoaded', loadMovie);