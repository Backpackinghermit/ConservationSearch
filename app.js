(() => {
  // Default to crisp light mode unless the user explicitly chose dark mode
  const saved = localStorage.getItem('artifind-theme');
  const theme = saved === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
})();

document.addEventListener('DOMContentLoaded', () => {
  const CSE_ID = '63454d5133bcf4051';
  const OPENALEX_BASE = 'https://api.openalex.org/works';
  const PER_PAGE = 15;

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

    sourcesDialog.addEventListener('click', (event) => {
      if (event.target === sourcesDialog) {
        sourcesDialog.close();
      }
    });
  }

  // Search mode switching on index.html
  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').trim();
  const initialTab = params.get('tab') === 'papers' ? 'papers' : 'web';
  const isSearchPage = document.body.classList.contains('mode-home');

  let cseLoaded = false;
  const loadCse = () => {
    if (cseLoaded) return;
    cseLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://cse.google.com/cse.js?cx=${CSE_ID}`;
    document.head.appendChild(script);
  };

  // OpenAlex Academic Papers state & helpers
  const papersState = {
    page: 1,
    oaOnly: false,
    sort: 'relevance_score:desc',
    loadedKey: '',
    abortController: null,
  };

  const reconstructAbstract = (invertedIndex, maxWords = 42) => {
    if (!invertedIndex || typeof invertedIndex !== 'object') return '';
    const words = [];
    for (const [word, positions] of Object.entries(invertedIndex)) {
      if (!Array.isArray(positions)) continue;
      for (const pos of positions) {
        if (pos < maxWords) {
          words[pos] = word;
        }
      }
    }
    const text = words.filter(Boolean).join(' ').trim();
    if (!text) return '';
    return words.length >= maxWords ? `${text}\u2026` : text;
  };

  const formatAuthors = (authorships) => {
    if (!Array.isArray(authorships) || authorships.length === 0) return '';
    const names = authorships
      .slice(0, 3)
      .map((a) => a.author && a.author.display_name)
      .filter(Boolean);
    if (names.length === 0) return '';
    return authorships.length > 3 ? `${names.join(', ')} et al.` : names.join(', ');
  };

  const buildPaperCard = (work) => {
    const article = document.createElement('article');
    article.className = 'paper-card';

    const titleUrl =
      work.doi ||
      (work.primary_location && work.primary_location.landing_page_url) ||
      work.id ||
      '#';

    const h3 = document.createElement('h3');
    h3.className = 'paper-title';
    const titleLink = document.createElement('a');
    titleLink.href = titleUrl;
    titleLink.target = '_blank';
    titleLink.rel = 'noopener noreferrer';
    titleLink.textContent = work.title || 'Untitled work';
    h3.appendChild(titleLink);
    article.appendChild(h3);

    // Metadata line: Authors · Venue · Year
    const authors = formatAuthors(work.authorships);
    const venue =
      work.primary_location &&
      work.primary_location.source &&
      work.primary_location.source.display_name;
    const year = work.publication_year ? String(work.publication_year) : '';
    const metaParts = [authors, venue, year].filter(Boolean);

    if (metaParts.length > 0) {
      const meta = document.createElement('div');
      meta.className = 'paper-meta';
      metaParts.forEach((part, idx) => {
        if (idx > 0) {
          const sep = document.createElement('span');
          sep.className = 'paper-meta-sep';
          sep.textContent = '\u00b7';
          sep.setAttribute('aria-hidden', 'true');
          meta.appendChild(sep);
        }
        const span = document.createElement('span');
        span.textContent = part;
        meta.appendChild(span);
      });
      article.appendChild(meta);
    }

    // Abstract snippet
    const snippet = reconstructAbstract(work.abstract_inverted_index);
    if (snippet) {
      const p = document.createElement('p');
      p.className = 'paper-abstract';
      p.textContent = snippet;
      article.appendChild(p);
    }

    // Footer row: Open Access PDF badge, citation count, DOI
    const footer = document.createElement('div');
    footer.className = 'paper-footer';

    const pdfUrl =
      (work.best_oa_location && work.best_oa_location.pdf_url) ||
      (work.open_access && work.open_access.oa_url);
    const isOa = Boolean(work.open_access && work.open_access.is_oa && pdfUrl);

    if (isOa) {
      const oaBadge = document.createElement('a');
      oaBadge.className = 'paper-badge-oa';
      oaBadge.href = pdfUrl;
      oaBadge.target = '_blank';
      oaBadge.rel = 'noopener noreferrer';
      oaBadge.textContent =
        work.best_oa_location && work.best_oa_location.pdf_url ? 'Open Access PDF' : 'Open Access';
      footer.appendChild(oaBadge);
    }

    if (typeof work.cited_by_count === 'number') {
      const cites = document.createElement('span');
      cites.className = 'paper-stat';
      cites.textContent = `${work.cited_by_count.toLocaleString()} ${
        work.cited_by_count === 1 ? 'citation' : 'citations'
      }`;
      footer.appendChild(cites);
    }

    if (work.doi) {
      const doiLink = document.createElement('a');
      doiLink.className = 'paper-link';
      doiLink.href = work.doi;
      doiLink.target = '_blank';
      doiLink.rel = 'noopener noreferrer';
      doiLink.textContent = work.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, 'DOI: ');
      footer.appendChild(doiLink);
    }

    if (footer.childNodes.length > 0) {
      article.appendChild(footer);
    }

    return article;
  };

  const fetchPapers = async () => {
    const listEl = document.getElementById('papersList');
    const countEl = document.getElementById('papersCount');
    const pagEl = document.getElementById('papersPagination');
    const prevBtn = document.getElementById('papersPrev');
    const nextBtn = document.getElementById('papersNext');
    const pageInfo = document.getElementById('papersPageInfo');

    if (!listEl || !countEl || !query) return;

    const requestKey = `${query}|${papersState.page}|${papersState.oaOnly}|${papersState.sort}`;
    if (papersState.loadedKey === requestKey) return;

    if (papersState.abortController) {
      papersState.abortController.abort();
    }
    const controller = new AbortController();
    papersState.abortController = controller;

    countEl.textContent = 'Searching OpenAlex\u2026';
    listEl.innerHTML = '<div class="papers-state">Loading academic papers\u2026</div>';
    if (pagEl) pagEl.hidden = true;

    const url = new URL(OPENALEX_BASE);
    url.searchParams.set('search', query);
    url.searchParams.set('per-page', String(PER_PAGE));
    url.searchParams.set('page', String(papersState.page));
    url.searchParams.set('sort', papersState.sort);
    url.searchParams.set(
      'select',
      'id,doi,title,publication_year,cited_by_count,open_access,primary_location,best_oa_location,authorships,abstract_inverted_index'
    );
    if (papersState.oaOnly) {
      url.searchParams.set('filter', 'is_oa:true');
    }

    try {
      const response = await fetch(url.toString(), { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`OpenAlex responded with status ${response.status}`);
      }
      const data = await response.json();
      papersState.loadedKey = requestKey;

      const total = (data.meta && data.meta.count) || 0;
      const results = Array.isArray(data.results) ? data.results : [];

      countEl.textContent = `${total.toLocaleString()} ${total === 1 ? 'paper' : 'papers'} found`;
      listEl.innerHTML = '';

      if (results.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'papers-state';
        empty.textContent = papersState.oaOnly
          ? 'No open-access papers matched your search. Try turning off "Open Access only".'
          : 'No academic papers matched your search. Try broader terms.';
        listEl.appendChild(empty);
        return;
      }

      const fragment = document.createDocumentFragment();
      results.forEach((work) => fragment.appendChild(buildPaperCard(work)));
      listEl.appendChild(fragment);

      // Pagination
      const totalPages = Math.min(Math.ceil(total / PER_PAGE), 100);
      if (pagEl && totalPages > 1) {
        pagEl.hidden = false;
        if (prevBtn) prevBtn.disabled = papersState.page <= 1;
        if (nextBtn) nextBtn.disabled = papersState.page >= totalPages;
        if (pageInfo) {
          pageInfo.textContent = `Page ${papersState.page} of ${totalPages.toLocaleString()}`;
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      countEl.textContent = 'Could not load papers';
      listEl.innerHTML = '';

      const box = document.createElement('div');
      box.className = 'papers-state';
      const msg = document.createElement('p');
      msg.textContent = 'Unable to reach OpenAlex right now. Please try again.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'pill-link';
      retry.textContent = 'Retry';
      retry.addEventListener('click', () => {
        papersState.loadedKey = '';
        fetchPapers();
      });
      box.appendChild(msg);
      box.appendChild(retry);
      listEl.appendChild(box);
    }
  };

  if (isSearchPage && query) {
    document.body.classList.remove('mode-home');
    document.body.classList.add('mode-results');
    document.title = `${query} — Artifind`;

    const topInput = document.getElementById('topSearchInput');
    const topTabInput = document.getElementById('topTabInput');
    if (topInput) topInput.value = query;

    const tabButtons = document.querySelectorAll('.source-tab');
    const panelWeb = document.getElementById('panelWeb');
    const panelPapers = document.getElementById('panelPapers');

    const setActiveTab = (tab, updateUrl = true) => {
      const isPapers = tab === 'papers';

      tabButtons.forEach((btn) => {
        const active = btn.dataset.tab === tab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      if (panelWeb) panelWeb.hidden = isPapers;
      if (panelPapers) panelPapers.hidden = !isPapers;

      if (topTabInput) {
        topTabInput.disabled = !isPapers;
        topTabInput.value = isPapers ? 'papers' : '';
      }

      if (updateUrl) {
        const nextUrl = new URL(window.location.href);
        if (isPapers) {
          nextUrl.searchParams.set('tab', 'papers');
        } else {
          nextUrl.searchParams.delete('tab');
        }
        window.history.replaceState(null, '', nextUrl.toString());
      }

      if (isPapers) {
        fetchPapers();
      } else {
        loadCse();
      }
    };

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
    });

    // Papers filter & pagination controls
    const oaCheckbox = document.getElementById('papersOaOnly');
    const sortSelect = document.getElementById('papersSort');
    const prevBtn = document.getElementById('papersPrev');
    const nextBtn = document.getElementById('papersNext');

    if (oaCheckbox) {
      oaCheckbox.addEventListener('change', () => {
        papersState.oaOnly = oaCheckbox.checked;
        papersState.page = 1;
        fetchPapers();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        papersState.sort = sortSelect.value;
        papersState.page = 1;
        fetchPapers();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (papersState.page > 1) {
          papersState.page -= 1;
          fetchPapers();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        papersState.page += 1;
        fetchPapers();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    setActiveTab(initialTab, false);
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
