/**
 * app.js — Main application controller for ShelfLife
 * Wires together: API, Storage, UI, Stats
 * Entry point loaded last.
 */

const App = (() => {

  // ── State ─────────────────────────────────────────────────────────────────
  let _currentView    = 'dashboard';
  let _searchPage     = 1;
  let _searchTotal    = 0;
  let _lastQuery      = '';
  let _lastField      = 'q';
  let _searchResults  = [];
  const RESULTS_PER_PAGE = 20;

  // ── Init ──────────────────────────────────────────────────────────────────
  function init() {
    _bindNavigation();
    _bindSearch();
    _bindPagination();
    _bindModal();
    _bindShelfControls();
    _showView('dashboard');
  }

  // ── Navigation ────────────────────────────────────────────────────────────
  function _bindNavigation() {
    // Header nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => _showView(btn.dataset.view));
    });

    // Any other element with data-view (e.g. hero CTA, empty-state btns)
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-view]');
      if (el && !el.classList.contains('nav-btn')) _showView(el.dataset.view);
    });

    // Hamburger
    const ham = document.getElementById('hamburger');
    const nav = document.querySelector('.main-nav');
    ham?.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      ham.setAttribute('aria-expanded', open);
    });

    // Close menu on outside click
    document.addEventListener('click', e => {
      if (!e.target.closest('.main-nav') && !e.target.closest('.hamburger')) {
        nav?.classList.remove('open');
        ham?.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function _showView(viewName) {
    if (!viewName) return;
    _currentView = viewName;

    // Toggle visible view
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');

    // Update nav active state
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
      btn.setAttribute('aria-current', btn.dataset.view === viewName ? 'page' : 'false');
    });

    // Refresh data for the view
    if (viewName === 'dashboard') _renderDashboard();
    if (viewName === 'shelf')     _renderShelf();
    if (viewName === 'stats')     Stats.render();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Dashboard ─────────────────────────────────────────────────────────────
  function _renderDashboard() {
    UI.updateDashboardStats();

    const reading  = Storage.getByStatus('reading');
    const wishlist = Storage.getByStatus('wishlist');

    const readingGrid  = document.getElementById('currently-reading-grid');
    const wishGrid     = document.getElementById('wishlist-grid');
    const emptyReading = document.getElementById('empty-reading');
    const emptyWish    = document.getElementById('empty-wishlist');

    // Currently reading
    if (readingGrid) {
      readingGrid.innerHTML = '';
      if (reading.length === 0) {
        readingGrid.appendChild(emptyReading || _makeEmptyState('📖', 'No books in progress yet.'));
      } else {
        reading.slice(0, 6).forEach(b => readingGrid.appendChild(UI.createBookCard(b, 'dashboard')));
      }
    }

    // Wishlist
    if (wishGrid) {
      wishGrid.innerHTML = '';
      if (wishlist.length === 0) {
        wishGrid.appendChild(emptyWish || _makeEmptyState('🔖', 'Your wishlist is empty.'));
      } else {
        wishlist.slice(0, 6).forEach(b => wishGrid.appendChild(UI.createBookCard(b, 'dashboard')));
      }
    }
  }

  function _makeEmptyState(icon, msg) {
    const d = document.createElement('div');
    d.className = 'empty-state';
    d.innerHTML = `<span class="empty-icon">${icon}</span><p>${msg}</p>`;
    return d;
  }

  // ── Search ────────────────────────────────────────────────────────────────
  function _bindSearch() {
    const input = document.getElementById('search-input');
    const btn   = document.getElementById('search-btn');

    btn?.addEventListener('click', _doSearch);
    input?.addEventListener('keydown', e => { if (e.key === 'Enter') _doSearch(); });
  }

  async function _doSearch() {
    const input = document.getElementById('search-input');
    const field = document.getElementById('search-type')?.value || 'q';
    const query = input?.value?.trim() || '';

    if (!query) { UI.showToast('Enter a search term first.', 'error'); return; }

    _lastQuery  = query;
    _lastField  = field;
    _searchPage = 1;

    await _fetchAndRenderSearch();
  }

  async function _fetchAndRenderSearch() {
    UI.setSearchStatus('Searching…', true);
    document.getElementById('search-results').innerHTML = '';
    document.getElementById('pagination').style.display = 'none';

    try {
      const { books, total } = await API.searchBooks(_lastQuery, _lastField, _searchPage, RESULTS_PER_PAGE);
      _searchResults = books;
      _searchTotal   = total;

      UI.setSearchStatus(total > 0
        ? `Found <strong>${total.toLocaleString()}</strong> results for "<em>${_escHtml(_lastQuery)}</em>"`
        : `No results for "<em>${_escHtml(_lastQuery)}</em>"`
      );

      UI.renderGrid('search-results', books, 'search', 'No results found. Try a different search term.');
      _renderPagination();

    } catch (err) {
      UI.setSearchStatus(`❌ Search failed: ${err.message}`);
      UI.showToast('Search failed. Check your connection.', 'error');
      console.error('[ShelfLife] Search error:', err);
    }
  }

  // ── Pagination ────────────────────────────────────────────────────────────
  function _bindPagination() {
    document.getElementById('prev-page')?.addEventListener('click', async () => {
      if (_searchPage > 1) { _searchPage--; await _fetchAndRenderSearch(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    document.getElementById('next-page')?.addEventListener('click', async () => {
      if (_searchPage * RESULTS_PER_PAGE < _searchTotal) { _searchPage++; await _fetchAndRenderSearch(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
  }

  function _renderPagination() {
    const totalPages = Math.ceil(_searchTotal / RESULTS_PER_PAGE);
    if (totalPages <= 1) { document.getElementById('pagination').style.display = 'none'; return; }

    document.getElementById('pagination').style.display = 'flex';
    document.getElementById('page-info').textContent = `Page ${_searchPage} of ${totalPages}`;
    document.getElementById('prev-page').disabled = _searchPage === 1;
    document.getElementById('next-page').disabled = _searchPage >= totalPages;
  }

  // ── Shelf ─────────────────────────────────────────────────────────────────
  function _bindShelfControls() {
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        _renderShelf();
      });
    });

    // Sort
    document.getElementById('sort-select')?.addEventListener('change', _renderShelf);
  }

  function _renderShelf() {
    const activeTab = document.querySelector('.filter-tab.active');
    const filter    = activeTab?.dataset.filter || 'all';
    const sortBy    = document.getElementById('sort-select')?.value || 'recent';

    let books = filter === 'all' ? Storage.getAll() : Storage.getByStatus(filter);
    books = Storage.sort(books, sortBy);

    UI.renderGrid(
      'shelf-grid',
      books,
      'shelf',
      filter === 'all' ? 'Your shelf is empty. Start searching for books!' : `No books with status "${filter}".`
    );
  }

  // ── Modal ─────────────────────────────────────────────────────────────────
  function _bindModal() {
    document.getElementById('modal-close')?.addEventListener('click', UI.closeModal);
    document.getElementById('modal-overlay')?.addEventListener('click', e => {
      if (e.target === e.currentTarget) UI.closeModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') UI.closeModal();
    });
  }

  /**
   * Open book detail + shelf modal.
   * Fetches extended work details from API if available.
   */
  async function openBookModal(book) {
    UI.openModal(book);  // open immediately with what we have

    // Optionally fetch richer description in background
    if (book.id && !book._detailsFetched) {
      try {
        const details = await API.getWorkDetails(book.id);
        if (details) {
          const desc = typeof details.description === 'string'
            ? details.description
            : details.description?.value || '';
          book.description = desc.slice(0, 500) + (desc.length > 500 ? '…' : '');
          book.subjects = details.subjects?.slice(0, 8) || book.subjects || [];
          book._detailsFetched = true;
          // Re-open with enriched data
          UI.openModal(book);
        }
      } catch {
        // Silently ignore — modal stays open with existing data
      }
    }
  }

  /**
   * Save a book to the shelf with chosen status, rating, and notes.
   */
  function saveBook(book, status, rating, notes) {
    const entry = Storage.upsert({
      id:       book.id,
      title:    book.title,
      authors:  book.authors || [],
      year:     book.year || null,
      coverId:  book.coverId || null,
      coverUrl: book.coverUrl || null,
      subjects: book.subjects || [],
      pages:    book.pages || null,
      status,
      rating,
      notes,
    });

    UI.updateDashboardStats();

    const statusLabels = { reading: 'Now reading', finished: 'Finished', wishlist: 'Added to wishlist' };
    UI.showToast(`${statusLabels[status]}: "${book.title}"`, 'success');

    // Refresh whichever view is active
    if (_currentView === 'shelf')     _renderShelf();
    if (_currentView === 'dashboard') _renderDashboard();
    if (_currentView === 'stats')     Stats.render();

    return entry;
  }

  /**
   * Remove a book from the shelf.
   */
  function removeBook(id) {
    const entry = Storage.getById(id);
    if (!entry) return;
    Storage.remove(id);
    UI.updateDashboardStats();
    UI.showToast(`"${entry.title}" removed from shelf.`);

    if (_currentView === 'shelf')     _renderShelf();
    if (_currentView === 'dashboard') _renderDashboard();
    if (_currentView === 'stats')     Stats.render();

    // Refresh search results cards to remove status badges
    if (_currentView === 'search') {
      UI.renderGrid('search-results', _searchResults, 'search', 'No results found.');
    }
  }

  function _escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Bootstrap ─────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', init);

  return { openBookModal, saveBook, removeBook };

})();
