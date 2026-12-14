/**
 * storage.js — ការគ្រប់គ្រង JSON និង localStorage
 * បង្ហាញការប្រើ JSON.stringify(), JSON.parse(), localStorage និង try...catch ការពារ Error។
 */
(function (global) {
  "use strict";

  // ឈ្មោះ Key សម្រាប់រក្សាទុកទិន្នន័យក្នុង Browser localStorage
  const STORAGE_KEYS = {
    TRANSACTIONS: "ledgerflow_transactions_v1",
    CATEGORIES: "ledgerflow_categories_v1",
    PROFILE: "ledgerflow_profile_v1",
  };

  /**
   * បម្លែងអក្សរ JSON ទៅជា JavaScript Object/Array ដោយប្រើ try...catch ការពារករណីទិន្នន័យខូច។
   */
  function safeJsonParse(rawJson, fallbackValue) {
    try {
      if (typeof rawJson !== "string" || rawJson.trim() === "") {
        return { ok: false, data: fallbackValue, error: "Empty JSON input." };
      }
      const parsed = JSON.parse(rawJson);
      return { ok: true, data: parsed, error: null };
    } catch (err) {
      console.error("JSON parse error:", err);
      return {
        ok: false,
        data: fallbackValue,
        error: err.message || "Invalid JSON format.",
      };
    }
  }

  /**
   * បម្លែង JavaScript Value ទៅជាអក្សរ JSON តាម JSON.stringify() ហើយរក្សាទុកក្នុង localStorage។
   */
  function saveToStorage(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      return true;
    } catch (err) {
      console.error("localStorage write error:", err);
      return false;
    }
  }

  /**
   * ទាញទិន្នន័យពី localStorage។ បើបើកលើកដំបូង ឬទិន្នន័យខូច វានឹងប្រើទិន្នន័យគំរូដើមដោយស្វ័យប្រវត្តិ។
   */
  function loadFromStorage(key, defaultValue) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        const clonedDefault = JSON.parse(JSON.stringify(defaultValue));
        saveToStorage(key, clonedDefault);
        return { data: clonedDefault, recoveredFromError: false };
      }

      const result = safeJsonParse(raw, null);
      if (!result.ok || result.data === null) {
        const clonedDefault = JSON.parse(JSON.stringify(defaultValue));
        saveToStorage(key, clonedDefault);
        return { data: clonedDefault, recoveredFromError: true };
      }

      return { data: result.data, recoveredFromError: false };
    } catch (err) {
      console.error("localStorage read error:", err);
      return {
        data: JSON.parse(JSON.stringify(defaultValue)),
        recoveredFromError: true,
      };
    }
  }

  function loadAllState() {
    const { DEFAULT_CATEGORIES, DEFAULT_PROFILE, SAMPLE_TRANSACTIONS } =
      global.ExpenseData;
    const txRes = loadFromStorage(
      STORAGE_KEYS.TRANSACTIONS,
      SAMPLE_TRANSACTIONS,
    );
    const catRes = loadFromStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    const profRes = loadFromStorage(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);

    return {
      transactions: Array.isArray(txRes.data) ? txRes.data : [],
      categories: Array.isArray(catRes.data) ? catRes.data : [],
      profile:
        typeof profRes.data === "object" && profRes.data !== null
          ? profRes.data
          : DEFAULT_PROFILE,
      recoveredFromError:
        txRes.recoveredFromError ||
        catRes.recoveredFromError ||
        profRes.recoveredFromError,
    };
  }

  function saveTransactions(transactions) {
    return saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);
  }

  function saveCategories(categories) {
    return saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
  }

  function saveProfile(profile) {
    return saveToStorage(STORAGE_KEYS.PROFILE, profile);
  }

  global.ExpenseStorage = {
    STORAGE_KEYS,
    safeJsonParse,
    loadAllState,
    saveTransactions,
    saveCategories,
    saveProfile,
  };
})(window);
