// LeetCode Tutor Background Service Worker

// Enable side panel to open on extension icon click
(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (error) {
    console.error("Error setting side panel behavior:", error);
  }
})();

// Listen for messages from content scripts and side panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'OPEN_SIDEPANEL') {
    // 1. OPEN THE PANEL IMMEDIATELY!
    // Do not put 'await' before this, or Chrome will lose the "user gesture" context.
    chrome.sidePanel.open({ windowId: sender.tab.windowId }).catch(err => {
      console.error('Failed to open side panel:', err);
    });

    // 2. Run the rest of the storage and broadcast logic in the background
    (async () => {
      try {
        const currentProblemData = {
          title: message.title,
          description: message.description,
          url: sender.tab.url
        };

        // Persist active problem in local storage to survive service worker lifecycle recycles
        await chrome.storage.local.set({ activeProblem: currentProblemData });

        // Broadcast the problem update to the side panel if it's already open
        try {
          await chrome.runtime.sendMessage({
            type: 'PROBLEM_UPDATED',
            data: currentProblemData
          });
        } catch (e) {
          // If the side panel is not fully initialized yet, it will fetch the data via GET_CURRENT_PROBLEM
        }

        sendResponse({ success: true });
      } catch (error) {
        console.error('Failed to process side panel data:', error);
        sendResponse({ success: false, error: error.message });
      }
    })();

    return true; // Keep message channel open for async response
  }


  if (message.type === 'GET_CURRENT_PROBLEM') {
    (async () => {
      try {
        const { activeProblem } = await chrome.storage.local.get('activeProblem');
        sendResponse({ data: activeProblem });
      } catch (error) {
        console.error('Failed to retrieve active problem from storage:', error);
        sendResponse({ data: null });
      }
    })();
    return true; // Keep channel open since local storage fetch is async
  }

  if (message.type === 'GET_LLM_GUIDANCE') {
    (async () => {
      try {
        const guidance = await handleLlmRequest(message.title, message.description);
        sendResponse({ success: true, guidance });
      } catch (error) {
        console.error('LLM API Request failed:', error);
        sendResponse({ success: false, error: error.message });
      }
    })();
    return true; // Keep message channel open
  }
});

// Helper function to handle the API calls
async function handleLlmRequest(title, description) {
  // Retrieve settings — apiKeys is a per-provider map, providerModels is per-provider too
  const settings = await chrome.storage.local.get(['provider', 'apiKeys', 'providerModels']);
  const provider = settings.provider || 'gemini';
  const apiKeys = settings.apiKeys || {};
  const providerModels = settings.providerModels || {};

  const apiKey = apiKeys[provider];
  const model = providerModels[provider];

  if (!apiKey) {
    throw new Error(`No API Key saved for "${provider}". Please open Settings and add your key for this provider.`);
  }

  const systemPrompt = `You are an expert algorithms tutor. Your response MUST follow this exact structured format with all 5 sections:

## 🧩 Problem Breakdown
Explain the core problem in plain English. What is the problem actually asking you to do? What are the inputs and expected outputs?

## 💡 Identified Concept / Pattern
State the primary algorithmic concept or pattern required to solve this problem (e.g., Hash Map, Two Pointers, Sliding Window, Dynamic Programming, BFS/DFS, Binary Search, Stack, etc.).

## 📚 Concept Deep Dive
This section is CRITICAL. Explain the identified concept in depth:
- **What is it?** Define the data structure or algorithm pattern clearly for a beginner.
- **How does it work?** Describe its internal mechanics (e.g., how a Hash Map stores key-value pairs, how it resolves collisions, why lookups are O(1)).
- **Key operations & methods:** List the most important operations relevant to this problem (e.g., for a Hash Map: set/put, get, has/containsKey, delete; for a Stack: push, pop, peek/top; for a Queue: enqueue, dequeue, front).
- **Why is this the right tool here?** Explain specifically why this concept is the ideal fit for this problem.
- **Time & Space Complexity:** State the complexity of the key operations you will use.

## 🗺️ Step-by-Step Logical Approach
Provide a clear, numbered, step-by-step walkthrough of the logical approach to solve the problem WITHOUT writing any code. Walk through the algorithm at a conceptual level.

## ⏱️ Final Complexity Analysis
State the overall Time Complexity and Space Complexity of the full solution and briefly explain why.

CRITICAL RULE: DO NOT write or output any actual executable code blocks. You may use variable names and pseudocode-style descriptions inline within your steps (e.g., "store the complement of each number"), but never full code snippets.`;

  const userPrompt = `Problem Title: ${title}\n\nProblem Description:\n${description}`;

  if (provider === 'gemini') {
    const activeModel = model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }]
          }
        ],
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        }
      })
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const errorMsg = errorJson.error?.message || `HTTP ${response.status} ${response.statusText}`;
      throw new Error(`Gemini API Error: ${errorMsg}`);
    }

    const data = await response.json();
    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('Gemini API returned an unexpected response structure.');
    }
    return data.candidates[0].content.parts[0].text;

  } else if (provider === 'openai') {
    const activeModel = model || 'gpt-4o-mini';
    const url = 'https://api.openai.com/v1/chat/completions';

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: activeModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const errorMsg = errorJson.error?.message || `HTTP ${response.status} ${response.statusText}`;
      throw new Error(`OpenAI API Error: ${errorMsg}`);
    }

    const data = await response.json();
    if (!data.choices?.[0]?.message?.content) {
      throw new Error('OpenAI API returned an unexpected response structure.');
    }
    return data.choices[0].message.content;

  } else if (provider === 'anthropic') {
    const activeModel = model || 'claude-3-5-sonnet-20241022';
    const url = 'https://api.anthropic.com/v1/messages';

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: activeModel,
        max_tokens: 2048,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const errorMsg = errorJson.error?.message || `HTTP ${response.status} ${response.statusText}`;
      throw new Error(`Anthropic API Error: ${errorMsg}`);
    }

    const data = await response.json();
    if (!data.content?.[0]?.text) {
      throw new Error('Anthropic API returned an unexpected response structure.');
    }
    return data.content[0].text;
  } else if (provider === 'mistral') {
    const activeModel = model || 'mistral-large-latest';
    const url = 'https://api.mistral.ai/v1/chat/completions';

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: activeModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 2048
      })
    });

    if (!response.ok) {
      // Mistral errors can surface as { message: '...' } or { detail: '...' }
      const errorJson = await response.json().catch(() => ({}));
      const errorMsg = errorJson.message || errorJson.detail || `HTTP ${response.status} ${response.statusText}`;
      throw new Error(`Mistral API Error: ${errorMsg}`);
    }

    const data = await response.json();
    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Mistral API returned an unexpected response structure.');
    }
    return data.choices[0].message.content;

  } else if (provider === 'nvidia') {
    // Nvidia NIM API is OpenAI-compatible but served from a different base URL
    const activeModel = model || 'meta/llama-3.1-70b-instruct';
    const url = 'https://integrate.api.nvidia.com/v1/chat/completions';

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: activeModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 2048,
        temperature: 0.7,
        stream: false
      })
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const errorMsg = errorJson.detail || errorJson.message || `HTTP ${response.status} ${response.statusText}`;
      throw new Error(`Nvidia NIM API Error: ${errorMsg}`);
    }

    const data = await response.json();
    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Nvidia NIM API returned an unexpected response structure.');
    }
    return data.choices[0].message.content;

  } else {
    throw new Error(`Unknown provider: ${provider}`);
  }
}
