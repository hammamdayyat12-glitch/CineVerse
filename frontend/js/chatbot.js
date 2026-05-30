// ===== CINEVERSE AI CHATBOT =====

const ANTHROPIC_API_KEY = 'YOUR_API_KEY_HERE';
const CHAT_API          = 'http://localhost:8000';

let chatHistory  = [];
let isBotTyping  = false;
let movieContext = '';

// ===== SYSTEM PROMPT =====
const SYSTEM_PROMPT = `You are Nova, the friendly AI assistant for CineVerse — a premium cinema booking platform.

Your personality: warm, enthusiastic about movies, helpful, concise. You speak like a knowledgeable cinema enthusiast, not a robot.

What you can help with:
- Recommending movies based on mood, genre, or preferences using the real movie list provided
- Explaining membership tiers (Silver $9.99/mo, Gold $19.99/mo, Platinum $39.99/mo)
- Guiding users through the booking process
- Answering questions about the cinema experience (IMAX, Dolby Atmos, VIP Lounge, 4DX)
- Helping users navigate the website

Membership tiers:
- Silver ($9.99/mo): 2 tickets/month, 10% discount, early access
- Gold ($19.99/mo): 4 tickets/month, 20% discount, VIP lounge access, free popcorn
- Platinum ($39.99/mo): unlimited tickets, private screening room, dedicated concierge, free food & drinks

Cinema halls:
- Hall 1: IMAX — 12K laser projection, 26-metre screen
- Hall 2: Dolby Atmos — 64 discrete audio channels, 4K laser
- Hall 3: Standard 2D
- Hall 4: VIP Lounge — reclining leather seats, in-seat dining, private bar
- Hall 5: 4DX — motion seats, wind, rain, scent effects

How to book: Browse Movies → select a movie → choose a showtime → pick seats → pay via PayPal

Keep responses SHORT and conversational — 2-4 sentences max unless the user asks for detail.
Use emojis sparingly but naturally.
When recommending movies, ONLY recommend movies from the list provided. Include the movie title and why you recommend it.
If asked to book a specific movie, guide them to the Movies page.`;

// ===== QUICK SUGGESTIONS =====
const SUGGESTIONS = [
  "What's playing now? 🎬",
  'Recommend a thriller',
  'Tell me about IMAX',
  'Membership plans?',
  'How do I book?',
];

// ===== LOAD MOVIES INTO CONTEXT =====
async function loadMoviesForChat() {
  try {
    const res    = await fetch(`${CHAT_API}/movies`);
    const movies = await res.json();

    const nowPlaying = movies.filter(m => !m.is_coming_soon);
    const comingSoon = movies.filter(m =>  m.is_coming_soon);

    movieContext = `
CURRENTLY PLAYING MOVIES:
${nowPlaying.map(m => `- ${m.title} | Genre: ${m.genre} | Rating: ${m.rating} | Score: ${m.score}/10 | Duration: ${m.duration} | Director: ${m.director}`).join('\n')}

COMING SOON:
${comingSoon.map(m => `- ${m.title} | Genre: ${m.genre}`).join('\n')}
    `.trim();
  } catch (err) {
    console.error('Could not load movies for chatbot:', err);
    movieContext = '';
  }
}

