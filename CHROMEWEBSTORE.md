# Chrome Web Store Listing — LeetCode Tutor

> Last Updated: 2026-06-14

## Store Listing

**Extension Name**
LeetCode Tutor - Conceptual Algorithm Coach

**Short Description**
An AI-powered algorithms tutor that guides you conceptually through LeetCode problems without giving away the code.

**Detailed Description**
LeetCode Tutor is your personal algorithmic coding coach that sits right inside Google Chrome. When you study LeetCode problems, LeetCode Tutor helps you build critical problem-solving skills rather than giving you easy answers.

Key Features:
- Concept Breakdown: Translates complex problem descriptions into clear, plain English.
- Pattern Identification: Detects key algorithmic patterns (e.g. Two Pointers, Dynamic Programming, Sliding Window, BFS/DFS).
- Step-by-Step Logic: Walks you through the logic needed to build a solution without giving away the code.
- Zero-Code Policy: Crucially, the extension strictly avoids writing any actual code, forcing you to think and code the solution yourself.
- Safe API Keys: Stored locally in your browser and used directly to communicate with LLM APIs in the background.

How to use it:
1. Open the LeetCode Tutor side panel by clicking the icon.
2. Open Settings, choose your provider (Gemini, OpenAI, Anthropic), enter your API key, and hit Save.
3. Navigate to any LeetCode problem description page.
4. Click the "Guide Me (Tutor)" button injected on the page.
5. Read the conceptual guide and code your own solution!

**Category**
Developer Tools

**Single Purpose**
Provides conceptual guidance on LeetCode problems without writing code.

**Primary Language**
English

---

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ⬜ Not created | |
| Screenshot 1 | 1280×800 | ⬜ Not created | |
| Screenshot 2 | 1280×800 | ⬜ Not created | |

### Screenshot Notes
- **Screenshot 1**: Showing a LeetCode problem page with the injected "Guide Me (Tutor)" button, alongside the side panel open, displaying a conceptual explanation.
- **Screenshot 2**: Showing the Settings overlay drawer where users enter their API keys.

---

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `sidePanel` | permissions | Required to host the tutor UI side-by-side with the LeetCode problem page, keeping both active. |
| `storage` | permissions | Required to securely store selected API provider configurations, model names, and API keys locally. |
| `tabs` | permissions | Required to detect if the active tab is on LeetCode and dynamically read the problem URL. |
| `https://*.leetcode.com/*` | host_permissions | Required to inject the content script, inject the "Guide Me" button, and extract the title and description from the DOM. |
| `https://api.openai.com/*` | host_permissions | Required to send prompt requests to the OpenAI completions endpoint from the background service worker. |
| `https://api.anthropic.com/*` | host_permissions | Required to send prompt requests to the Anthropic messages endpoint from the background service worker. |
| `https://generativelanguage.googleapis.com/*` | host_permissions | Required to send prompt requests to the Google Gemini generateContent endpoint from the background service worker. |
| `https://api.mistral.ai/*` | host_permissions | Required to send prompt requests to the Mistral AI chat completions endpoint from the background service worker. |
| `https://integrate.api.nvidia.com/*` | host_permissions | Required to send prompt requests to the Nvidia NIM inference endpoint from the background service worker. |

---

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Authentication info | Yes | Yes (local storage only) | Storing and transmitting the user's API Key to their selected LLM provider. | No |
| Website content | Yes | Yes | Sending the active LeetCode problem title and description to the user's chosen LLM endpoint for processing. | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

---

## Privacy Policy

**Privacy Policy URL**
https://github.com/your-username/leetcode-tutor/blob/main/PRIVACY.md

---

## Distribution

**Visibility**: Public
**Regions**: All regions
**Pricing**: Free

---

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-06-14 | Initial release of LeetCode Tutor with Gemini, OpenAI, and Anthropic APIs. | Draft |
