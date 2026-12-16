document.addEventListener('DOMContentLoaded', () => {
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('search');

  // Sync query parameter into search input and page title on results page
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q');
  if (query && searchInput) {
    searchInput.value = query;
    document.title = `${query} — Artifind`;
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

  // Keyboard shortcut: "/" focuses the search input, "Escape" blurs it
  document.addEventListener('keydown', (event) => {
    if (!searchInput) return;

    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable;

    if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (event.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.blur();
    }
  });
});
