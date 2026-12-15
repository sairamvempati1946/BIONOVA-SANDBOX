import React, { useState, useEffect, useRef } from "react";
import {
  FileText,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building,
  UserCheck,
  Calendar,
  Send,
  Eye,
  X,
  ArrowLeft,
  Save
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_REQUESTS,
  getStoredData,
  saveStoredData,
  fetchLiveVisitorData,
  apiCreateVisitorRequest
} from "./visitorData";
import { extractApiErrorMessage } from "../../../utils/api";
import { formatDateDDMMYYYY } from "../../../utils/dateFormat";
import TableActionMenu from "../../TableActionMenu.jsx";
import { fetchActivePlants, getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const getEmptyRequestForm = (plantLocation = "") => ({
  requesterName: "",
  organization: "",
  email: "",
  phone: "",
  visitorCategory: "",
  hostName: "",
  plantLocation,
  requestedDate: "",
  requestedTime: "",
  purpose: "",
  visitorCount: ""
});

const formatRequestedDateInput = (value, previousValue = "") => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length === 0) return "";
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  if ((day.length === 1 && Number(day) > 3) || (day.length === 2 && (Number(day) < 1 || Number(day) > 31))) return null;
  if (month.length === 1 && Number(month) > 1) return null;
  if (month.length === 2 && (Number(month) < 1 || Number(month) > 12)) return null;
  if (day.length === 2 && month.length === 2) {
    const maxDay = new Date(year.length === 4 ? Number(year) : 2000, Number(month), 0).getDate();
    if (Number(day) > maxDay) return null;
  }
  const formatted = digits.length <= 2
    ? day
    : digits.length <= 4
      ? `${day}-${month || digits.slice(2)}`
      : `${day}-${month}-${year}`;
  if (digits.length === 8 && !parseRequestedDate(formatted)) return null;
  return formatted || previousValue;
};

const formatRequestedTimeInput = (value) => {
  const candidate = value.toUpperCase();
  if (!/^[0-9: ]*[APM]*$/.test(candidate) || (candidate.match(/:/g) || []).length > 1) return null;
  if (!candidate.includes(":")) {
    if (candidate.length > 2 || (candidate.length === 2 && (Number(candidate) < 1 || Number(candidate) > 12))) return null;
    return candidate;
  }
  const [hour, rest] = candidate.split(":");
  if (!hour || hour.length > 2 || Number(hour) < 1 || Number(hour) > 12) return null;
  const minute = rest.match(/^\d{0,2}/)?.[0] || "";
  const suffix = rest.slice(minute.length);
  if (minute.length === 2 && Number(minute) > 59) return null;
  if (!/^(?: ?| ?A| ?AM| ?P| ?PM)$/.test(suffix) || (suffix.trim() && minute.length !== 2)) return null;
  return candidate;
};

const parseRequestedDate = (value) => {
  const match = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getFullYear() !== Number(year) || date.getMonth() !== Number(month) - 1 || date.getDate() !== Number(day)) return null;
  return `${year}-${month}-${day}`;
};

const displayRequestedDate = (value) => {
  if (!value) return "";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
};

const getLocalISODate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseRequestedTimeMinutes = (value) => {
  const match = value.trim().match(/^(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hours += 12;
  return hours * 60 + Number(match[2]);
};

const isValidEmail = (value) => {
  const email = value.trim();
  const [local = ""] = email.split("@");
  return /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email) &&
    !local.startsWith(".") && !local.endsWith(".") && !local.includes("..");
};

const isEmailInputPrefix = (value) => {
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~@-]*$/.test(value)) return false;
  const parts = value.split("@");
  if (parts.length > 2) return false;
  const local = parts[0];
  if (!local || local.startsWith(".") || local.includes("..")) return false;
  if (parts.length === 1) return true;
  const domain = parts[1];
  if (!/^[A-Za-z0-9.-]*$/.test(domain) || domain.startsWith(".") || domain.startsWith("-") || domain.includes("..")) return false;
  const labels = domain.split(".");
  return labels.every((label, index) => {
    const isTrailingEmptyLabel = index === labels.length - 1 && label === "";
    return isTrailingEmptyLabel || (label.length <= 63 && !label.startsWith("-"));
  });
};

