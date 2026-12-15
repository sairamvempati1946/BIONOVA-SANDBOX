/**
 * Shared validation and date helpers for Inventory and Vendor forms.
 */
import { parseDateValue } from "./dateFormat";

export const getTodayIso = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/**
 * Strict Indian mobile validation: exactly 10 digits starting with 6-9.
 * A leading "+91"/"91" country code is accepted and removed, but a leading
 * trunk "0" (or any other extra digits / invalid leading digit) is rejected
 * rather than silently stripped.
 */
export const validateIndianMobile = (
  rawValue,
  { allowEmbeddedContact = false, required = false } = {}
) => {
  const value = String(rawValue || "").trim();
  if (!value) {
    return required
      ? { valid: false, message: "Phone number is required." }
      : { valid: true, message: "" };
  }

  if (!allowEmbeddedContact && /[^0-9+\s()-]/.test(value)) {
    return {
      valid: false,
      message: "Phone number must be 10 digits starting with 6, 7, 8, or 9."
    };
  }

  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  // NOTE: an 11-digit value starting with "0" is intentionally NOT repaired
  // here — leading-zero numbers are invalid and must be rejected.

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      valid: false,
      message: "Phone number must be 10 digits starting with 6, 7, 8, or 9."
    };
  }

  return { valid: true, message: "" };
};

/**
 * Government ID validation by document type (length + format).
 * - Aadhaar: exactly 12 digits, first digit 2-9 (UIDAI range, no leading 0/1)
 * - PAN:     5 letters + 4 digits + 1 letter
 * - Passport: 1 letter + 7 digits
 * - Driving License: state/RTO/year/serial pattern
 * - Other Govt ID: 5-20 alphanumeric (with - or / separators)
 */
export const validateGovtId = (idTypeRaw, rawValue, { required = true } = {}) => {
  const idType = String(idTypeRaw || "").trim().toUpperCase();
  const value = String(rawValue || "").trim();
  if (!value) {
    return required
      ? { valid: false, message: "Government ID Number is required." }
      : { valid: true, message: "" };
  }

  if (idType.includes("AADHAAR")) {
    const digits = value.replace(/[\s-]/g, "");
    if (!/^[2-9]\d{11}$/.test(digits)) {
      return {
        valid: false,
        message: "Aadhaar Number must be exactly 12 digits starting with 2-9."
      };
    }
    return { valid: true, message: "" };
  }

  if (idType.includes("PAN")) {
    if (!/^[A-Z]{5}\d{4}[A-Z]$/i.test(value)) {
      return {
        valid: false,
        message: "PAN Number must be in valid format (e.g., ABCDE1234F)."
      };
    }
    return { valid: true, message: "" };
  }

  if (idType.includes("PASSPORT")) {
    if (!/^[A-Z]\d{7}$/i.test(value.replace(/[\s-]/g, ""))) {
      return {
        valid: false,
        message: "Passport Number must be 1 letter followed by 7 digits (e.g., A1234567)."
      };
    }
    return { valid: true, message: "" };
  }

  if (idType.includes("DRIVING") || idType.includes("LICENSE") || idType.includes("LICENCE")) {
    const dlCheck = validateDrivingLicense(value, { required: true });
    if (!dlCheck.valid) {
      return {
        valid: false,
        message: "Driving License must be in valid format (e.g., TS09-2015-0048123)."
      };
    }
    return { valid: true, message: "" };
  }

  if (idType.includes("VOTER")) {
    if (!/^[A-Z]{3}\d{7}$/i.test(value.replace(/[\s-]/g, ""))) {
      return {
        valid: false,
        message: "Voter ID must be 3 letters followed by 7 digits (e.g., ABC1234567)."
      };
    }
    return { valid: true, message: "" };
  }

  if (idType) {
    if (!/^[A-Za-z0-9][A-Za-z0-9\-/]{4,19}$/.test(value)) {
      return {
        valid: false,
        message: "Government ID must be 5-20 alphanumeric characters."
      };
    }
    return { valid: true, message: "" };
  }

  // No document type selected: fail closed when an ID number is present or
  // the caller requires it (previously returned valid and let junk through).
  return required
    ? { valid: false, message: "Please select a Government ID Document Type." }
    : { valid: true, message: "" };
};

