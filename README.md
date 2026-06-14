# LeetCode Tutor Chrome Extension (Manifest V3)

A professional Chrome Extension that acts as an AI-powered algorithms tutor. When you open any LeetCode problem, the tutor extracts the problem details, securely calls your configured LLM API (Google Gemini, OpenAI, Anthropic, or Mistral AI) in the background, and displays a conceptual breakdown of the problem inside a sleek Chrome Side Panel.

Crucially, **it never outputs actual code solutions**. Instead, it explains the problem in plain English, identifies the coding concept/pattern, and guides you logically step-by-step to write the code yourself.

---

## File Structure

```text
leetcode-helper/
├── manifest.json         # Extension Manifest V3 metadata and permissions
├── background.js         # Ephemeral service worker handling secure API calls and panel events
├── content.js            # Content script injecting the "Guide Me" button and scraping the DOM
└── sidepanel/
    ├── sidepanel.html    # HTML layout for side panel guidance display and settings overlay
    ├── sidepanel.css     # Premium dark-mode styling matching LeetCode's design system
    └── sidepanel.js      # Controller handling API keys, tab switching, and markdown rendering
```

---

## How to Install the Extension (Developer Mode)

1. **Download the code:** Click the green **"Code"** button at the top of this repository and select **"Download ZIP"**. Extract the ZIP file to a folder on your computer. (Alternatively, `git clone` the repo).
2. Open **Google Chrome**.
3. In the URL bar, go to: **`chrome://extensions/`**
4. In the top-right corner of the Extensions page, turn on the **Developer mode** toggle.
5. In the top-left corner, click the **Load unpacked** button.
6. In the file explorer, navigate to and select the extracted `leetcode-helper` folder.
7. Click **Select** / **Open**. The "LeetCode Tutor" extension card will now appear on your extensions page!

---

## See it in Action
![LeetCode Tutor Side Panel Demo](assets/demo.png)

---
## Configuration & Usage Guide

### 1. Configure Your API Key
1. Click the **Extensions puzzle piece icon** in the Chrome toolbar.
2. Click **LeetCode Tutor** (or pin it to your toolbar and click its icon) to open the Chrome Side Panel.
3. Click the **Gear (Settings) Icon** in the top right of the side panel.
4. Select your preferred **API Provider** (Google Gemini, OpenAI, Anthropic Claude, or Mistral AI).
5. (Optional) Customize the model name. Defaults are:
   - Gemini: `gemini-2.5-flash`
   - OpenAI: `gpt-4o-mini`
   - Anthropic: `claude-3-5-sonnet-20241022`
   - Mistral: `mistral-large-latest`
6. Paste your corresponding **API Key**.
7. Click **Save Configurations**. The drawer will auto-close and settings will be saved securely in `chrome.storage.local`.

### 2. Get Conceptual Guidance on LeetCode
1. Navigate to any LeetCode problem page, for example:
   [LeetCode - Two Sum](https://leetcode.com/problems/two-sum/)
2. You will see a **"Guide Me (Tutor)"** button injected at the very top of the problem description pane.
3. Click the **"Guide Me (Tutor)"** button. This will automatically open the LeetCode Tutor side panel (if not already open) and trigger the LLM call.
4. Alternatively, you can open the side panel directly at any time and click **"Get Guidance"** in the panel.
5. The tutor will display a beautiful conceptual breakdown formatted in markdown:
   - **Problem Breakdown**: High-level explanation in plain English.
   - **Algorithmic Pattern**: E.g., Hash Map, Two Pointers, Sliding Window.
   - **Logical Walkthrough**: Clear step-by-step instructions of the logic.
   - **Time/Space Complexity**: Big-O notation guidance.

---

## Security & Privacy Note
- **Local Storage**: Your API Key is stored safely in Chrome's local storage profile (`chrome.storage.local`) on your local machine.
- **Direct Requests**: The extension makes HTTPS API calls directly from the background service worker to Google, OpenAI, Anthropic, or Mistral AI endpoints. No intermediary servers are used, and your key is never exposed to LeetCode's client-side DOM.
