/**
 * app.js — កម្មវិធីគ្រប់គ្រងដំណើរការមេ (Main Controller)
 * គ្រប់គ្រង State រួម, ការប្តូរទំព័រ, ម៉ោងលើ Topbar, CRUD (បង្កើត/អាន/កែ/លុប), និង Event Listeners។
 */
(function (global) {
  "use strict";

  // ទាញយកអនុគមន៍ពី Module ផ្សេងៗមកប្រើប្រាស់
  const { loadAllState, saveTransactions, saveCategories, saveProfile } =
    global.ExpenseStorage;
  const {
    validateTransactionInput,
    validateCategoryInput,
    validateProfileInput,
  } = global.ExpenseValidators;
  const {
    getTodayISO,
    toDisplayAmount,
    toBaseUsd,
    generateNextTransactionId,
    filterTransactions,
    sortTransactions,
  } = global.ExpenseCalc;
  const UI = global.ExpenseUI;
  const I18n = global.ExpenseI18n;

  // ទិន្នន័យរួមរបស់កម្មវិធី (Application State)
  let appState = {
    transactions: [],
    categories: [],
    profile: {},
    activeView: "overview",
    reportMonth: "all",
    dailyReportMode: "week",
    categoryFilter: "all",
    trendMonths: 6,
    overviewPage: 1,
    overviewPageSize: 5,
    txPage: 1,
    txPageSize: 10,
    budgetBannerDismissed: false,
  };

  let pendingConfirmAction = null;

  /* ==================== CUSTOM CONFIRMATION POPUP ==================== */
  function openConfirmModal(options) {
    const modal = document.getElementById("confirm-modal");
    const titleEl = document.getElementById("confirm-modal-title");
    const msgEl = document.getElementById("confirm-modal-message");
    const okBtn = document.getElementById("confirm-ok-btn");

    titleEl.textContent = options.title || "បញ្ជាក់ការលុប";
    msgEl.textContent = options.message || "តើអ្នកប្រាកដជាចង់បន្តមែនទេ?";
    okBtn.textContent = options.confirmLabel || "បាទ/ចាស លុប";
    pendingConfirmAction =
      typeof options.onConfirm === "function" ? options.onConfirm : null;

    modal.classList.remove("hidden");
    okBtn.focus();
  }

  function closeConfirmModal() {
    document.getElementById("confirm-modal").classList.add("hidden");
    pendingConfirmAction = null;
  }

  /* ==================== CHART HOVER TOOLTIP ==================== */
  function showChartTooltip(target, clientX, clientY) {
    const tooltip = document.getElementById("chart-tooltip");
    if (!tooltip) return;

    const title = target.getAttribute("data-tooltip") || "";
    const sub = target.getAttribute("data-tooltip-sub") || "";
    tooltip.innerHTML = "";

    const titleSpan = document.createElement("span");
    titleSpan.textContent = title;
    tooltip.appendChild(titleSpan);

    if (sub) {
      const subSpan = document.createElement("span");
      subSpan.className = "chart-tooltip-sub";
      const parts = sub.split(" | ");

      parts.forEach((part, idx) => {
        if (idx > 0) {
          const sep = document.createElement("span");
          sep.className = "tooltip-sep";
          sep.textContent = " | ";
          subSpan.appendChild(sep);
        }
        const seg = document.createElement("span");
        if (part.indexOf("ចំណាយ") !== -1) {
          seg.className = "tooltip-expense";
        } else if (part.indexOf("ចំណូល") !== -1) {
          seg.className = "tooltip-income";
        }
        seg.textContent = part;
        subSpan.appendChild(seg);
      });

      tooltip.appendChild(subSpan);
    }

    tooltip.style.left = `${clientX}px`;
    tooltip.style.top = `${clientY}px`;
    tooltip.classList.remove("hidden");
  }

  function hideChartTooltip() {
    const tooltip = document.getElementById("chart-tooltip");
    if (tooltip) tooltip.classList.add("hidden");
  }

  function updateDonutCenterFromTarget(target) {
    const labelEl = document.getElementById("donut-center-label");
    const valEl = document.getElementById("donut-center-value");
    const pctEl = document.getElementById("donut-center-pct");
    if (!labelEl || !valEl || !pctEl) return;

    if (target) {
      const lbl = target.getAttribute("data-donut-label") || "";
      const val = target.getAttribute("data-donut-value") || "";
      const pct = target.getAttribute("data-donut-pct") || "";
      const color = target.getAttribute("data-donut-color") || "#0f2421";
      labelEl.textContent = lbl.length > 14 ? lbl.slice(0, 13) + "…" : lbl;
      valEl.textContent = val;
      pctEl.textContent = pct;
      pctEl.setAttribute("fill", color);
    } else {
      labelEl.textContent = labelEl.getAttribute("data-default") || "សរុប";
      valEl.textContent = valEl.getAttribute("data-default") || "$0.00";
      pctEl.textContent = "";
    }
  }

  function updateTrendPillFromTarget(target) {
    const pill = document.getElementById("trend-active-pill");
    const rect = document.getElementById("trend-active-rect");
    const text = document.getElementById("trend-active-text");
    const crosshair = document.getElementById("trend-crosshair");
    const hoverDot = document.getElementById("trend-hover-dot");
    const legMonth = document.getElementById("trend-legend-month");
    const legExp = document.getElementById("trend-legend-expense");
    if (!pill || !rect || !text) return;

    if (target) {
      const px = target.getAttribute("data-trend-px");
      const py = target.getAttribute("data-trend-py");
      if (crosshair && px) {
        crosshair.setAttribute("x1", px);
        crosshair.setAttribute("x2", px);
      }
      if (hoverDot && px && py) {
        hoverDot.setAttribute("cx", px);
        hoverDot.setAttribute("cy", py);
      }
      rect.setAttribute("x", target.getAttribute("data-trend-x"));
      rect.setAttribute("y", target.getAttribute("data-trend-y"));
      text.setAttribute("x", target.getAttribute("data-trend-tx"));
      text.setAttribute("y", target.getAttribute("data-trend-ty"));
      text.textContent = target.getAttribute("data-trend-expense") || "";
      if (legMonth)
        legMonth.textContent = target.getAttribute("data-trend-month") || "";
      if (legExp)
        legExp.textContent = target.getAttribute("data-trend-expense") || "";
    } else {
      if (crosshair) {
        const defX = crosshair.getAttribute("data-default-x");
        crosshair.setAttribute("x1", defX);
        crosshair.setAttribute("x2", defX);
      }
      if (hoverDot) {
        hoverDot.setAttribute("cx", hoverDot.getAttribute("data-default-cx"));
        hoverDot.setAttribute("cy", hoverDot.getAttribute("data-default-cy"));
      }
      rect.setAttribute("x", pill.getAttribute("data-default-x"));
      rect.setAttribute("y", pill.getAttribute("data-default-y"));
      text.setAttribute("x", pill.getAttribute("data-default-tx"));
      text.setAttribute("y", pill.getAttribute("data-default-ty"));
      text.textContent = pill.getAttribute("data-default-val") || "";
      if (legMonth)
        legMonth.textContent = legMonth.getAttribute("data-default") || "";
      if (legExp)
        legExp.textContent = legExp.getAttribute("data-default") || "";
    }
  }

  /* ==================== LIVE TOPBAR CLOCK ==================== */
  const KHMER_WEEKDAYS = [
    "ថ្ងៃអាទិត្យ",
    "ថ្ងៃចន្ទ",
    "ថ្ងៃអង្គារ",
    "ថ្ងៃពុធ",
    "ថ្ងៃព្រហស្បតិ៍",
    "ថ្ងៃសុក្រ",
    "ថ្ងៃសៅរ៍",
  ];
  const KHMER_MONTHS = [
    "មករា",
    "កុម្ភៈ",
    "មីនា",
    "មេសា",
    "ឧសភា",
    "មិថុនា",
    "កក្កដា",
    "សីហា",
    "កញ្ញា",
    "តុលា",
    "វិច្ឆិកា",
    "ធ្នូ",
  ];

  function updateTopbarClock() {
    const clockEl = document.getElementById("topbar-clock");
    if (!clockEl) return;

    const now = new Date();
    const dayName = KHMER_WEEKDAYS[now.getDay()];
    const dayNum = String(now.getDate()).padStart(2, "0");
    const monthName = KHMER_MONTHS[now.getMonth()];
    const year = now.getFullYear();
    const timeStr = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    clockEl.textContent = `${dayName} ទី ${dayNum} ខែ${monthName} ឆ្នាំ ${year} • ${timeStr}`;
  }

  /* ==================== SIDEBAR & NAVIGATION ==================== */
  function setMobileSidebarOpen(open) {
    const sidebar = document.getElementById("app-sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const menuBtn = document.getElementById("mobile-menu-btn");

    if (sidebar) sidebar.classList.toggle("open", open);
    if (backdrop) backdrop.classList.toggle("hidden", !open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
  }

  function switchView(viewName) {
    const validViews = [
      "overview",
      "transactions",
      "reports",
      "categories",
      "profile",
    ];
    const target = validViews.includes(viewName) ? viewName : "overview";
    appState.activeView = target;

    document.querySelectorAll(".view-section").forEach((section) => {
      section.classList.toggle("active", section.id === `view-${target}`);
    });

    document.querySelectorAll(".nav-link").forEach((btn) => {
      const isActive = btn.dataset.view === target;
      btn.classList.toggle("active", isActive);
      if (isActive) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    setMobileSidebarOpen(false);
    renderAll();

    // រំកិលទំព័រទៅខាងលើបំផុត (Top = 0) រាល់ពេលប្តូរទំព័រថ្មី
    window.scrollTo(0, 0);
  }

  /* ==================== RENDER PIPELINE ==================== */
  // ធ្វើបច្ចុប្បន្នភាពបញ្ជីប្រភេទក្នុង Dropdown ឱ្យត្រូវតាមប្រភេទ ចំណូល / ចំណាយ / ទាំងអស់
  function syncAllCategoryDropdowns() {
    const ovTypeEl = document.getElementById("ov-filter-type");
    const txTypeEl = document.getElementById("tx-filter-type");
    const ovType = ovTypeEl ? ovTypeEl.value : "all";
    const txType = txTypeEl ? txTypeEl.value : "all";

    UI.populateCategorySelect(
      document.getElementById("ov-filter-category"),
      appState.categories,
      {
        type: ovType,
        includeAll: true,
      },
    );
    UI.populateCategorySelect(
      document.getElementById("tx-filter-category"),
      appState.categories,
      {
        type: txType,
        includeAll: true,
      },
    );
  }

  function getOverviewFilteredTransactions() {
    const filters = {
      search: document.getElementById("ov-search").value,
      type: document.getElementById("ov-filter-type").value,
      category: document.getElementById("ov-filter-category").value,
      exactDate: document.getElementById("ov-filter-date").value,
    };
    const filtered = filterTransactions(appState.transactions, filters);
    return sortTransactions(filtered, "date-desc");
  }

  function getTransactionsViewFilteredSorted() {
    const filters = {
      search: document.getElementById("tx-search").value,
      type: document.getElementById("tx-filter-type").value,
      category: document.getElementById("tx-filter-category").value,
      dateFrom: document.getElementById("tx-date-from").value,
      dateTo: document.getElementById("tx-date-to").value,
    };
    const sortBy = document.getElementById("tx-sort-by").value;
    const filtered = filterTransactions(appState.transactions, filters);
    return sortTransactions(filtered, sortBy);
  }

  function renderAll() {
    I18n.applyStaticTranslations();
    syncAllCategoryDropdowns();
    UI.updateUserChrome(appState);
    UI.renderBudgetIndicators(appState);
    updateTopbarClock();

    if (appState.activeView === "overview") {
      UI.renderOverview(appState, getOverviewFilteredTransactions());
    } else if (appState.activeView === "transactions") {
      UI.renderTransactionsView(appState, getTransactionsViewFilteredSorted());
    } else if (appState.activeView === "reports") {
      UI.renderReportsView(appState, appState.reportMonth);
    } else if (appState.activeView === "categories") {
      UI.renderCategoriesView(appState);
    } else if (appState.activeView === "profile") {
      UI.renderProfileView(appState);
    }
  }

  /* ==================== CRUD ACTIONS (បង្កើត / កែប្រែ / លុប) ==================== */
  // Create: បង្កើតប្រតិបត្តិការថ្មី រួចបញ្ចូលទៅក្នុង Array តាម push() និងរក្សាទុកក្នុង localStorage
  function createTransaction(sanitizedData) {
    const newTx = {
      id: generateNextTransactionId(appState.transactions),
      type: sanitizedData.type,
      description: sanitizedData.description,
      category: sanitizedData.category,
      amount: sanitizedData.amount,
      date: sanitizedData.date,
      note: sanitizedData.note,
      referenceCode: sanitizedData.referenceCode,
    };
    appState.transactions.push(newTx);
    appState.overviewPage = 1;
    appState.txPage = 1;
    appState.budgetBannerDismissed = false;
    saveTransactions(appState.transactions);
    renderAll();
    UI.showToast(`បានរក្សាទុក៖ ${newTx.description} (${newTx.id})`, "success");
  }

  // Update: រកទីតាំងប្រតិបត្តិការតាម findIndex() ដើម្បីកែប្រែទិន្នន័យ
  function updateTransaction(txId, sanitizedData) {
    const index = appState.transactions.findIndex((tx) => tx.id === txId);
    if (index === -1) {
      UI.showToast("រកមិនឃើញប្រតិបត្តិការទេ។", "error");
      return false;
    }
    appState.transactions[index] = {
      ...appState.transactions[index],
      type: sanitizedData.type,
      description: sanitizedData.description,
      category: sanitizedData.category,
      amount: sanitizedData.amount,
      date: sanitizedData.date,
      note: sanitizedData.note,
      referenceCode: sanitizedData.referenceCode,
    };
    saveTransactions(appState.transactions);
    renderAll();
    UI.showToast(`បានកែប្រែប្រតិបត្តិការ ${txId}។`, "success");
    return true;
  }

  // Delete: បង្ហាញ Popup បញ្ជាក់ជាមុន រួចដកទិន្នន័យចេញពី Array តាម filter()
  function deleteTransaction(txId) {
    const target = appState.transactions.find((tx) => tx.id === txId);
    if (!target) return;

    openConfirmModal({
      title: "បញ្ជាក់ការលុបប្រតិបត្តិការ",
      message: `តើអ្នកប្រាកដជាចង់លុប "${target.description}" (${target.id}) មែនទេ?`,
      confirmLabel: "បាទ/ចាស លុប",
      onConfirm: () => {
        appState.transactions = appState.transactions.filter(
          (tx) => tx.id !== txId,
        );
        saveTransactions(appState.transactions);
        renderAll();
        UI.showToast(`បានលុប ${target.id}។`, "error");
      },
    });
  }

  /* ==================== FORM ERROR HELPERS ==================== */
  function clearFormErrors(prefix) {
    document
      .querySelectorAll(`[id^="${prefix}-"][id$="-error"]`)
      .forEach((el) => {
        el.textContent = "";
      });
    document
      .querySelectorAll(`[id^="${prefix}-"].input-invalid`)
      .forEach((el) => {
        el.classList.remove("input-invalid");
      });
  }

  function displayFieldErrors(prefix, errors) {
    Object.keys(errors).forEach((field) => {
      const errorEl = document.getElementById(`${prefix}-${field}-error`);
      const inputEl = document.getElementById(`${prefix}-${field}`);
      if (errorEl) errorEl.textContent = errors[field];
      if (inputEl) inputEl.classList.add("input-invalid");
    });
  }

  /* ==================== ADD / EDIT MODAL ==================== */
  function setModalType(type, selectedCategory) {
    document.getElementById("modal-type").value = type;
    document.querySelectorAll("[data-modal-type]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.modalType === type);
    });
    const catSelect = document.getElementById("modal-category");
    UI.populateCategorySelect(catSelect, appState.categories, { type });
    if (selectedCategory) {
      const exists = Array.from(catSelect.options).some(
        (opt) => opt.value === selectedCategory,
      );
      if (!exists) {
        const opt = document.createElement("option");
        opt.value = selectedCategory;
        opt.textContent = I18n.getCategoryDisplayName(selectedCategory);
        catSelect.appendChild(opt);
      }
      catSelect.value = selectedCategory;
    }
  }

  function openTransactionModal(txToEdit) {
    clearFormErrors("modal");
    const modal = document.getElementById("transaction-modal");
    const titleEl = document.getElementById("modal-title");
    const saveBtn = document.getElementById("save-modal-btn");
    const amountInput = document.getElementById("modal-amount");
    const amountLabel = document.querySelector('label[for="modal-amount"]');
    const currency = appState.profile.currency || "$";

    if (amountLabel) {
      amountLabel.innerHTML = `ចំនួនទឹកប្រាក់ (${currency}) <span class="required">*</span>`;
    }
    if (currency === "៛") {
      amountInput.step = "100";
      amountInput.min = "1";
      amountInput.placeholder = "0";
    } else {
      amountInput.step = "0.01";
      amountInput.min = "0.01";
      amountInput.placeholder = "0.00";
    }

    if (txToEdit) {
      titleEl.textContent = `កែប្រែប្រតិបត្តិការ (${txToEdit.id})`;
      saveBtn.textContent = "កែប្រែ";
      document.getElementById("modal-tx-id").value = txToEdit.id;
      amountInput.value = toDisplayAmount(txToEdit.amount, currency);
      document.getElementById("modal-date").value = txToEdit.date;
      document.getElementById("modal-description").value = txToEdit.description;
      document.getElementById("modal-ref").value = txToEdit.referenceCode || "";
      document.getElementById("modal-note").value = txToEdit.note || "";
      setModalType(txToEdit.type, txToEdit.category);
    } else {
      titleEl.textContent = "បន្ថែមប្រតិបត្តិការ";
      saveBtn.textContent = "រក្សាទុក";
      document.getElementById("modal-tx-form").reset();
      document.getElementById("modal-tx-id").value = "";
      document.getElementById("modal-date").value = getTodayISO();
      setModalType("expense");
    }

    modal.classList.remove("hidden");
    amountInput.focus();
  }

  function closeTransactionModal() {
    document.getElementById("transaction-modal").classList.add("hidden");
  }

  function handleModalSubmit(event) {
    event.preventDefault();
    clearFormErrors("modal");

    try {
      const editId = document.getElementById("modal-tx-id").value;
      const payload = {
        type: document.getElementById("modal-type").value,
        amount: document.getElementById("modal-amount").value,
        description: document.getElementById("modal-description").value,
        category: document.getElementById("modal-category").value,
        date: document.getElementById("modal-date").value,
        referenceCode: document.getElementById("modal-ref").value,
        note: document.getElementById("modal-note").value,
      };

      const validation = validateTransactionInput(payload);
      if (!validation.isValid) {
        const mappedErrors = {
          amount: validation.errors.amount || "",
          description: validation.errors.description || "",
          category: validation.errors.category || "",
          date: validation.errors.date || "",
          ref: validation.errors.referenceCode || "",
        };
        Object.keys(mappedErrors).forEach((k) => {
          if (!mappedErrors[k]) delete mappedErrors[k];
        });
        displayFieldErrors("modal", mappedErrors);
        return;
      }

      const currency = appState.profile.currency || "$";
      validation.sanitized.amount = toBaseUsd(
        validation.sanitized.amount,
        currency,
      );

      if (editId) {
        updateTransaction(editId, validation.sanitized);
      } else {
        createTransaction(validation.sanitized);
      }
      closeTransactionModal();
    } catch (err) {
      console.error("Modal submit error:", err);
      UI.showToast("មានបញ្ហាក្នុងការរក្សាទុក។", "error");
    }
  }

  /* ==================== CATEGORIES & PROFILE ==================== */
  function openCategoryModal() {
    clearFormErrors("cat");
    document.getElementById("category-form").reset();
    document.getElementById("cat-color").value = "#0c6b63";
    document.getElementById("category-modal").classList.remove("hidden");
    document.getElementById("cat-name").focus();
  }

  function closeCategoryModal() {
    document.getElementById("category-modal").classList.add("hidden");
  }

  function handleCategorySubmit(event) {
    event.preventDefault();
    clearFormErrors("cat");

    const name = document.getElementById("cat-name").value;
    const type = document.getElementById("cat-type").value;
    const color = document.getElementById("cat-color").value;

    const validation = validateCategoryInput(name, type, appState.categories);
    if (!validation.isValid) {
      displayFieldErrors("cat", { name: validation.error });
      return;
    }

    const newCat = {
      id: `cat-${Date.now()}`,
      name: validation.name,
      type,
      color,
      isDefault: false,
    };

    appState.categories.push(newCat);
    saveCategories(appState.categories);
    closeCategoryModal();
    renderAll();
    UI.showToast(`បានបន្ថែមប្រភេទ "${newCat.name}"។`, "success");
  }

  function deleteCategory(catId) {
    const target = appState.categories.find((c) => c.id === catId);
    if (!target || target.isDefault) return;

    openConfirmModal({
      title: "បញ្ជាក់ការលុបប្រភេទ",
      message: `តើអ្នកប្រាកដជាចង់លុបប្រភេទ "${target.name}" មែនទេ?`,
      confirmLabel: "បាទ/ចាស លុប",
      onConfirm: () => {
        appState.categories = appState.categories.filter((c) => c.id !== catId);
        saveCategories(appState.categories);
        renderAll();
        UI.showToast(`បានលុបប្រភេទ "${target.name}"។`, "error");
      },
    });
  }

  function handleProfileSubmit(event) {
    event.preventDefault();
    clearFormErrors("prof");

    const payload = {
      name: document.getElementById("prof-name").value,
      email: document.getElementById("prof-email").value,
      phone: document.getElementById("prof-phone").value,
      monthlyBudgetLimit: document.getElementById("prof-budget").value,
      currency: document.getElementById("prof-currency").value,
    };

    const validation = validateProfileInput(payload);
    if (!validation.isValid) {
      const mapped = {
        name: validation.errors.name || "",
        email: validation.errors.email || "",
        phone: validation.errors.phone || "",
        budget: validation.errors.monthlyBudgetLimit || "",
      };
      Object.keys(mapped).forEach((k) => {
        if (!mapped[k]) delete mapped[k];
      });
      displayFieldErrors("prof", mapped);
      UI.showToast("សូមពិនិត្យព័ត៌មានគណនីដែលមិនត្រឹមត្រូវ។", "error");
      return;
    }

    const baseBudgetUsd = toBaseUsd(
      validation.sanitized.monthlyBudgetLimit,
      validation.sanitized.currency,
    );

    appState.profile = {
      ...validation.sanitized,
      monthlyBudgetLimit: baseBudgetUsd,
      updatedAt: new Date().toISOString(),
    };
    appState.budgetBannerDismissed = false;
    saveProfile(appState.profile);
    renderAll();
    UI.showToast("បានរក្សាទុកព័ត៌មានគណនី និងថវិកាប្រចាំខែ។", "success");
  }

  /* ==================== INITIALIZATION & EVENTS ==================== */
  function bindEvents() {
    document.querySelectorAll(".nav-link").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.querySelectorAll("[data-goto-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.gotoView));
    });

    document
      .getElementById("adjust-budget-shortcut")
      .addEventListener("click", () => {
        switchView("profile");
      });

    document
      .getElementById("dismiss-budget-banner")
      .addEventListener("click", () => {
        appState.budgetBannerDismissed = true;
        UI.renderBudgetIndicators(appState);
      });

    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      const sidebar = document.getElementById("app-sidebar");
      setMobileSidebarOpen(!sidebar.classList.contains("open"));
    });

    document
      .getElementById("sidebar-backdrop")
      .addEventListener("click", () => {
        setMobileSidebarOpen(false);
      });

    // Trend Chart Range Toggle (6M / 12M)
    document.querySelectorAll("[data-trend-range]").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.trendMonths = Number(btn.dataset.trendRange) || 6;
        document.querySelectorAll("[data-trend-range]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        renderAll();
      });
    });

    // Modal Triggers
    document
      .getElementById("open-add-modal-btn")
      .addEventListener("click", () => openTransactionModal(null));
    document
      .getElementById("overview-add-btn")
      .addEventListener("click", () => openTransactionModal(null));
    document
      .getElementById("tx-add-btn")
      .addEventListener("click", () => openTransactionModal(null));
    document
      .getElementById("close-modal-btn")
      .addEventListener("click", closeTransactionModal);
    document
      .getElementById("cancel-modal-btn")
      .addEventListener("click", closeTransactionModal);

    document
      .getElementById("transaction-modal")
      .addEventListener("click", (e) => {
        if (e.target.id === "transaction-modal") closeTransactionModal();
      });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (
          !document.getElementById("confirm-modal").classList.contains("hidden")
        ) {
          closeConfirmModal();
        } else if (
          !document
            .getElementById("category-modal")
            .classList.contains("hidden")
        ) {
          closeCategoryModal();
        } else if (
          !document
            .getElementById("transaction-modal")
            .classList.contains("hidden")
        ) {
          closeTransactionModal();
        }
      }
    });

    // Category Modal Events
    document
      .getElementById("open-cat-modal-btn")
      .addEventListener("click", openCategoryModal);
    document
      .getElementById("close-cat-modal-btn")
      .addEventListener("click", closeCategoryModal);
    document
      .getElementById("cancel-cat-modal-btn")
      .addEventListener("click", closeCategoryModal);
    document.getElementById("category-modal").addEventListener("click", (e) => {
      if (e.target.id === "category-modal") closeCategoryModal();
    });

    // Custom Confirm Modal Events
    document
      .getElementById("confirm-cancel-btn")
      .addEventListener("click", closeConfirmModal);
    document.getElementById("confirm-modal").addEventListener("click", (e) => {
      if (e.target.id === "confirm-modal") closeConfirmModal();
    });
    document.getElementById("confirm-ok-btn").addEventListener("click", () => {
      const actionFn = pendingConfirmAction;
      closeConfirmModal();
      if (actionFn) actionFn();
    });

    // Delegated Hover Tooltips & Dynamic Chart Value Updates
    document
      .getElementById("main-content")
      .addEventListener("mouseover", (e) => {
        const target = e.target.closest("[data-tooltip]");
        if (target) {
          showChartTooltip(target, e.clientX, e.clientY);
        }
        const donutTarget = e.target.closest("[data-donut-label]");
        if (donutTarget) {
          updateDonutCenterFromTarget(donutTarget);
        }
        const trendTarget = e.target.closest("[data-trend-expense]");
        if (trendTarget) {
          updateTrendPillFromTarget(trendTarget);
        }
      });

    document
      .getElementById("main-content")
      .addEventListener("mousemove", (e) => {
        const target = e.target.closest("[data-tooltip]");
        if (target) {
          showChartTooltip(target, e.clientX, e.clientY);
        } else {
          hideChartTooltip();
        }
      });

    document
      .getElementById("main-content")
      .addEventListener("mouseout", (e) => {
        const target = e.target.closest("[data-tooltip]");
        if (
          target &&
          (!e.relatedTarget || !e.relatedTarget.closest("[data-tooltip]"))
        ) {
          hideChartTooltip();
        }
        const donutTarget = e.target.closest("[data-donut-label]");
        if (
          donutTarget &&
          (!e.relatedTarget || !e.relatedTarget.closest("[data-donut-label]"))
        ) {
          updateDonutCenterFromTarget(null);
        }
        const trendTarget = e.target.closest("[data-trend-expense]");
        if (
          trendTarget &&
          (!e.relatedTarget || !e.relatedTarget.closest("[data-trend-expense]"))
        ) {
          updateTrendPillFromTarget(null);
        }
      });

    // Modal Toggle & Form
    document.querySelectorAll("[data-modal-type]").forEach((btn) => {
      btn.addEventListener("click", () => setModalType(btn.dataset.modalType));
    });
    document
      .getElementById("modal-tx-form")
      .addEventListener("submit", handleModalSubmit);

    // Delegated Row Actions & Pagination Clicks
    document.getElementById("main-content").addEventListener("click", (e) => {
      const pageBtn = e.target.closest("[data-page-scope]");
      if (pageBtn && !pageBtn.disabled) {
        const scope = pageBtn.dataset.pageScope;
        const targetPage = Number(pageBtn.dataset.page) || 1;
        if (scope === "overview") {
          appState.overviewPage = targetPage;
          UI.renderOverview(appState, getOverviewFilteredTransactions());
        } else if (scope === "transactions") {
          appState.txPage = targetPage;
          UI.renderTransactionsView(
            appState,
            getTransactionsViewFilteredSorted(),
          );
        }
        return;
      }

      const actionBtn = e.target.closest("[data-action]");
      if (!actionBtn) return;

      const action = actionBtn.dataset.action;
      const id = actionBtn.dataset.id;

      if (action === "edit-tx") {
        const tx = appState.transactions.find((item) => item.id === id);
        if (tx) openTransactionModal(tx);
      } else if (action === "delete-tx") {
        deleteTransaction(id);
      } else if (action === "delete-cat") {
        deleteCategory(id);
      }
    });

    // Overview Filters (reset overviewPage to 1)
    [
      "ov-search",
      "ov-filter-type",
      "ov-filter-category",
      "ov-filter-date",
    ].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener(id === "ov-search" ? "input" : "change", () => {
        if (id === "ov-filter-type") {
          syncAllCategoryDropdowns();
        }
        appState.overviewPage = 1;
        UI.renderOverview(appState, getOverviewFilteredTransactions());
      });
    });

    document
      .getElementById("ov-reset-filters")
      .addEventListener("click", () => {
        document.getElementById("ov-search").value = "";
        document.getElementById("ov-filter-type").value = "all";
        syncAllCategoryDropdowns();
        document.getElementById("ov-filter-category").value = "all";
        document.getElementById("ov-filter-date").value = "";
        appState.overviewPage = 1;
        UI.renderOverview(appState, getOverviewFilteredTransactions());
      });

    // Transactions View Filters, Sort & Page Size (reset txPage to 1)
    [
      "tx-search",
      "tx-filter-type",
      "tx-filter-category",
      "tx-date-from",
      "tx-date-to",
      "tx-sort-by",
    ].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener(id === "tx-search" ? "input" : "change", () => {
        if (id === "tx-filter-type") {
          syncAllCategoryDropdowns();
        }
        appState.txPage = 1;
        UI.renderTransactionsView(
          appState,
          getTransactionsViewFilteredSorted(),
        );
      });
    });

    document.getElementById("tx-page-size").addEventListener("change", (e) => {
      appState.txPageSize = Number(e.target.value) || 10;
      appState.txPage = 1;
      UI.renderTransactionsView(appState, getTransactionsViewFilteredSorted());
    });

    document
      .getElementById("tx-reset-filters")
      .addEventListener("click", () => {
        document.getElementById("tx-search").value = "";
        document.getElementById("tx-filter-type").value = "all";
        syncAllCategoryDropdowns();
        document.getElementById("tx-filter-category").value = "all";
        document.getElementById("tx-date-from").value = "";
        document.getElementById("tx-date-to").value = "";
        document.getElementById("tx-sort-by").value = "date-desc";
        appState.txPage = 1;
        UI.renderTransactionsView(
          appState,
          getTransactionsViewFilteredSorted(),
        );
      });

    // Reports Month Filter & Daily Mode Toggle
    document
      .getElementById("report-month-filter")
      .addEventListener("change", (e) => {
        appState.reportMonth = e.target.value;
        UI.renderReportsView(appState, appState.reportMonth);
      });

    document.querySelectorAll("[data-daily-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.dailyReportMode = btn.dataset.dailyMode || "week";
        document.querySelectorAll("[data-daily-mode]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        UI.renderReportsView(appState, appState.reportMonth);
      });
    });

    // Categories Filter Tabs
    document.querySelectorAll("[data-cat-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.categoryFilter = btn.dataset.catFilter || "all";
        document.querySelectorAll("[data-cat-filter]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        UI.renderCategoriesView(appState);
      });
    });

    // Categories & Profile Forms
    document
      .getElementById("category-form")
      .addEventListener("submit", handleCategorySubmit);
    document
      .getElementById("profile-form")
      .addEventListener("submit", handleProfileSubmit);

    // Live convert the Monthly Budget input when user toggles $ <-> ៛ in Profile
    document.getElementById("prof-currency").addEventListener("change", (e) => {
      const nextCurrency = e.target.value;
      const prevCurrency = e.target.dataset.prevCurrency || "$";
      if (nextCurrency === prevCurrency) return;

      const budgetInput = document.getElementById("prof-budget");
      const currentVal = Number(budgetInput.value);
      if (Number.isFinite(currentVal) && currentVal > 0) {
        const asUsd = toBaseUsd(currentVal, prevCurrency);
        budgetInput.value = toDisplayAmount(asUsd, nextCurrency);
      }
      e.target.dataset.prevCurrency = nextCurrency;
    });

    // Sample Data Reset & Clear
    document
      .getElementById("profile-reset-sample-btn")
      .addEventListener("click", () => {
        openConfirmModal({
          title: "ស្តារទិន្នន័យគំរូ",
          message: "តើអ្នកប្រាកដជាចង់ស្តារទិន្នន័យគំរូដើមឡើងវិញមែនទេ?",
          confirmLabel: "បាទ/ចាស ស្តារឡើងវិញ",
          onConfirm: () => {
            const { DEFAULT_CATEGORIES, DEFAULT_PROFILE, SAMPLE_TRANSACTIONS } =
              global.ExpenseData;
            appState.transactions = JSON.parse(
              JSON.stringify(SAMPLE_TRANSACTIONS),
            );
            appState.categories = JSON.parse(
              JSON.stringify(DEFAULT_CATEGORIES),
            );
            appState.profile = JSON.parse(JSON.stringify(DEFAULT_PROFILE));
            appState.overviewPage = 1;
            appState.txPage = 1;
            saveTransactions(appState.transactions);
            saveCategories(appState.categories);
            saveProfile(appState.profile);
            renderAll();
            UI.showToast("បានស្តារទិន្នន័យគំរូឡើងវិញ។", "success");
          },
        });
      });

    document
      .getElementById("profile-clear-all-btn")
      .addEventListener("click", () => {
        openConfirmModal({
          title: "លុបទិន្នន័យទាំងអស់",
          message:
            "តើអ្នកប្រាកដជាចង់លុបប្រតិបត្តិការទាំងអស់មែនទេ? ទិន្នន័យមិនអាចត្រឡប់វិញបានទេ។",
          confirmLabel: "បាទ/ចាស លុបទាំងអស់",
          onConfirm: () => {
            appState.transactions = [];
            appState.overviewPage = 1;
            appState.txPage = 1;
            saveTransactions(appState.transactions);
            renderAll();
            UI.showToast("បានលុបប្រតិបត្តិការទាំងអស់។", "error");
          },
        });
      });
  }

  // អនុគមន៍ចាប់ផ្តើមដំណើរការកម្មវិធីពេលផ្ទុកទំព័រ HTML រួចរាល់
  function init() {
    I18n.setLang("km");

    const loaded = loadAllState();
    appState.transactions = loaded.transactions;
    appState.categories = loaded.categories;
    appState.profile = loaded.profile;

    bindEvents();
    renderAll();

    setInterval(updateTopbarClock, 1000);

    if (loaded.recoveredFromError) {
      UI.showToast(
        "បានស្តារទិន្នន័យ localStorage ឡើងវិញដោយស្វ័យប្រវត្តិ។",
        "warning",
      );
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
