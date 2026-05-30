console.log('membership.js loaded');
document.querySelectorAll('.btn-tier').forEach(btn => {
  console.log('Button found:', btn.textContent);
});


// ===== TILT EFFECT =====
// ===== TILT EFFECT =====
document.querySelectorAll('[data-tilt]').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = (y - centerY) / 15;
    const rotateY = (centerX - x) / 15;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-12px)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });

  // Make sure buttons inside cards work
  card.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  });
});

// ===== SELECT MEMBERSHIP =====
function selectMembership(tier) {
  const user = JSON.parse(localStorage.getItem('user'));

  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  const tiers = {
    silver: { title: 'Silver Membership', price: '$9.99 / month', icon: '<i class="fa-solid fa-medal" style="color:#c0c0c0"></i>' },
    gold: { title: 'Gold Membership', price: '$19.99 / month', icon: '<i class="fa-solid fa-star" style="color:var(--accent)"></i>' },
    platinum: { title: 'Platinum Membership', price: '$39.99 / month', icon: '<i class="fa-solid fa-gem" style="color:#e5e4e2"></i>' }
  };

  const selected = tiers[tier];
  document.getElementById('modal-icon').innerHTML = selected.icon;
  document.getElementById('modal-title').textContent = selected.title;
  document.getElementById('modal-desc').textContent = `You will be charged ${selected.price}`;
  document.getElementById('modal-price').textContent = selected.price;
  document.getElementById('membership-modal').classList.remove('hidden');

  // Set up PayPal button
  document.getElementById('modal-paypal-btn').onclick = async () => {
    try {
      const res = await fetch('http://localhost:8000/payments/membership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier: tier,
          user_email: user.email,
          user_name: user.name || 'Guest',
          user_id: user.id
        })
      });

      const data = await res.json();

      if (data.approval_url) {
        window.location.href = data.approval_url;
      }
    } catch (err) {
      alert('Server error. Please try again.');
    }
  };
}

// ===== CLOSE MODAL =====
function closeModal() {
  document.getElementById('membership-modal').classList.add('hidden');
}

// ===== CLOSE ON BACKDROP =====
document.getElementById('membership-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));


// ===== DIRECT BUTTON LISTENERS =====
document.querySelector('.silver-btn')?.addEventListener('click', () => selectMembership('silver'));
document.querySelector('.gold-btn')?.addEventListener('click', () => selectMembership('gold'));
document.querySelector('.platinum-btn')?.addEventListener('click', () => selectMembership('platinum'));