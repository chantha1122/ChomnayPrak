/**
 * validators.js — ការត្រួតពិនិត្យទិន្នន័យបញ្ចូល (Form Validation & Regex)
 * បង្ហាញការប្រើ Regular Expressions (REGEX), Date Validation និង find() ការពារឈ្មោះប្រភេទជាន់គ្នា។
 */
(function (global) {
  "use strict";

  // ក្បួន Regular Expressions (Regex) សម្រាប់ត្រួតពិនិត្យទម្រង់ទិន្នន័យនីមួយៗ
  const REGEX = {
    POSITIVE_AMOUNT: /^\d+(\.\d{1,2})?$/, // លេខវិជ្ជមាន (អនុញ្ញាតទសភាគ ២ ខ្ទង់)
    DESCRIPTION: /^.{2,80}$/, // ការពិពណ៌នា ២ ដល់ ៨០ តួអក្សរ
    ISO_DATE: /^\d{4}-\d{2}-\d{2}$/, // ទម្រង់ថ្ងៃខែ YYYY-MM-DD
    REFERENCE_CODE: /^[A-Z]{2,5}-[A-Z0-9]{3,10}$/i, // លេខវិក្កយបត្រ ឧ. REF-120301
    EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, // អ៊ីមែលត្រឹមត្រូវ
    PHONE: /^\+?[0-9\s\-()]{8,18}$/, // លេខទូរស័ព្ទ ៨ ដល់ ១៨ ខ្ទង់
    CATEGORY_NAME: /^[a-zA-Z0-9\u1780-\u17FF\s&/\-()]{2,30}$/, // ឈ្មោះប្រភេទ (ខ្មែរ/អង់គ្លេស)
    FULL_NAME: /^[a-zA-Z\u1780-\u17FF\s.'\-()]{2,60}$/, // ឈ្មោះពេញ (ខ្មែរ/អង់គ្លេស)
  };

  // អនុគមន៍ជំនួយ៖ បម្លែងតម្លៃទទេ (null/undefined) ទៅជាអក្សរទទេ ""
  function cleanText(value) {
    if (value === undefined || value === null) return "";
    return String(value).trim();
  }

  // ផ្ទៀងផ្ទាត់ថាថ្ងៃខែពិតជាមានក្នុងប្រតិទិន (ឧ. មិនអនុញ្ញាត 2026-02-30)
  function isValidCalendarDate(dateStr) {
    if (!REGEX.ISO_DATE.test(dateStr)) {
      return false;
    }
    const parts = dateStr.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const dateObj = new Date(year, month - 1, day);
    return (
      dateObj.getFullYear() === year &&
      dateObj.getMonth() === month - 1 &&
      dateObj.getDate() === day
    );
  }

  // ត្រួតពិនិត្យទម្រង់បញ្ចូល/កែប្រែប្រតិបត្តិការ
  function validateTransactionInput(input) {
    const errors = {};

    const type = input.type === "income" ? "income" : "expense";
    const amountRaw = cleanText(input.amount);
    const amountNum = Number(amountRaw);
    const description = cleanText(input.description);
    const category = cleanText(input.category);
    const date = cleanText(input.date);
    const referenceCode = cleanText(input.referenceCode).toUpperCase();
    const note = cleanText(input.note);

    if (
      !amountRaw ||
      !REGEX.POSITIVE_AMOUNT.test(amountRaw) ||
      !Number.isFinite(amountNum) ||
      amountNum <= 0
    ) {
      errors.amount = "សូមបញ្ចូលចំនួនទឹកប្រាក់ត្រឹមត្រូវ (ធំជាង 0)។";
    }

    if (!description || !REGEX.DESCRIPTION.test(description)) {
      errors.description = "សូមសរសេរការពិពណ៌នាយ៉ាងតិច ២ តួអក្សរ។";
    }

    if (!category) {
      errors.category = "សូមជ្រើសរើសប្រភេទ។";
    }

    if (!isValidCalendarDate(date)) {
      errors.date = "សូមជ្រើសរើសថ្ងៃខែឱ្យបានត្រឹមត្រូវ។";
    }

    if (referenceCode !== "" && !REGEX.REFERENCE_CODE.test(referenceCode)) {
      errors.referenceCode = "ឧទាហរណ៍លេខវិក្កយបត្រ៖ REF-120301 ឬ INV-8841។";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      sanitized: {
        type,
        amount: Math.round(amountNum * 100) / 100,
        description,
        category,
        date,
        referenceCode,
        note,
      },
    };
  }

  // ត្រួតពិនិត្យឈ្មោះប្រភេទថ្មី និងការពារកុំឱ្យមានឈ្មោះស្ទួនដោយប្រើ find()
  function validateCategoryInput(name, type, existingCategories) {
    const cleanName = cleanText(name);

    if (!REGEX.CATEGORY_NAME.test(cleanName)) {
      return {
        isValid: false,
        error: "ឈ្មោះប្រភេទត្រូវមាន ២–៣០ តួអក្សរ។",
        name: cleanName,
      };
    }

    const duplicate = existingCategories.find(
      (cat) =>
        cat.name.toLowerCase() === cleanName.toLowerCase() && cat.type === type,
    );

    if (duplicate) {
      return {
        isValid: false,
        error: `ប្រភេទ "${cleanName}" មានរួចហើយ។`,
        name: cleanName,
      };
    }

    return { isValid: true, error: null, name: cleanName };
  }

  // ត្រួតពិនិត្យព័ត៌មានគណនី (ឈ្មោះ, អ៊ីមែល, ទូរស័ព្ទ និងថវិកាប្រចាំខែ)
  function validateProfileInput(input) {
    const errors = {};
    const name = cleanText(input.name);
    const email = cleanText(input.email);
    const phone = cleanText(input.phone);
    const budgetRaw = cleanText(input.monthlyBudgetLimit);
    const budgetNum = Number(budgetRaw);
    const currency = cleanText(input.currency) || "$";

    if (!REGEX.FULL_NAME.test(name)) {
      errors.name = "សូមបញ្ចូលឈ្មោះត្រឹមត្រូវ (២–៦០ តួអក្សរ)។";
    }

    if (!REGEX.EMAIL.test(email)) {
      errors.email = "សូមបញ្ចូលអ៊ីមែលត្រឹមត្រូវ (ឧ. user@domain.com)។";
    }

    if (!REGEX.PHONE.test(phone)) {
      errors.phone = "សូមបញ្ចូលលេខទូរស័ព្ទត្រឹមត្រូវ (៨–១៨ ខ្ទង់)។";
    }

    if (
      !budgetRaw ||
      !REGEX.POSITIVE_AMOUNT.test(budgetRaw) ||
      !Number.isFinite(budgetNum) ||
      budgetNum <= 0
    ) {
      errors.monthlyBudgetLimit = "កម្រិតថវិកាប្រចាំខែត្រូវតែជាលេខវិជ្ជមាន។";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      sanitized: {
        name,
        email,
        phone,
        monthlyBudgetLimit: Math.round(budgetNum * 100) / 100,
        currency,
      },
    };
  }

  global.ExpenseValidators = {
    REGEX,
    isValidCalendarDate,
    validateTransactionInput,
    validateCategoryInput,
    validateProfileInput,
  };
})(window);