/**
 * Rejects timestamps that lie in the future (dispatch / weighbridge / log times).
 * Unparseable non-empty values are also rejected so garbage cannot be saved.
 */
export const validateNotFutureDateTime = (rawValue, label = "Date/Time") => {
  const value = String(rawValue || "").trim();
  if (!value) return { valid: true, message: "" };

  // Parse in the user's local frame (ISO, DD-MM-YYYY, DD-MM-YYYY hh:mm AM/PM)
  // and allow a 5-minute buffer so a valid "current" timestamp never trips
  // the future check due to clock skew (server compares in Asia/Kolkata).
  const parsed = parseDateValue(value) || new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value) ? value.replace(" ", "T") : value);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, message: `${label} is not a valid date/time (expected DD-MM-YYYY).` };
  }
  if (parsed.getTime() > Date.now() + 5 * 60 * 1000) {
    return {
      valid: false,
      message: `${label} cannot be a future date/time. Please select a date/time that is not after today.`
    };
  }
  return { valid: true, message: "" };
};

export const validateGstin = (rawValue, { required = true } = {}) => {
  const value = String(rawValue || "").trim().toUpperCase();
  if (!value) {
    return required
      ? { valid: false, message: "GSTIN is required." }
      : { valid: true, message: "" };
  }
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(value)) {
    return {
      valid: false,
      message: "Invalid GSTIN format (15 chars, e.g. 36AAACB1234F1Z5)."
    };
  }
  return { valid: true, message: "" };
};

export const validatePan = (rawValue, { required = false } = {}) => {
  const value = String(rawValue || "").trim().toUpperCase();
  if (!value) {
    return required
      ? { valid: false, message: "PAN Number is required." }
      : { valid: true, message: "" };
  }
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value)) {
    return {
      valid: false,
      message: "Invalid PAN format (10 chars, e.g. AAACB1234F)."
    };
  }
  return { valid: true, message: "" };
};

export const validateUdyam = (rawValue, { required = false } = {}) => {
  const value = String(rawValue || "").trim().toUpperCase();
  if (!value) {
    return required
      ? { valid: false, message: "Udyam Registration Number is required." }
      : { valid: true, message: "" };
  }
  if (!/^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/.test(value)) {
    return {
      valid: false,
      message: "Invalid Udyam format (e.g. UDYAM-TS-02-0004821)."
    };
  }
  return { valid: true, message: "" };
};

