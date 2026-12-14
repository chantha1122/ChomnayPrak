/**
 * i18n.js — ពាក្យបង្ហាញជាភាសាខ្មែរ (Khmer Labels)
 * ផ្ទុក Object សម្រាប់បកប្រែឈ្មោះប្រភេទ និងសារផ្សេងៗទៅជាភាសាខ្មែរ។
 */
(function (global) {
  "use strict";

  // ពាក្យសំខាន់ៗសម្រាប់ប៊ូតុង និងផ្ទាំងបង្ហាញ
  const KHMER_TEXT = {
    brandSubtitle: "កត់ត្រាចំណូល និងចំណាយ",
    navOverview: "ទំព័រដើម",
    navTransactions: "បញ្ជីចំណូល-ចំណាយ",
    navReports: "របាយការណ៍",
    navCategories: "ប្រភេទ",
    navProfile: "គណនី និងថវិកា",
    userRole: "គណនីផ្ទាល់ខ្លួន",
    typeExpense: "ចំណាយ",
    typeIncome: "ចំណូល",
    editBtn: "កែ",
    deleteBtn: "លុប",
    allTypesOpt: "ទាំងអស់",
    allCategoriesOpt: "គ្រប់ប្រភេទ",
    allMonthsOpt: "គ្រប់ខែទាំងអស់",
    builtInCat: "ប្រភេទស្តង់ដារ",
    removeCat: "លុបចេញ",
    emptyFiltered: "មិនមានកំណត់ត្រាត្រូវតាមការស្វែងរកទេ។",
  };

  const CATEGORY_KHMER_NAMES = {
    Salary: "ប្រាក់ខែ",
    Freelance: "ការងារក្រៅម៉ោង",
    Investments: "ការវិនិយោគ",
    Food: "ម្ហូបអាហារ",
    Housing: "លំនៅឋាន",
    Transport: "ការធ្វើដំណើរ",
    Utilities: "ទឹកភ្លើង និងអ៊ីនធឺណិត",
    Shopping: "ទិញទំនិញ",
    Health: "សុខភាព",
    Entertainment: "កម្សាន្ត",
  };

  function getLang() {
    return "km";
  }

  function setLang() {
    document.documentElement.lang = "km";
  }

  function t(key) {
    return KHMER_TEXT[key] || key;
  }

  function getCategoryDisplayName(name) {
    return CATEGORY_KHMER_NAMES[name] || name;
  }

  function applyStaticTranslations() {
    document.documentElement.lang = "km";
    document.title = "ChomnayPrak — កម្មវិធីកត់ត្រាចំណូលចំណាយ";
  }

  global.ExpenseI18n = {
    getLang,
    setLang,
    t,
    getCategoryDisplayName,
    applyStaticTranslations,
  };
})(window);
