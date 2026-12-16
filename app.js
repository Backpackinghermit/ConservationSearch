(() => {
  // Default to crisp light mode unless the user explicitly chose dark mode
  const saved = localStorage.getItem('artifind-theme');
  const theme = saved === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
})();

document.addEventListener('DOMContentLoaded', () => {
  const CSE_ID = '63454d5133bcf4051';

  // Theme toggle
  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    const syncLabel = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      themeBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    };
    syncLabel();

    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('artifind-theme', next);
      syncLabel();
    });
  }

  // Sources modal (<dialog>)
  const sourcesDialog = document.getElementById('sourcesDialog');
  if (sourcesDialog) {
    document.querySelectorAll('[data-open-sources]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        if (typeof sourcesDialog.showModal === 'function') {
          sourcesDialog.showModal();
        }
      });
    });

    const closeBtn = sourcesDialog.querySelector('[data-close-sources]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => sourcesDialog.close());
    }

    // Close when clicking the backdrop outside the dialog box
    sourcesDialog.addEventListener('click', (event) => {
      if (event.target === sourcesDialog) {
        sourcesDialog.close();
      }
    });
  }

  // Search mode switching on index.html
  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').trim();
  const isSearchPage = document.body.classList.contains('mode-home');

  if (isSearchPage && query) {
    document.body.classList.remove('mode-home');
    document.body.classList.add('mode-results');
    document.title = `${query} — Artifind`;

    const topInput = document.getElementById('topSearchInput');
    if (topInput) topInput.value = query;

    // Load Google Programmable Search Engine only when displaying results
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://cse.google.com/cse.js?cx=${CSE_ID}`;
    document.head.appendChild(script);
  }

  // Wire up all search forms (home + topbar)
  document.querySelectorAll('.search-form').forEach((form) => {
    const input = form.querySelector('.search-input');
    const clearBtn = form.querySelector('.search-clear');
    if (!input) return;

    const syncClear = () => {
      if (clearBtn) {
        clearBtn.classList.toggle('visible', input.value.length > 0);
      }
    };

    syncClear();
    input.addEventListener('input', syncClear);

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        syncClear();
        input.focus();
      });
    }

    form.addEventListener('submit', (event) => {
      const trimmed = input.value.trim();
      if (!trimmed) {
        event.preventDefault();
        input.focus();
        return;
      }
      input.value = trimmed;
    });
  });

  // Keyboard shortcut: "/" focuses the visible search input
  document.addEventListener('keydown', (event) => {
    const active = document.activeElement;
    const isTyping =
      active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);

    if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const target = document.body.classList.contains('mode-results')
        ? document.getElementById('topSearchInput')
        : document.getElementById('homeSearchInput');
      if (target) {
        event.preventDefault();
        target.focus();
        target.select();
      }
    } else if (event.key === 'Escape' && active && active.classList.contains('search-input')) {
      active.blur();
    }
  });
});