const getVisitRequestErrors = (form) => {
  const errors = {};
  const name = form.requesterName.trim();
  const organization = form.organization.trim();
  if (!name) errors.requesterName = "Requester name is required.";
  else if (!/^[\p{L}\p{M} .'-]+$/u.test(name) || (name.match(/[\p{L}]/gu) || []).length < 2) errors.requesterName = "Enter a valid name using letters.";
  if (!organization) errors.organization = "Organization / Company is required.";
  else if (organization.length < 2 || !/^[\p{L}][\p{L}\p{M}0-9 .,'&()/-]*$/u.test(organization)) errors.organization = "Enter a valid organization name starting with a letter.";
  if (form.email && !isValidEmail(form.email)) errors.email = "Enter a valid email address (for example, name@example.com).";
  if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) errors.phone = "Enter 10 digits starting with 6, 7, 8, or 9.";
  const requestedDateISO = parseRequestedDate(form.requestedDate);
  if (!form.requestedDate) errors.requestedDate = "Requested date is required.";
  else if (!requestedDateISO) errors.requestedDate = "Enter a valid date in DD-MM-YYYY format.";
  else if (requestedDateISO < getLocalISODate()) errors.requestedDate = "Past dates are not allowed. Select today or a future date.";
  if (form.requestedTime && !/^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i.test(form.requestedTime.trim())) errors.requestedTime = "Enter time as hh:mm AM/PM (for example, 11:30 AM).";
  if (!form.requestedTime.trim()) errors.requestedTime = "Requested time is required.";
  else if (requestedDateISO === getLocalISODate() && form.requestedTime) {
    const selectedMinutes = parseRequestedTimeMinutes(form.requestedTime);
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    if (selectedMinutes !== null && selectedMinutes <= currentMinutes) errors.requestedTime = "For today, choose a time later than the current time.";
  }
  if (!form.visitorCategory) errors.visitorCategory = "Select a visitor category.";
  if (!form.hostName.trim()) errors.hostName = "Host name is required.";
  if (!form.plantLocation) errors.plantLocation = "Select a plant facility.";
  if (!form.purpose.trim()) errors.purpose = "Purpose of visit is required.";
  if (form.visitorCount !== "" && (!Number.isInteger(Number(form.visitorCount)) || Number(form.visitorCount) < 1)) errors.visitorCount = "Group size must be a whole number greater than zero.";
  if (form.purpose.trim() && (form.purpose.trim().length < 3 || !/[\p{L}]/u.test(form.purpose))) errors.purpose = "Enter a purpose with at least 3 characters and letters.";
  return errors;
};

const validationStyle = { display: "block", marginTop: "4px", color: "#dc2626", fontSize: "12px" };

const VisitRequest = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [viewRecord, setViewRecord] = useState(null);
  const plantScope = getUserPlantScope();
  const defaultPlant = plantScope.isPlantRestricted ? plantScope.userPltNm : "";
  const [plants, setPlants] = useState([]);
  const [requests, setRequests] = useState(() =>
    getStoredData(STORAGE_KEYS.REQUESTS, INITIAL_REQUESTS)
  );

  useEffect(() => {
    fetchLiveVisitorData(STORAGE_KEYS.REQUESTS).catch(() => {});
    const handleUpdate = () => {
      setRequests(getStoredData(STORAGE_KEYS.REQUESTS, INITIAL_REQUESTS));
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => window.removeEventListener("bionova_visitor_updated", handleUpdate);
  }, []);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  const [formData, setFormData] = useState(() => getEmptyRequestForm(defaultPlant));
  const [showValidation, setShowValidation] = useState(false);
  const formErrors = getVisitRequestErrors(formData);
  const requestedDatePickerRef = useRef(null);

  useEffect(() => {
    const loadPlants = () => fetchActivePlants().then((data) => setPlants(Array.isArray(data) ? data : [])).catch(() => setPlants([]));
    loadPlants();
    window.addEventListener("plantsUpdated", loadPlants);
    return () => window.removeEventListener("plantsUpdated", loadPlants);
  }, []);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setShowValidation(true);
    const errors = formErrors;
    if (Object.keys(errors).length) return;
    const requestedDate = parseRequestedDate(formData.requestedDate);
    const visitorCount = formData.visitorCount === "" ? "" : Number(formData.visitorCount);

    // Server assigns reqCode authoritatively; await the POST before
    // navigating so a rejected request never shows as a phantom success.
    const newReq = {
      ...formData,
      requestedDate,
      visitorCount,
      status: "Pending Approval",
      submittedAt: formatDateDDMMYYYY(new Date())
    };
    try {
      const saved = await apiCreateVisitorRequest(newReq);
      if (saved) setRequests(prev => [saved, ...prev.filter(r => r.id !== saved.id)]);
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to submit visit request. Please try again."));
      return;
    }
    setIsNewModalOpen(false);
    setFormData(getEmptyRequestForm(defaultPlant));
    setShowValidation(false);
    onNavigate("approvals");
  };

  const scopedRequests = plantScope.isPlantRestricted
    ? filterRecordsByPlant(requests, (r) => r.plantLocation)
    : requests;

  const filteredRequests = scopedRequests.filter((r) => {
    const matchSearch =
      String(r.requesterName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(r.organization || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(r.reqCode || (r.id ?? "")).toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = filterStatus === "All" || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="vm-submodule-container">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Header */}
      <div className="vm-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Manage advance plant entry requests submitted by vendors, auditors, and external contractors.
        </p>
        {!isNewModalOpen && (
          <button onClick={() => { setFormData(getEmptyRequestForm(defaultPlant)); setShowValidation(false); setIsNewModalOpen(true); }} className="vm-btn-primary text-xs" style={{ flexShrink: 0, marginLeft: "auto" }}>
            <Plus size={16} /> Submit New Visit Request
          </button>
        )}
      </div>

      {/* If isNewModalOpen is true, render Full-Page Form Card. Otherwise, render KPIs and Table */}
      {isNewModalOpen ? (
        <div style={{
          backgroundColor: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
          overflow: "hidden",
          marginTop: "10px"
        }}>
          {/* Form Header with Back Button */}
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "20px 28px",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#fafbfc"
          }}>
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
                <FileText size={22} color="#2563eb" />
                Submit Plant Visit Request
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Register advance security clearance and plant entry request for external contractors and visitors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setFormData(getEmptyRequestForm(defaultPlant)); setShowValidation(false); setIsNewModalOpen(false); }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#475569",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              <ArrowLeft size={16} /> Back to Visit Requests
            </button>
          </div>

          {/* Form Body */}
          <form noValidate onSubmit={handleCreateRequest} style={{ padding: "28px" }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
              marginBottom: "24px"
            }}>
              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Requester Name *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.requesterName}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "" || (/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(value))) {
                      setFormData({ ...formData, requesterName: value });
                    }
                  }}
                  placeholder="e.g. S. Radhakrishnan"
                  required
                />
                {showValidation && formErrors.requesterName && <small style={validationStyle}>{formErrors.requesterName}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Organization / Company *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.organization}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "" || /^[\p{L}][\p{L}\p{M}0-9 .,'&()/-]*$/u.test(value)) {
                      setFormData({ ...formData, organization: value });
                    }
                  }}
                  placeholder="e.g. Thermax Instrumentation"
                  required
                />
                {showValidation && formErrors.organization && <small style={validationStyle}>{formErrors.organization}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Official Email
                </label>
                <input
                  type="email"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.email}
                  onChange={(e) => {
                    if (isEmailInputPrefix(e.target.value)) {
                      setFormData({ ...formData, email: e.target.value });
                    }
                  }}
                  placeholder="e.g. s.radha@thermax.com"
                />
                {showValidation && formErrors.email && <small style={validationStyle}>{formErrors.email}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.phone}
                  maxLength={10}
                  inputMode="numeric"
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    const digits = raw.replace(/\D/g, "");
                    if (/^\+?91/.test(raw) || digits.length > 10 || (digits && !/^[6-9]/.test(digits))) return;
                    setFormData({ ...formData, phone: digits });
                  }}
                  placeholder="Enter 10-digit mobile number"
                />
                {showValidation && formErrors.phone && (
                  <small style={validationStyle}>Enter 10 digits starting with 6, 7, 8, or 9.</small>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Requested Date *
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="off"
                    style={{ width: "100%", padding: "9px 42px 9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                    value={formData.requestedDate}
                    onChange={(e) => {
                      const formatted = formatRequestedDateInput(e.target.value, formData.requestedDate);
                      const formattedISO = formatted && parseRequestedDate(formatted);
                      if (formatted !== null && (!formattedISO || formattedISO >= getLocalISODate())) {
                        setFormData({ ...formData, requestedDate: formatted });
                      }
                    }}
                    placeholder="DD-MM-YYYY"
                    required
                  />
                  <button
                    type="button"
                    aria-label="Choose requested date"
                    title="Choose requested date"
                    onClick={() => {
                      const picker = requestedDatePickerRef.current;
                      if (!picker) return;
                      try {
                        if (typeof picker.showPicker === "function") picker.showPicker();
                        else { picker.focus(); picker.click(); }
                      } catch {
                        picker.focus();
                        picker.click();
                      }
                    }}
                    style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center", justifyContent: "center", border: 0, padding: 4, background: "transparent", color: "#64748b", cursor: "pointer" }}
                  >
                    <Calendar size={17} />
                  </button>
                  <input
                    ref={requestedDatePickerRef}
                    type="date"
                    min={getLocalISODate()}
                    tabIndex={-1}
                    aria-hidden="true"
                    value={parseRequestedDate(formData.requestedDate) || ""}
                    onChange={(e) => {
                      if (e.target.value && e.target.value >= getLocalISODate()) {
                        setFormData({ ...formData, requestedDate: displayRequestedDate(e.target.value) });
                      }
                    }}
                    style={{ position: "absolute", width: 1, height: 1, opacity: 0, right: 8, top: "50%", pointerEvents: "none" }}
                  />
                </div>
                {showValidation && formErrors.requestedDate && <small style={validationStyle}>{formErrors.requestedDate}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Requested Time
                </label>
                <input
                  type="text"
                  maxLength={10}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.requestedTime}
                  onBlur={(e) => {
                    // Normalize "11:30PM" -> "11:30 PM" (8 chars) on blur.
                    const normalized = e.target.value.trim().toUpperCase().replace(/(\d)(AM|PM)$/, "$1 $2");
                    if (normalized && normalized !== formData.requestedTime) {
                      setFormData(prev => ({ ...prev, requestedTime: normalized }));
                    }
                  }}
                  required
                  onChange={(e) => {
                    const formatted = formatRequestedTimeInput(e.target.value);
                    if (formatted === null) return;
                    const requestedDateISO = parseRequestedDate(formData.requestedDate);
                    const selectedMinutes = parseRequestedTimeMinutes(formatted);
                    const now = new Date();
                    const currentMinutes = now.getHours() * 60 + now.getMinutes();
                    if (requestedDateISO === getLocalISODate() && selectedMinutes !== null && selectedMinutes <= currentMinutes) return;
                    setFormData({ ...formData, requestedTime: formatted });
                  }}
                  placeholder="e.g. 11:30 AM"
                />
                {showValidation && formErrors.requestedTime && <small style={validationStyle}>{formErrors.requestedTime}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Visitor Category *
                </label>
                <select
                  required
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.visitorCategory}
                  onChange={(e) => setFormData({ ...formData, visitorCategory: e.target.value })}
                >
                  <option value="">-- Select Visitor Category --</option>
                  <option value="Vendor / OEM Specialist">Vendor / OEM Specialist</option>
                  <option value="Regulatory Inspector / Auditor">Regulatory Inspector / Auditor</option>
                  <option value="Contractor Team Lead">Contractor Team Lead</option>
                  <option value="Executive Client">Executive Client</option>
                  <option value="General Visitor">General Visitor</option>
                </select>
                {showValidation && formErrors.visitorCategory && <small style={validationStyle}>{formErrors.visitorCategory}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Host Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.hostName}
                  onChange={(e) => setFormData({ ...formData, hostName: e.target.value })}
                  placeholder="Enter host employee name"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                />
                {showValidation && formErrors.hostName && <small style={validationStyle}>{formErrors.hostName}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Plant Facility *
                </label>
                <select
                  required
                  disabled={plantScope.isPlantRestricted}
                  value={formData.plantLocation}
                  onChange={(e) => setFormData({ ...formData, plantLocation: e.target.value })}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: plantScope.isPlantRestricted ? "#f8fafc" : "#ffffff", boxSizing: "border-box" }}
                >
                  <option value="">-- Select Plant Facility --</option>
                  {plants.map((plant) => {
                    const name = plant.pltNm || plant.plantNm || plant.name;
                    const id = plant.pltId || plant.plantId || plant.id || name;
                    return <option key={id} value={name}>{name}</option>;
                  })}
                  {plantScope.isPlantRestricted && formData.plantLocation && !plants.some((plant) => (plant.pltNm || plant.plantNm || plant.name) === formData.plantLocation) && (
                    <option value={formData.plantLocation}>{formData.plantLocation}</option>
                  )}
                </select>
                {showValidation && formErrors.plantLocation && <small style={validationStyle}>{formErrors.plantLocation}</small>}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Visitor Group Size
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.visitorCount}
                  onChange={(e) => setFormData({ ...formData, visitorCount: e.target.value === "" ? "" : Number(e.target.value) })}
                />
                {showValidation && formErrors.visitorCount && <small style={validationStyle}>{formErrors.visitorCount}</small>}
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Purpose of Visit *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.purpose}
                  required
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="e.g. Biogas digester mixing nozzle technical inspection"
                />
                {showValidation && formErrors.purpose && <small style={validationStyle}>{formErrors.purpose}</small>}
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "12px",
              paddingTop: "20px",
              borderTop: "1px solid #e2e8f0"
            }}>
              <button
                type="button"
                onClick={() => { setFormData(getEmptyRequestForm(defaultPlant)); setShowValidation(false); setIsNewModalOpen(false); }}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13.5px"
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: "10px 24px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13.5px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 2px 6px rgba(37, 99, 235, 0.3)"
                }}
              >
                <Send size={15} />
                Submit Visit Request
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="vm-kpi-grid">
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#e0e7ff", color: "#4338ca" }}>
                <FileText size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Total Requests</h3>
                <span className="vm-kpi-value">{scopedRequests.length}</span>
              </div>
            </div>
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <Clock size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Under Review</h3>
                <span className="vm-kpi-value text-amber-600">
                  {scopedRequests.filter((r) => r.status === "Under Review" || r.status === "Pending Approval").length}
                </span>
              </div>
            </div>
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#d1fae5", color: "#059669" }}>
                <CheckCircle2 size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Approved Requests</h3>
                <span className="vm-kpi-value text-emerald-600">
                  {scopedRequests.filter((r) => r.status === "Approved").length}
                </span>
              </div>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="vm-controls-card mb-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <input
                type="text"
                placeholder="Search request ID, requester, or organization..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="vm-input-text flex-1"
                style={{ maxWidth: "400px" }}
              />
              <div className="d-flex gap-2">
                {["All", "Under Review", "Approved", "Rejected"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`vm-filter-pill ${filterStatus === st ? "active" : ""}`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Request Table */}
          <div className="vm-table-card">
            <div className="vm-table-responsive">
              <table className="vm-data-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Requester Name</th>
                    <th>Organization</th>
                    <th>Requested Date & Time</th>
                    <th>Host & Plant Site</th>
                    <th>Delegates</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-6 text-slate-500">
                        <div className="d-flex flex-column align-items-center justify-content-center py-4">
                          <Clock size={36} className="text-slate-300 mb-2" />
                          <div className="font-semibold text-slate-700">No visit requests found</div>
                          <p className="text-xs text-slate-400 mt-1 mb-0">Use "Submit Visit Request" to log a new visitor request.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((req) => (
                      <tr key={req.id}>
                        <td>
                          <span className="font-mono font-bold text-blue-700 text-xs">{req.reqCode || req.id}</span>
                        </td>
                        <td>
                          <div className="font-bold text-slate-900">{req.requesterName}</div>
                          <div className="text-xs text-slate-500">{req.email}</div>
                        </td>
                        <td>
                          <div className="text-xs font-semibold text-slate-800">{req.organization}</div>
                          <div className="text-xs text-blue-600">{req.visitorCategory}</div>
                        </td>
                        <td>
                          <div className="text-xs font-semibold text-slate-900">{displayRequestedDate(req.requestedDate)}</div>
                          <div className="text-xs text-slate-500">{req.requestedTime}</div>
                        </td>
                        <td>
                          <div className="text-xs font-medium text-slate-900">{req.hostName}</div>
                          <div className="text-xs text-slate-500">{req.plantLocation}</div>
                        </td>
                        <td>
                          <span className="text-xs font-mono font-bold text-slate-700">
                            {req.visitorCount || 1} Person(s)
                          </span>
                        </td>
                        <td>
                          <span
                            className={`vm-status-badge ${req.status === "Approved"
                              ? "badge-cleared"
                              : req.status === "Rejected"
                                ? "badge-danger"
                                : "badge-pending"
                              }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <TableActionMenu
                            actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(req)
                                },
                            ]}
                          />
                        </td>
                      </tr>
                    )))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    
      {viewRecord && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }} onClick={() => setViewRecord(null)}>
          <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", maxWidth: "640px", width: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", borderBottom: "1px solid #e2e8f0", backgroundColor: "#f8fafc" }}>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "700", color: "#0f172a" }}>Record Details</h3>
              <button type="button" onClick={() => setViewRecord(null)} style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}>✕</button>
            </div>
            <div style={{ padding: "20px 22px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              {Object.entries(viewRecord)
                .filter(([k, v]) => v !== null && v !== undefined && v !== "" && typeof v !== "object" && !["isAutoGenerated", "badgeBg", "badgeColor", "badgeBorder"].includes(k))
                .map(([k, v]) => (
                  <div key={k} style={{ backgroundColor: "#f8fafc", padding: "10px 12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", marginBottom: "3px" }}>
                      {k.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                    </div>
                    <div style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", wordBreak: "break-word" }}>
                      {k === "requestedDate" || k === "submittedAt" ? formatDateDDMMYYYY(v) : String(v)}
                    </div>
                  </div>
                ))}
            </div>
            <div style={{ padding: "14px 22px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", backgroundColor: "#f8fafc" }}>
              <button type="button" onClick={() => setViewRecord(null)} style={{ padding: "8px 18px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#334155", fontWeight: "600", cursor: "pointer" }}>Close</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
};

export default VisitRequest;

