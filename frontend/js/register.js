const API = 'http://localhost:8000';

// ===== GOOGLE LOGIN =====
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
      showMessage('Account created! Redirecting...', 'success');
      setTimeout(() => window.location.href = '../index.html', 1500);
    } else {
      showMessage('Registration failed. Please try again.', 'error');
    }
  } catch (err) {
    showMessage('Server error. Please try again.', 'error');
  }
}

// ===== PASSWORD STRENGTH =====
document.getElementById('password').addEventListener('input', (e) => {
  const val = e.target.value;
  const fill = document.getElementById('strength-fill');
  const label = document.getElementById('strength-label');

  if (val.length === 0) {
    fill.className = 'strength-fill';
    label.textContent = 'Password strength';
  } else if (val.length < 6) {
    fill.className = 'strength-fill weak';
    label.textContent = 'Weak';
    label.style.color = '#ef4444';
  } else if (val.length < 10) {
    fill.className = 'strength-fill medium';
    label.textContent = 'Medium';
    label.style.color = 'var(--accent)';
  } else {
    fill.className = 'strength-fill strong';
    label.textContent = 'Strong';
    label.style.color = '#22c55e';
  }
});

// ===== REGISTER FORM =====
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const confirm = document.getElementById('confirm-password').value;

  if (password !== confirm) {
    showMessage('Passwords do not match.', 'error');
    return;
  }

  if (password.length < 6) {
    showMessage('Password must be at least 6 characters.', 'error');
    return;
  }

  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();

    if (data.access_token) {
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showMessage('Account created successfully! Redirecting...', 'success');
      setTimeout(() => window.location.href = '../index.html', 1500);
    } else {
      showMessage(data.detail || 'Registration failed.', 'error');
    }
  } catch (err) {
    showMessage('Server error. Please try again.', 'error');
  }
});

// ===== TOGGLE PASSWORD =====
function togglePassword(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon = document.getElementById(iconId);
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
  const msg = document.getElementById('register-message');
  msg.textContent = text;
  msg.className = `login-message ${type}`;
}