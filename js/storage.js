/**
 * storage.js — localStorage abstraction for ShelfLife
 *
 * Each shelf entry has the shape:
 * {
 *   id:        string   (Open Library work key, e.g. "/works/OL82563W")
 *   title:     string
 *   authors:   string[]
 *   year:      number|null
 *   coverId:   number|null
 *   coverUrl:  string|null
 *   subjects:  string[]
 *   status:    "reading" | "finished" | "wishlist"
 *   rating:    number (0–5)
 *   notes:     string
 *   addedAt:   ISO string
 *   finishedAt: ISO string|null
 * }
 */

const Storage = (() => {
  const KEY = 'shelflife_books_v1';

  function _read() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch {
      return [];
    }
  }

  function _write(books) {
    localStorage.setItem(KEY, JSON.stringify(books));
  }

  /** Get all shelf entries */
  function getAll() {
    return _read();
  }

  /** Get a single entry by id */
  function getById(id) {
    return _read().find(b => b.id === id) || null;
  }

  /**
   * Add or update a book on the shelf.
   * @param {object} bookData  - at minimum { id, title }
   */
  function upsert(bookData) {
    const books = _read();
    const idx = books.findIndex(b => b.id === bookData.id);
    const now = new Date().toISOString();

    if (idx >= 0) {
      books[idx] = {
        ...books[idx],
        ...bookData,
        // Track when a book was finished
        finishedAt:
          bookData.status === 'finished' && !books[idx].finishedAt
            ? now
            : (bookData.status !== 'finished' ? null : books[idx].finishedAt),
      };
    } else {
      books.unshift({
        rating: 0,
        notes: '',
        subjects: [],
        year: null,
        coverId: null,
        coverUrl: null,
        authors: [],
        finishedAt: bookData.status === 'finished' ? now : null,
        ...bookData,
        addedAt: now,
      });
    }
    _write(books);
    return getById(bookData.id);
  }

  /** Remove a book from the shelf */
  function remove(id) {
    const books = _read().filter(b => b.id !== id);
    _write(books);
  }

  /** Filter books by status */
  function getByStatus(status) {
    return _read().filter(b => b.status === status);
  }

  /** Check if a book is already on the shelf */
  function isOnShelf(id) {
    return _read().some(b => b.id === id);
  }

  /**
   * Sort books.
   * @param {object[]} books
   * @param {'recent'|'title'|'author'|'rating'} by
   */
  function sort(books, by = 'recent') {
    const arr = [...books];
    switch (by) {
      case 'title':  return arr.sort((a, b) => a.title.localeCompare(b.title));
      case 'author': return arr.sort((a, b) => (a.authors[0] || '').localeCompare(b.authors[0] || ''));
      case 'rating': return arr.sort((a, b) => b.rating - a.rating);
      default:       return arr.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
    }
  }

  /** Compute summary counts */
  function getCounts() {
    const all = _read();
    return {
      total:    all.length,
      reading:  all.filter(b => b.status === 'reading').length,
      finished: all.filter(b => b.status === 'finished').length,
      wishlist: all.filter(b => b.status === 'wishlist').length,
    };
  }

  return { getAll, getById, upsert, remove, getByStatus, isOnShelf, sort, getCounts };
})();
