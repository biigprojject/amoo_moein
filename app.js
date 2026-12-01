(() => {
  'use strict';

  const STORAGE = {
    DEVICE_ID: 'amoo.device_id',
    ALLOWLIST: 'amoo.allowlist',
    KEYS: 'amoo.keys',
    THREADS: 'amoo.threads',
    ACTIVE_THREAD: 'amoo.active_thread',
    MODE: 'amoo.mode'
  };

  const PERSIAN_LABELS = ['الف', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ', 'ح'];
  const CHAIR_ORDER = ['gemini', 'ovh397', 'or_nemotron', 'groq', 'ovh120', 'poll'];

  const PROVIDERS = [
    {
      id: 'gemini',
      name: 'Gemini 2.5 Flash',
      keyless: false,
      keyLabel: 'کلید Google Gemini',
      placeholder: 'AIza...',
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      model: 'gemini-2.5-flash',
      timeoutMs: 60000
    },
    {
      id: 'groq',
      name: 'Groq (GPT-OSS 120B)',
      keyless: false,
      keyLabel: 'کلید Groq',
      placeholder: 'gsk_...',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'openai/gpt-oss-120b',
      timeoutMs: 60000
    },
    {
      id: 'or_nemotron',
      name: 'OpenRouter (Nemotron 550B)',
      keyless: false,
      keyLabel: 'کلید OpenRouter',
      placeholder: 'sk-or-...',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      timeoutMs: 75000
    },
    {
      id: 'nvidia',
      name: 'NVIDIA NIM (Llama 3.3 70B)',
      keyless: false,
      keyLabel: 'کلید NVIDIA NIM',
      placeholder: 'nvapi-...',
      url: 'https://integrate.api.nvidia.com/v1/chat/completions',
      model: 'meta/llama-3.3-70b-instruct',
      timeoutMs: 60000
    },
    {
      id: 'zai',
      name: 'Z.ai (GLM-4.7-Flash)',
      keyless: false,
      keyLabel: 'کلید Z.ai',
      placeholder: 'zai_...',
      url: 'https://api.z.ai/api/paas/v4/chat/completions',
      model: 'glm-4.7-flash',
      timeoutMs: 60000
    },
    {
      id: 'ovh120',
      name: 'OVH GPT-OSS 120B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'openai/gpt-oss-120b',
      timeoutMs: 55000
    },
    {
      id: 'ovh397',
      name: 'OVH Qwen 3.5 397B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Qwen/Qwen3.5-397B-A17B',
      timeoutMs: 65000
    },
    {
      id: 'ovh27',
      name: 'OVH Qwen 3.8 27B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Qwen/Qwen3.8-27B',
      timeoutMs: 55000
    },
    {
      id: 'ovh70',
      name: 'OVH Llama 3.3 70B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'meta-llama/Llama-3.3-70B-Instruct',
      timeoutMs: 55000
    },
    {
      id: 'ovh20',
      name: 'OVH GPT-OSS 20B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'openai/gpt-oss-20b',
      timeoutMs: 55000
    },
    {
      id: 'ovh9',
      name: 'OVH Qwen 3.5 9B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Qwen/Qwen3.5-9B',
      timeoutMs: 55000
    },
    {
      id: 'poll',
      name: 'Pollinations OpenAI',
      keyless: true,
      url: 'https://text.pollinations.ai/openai',
      model: 'openai',
      timeoutMs: 55000
    }
  ];

  // ---------- ابزارهای ذخیره‌سازی ----------
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  // ---------- قفل دستگاه ----------
  function getOrCreateDeviceId() {
    let id = localStorage.getItem(STORAGE.DEVICE_ID);
    if (!id || !/^\d{12}$/.test(id)) {
      const digits = [];
      const arr = new Uint32Array(12);
      crypto.getRandomValues(arr);
      for (let i = 0; i < 12; i++) digits.push(String(arr[i] % 10));
      if (digits[0] === '0') digits[0] = '7';
      id = digits.join('');
      localStorage.setItem(STORAGE.DEVICE_ID, id);
    }
    return id;
  }

  function getAllowlist() {
    const list = readJson(STORAGE.ALLOWLIST, null);
    if (Array.isArray(list) && list.length > 0) return list;
    const initial = [getOrCreateDeviceId()];
    writeJson(STORAGE.ALLOWLIST, initial);
    return initial;
  }

  function isDeviceAllowed() {
    return getAllowlist().includes(getOrCreateDeviceId());
  }

  function isAdmin() {
    const list = getAllowlist();
    return list.length > 0 && list[0] === getOrCreateDeviceId();
  }

  function getKeys() {
    return readJson(STORAGE.KEYS, {});
  }

  function providerUsable(provider) {
    if (provider.keyless) return true;
    const keys = getKeys();
    return Boolean(keys[provider.id] && keys[provider.id].trim().length > 0);
  }

  // ---------- استخراج پاسخ تمیز ----------
  function extractCleanAnswer(message) {
    if (!message) return '';
    let content = typeof message.content === 'string' ? message.content : '';
    content = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (content) return content;

    const reasoning = message.reasoning || message.reasoning_content || '';
    if (!reasoning || typeof reasoning !== 'string') return '';

    const markers = ['پاسخ نهایی:', 'پاسخ نهایی', 'جمع‌بندی:', 'جمع‌بندی', 'final answer:', 'final answer'];
    const lower = reasoning.toLowerCase();
    let bestIdx = -1;
    let bestLen = 0;

    for (const m of markers) {
      const idx = lower.lastIndexOf(m.toLowerCase());
      if (idx > bestIdx) {
        bestIdx = idx;
        bestLen = m.length;
      }
    }

    if (bestIdx !== -1) {
      const extracted = reasoning.slice(bestIdx + bestLen).replace(/^[:\s-]+/, '').trim();
      if (extracted) return extracted;
    }
    return '';
  }

  // ---------- فراخوانی مدل ----------
  async function callMember(provider, messages, timeoutOverride) {
    const controller = new AbortController();
    const timeoutMs = timeoutOverride || provider.timeoutMs || 55000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers = { 'Content-Type': 'application/json' };
    if (!provider.keyless) {
      const key = (getKeys()[provider.id] || '').trim();
      if (!key) {
        clearTimeout(timer);
        throw new Error('کلید API تنظیم نشده است');
      }
      headers.Authorization = `Bearer ${key}`;
    }

    try {
      const res = await fetch(provider.url, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model: provider.model,
          messages,
          temperature: 0.6,
          max_tokens: 1800
        })
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}${errText ? ': ' + errText.slice(0, 80) : ''}`);
      }

      const data = await res.json();
      const msg = data?.choices?.[0]?.message;
      const answer = extractCleanAnswer(msg);
      if (!answer) throw new Error('پاسخ خالی');
      return { provider, answer };
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Fallback مقاوم Pollinations GET ----------
  async function callPollinationsGet(question) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    try {
      const prompt = encodeURIComponent(`به فارسی دقیق و کوتاه پاسخ بده:\n${question}`);
      const res = await fetch(`https://text.pollinations.ai/${prompt}`, {
        method: 'GET',
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = (await res.text()).trim();
      if (!text) throw new Error('پاسخ خالی');
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- دستیار آفلاین هوشمند داخلی ----------
  function offlineAssistantReply(question) {
    const q = question.trim();
    const lower = q.toLowerCase();

    // سلام و احوالپرسی
    if (/^(سلام|درود|hi|hello|hey|صبح بخیر|عصر بخیر|شب بخیر)/i.test(q)) {
      return 'سلام! ♛\nالان در **حالت آفلاین** (یا بدون دسترسی به سرورهای آنلاین) هستم، اما همچنان می‌توانم محاسبات ریاضی، تاریخ و ساعت دقیق، و راهنمایی‌های پایه را انجام دهم. هر زمان اینترنت برقرار شود، شورای مدل‌ها دوباره فعال می‌شود.';
    }

    // ساعت و تاریخ
    if (/(ساعت|تاریخ|امروز|چندمه|time|date)/i.test(lower)) {
      const now = new Date();
      const faDate = new Intl.DateTimeFormat('fa-IR', {
        dateStyle: 'full',
        timeStyle: 'short'
      }).format(now);
      return `🕒 زمان فعلی دستگاه شما:\n**${faDate}**`;
    }

    // محاسبات ریاضی ایمن
    const mathMatch = q.match(/^[\d\s+\-*/().%^]+$/);
    if (mathMatch) {
      try {
        const expr = q.replace(/\^/g, '**');
        const result = Function(`"use strict"; return (${expr})`)();
        if (typeof result === 'number' && Number.isFinite(result)) {
          return `🧮 نتیجه‌ی محاسبه:\n\`${q} = ${result}\``;
        }
      } catch {
        // نادیده بگیر
      }
    }

    return (
      '📡 **حالت آفلاین فعال است**\n\n' +
      'در حال حاضر به اینترنت یا سرورهای مدل دسترسی ندارم، اما اپلیکیشن کاملاً فعال است.\n' +
      'کارهایی که همین الان به‌صورت آفلاین انجام می‌دهم:\n' +
      '• محاسبات ریاضی (مثلاً بنویسید: `125 * 48 + 300`)\n' +
      '• نمایش تاریخ و ساعت دقیق شمسی (بنویسید: `امروز چندمه؟`)\n' +
      '• مرور و جستجو در تاریخچه‌ی گفتگوهای قبلی\n\n' +
      '💡 به‌محض برقراری اینترنت (یا افزودن کلید رایگان Gemini/Groq در ⚙️)، پاسخ‌های کامل هوش مصنوعی دوباره فعال می‌شوند.'
    );
  }

  function selectMembers(mode) {
    const usable = PROVIDERS.filter(providerUsable);
    if (mode === 'single') return usable.slice(0, 1);
    if (mode === 'fast') return usable.slice(0, 3);
    return usable.slice(0, 6);
  }

  function pickChair(usableProviders) {
    for (const id of CHAIR_ORDER) {
      const found = usableProviders.find((p) => p.id === id);
      if (found) return found;
    }
    return usableProviders[0] || null;
  }

  // ---------- منطق اصلی شورا + Fallback + آفلاین ----------
  async function askCouncil(question, historyMessages, mode, onStatus) {
    if (!navigator.onLine) {
      onStatus('حالت آفلاین...');
      return {
        finalAnswer: offlineAssistantReply(question),
        chairName: 'دستیار آفلاین ♛',
        members: []
      };
    }

    const members = selectMembers(mode);
    const recentContext = historyMessages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    const systemPrompt =
      'تو یکی از اعضای «شورای عالی Amoo Moein» هستی. به زبان فارسی روان، دقیق، صادقانه و ساختاریافته پاسخ بده.';

    onStatus(`دور ۱: هم‌فکری ${members.length} عضو شورا...`);
    const round1Results = await Promise.allSettled(
      members.map((p) =>
        callMember(p, [
          { role: 'system', content: systemPrompt },
          ...recentContext,
          { role: 'user', content: question }
        ])
      )
    );

    const successes = round1Results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => r.value);

    // اگر همه‌ی اعضای موازی خطا دادند، Fallback مقاوم با Pollinations GET
    if (successes.length === 0) {
      onStatus('تلاش با مسیر پشتیبان رایگان...');
      try {
        const fallbackText = await callPollinationsGet(question);
        return {
          finalAnswer: fallbackText,
          chairName: 'مسیر پشتیبان رایگان ♛',
          members: []
        };
      } catch {
        // اگر مسیر پشتیبان هم در دسترس نبود، دستیار آفلاین پاسخ می‌دهد
        return {
          finalAnswer: offlineAssistantReply(question),
          chairName: 'دستیار آفلاین ♛',
          members: []
        };
      }
    }

    if (mode === 'single' || successes.length === 1) {
      return {
        finalAnswer: successes[0].answer,
        chairName: successes[0].provider.name,
        members: successes
      };
    }

    let reviews = [];
    if (mode === 'supreme' && successes.length >= 2) {
      onStatus('دور ۲: داوری متقابل...');
      const anonymized = successes
        .map((s, idx) => `پاسخ ${PERSIAN_LABELS[idx] || idx + 1}:\n${s.answer}`)
        .join('\n\n---\n\n');

      const reviewResults = await Promise.allSettled(
        successes.slice(0, 4).map((s) =>
          callMember(s.provider, [
            { role: 'system', content: 'تو داور شورای Amoo Moein هستی. کوتاه و منصفانه امتیاز بده.' },
            { role: 'user', content: `سؤال: «${question}»\n\n${anonymized}` }
          ])
        )
      );
      reviews = reviewResults.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    }

    const chair = pickChair(successes.map((s) => s.provider));
    onStatus(`دور ۳: جمع‌بندی رئیس شورا (${chair.name})...`);

    const answersBlock = successes
      .map((s, idx) => `عضو ${PERSIAN_LABELS[idx] || idx + 1} (${s.provider.name}):\n${s.answer}`)
      .join('\n\n---\n\n');

    const reviewsBlock =
      reviews.length > 0
        ? '\n\nداوری‌ها:\n' + reviews.map((r) => `${r.provider.name}:\n${r.answer}`).join('\n\n')
        : '';

    try {
      const chairRes = await callMember(chair, [
        {
          role: 'system',
          content: 'تو رئیس «شورای عالی Amoo Moein» هستی. بهترین نکات را ترکیب کن و یک پاسخ نهایی جامع و شفاف به فارسی بنویس.'
        },
        {
          role: 'user',
          content: `سؤال:\n${question}\n\nپاسخ‌ها:\n${answersBlock}${reviewsBlock}`
        }
      ]);

      return {
        finalAnswer: chairRes.answer,
        chairName: chair.name,
        members: successes
      };
    } catch {
      return {
        finalAnswer: successes[0].answer,
        chairName: `${successes[0].provider.name} (پاسخ مستقیم)`,
        members: successes
      };
    }
  }

  // ---------- رندر ----------
  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderRichText(text) {
    let html = escapeHtml(text);
    html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
    html = html.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);
    return html;
  }

  // ---------- مدیریت گفتگوها ----------
  let threads = readJson(STORAGE.THREADS, []);
  let activeThreadId = localStorage.getItem(STORAGE.ACTIVE_THREAD) || null;
  let busy = false;
  let deferredPrompt = null;

  function getActiveThread() {
    let t = threads.find((x) => x.id === activeThreadId);
    if (!t) {
      t = { id: String(Date.now()), title: 'گفتگوی جدید', messages: [] };
      threads.unshift(t);
      activeThreadId = t.id;
      localStorage.setItem(STORAGE.ACTIVE_THREAD, activeThreadId);
      writeJson(STORAGE.THREADS, threads);
    }
    return t;
  }

  const els = {
    lockScreen: document.getElementById('lock-screen'),
    appShell: document.getElementById('app-shell'),
    lockDeviceId: document.getElementById('lock-device-id'),
    copyLockId: document.getElementById('copy-lock-id'),
    retryLockBtn: document.getElementById('retry-lock-btn'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    menuBtn: document.getElementById('menu-btn'),
    closeSidebarBtn: document.getElementById('close-sidebar-btn'),
    threadList: document.getElementById('thread-list'),
    installPwaBtn: document.getElementById('install-pwa-btn'),
    netPill: document.getElementById('net-pill'),
    netText: document.getElementById('net-text'),
    modeSelect: document.getElementById('mode-select'),
    newChatBtn: document.getElementById('new-chat-btn'),
    settingsBtn: document.getElementById('settings-btn'),
    welcomeBox: document.getElementById('welcome-box'),
    messages: document.getElementById('messages'),
    chatContainer: document.getElementById('chat-container'),
    chatForm: document.getElementById('chat-form'),
    userInput: document.getElementById('user-input'),
    sendBtn: document.getElementById('send-btn'),
    statusBar: document.getElementById('status-bar'),
    settingsModal: document.getElementById('settings-modal'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    closeSettings: document.getElementById('close-settings'),
    keysForm: document.getElementById('keys-form'),
    saveKeysBtn: document.getElementById('save-keys-btn'),
    settingsDeviceId: document.getElementById('settings-device-id'),
    copySettingsId: document.getElementById('copy-settings-id'),
    adminBadge: document.getElementById('admin-badge'),
    adminControls: document.getElementById('admin-controls'),
    newDeviceInput: document.getElementById('new-device-input'),
    addDeviceBtn: document.getElementById('add-device-btn'),
    allowlistUl: document.getElementById('allowlist-ul'),
    exportBtn: document.getElementById('export-btn'),
    importInput: document.getElementById('import-input'),
    clearHistoryBtn: document.getElementById('clear-history-btn')
  };

  function toggleSidebar(open) {
    els.sidebar.classList.toggle('open', open);
    els.sidebarBackdrop.classList.toggle('hidden', !open);
  }

  function renderThreads() {
    els.threadList.innerHTML = '';
    for (const t of threads) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `thread-item ${t.id === activeThreadId ? 'active' : ''}`;
      btn.textContent = t.title || 'گفتگوی جدید';
      btn.addEventListener('click', () => {
        activeThreadId = t.id;
        localStorage.setItem(STORAGE.ACTIVE_THREAD, activeThreadId);
        renderThreads();
        renderMessages();
        toggleSidebar(false);
      });
      els.threadList.appendChild(btn);
    }
  }

  function renderMessages() {
    const thread = getActiveThread();
    els.messages.innerHTML = '';
    els.welcomeBox.classList.toggle('hidden', thread.messages.length > 0);

    for (const item of thread.messages) {
      const div = document.createElement('div');
      div.className = `msg ${item.role}`;

      if (item.role === 'user') {
        div.innerHTML = `<div class="msg-body">${renderRichText(item.content)}</div>`;
      } else {
        const meta = `<span>♛ ${escapeHtml(item.chairName || 'Amoo Moein')}</span>`;
        let detailsHtml = '';
        if (Array.isArray(item.members) && item.members.length > 1) {
          const cards = item.members
            .map(
              (m) =>
                `<div class="member-card"><div class="member-card-title">${escapeHtml(m.name)}</div><div class="msg-body">${renderRichText(m.answer)}</div></div>`
            )
            .join('');
          detailsHtml = `<details class="council-details"><summary>مشاهده نظر ${item.members.length} عضو شورا</summary>${cards}</details>`;
        }
        div.innerHTML = `
          <div class="msg-meta">
            ${meta}
            <button type="button" class="copy-msg-btn">کپی</button>
          </div>
          <div class="msg-body">${renderRichText(item.content)}</div>
          ${detailsHtml}
        `;
        const copyBtn = div.querySelector('.copy-msg-btn');
        copyBtn.addEventListener('click', () => copyText(item.content, copyBtn));
      }
      els.messages.appendChild(div);
    }
    els.chatContainer.scrollTop = els.chatContainer.scrollHeight;
  }

  async function handleSend(text) {
    const question = text.trim();
    if (!question || busy) return;

    busy = true;
    els.sendBtn.disabled = true;
    els.userInput.value = '';
    els.userInput.style.height = 'auto';

    const thread = getActiveThread();
    if (thread.messages.length === 0) {
      thread.title = question.slice(0, 32);
    }
    thread.messages.push({ role: 'user', content: question });
    writeJson(STORAGE.THREADS, threads);
    renderThreads();
    renderMessages();

    try {
      const mode = els.modeSelect.value;
      const result = await askCouncil(question, thread.messages.slice(0, -1), mode, (msg) => {
        els.statusBar.textContent = msg;
      });

      thread.messages.push({
        role: 'assistant',
        content: result.finalAnswer,
        chairName: result.chairName,
        members: result.members.map((m) => ({ name: m.provider.name, answer: m.answer }))
      });
      writeJson(STORAGE.THREADS, threads);
      renderMessages();
      els.statusBar.textContent = '';
    } finally {
      busy = false;
      els.sendBtn.disabled = false;
    }
  }

  // ---------- تنظیمات ----------
  function renderKeysForm() {
    const saved = getKeys();
    const keyProviders = PROVIDERS.filter((p) => !p.keyless);
    els.keysForm.innerHTML = '';

    for (const p of keyProviders) {
      const row = document.createElement('div');
      row.className = 'key-row';
      row.innerHTML = `
        <div class="key-row-head">
          <span>${escapeHtml(p.keyLabel || p.name)}</span>
          <span class="key-status" id="status-${p.id}"></span>
        </div>
        <div class="key-row-inputs">
          <input type="password" data-key-id="${p.id}" value="${escapeHtml(saved[p.id] || '')}" placeholder="${escapeHtml(p.placeholder || '')}" autocomplete="off" />
          <button type="button" class="btn btn-secondary btn-sm test-key-btn" data-test-id="${p.id}">تست</button>
        </div>
      `;
      els.keysForm.appendChild(row);
    }

    els.keysForm.querySelectorAll('.test-key-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-test-id');
        const provider = PROVIDERS.find((p) => p.id === id);
        const input = els.keysForm.querySelector(`input[data-key-id="${id}"]`);
        const statusEl = document.getElementById(`status-${id}`);
        const tempVal = input.value.trim();
        if (!tempVal) {
          statusEl.textContent = 'خالی است';
          return;
        }
        const current = getKeys();
        current[id] = tempVal;
        writeJson(STORAGE.KEYS, current);
        statusEl.textContent = 'در حال تست...';
        try {
          await callMember(provider, [{ role: 'user', content: 'سلام، فقط بگو: آماده' }], 20000);
          statusEl.textContent = '✅ متصل';
        } catch {
          statusEl.textContent = '❌ خطا';
        }
      });
    });
  }

  function renderDevicesTab() {
    const myId = getOrCreateDeviceId();
    els.settingsDeviceId.textContent = myId;
    const admin = isAdmin();
    els.adminBadge.textContent = admin
      ? '👑 این دستگاه ادمین شورا است.'
      : '🔒 این دستگاه کاربر مجاز است.';

    els.adminControls.classList.toggle('hidden', !admin);
    if (!admin) return;

    const list = getAllowlist();
    els.allowlistUl.innerHTML = '';
    for (const id of list) {
      const li = document.createElement('li');
      const isMe = id === myId;
      li.innerHTML = `
        <span>${id} ${isMe ? '(ادمین)' : ''}</span>
        ${isMe ? '' : `<button type="button" class="btn btn-danger btn-sm remove-dev-btn" data-id="${id}">حذف</button>`}
      `;
      els.allowlistUl.appendChild(li);
    }

    els.allowlistUl.querySelectorAll('.remove-dev-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-id');
        writeJson(STORAGE.ALLOWLIST, getAllowlist().filter((x) => x !== target));
        renderDevicesTab();
      });
    });
  }

  function openSettings() {
    renderKeysForm();
    renderDevicesTab();
    els.settingsModal.classList.remove('hidden');
  }

  function closeSettings() {
    els.settingsModal.classList.add('hidden');
  }

  function copyText(text, btn) {
    navigator.clipboard?.writeText(text).then(() => {
      const old = btn.textContent;
      btn.textContent = 'کپی شد ✓';
      setTimeout(() => {
        btn.textContent = old;
      }, 1500);
    });
  }

  function updateNetworkBadge() {
    const online = navigator.onLine;
    els.netPill.classList.toggle('offline', !online);
    els.netText.textContent = online ? 'آنلاین' : 'آفلاین';
  }

  function initGate() {
    const id = getOrCreateDeviceId();
    els.lockDeviceId.textContent = id;
    const allowed = isDeviceAllowed();
    els.lockScreen.classList.toggle('hidden', allowed);
    els.appShell.classList.toggle('hidden', !allowed);
  }

  // ---------- رویدادها ----------
  window.addEventListener('online', updateNetworkBadge);
  window.addEventListener('offline', updateNetworkBadge);

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    els.installPwaBtn.classList.remove('hidden');
  });

  els.installPwaBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    els.installPwaBtn.classList.add('hidden');
  });

  els.menuBtn.addEventListener('click', () => toggleSidebar(true));
  els.closeSidebarBtn.addEventListener('click', () => toggleSidebar(false));
  els.sidebarBackdrop.addEventListener('click', () => toggleSidebar(false));

  els.copyLockId.addEventListener('click', () => copyText(getOrCreateDeviceId(), els.copyLockId));
  els.retryLockBtn.addEventListener('click', initGate);

  els.modeSelect.value = localStorage.getItem(STORAGE.MODE) || 'supreme';
  els.modeSelect.addEventListener('change', () => {
    localStorage.setItem(STORAGE.MODE, els.modeSelect.value);
  });

  els.newChatBtn.addEventListener('click', () => {
    const t = { id: String(Date.now()), title: 'گفتگوی جدید', messages: [] };
    threads.unshift(t);
    activeThreadId = t.id;
    localStorage.setItem(STORAGE.ACTIVE_THREAD, activeThreadId);
    writeJson(STORAGE.THREADS, threads);
    renderThreads();
    renderMessages();
    toggleSidebar(false);
  });

  els.settingsBtn.addEventListener('click', () => {
    toggleSidebar(false);
    openSettings();
  });
  els.closeSettings.addEventListener('click', closeSettings);
  els.modalBackdrop.addEventListener('click', closeSettings);

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.getAttribute('data-tab')}`).classList.add('active');
    });
  });

  els.saveKeysBtn.addEventListener('click', () => {
    const next = {};
    els.keysForm.querySelectorAll('input[data-key-id]').forEach((inp) => {
      const val = inp.value.trim();
      if (val) next[inp.getAttribute('data-key-id')] = val;
    });
    writeJson(STORAGE.KEYS, next);
    closeSettings();
  });

  els.copySettingsId.addEventListener('click', () => copyText(getOrCreateDeviceId(), els.copySettingsId));

  els.addDeviceBtn.addEventListener('click', () => {
    const val = els.newDeviceInput.value.trim();
    if (!/^\d{12}$/.test(val)) {
      alert('لطفاً یک شناسه‌ی ۱۲ رقمی معتبر وارد کنید.');
      return;
    }
    const list = getAllowlist();
    if (!list.includes(val)) {
      list.push(val);
      writeJson(STORAGE.ALLOWLIST, list);
    }
    els.newDeviceInput.value = '';
    renderDevicesTab();
  });

  els.exportBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(threads, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `amoo-moein-history-${Date.now()}.json`;
    a.click();
  });

  els.importInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          threads = parsed;
          activeThreadId = threads[0]?.id || null;
          writeJson(STORAGE.THREADS, threads);
          renderThreads();
          renderMessages();
          closeSettings();
        }
      } catch {
        alert('فایل JSON معتبر نیست.');
      }
    };
    reader.readAsText(file);
  });

  els.clearHistoryBtn.addEventListener('click', () => {
    threads = [];
    activeThreadId = null;
    writeJson(STORAGE.THREADS, threads);
    renderThreads();
    renderMessages();
    closeSettings();
  });

  document.querySelectorAll('.chip-card').forEach((chip) => {
    chip.addEventListener('click', () => {
      els.userInput.value = chip.getAttribute('data-prompt') || '';
      els.userInput.focus();
    });
  });

  els.userInput.addEventListener('input', () => {
    els.userInput.style.height = 'auto';
    els.userInput.style.height = Math.min(els.userInput.scrollHeight, 140) + 'px';
  });

  els.userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(els.userInput.value);
    }
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend(els.userInput.value);
  });

  // ---------- شروع ----------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  updateNetworkBadge();
  initGate();
  renderThreads();
  renderMessages();
})();
