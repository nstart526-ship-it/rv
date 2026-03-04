/* RVIT AI Assistant – floating chatbot widget
 *
 * - Beautiful, modern UI (floating pill button + glassmorphism chat panel)
 * - Works on every mirrored page once the small config snippet is injected
 * - Uses the local Express proxy (/api/chat) when window.USE_PROXY === true
 *   so your OpenRouter key stays on the server.
 *
 * Minimal HTML required (already added by the injector script):
 *   <!-- RVIT AI Assistant chatbot configuration -->
 *   <script>
 *     window.USE_PROXY = true;                 // use /api/chat proxy by default
 *     window.OPENROUTER_API_KEY = 'sk-or-...'; // only needed when not proxying
 *     window.BRAIN = 'rvit-website';           // optional behaviour/context tag
 *   </script>
 *   <script src="/rvit-chatbot.js"></script>
 */
(function () {
  // --- configuration & safety guards ----------------------------------------
  const apiKey = window.OPENROUTER_API_KEY || '';
  const model = 'arcee-ai/trinity-large-preview:free';
  const usingProxy = !!window.USE_PROXY;

  // If not using proxy, the key must be available to call OpenRouter directly
  if (!usingProxy && !apiKey) {
    console.warn('RVIT chatbot: OPENROUTER_API_KEY is not set and USE_PROXY is false.');
    return;
  }

  // Avoid double‑injection if the script is accidentally loaded twice
  if (document.getElementById('rvit-chat-panel') || document.getElementById('rvit-chat-btn')) {
    return;
  }

  // --- styles: modern, responsive, accessible -------------------------------
  const style = document.createElement('style');
  style.textContent = `
  :root {
    --rvit-chat-primary: #2563eb;
    --rvit-chat-primary-dark: #1d4ed8;
    --rvit-chat-bg: rgba(15, 23, 42, 0.97);
    --rvit-chat-border: rgba(148, 163, 184, 0.4);
    --rvit-chat-user: #0ea5e9;
    --rvit-chat-assistant: #1f2937;
    --rvit-chat-radius-lg: 16px;
    --rvit-chat-radius-md: 999px;
    --rvit-chat-shadow: 0 24px 60px rgba(15, 23, 42, 0.6);
    --rvit-chat-z: 2147483000;
  }

  #rvit-chat-btn {
    position: fixed;
    bottom: 24px;
    right: 24px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    border-radius: var(--rvit-chat-radius-md);
    border: none;
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
    color: #f9fafb;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 14px 35px rgba(37, 99, 235, 0.45);
    z-index: var(--rvit-chat-z);
    transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
  }

  #rvit-chat-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 20px 45px rgba(37, 99, 235, 0.6);
  }

  #rvit-chat-btn-icon {
    width: 26px;
    height: 26px;
    border-radius: 999px;
    background: radial-gradient(circle at 20% 20%, #fbbf24, #e11d48 55%, #4f46e5);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  #rvit-chat-btn-icon svg {
    width: 16px;
    height: 16px;
  }

  #rvit-chat-btn-label {
    white-space: nowrap;
  }

  #rvit-chat-panel {
    position: fixed;
    bottom: 96px;
    right: 24px;
    width: 360px;
    max-height: 560px;
    display: none;
    flex-direction: column;
    border-radius: var(--rvit-chat-radius-lg);
    background: radial-gradient(circle at top left, rgba(59, 130, 246, 0.35), transparent 60%),
                var(--rvit-chat-bg);
    border: 1px solid var(--rvit-chat-border);
    box-shadow: var(--rvit-chat-shadow);
    color: #e5e7eb;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    overflow: hidden;
    z-index: var(--rvit-chat-z);
  }

  @media (max-width: 600px) {
    #rvit-chat-panel {
      right: 12px;
      left: 12px;
      bottom: 88px;
      width: auto;
      max-height: 70vh;
    }
    #rvit-chat-btn {
      bottom: 16px;
      right: 16px;
    }
  }

  #rvit-chat-header {
    position: relative;
    padding: 12px 14px 10px 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.35);
  }

  #rvit-chat-header-avatar {
    width: 32px;
    height: 32px;
    border-radius: 999px;
    background: radial-gradient(circle at 20% 20%, #fbbf24, #e11d48 55%, #4f46e5);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 700;
    color: white;
  }

  #rvit-chat-header-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  #rvit-chat-header-title {
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  #rvit-chat-header-subtitle {
    font-size: 11px;
    color: #cbd5f5;
  }

  #rvit-chat-status {
    font-size: 11px;
    color: #bbf7d0;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  #rvit-chat-status-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background-color: #22c55e;
    box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.28);
  }

  #rvit-chat-close {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 26px;
    height: 26px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: #9ca3af;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    transition: background 0.15s ease, color 0.15s ease;
  }

  #rvit-chat-close:hover {
    background: rgba(15, 23, 42, 0.8);
    color: #e5e7eb;
  }

  #rvit-chat-messages {
    flex: 1;
    padding: 10px 12px 12px 12px;
    overflow-y: auto;
    font-size: 13px;
    line-height: 1.5;
  }

  .rvit-chat-message-row {
    display: flex;
    margin-bottom: 6px;
  }

  .rvit-chat-message-row.user {
    justify-content: flex-end;
  }

  .rvit-chat-bubble {
    max-width: 78%;
    padding: 7px 10px;
    border-radius: 14px;
    word-wrap: break-word;
    white-space: pre-wrap;
  }

  .rvit-chat-bubble.user {
    background: linear-gradient(135deg, #0ea5e9, #2563eb);
    color: #eff6ff;
    border-bottom-right-radius: 4px;
  }

  .rvit-chat-bubble.assistant {
    background: rgba(15, 23, 42, 0.96);
    border: 1px solid rgba(55, 65, 81, 0.9);
    color: #e5e7eb;
    border-bottom-left-radius: 4px;
  }

  .rvit-chat-message-meta {
    font-size: 10px;
    color: #9ca3af;
    margin-top: 1px;
  }

  .rvit-chat-message-row.user .rvit-chat-message-meta {
    text-align: right;
  }

  #rvit-chat-suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 0 12px 8px 12px;
  }

  .rvit-chat-suggestion {
    border-radius: 999px;
    border: 1px solid rgba(148, 163, 184, 0.6);
    background: rgba(15, 23, 42, 0.8);
    color: #e5e7eb;
    font-size: 11px;
    padding: 4px 10px;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
  }

  .rvit-chat-suggestion:hover {
    background: rgba(37, 99, 235, 0.25);
    border-color: #60a5fa;
    transform: translateY(-1px);
  }

  #rvit-chat-input {
    border-top: 1px solid rgba(148, 163, 184, 0.35);
    padding: 8px 10px 10px 10px;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    background: radial-gradient(circle at top, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 1));
  }

  #rvit-chat-input-field {
    flex: 1;
    min-height: 34px;
    max-height: 80px;
    resize: none;
    border-radius: 12px;
    border: 1px solid rgba(75, 85, 99, 0.9);
    padding: 7px 9px;
    font-size: 13px;
    font-family: inherit;
    background: rgba(15, 23, 42, 0.9);
    color: #e5e7eb;
    outline: none;
  }

  #rvit-chat-input-field::placeholder {
    color: #6b7280;
  }

  #rvit-chat-send {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    border: none;
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
    color: #f9fafb;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease, opacity 0.12s ease;
  }

  #rvit-chat-send:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 25px rgba(37, 99, 235, 0.5);
  }

  #rvit-chat-send:disabled {
    opacity: 0.5;
    cursor: default;
    box-shadow: none;
  }

  #rvit-chat-typing {
    padding: 2px 14px 6px 14px;
    font-size: 11px;
    color: #9ca3af;
    display: none;
  }

  #rvit-chat-typing span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .rvit-chat-typing-dot {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background-color: #9ca3af;
    opacity: 0.5;
    animation: rvit-chat-typing-bounce 1.2s infinite ease-in-out;
  }

  .rvit-chat-typing-dot:nth-child(2) {
    animation-delay: -0.2s;
  }

  .rvit-chat-typing-dot:nth-child(3) {
    animation-delay: -0.4s;
  }

  @keyframes rvit-chat-typing-bounce {
    0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
    40% { transform: translateY(-2px); opacity: 1; }
  }
  `;
  document.head.appendChild(style);

  // --- DOM construction -----------------------------------------------------
  const panel = document.createElement('div');
  panel.id = 'rvit-chat-panel';

  // Header
  const header = document.createElement('div');
  header.id = 'rvit-chat-header';

  const avatar = document.createElement('div');
  avatar.id = 'rvit-chat-header-avatar';
  avatar.textContent = 'AI';

  const headerText = document.createElement('div');
  headerText.id = 'rvit-chat-header-text';

  const title = document.createElement('div');
  title.id = 'rvit-chat-header-title';
  title.textContent = 'RVIT AI Assistant';

  const subtitle = document.createElement('div');
  subtitle.id = 'rvit-chat-header-subtitle';
  subtitle.textContent = 'Ask anything about RVIT, admissions, academics & more.';

  const status = document.createElement('div');
  status.id = 'rvit-chat-status';
  const statusDot = document.createElement('span');
  statusDot.id = 'rvit-chat-status-dot';
  const statusLabel = document.createElement('span');
  statusLabel.textContent = 'Online';
  status.appendChild(statusDot);
  status.appendChild(statusLabel);

  headerText.appendChild(title);
  headerText.appendChild(subtitle);
  headerText.appendChild(status);

  const closeBtn = document.createElement('button');
  closeBtn.id = 'rvit-chat-close';
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close RVIT AI Assistant');
  closeBtn.innerHTML = '&times;';

  header.appendChild(avatar);
  header.appendChild(headerText);
  header.appendChild(closeBtn);

  // Messages
  const messagesContainer = document.createElement('div');
  messagesContainer.id = 'rvit-chat-messages';

  // Suggestions row
  const suggestionsRow = document.createElement('div');
  suggestionsRow.id = 'rvit-chat-suggestions';

  const suggestions = [
    'Admission process for B.Tech 2026',
    'Cut-off ranks and eligibility',
    'Campus facilities & hostels',
    'Training & placement support',
  ];

  suggestions.forEach((text) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'rvit-chat-suggestion';
    chip.textContent = text;
    chip.addEventListener('click', () => {
      sendMessage(text);
    });
    suggestionsRow.appendChild(chip);
  });

  // Typing indicator
  const typingRow = document.createElement('div');
  typingRow.id = 'rvit-chat-typing';
  typingRow.innerHTML =
    '<span>Assistant is typing <span class="rvit-chat-typing-dot"></span><span class="rvit-chat-typing-dot"></span><span class="rvit-chat-typing-dot"></span></span>';

  // Input area
  const inputArea = document.createElement('div');
  inputArea.id = 'rvit-chat-input';

  const inputField = document.createElement('textarea');
  inputField.id = 'rvit-chat-input-field';
  inputField.rows = 1;
  inputField.placeholder = 'Type your question about RVIT here...';

  const sendBtn = document.createElement('button');
  sendBtn.id = 'rvit-chat-send';
  sendBtn.type = 'button';
  sendBtn.setAttribute('aria-label', 'Send message');
  sendBtn.innerHTML = '&#10148;'; // arrow

  inputArea.appendChild(inputField);
  inputArea.appendChild(sendBtn);

  // Assemble panel
  panel.appendChild(header);
  panel.appendChild(messagesContainer);
  panel.appendChild(suggestionsRow);
  panel.appendChild(typingRow);
  panel.appendChild(inputArea);

  document.body.appendChild(panel);

  // Floating button
  const floatBtn = document.createElement('button');
  floatBtn.id = 'rvit-chat-btn';
  floatBtn.type = 'button';
  floatBtn.setAttribute('aria-label', 'Open RVIT AI Assistant');

  const btnIcon = document.createElement('span');
  btnIcon.id = 'rvit-chat-btn-icon';
  btnIcon.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3C7.03 3 3 6.58 3 11c0 2.05.86 3.93 2.3 5.39-.16 1.39-.63 2.79-1.28 3.99 1.71-.19 3.35-.7 4.75-1.38.98.31 2.02.5 3.23.5 4.97 0 9-3.58 9-8s-4.03-8-9-8z" fill="currentColor"/></svg>';

  const btnLabel = document.createElement('span');
  btnLabel.id = 'rvit-chat-btn-label';
  btnLabel.textContent = 'Ask RVIT';

  floatBtn.appendChild(btnIcon);
  floatBtn.appendChild(btnLabel);

  document.body.appendChild(floatBtn);

  // --- helpers --------------------------------------------------------------
  function appendMessage(role, text) {
    const row = document.createElement('div');
    row.className = 'rvit-chat-message-row ' + role;

    const bubble = document.createElement('div');
    bubble.className = 'rvit-chat-bubble ' + (role === 'user' ? 'user' : 'assistant');
    bubble.textContent = text;

    const meta = document.createElement('div');
    meta.className = 'rvit-chat-message-meta';
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    meta.textContent = role === 'user' ? `You • ${time}` : `Assistant • ${time}`;

    const wrapper = document.createElement('div');
    wrapper.appendChild(bubble);
    wrapper.appendChild(meta);

    row.appendChild(wrapper);
    messagesContainer.appendChild(row);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function setTyping(visible) {
    typingRow.style.display = visible ? 'block' : 'none';
  }

  function setBusy(isBusy) {
    sendBtn.disabled = isBusy;
    if (isBusy) {
      statusLabel.textContent = 'Thinking...';
    } else {
      statusLabel.textContent = 'Online';
    }
  }

  // Initial welcome message
  appendMessage(
    'assistant',
    'Hi, I am the RVIT AI Assistant. I can help you with admissions, courses, placements, campus life and more. What would you like to know?'
  );

  // --- networking / chat logic ---------------------------------------------
  function getPageContext() {
    try {
      const text = (document.body && document.body.innerText) || '';
      // compress whitespace and cap length so the prompt stays reasonable
      return text.replace(/\s+/g, ' ').trim().slice(0, 6000);
    } catch (e) {
      return '';
    }
  }

  async function sendMessage(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return;

    appendMessage('user', trimmed);
    inputField.value = '';
    setTyping(true);
    setBusy(true);

    const systemMsg = {
      role: 'system',
      content:
        'You are the official RVIT AI Assistant for the mirrored site of https://www.rvit.edu.in. ' +
        'Answer questions clearly and concisely using information that would reasonably be found on the RVIT website, ' +
        'including admissions, departments, placements, facilities, contact, and policies. ' +
        'If you do not know something, say you are not sure rather than inventing data. ' +
        'BRAIN=' +
        (window.BRAIN || 'rvit-website'),
    };

    const pageContext = getPageContext();
    const contextMsg = pageContext
      ? {
          role: 'system',
          content:
            'Here is the raw text content of the current RVIT webpage the user is viewing. Use it as the primary factual ' +
            'source when answering. If information is not present here, fall back to your general knowledge but say when you are unsure:\n\n' +
            pageContext,
        }
      : null;

    try {
      const endpoint = usingProxy ? '/api/chat' : 'https://openrouter.ai/api/v1/chat/completions';
      const headers = { 'Content-Type': 'application/json' };
      if (!usingProxy) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [systemMsg].concat(contextMsg ? [contextMsg] : []).concat([{ role: 'user', content: trimmed }]),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const serverMsg =
          (data && (data.error || data.message)) ||
          `Server returned status ${response.status} when calling the AI service.`;
        appendMessage(
          'assistant',
          'I could not get a valid response from the AI service. Details: ' + String(serverMsg)
        );
        return;
      }

      const reply =
        (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) ||
        'The AI service responded, but without any text I can show.';
      appendMessage('assistant', reply);
    } catch (err) {
      console.error('RVIT chatbot error', err);
      appendMessage(
        'assistant',
        'I am having trouble reaching the server. Please check your internet connection or try again in a moment.'
      );
    } finally {
      setTyping(false);
      setBusy(false);
    }
  }

  // --- event wiring ---------------------------------------------------------
  floatBtn.addEventListener('click', () => {
    const isHidden = panel.style.display === 'none' || panel.style.display === '';
    panel.style.display = isHidden ? 'flex' : 'none';
    if (isHidden) {
      inputField.focus();
    }
  });

  closeBtn.addEventListener('click', () => {
    panel.style.display = 'none';
  });

  sendBtn.addEventListener('click', () => {
    sendMessage(inputField.value);
  });

  inputField.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputField.value);
    }
  });
})();
