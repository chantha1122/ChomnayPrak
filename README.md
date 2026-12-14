# ChomnayPrak — Personal Expense Tracker (Topic 2)

**ChomnayPrak (ចំណាយប្រាក់)** is a clean, responsive Khmer web application built with **HTML5, CSS3, and Vanilla JavaScript (ES6+)** for recording personal income and expenses, tracking remaining balance, reviewing daily/monthly reports, and enforcing a monthly spending budget.

## Objectives
- Track income and expenses in one unified dashboard.
- Calculate **Current Balance**, **Total Income**, **Total Expenses**, and **This Month Spending** automatically.
- Support full **CRUD** operations, search, filtering (type, category, date range), sorting, and pagination.
- Persist records, categories, and budget/profile settings offline via **JSON** and **`localStorage`**.

## Key Features
- **ទំព័រដើម (Overview)**: 4 KPI summary cards, 6M/12M Monthly Spending Trend SVG chart, Expenses by Category SVG donut chart (Top 5 legend), and paginated recent transactions (`1–5`).
- **បញ្ជីចំណូល-ចំណាយ (Transactions)**: Searchable ledger with Income/Expense filter, dynamic type-linked Category filter, From/To date range, 6 sort modes, and `1–10` pagination.
- **របាយការណ៍ (Reports)**: Month filter, Income vs. Expense bar chart, Category breakdown, Monthly Summary, and Daily Summary (`៧ ថ្ងៃ` Today-first or `គ្រប់ថ្ងៃ`).
- **ប្រភេទ (Categories)**: Filter tabs (`ទាំងអស់ / ចំណាយ / ចំណូល`), modal to create custom categories (with duplicate protection), and delete confirmation.
- **គណនី និងថវិកា (Profile & Budget)**: Profile summary header (`updatedAt` timestamp), Regex-validated profile fields, live `$` ↔ `៛` (`$1 = 4,000 ៛`) conversion, sticky Budget Warning Banner (`≥ 80%` / `> 100%`), and Reset/Clear data controls.

## Project Structure
```text
personal-expense-tracker/
├── index.html          # Single-page app layout (5 views + modals)
├── css/styles.css      # Responsive CSS3 design system (desktop, tablet, mobile)
├── js/
│   ├── i18n.js         # Khmer labels & category display names
│   ├── data.js         # 20 sample transactions, 10 default categories, default profile
│   ├── storage.js      # JSON.stringify/parse, localStorage & try...catch recovery
│   ├── validators.js   # Regex & calendar date validation
│   ├── calculations.js # Totals (reduce), currency conversion, filters, sorting, summaries
│   ├── ui.js           # DOM rendering, SVG charts, empty states & semantic toasts
│   └── app.js          # State controller, CRUD, pagination & event handling
└── README.md
```

## JSON & `localStorage` Keys
- `ledgerflow_transactions_v1` — Array of transaction objects (`{ id, type, description, category, amount, date, note, referenceCode }`)
- `ledgerflow_categories_v1` — Array of income/expense category objects
- `ledgerflow_profile_v1` — User profile, currency, budget limit, and `updatedAt` timestamp

> *Note: `localStorage` is client-side browser storage for persistence between visits and is not a secure production database.*

## JavaScript Concepts Used
`let`/`const` • Arithmetic/Comparison/Logical Operators • Modular Functions • Objects & Arrays • `push()`, `find()`, `findIndex()`, `filter()`, `map()`, `reduce()`, `sort()`, `forEach()` • `Date` & Time • `REGEX` validation • `try...catch` error handling • `JSON.stringify()` / `JSON.parse()` & `localStorage`.

## External Resources
- **Font**: Google Fonts (`Kantumruy Pro`)
- **Icons & Charts**: Custom inline SVGs (no external JS frameworks or charting libraries)

## Run Locally
Open `index.html` in a browser, or run:
```bash
python -m http.server 8765 --bind 127.0.0.1
```
Then visit `http://127.0.0.1:8765/`.
