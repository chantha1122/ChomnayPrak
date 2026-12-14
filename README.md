# ChomnayPrak — Personal Expense Tracker (Topic 2)

A responsive, Vanilla JavaScript (ES6+), HTML5, and CSS3 web application in Khmer for tracking personal income and expenses, monitoring remaining balance, reviewing daily and monthly reports, and enforcing a monthly spending budget.

## Project Objectives
- Track personal income and expenses in a unified dashboard interface.
- Automatically calculate Current Balance, Total Income, Total Expenses, and This Month Spending using `reduce()`.
- Support full CRUD operations (Create, Read, Update, Delete) with modal forms and custom delete confirmations.
- Filter, search, sort, and paginate transaction history by date range, type, category, and keywords.
- Generate Monthly and Daily (7-day & selected-month) financial summaries and interactive SVG charts.
- Persist all transactions, categories, and profile/budget settings in browser `localStorage` as JSON.
- Warn users with a sticky budget alert banner when monthly spending reaches `>= 80%` or exceeds `100%` of the monthly budget limit.

## Features Implemented
- **Collapsible Hover Sidebar & Sticky Top Bar**: Icon-rail navigation sidebar that expands on hover/focus across 5 views (**ទំព័រដើម**, **បញ្ជីចំណូល-ចំណាយ**, **របាយការណ៍**, **ប្រភេទ**, **គណនី និងថវិកា**), paired with a live Khmer date/time clock, quick Add button, and sticky budget warning banner.
- **Overview Dashboard (`ទំព័រដើម`)**:
  - Hero welcome banner + 4 KPI summary cards (*Current Balance*, *Total Income*, *Total Expenses*, *This Month Spending* with budget percentage badge & progress bar).
  - Interactive **Monthly Spending Trend** SVG chart (`6M` / `12M` toggle with contiguous column hover crosshair and floating tooltips).
  - Interactive **Expenses by Category** SVG donut chart (displays all expense categories in the ring, Top 5 legend, and live center summary on hover).
  - Paginated recent transactions table (`1–5` per page) with inline **Edit** and **Delete** (confirmation popup).
- **Transactions Ledger (`បញ្ជីចំណូល-ចំណាយ`)**: Full searchable history with type filter, category filter, From/To date range filter, 6 sort options, filtered summary strip, and `1–10` pagination.
- **Reports (`របាយការណ៍`)**: Month selector, KPI cards, Income vs. Expense monthly bar chart with hover tooltips, Top 5 category breakdown, **Monthly Summary** table, and **Daily Summary** table (7-day Today-first view or selected month breakdown).
- **Categories (`ប្រភេទ`)**: Filter tabs (*All / Expense / Income*), per-category totals & share progress bars, modal popup to create custom categories (duplicate-checked), and removal of custom categories with confirmation.
- **Profile & Budget Settings (`គណនី និងថវិកា`)**: Regex-validated user profile (Name, Email, Phone), Monthly Budget Limit, live `$` ↔ `៛` (`1$ = 4,000 ៛`) currency conversion, and Reset Sample Data / Clear All Transactions actions with confirmation modals.

## Folder Structure
```text
personal-expense-tracker/
├── index.html          # Single-page HTML5 shell, 5 views, and transaction/category/confirm modals
├── css/
│   └── styles.css      # Responsive CSS3 Grid/Flexbox design system (mobile, tablet, desktop, wide PC)
├── js/
│   ├── i18n.js         # Khmer UI labels and category display names
│   ├── data.js         # 20 realistic sample transactions, 10 default categories, and default profile
│   ├── storage.js      # localStorage persistence, JSON.stringify/parse, and try...catch recovery
│   ├── validators.js   # Regular Expression (Regex) & calendar date validation rules
│   ├── calculations.js # Currency conversion, totals, Date/Time helpers, filtering, sorting, summaries, pagination
│   ├── ui.js           # DOM rendering, interactive SVG charts, empty states, budget banners, and toasts
│   └── app.js          # Application state controller, CRUD handlers, and delegated event listeners
└── README.md           # Project documentation
```
*Note: All 5 application screens live in `index.html` as a Single-Page Application (SPA), and icons/favicon use inline SVGs rather than external image files.*

