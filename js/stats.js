/**
 * stats.js — Reading statistics computed from shelf data
 * All charts are pure DOM / CSS – no external chart library needed.
 */

const Stats = (() => {

  /** Render all stats panels */
  function render() {
    const all = Storage.getAll();
    const finished = all.filter(b => b.status === 'finished');

    _renderProgress(all);
    _renderSubjectsChart(all);
    _renderDecadesChart(all);
    _renderTimeline(finished);
    _updateBigNumber(finished.length);
  }

  // ── Big number ────────────────────────────────────────────────────────────
  function _updateBigNumber(count) {
    const el = document.getElementById('big-finished');
    if (el) el.textContent = count;
  }

  // ── Progress bars ─────────────────────────────────────────────────────────
  function _renderProgress(all) {
    const container = document.getElementById('progress-bars');
    if (!container) return;
    container.innerHTML = '';

    const total = all.length || 1;
    const groups = [
      { label: 'Finished',        key: 'finished', class: 'fill-finished' },
      { label: 'Currently Reading', key: 'reading',  class: 'fill-reading'  },
      { label: 'Want to Read',    key: 'wishlist', class: 'fill-wishlist' },
    ];

    groups.forEach(({ label, key, class: cls }) => {
      const count = all.filter(b => b.status === key).length;
      const pct   = Math.round((count / total) * 100);

      const item = document.createElement('div');
      item.className = 'progress-item';
      item.innerHTML = `
        <div class="progress-item-label">
          <span>${label}</span>
          <span>${count} (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${cls}" style="width:0%" data-target="${pct}"></div>
        </div>
      `;
      container.appendChild(item);
    });

    // Animate fills on next frame
    requestAnimationFrame(() => {
      container.querySelectorAll('.progress-fill').forEach(el => {
        el.style.width = el.dataset.target + '%';
      });
    });
  }

  // ── Subjects bar chart ────────────────────────────────────────────────────
  function _renderSubjectsChart(all) {
    const container = document.getElementById('subjects-chart');
    if (!container) return;

    const freq = {};
    all.forEach(book => {
      (book.subjects || []).slice(0, 4).forEach(sub => {
        const s = _cleanSubject(sub);
        if (s) freq[s] = (freq[s] || 0) + 1;
      });
    });

    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 7);

    if (!sorted.length) {
      container.innerHTML = '<p class="empty-chart">Add books to see your reading tastes.</p>';
      return;
    }

    const max = sorted[0][1];
    container.innerHTML = '';
    sorted.forEach(([label, count], i) => {
      const pct = Math.round((count / max) * 100);
      const row = document.createElement('div');
      row.className = 'chart-bar-row';
      row.innerHTML = `
        <span class="chart-bar-label" title="${label}">${label}</span>
        <div class="chart-bar-track">
          <div class="chart-bar-fill${i % 2 === 0 ? '' : ' amber'}" style="width:0%" data-target="${pct}"></div>
        </div>
        <span class="chart-bar-count">${count}</span>
      `;
      container.appendChild(row);
    });

    requestAnimationFrame(() => {
      container.querySelectorAll('.chart-bar-fill').forEach(el => {
        el.style.width = el.dataset.target + '%';
      });
    });
  }

  function _cleanSubject(s) {
    // Drop overly generic subjects & clean up
    const skip = ['accessible book', 'protected daisy', 'internet archive', 'in library', 'lending library'];
    const cleaned = s.toLowerCase().replace(/\(.*\)/g, '').trim();
    if (skip.some(sk => cleaned.includes(sk))) return '';
    if (cleaned.length < 3 || cleaned.length > 40) return '';
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  // ── Decades bar chart ─────────────────────────────────────────────────────
  function _renderDecadesChart(all) {
    const container = document.getElementById('decades-chart');
    if (!container) return;

    const decades = {};
    all.forEach(book => {
      if (!book.year) return;
      const decade = Math.floor(book.year / 10) * 10;
      decades[decade] = (decades[decade] || 0) + 1;
    });

    const sorted = Object.entries(decades).sort((a, b) => Number(a[0]) - Number(b[0]));
    if (!sorted.length) {
      container.innerHTML = '<p class="empty-chart">No data yet.</p>';
      return;
    }

    const max = Math.max(...sorted.map(([, c]) => c));
    container.innerHTML = '';
    sorted.forEach(([decade, count]) => {
      const pct = Math.round((count / max) * 100);
      const row = document.createElement('div');
      row.className = 'chart-bar-row';
      row.innerHTML = `
        <span class="chart-bar-label">${decade}s</span>
        <div class="chart-bar-track">
          <div class="chart-bar-fill amber" style="width:0%" data-target="${pct}"></div>
        </div>
        <span class="chart-bar-count">${count}</span>
      `;
      container.appendChild(row);
    });

    requestAnimationFrame(() => {
      container.querySelectorAll('.chart-bar-fill').forEach(el => {
        el.style.width = el.dataset.target + '%';
      });
    });
  }

  // ── Finished timeline ─────────────────────────────────────────────────────
  function _renderTimeline(finished) {
    const container = document.getElementById('timeline');
    if (!container) return;

    if (!finished.length) {
      container.innerHTML = '<p class="empty-chart">No finished books yet.</p>';
      return;
    }

    const sorted = [...finished].sort((a, b) => new Date(b.finishedAt || b.addedAt) - new Date(a.finishedAt || a.addedAt));
    container.innerHTML = '';

    sorted.forEach(book => {
      const date = new Date(book.finishedAt || book.addedAt);
      const dateStr = date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

      const item = document.createElement('div');
      item.className = 'timeline-item';
      item.innerHTML = `
        <span class="timeline-date">${dateStr}</span>
        <span class="timeline-title">${_esc(book.title)}</span>
        <span class="timeline-author">${_esc((book.authors || [])[0] || '')}</span>
        ${book.rating > 0 ? `<span style="color:var(--amber);font-size:0.82rem;">${'★'.repeat(book.rating)}</span>` : ''}
      `;
      container.appendChild(item);
    });
  }

  function _esc(str = '') {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  return { render };
})();
