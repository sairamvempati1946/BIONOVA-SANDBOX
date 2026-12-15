import React, { useState, useEffect } from "react";
import {
  Settings,
  ShieldAlert,
  Clock,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  UserX,
  Building,
  Lock,
  Eye
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_CONFIG,
  getStoredData,
  saveStoredData,
  fetchLiveVisitorData
} from "./visitorData";
import TableActionMenu from "../../TableActionMenu.jsx";
import { apiPut, extractApiErrorMessage } from "../../../utils/api";
import { formatDateDDMMYYYY } from "../../../utils/dateFormat";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

// The backend stores blacklistedVisitors as a JSON TEXT string; the UI needs
// an array. Normalize both shapes so listed persons always render.
function normalizeBlacklist(value) {
  if (Array.isArray(value)) return value.filter((b) => b && typeof b === "object");
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((b) => b && typeof b === "object") : [];
    } catch {
      return [];
    }
  }
  return [];
}
const normalizeConfig = (data) => ({
  ...INITIAL_CONFIG,
  ...(data && typeof data === "object" ? data : {}),
  blacklistedVisitors: normalizeBlacklist(data?.blacklistedVisitors ?? data?.blacklisted_visitors).map((person) => ({
    ...person,
    name: person.name || person.fullName || person.full_name || "",
    idType: person.idType || person.id_type || "",
    reason: person.reason || person.incidentReason || person.incident_reason || "",
    date: person.date || person.incidentDate || person.incident_date || ""
  }))
});

