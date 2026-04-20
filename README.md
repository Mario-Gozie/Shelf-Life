# 📚 ShelfLife — Personal Reading Tracker

> **Live Demo:** [https://yourusername.github.io/shelflife](https://yourusername.github.io/shelflife)
> *(Replace with your actual GitHub Pages URL after deployment)*

---

## 👥 Group Members

| Name | Student Email |
|------|--------------|
| Oguedoihu Chigozirim | *your email here* |
| *(add group members if applicable)* | |

---

## 📋 Project Description

**ShelfLife** is a browser-based personal reading tracker that allows users to:

- 🔍 **Search** millions of books via the [Open Library REST API](https://openlibrary.org/developers/api)
- 📚 **Track** books across three statuses: *Currently Reading*, *Finished*, and *Want to Read*
- ⭐ **Rate** and write personal **notes** for any book
- 📊 **Visualise** reading statistics: top subjects, publication decades, and a finished-books timeline
- 💾 **Persist** all data locally in the browser — no account or backend required

### Problem Being Solved

Many readers lose track of what they've read, what they want to read, and how their reading tastes evolve. Existing tools (Goodreads, StoryGraph) require accounts and are cluttered. ShelfLife solves this with a fast, privacy-first, offline-capable experience that runs entirely in the browser.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Browser (Client)                      │
│                                                         │
│  index.html ──── CSS/style.css  (presentation layer)   │
│      │                                                  │
│      └── js/                                            │
│           ├── api.js      ← Data layer: Open Library   │
│           │               fetch() calls                 │
│           ├── storage.js  ← Data layer: localStorage   │
│           │               CRUD abstraction              │
│           ├── ui.js       ← UI layer: card/modal/toast │
│           │               rendering & DOM events        │
│           ├── stats.js    ← UI layer: chart rendering  │
│           └── app.js      ← App logic: navigation,    │
│                              search orchestration,      │
│                              shelf management           │
└───────────────────────┬─────────────────────────────────┘
                        │  fetch() async HTTP
                        ▼
          ┌─────────────────────────┐
          │   Open Library API      │
          │  https://openlibrary.org│
          │  /search.json           │
          │  /works/{id}.json       │
          └─────────────────────────┘
```

### Separation of Concerns

| Module | Responsibility |
|--------|---------------|
| `api.js` | All HTTP requests — isolated so the API can be swapped for a mock |
| `storage.js` | `localStorage` read/write — single source of truth for shelf data |
| `ui.js` | DOM rendering only — no data fetching, no business logic |
| `stats.js` | Derives statistics from shelf data and renders charts |
| `app.js` | Orchestration — navigation, event wiring, calls other modules |

---

## ⚙️ Technology Choices & Justification

| Technology | Justification |
|------------|--------------|
| **Vanilla HTML5/CSS/JS** | No build step needed; works on GitHub Pages without configuration; demonstrates fundamental understanding of the web platform |
| **Open Library REST API** | Free, no API key required, millions of books, CORS-enabled — ideal for a student project |
| **localStorage** | Provides zero-backend persistent data storage; privacy-first (data stays on user's device); no auth complexity |
| **CSS Custom Properties** | Enables a consistent design system without a CSS framework |
| **fetch() API** | Native async HTTP — demonstrates understanding of Promises and async/await without extra libraries |
| **GitHub Pages** | Free static hosting, automatic SSL, integrates directly with the repository |

### Why No Framework?

The project requirements emphasise *understanding the code you submit*. Vanilla JS with a clear module pattern (IIFE namespaces) demonstrates deep understanding of DOM APIs, event handling, and async programming without framework magic hiding the mechanics.

---

## 🚀 Getting Started (Local)

```bash
# Clone the repository
git clone https://github.com/yourusername/shelflife.git

cd shelflife

# Open in browser — no build step needed!
# Option 1: Open directly
open index.html

# Option 2: Serve with Python (avoids CORS for local assets)
python -m http.server 3000
# Then visit http://localhost:3000

# Option 3: VS Code Live Server extension
# Right-click index.html → Open with Live Server
```

No `npm install`, no build tools, no environment variables required.

---

## 📁 Folder Structure

```
shelflife/
├── index.html          # Single-page application shell
├── css/
│   └── style.css       # All styles (CSS variables, responsive layout)
├── js/
│   ├── api.js          # Open Library API client
│   ├── storage.js      # localStorage abstraction (CRUD)
│   ├── ui.js           # DOM rendering (cards, modal, toasts)
│   ├── stats.js        # Statistics computation & chart rendering
│   └── app.js          # Application controller (main entry point)
└── README.md
```

---

## 🌐 Deployment

### Frontend (GitHub Pages)

1. Push your repository to GitHub
2. Go to **Settings → Pages**
3. Set source to `main` branch, root `/`
4. GitHub Pages will publish at `https://yourusername.github.io/shelflife`

### Backend

**No backend is required.** The application uses:
- The **Open Library public REST API** for book search
- **localStorage** for all user data persistence

This is a deliberate architectural choice: keeping the app purely client-side eliminates deployment complexity and keeps all personal reading data on the user's own device.

---

## 🤖 AI Tool Usage

### Tools Used
- **Claude (Anthropic)** — code generation assistance

### What Was AI-Generated
- Initial scaffolding of HTML structure and CSS variable system
- Module pattern (IIFE) structure for `api.js`, `storage.js`, `ui.js`, `stats.js`
- Open Library API integration boilerplate

### What Was Manually Written / Modified
- Overall application architecture decisions (module boundaries, data flow)
- CSS design system: colour palette, typography choices, animation timing
- Business logic in `app.js`: navigation state management, search pagination, shelf refresh logic
- Stats computation algorithms in `stats.js`
- All accessibility attributes (ARIA labels, roles, keyboard navigation)
- Error handling and edge cases throughout

### Reflection on AI Use
AI tools accelerated boilerplate writing but required careful review. The modular architecture, separation of concerns, and accessibility implementation all required manual thought and iteration. AI-generated code was read, understood, and modified before inclusion — consistent with the course AI usage policy.

---

## 🔮 Future Improvements

- **Reading goal**: Set a yearly book target and track progress
- **Import from Goodreads**: CSV import for existing libraries
- **Reading timer**: Track time spent reading per session
- **Book clubs**: Share shelves with friends via a shareable URL export/import
- **Offline mode**: Service Worker to cache API responses
- **Dark mode**: System preference detection
- **Backend**: A lightweight Node.js + Express backend to sync data across devices

---

## 📊 Assessment Criteria Self-Evaluation

| Area | Implementation |
|------|---------------|
| **Functional correctness** | Search, shelf CRUD, status management, rating, notes, stats — all functional |
| **Architecture & structure** | Clear 5-module separation; UI, logic, and data layers are independent |
| **Web technologies** | Semantic HTML5, CSS custom properties, fetch API, localStorage, responsive CSS Grid |
| **Documentation** | This README; inline JSDoc comments throughout all modules |
| **Deployment** | GitHub Pages (no server setup) |

---

## 📄 License

MIT — free to use and modify.