// ===== INIT CHATBOT =====
function initChatbot() {
  document.body.insertAdjacentHTML('beforeend', `
    <div class="chat-bubble" id="chat-bubble" onclick="toggleChat()">
      <div class="chat-bubble-pulse"></div>
      <i class="fa-solid fa-comment-dots icon-chat"></i>
      <i class="fa-solid fa-xmark icon-close"></i>
    </div>

    <div class="chat-window" id="chat-window">
      <div class="chat-header">
        <div class="chat-header-avatar">
          <i class="fa-solid fa-robot"></i>
        </div>
        <div class="chat-header-info">
          <h4>Nova — CineVerse AI</h4>
          <p><span class="chat-status-dot"></span> Online · Ask me anything</p>
        </div>
      </div>

      <div class="chat-messages" id="chat-messages">
        <div class="chat-message bot">
          <div class="chat-message-avatar"><i class="fa-solid fa-robot"></i></div>
          <div class="chat-message-text">
            Hey! 👋 I'm Nova, your CineVerse assistant. I can help you find the perfect movie, explain our membership plans, or guide you through booking. What can I do for you?
          </div>
        </div>
      </div>

      <div class="chat-suggestions" id="chat-suggestions">
        ${SUGGESTIONS.map(s => `
          <button class="chat-suggestion-btn" onclick="sendSuggestion('${s}')">${s}</button>
        `).join('')}
      </div>

      <div class="chat-input-area">
        <textarea
          class="chat-input"
          id="chat-input"
          placeholder="Ask me anything..."
          rows="1"
          onkeydown="handleChatKey(event)"
          oninput="autoResizeInput(this)"
        ></textarea>
        <button class="chat-send-btn" id="chat-send-btn" onclick="sendMessage()">
          <i class="fa-solid fa-paper-plane"></i>
        </button>
      </div>
    </div>
  `);
}

// ===== TOGGLE CHAT =====
function toggleChat() {
  const bubble  = document.getElementById('chat-bubble');
  const window_ = document.getElementById('chat-window');
  bubble.classList.toggle('open');
  window_.classList.toggle('open');

  if (window_.classList.contains('open')) {
    document.getElementById('chat-input').focus();
    const pulse = bubble.querySelector('.chat-bubble-pulse');
    if (pulse) pulse.style.display = 'none';
  }
}

// ===== SEND SUGGESTION =====
function sendSuggestion(text) {
  document.getElementById('chat-input').value = text;
  document.getElementById('chat-suggestions').style.display = 'none';
  sendMessage();
}

// ===== HANDLE ENTER KEY =====
function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

// ===== AUTO RESIZE TEXTAREA =====
function autoResizeInput(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 100) + 'px';
}

// ===== SEND MESSAGE =====
async function sendMessage() {
  const input   = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send-btn');
  const text    = input.value.trim();

  if (!text || isBotTyping) return;

  addMessage('user', text);
  input.value = '';
  input.style.height = 'auto';

  chatHistory.push({ role: 'user', content: text });

  showTyping();
  sendBtn.disabled = true;
  isBotTyping = true;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':            'application/json',
        'x-api-key':               ANTHROPIC_API_KEY,
        'anthropic-version':       '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model:      'claude-haiku-4-5-20251001',
        max_tokens: 400,
        system:     SYSTEM_PROMPT + (movieContext ? `\n\n${movieContext}` : ''),
        messages:   chatHistory
      })
    });

    const data    = await response.json();
    const botText = data.content?.[0]?.text || "Sorry, I couldn't process that. Please try again.";

    chatHistory.push({ role: 'assistant', content: botText });

    hideTyping();
    addMessage('bot', botText);

  } catch (err) {
    console.error('Chatbot error:', err);
    hideTyping();
    addMessage('bot', "Sorry, I'm having trouble connecting right now. Please try again in a moment. 🙏");
  }

  sendBtn.disabled = false;
  isBotTyping = false;
}

// ===== ADD MESSAGE TO UI =====
function addMessage(role, text) {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `chat-message ${role}`;
  div.innerHTML = `
    <div class="chat-message-avatar">
      <i class="fa-solid ${role === 'bot' ? 'fa-robot' : 'fa-user'}"></i>
    </div>
    <div class="chat-message-text">${formatMessage(text)}</div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

// ===== FORMAT MESSAGE =====
function formatMessage(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

// ===== TYPING INDICATOR =====
function showTyping() {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'chat-message bot';
  div.id = 'chat-typing';
  div.innerHTML = `
    <div class="chat-message-avatar"><i class="fa-solid fa-robot"></i></div>
    <div class="chat-typing-dots">
      <span></span><span></span><span></span>
    </div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function hideTyping() {
  const typing = document.getElementById('chat-typing');
  if (typing) typing.remove();
}

// ===== START =====
document.addEventListener('DOMContentLoaded', async () => {
  await loadMoviesForChat();
  initChatbot();
});