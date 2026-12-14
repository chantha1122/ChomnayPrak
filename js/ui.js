/**
 * ui.js — បង្ហាញទិន្នន័យលើអេក្រង់ (DOM Rendering & SVG Charts)
 * បង្កើត KPI Cards, តារាងប្រតិបត្តិការ, ការបែងចែកទំព័រ (Pagination) និងក្រាហ្វិក SVG។
 */
// ខ្ចប់កូដជា Module ដើម្បីកុំឱ្យឈ្មោះអថេរជាន់គ្នាជាមួយឯកសារ JavaScript ផ្សេងទៀត
(function (global) {
  "use strict";

  const {
    formatDisplayDate,
    formatMonthLabel,
    formatCurrency,
    toDisplayAmount,
    calculateTotals,
    calculateMonthlyBudgetStatus,
    summarizeByCategory,
    summarizeByMonth,
    buildMonthlyTrendSeries,
    summarizeByDay,
    summarizeSevenDaysMonSun,
    paginateList
  } = global.ExpenseCalc;

  function t(key) {
    return global.ExpenseI18n ? global.ExpenseI18n.t(key) : key;
  }

  function catLabel(name) {
    return global.ExpenseI18n ? global.ExpenseI18n.getCategoryDisplayName(name) : name;
  }

  // ការពារអក្សរ HTML ពិសេស មុនពេលបង្ហាញលើទំព័រ (Prevent XSS)
  function escapeHtml(value) {
    const text = value === undefined || value === null ? "" : String(value);
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "សដ").trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  function showToast(message, variant) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const kind = variant || "info";
    const icons = {
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${kind}`;
    toast.innerHTML = `<span class="toast-icon" aria-hidden="true">${icons[kind] || icons.success}</span><span class="toast-text">${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3800);
  }

  function getCategoryColor(categories, name, type) {
    const found =
      categories.find((c) => c.name === name && (!type || c.type === type)) ||
      categories.find((c) => c.name === name);
    return found ? found.color : "#64748b";
  }

  function populateCategorySelect(selectEl, categories, opts) {
    if (!selectEl) return;
    const options = opts || {};
    const currentValue = selectEl.value;
    const typeFilter = options.type || "all";

    const filtered = typeFilter === "all"
      ? categories
      : categories.filter((c) => c.type === typeFilter);

    let html = "";
    if (options.includeAll) {
      html += `<option value="all">${escapeHtml(t("allCategoriesOpt"))}</option>`;
    }

    filtered.forEach((cat) => {
      html += `<option value="${escapeHtml(cat.name)}">${escapeHtml(catLabel(cat.name))}</option>`;
    });

    selectEl.innerHTML = html;

    if (currentValue && filtered.some((c) => c.name === currentValue)) {
      selectEl.value = currentValue;
    } else if (options.includeAll) {
      selectEl.value = "all";
    } else if (filtered.length > 0) {
      selectEl.value = filtered[0].name;
    }
  }

  function renderPaginationBar(containerId, pageInfo, scope) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (pageInfo.totalItems === 0) {
      container.innerHTML = "";
      return;
    }

    const fromNum = pageInfo.startIdx + 1;
    const toNum = pageInfo.endIdx;
    const infoHtml = `<span>បង្ហាញ <strong>${fromNum}–${toNum}</strong> ក្នុងចំណោម <strong>${pageInfo.totalItems}</strong> កំណត់ត្រា</span>`;

    if (pageInfo.totalPages <= 1) {
      container.innerHTML = `${infoHtml}<div class="pagination-controls"></div>`;
      return;
    }

    let buttonsHtml = `
      <button type="button" class="page-btn" data-page-scope="${scope}" data-page="${pageInfo.page - 1}" ${pageInfo.page <= 1 ? "disabled" : ""}>
        &lsaquo; មុន
      </button>
    `;

    for (let p = 1; p <= pageInfo.totalPages; p += 1) {
      buttonsHtml += `
        <button type="button" class="page-btn ${p === pageInfo.page ? "active" : ""}" data-page-scope="${scope}" data-page="${p}">
          ${p}
        </button>
      `;
    }

    buttonsHtml += `
      <button type="button" class="page-btn" data-page-scope="${scope}" data-page="${pageInfo.page + 1}" ${pageInfo.page >= pageInfo.totalPages ? "disabled" : ""}>
        បន្ទាប់ &rsaquo;
      </button>
    `;

    container.innerHTML = `${infoHtml}<div class="pagination-controls">${buttonsHtml}</div>`;
  }

  function updateUserChrome(state) {
    const { profile, transactions, activeView } = state;
    const name = profile.name || "សុខ ដារ៉ា";
    const initials = getInitials(name);

    const sideName = document.getElementById("sidebar-user-name");
    const topName = document.getElementById("topbar-user-name");
    const sideAvatar = document.getElementById("sidebar-user-avatar");
    const topAvatar = document.getElementById("topbar-user-avatar");
    const txBadge = document.getElementById("sidebar-tx-count");
    const pageTitle = document.getElementById("topbar-page-title");

    if (sideName) sideName.textContent = name;
    if (topName) topName.textContent = name;
    if (sideAvatar) sideAvatar.textContent = initials;
    if (topAvatar) topAvatar.textContent = initials;
    if (txBadge) txBadge.textContent = String(transactions.length);

    const viewTitleMap = {
      overview: t("navOverview"),
      transactions: t("navTransactions"),
      reports: t("navReports"),
      categories: t("navCategories"),
      profile: t("navProfile")
    };
    if (pageTitle) pageTitle.textContent = viewTitleMap[activeView] || t("navOverview");
  }

  function renderBudgetIndicators(state) {
    const { transactions, profile, budgetBannerDismissed } = state;
    const budget = calculateMonthlyBudgetStatus(transactions, profile.monthlyBudgetLimit);
    const currency = profile.currency;

    const pill = document.getElementById("budget-pill");
    const pillText = document.getElementById("budget-pill-text");
    const banner = document.getElementById("budget-alert-banner");
    const bannerTitle = document.getElementById("budget-banner-title");
    const bannerMessage = document.getElementById("budget-banner-message");

    pill.classList.remove("warning", "danger");
    banner.classList.remove("hidden", "over-limit");

    if (budget.status === "over") {
      pill.classList.add("danger");
      pillText.textContent = `ចំណាយលើស ${budget.percent}%`;
      if (budgetBannerDismissed) {
        banner.classList.add("hidden");
      } else {
        banner.classList.add("over-limit");
        bannerTitle.textContent = "សូមប្រយ័ត្ន៖ ចំណាយខែនេះលើសកំណត់ហើយ!";
        bannerMessage.textContent = `អ្នកបានចំណាយអស់ ${formatCurrency(budget.expenses, currency)} ក្នុងខែ ${budget.monthLabel} ដែលលើសពីកំណត់ ${formatCurrency(budget.limit, currency)} ចំនួន ${formatCurrency(Math.abs(budget.remaining), currency)}។`;
      }
    } else if (budget.status === "warning") {
      pill.classList.add("warning");
      pillText.textContent = `ប្រើថវិកា ${budget.percent}%`;
      if (budgetBannerDismissed) {
        banner.classList.add("hidden");
      } else {
        bannerTitle.textContent = "ជិតដល់ដែនកំណត់ចំណាយខែនេះ៖";
        bannerMessage.textContent = `អ្នកបានចំណាយអស់ ${budget.percent}% (${formatCurrency(budget.expenses, currency)} ក្នុងចំណោម ${formatCurrency(budget.limit, currency)}) សម្រាប់ខែ ${budget.monthLabel}។`;
      }
    } else {
      pillText.textContent = `ប្រើថវិកា ${budget.percent}%`;
      banner.classList.add("hidden");
    }
  }

  function renderTrendChart(transactions, monthsCount, currency) {
    const container = document.getElementById("overview-trend-chart");
    if (!container) return;

    const monthly = buildMonthlyTrendSeries(transactions, monthsCount || 6);
    if (monthly.length === 0) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(t("emptyFiltered"))}</div>`;
      return;
    }

    const is12M = monthly.length > 7;
    const width = 560;
    const height = 176;
    const padLeft = 24;
    const padRight = 24;
    const padTop = 22;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxExp = Math.max(10, ...monthly.map((m) => m.expenses));
    const stepX = monthly.length > 1 ? plotW / (monthly.length - 1) : 0;

    const points = monthly.map((m, idx) => {
      const x = monthly.length === 1 ? padLeft + plotW / 2 : padLeft + idx * stepX;
      const y = padTop + plotH - (m.expenses / maxExp) * plotH;
      return { x, y, item: m };
    });

    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const baseLineY = padTop + plotH;
    const areaPath = points.length > 1
      ? `${linePath} L${points[points.length - 1].x.toFixed(1)},${baseLineY} L${points[0].x.toFixed(1)},${baseLineY} Z`
      : "";

    const gridLines = [0, 0.5, 1]
      .map((ratio) => {
        const y = (padTop + plotH * ratio).toFixed(1);
        return `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#e3ebe9" stroke-dasharray="3 3" />`;
      })
      .join("");

    const pillW = currency === "៛" ? 88 : 68;
    const halfW = pillW / 2;

    const dotsAndLabels = points
      .map((p, idx) => {
        const shortMonth = p.item.label.split(" ")[0];
        const isLast = idx === points.length - 1;
        return `
          <circle class="trend-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isLast ? 4.5 : 3.5}" fill="#ffffff" stroke="#0c6b63" stroke-width="2.2" style="pointer-events:none;"></circle>
          <text x="${p.x.toFixed(1)}" y="${height - 4}" text-anchor="middle" fill="#6b817d" font-size="9.8" style="pointer-events:none;">${escapeHtml(shortMonth)}</text>
        `;
      })
      .join("");

    const hitColumns = points
      .map((p, idx) => {
        const prevX = idx === 0 ? 0 : (points[idx - 1].x + p.x) / 2;
        const nextX = idx === points.length - 1 ? width : (p.x + points[idx + 1].x) / 2;
        const colW = Math.max(1, nextX - prevX);
        const tipTitle = escapeHtml(p.item.label);
        const expFormatted = formatCurrency(p.item.expenses, currency);
        const tipSub = escapeHtml(`ចំណាយ៖ ${expFormatted} | ចំណូល៖ ${formatCurrency(p.item.income, currency)}`);
        const boxX = Math.min(width - pillW - 4, Math.max(4, p.x - halfW)).toFixed(1);
        const boxY = Math.max(0, p.y - 24).toFixed(1);
        const textX = Math.min(width - halfW - 4, Math.max(halfW + 4, p.x)).toFixed(1);
        const textY = Math.max(12, p.y - 12).toFixed(1);

        return `
          <rect
            class="trend-hit-col"
            x="${prevX.toFixed(1)}"
            y="0"
            width="${colW.toFixed(1)}"
            height="${height}"
            fill="transparent"
            data-tooltip="${tipTitle}"
            data-tooltip-sub="${tipSub}"
            data-trend-px="${p.x.toFixed(1)}"
            data-trend-py="${p.y.toFixed(1)}"
            data-trend-x="${boxX}"
            data-trend-y="${boxY}"
            data-trend-tx="${textX}"
            data-trend-ty="${textY}"
            data-trend-month="${tipTitle}"
            data-trend-expense="${escapeHtml(expFormatted)}"
          ></rect>
        `;
      })
      .join("");

    const latestPoint = points[points.length - 1];
    const latest = latestPoint.item;
    const defBoxX = Math.min(width - pillW - 4, Math.max(4, latestPoint.x - halfW)).toFixed(1);
    const defBoxY = Math.max(0, latestPoint.y - 24).toFixed(1);
    const defTextX = Math.min(width - halfW - 4, Math.max(halfW + 4, latestPoint.x)).toFixed(1);
    const defTextY = Math.max(12, latestPoint.y - 12).toFixed(1);
    const defExpFormatted = formatCurrency(latest.expenses, currency);

    container.innerHTML = `
      <div class="trend-svg-scroll">
        <svg class="trend-svg ${is12M ? "trend-svg-12m" : ""}" viewBox="0 0 ${width} ${height}" role="img" aria-label="ក្រាហ្វិកចំណាយប្រចាំខែ">
        <defs>
          <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0c6b63" stop-opacity="0.25" />
            <stop offset="100%" stop-color="#0c6b63" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <g style="pointer-events:none;">
          ${gridLines}
          ${areaPath ? `<path d="${areaPath}" fill="url(#trendAreaGrad)" />` : ""}
          ${points.length > 1 ? `<path d="${linePath}" fill="none" stroke="#0c6b63" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />` : ""}
          <line id="trend-crosshair" x1="${latestPoint.x.toFixed(1)}" y1="${padTop}" x2="${latestPoint.x.toFixed(1)}" y2="${baseLineY}" stroke="#0c6b63" stroke-opacity="0.28" stroke-dasharray="3 3" stroke-width="1.5" data-default-x="${latestPoint.x.toFixed(1)}" />
          ${dotsAndLabels}
          <circle id="trend-hover-dot" cx="${latestPoint.x.toFixed(1)}" cy="${latestPoint.y.toFixed(1)}" r="5.5" fill="#0c6b63" stroke="#ffffff" stroke-width="2.2" data-default-cx="${latestPoint.x.toFixed(1)}" data-default-cy="${latestPoint.y.toFixed(1)}" />
          <g id="trend-active-pill" data-default-x="${defBoxX}" data-default-y="${defBoxY}" data-default-tx="${defTextX}" data-default-ty="${defTextY}" data-default-val="${escapeHtml(defExpFormatted)}">
            <rect id="trend-active-rect" x="${defBoxX}" y="${defBoxY}" width="${pillW}" height="18" rx="6" fill="#084f49" />
            <text id="trend-active-text" x="${defTextX}" y="${defTextY}" text-anchor="middle" fill="#ffffff" font-size="${currency === "៛" ? "9" : "10"}" font-weight="700">${escapeHtml(defExpFormatted)}</text>
          </g>
        </g>
        ${hitColumns}
        </svg>
      </div>
      <div class="trend-legend-row">
        <span>ខែ៖ <strong id="trend-legend-month" data-default="${escapeHtml(latest.label)}">${escapeHtml(latest.label)}</strong></span>
        <span>ចំណាយ៖ <strong id="trend-legend-expense" data-default="${escapeHtml(defExpFormatted)}">${escapeHtml(defExpFormatted)}</strong></span>
      </div>
    `;
  }

  /**
   * Renders the Donut Chart:
   * - SVG circle displays ALL categories
   * - Legend list displays only the Top 5 categories
   */
  function renderDonutWidget(transactions, categories, currency) {
    const container = document.getElementById("overview-donut-chart");
    if (!container) return;

    const breakdown = summarizeByCategory(transactions, categories, "expense");
    const totalExpense = breakdown.reduce((sum, item) => sum + item.total, 0);

    if (breakdown.length === 0 || totalExpense <= 0) {
      container.innerHTML = `<div class="empty-state">មិនទាន់មានទិន្នន័យចំណាយ</div>`;
      return;
    }

    const cx = 80;
    const cy = 80;
    const radius = 58;

    function polarToCartesian(centerX, centerY, r, angleInDegrees) {
      const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
      return {
        x: centerX + r * Math.cos(angleInRadians),
        y: centerY + r * Math.sin(angleInRadians)
      };
    }

    function describeArc(x, y, r, startAngle, endAngle) {
      const safeEnd = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
      const start = polarToCartesian(x, y, r, safeEnd);
      const end = polarToCartesian(x, y, r, startAngle);
      const largeArcFlag = safeEnd - startAngle <= 180 ? "0" : "1";
      return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    }

    let currentAngle = 0;
    const segments = breakdown
      .map((item) => {
        const sliceAngle = (item.total / totalExpense) * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + sliceAngle;
        currentAngle = endAngle;

        const labelText = catLabel(item.category);
        const valFormatted = formatCurrency(item.total, currency);
        const tipTitle = escapeHtml(labelText);
        const tipSub = escapeHtml(`${valFormatted} (${item.percent}%)`);
        return `
          <path
            class="donut-slice"
            d="${describeArc(cx, cy, radius, startAngle, endAngle)}"
            fill="none"
            stroke="${escapeHtml(item.color)}"
            stroke-width="26"
            data-tooltip="${tipTitle}"
            data-tooltip-sub="${tipSub}"
            data-donut-label="${tipTitle}"
            data-donut-value="${escapeHtml(valFormatted)}"
            data-donut-pct="${item.percent}%"
            data-donut-color="${escapeHtml(item.color)}"
          ></path>
        `;
      })
      .join("");

    const top5Legend = breakdown.slice(0, 5);
    const legendHtml = top5Legend
      .map((item) => {
        const labelText = catLabel(item.category);
        const valFormatted = formatCurrency(item.total, currency);
        const tipTitle = escapeHtml(labelText);
        const tipSub = escapeHtml(`${valFormatted} (${item.percent}%)`);
        return `
          <div
            class="donut-legend-item"
            style="cursor:pointer;"
            data-tooltip="${tipTitle}"
            data-tooltip-sub="${tipSub}"
            data-donut-label="${tipTitle}"
            data-donut-value="${escapeHtml(valFormatted)}"
            data-donut-pct="${item.percent}%"
            data-donut-color="${escapeHtml(item.color)}"
          >
            <span class="donut-legend-left">
              <span class="cat-dot" style="background:${escapeHtml(item.color)}"></span>
              <span class="donut-legend-name">${escapeHtml(labelText)}</span>
            </span>
            <span class="donut-legend-pct">${item.percent}%</span>
          </div>
        `;
      })
      .join("");

    const totalFormatted = formatCurrency(totalExpense, currency);
    container.innerHTML = `
      <div class="donut-body">
        <div class="donut-svg-box">
          <svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="ក្រាហ្វិកចំណាយតាមប្រភេទ">
            <circle cx="80" cy="80" r="${radius}" fill="transparent" stroke="#eef3f2" stroke-width="26" />
            ${segments}
            <text id="donut-center-label" x="80" y="72" text-anchor="middle" fill="#6b817d" font-size="10" font-weight="600" data-default="សរុប">សរុប</text>
            <text id="donut-center-value" x="80" y="89" text-anchor="middle" fill="#0f2421" font-size="${currency === "៛" ? "10.5" : "13.5"}" font-weight="700" data-default="${escapeHtml(totalFormatted)}">${escapeHtml(totalFormatted)}</text>
            <text id="donut-center-pct" x="80" y="104" text-anchor="middle" fill="#6b817d" font-size="9.8" font-weight="600" data-default=""></text>
          </svg>
        </div>
        <div class="donut-legend-list">${legendHtml}</div>
      </div>
      <div class="donut-footer">
        <span>ប្រភេទកំពូល ៥ ក្នុងចំណោម <strong>${breakdown.length}</strong></span>
        <span>ចំណាយសរុប៖ <strong>${escapeHtml(totalFormatted)}</strong></span>
      </div>
    `;
  }

  function renderOverview(state, filteredOverviewTransactions) {
    const { transactions, categories, profile, trendMonths, overviewPage, overviewPageSize } = state;
    const currency = profile.currency;

    const headingEl = document.getElementById("overview-heading");
    if (headingEl) {
      headingEl.textContent = `សួស្តី, ${profile.name || "សុខ ដារ៉ា"}`;
    }

    const totals = calculateTotals(transactions);
    const budget = calculateMonthlyBudgetStatus(transactions, profile.monthlyBudgetLimit);

    document.getElementById("summary-balance").textContent = formatCurrency(totals.balance, currency);
    document.getElementById("kpi-balance-badge").textContent = totals.balance >= 0 ? "សល់ប្រាក់" : "ចំណាយលើស";
    document.getElementById("summary-balance-meta").textContent = `${totals.totalCount} កំណត់ត្រាសរុប`;

    document.getElementById("summary-income").textContent = formatCurrency(totals.totalIncome, currency);
    document.getElementById("kpi-income-badge").textContent = `+${totals.incomeCount}`;
    document.getElementById("summary-income-meta").textContent = `${totals.incomeCount} ដង`;

    document.getElementById("summary-expenses").textContent = formatCurrency(totals.totalExpenses, currency);
    document.getElementById("kpi-expense-badge").textContent = `${totals.expenseCount}`;
    document.getElementById("summary-expense-meta").textContent = `${totals.expenseCount} ដង`;

    document.getElementById("summary-month").textContent = formatCurrency(budget.expenses, currency);
    const monthBadge = document.getElementById("kpi-month-badge");
    monthBadge.textContent = `${budget.percent}%`;
    monthBadge.className = `kpi-badge ${
      budget.status === "over" ? "kpi-badge-expense" : ""
    }`;

    const fillEl = document.getElementById("summary-budget-fill");
    fillEl.style.width = `${Math.min(budget.percent, 100)}%`;
    fillEl.className = `budget-progress-fill ${
      budget.status === "over" ? "danger" : budget.status === "warning" ? "warning" : ""
    }`;

    document.getElementById("summary-month-meta").textContent = budget.status === "over"
      ? `លើសកំណត់ ${formatCurrency(budget.limit, currency)}`
      : `នៅសល់ ${formatCurrency(Math.max(budget.remaining, 0), currency)} នៃ ${formatCurrency(budget.limit, currency)}`;

    renderTrendChart(transactions, trendMonths, currency);
    renderDonutWidget(transactions, categories, currency);

    // Overview Table with Pagination
    const pageInfo = paginateList(filteredOverviewTransactions, overviewPage, overviewPageSize);
    state.overviewPage = pageInfo.page;

    const tbody = document.getElementById("overview-tx-tbody");
    const emptyEl = document.getElementById("overview-empty-state");

    if (pageInfo.items.length === 0) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = pageInfo.items
        .map((tx) => {
          const color = getCategoryColor(categories, tx.category, tx.type);
          const sign = tx.type === "income" ? "+" : "-";
          const amountClass = tx.type === "income" ? "text-income" : "text-expense";
          const badgeClass = tx.type === "income" ? "badge-income" : "badge-expense";
          const typeLabel = tx.type === "income" ? t("typeIncome") : t("typeExpense");
          return `
            <tr>
              <td class="tx-id-code">${escapeHtml(tx.id)}</td>
              <td class="tx-date-cell">${escapeHtml(formatDisplayDate(tx.date))}</td>
              <td>
                <div class="tx-desc-main">${escapeHtml(tx.description)}</div>
                ${tx.note ? `<div class="tx-desc-note">${escapeHtml(tx.note)}</div>` : ""}
              </td>
              <td>
                <span class="badge badge-category">
                  <span class="cat-dot" style="background:${escapeHtml(color)}"></span>
                  ${escapeHtml(catLabel(tx.category))}
                </span>
              </td>
              <td><span class="badge ${badgeClass}">${escapeHtml(typeLabel)}</span></td>
              <td class="text-right tx-amount ${amountClass}">${sign}${escapeHtml(formatCurrency(tx.amount, currency))}</td>
              <td class="text-right">
                <div class="row-actions">
                  <button type="button" class="btn btn-outline btn-xs" data-action="edit-tx" data-id="${escapeHtml(tx.id)}">${escapeHtml(t("editBtn"))}</button>
                  <button type="button" class="btn btn-danger-outline btn-xs" data-action="delete-tx" data-id="${escapeHtml(tx.id)}">${escapeHtml(t("deleteBtn"))}</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    }
    renderPaginationBar("overview-pagination", pageInfo, "overview");
  }

  function renderBreakdownList(containerId, items, currency, emptyMsg) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!items || items.length === 0) {
      el.innerHTML = `<div class="empty-state">${escapeHtml(emptyMsg)}</div>`;
      return;
    }

    el.innerHTML = items
      .map((item) => `
        <div class="breakdown-item">
          <div class="breakdown-row">
            <span class="breakdown-name">
              <span class="cat-dot" style="background:${escapeHtml(item.color)}"></span>
              ${escapeHtml(catLabel(item.category))}
            </span>
            <span class="breakdown-val">${escapeHtml(formatCurrency(item.total, currency))} (${item.percent}%)</span>
          </div>
          <div class="breakdown-track">
            <div class="breakdown-fill" style="width:${item.percent}%; background:${escapeHtml(item.color)};"></div>
          </div>
        </div>
      `)
      .join("");
  }

  function renderTransactionsView(state, filteredSorted) {
    const { categories, profile, txPage, txPageSize } = state;
    const currency = profile.currency;
    const totals = calculateTotals(filteredSorted);

    const summaryStrip = document.getElementById("tx-filtered-summary");
    summaryStrip.innerHTML = `
      <span>សរុប <strong>${totals.totalCount}</strong> កំណត់ត្រា</span>
      <span>ចំណូល៖ <strong class="text-income">${escapeHtml(formatCurrency(totals.totalIncome, currency))}</strong></span>
      <span>ចំណាយ៖ <strong class="text-expense">${escapeHtml(formatCurrency(totals.totalExpenses, currency))}</strong></span>
      <span>ប្រាក់សល់៖ <strong class="${totals.balance < 0 ? "text-expense" : "text-income"}">${escapeHtml(formatCurrency(totals.balance, currency))}</strong></span>
    `;

    const pageInfo = paginateList(filteredSorted, txPage, txPageSize);
    state.txPage = pageInfo.page;

    const tbody = document.getElementById("tx-full-tbody");
    const emptyEl = document.getElementById("tx-empty-state");

    if (pageInfo.items.length === 0) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = pageInfo.items
        .map((tx) => {
          const color = getCategoryColor(categories, tx.category, tx.type);
          const sign = tx.type === "income" ? "+" : "-";
          const amountClass = tx.type === "income" ? "text-income" : "text-expense";
          const badgeClass = tx.type === "income" ? "badge-income" : "badge-expense";
          const typeLabel = tx.type === "income" ? t("typeIncome") : t("typeExpense");

          return `
            <tr>
              <td class="tx-id-code">${escapeHtml(tx.id)}</td>
              <td class="tx-date-cell">${escapeHtml(formatDisplayDate(tx.date))}</td>
              <td>
                <div class="tx-desc-main">${escapeHtml(tx.description)}</div>
                ${tx.note ? `<div class="tx-desc-note">${escapeHtml(tx.note)}</div>` : ""}
              </td>
              <td>
                <span class="badge badge-category">
                  <span class="cat-dot" style="background:${escapeHtml(color)}"></span>
                  ${escapeHtml(catLabel(tx.category))}
                </span>
              </td>
              <td><span class="badge ${badgeClass}">${escapeHtml(typeLabel)}</span></td>
              <td class="tx-id-code">${tx.referenceCode ? escapeHtml(tx.referenceCode) : "—"}</td>
              <td class="text-right tx-amount ${amountClass}">${sign}${escapeHtml(formatCurrency(tx.amount, currency))}</td>
              <td class="text-right">
                <div class="row-actions">
                  <button type="button" class="btn btn-outline btn-xs" data-action="edit-tx" data-id="${escapeHtml(tx.id)}">${escapeHtml(t("editBtn"))}</button>
                  <button type="button" class="btn btn-danger-outline btn-xs" data-action="delete-tx" data-id="${escapeHtml(tx.id)}">${escapeHtml(t("deleteBtn"))}</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    }
    renderPaginationBar("tx-pagination", pageInfo, "transactions");
  }

  function renderReportsView(state, selectedMonth) {
    const { transactions, categories, profile } = state;
    const currency = profile.currency;

    const monthSelect = document.getElementById("report-month-filter");
    const allMonthly = summarizeByMonth(transactions);
    const prevValue = selectedMonth || "all";

    let monthOpts = `<option value="all">${escapeHtml(t("allMonthsOpt"))}</option>`;
    allMonthly.forEach((m) => {
      monthOpts += `<option value="${escapeHtml(m.monthKey)}">${escapeHtml(m.label)}</option>`;
    });
    monthSelect.innerHTML = monthOpts;
    if (prevValue === "all" || allMonthly.some((m) => m.monthKey === prevValue)) {
      monthSelect.value = prevValue;
    } else {
      monthSelect.value = "all";
    }

    const activeMonth = monthSelect.value;
    const scopedTx = activeMonth === "all"
      ? transactions
      : transactions.filter((tx) => tx.date.startsWith(activeMonth));

    const totals = calculateTotals(scopedTx);

    const kpiGrid = document.getElementById("report-kpi-grid");
    kpiGrid.innerHTML = `
      <article class="summary-card card-featured hover-lift">
        <div class="summary-label">ប្រាក់សល់សរុប</div>
        <div class="summary-value">${escapeHtml(formatCurrency(totals.balance, currency))}</div>
        <div class="summary-meta">${escapeHtml(activeMonth === "all" ? t("allMonthsOpt") : formatMonthLabel(activeMonth))}</div>
      </article>
      <article class="summary-card hover-lift">
        <div class="summary-label">ចំណូលសរុប</div>
        <div class="summary-value text-income">${escapeHtml(formatCurrency(totals.totalIncome, currency))}</div>
        <div class="summary-meta">${totals.incomeCount} ដង</div>
      </article>
      <article class="summary-card hover-lift">
        <div class="summary-label">ចំណាយសរុប</div>
        <div class="summary-value text-expense">${escapeHtml(formatCurrency(totals.totalExpenses, currency))}</div>
        <div class="summary-meta">${totals.expenseCount} ដង</div>
      </article>
      <article class="summary-card hover-lift">
        <div class="summary-label">កំណត់ត្រាសរុប</div>
        <div class="summary-value">${totals.totalCount}</div>
        <div class="summary-meta">ចំណូល ${totals.incomeCount} • ចំណាយ ${totals.expenseCount}</div>
      </article>
    `;

    const chartContainer = document.getElementById("monthly-chart-container");
    const chartMonths = [...allMonthly].slice(0, 6).reverse();
    if (chartMonths.length === 0) {
      chartContainer.innerHTML = `<div class="empty-state">${escapeHtml(t("emptyFiltered"))}</div>`;
    } else {
      const maxVal = Math.max(1, ...chartMonths.map((m) => Math.max(m.income, m.expenses)));
      const barsHtml = chartMonths
        .map((m) => {
          const incPct = Math.max(2, Math.round((m.income / maxVal) * 100));
          const expPct = Math.max(2, Math.round((m.expenses / maxVal) * 100));
          const shortLabel = m.label.split(" ")[0] + " '" + m.monthKey.slice(2, 4);
          return `
            <div class="bar-group">
              <div class="bar-pair">
                <div class="bar-col income" style="height:${m.income > 0 ? incPct : 0}%;" data-tooltip="${escapeHtml(m.label)}" data-tooltip-sub="ចំណូល៖ ${escapeHtml(formatCurrency(m.income, currency))}"></div>
                <div class="bar-col expense" style="height:${m.expenses > 0 ? expPct : 0}%;" data-tooltip="${escapeHtml(m.label)}" data-tooltip-sub="ចំណាយ៖ ${escapeHtml(formatCurrency(m.expenses, currency))}"></div>
              </div>
              <span class="bar-label">${escapeHtml(shortLabel)}</span>
            </div>
          `;
        })
        .join("");

      chartContainer.innerHTML = `
        <div class="bar-chart">${barsHtml}</div>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:var(--income);"></span> ចំណូល</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--expense);"></span> ចំណាយ</span>
        </div>
      `;
    }

    const catBreakdown = summarizeByCategory(scopedTx, categories, "expense");
    renderBreakdownList("report-category-breakdown", catBreakdown, currency, t("emptyFiltered"));

    const monthlyTbody = document.getElementById("report-monthly-tbody");
    monthlyTbody.innerHTML = allMonthly.length === 0
      ? `<tr><td colspan="5" class="empty-state">${escapeHtml(t("emptyFiltered"))}</td></tr>`
      : allMonthly
          .map((m) => `
            <tr>
              <td><strong>${escapeHtml(m.label)}</strong></td>
              <td class="text-right text-income">${escapeHtml(formatCurrency(m.income, currency))}</td>
              <td class="text-right text-expense">${escapeHtml(formatCurrency(m.expenses, currency))}</td>
              <td class="text-right tx-amount ${m.net < 0 ? "text-expense" : "text-income"}">${escapeHtml(formatCurrency(m.net, currency))}</td>
              <td class="text-right">${m.count}</td>
            </tr>
          `)
          .join("");

    const dailyMode = state.dailyReportMode || "week";
    const dailyRows = dailyMode === "week"
      ? summarizeSevenDaysMonSun(transactions, activeMonth)
      : summarizeByDay(scopedTx);
    const dailyTbody = document.getElementById("report-daily-tbody");
    dailyTbody.innerHTML = dailyRows.length === 0
      ? `<tr><td colspan="5" class="empty-state">${escapeHtml(t("emptyFiltered"))}</td></tr>`
      : dailyRows
          .map((d) => `
            <tr class="${d.isToday ? "row-today" : ""}">
              <td class="tx-date-cell">
                <strong>${escapeHtml(d.label)}</strong>
                ${d.isToday ? `<span class="today-badge">ថ្ងៃនេះ</span>` : ""}
              </td>
              <td class="text-right text-income">${escapeHtml(formatCurrency(d.income, currency))}</td>
              <td class="text-right text-expense">${escapeHtml(formatCurrency(d.expenses, currency))}</td>
              <td class="text-right tx-amount ${d.net < 0 ? "text-expense" : "text-income"}">${escapeHtml(formatCurrency(d.net, currency))}</td>
              <td class="text-right">${d.count}</td>
            </tr>
          `)
          .join("");
  }

  /**
   * Renders the upgraded Categories view with summary KPIs, filter tabs, and progress bars.
   */
  function renderCategoriesView(state) {
    const { categories, transactions, profile, categoryFilter } = state;
    const currency = profile.currency;

    const totals = calculateTotals(transactions);
    const incomeCats = categories.filter((c) => c.type === "income");
    const expenseCats = categories.filter((c) => c.type === "expense");
    const topExpenseCat = summarizeByCategory(transactions, categories, "expense")[0];

    const summaryGrid = document.getElementById("cat-summary-grid");
    if (summaryGrid) {
      summaryGrid.innerHTML = `
        <article class="summary-card card-featured hover-lift">
          <div class="summary-label">ប្រភេទសរុប</div>
          <div class="summary-value">${categories.length}</div>
          <div class="summary-meta">ប្រភេទចំណូល និងចំណាយ</div>
        </article>
        <article class="summary-card hover-lift">
          <div class="summary-label">ប្រភេទចំណូល</div>
          <div class="summary-value text-income">${incomeCats.length}</div>
          <div class="summary-meta">សរុប ${escapeHtml(formatCurrency(totals.totalIncome, currency))}</div>
        </article>
        <article class="summary-card hover-lift">
          <div class="summary-label">ប្រភេទចំណាយ</div>
          <div class="summary-value text-expense">${expenseCats.length}</div>
          <div class="summary-meta">សរុប ${escapeHtml(formatCurrency(totals.totalExpenses, currency))}</div>
        </article>
        <article class="summary-card hover-lift">
          <div class="summary-label">ចំណាយច្រើនជាងគេ</div>
          <div class="summary-value" style="font-size:1.2rem;">${topExpenseCat ? escapeHtml(catLabel(topExpenseCat.category)) : "—"}</div>
          <div class="summary-meta">${topExpenseCat ? `${escapeHtml(formatCurrency(topExpenseCat.total, currency))} (${topExpenseCat.percent}%)` : "គ្មានទិន្នន័យ"}</div>
        </article>
      `;
    }

    const activeFilter = categoryFilter || "all";
    const visibleCategories = activeFilter === "all"
      ? categories
      : categories.filter((c) => c.type === activeFilter);

    const container = document.getElementById("categories-list");
    if (visibleCategories.length === 0) {
      container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">${escapeHtml(t("emptyFiltered"))}</div>`;
      return;
    }
    container.innerHTML = visibleCategories
      .map((cat) => {
        const matching = transactions.filter(
          (tx) => tx.category === cat.name && tx.type === cat.type
        );
        const total = matching.reduce((sum, tx) => sum + tx.amount, 0);
        const typeTotal = cat.type === "income" ? totals.totalIncome : totals.totalExpenses;
        const sharePct = typeTotal > 0 ? Math.round((total / typeTotal) * 100) : 0;
        const badgeCls = cat.type === "income" ? "badge-income" : "badge-expense";
        const typeLabel = cat.type === "income" ? t("typeIncome") : t("typeExpense");

        return `
          <div class="category-card">
            <div class="category-card-top">
              <div class="category-card-title">
                <span class="cat-dot" style="background:${escapeHtml(cat.color)}"></span>
                <span>${escapeHtml(catLabel(cat.name))}</span>
              </div>
              <span class="badge ${badgeCls}">${escapeHtml(typeLabel)}</span>
            </div>
            <div class="category-card-meta">
              <span>${matching.length} ដង</span>
              <strong>${escapeHtml(formatCurrency(total, currency))}</strong>
            </div>
            <div class="cat-progress-track">
              <div class="cat-progress-fill" style="width:${sharePct}%; background:${escapeHtml(cat.color)};"></div>
            </div>
            <div class="cat-card-footer">
              <span>${sharePct}% នៃ${escapeHtml(typeLabel)}សរុប</span>
              ${!cat.isDefault ? `
                <button type="button" class="btn btn-danger-outline btn-xs" data-action="delete-cat" data-id="${escapeHtml(cat.id)}">
                  ${escapeHtml(t("removeCat"))}
                </button>
              ` : `<span>${escapeHtml(t("builtInCat"))}</span>`}
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderProfileView(state) {
    const { profile, transactions, categories } = state;
    const currency = profile.currency || "$";

    const previewAvatar = document.getElementById("profile-preview-avatar");
    const previewName = document.getElementById("profile-preview-name");
    const previewContact = document.getElementById("profile-preview-contact");
    const previewCurrency = document.getElementById("profile-preview-currency");
    const previewUpdated = document.getElementById("profile-preview-updated");

    if (previewAvatar) previewAvatar.textContent = getInitials(profile.name || "សដ");
    if (previewName) previewName.textContent = profile.name || "សុខ ដារ៉ា";
    if (previewContact) {
      previewContact.textContent = `${profile.email || "—"} • ${profile.phone || "—"}`;
    }
    if (previewCurrency) {
      previewCurrency.textContent = `រូបិយប័ណ្ណ៖ ${currency === "៛" ? "រៀល (៛)" : "ដុល្លារ ($)"}`;
    }
    if (previewUpdated) {
      let updatedText = "ទិន្នន័យគំរូដើម";
      if (profile.updatedAt) {
        const dt = new Date(profile.updatedAt);
        if (!Number.isNaN(dt.getTime())) {
          const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
          const tm = dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
          updatedText = `${formatDisplayDate(iso)} • ${tm}`;
        }
      }
      previewUpdated.textContent = `រក្សាទុកចុងក្រោយ៖ ${updatedText}`;
    }

    document.getElementById("prof-name").value = profile.name || "";
    document.getElementById("prof-email").value = profile.email || "";
    document.getElementById("prof-phone").value = profile.phone || "";
    document.getElementById("prof-currency").value = currency;
    document.getElementById("prof-currency").dataset.prevCurrency = currency;
    document.getElementById("prof-budget").value = toDisplayAmount(profile.monthlyBudgetLimit || 2500, currency);

    document.getElementById("storage-stats-box").innerHTML = `
      <div class="storage-stat-item">
        <span>កំណត់ត្រាសរុប</span>
        <strong>${transactions.length}</strong>
      </div>
      <div class="storage-stat-item">
        <span>ប្រភេទសរុប</span>
        <strong>${categories.length}</strong>
      </div>
      <div class="storage-stat-item">
        <span>កំណត់ចំណាយខែនេះ</span>
        <strong>${escapeHtml(formatCurrency(profile.monthlyBudgetLimit, currency))}</strong>
      </div>
      <div class="storage-stat-item">
        <span>អត្រាប្តូរប្រាក់</span>
        <strong>$1 = 4,000 ៛</strong>
      </div>
    `;
  }

  global.ExpenseUI = {
    showToast,
    populateCategorySelect,
    updateUserChrome,
    renderBudgetIndicators,
    renderOverview,
    renderTransactionsView,
    renderReportsView,
    renderCategoriesView,
    renderProfileView
  };
})(window);