const VisitorConfiguration = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [viewRecord, setViewRecord] = useState(null);
  const [config, setConfig] = useState(() =>
    normalizeConfig(getStoredData(STORAGE_KEYS.CONFIG, INITIAL_CONFIG))
  );

  useEffect(() => {
    fetchLiveVisitorData(STORAGE_KEYS.CONFIG);
    const handleUpdate = () => {
      setConfig(normalizeConfig(getStoredData(STORAGE_KEYS.CONFIG, INITIAL_CONFIG)));
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => window.removeEventListener("bionova_visitor_updated", handleUpdate);
  }, []);

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [newBlacklist, setNewBlacklist] = useState({
    name: "",
    reason: "",
    date: new Date().toISOString().slice(0, 10),
    idType: ""
  });

  const handleConfigChange = (field, value) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const persistConfig = async (nextConfig) => {
    await apiPut("/api/visitors/config", nextConfig);
    await fetchLiveVisitorData(STORAGE_KEYS.CONFIG);
    setConfig(normalizeConfig(getStoredData(STORAGE_KEYS.CONFIG, INITIAL_CONFIG)));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const maxHours = Number(config.maxPassDurationHours);
    if (!Number.isFinite(maxHours) || maxHours <= 0 || maxHours > 72) {
      showAlert("Maximum Pass Duration must be between 1 and 72 hours.");
      return;
    }
    const threshold = Number(config.autoOverdueThresholdMinutes);
    if (!Number.isFinite(threshold) || threshold < 0) {
      showAlert("Auto Overdue Threshold cannot be negative.");
      return;
    }
    const timeRe = /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i;
    if (config.gateOpeningTime && !timeRe.test(String(config.gateOpeningTime).trim())) {
      showAlert("Gate Opening Time must use hh:mm AM/PM format (e.g. 06:00 AM).");
      return;
    }
    if (config.gateClosingTime && !timeRe.test(String(config.gateClosingTime).trim())) {
      showAlert("Gate Closing Time must use hh:mm AM/PM format (e.g. 10:00 PM).");
      return;
    }
    try {
      await persistConfig({ ...config, maxPassDurationHours: maxHours, autoOverdueThresholdMinutes: threshold });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to save visitor configuration. Please try again."));
    }
  };

  const handleAddBlacklist = async (e) => {
    e.preventDefault();
    if (!newBlacklist.name.trim() || !newBlacklist.reason.trim()) {
      showAlert("Blacklist entry requires both Name and Reason.");
      return;
    }
    const updated = {
      ...config,
      blacklistedVisitors: [...(config.blacklistedVisitors || []), newBlacklist]
    };
    try {
      await persistConfig(updated);
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to add blacklist entry. Please try again."));
      return;
    }
    setNewBlacklist({
      name: "",
      reason: "",
      date: new Date().toISOString().slice(0, 10),
      idType: ""
    });
  };

  const handleRemoveBlacklist = async (index) => {
    const updated = {
      ...config,
      blacklistedVisitors: config.blacklistedVisitors.filter((_, i) => i !== index)
    };
    try {
      await persistConfig(updated);
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to remove blacklist entry. Please try again."));
    }
  };

  return (
    <div className="vm-submodule-container">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Header */}
      <div className="vm-section-header" style={{ marginBottom: "20px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
          Define system-wide perimeter rules, maximum pass validity limits, visiting hours, and barred individuals.
        </p>
      </div>

      {saveSuccess && (
        <div className="vm-alert-banner alert-success mb-4">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <span className="text-xs font-semibold text-emerald-800">
            Perimeter security configuration successfully updated and saved!
          </span>
        </div>
      )}

      <form onSubmit={handleSaveSettings}>
        {/* General Policy Settings */}
        <div className="vm-form-card mb-4">
          <div className="vm-form-card-title">
            <Clock size={18} className="text-blue-600" />
            1. Pass Duration & Gate Timing Policies
          </div>
          <div className="vm-form-grid">
            <div className="vm-form-group">
              <label>Maximum Allowed Pass Duration (Hours)</label>
              <input
                type="number"
                min="1"
                max="24"
                value={config.maxPassDurationHours}
                onChange={(e) => handleConfigChange("maxPassDurationHours", Number(e.target.value))}
              />
            </div>

            <div className="vm-form-group">
              <label>Auto-Overdue Trigger Threshold (Minutes after expiry)</label>
              <input
                type="number"
                min="5"
                max="120"
                value={config.autoOverdueThresholdMinutes}
                onChange={(e) => handleConfigChange("autoOverdueThresholdMinutes", Number(e.target.value))}
              />
            </div>

            <div className="vm-form-group">
              <label>Security Gate Opening Time</label>
              <input
                type="text"
                value={config.gateOpeningTime}
                onChange={(e) => handleConfigChange("gateOpeningTime", e.target.value)}
              />
            </div>

            <div className="vm-form-group">
              <label>Security Gate Curfew Closing Time</label>
              <input
                type="text"
                value={config.gateClosingTime}
                onChange={(e) => handleConfigChange("gateClosingTime", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Security Compliance Enforcements */}
        <div className="vm-form-card mb-4">
          <div className="vm-form-card-title">
            <Lock size={18} className="text-emerald-600" />
            2. Mandatory Intake Verification Enforcements
          </div>
          <div className="d-flex flex-column gap-3 p-2">
            <label className="d-flex align-items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={config.requireGovtId}
                onChange={(e) => handleConfigChange("requireGovtId", e.target.checked)}
              />
              <span>Enforce Mandatory Government Photo ID (Aadhaar / DL / Passport) for all entries</span>
            </label>

            <label className="d-flex align-items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={config.requireSafetyInduction}
                onChange={(e) => handleConfigChange("requireSafetyInduction", e.target.checked)}
              />
              <span>Mandate Verbal HSE Safety Induction & Sign-off before turnstile release</span>
            </label>

            <label className="d-flex align-items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={config.requireHostApprovalForVendors}
                onChange={(e) => handleConfigChange("requireHostApprovalForVendors", e.target.checked)}
              />
              <span>Require Host Employee Direct Approval for all Vendor & Technical Contractor Passes</span>
            </label>
          </div>
        </div>

        <div className="d-flex justify-content-end mb-4">
          <button type="submit" className="vm-btn-primary text-xs">
            <Save size={15} /> Save Policy Configuration
          </button>
        </div>
      </form>

      {/* Blacklist / Barred Personnel Management */}
      <div className="vm-form-card">
        <div className="vm-form-card-title text-red-700">
          <UserX size={18} className="text-red-600" />
          3. Barred & Blacklisted Individuals Registry
        </div>
        <p className="text-xs text-slate-500 mb-3">
          Individuals in this register are automatically blocked at Gate Check-In desks with security breach alerts.
        </p>

        <form onSubmit={handleAddBlacklist} className="p-3 bg-red-50 border border-red-200 rounded-xl mb-4">
          <div className="vm-form-grid mb-3">
            <div className="vm-form-group">
              <label>Individual Full Name *</label>
              <input
                type="text"
                value={newBlacklist.name}
                onChange={(e) => setNewBlacklist({ ...newBlacklist, name: e.target.value })}
                placeholder="e.g. Sunil Rawat"
                required
              />
            </div>
            <div className="vm-form-group">
              <label>Govt ID Number (If Known)</label>
              <input
                type="text"
                value={newBlacklist.idType}
                onChange={(e) => setNewBlacklist({ ...newBlacklist, idType: e.target.value })}
                placeholder="Aadhaar: XXXX-4910"
              />
            </div>
            <div className="vm-form-group" style={{ gridColumn: "1 / -1" }}>
              <label>Violation / Incident Reason *</label>
              <input
                type="text"
                value={newBlacklist.reason}
                onChange={(e) => setNewBlacklist({ ...newBlacklist, reason: e.target.value })}
                placeholder="e.g. Severe safety infraction - Unauthorized smoking in ATEX zone"
                required
              />
            </div>
          </div>
          <div className="d-flex justify-content-end">
            <button type="submit" className="vm-btn-primary text-xs" style={{ background: "#dc2626" }}>
              <Plus size={14} /> Add to Blacklist
            </button>
          </div>
        </form>

        <div className="vm-table-responsive">
          <table className="vm-data-table">
            <thead>
              <tr>
                <th>Individual Name</th>
                <th>Known ID</th>
                <th>Incident Reason</th>
                <th>Incident Date</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {(config.blacklistedVisitors || []).length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center py-6 text-slate-500">
                    <div className="font-semibold text-slate-700">No barred / blacklisted individuals</div>
                    <p className="text-xs text-slate-400 mt-1 mb-0">Add a person above to block them at Gate Check-In.</p>
                  </td>
                </tr>
              )}
              {(config.blacklistedVisitors || []).map((b, i) => (
                <tr key={i}>
                  <td>
                    <span className="font-bold text-red-900 text-xs">{b.name}</span>
                  </td>
                  <td>
                    <span className="font-mono text-xs text-slate-600">{b.idType || "N/A"}</span>
                  </td>
                  <td>
                    <span className="text-xs text-slate-700">{b.reason}</span>
                  </td>
                  <td>
                    <span className="text-xs text-slate-500">{formatDateDDMMYYYY(b.date)}</span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <TableActionMenu
                      actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(b)
                                },
                        {
                          label: "Remove from Blacklist",
                          icon: Trash2,
                          danger: true,
                          onClick: () => handleRemoveBlacklist(i)
                        }
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    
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
                      {String(v)}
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

export default VisitorConfiguration;

