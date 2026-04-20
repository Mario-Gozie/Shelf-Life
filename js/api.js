/**
 * api.js — Open Library API layer
 * All network calls are isolated here for easy replacement / mocking.
 *
 * Base URL: https://openlibrary.org
 * Docs:     https://openlibrary.org/developers/api
 */

const API = (() => {
  const BASE = 'https://openlibrary.org';
  const COVERS = 'https://covers.openlibrary.org/b';

  /**
   * Search books using the Open Library Search API.
   * @param {string} query   - Search term
   * @param {string} field   - 'q', 'title', 'author', or 'subject'
   * @param {number} page    - 1-based page number
   * @param {number} limit   - Results per page (max 20 recommended)
   * @returns {Promise<{books: Book[], total: number}>}
   */
  async function searchBooks(query, field = 'q', page = 1, limit = 20) {
    if (!query.trim()) throw new Error('Query is empty');

    const offset = (page - 1) * limit;
    const params = new URLSearchParams({
      [field]: query.trim(),
      fields: 'key,title,author_name,first_publish_year,cover_i,subject,isbn,number_of_pages_median,edition_count',
      limit,
      offset,
    });

    const res = await fetch(`${BASE}/search.json?${params}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);

    const data = await res.json();
    return {
      books: (data.docs || []).map(normaliseSearchResult),
      total: data.numFound || 0,
    };
  }

  /**
   * Fetch full work details for a book (description, subjects, etc.)
   * @param {string} workKey  - e.g. "/works/OL82563W"
   * @returns {Promise<WorkDetail>}
   */
  async function getWorkDetails(workKey) {
    if (!workKey) return null;
    try {
      const res = await fetch(`${BASE}${workKey}.json`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  /**
   * Build a cover URL from a cover ID or ISBN.
   * @param {number|string|null} coverId
   * @param {string}             size   - 'S', 'M', or 'L'
   * @returns {string|null}
   */
  function getCoverUrl(coverId, size = 'M') {
    if (!coverId) return null;
    return `${COVERS}/id/${coverId}-${size}.jpg`;
  }

  /**
   * Build a cover URL from an ISBN.
   */
  function getCoverByISBN(isbn, size = 'M') {
    if (!isbn) return null;
    return `${COVERS}/isbn/${isbn}-${size}.jpg`;
  }

  // ── Normalise raw search result into a clean Book object ──
  function normaliseSearchResult(doc) {
    return {
      id:          doc.key || '',
      title:       doc.title || 'Unknown Title',
      authors:     doc.author_name || [],
      year:        doc.first_publish_year || null,
      coverId:     doc.cover_i || null,
      subjects:    (doc.subject || []).slice(0, 8),
      isbn:        (doc.isbn || [])[0] || null,
      pages:       doc.number_of_pages_median || null,
      editions:    doc.edition_count || null,
      coverUrl:    getCoverUrl(doc.cover_i, 'M'),
    };
  }

  return { searchBooks, getWorkDetails, getCoverUrl, getCoverByISBN };
})();
