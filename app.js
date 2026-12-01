(() => {
  'use strict';

  const STORAGE = {
    DEVICE_ID: 'amoo.device_id',
    ALLOWLIST: 'amoo.allowlist',
    KEYS: 'amoo.keys',
    HISTORY: 'amoo.history',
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
      id: 'ovh397',
      name: 'OVH Qwen 3.5 397B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Qwen/Qwen3.5-397B-A17B',
      timeoutMs: 75000
    },
    {
      id: 'ovh120',
      name: 'OVH GPT-OSS 120B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'openai/gpt-oss-120b',
      timeoutMs: 60000
    },
    {
      id: 'ovh27',
      name: 'OVH Qwen 3.8 27B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Qwen/Qwen3.8-27B',
      timeoutMs: 60000
    },
    {
      id: 'ovh70',
      name: 'OVH Llama 3.3 70B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'meta-llama/Llama-3.3-70B-Instruct',
      timeoutMs: 60000
    },
    {
      id: 'ovh20',
      name: 'OVH GPT-OSS 20B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'openai/gpt-oss-20b',
      timeoutMs: 60000
    },
    {
      id: 'ovh9',
      name: 'OVH Qwen 3.5 9B',
      keyless: true,
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model: 'Qwen/Qwen3.5-9B',
      timeoutMs: 60000
    },
    {
      id: 'poll',
      name: 'Pollinations OpenAI',
      keyless: true,
      url: 'https://text.pollinations.ai/openai',
      model: 'openai',
      timeoutMs: 60000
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
      for (let i = 0; i < 12; i++) {
        digits.push(String(arr[i] % 10));
      }
      if (digits[0] === '0') digits[0] = '7';
      id = digits.join('');
      localStorage.setItem(STORAGE.DEVICE_ID, id);
    }
    return id;
  }

  function getAllowlist() {
    const list = readJson(STORAGE.ALLOWLIST, null);
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
    const firstId = getOrCreateDeviceId();
    const initial = [firstId];
    writeJson(STORAGE.ALLOWLIST, initial);
    return initial;
  }

  function isDeviceAllowed() {
    const id = getOrCreateDeviceId();
    return getAllowlist().includes(id);
  }

  function isAdmin() {
    const id = getOrCreateDeviceId();
    const list = getAllowlist();
    return list.length > 0 && list[0] === id;
  }

  // ---------- کلیدهای API ----------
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

  // ---------- فراخوانی یک عضو شورا ----------
  async function callMember(provider, messages, timeoutOverride) {
    const controller = new AbortController();
    const timeoutMs = timeoutOverride || provider.timeoutMs || 60000;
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
        throw new Error(`HTTP ${res.status}${errText ? ': ' + errText.slice(0, 120) : ''}`);
      }

      const data = await res.json();
      const msg = data?.choices?.[0]?.message;
      const answer = extractCleanAnswer(msg);
      if (!answer) {
        throw new Error('پاسخ خالی یا فقط زنجیره‌ی فکر');
      }
      return { provider, answer };
    } finally {
      clearTimeout(timer);
    }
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

  // ---------- منطق اصلی شورا ----------
  async function askCouncil(question, historyMessages, mode, onStatus) {
    const members = selectMembers(mode);
    if (members.length === 0) {
      throw new Error('هیچ مدلی در دسترس نیست. از تنظیمات (⚙️) حداقل یک کلید API اضافه کنید.');
    }

    const recentContext = historyMessages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    const systemPrompt =
      'تو یکی از اعضای «شورای عالی Amoo Moein» هستی. به زبان فارسی روان، دقیق، صادقانه و ساختاریافته پاسخ بده. اگر نکته‌ای قطعی نیست، صریح بگو.';

    // دور ۱: پاسخ موازی اعضا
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

    if (successes.length === 0) {
      const reasons = round1Results
        .map((r, i) => `${members[i].name}: ${r.reason?.message || 'خطا'}`)
        .slice(0, 3)
        .join(' | ');
      throw new Error(
        `همه‌ی اعضای شورا با خطا مواجه شدند (${reasons}). اگر در ایران هستید و بدون کلید استفاده می‌کنید، احتمالاً محدودیت موقت (429) یا اختلال شبکه است؛ چند لحظه بعد دوباره بزنید یا از ⚙️ یک کلید رایگان Gemini/Groq اضافه کنید.`
      );
    }

    if (mode === 'single' || successes.length === 1) {
      return {
        finalAnswer: successes[0].answer,
        chairName: successes[0].provider.name,
        members: successes,
        reviews: []
      };
    }

    // دور ۲: داوری (فقط در حالت شورای عالی)
    let reviews = [];
    if (mode === 'supreme' && successes.length >= 2) {
      onStatus('دور ۲: داوری متقابل اعضای شورا...');
      const anonymized = successes
        .map((s, idx) => `پاسخ ${PERSIAN_LABELS[idx] || idx + 1}:\n${s.answer}`)
        .join('\n\n---\n\n');

      const reviewPrompt =
        `سؤال کاربر: «${question}»\n\nپاسخ‌های اعضای شورا:\n${anonymized}\n\n` +
        'لطفاً هر پاسخ را خیلی کوتاه نقد کن و به هر کدام از ۱ تا ۱۰ امتیاز بده.';

      const reviewResults = await Promise.allSettled(
        successes.slice(0, 4).map((s) =>
          callMember(s.provider, [
            { role: 'system', content: 'تو داور شورای Amoo Moein هستی. کوتاه، دقیق و منصفانه امتیاز بده.' },
            { role: 'user', content: reviewPrompt }
          ])
        )
      );

      reviews = reviewResults
        .filter((r) => r.status === 'fulfilled')
        .map((r) => r.value);
    }

    // دور ۳: جمع‌بندی رئیس شورا
    const chair = pickChair(successes.map((s) => s.provider));
    onStatus(`دور ۳: جمع‌بندی نهایی توسط رئیس شورا (${chair.name})...`);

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
          content:
            'تو رئیس «شورای عالی Amoo Moein» هستی. بهترین نکات همه‌ی اعضا و داوری‌ها را ترکیب کن و یک پاسخ نهایی جامع، شفاف و کاربردی به فارسی بنویس.'
        },
        {
          role: 'user',
          content: `سؤال کاربر:\n${question}\n\nپاسخ‌های اعضا:\n${answersBlock}${reviewsBlock}`
        }
      ]);

      return {
        finalAnswer: chairRes.answer,
        chairName: chair.name,
        members: successes,
        reviews
      };
    } catch {
      return {
        finalAnswer: successes[0].answer,
        chairName: `${successes[0].provider.name} (پاسخ مستقیم)`,
        members: successes,
        reviews
      };
    }
  }

  // ---------- رندر ساده و امن Markdown ----------
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderRichText(text) {
    let html = escapeHtml(text);
    html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
    html = html.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);
    return html;
  }

  // ---------- رابط کاربری ----------
  const els = {
    lockScreen: document.getElementById('lock-screen'),
    appShell: document.getElementById('app-shell'),
    lockDeviceId: document.getElementById('lock-device-id'),
    copyLockId: document.getElementById('copy-lock-id'),
    retryLockBtn: document.getElementById('retry-lock-btn'),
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

  let history = readJson(STORAGE.HISTORY, []);
  let busy = false;

  function renderMessages() {
    els.messages.innerHTML = '';
    els.welcomeBox.classList.toggle('hidden', history.length > 0);

    for (const item of history) {
      const div = document.createElement('div');
      div.className = `msg ${item.role}`;

      if (item.role === 'user') {
        div.innerHTML = `<div class="msg-body">${renderRichText(item.content)}</div>`;
      } else {
        const meta = item.chairName ? `<span>♛ ${escapeHtml(item.chairName)}</span>` : '<span>♛ Amoo Moein</span>';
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
        div.innerHTML = `<div class="msg-meta">${meta}</div><div class="msg-body">${renderRichText(item.content)}</div>${detailsHtml}`;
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

    history.push({ role: 'user', content: question });
    writeJson(STORAGE.HISTORY, history);
    renderMessages();

    try {
      const mode = els.modeSelect.value;
      const result = await askCouncil(question, history.slice(0, -1), mode, (msg) => {
        els.statusBar.textContent = msg;
      });

      history.push({
        role: 'assistant',
        content: result.finalAnswer,
        chairName: result.chairName,
        members: result.members.map((m) => ({ name: m.provider.name, answer: m.answer }))
      });
      writeJson(STORAGE.HISTORY, history);
      renderMessages();
      els.statusBar.textContent = '';
    } catch (err) {
      els.statusBar.textContent = '';
      history.push({
        role: 'assistant',
        content: `⚠️ ${err.message || 'خطای ناشناخته رخ داد.'}`,
        chairName: 'سیستم'
      });
      writeJson(STORAGE.HISTORY, history);
      renderMessages();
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
        } catch (e) {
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
      ? '👑 این دستگاه ادمین شورا است و می‌تواند به دستگاه‌های دیگر اجازه دهد.'
      : '🔒 این دستگاه کاربر مجاز است (فقط ادمین می‌تواند دستگاه اضافه/حذف کند).';

    els.adminControls.classList.toggle('hidden', !admin);
    if (!admin) return;

    const list = getAllowlist();
    els.allowlistUl.innerHTML = '';
    for (const id of list) {
      const li = document.createElement('li');
      const isMe = id === myId;
      li.innerHTML = `
        <span>${id} ${isMe ? '(ادمین / این دستگاه)' : ''}</span>
        ${isMe ? '' : `<button type="button" class="btn btn-danger btn-sm remove-dev-btn" data-id="${id}">حذف</button>`}
      `;
      els.allowlistUl.appendChild(li);
    }

    els.allowlistUl.querySelectorAll('.remove-dev-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-id');
        const updated = getAllowlist().filter((x) => x !== target);
        writeJson(STORAGE.ALLOWLIST, updated);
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

  function initGate() {
    const id = getOrCreateDeviceId();
    els.lockDeviceId.textContent = id;
    const allowed = isDeviceAllowed();
    els.lockScreen.classList.toggle('hidden', allowed);
    els.appShell.classList.toggle('hidden', !allowed);
  }

  // ---------- رویدادها ----------
  els.copyLockId.addEventListener('click', () => copyText(getOrCreateDeviceId(), els.copyLockId));
  els.retryLockBtn.addEventListener('click', initGate);

  els.modeSelect.value = localStorage.getItem(STORAGE.MODE) || 'supreme';
  els.modeSelect.addEventListener('change', () => {
    localStorage.setItem(STORAGE.MODE, els.modeSelect.value);
  });

  els.newChatBtn.addEventListener('click', () => {
    history = [];
    writeJson(STORAGE.HISTORY, history);
    renderMessages();
  });

  els.settingsBtn.addEventListener('click', openSettings);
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
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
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
          history = parsed;
          writeJson(STORAGE.HISTORY, history);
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
    history = [];
    writeJson(STORAGE.HISTORY, history);
    renderMessages();
    closeSettings();
  });

  document.querySelectorAll('.chip').forEach((chip) => {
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

  initGate();
  renderMessages();
})();
