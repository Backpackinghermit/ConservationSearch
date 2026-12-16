(() => {
  // Apply saved theme immediately to prevent flash
  const savedTheme = localStorage.getItem('artifind-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('search');
  const searchClear = document.getElementById('searchClear');
  const resultsEmpty = document.getElementById('resultsEmpty');
  const themeToggle = document.getElementById('themeToggle');

  // Theme toggle
  if (themeToggle) {
    const getEffectiveTheme = () => {
      const explicit = document.documentElement.getAttribute('data-theme');
      if (explicit === 'light' || explicit === 'dark') return explicit;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    };

    const syncToggleLabel = () => {
      const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      themeToggle.setAttribute('aria-label', `Switch to ${next} mode`);
      themeToggle.setAttribute('title', `Switch to ${next} mode`);
    };

    syncToggleLabel();

    themeToggle.addEventListener('click', () => {
      const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('artifind-theme', next);
      syncToggleLabel();
    });
  }

  // Sync clear button visibility
  const syncClearButton = () => {
    if (!searchClear || !searchInput) return;
    searchClear.classList.toggle('is-visible', searchInput.value.length > 0);
  };

  // Sync ?q= parameter into search input and page title
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q')?.trim() || '';

  if (searchInput && query) {
    searchInput.value = query;
    document.title = `${query} — Artifind`;
  }

  if (resultsEmpty) {
    resultsEmpty.hidden = Boolean(query);
  }

  syncClearButton();

  if (searchInput) {
    searchInput.addEventListener('input', syncClearButton);
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      syncClearButton();
      searchInput.focus();
    });
  }

  // Prevent submitting empty/whitespace-only queries
  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (event) => {
      const trimmed = searchInput.value.trim();
      if (!trimmed) {
        event.preventDefault();
        searchInput.focus();
        return;
      }
      searchInput.value = trimmed;
    });
  }

  // Keyboard shortcuts: "/" focuses search, "Escape" blurs it
  document.addEventListener('keydown', (event) => {
    if (!searchInput) return;

    const activeTag = document.activeElement?.tagName;
    const isTyping =
      activeTag === 'INPUT' ||
      activeTag === 'TEXTAREA' ||
      document.activeElement?.isContentEditable;

    if (
      event.key === '/' &&
      !isTyping &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (event.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.blur();
    }
  });
});
