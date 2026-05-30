const API = 'http://localhost:8000';

// ===== GOOGLE LOGIN CALLBACK =====
async function handleGoogleLogin(response) {
  try {
    const res = await fetch(`${API}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: response.credential })
    });

    const data = await res.json();

    if (data.access_token) {
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showMessage('Login successful! Redirecting...', 'success');
      setTimeout(() => window.location.href = '../index.html', 1500);
    } else {
      showMessage('Login failed. Please try again.', 'error');
    }
  } catch (err) {
    showMessage('Server error. Please try again.', 'error');
  }
}

// ===== EMAIL LOGIN =====
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.access_token) {
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showMessage('Login successful! Redirecting...', 'success');
      setTimeout(() => window.location.href = '../index.html', 1500);
    } else {
      showMessage(data.detail || 'Invalid email or password.', 'error');
    }
  } catch (err) {
    showMessage('Server error. Please try again.', 'error');
  }
});

// ===== TOGGLE PASSWORD =====
function togglePassword() {
  const input = document.getElementById('password');
  const icon = document.getElementById('eye-icon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

// ===== SHOW MESSAGE =====
function showMessage(text, type) {
  const msg = document.getElementById('login-message');
  msg.textContent = text;
  msg.className = `login-message ${type}`;
}