## JSON Data Structure & `localStorage` Keys
| `localStorage` Key | Purpose | Example Record |
|---|---|---|
| `ledgerflow_transactions_v1` | Array of income/expense objects | `{ "id": "TX-001", "type": "expense", "description": "អាហារថ្ងៃត្រង់", "category": "Food", "amount": 5.5, "date": "2026-12-03", "note": "", "referenceCode": "REF-120301" }` |
| `ledgerflow_categories_v1` | Array of built-in and custom categories | `{ "id": "cat-food", "name": "Food", "type": "expense", "color": "#0c6b63", "isDefault": true }` |
| `ledgerflow_profile_v1` | User profile, currency, and budget limit | `{ "name": "សុខ ដារ៉ា", "email": "sok.dara@example.com", "phone": "+855 12 345 678", "currency": "$", "monthlyBudgetLimit": 2500 }` |

> **Storage Note:** `localStorage` is a browser-side storage mechanism used for offline persistence between visits; it is **not** a secure multi-user production database.

## JavaScript Concepts Demonstrated
1. **Variables (`let`, `const`)**: Block-scoped state, conversion constants (`USD_TO_KHR = 4000`), and accumulators across all modules.
2. **Operators**: Arithmetic (`+`, `-`, `*`, `/`), comparison (`===`, `!==`, `<`, `>`, `<=`, `>=`), logical (`&&`, `||`, `!`), and assignment (`+=`) in `js/calculations.js` and `js/validators.js`.
3. **Functions**: Modular reusable functions for validation, formatting, financial calculations, pagination, and DOM rendering.
4. **Objects**: Structured records for transactions, categories, validation responses, and user profile settings.
5. **Date and Time**: `Date` objects, ISO date formatting (`YYYY-MM-DD`), calendar date verification (`isValidCalendarDate`), month grouping (`YYYY-MM`), 7-day rolling windows (`summarizeSevenDaysMonSun`), and live topbar clock (`updateTopbarClock`).
6. **Regular Expressions (`REGEX`)**: Validating positive currency amounts, descriptions, ISO dates, optional invoice/reference codes (`REF-120301`), email addresses, phone numbers, category names, and Khmer/Latin full names in `js/validators.js`.
7. **Exception Handling (`try...catch`)**: Safe `JSON.parse()` and `localStorage` read/write recovery in `js/storage.js` (`safeJsonParse`, `saveToStorage`, `loadFromStorage`), plus guarded form submission in `js/app.js`.
8. **Arrays**: Storing transaction lists, category lists, chart series, and report summaries.
9. **Array Methods**:
   - `push()`: Appending new transactions, categories, and summary buckets (`app.js`, `calculations.js`).
   - `find()`: Locating records for Edit/Delete and detecting duplicate category names (`app.js`, `validators.js`, `calculations.js`).
   - `filter()`: Filtering transactions by search keyword, type, category, and date range, plus deleting items (`app.js`, `calculations.js`).
   - `map()`: Generating sequential `TX-XXX` IDs, computing percentages, and building HTML/SVG templates (`calculations.js`, `ui.js`).
   - `reduce()`: Computing Total Income, Total Expenses, Current Balance, and category totals (`calculations.js`, `ui.js`).
   - `sort()`: Sorting transactions across 6 modes and ordering report summaries (`calculations.js`).
   - `forEach()`: Grouping records by date/month, binding event listeners, and displaying field errors (`app.js`, `calculations.js`, `storage.js`).
10. **JSON & `localStorage`**: Serializing and parsing application state with `JSON.stringify()` and `JSON.parse()` in `js/storage.js` and `js/app.js`.

## External Resources & Acknowledgements
- **Typography**: Google Fonts (`Kantumruy Pro`) loaded in `index.html` for Khmer and Latin readability.
- **Icons & Charts**: Custom hand-authored inline SVGs (`index.html`, `js/ui.js`) — no external charting, UI, or JavaScript libraries/frameworks (100% Vanilla JavaScript).

## Running Locally
Open `index.html` directly in any modern web browser, or serve the folder via a local static server:
```bash
python -m http.server 8765 --bind 127.0.0.1
```
Then open `http://127.0.0.1:8765/` in your browser.
