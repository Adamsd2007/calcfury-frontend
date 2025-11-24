const body = document.body;
const navToggle = document.querySelector('.cf-mobile-toggle');
const navLinks = document.querySelector('.cf-links');
const themeToggle = document.querySelector('#darkToggle');
const globalSearch = document.getElementById('globalSearch');

// Mobile nav
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

// Theme toggle
const storedTheme = localStorage.getItem('calcfury-theme');
if (storedTheme === 'dark') body.classList.add('dark');
if (themeToggle) {
  themeToggle.checked = body.classList.contains('dark');
  themeToggle.addEventListener('change', () => {
    body.classList.toggle('dark');
    localStorage.setItem(
      'calcfury-theme',
      body.classList.contains('dark') ? 'dark' : 'light'
    );
  });
}

// Smooth scroll for anchor links
const smoothLinks = document.querySelectorAll('a[href^="#"]');
smoothLinks.forEach((link) => {
  link.addEventListener('click', (e) => {
    const targetId = link.getAttribute('href');
    if (targetId && targetId.startsWith('#')) {
      e.preventDefault();
      document.querySelector(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// Global search filter for data-search items
if (globalSearch) {
  globalSearch.addEventListener('input', () => {
    const q = globalSearch.value.toLowerCase();
    document.querySelectorAll('[data-search]').forEach((el) => {
      el.style.display = el.dataset.search.includes(q) ? 'flex' : 'none';
    });
  });
}

// Blog filters
const filterButtons = document.querySelectorAll('.filter-btn');
const postCards = document.querySelectorAll('[data-category]');
filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const cat = btn.dataset.filter || 'all';
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    postCards.forEach((card) => {
      const show = cat === 'all' || card.dataset.category === cat;
      card.style.display = show ? 'flex' : 'none';
    });
  });
});

// Contact form
const contactForm = document.querySelector('#contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.querySelector('#contact-status');
    const formData = new FormData(contactForm);
    const payload = Object.fromEntries(formData.entries());
    if (!payload.name || !payload.email || !payload.message) {
      status.textContent = 'Please fill out all fields.';
      status.style.color = '#ff3b47';
      return;
    }
    try {
      status.textContent = 'Sending...';
      const res = await fetch('http://localhost:5000/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        status.textContent = 'Thanks! We will reply via email.';
        status.style.color = 'green';
        contactForm.reset();
      } else {
        window.location.href =
          `mailto:support@calcfury.com?subject=Creator%20Inquiry&body=` +
          encodeURIComponent(payload.message);
      }
    } catch (err) {
      window.location.href =
        `mailto:support@calcfury.com?subject=Creator%20Inquiry&body=` +
        encodeURIComponent(payload.message);
    }
  });
}

