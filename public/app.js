// Aether Search Frontend Logic

document.addEventListener('DOMContentLoaded', () => {
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  const excludeSeoToggle = document.getElementById('exclude-seo-toggle');
  const classicOnlyToggle = document.getElementById('classic-only-toggle');
  const textOnlyToggle = document.getElementById('text-only-toggle');
  const surpriseBtn = document.getElementById('surprise-btn');
  const statusMessage = document.getElementById('status-message');
  const statusText = document.getElementById('status-text');
  const resultsSection = document.getElementById('results-section');
  const resultsCount = document.getElementById('results-count');
  const resultsList = document.getElementById('results-list');
  const logoHome = document.getElementById('logo-home');

  // Reset/Home Click
  logoHome.addEventListener('click', () => {
    searchInput.value = '';
    resultsSection.classList.add('hidden');
    statusMessage.classList.add('hidden');
    searchInput.focus();
  });

  // Handle Search Submission
  searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (!query) return;

    await performSearch(query);
  });

  // Perform Search Request
  async function performSearch(query) {
    // Show loading state
    statusText.textContent = `Searching for "${query}" across ad-free directories...`;
    statusMessage.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    resultsList.innerHTML = '';

    const excludeSEO = excludeSeoToggle.checked;
    const classicOnly = classicOnlyToggle.checked;
    const textOnly = textOnlyToggle.checked;

    const url = `/api/search?q=${encodeURIComponent(query)}&excludeSEO=${excludeSEO}&classicOnly=${classicOnly}&textOnly=${textOnly}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Search request failed or timed out.');
      }

      const data = await response.json();
      renderResults(data);
    } catch (error) {
      statusText.textContent = `Error: ${error.message}. Please try again shortly.`;
      console.error(error);
    } finally {
      statusMessage.classList.add('hidden');
    }
  }

  // Render Result Cards
  function renderResults(data) {
    const { resultsCount: count, results } = data;

    resultsCount.textContent = `Found ${count} uncensored gem${count === 1 ? '' : 's'}`;
    resultsSection.classList.remove('hidden');

    if (results.length === 0) {
      resultsList.innerHTML = `
        <div class="result-card">
          <h3 class="result-title-link">No results found matching your criteria.</h3>
          <p class="result-snippet">Try turning off some filters (e.g. "Text-Only" or "Classic Web Only") or searching for a broader term like "retro computing", "vintage radios", or "homepages".</p>
        </div>
      `;
      return;
    }

    results.forEach(item => {
      const card = document.createElement('article');
      card.className = 'result-card';

      // Clean the snippet to prevent tag mismatches or unsafe rendering
      const safeSnippet = escapeHTML(item.snippet);
      const safeTitle = escapeHTML(item.title);
      const safeUrl = escapeHTML(item.url);

      card.innerHTML = `
        <div class="result-header">
          <a href="${safeUrl}" target="_blank" rel="noopener" class="result-title-link">${safeTitle}</a>
          <span class="result-source-badge">${escapeHTML(item.source)}</span>
        </div>
        <a href="${safeUrl}" target="_blank" rel="noopener" class="result-url">${safeUrl}</a>
        <p class="result-snippet">${safeSnippet}</p>
      `;
      resultsList.appendChild(card);
    });
  }

  // Surprise Me Action (Fetches a random portal)
  surpriseBtn.addEventListener('click', async () => {
    statusText.textContent = "Summoning a random indie portal...";
    statusMessage.classList.remove('hidden');
    resultsSection.classList.add('hidden');

    try {
      const response = await fetch('/api/random');
      if (!response.ok) {
        throw new Error('Failed to fetch a random portal.');
      }
      const item = await response.json();

      // Auto-populate search with the random item's tags or name to demonstrate search capability
      const randomTag = item.tags[Math.floor(Math.random() * item.tags.length)] || 'retro';
      searchInput.value = randomTag;

      // Render the single random result card immediately
      renderResults({
        resultsCount: 1,
        results: [{
          title: item.title,
          url: item.url,
          snippet: `[Randomly Discovered] ${item.description}`,
          source: 'Aether Random Discovery'
        }]
      });
    } catch (error) {
      statusText.textContent = `Error: ${error.message}`;
      console.error(error);
    } finally {
      statusMessage.classList.add('hidden');
    }
  });

  // Utility to escape HTML characters
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
