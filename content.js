// LeetCode Tutor Content Script

// Inject custom CSS styles for the Guide Me button
const style = document.createElement('style');
style.textContent = `
  .leetcode-tutor-btn-container {
    margin-top: 10px !important;
    margin-bottom: 15px !important;
    display: block !important;
    width: 100% !important;
  }
  .leetcode-tutor-button {
    background-color: #ffa116 !important;
    color: #1a1a1a !important;
    border: none !important;
    border-radius: 6px !important;
    padding: 8px 14px !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    cursor: pointer !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 6px !important;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15) !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  }
  .leetcode-tutor-button:hover {
    background-color: #fcae3c !important;
    transform: translateY(-1px) !important;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.25) !important;
  }
  .leetcode-tutor-button:active {
    background-color: #e08e12 !important;
    transform: translateY(0) !important;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15) !important;
  }
  .leetcode-tutor-button svg {
    flex-shrink: 0 !important;
  }
`;
document.head.appendChild(style);

// Periodically check the DOM to inject the button in dynamic SPA navigation
let injectionInterval = setInterval(checkForInjection, 1500);

// Also set up a MutationObserver to react faster to DOM updates
const observer = new MutationObserver((mutations) => {
  checkForInjection();
});
observer.observe(document.body, { childList: true, subtree: true });

// Run immediately to inject button instantly when content script loads
checkForInjection();

function checkForInjection() {
  // If the button is already injected, do nothing
  if (document.getElementById('leetcode-tutor-btn')) {
    return;
  }

  // Look for the problem description container or title element
  // Primary container is LeetCode's description content area
  const containerSelectors = [
    'div[data-track-load="description_content"]',
    'div.elfjS',
    'div.question-content__JfgR',
    'div.question-description__3U1T'
  ];

  let targetContainer = null;
  for (const selector of containerSelectors) {
    const el = document.querySelector(selector);
    if (el) {
      targetContainer = el;
      break;
    }
  }

  if (targetContainer) {
    injectButton(targetContainer);
  }
}

function injectButton(container) {
  // Double check if the button was just added in a parallel check
  if (document.getElementById('leetcode-tutor-btn')) return;

  const btnContainer = document.createElement('div');
  btnContainer.className = 'leetcode-tutor-btn-container';

  const button = document.createElement('button');
  button.id = 'leetcode-tutor-btn';
  button.className = 'leetcode-tutor-button';
  button.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2z"/>
      <path d="M12 16v-4"/>
      <path d="M12 8h.01"/>
    </svg>
    <span>Guide Me (Tutor)</span>
  `;

  button.addEventListener('click', handleGuideMeClick);
  btnContainer.appendChild(button);

  // Insert button at the very top of the description container (above title/difficulty)
  container.insertBefore(btnContainer, container.firstChild);
}

async function handleGuideMeClick() {
  const details = extractProblemDetails();
  
  if (!details.title || !details.description) {
    console.warn('Could not extract problem details:', details);
    alert('Could not extract the LeetCode problem description. Please wait a moment for the page to fully load or refresh.');
    return;
  }

  // Send problem data to background script to open the side panel
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'OPEN_SIDEPANEL',
      title: details.title,
      description: details.description
    });
    if (response && !response.success) {
      console.error('Failed to open side panel:', response.error);
    }
  } catch (error) {
    console.error('Error opening side panel:', error);
  }
}

// Scrape problem title and description from the DOM
function extractProblemDetails() {
  let title = '';
  // Try multiple title selectors
  const titleSelectors = [
    'div.text-title-large',
    'div[data-cy="question-title"]',
    'span.mr-2.text-label-1',
    'h4',
    'h1'
  ];
  for (const selector of titleSelectors) {
    const el = document.querySelector(selector);
    if (el && el.innerText.trim()) {
      title = el.innerText.trim();
      break;
    }
  }

  if (!title) {
    // Fallback: parse document title
    const docTitle = document.title;
    if (docTitle.includes('- LeetCode')) {
      title = docTitle.split('-')[0].trim();
    } else {
      title = docTitle.trim();
    }
  }

  let description = '';
  // Try multiple description content selectors
  const descSelectors = [
    'div[data-track-load="description_content"]',
    'div.elfjS',
    'div.question-content__JfgR',
    'div.question-description__3U1T',
    'div[class*="question-content"]'
  ];
  for (const selector of descSelectors) {
    const el = document.querySelector(selector);
    if (el && el.innerText.trim()) {
      description = el.innerText.trim();
      break;
    }
  }

  return { title, description };
}

// Listen for direct queries from the side panel when it opens
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_PROBLEM_DETAILS') {
    const details = extractProblemDetails();
    sendResponse(details);
  }
  return true; // Keep channel open
});
