import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Building,
  Flame,
  AlertTriangle,
  UserCheck,
  CheckCircle2,
  Search,
  Filter
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_ZONES,
  INITIAL_VISITORS,
  getStoredData,
  fetchLiveVisitorData,
  apiUpdateVisitorRecord
} from "./visitorData";
import { extractApiErrorMessage } from "../../../utils/api";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

// Canonical zone names (from INITIAL_ZONES) plus legacy short-name aliases
// written by older screens, so grants/revokes operate on one consistent set.
const ZONE_COLUMNS = [
  { canonical: "Administrative Building & Reception", aliases: ["Admin Building"] },
  { canonical: "Weighbridge & Feedstock Unloading Yard", aliases: ["Weighbridge"] },
  { canonical: "Anaerobic Digesters & Digestate Area", aliases: ["Anaerobic Digesters"] },
  { canonical: "Gas Scrubbing, Upgradation & ATEX Compression", aliases: ["Gas Purification Unit", "Gas Compression"] },
  { canonical: "CBG Cascade Filling Bay", aliases: ["Cascade Filling Bay"] }
];
const zoneSet = (v) => {
  const raw = v?.assignedZones;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try { const p = JSON.parse(raw); if (Array.isArray(p)) return p; } catch {}
    return raw.split(",").map(s => s.trim()).filter(Boolean);
  }
  return [];
};
const hasZone = (v, col) => {
  const zones = zoneSet(v);
  return zones.includes(col.canonical) || col.aliases.some(a => zones.includes(a));
};
import { getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";

const VisitorAccessManagement = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const plantScope = getUserPlantScope();
  const [zones] = useState(INITIAL_ZONES);
  const [visitors, setVisitors] = useState(() =>
    getStoredData(STORAGE_KEYS.VISITORS, INITIAL_VISITORS)
  );

  useEffect(() => {
    fetchLiveVisitorData(STORAGE_KEYS.VISITORS).catch(() => {});
    const handleUpdate = () => {
      setVisitors(getStoredData(STORAGE_KEYS.VISITORS, INITIAL_VISITORS));
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => window.removeEventListener("bionova_visitor_updated", handleUpdate);
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedZone, setSelectedZone] = useState("All");

  const toggleZonePermission = async (visitor, col) => {
    if (!visitor || typeof visitor.id !== "number") return;
    if (visitor.status !== "Checked-In" && visitor.status !== "Pending Approval") {
      showAlert("Zone permissions can only be changed for visitors with status Checked-In or Pending Approval.");
      return;
    }
    const currentZones = zoneSet(visitor);
    const granted = hasZone(visitor, col);
    const nextZones = granted
      ? currentZones.filter(z => z !== col.canonical && !col.aliases.includes(z))
      : [...currentZones.filter(z => !col.aliases.includes(z)), col.canonical];
    const updatedRecord = { ...visitor, assignedZones: nextZones };
    try {
      const saved = await apiUpdateVisitorRecord(visitor.id, updatedRecord);
      setVisitors(prev => prev.map(v => v.id === visitor.id ? (saved || updatedRecord) : v));
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to update zone permission. Please try again."));
    }
  };

  const scopedVisitors = plantScope.isPlantRestricted
    ? filterRecordsByPlant(visitors, (v) => v.plantLocation)
    : visitors;

  const filteredVisitors = scopedVisitors.filter((v) => {
    const matchSearch =
      String(v.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(v.organization || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(v.passNo || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchZone =
      selectedZone === "All" || (v.assignedZones && v.assignedZones.includes(selectedZone));
    return matchSearch && matchZone;
  });

  return (
    <div className="vm-submodule-container">
      {/* Header */}
      <div className="vm-section-header" style={{ marginBottom: "20px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
          Define, enforce, and dynamically modify perimeter zone permissions across ATEX explosive and general plant sectors.
        </p>
      </div>

      {/* Zone Overview Cards */}
      <div className="row g-3 mb-4">
        {zones.map((z) => {
          const authorizedCount = scopedVisitors.filter(
            (v) => zoneSet(v).includes(z.name) || ZONE_COLUMNS.find(c => c.canonical === z.name)?.aliases.some(a => zoneSet(v).includes(a))
          ).length;
          return (
            <div key={z.id} className="col-12 col-md-6 col-lg-4">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
              <div
                className="vm-card p-3 h-100"
                style={{ borderLeft: `4px solid ${z.color}` }}
              >
                <div className="d-flex justify-content-between align-items-start mb-1.5">
                  <span className="font-mono text-xs font-bold text-slate-500">{z.code}</span>
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded"
                    style={{ backgroundColor: `${z.color}15`, color: z.color }}
                  >
                    {z.riskLevel}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">{z.name}</h4>
                <p className="text-xs text-slate-600 mb-2">{z.description}</p>
                <div className="d-flex justify-content-between align-items-center text-xs pt-2 border-t border-slate-100">
                  <span className="text-slate-500">Authorized Personnel:</span>
                  <span className="font-bold text-slate-900">{authorizedCount} Active</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filter */}
      <div className="vm-controls-card mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <input
            type="text"
            placeholder="Search visitor name or organization..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="vm-input-text flex-1"
            style={{ maxWidth: "380px" }}
          />
          <div className="d-flex align-items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Filter By Zone:</span>
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="vm-select-sm"
            >
              <option value="All">All Security Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.name}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="vm-table-card">
        <div className="vm-table-responsive">
          <table className="vm-data-table">
            <thead>
              <tr>
                <th>Visitor & Pass</th>
                <th>Category</th>
                <th style={{ textAlign: "center" }}>Admin Lobby</th>
                <th style={{ textAlign: "center" }}>Weighbridge</th>
                <th style={{ textAlign: "center" }}>Digesters</th>
                <th style={{ textAlign: "center" }}>Gas ATEX Unit</th>
                <th style={{ textAlign: "center" }}>Cascade Bay</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredVisitors.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-6 text-slate-500">
                    <div className="d-flex flex-column align-items-center justify-content-center py-4">
                      <ShieldCheck size={36} className="text-slate-300 mb-2" />
                      <div className="font-semibold text-slate-700">No active visitor zone access records</div>
                      <p className="text-xs text-slate-400 mt-1 mb-0">Authorized zone access permissions will appear once visitors are checked in.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVisitors.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="font-bold text-slate-900 text-xs">{v.name}</div>
                    <div className="font-mono text-xs text-blue-600 font-semibold">{v.passNo}</div>
                    <div className="text-xs text-slate-500">{v.organization}</div>
                  </td>
                  <td>
                    <span className="vm-badge-category text-xs">{v.visitorType}</span>
                  </td>
                  {ZONE_COLUMNS.map((col) => (
                    <td key={col.canonical} style={{ textAlign: "center" }}>
                      <button
                        disabled={v.status !== "Checked-In" && v.status !== "Pending Approval"}
                        title={v.status !== "Checked-In" && v.status !== "Pending Approval" ? "Zone permissions apply to Checked-In / Pending Approval visitors" : col.canonical}
                        onClick={() => toggleZonePermission(v, col)}
                        className={`vm-zone-matrix-btn ${hasZone(v, col) ? "granted" : "denied"}`}
                      >
                        {hasZone(v, col) ? "Granted" : "Restricted"}
                      </button>
                    </td>
                  ))}
                  <td>
                    <span
                      className={`vm-status-badge ${
                        v.status === "Checked-In" ? "badge-active" : "badge-closed"
                      }`}
                    >
                      {v.status}
                    </span>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VisitorAccessManagement;

