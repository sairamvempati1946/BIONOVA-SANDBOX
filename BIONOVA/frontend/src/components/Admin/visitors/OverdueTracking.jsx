import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  Clock,
  Bell,
  Phone,
  ShieldAlert,
  LogOut,
  CheckCircle2,
  UserCheck,
  Send,
  Eye
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_VISITORS,
  getStoredData,
  fetchLiveVisitorData,
  apiCheckOutVisitor
} from "./visitorData";
import { extractApiErrorMessage } from "../../../utils/api";
import { parseDateValue } from "../../../utils/dateFormat";
import TableActionMenu from "../../TableActionMenu.jsx";
import { getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const OverdueTracking = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [viewRecord, setViewRecord] = useState(null);
  const plantScope = getUserPlantScope();
  const [visitors, setVisitors] = useState(() =>
    getStoredData(STORAGE_KEYS.VISITORS, INITIAL_VISITORS)
  );

  useEffect(() => {
    fetchLiveVisitorData(STORAGE_KEYS.VISITORS);
    const handleUpdate = () => {
      setVisitors(getStoredData(STORAGE_KEYS.VISITORS, INITIAL_VISITORS));
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => window.removeEventListener("bionova_visitor_updated", handleUpdate);
  }, []);

  const [alertSuccess, setAlertSuccess] = useState("");

  const scopedVisitors = plantScope.isPlantRestricted
    ? filterRecordsByPlant(visitors, (v) => v.plantLocation)
    : visitors;
  // Derive overdue from the expected-out time + configured threshold.
  // (Nothing persisted isOverdue/overdueMinutes, so the stored-flag filter
  // previously made this screen permanently empty.)
  const overdueThresholdMinutes = (() => {
    try {
      const cfg = getStoredData(STORAGE_KEYS.CONFIG, {});
      const v = Number(cfg?.autoOverdueThresholdMinutes);
      return Number.isFinite(v) && v >= 0 ? v : 30;
    } catch { return 30; }
  })();
  const withDerivedOverdue = (v) => {
    const expected = parseDateValue(v.expectedOutTime);
    let overdueMinutes = Number(v.overdueMinutes || 0);
    let isOverdue = Boolean(v.isOverdue);
    if (expected && v.status === "Checked-In") {
      const overBy = Math.floor((Date.now() - expected.getTime()) / 60000) - overdueThresholdMinutes;
      if (overBy > 0) { overdueMinutes = overBy; isOverdue = true; }
    }
    return { ...v, isOverdue, overdueMinutes };
  };
  const overdueList = scopedVisitors
    .map(withDerivedOverdue)
    .filter((v) => (v.isOverdue || v.overdueMinutes > 0) && v.status === "Checked-In");

  const handleTriggerHostAlert = (visitor) => {
    // No SMS gateway is wired up: be honest instead of faking dispatch.
    setAlertSuccess(
      `Overdue alert noted for host ${visitor.hostEmployee} regarding visitor ${visitor.name}. Please contact the host directly — automated SMS is not configured.`
    );
    setTimeout(() => setAlertSuccess(""), 8000);
  };

  const handleForceCheckout = async (id) => {
    try {
      const saved = await apiCheckOutVisitor(id);
      setVisitors(prev => prev.map(v => v.id === id
        ? (saved || { ...v, status: "Checked-Out", isOverdue: false, overdueMinutes: 0, remarks: "Checked out after security overdue notification" }) : v));
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to check out visitor. Please try again."));
    }
  };

  return (
    <div className="vm-submodule-container">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Header */}
      <div className="vm-section-header" style={{ marginBottom: "20px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
          Monitor and escalate personnel who have exceeded their authorized pass duration within the plant perimeter.
        </p>
      </div>

      {alertSuccess && (
        <div className="vm-alert-banner alert-success mb-4">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <span className="text-xs font-semibold text-emerald-800">{alertSuccess}</span>
        </div>
      )}

      {/* Critical Alert Warning */}
      <div className="vm-alert-banner alert-warning mb-4" style={{ backgroundColor: "#fef2f2", borderColor: "#fca5a5" }}>
        <div className="d-flex align-items-center gap-3">
          <ShieldAlert size={24} className="text-red-600 flex-shrink-0" />
          <div>
            <h4 className="m-0 font-bold text-red-900" style={{ fontSize: "14px" }}>
              Active Overstay Security Directives
            </h4>
            <p className="m-0 text-red-800 text-xs mt-0.5">
              Any visitor exceeding pass limits by over 30 minutes triggers automated security patrol dispatch. Ensure host employee confirms visitor location immediately.
            </p>
          </div>
        </div>
      </div>

      {/* Overdue Table */}
      <div className="vm-table-card">
        <div className="vm-table-header-row">
          <div>
            <h3 className="vm-table-title">Overdue Visitors In Plant ({overdueList.length})</h3>
            <p className="vm-table-subtitle">Personnel past their approved check-out threshold</p>
          </div>
        </div>

        <div className="vm-table-responsive">
          <table className="vm-data-table">
            <thead>
              <tr>
                <th>Pass & Visitor</th>
                <th>Organization</th>
                <th>Check-In Time</th>
                <th>Expected Out</th>
                <th>Overdue Duration</th>
                <th>Host Employee</th>
                <th>Last Assigned Zone</th>
                <th style={{ textAlign: "right" }}>Security Actions</th>
              </tr>
            </thead>
            <tbody>
              {overdueList.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-5 text-slate-500">
                    <CheckCircle2 size={32} className="text-emerald-500 mb-2 mx-auto" />
                    <div className="font-bold text-slate-800">Zero Overdue Visitors</div>
                    <div className="text-xs text-slate-500">All visitors are operating strictly within their approved timelines.</div>
                  </td>
                </tr>
              ) : (
                overdueList.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div className="font-bold text-slate-900 text-xs">{v.name}</div>
                      <div className="font-mono text-xs text-red-600 font-bold">{v.passNo}</div>
                      <div className="text-xs text-slate-500">{v.phone}</div>
                    </td>
                    <td>
                      <div className="text-xs font-semibold text-slate-800">{v.organization}</div>
                      <div className="text-xs text-blue-600">{v.visitorType}</div>
                    </td>
                    <td>
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {v.actualInTime || v.expectedInTime}
                      </span>
                    </td>
                    <td>
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {v.expectedOutTime}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs font-bold font-mono text-red-700 bg-red-100 px-2 py-0.5 rounded border border-red-300">
                        + {v.overdueMinutes || 0} Minutes Overdue
                      </span>
                    </td>
                    <td>
                      <div className="text-xs font-bold text-slate-900">{v.hostEmployee}</div>
                      <div className="text-xs text-slate-500">{v.department}</div>
                    </td>
                    <td>
                      <div className="text-xs text-slate-700 font-medium">
                        {(v.assignedZones || ["Admin Building"]).join(", ")}
                      </div>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <TableActionMenu
                        actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(v)
                                },
                          {
                            label: "Alert Host",
                            icon: Bell,
                            color: "#b45309",
                            onClick: () => handleTriggerHostAlert(v)
                          },
                          {
                            label: "Force Check-Out",
                            icon: LogOut,
                            danger: true,
                            onClick: () => handleForceCheckout(v.id)
                          }
                        ]}
                      />
                    </td>
                  </tr>
                ))
              )}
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

export default OverdueTracking;

