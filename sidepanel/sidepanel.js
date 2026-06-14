// LeetCode Tutor Side Panel Logic

document.addEventListener('DOMContentLoaded', () => {
  // UI Elements
  const settingsToggleBtn = document.getElementById('settings-toggle-btn');
  const settingsPanel = document.getElementById('settings-panel');
  const settingsCloseBtn = document.getElementById('settings-close-btn');
  const settingsForm = document.getElementById('settings-form');
  const providerSelect = document.getElementById('provider-select');
  const modelInput = document.getElementById('model-input');
  const apiKeyInput = document.getElementById('apikey-input');
  const settingsStatus = document.getElementById('settings-status');

  const statusDot = document.getElementById('status-dot');
  const problemStatusText = document.getElementById('problem-status-text');
  const problemTitleEl = document.getElementById('problem-title');
  const getGuidanceBtn = document.getElementById('get-guidance-btn');

  const emptyState = document.getElementById('empty-state');
  const loadingState = document.getElementById('loading-state');
  const errorState = document.getElementById('error-state');
  const errorMessage = document.getElementById('error-message');
  const retryBtn = document.getElementById('retry-btn');
  const guidanceOutput = document.getElementById('guidance-output');
  const guidanceContent = document.getElementById('guidance-content');

  // Active state
  let currentProblem = null;

  // Initialize Settings
  loadSettings();

  // Settings Panel Toggles
  settingsToggleBtn.addEventListener('click', () => {
    settingsPanel.classList.remove('hidden');
    settingsStatus.textContent = '';
    settingsStatus.className = 'status-msg';
  });

  settingsCloseBtn.addEventListener('click', () => {
    settingsPanel.classList.add('hidden');
  });

  // Default model placeholders per provider
  const MODEL_DEFAULTS = {
    gemini: 'gemini-2.5-flash',
    openai: 'gpt-4o-mini',
    anthropic: 'claude-3-5-sonnet-20241022',
    mistral: 'mistral-large-latest',
    nvidia: 'meta/llama-3.1-70b-instruct'
  };

  // When provider changes: update model placeholder AND load the saved API key for that provider
  providerSelect.addEventListener('change', async () => {
    const val = providerSelect.value;

    // Update model placeholder
    modelInput.placeholder = MODEL_DEFAULTS[val] || '';

    // Load saved API key for this provider (if any)
    try {
      const { apiKeys = {}, providerModels = {} } = await chrome.storage.local.get(['apiKeys', 'providerModels']);
      // Show saved key (masked) or clear if none saved for this provider
      apiKeyInput.value = apiKeys[val] || '';
      // Load saved model for this provider, or clear to show placeholder default
      modelInput.value = providerModels[val] || '';
    } catch (err) {
      console.error('Error loading provider settings:', err);
    }
  });

  // Save Settings — stores API key and model under the specific provider's slot
  settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const provider = providerSelect.value;
    const model = modelInput.value.trim() || modelInput.placeholder;
    const apiKey = apiKeyInput.value.trim();

    if (!apiKey) {
      showStatus('API Key is required.', 'error');
      return;
    }

    try {
      // Read existing maps so we only update the current provider's slot
      const { apiKeys = {}, providerModels = {} } = await chrome.storage.local.get(['apiKeys', 'providerModels']);
      apiKeys[provider] = apiKey;
      providerModels[provider] = model;

      await chrome.storage.local.set({ provider, apiKeys, providerModels });
      showStatus('Settings saved successfully!', 'success');
      setTimeout(() => {
        settingsPanel.classList.add('hidden');
      }, 1000);
    } catch (err) {
      console.error(err);
      showStatus('Failed to save settings: ' + err.message, 'error');
    }
  });

  // Action Buttons
  getGuidanceBtn.addEventListener('click', requestGuidance);
  retryBtn.addEventListener('click', requestGuidance);

  // Tab state monitoring with SPA URL tracking support
  chrome.tabs.onActivated.addListener(handleTabChange);
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url || changeInfo.status === 'complete') {
      handleTabChange();
    }
  });

  // Broadcast message receiver from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'PROBLEM_UPDATED') {
      updateProblemUI(message.data);
      // Auto-trigger guidance if we receive a new problem via clicking the injected page button
      requestGuidance();
    }
    return true;
  });

  // Try to load any initial problem active in the background on open
  initializeActiveProblem();

  async function loadSettings() {
    try {
      const { provider, apiKeys = {}, providerModels = {} } = await chrome.storage.local.get(['provider', 'apiKeys', 'providerModels']);

      const activeProvider = provider || 'gemini';
      providerSelect.value = activeProvider;

      // Set model placeholder then load the saved model for this provider
      modelInput.placeholder = MODEL_DEFAULTS[activeProvider] || '';
      modelInput.value = providerModels[activeProvider] || '';

      // Load the saved API key specifically for the active provider
      apiKeyInput.value = apiKeys[activeProvider] || '';
    } catch (err) {
      console.error('Error loading settings:', err);
    }
  }

  function showStatus(msg, type) {
    settingsStatus.textContent = msg;
    settingsStatus.className = `status-msg ${type}`;
  }

  async function initializeActiveProblem() {
    try {
      // 1. Read the active problem from local storage directly
      const { activeProblem } = await chrome.storage.local.get('activeProblem');
      if (activeProblem) {
        updateProblemUI(activeProblem);
      } else {
        // 2. Query the active tab directly
        await handleTabChange();
      }
    } catch (err) {
      console.error('Error initializing active problem:', err);
      await handleTabChange();
    }
  }

  async function handleTabChange() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.url) return;

      if (tab.url.includes('leetcode.com/problems/')) {
        // Query the content script on the tab for problem details
        try {
          const details = await chrome.tabs.sendMessage(tab.id, { type: 'GET_PROBLEM_DETAILS' });
          if (details && details.title) {
            updateProblemUI(details);
          } else {
            setUIDetecting();
          }
        } catch (chromeError) {
          // Content script not ready yet or connection error, display detection state
          setUIDetecting();
        }
      } else {
        setUINotLeetcode();
      }
    } catch (err) {
      console.error('Error handling tab change:', err);
    }
  }

  function updateProblemUI(details) {
    currentProblem = details;
    problemTitleEl.textContent = details.title;
    getGuidanceBtn.classList.remove('hidden');

    statusDot.className = 'status-indicator active';
    problemStatusText.textContent = 'LeetCode problem active';
  }

  function setUIDetecting() {
    currentProblem = null;
    problemTitleEl.textContent = 'No Problem Loaded';
    getGuidanceBtn.classList.add('hidden');
    statusDot.className = 'status-indicator';
    problemStatusText.textContent = 'Detecting active problem...';
  }

  function setUINotLeetcode() {
    currentProblem = null;
    problemTitleEl.textContent = 'LeetCode Not Active';
    getGuidanceBtn.classList.add('hidden');
    statusDot.className = 'status-indicator';
    problemStatusText.textContent = 'Navigate to a LeetCode problem';
    
    // Switch main view to empty state
    emptyState.classList.remove('hidden');
    loadingState.classList.add('hidden');
    errorState.classList.add('hidden');
    guidanceOutput.classList.add('hidden');
  }

  async function requestGuidance() {
    if (!currentProblem || !currentProblem.title || !currentProblem.description) {
      return;
    }

    // Check if API key is stored for the active provider
    const { provider = 'gemini', apiKeys = {} } = await chrome.storage.local.get(['provider', 'apiKeys']);
    if (!apiKeys[provider]) {
      // Auto-open settings panel and prompt user
      settingsPanel.classList.remove('hidden');
      showStatus(`No API Key saved for "${provider}". Please add one in Settings.`, 'error');
      return;
    }

    // Update UI states
    emptyState.classList.add('hidden');
    errorState.classList.add('hidden');
    guidanceOutput.classList.add('hidden');
    loadingState.classList.remove('hidden');

    statusDot.className = 'status-indicator loading';
    problemStatusText.textContent = 'Consulting tutor...';

    // Request background to fetch guidance using async/await
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_LLM_GUIDANCE',
        title: currentProblem.title,
        description: currentProblem.description
      });

      if (response && response.success) {
        showGuidance(response.guidance);
      } else {
        showError(response ? response.error : 'Failed to retrieve conceptual breakdown.');
      }
    } catch (error) {
      showError(error.message);
    }
  }

  function showGuidance(rawGuidance) {
    loadingState.classList.add('hidden');
    guidanceOutput.classList.remove('hidden');
    
    // Parse markdown into HTML
    guidanceContent.innerHTML = renderMarkdown(rawGuidance);

    statusDot.className = 'status-indicator active';
    problemStatusText.textContent = 'Conceptual breakdown active';
  }

  function showError(errText) {
    loadingState.classList.add('hidden');
    errorState.classList.remove('hidden');
    errorMessage.textContent = errText;

    statusDot.className = 'status-indicator';
    problemStatusText.textContent = 'Error during consultation';
  }

  // Regex-based lightweight Markdown parser with codeblock isolation
  function renderMarkdown(mdText) {
    if (!mdText) return '';

    // Escape basic HTML tags to prevent XSS/broken DOM injection
    let html = mdText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const placeholders = [];

    // 1. Isolate multiline code blocks from other formatting rules
    html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
      const id = `[[CODE_BLOCK_${placeholders.length}]]`;
      placeholders.push({
        id,
        content: `<pre><code>${code.trim()}</code></pre>`
      });
      return id;
    });

    // 2. Isolate inline code from other formatting rules
    html = html.replace(/`([^`\n]+)`/g, (match, code) => {
      const id = `[[INLINE_CODE_${placeholders.length}]]`;
      placeholders.push({
        id,
        content: `<code>${code}</code>`
      });
      return id;
    });

    // 3. Headers
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // 4. Blockquotes
    html = html.replace(/^\> (.*$)/gim, '<blockquote><p>$1</p></blockquote>');

    // 5. Bold text
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 6. Unordered lists
    const lines = html.split('\n');
    let inList = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const content = line.substring(2);
        if (!inList) {
          lines[i] = '<ul><li>' + content + '</li>';
          inList = true;
        } else {
          lines[i] = '<li>' + content + '</li>';
        }
      } else {
        if (inList) {
          lines[i - 1] = lines[i - 1] + '</ul>';
          inList = false;
        }
      }
    }
    if (inList) {
      lines[lines.length - 1] = lines[lines.length - 1] + '</ul>';
    }
    html = lines.join('\n');

    // 7. Paragraphs (wrap consecutive non-html lines in <p>)
    html = html.split('\n\n').map(p => {
      const trimmed = p.trim();
      if (!trimmed) return '';
      // Skip wrapping if starts with standard block HTML tags or placeholders
      if (trimmed.startsWith('<h') || trimmed.startsWith('<pre') || trimmed.startsWith('<ul') || trimmed.startsWith('<ol') || trimmed.startsWith('<blockquote') || trimmed.startsWith('<li>') || trimmed.startsWith('[[CODE_BLOCK_')) {
        return trimmed;
      }
      return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
    }).join('');

    // 8. Restore code blocks and inline code back into the final HTML
    for (let i = placeholders.length - 1; i >= 0; i--) {
      const placeholder = placeholders[i];
      html = html.replace(placeholder.id, placeholder.content);
    }

    return html;
  }
});