// =====================
// CHATBOT LOGIC (typing + tools)
// =====================
document.addEventListener('DOMContentLoaded', () => {
  const bubble = document.getElementById('chatbotBubble');
  const panel = document.getElementById('chatbotPanel');
  const closeChat = document.getElementById('closeChat');
  const chatSend = document.getElementById('chatSend');
  const chatInput = document.getElementById('chatInput');
  const chatMessages = document.getElementById('chatMessages');

  // Open panel
  if (bubble && panel) {
    bubble.addEventListener('click', () => {
      panel.classList.remove('hidden');
      chatInput && chatInput.focus();
    });
  }

  // Close panel
  if (closeChat && panel) {
    closeChat.addEventListener('click', () => {
      panel.classList.add('hidden');
    });
  }

  // Add message bubble
  function addMessage(text, sender) {
    const div = document.createElement('div');
    div.classList.add('message', sender);
    div.innerText = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return div;
  }

  // Typing indicator bubble
  function showTyping() {
    return addMessage('Typing...', 'bot');
  }

  // ChatGPT-style typing animation
  function typeIntoBubble(div, fullText, speed = 15) {
    div.innerText = '';
    let i = 0;
    const interval = setInterval(() => {
      div.innerText = fullText.slice(0, i);
      i++;
      if (i > fullText.length) {
        clearInterval(interval);
      }
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, speed);
  }

  // Detect /command for tools → returns { tool, input } or null
  function parseToolCommand(text) {
    const parts = text.trim().split(' ');
    const cmd = (parts[0] || '').toLowerCase();
    const rest = parts.slice(1).join(' ').trim();
    if (!cmd.startsWith('/')) return null;

    if (cmd === '/yt' || cmd === '/yt-title') {
      return { tool: 'youtube_title', input: rest };
    }
    if (cmd === '/yt-tags') {
      return { tool: 'youtube_tags', input: rest };
    }
    if (cmd === '/yt-keywords') {
      return { tool: 'youtube_keywords', input: rest };
    }
    if (cmd === '/ig' || cmd === '/ig-cap') {
      return { tool: 'instagram_caption', input: rest };
    }
    if (cmd === '/tt-tags' || cmd === '/tt') {
      return { tool: 'tiktok_hashtags', input: rest };
    }

    // Unknown /command
    return { tool: null, input: rest };
  }

  // Handle tool integration via /commands (Option D)
  async function handleToolCommand(rawText) {
    const parsed = parseToolCommand(rawText);
    if (!parsed) return false; // no slash command → normal chat

    const { tool, input } = parsed;

    if (!tool) {
      addMessage(
        "I didn't recognize that command. Try /yt, /yt-tags, /yt-keywords, /ig, or /tt-tags.",
        'bot'
      );
      return true;
    }

    if (!input) {
      addMessage('Please add a topic after the command.', 'bot');
      return true;
    }

    const typingBubble = showTyping();

    try {
      const res = await fetch('http://localhost:5000/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool, input })
      });

      const data = await res.json();

      if (typingBubble && chatMessages.contains(typingBubble)) {
        chatMessages.removeChild(typingBubble);
      }

      const resultText =
        data?.result ||
        'I could not generate a result from this tool. Please try again.';
      const botBubble = addMessage('', 'bot');
      typeIntoBubble(botBubble, resultText);
    } catch (err) {
      console.error(err);
      if (typingBubble && chatMessages.contains(typingBubble)) {
        chatMessages.removeChild(typingBubble);
      }
      addMessage('⚠️ Tool error: could not reach generator API.', 'bot');
    }

    return true;
  }

  // Normal chat with AI backend
  async function sendChatToAI(text) {
    const typingBubble = showTyping();

    try {
      const res = await fetch('http://localhost:5000/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });

      const data = await res.json();

      if (typingBubble && chatMessages.contains(typingBubble)) {
        chatMessages.removeChild(typingBubble);
      }

      const reply = data?.reply || 'No reply received.';
      const botBubble = addMessage('', 'bot');
      typeIntoBubble(botBubble, reply);
    } catch (err) {
      console.error(err);
      if (typingBubble && chatMessages.contains(typingBubble)) {
        chatMessages.removeChild(typingBubble);
      }
      addMessage('⚠️ Error: Could not reach AI server.', 'bot');
    }
  }

  // Unified send handler
  async function sendMessage() {
    if (!chatInput) return;
    const text = chatInput.value.trim();
    if (!text) return;

    addMessage(text, 'me');
    chatInput.value = '';

    // Try tools first (/yt, /ig, /tt-tags...)
    const handledByTool = await handleToolCommand(text);
    if (!handledByTool) {
      // Normal assistant chat
      await sendChatToAI(text);
    }
  }

  // Button send
  if (chatSend) {
    chatSend.addEventListener('click', sendMessage);
  }

  // Enter key send
  if (chatInput) {
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
  }
});

// Global search submit on Enter
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('globalSearch');
  if (!searchInput) return;

  searchInput.addEventListener('keyup', (e) => {
    const q = e.target.value.trim().toLowerCase();
    if (e.key === 'Enter' && q !== '') {
      window.location.href = `/search.html?q=${encodeURIComponent(q)}`;
    }
  });
});
// =====================
// YOUTUBE THUMBNAIL PREVIEW TOOL
// =====================
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("youtubeUrl");
  const preview = document.getElementById("thumbnailPreview");
  const showBtn = document.getElementById("generateThumbnail");
  const downloadBtn = document.getElementById("downloadThumb");

  if (!input || !preview || !showBtn) return; // Not on this page

  function extractYouTubeID(url) {
    const patterns = [
      /v=([^&]+)/,
      /youtu\.be\/([^?]+)/,
      /youtube\.com\/shorts\/([^?]+)/,
      /embed\/([^?]+)/
    ];
    for (const p of patterns) {
      const m = url.match(p);
      if (m) return m[1];
    }
    return null;
  }

  showBtn.addEventListener("click", () => {
    const url = input.value.trim();
    const id = extractYouTubeID(url);

    if (!id) {
      preview.innerHTML = "<p style='color:red'>Invalid YouTube link.</p>";
      return;
    }

    const high = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
    const fallback = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

    preview.innerHTML = `<img id="thumbImg" src="${high}" />`;
    const img = document.getElementById("thumbImg");
    window.currentVideoID = id;

    img.onerror = () => {
      img.src = fallback;
      window.currentThumbnailURL = fallback;
    };
    img.onload = () => {
      window.currentThumbnailURL = img.src;
    };
  });

  if (downloadBtn) {
    downloadBtn.addEventListener("click", () => {
      if (!window.currentThumbnailURL) {
        preview.innerHTML = "<p style='color:red'>Generate a thumbnail first.</p>";
        return;
      }

      const a = document.createElement("a");
      a.href = window.currentThumbnailURL;
      a.download = `${window.currentVideoID}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }
});