export const validateEmail = (rawValue, { required = false } = {}) => {
  const value = String(rawValue || "").trim();
  if (!value) {
    return required
      ? { valid: false, message: "Email address is required." }
      : { valid: true, message: "" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return {
      valid: false,
      message: "Please enter a valid email address (e.g. sales@vendor.com)."
    };
  }
  return { valid: true, message: "" };
};

export const validateVehiclePlate = (rawValue, { required = true } = {}) => {
  const value = String(rawValue || "").trim().toUpperCase();
  if (!value) {
    return required
      ? { valid: false, message: "Vehicle Registration No is required." }
      : { valid: true, message: "" };
  }
  const isRtoPlate = /^[A-Z]{2}[ -]?[0-9]{1,2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}$/.test(value);
  const isBhPlate = /^[0-9]{2}[ -]?BH[ -]?[0-9]{4}[ -]?[A-Z]{1,2}$/.test(value);
  if (!isRtoPlate && !isBhPlate) {
    return {
      valid: false,
      message: "Invalid Vehicle Registration No format (e.g. TS 08 UB 7712 or 22 BH 1234 AA)."
    };
  }
  return { valid: true, message: "" };
};

export const validatePersonName = (rawValue, { required = true, label = "Name" } = {}) => {
  const value = String(rawValue || "").trim();
  if (!value) {
    return required
      ? { valid: false, message: `${label} is required.` }
      : { valid: true, message: "" };
  }
  if (!/^[A-Za-z][A-Za-z .'-]{1,79}$/.test(value)) {
    return {
      valid: false,
      message: `${label} must contain only letters and spaces (min 2 characters).`
    };
  }
  return { valid: true, message: "" };
};

export const validateDrivingLicense = (rawValue, { required = false } = {}) => {
  const value = String(rawValue || "").trim().toUpperCase();
  if (!value) {
    return required
      ? { valid: false, message: "Driver License Number is required." }
      : { valid: true, message: "" };
  }
  if (!/^(?:DL[:\s-]*)?[A-Z]{2}[ -]?[0-9]{2}[ -]?(?:19|20)[0-9]{2}[ -]?[0-9]{6,7}$/.test(value)) {
    return {
      valid: false,
      message: "Invalid Driving License format (e.g. TS092015099812 or DL: TS092015099812)."
    };
  }
  return { valid: true, message: "" };
};

export const validateWeighbridgeSlip = (rawValue, { required = false } = {}) => {
  const value = String(rawValue || "").trim().toUpperCase();
  if (!value) {
    return required
      ? { valid: false, message: "Weighbridge Slip No is required." }
      : { valid: true, message: "" };
  }
  if (!/^(WBS|WB)-20[0-9]{2}-[0-9]{3,6}$/.test(value)) {
    return {
      valid: false,
      message: "Invalid Weighbridge Slip format (e.g. WBS-2026-0001)."
    };
  }
  return { valid: true, message: "" };
};

export const formatIndianVehiclePlate = (value) => {
  const raw = String(value || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!raw) return "";

  // Bharat (BH) series: 2 digits + BH + 4 digits + 1-2 letters (e.g., 22 BH 1234 AA)
  if (/^\d/.test(raw)) {
    let yr = "", bh = "", num = "", series = "", idx = 0;
    while (idx < raw.length && yr.length < 2) {
      if (/[0-9]/.test(raw[idx])) yr += raw[idx];
      idx++;
    }
    while (idx < raw.length && bh.length < 2) {
      if (/[A-Z]/.test(raw[idx])) bh += raw[idx];
      idx++;
    }
    while (idx < raw.length && num.length < 4) {
      if (/[0-9]/.test(raw[idx])) num += raw[idx];
      idx++;
    }
    while (idx < raw.length && series.length < 2) {
      if (/[A-Z]/.test(raw[idx])) series += raw[idx];
      idx++;
    }
    return [yr, bh, num, series].filter(Boolean).join(" ");
  }

  // Standard Indian state format: 2 letters + 1-2 digits + 0-3 letters + 1-4 digits
  let state = "", rto = "", series = "", num = "", idx = 0;
  while (idx < raw.length && state.length < 2) {
    if (/[A-Z]/.test(raw[idx])) state += raw[idx];
    idx++;
  }
  while (idx < raw.length && rto.length < 2) {
    if (/[0-9]/.test(raw[idx])) rto += raw[idx];
    idx++;
  }
  while (idx < raw.length && series.length < 3) {
    if (/[A-Z]/.test(raw[idx])) {
      series += raw[idx];
      idx++;
    } else {
      break;
    }
  }
  while (idx < raw.length && num.length < 4) {
    if (/[0-9]/.test(raw[idx])) num += raw[idx];
    idx++;
  }
  return [state, rto, series, num].filter(Boolean).join(" ");
};

export const isValidIndianVehiclePlate = (value) => {
  const clean = String(value || "").trim().toUpperCase();
  if (!clean) return false;
  return (
    /^[A-Z]{2}[\s-]?\d{1,2}(?:[\s-]?[A-Z]{1,3})?[\s-]?\d{1,4}$/.test(clean) ||
    /^\d{2}[\s-]?BH[\s-]?\d{4}[\s-]?[A-Z]{1,2}$/.test(clean)
  );
};
