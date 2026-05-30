// ===== SHARED AUTH STATE =====
function updateNavAuth() {
  const user = JSON.parse(localStorage.getItem('user'));
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;

  const isHome = !window.location.pathname.includes('/pages/');
  const prefix = isHome ? 'pages/' : '';
  const loginHref = isHome ? 'pages/login.html' : 'login.html';

  if (user) {
    navActions.innerHTML = `
      <div class="nav-user" id="nav-user">
        ${user.avatar
          ? `<img src="${user.avatar}" class="nav-avatar" />`
          : `<div class="nav-avatar-placeholder"><i class="fa-solid fa-user"></i></div>`}
        <span class="nav-username">${user.name || user.email}</span>
        <div class="nav-dropdown" id="nav-dropdown">
        <a href="${prefix}profile.html"><i class="fa-solid fa-user"></i> Profile</a>
        <a href="${prefix}profile.html"><i class="fa-solid fa-ticket"></i> My Bookings</a>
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

  } else {
    navActions.innerHTML = `
      <button class="btn-login" onclick="window.location.href='${loginHref}'">
        <i class="fa-solid fa-right-to-bracket"></i> Sign In
      </button>
    `;
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.reload();
}

document.addEventListener('DOMContentLoaded', updateNavAuth);