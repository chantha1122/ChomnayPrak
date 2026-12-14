/**
 * calculations.js — អនុគមន៍គណនា ថ្ងៃខែ តម្រៀប និងច្រោះទិន្នន័យ
 * បង្ហាញការប្រើ let/const, Operators, Date, Array Methods (map, reduce, filter, sort, find, forEach, push)។
 */
// ខ្ចប់កូដជា Module ដើម្បីកុំឱ្យឈ្មោះអថេរជាន់គ្នាជាមួយឯកសារ JavaScript ផ្សេងទៀត
(function (global) {
  "use strict";

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const MONTH_NAMES_KM = [
    "មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា",
    "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"
  ];

  function getTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getCurrentMonthKey() {
    return getTodayISO().slice(0, 7); // YYYY-MM
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      return isoDate || "";
    }
    const [year, month, day] = isoDate.split("-").map(Number);
    const isKm = global.ExpenseI18n ? global.ExpenseI18n.getLang() === "km" : false;
    if (isKm) {
      return `${String(day).padStart(2, "0")} ${MONTH_NAMES_KM[month - 1]} ${year}`;
    }
    const dateObj = new Date(year, month - 1, day);
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function formatMonthLabel(monthKey) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) {
      return monthKey || (global.ExpenseI18n && global.ExpenseI18n.getLang() === "km" ? "គ្រប់ខែ" : "All Time");
    }
    const [year, month] = monthKey.split("-").map(Number);
    const isKm = global.ExpenseI18n ? global.ExpenseI18n.getLang() === "km" : false;
    return isKm ? `${MONTH_NAMES_KM[month - 1]} ${year}` : `${MONTH_NAMES[month - 1]} ${year}`;
  }

  const USD_TO_KHR = 4000;

  function toDisplayAmount(amountUsd, currencySymbol) {
    const num = Number(amountUsd) || 0;
    return currencySymbol === "៛" ? Math.round(num * USD_TO_KHR) : num;
  }

  function toBaseUsd(inputAmount, currencySymbol) {
    const num = Number(inputAmount) || 0;
    if (currencySymbol === "៛") {
      return Math.round((num / USD_TO_KHR) * 10000) / 10000;
    }
    return Math.round(num * 100) / 100;
  }

  function formatCurrency(amount, currencySymbol) {
    const symbol = currencySymbol || "$";
    const num = Number(amount) || 0;
    const isNegative = num < 0;

    if (symbol === "៛") {
      const riel = Math.round(Math.abs(num) * USD_TO_KHR).toLocaleString("en-US", {
        maximumFractionDigits: 0
      });
      return isNegative ? `-${riel} ៛` : `${riel} ៛`;
    }

    const formatted = Math.abs(num).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return isNegative ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
  }

  /**
   * បង្កើតលេខកូដបន្ទាប់ដោយស្វ័យប្រវត្តិ (ឧ. TX-021) ដោយប្រើ map() និង Math.max()។
   */
  function generateNextTransactionId(transactions) {
    const numbers = transactions
      .map((tx) => {
        const match = String(tx.id || "").match(/^TX-(\d+)$/);
        return match ? Number(match[1]) : 0;
      });
    const maxNum = numbers.length > 0 ? Math.max(...numbers) : 0;
    return `TX-${String(maxNum + 1).padStart(3, "0")}`;
  }

  /**
   * គណនាចំណូលសរុប ចំណាយសរុប និងប្រាក់សល់សរុប ដោយប្រើ reduce() និង Arithmetic Operators។
   */
  function calculateTotals(transactions) {
    return transactions.reduce(
      (acc, tx) => {
        const amt = Number(tx.amount) || 0;
        if (tx.type === "income") {
          acc.totalIncome += amt;
          acc.incomeCount += 1;
        } else {
          acc.totalExpenses += amt;
          acc.expenseCount += 1;
        }
        acc.balance = acc.totalIncome - acc.totalExpenses;
        acc.totalCount += 1;
        return acc;
      },
      {
        totalIncome: 0,
        totalExpenses: 0,
        balance: 0,
        incomeCount: 0,
        expenseCount: 0,
        totalCount: 0
      }
    );
  }

  /**
   * Computes this month's totals and checks against the monthly budget limit.
   * @param {Array} transactions
   * @param {number} monthlyBudgetLimit
   * @returns {Object}
   */
  function calculateMonthlyBudgetStatus(transactions, monthlyBudgetLimit) {
    const currentMonth = getCurrentMonthKey();
    const monthTransactions = transactions.filter((tx) => String(tx.date).startsWith(currentMonth));
    const totals = calculateTotals(monthTransactions);
    const limit = Number(monthlyBudgetLimit) > 0 ? Number(monthlyBudgetLimit) : 0;
    const ratio = limit > 0 ? totals.totalExpenses / limit : 0;
    const percent = Math.round(ratio * 100);
    const remaining = limit - totals.totalExpenses;

    let status = "ok";
    if (limit > 0 && totals.totalExpenses > limit) {
      status = "over";
    } else if (limit > 0 && ratio >= 0.8) {
      status = "warning";
    }

    return {
      monthKey: currentMonth,
      monthLabel: formatMonthLabel(currentMonth),
      income: totals.totalIncome,
      expenses: totals.totalExpenses,
      net: totals.balance,
      limit,
      percent,
      remaining,
      status
    };
  }

  /**
   * ច្រោះទិន្នន័យតាមពាក្យស្វែងរក, ប្រភេទ, ក្រុម និងចន្លោះថ្ងៃខែ ដោយប្រើ filter()។
   */
  function filterTransactions(transactions, filters) {
    const query = String(filters.search || "").trim().toLowerCase();
    const type = filters.type || "all";
    const category = filters.category || "all";
    const exactDate = filters.exactDate || "";
    const dateFrom = filters.dateFrom || "";
    const dateTo = filters.dateTo || "";

    return transactions.filter((tx) => {
      if (type !== "all" && tx.type !== type) {
        return false;
      }
      if (category !== "all" && tx.category !== category) {
        return false;
      }
      if (exactDate && tx.date !== exactDate) {
        return false;
      }
      if (dateFrom && tx.date < dateFrom) {
        return false;
      }
      if (dateTo && tx.date > dateTo) {
        return false;
      }
      if (query) {
        const haystack = [
          tx.id,
          tx.description,
          tx.category,
          tx.note,
          tx.referenceCode
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }

  /**
   * តម្រៀបបញ្ជីប្រតិបត្តិការតាមថ្ងៃខែ ចំនួនទឹកប្រាក់ ឬឈ្មោះ ដោយប្រើ sort()។
   */
  function sortTransactions(transactions, sortBy) {
    const copy = [...transactions];
    copy.sort((a, b) => {
      switch (sortBy) {
        case "date-asc":
          return a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
        case "amount-desc":
          return b.amount - a.amount;
        case "amount-asc":
          return a.amount - b.amount;
        case "desc-asc":
          return a.description.localeCompare(b.description);
        case "category-asc":
          return a.category.localeCompare(b.category);
        case "date-desc":
        default:
          return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
      }
    });
    return copy;
  }

  /**
   * Groups expenses by category and computes totals + percentage shares.
   * @param {Array} transactions
   * @param {Array} categories
   * @param {string} typeFilter - "expense" or "income"
   * @returns {Array}
   */
  function summarizeByCategory(transactions, categories, typeFilter) {
    const targetType = typeFilter || "expense";
    const matching = transactions.filter((tx) => tx.type === targetType);
    const totalAmount = matching.reduce((sum, tx) => sum + tx.amount, 0);

    const grouped = {};
    matching.forEach((tx) => {
      if (!grouped[tx.category]) {
        const catObj = categories.find((c) => c.name === tx.category && c.type === targetType) ||
          categories.find((c) => c.name === tx.category);
        grouped[tx.category] = {
          category: tx.category,
          color: catObj ? catObj.color : "#64748b",
          total: 0,
          count: 0
        };
      }
      grouped[tx.category].total += tx.amount;
      grouped[tx.category].count += 1;
    });

    const list = Object.values(grouped).map((entry) => ({
      ...entry,
      percent: totalAmount > 0 ? Math.round((entry.total / totalAmount) * 100) : 0
    }));

    list.sort((a, b) => b.total - a.total);
    return list;
  }

  /**
   * Aggregates transactions into monthly summaries sorted newest first.
   * @param {Array} transactions
   * @returns {Array}
   */
  function summarizeByMonth(transactions) {
    const monthMap = {};

    transactions.forEach((tx) => {
      const monthKey = String(tx.date).slice(0, 7);
      if (!monthMap[monthKey]) {
        monthMap[monthKey] = {
          monthKey,
          label: formatMonthLabel(monthKey),
          income: 0,
          expenses: 0,
          net: 0,
          count: 0
        };
      }
      if (tx.type === "income") {
        monthMap[monthKey].income += tx.amount;
      } else {
        monthMap[monthKey].expenses += tx.amount;
      }
      monthMap[monthKey].net = monthMap[monthKey].income - monthMap[monthKey].expenses;
      monthMap[monthKey].count += 1;
    });

    const result = [];
    Object.keys(monthMap)
      .sort((a, b) => b.localeCompare(a))
      .forEach((key) => {
        result.push(monthMap[key]);
      });

    return result;
  }

  /**
   * បង្កើតទិន្នន័យសរុបតាមខែចំនួន ៦ ឬ ១២ ខែពេញ (បំពេញ 0 សម្រាប់ខែដែលគ្មានទិន្នន័យ)។
   */
  function buildMonthlyTrendSeries(transactions, monthsCount) {
    const existing = summarizeByMonth(transactions);
    if (existing.length === 0) {
      return [];
    }

    const totalMonths = monthsCount || 6;
    const latestMonthKey = existing[0].monthKey;
    const parts = latestMonthKey.split("-").map(Number);
    const endYear = parts[0];
    const endMonthIndex = parts[1] - 1;

    const lookup = {};
    existing.forEach((item) => {
      lookup[item.monthKey] = item;
    });

    const series = [];
    for (let offset = totalMonths - 1; offset >= 0; offset -= 1) {
      const d = new Date(endYear, endMonthIndex - offset, 1);
      const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (lookup[mk]) {
        series.push(lookup[mk]);
      } else {
        series.push({
          monthKey: mk,
          label: formatMonthLabel(mk),
          income: 0,
          expenses: 0,
          net: 0,
          count: 0
        });
      }
    }
    return series;
  }

  /**
   * Aggregates transactions into daily summaries sorted newest first.
   * @param {Array} transactions
   * @returns {Array}
   */
  function summarizeByDay(transactions) {
    const dayMap = {};

    transactions.forEach((tx) => {
      const dateKey = tx.date;
      if (!dayMap[dateKey]) {
        dayMap[dateKey] = {
          date: dateKey,
          label: formatDisplayDate(dateKey),
          income: 0,
          expenses: 0,
          net: 0,
          count: 0
        };
      }
      if (tx.type === "income") {
        dayMap[dateKey].income += tx.amount;
      } else {
        dayMap[dateKey].expenses += tx.amount;
      }
      dayMap[dateKey].net = dayMap[dateKey].income - dayMap[dateKey].expenses;
      dayMap[dateKey].count += 1;
    });

    return Object.values(dayMap).sort((a, b) => b.date.localeCompare(a.date));
  }

  const WEEKDAY_NAMES_KM = [
    "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍", "អាទិត្យ"
  ];

  /**
   * Formats a Date object into YYYY-MM-DD using local calendar fields.
   * @param {Date} dateObj
   * @returns {string}
   */
  function toISODateLocal(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Builds a 7-day daily summary with Today on top followed by the previous 6 days.
   * For past months, groups by weekday (Mon-Sun) across that month.
   * @param {Array} transactions
   * @param {string} monthKey
   * @returns {Array}
   */
  function summarizeSevenDaysMonSun(transactions, monthKey) {
    const currentMonth = getCurrentMonthKey();
    const todayISO = getTodayISO();
    const jsDayNames = ["អាទិត្យ", "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];

    if (!monthKey || monthKey === "all" || monthKey === currentMonth) {
      const scoped = !monthKey || monthKey === "all"
        ? transactions
        : transactions.filter((tx) => String(tx.date).startsWith(monthKey));
      if (scoped.length === 0) {
        return [];
      }

      const now = new Date();
      const days = [];
      for (let i = 0; i < 7; i += 1) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const iso = toISODateLocal(d);
        const dayRows = scoped.filter((tx) => tx.date === iso);
        const totals = calculateTotals(dayRows);
        const dayNum = String(d.getDate()).padStart(2, "0");
        const monthName = MONTH_NAMES_KM[d.getMonth()];
        const weekday = jsDayNames[d.getDay()];

        days.push({
          date: iso,
          weekday,
          label: `${weekday} (${dayNum} ${monthName})`,
          isToday: iso === todayISO,
          income: totals.totalIncome,
          expenses: totals.totalExpenses,
          net: totals.balance,
          count: totals.totalCount
        });
      }
      // បង្ហាញ ៧ ថ្ងៃចុងក្រោយ (រួមទាំងថ្ងៃនេះនៅខាងលើគេ) ពេលមានទិន្នន័យ
      return days;
    }

    // Past month: group transactions across Mon-Sun weekdays
    const monthTx = transactions.filter((tx) => String(tx.date).startsWith(monthKey));
    return WEEKDAY_NAMES_KM.map((weekdayName, idx) => {
      const targetJsDay = idx === 6 ? 0 : idx + 1;
      const matching = monthTx.filter((tx) => {
        const parts = String(tx.date).split("-").map(Number);
        if (parts.length !== 3) return false;
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return d.getDay() === targetJsDay;
      });
      const totals = calculateTotals(matching);
      return {
        date: weekdayName,
        weekday: weekdayName,
        label: `ថ្ងៃ${weekdayName}`,
        isToday: false,
        income: totals.totalIncome,
        expenses: totals.totalExpenses,
        net: totals.balance,
        count: totals.totalCount
      };
    }).filter((d) => d.count > 0);
  }

  /**
   * Paginates an array into a clean page slice and metadata object.
   * @param {Array} items
   * @param {number} page
   * @param {number} pageSize
   * @returns {{ items: Array, page: number, totalPages: number, totalItems: number, startIdx: number, endIdx: number }}
   */
  function paginateList(items, page, pageSize) {
    const totalItems = items.length;
    const size = Math.max(1, Number(pageSize) || 8);
    const totalPages = Math.max(1, Math.ceil(totalItems / size));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const startIdx = (safePage - 1) * size;
    const endIdx = Math.min(startIdx + size, totalItems);

    return {
      items: items.slice(startIdx, endIdx),
      page: safePage,
      totalPages,
      totalItems,
      startIdx,
      endIdx
    };
  }

  global.ExpenseCalc = {
    USD_TO_KHR,
    toDisplayAmount,
    toBaseUsd,
    getTodayISO,
    getCurrentMonthKey,
    formatDisplayDate,
    formatMonthLabel,
    formatCurrency,
    generateNextTransactionId,
    calculateTotals,
    calculateMonthlyBudgetStatus,
    filterTransactions,
    sortTransactions,
    summarizeByCategory,
    summarizeByMonth,
    buildMonthlyTrendSeries,
    summarizeByDay,
    summarizeSevenDaysMonSun,
    paginateList
  };
})(window);
