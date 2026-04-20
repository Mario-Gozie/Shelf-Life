/**
 * ui.js — All rendering and DOM interaction helpers for ShelfLife
 */

const UI = (() => {

  // ── Book Card ────────────────────────────────────────────────────────────

  /**
   * Render a book card element.
   * @param {object} book     - Book data (from API or shelf)
   * @param {string} context  - 'search' | 'shelf' | 'dashboard'
   * @returns {HTMLElement}
   */
  function createBookCard(book, context = 'search') {
    const onShelf = Storage.isOnShelf(book.id);
    const shelfEntry = onShelf ? Storage.getById(book.id) : null;
    const status = shelfEntry?.status || null;

    const card = document.createElement('article');
    card.className = 'book-card';
    card.setAttribute('data-id', book.id);
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${book.title} by ${(book.authors || []).join(', ')}`);

    // Cover
    const coverDiv = document.createElement('div');
    coverDiv.className = 'book-cover';
    if (book.coverUrl || book.coverId) {
      const img = document.createElement('img');
      img.src = book.coverUrl || API.getCoverUrl(book.coverId);
      img.alt = `Cover of ${book.title}`;
      img.loading = 'lazy';
      img.onerror = () => { coverDiv.replaceChildren(_makePlaceholder(book.title)); };
      coverDiv.appendChild(img);
    } else {
      coverDiv.appendChild(_makePlaceholder(book.title));
    }

    if (status) {
      const badge = document.createElement('span');
      badge.className = `status-badge badge-${status}`;
      badge.textContent = status === 'wishlist' ? 'Want to read' : status === 'reading' ? 'Reading' : 'Finished';
      coverDiv.appendChild(badge);
    }
    card.appendChild(coverDiv);

    // Info
    const info = document.createElement('div');
    info.className = 'book-info';

    const title = document.createElement('h3');
    title.className = 'book-title';
    title.textContent = book.title;
    info.appendChild(title);

    if (book.authors?.length) {
      const author = document.createElement('p');
      author.className = 'book-author';
      author.textContent = book.authors.slice(0, 2).join(', ');
      info.appendChild(author);
    }

    if (book.year) {
      const year = document.createElement('p');
      year.className = 'book-year';
      year.textContent = book.year;
      info.appendChild(year);
    }

    if (shelfEntry?.rating > 0) {
      info.appendChild(_renderStars(shelfEntry.rating));
    }

    card.appendChild(info);

    // Quick-action buttons
    if (context !== 'dashboard') {
      const actions = document.createElement('div');
      actions.className = 'book-card-actions';

      if (!onShelf) {
        const addBtn = _makeTagBtn('+ Add', () => {
          App.openBookModal(book);
        });
        actions.appendChild(addBtn);
      } else {
        const editBtn = _makeTagBtn('Edit', () => App.openBookModal(book));
        actions.appendChild(editBtn);
        const removeBtn = _makeTagBtn('Remove', () => App.removeBook(book.id));
        removeBtn.classList.add('danger');
        actions.appendChild(removeBtn);
      }
      card.appendChild(actions);
    }

    card.addEventListener('click', () => App.openBookModal(book));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') App.openBookModal(book); });

    return card;
  }

  function _makePlaceholder(title) {
    const div = document.createElement('div');
    div.className = 'cover-placeholder';
    const icon = document.createElement('span');
    icon.className = 'placeholder-icon';
    icon.textContent = '📕';
    const t = document.createElement('span');
    t.className = 'placeholder-title';
    t.textContent = title || '';
    div.append(icon, t);
    return div;
  }

  function _makeTagBtn(label, onClick) {
    const btn = document.createElement('button');
    btn.className = 'btn-tag';
    btn.textContent = label;
    btn.addEventListener('click', e => { e.stopPropagation(); onClick(); });
    return btn;
  }

  function _renderStars(rating) {
    const row = document.createElement('div');
    row.className = 'star-rating-display';
    row.setAttribute('aria-label', `Rating: ${rating} out of 5`);
    for (let i = 1; i <= 5; i++) {
      const s = document.createElement('span');
      s.className = 'star' + (i <= rating ? ' filled' : '');
      s.textContent = '★';
      row.appendChild(s);
    }
    return row;
  }

  // ── Grid rendering ────────────────────────────────────────────────────────

  function renderGrid(containerId, books, context = 'search', emptyMsg = 'No books found.') {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    if (!books || books.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `<span class="empty-icon">📚</span><p>${emptyMsg}</p>`;
      container.appendChild(empty);
      return;
    }

    books.forEach(book => container.appendChild(createBookCard(book, context)));
  }

  // ── Modal ─────────────────────────────────────────────────────────────────

  let _currentRating = 0;

  function openModal(book) {
    const overlay = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    if (!overlay || !content) return;

    const shelfEntry = Storage.getById(book.id) || {};
    _currentRating = shelfEntry.rating || 0;

    content.innerHTML = _buildModalHTML(book, shelfEntry);

    // Star rating interactivity
    const stars = content.querySelectorAll('.star-input button');
    stars.forEach((btn, idx) => {
      btn.addEventListener('mouseenter', () => _highlightStars(stars, idx + 1));
      btn.addEventListener('mouseleave', () => _highlightStars(stars, _currentRating));
      btn.addEventListener('click', () => {
        _currentRating = idx + 1;
        _highlightStars(stars, _currentRating);
      });
    });
    _highlightStars(stars, _currentRating);

    // Status buttons
    const statusBtns = content.querySelectorAll('.status-btn');
    statusBtns.forEach(btn => {
      if (btn.dataset.status === (shelfEntry.status || '')) btn.classList.add('selected');
      btn.addEventListener('click', () => {
        statusBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Save button
    content.querySelector('#modal-save')?.addEventListener('click', () => {
      const selected = content.querySelector('.status-btn.selected');
      if (!selected) { showToast('Pick a status first!', 'error'); return; }
      const notes = content.querySelector('#modal-notes')?.value || '';
      App.saveBook(book, selected.dataset.status, _currentRating, notes);
      closeModal();
    });

    // Remove button
    content.querySelector('#modal-remove')?.addEventListener('click', () => {
      App.removeBook(book.id);
      closeModal();
    });

    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    content.querySelector('#modal-save')?.focus();
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.hidden = true;
    document.body.style.overflow = '';
    _currentRating = 0;
  }

  function _buildModalHTML(book, shelfEntry) {
    const coverUrl = book.coverUrl || (book.coverId ? API.getCoverUrl(book.coverId, 'L') : null);
    const onShelf = !!shelfEntry.id;
    const authorStr = (book.authors || []).join(', ') || 'Unknown Author';
    const subjects = (book.subjects || []).slice(0, 6);

    return `
      ${coverUrl
        ? `<img class="modal-cover" src="${coverUrl}" alt="Cover of ${_esc(book.title)}" onerror="this.style.display='none'">`
        : ''
      }
      <h2 class="modal-title" id="modal-title">${_esc(book.title)}</h2>
      <p class="modal-author">${_esc(authorStr)}</p>
      <p class="modal-meta">
        ${book.year ? `Published ${book.year}` : ''}
        ${book.pages ? ` &middot; ${book.pages} pages` : ''}
        ${book.editions ? ` &middot; ${book.editions} edition${book.editions !== 1 ? 's' : ''}` : ''}
      </p>
      ${subjects.length ? `
        <div class="modal-subjects">
          ${subjects.map(s => `<span class="subject-tag">${_esc(s)}</span>`).join('')}
        </div>
      ` : ''}
      <div class="modal-status-row">
        <p class="modal-status-label">Add to your shelf</p>
        <div class="status-buttons">
          <button class="status-btn reading"  data-status="reading">📖 Currently Reading</button>
          <button class="status-btn finished" data-status="finished">✅ Finished</button>
          <button class="status-btn wishlist" data-status="wishlist">🔖 Want to Read</button>
        </div>
        <div class="rating-row">
          <span class="rating-label">Your rating</span>
          <div class="star-input" role="group" aria-label="Rate this book">
            ${[1,2,3,4,5].map(n => `<button type="button" aria-label="${n} star${n>1?'s':''}" data-val="${n}">★</button>`).join('')}
          </div>
        </div>
        <div class="notes-row">
          <label for="modal-notes">Notes (optional)</label>
          <textarea id="modal-notes" placeholder="Your thoughts, quotes, reminders…" rows="3">${_esc(shelfEntry.notes || '')}</textarea>
        </div>
        <div class="modal-actions">
          <button id="modal-save" class="btn-primary">Save to Shelf</button>
          ${onShelf ? `<button id="modal-remove" class="btn-remove">Remove</button>` : ''}
        </div>
      </div>
    `;
  }

  function _highlightStars(buttons, count) {
    buttons.forEach((btn, idx) => {
      btn.classList.toggle('active', idx < count);
    });
  }

  // ── Toast ─────────────────────────────────────────────────────────────────

  function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // ── Status badges ─────────────────────────────────────────────────────────

  function updateDashboardStats() {
    const counts = Storage.getCounts();
    const s = id => document.getElementById(id);
    s('stat-reading')  && (s('stat-reading').textContent  = counts.reading);
    s('stat-finished') && (s('stat-finished').textContent = counts.finished);
    s('stat-wishlist') && (s('stat-wishlist').textContent = counts.wishlist);
    s('stat-total')    && (s('stat-total').textContent    = counts.total);
  }

  // ── Search status ─────────────────────────────────────────────────────────

  function setSearchStatus(html, loading = false) {
    const el = document.getElementById('search-status');
    if (!el) return;
    el.innerHTML = loading ? `<span class="spinner"></span>${html}` : html;
  }

  // Escape HTML for safe insertion
  function _esc(str = '') {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return {
    createBookCard,
    renderGrid,
    openModal,
    closeModal,
    showToast,
    updateDashboardStats,
    setSearchStatus,
  };
})();
