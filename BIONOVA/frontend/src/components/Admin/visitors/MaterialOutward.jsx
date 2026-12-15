import React, { useState, useEffect } from "react";
import {
  LogOut,
  Plus,
  Search,
  CheckCircle2,
  FileBadge,
  Truck,
  ShieldAlert,
  AlertTriangle,
  X,
  ArrowLeft,
  Save
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_OUTWARD,
  isDummyRecord,
  apiGetMaterialOutward,
  apiCreateMaterialOutward
} from "./visitorData";
import { getUserPlantScope, filterRecordsByPlant, fetchActivePlants } from "../../../utils/plantContext";
import { formatIndianVehiclePlate, isValidIndianVehiclePlate } from "../../../utils/validation";
import { formatDateDDMMYYYY } from "../../../utils/dateFormat";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const getEmptyOutwardForm = () => ({
  itemDescription: "",
  quantity: "",
  dispatchChallanNo: "",
  recipient: "",
  vehicleNo: "",
  type: "",
  authorizedBy: "",
  plantLocation: ""
});

const readCachedOutward = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MATERIAL_OUTWARD);
    if (!raw) return INITIAL_OUTWARD;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry) => !isDummyRecord(entry)) : INITIAL_OUTWARD;
  } catch {
    return INITIAL_OUTWARD;
  }
};

const MaterialOutward = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const plantScope = getUserPlantScope();
  const [outwardLogs, setOutwardLogs] = useState(() => readCachedOutward());
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [plants, setPlants] = useState([]);

  useEffect(() => {
    fetchActivePlants().then(setPlants).catch(() => setPlants([]));
  }, []);

  useEffect(() => {
    let active = true;
    apiGetMaterialOutward()
      .then((liveList) => {
        if (active && Array.isArray(liveList)) {
          setOutwardLogs(liveList);
        }
      })
      .catch((err) => {
        console.warn("Failed to load material outward records:", err);
      });

    const handleUpdate = (event) => {
      if (event?.detail?.key === STORAGE_KEYS.MATERIAL_OUTWARD && Array.isArray(event.detail.data)) {
        setOutwardLogs(event.detail.data.filter((entry) => !isDummyRecord(entry)));
      }
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => {
      active = false;
      window.removeEventListener("bionova_visitor_updated", handleUpdate);
    };
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState(() => getEmptyOutwardForm());

  const handleOpenNewOutward = () => {
    setFormData(getEmptyOutwardForm());
    setSubmitError("");
    setFormKey((k) => k + 1);
    setIsModalOpen(true);
  };

  const handleCloseForm = () => {
    setFormData(getEmptyOutwardForm());
    setSubmitError("");
    setFormKey((k) => k + 1);
    setIsModalOpen(false);
  };

  const handleCreateOutward = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setSubmitError("");
    if (!formData.itemDescription.trim() || !formData.recipient.trim()) {
      setSubmitError("Item Description and Recipient / Consignee are required.");
      return;
    }
    if (!formData.quantity?.trim()) {
      setSubmitError("Quantity / Unit is required.");
      return;
    }
    if (!formData.dispatchChallanNo?.trim() || formData.dispatchChallanNo.trim().length < 4) {
      setSubmitError("Outward Challan Number is mandatory (minimum 4 characters).");
      return;
    }
    if (!isValidIndianVehiclePlate(formData.vehicleNo)) {
      setSubmitError("Please enter a valid Indian Vehicle Plate No (e.g., TS 09 UB 9100, AP 09 AB 1234, 22 BH 1234 AA).");
      return;
    }
    if (!formData.type) {
      setSubmitError("Please select an Outward Classification.");
      return;
    }
    if (!formData.authorizedBy?.trim()) {
      setSubmitError("Plant Authority Approval Sign-Off (Authorized By) is required.");
      return;
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const payload = {
      // outwardCode is assigned by the server on POST.
      date: new Date().toISOString().slice(0, 10),
      time: nowTime,
      itemDescription: formData.itemDescription.trim(),
      quantity: (formData.quantity || "").trim(),
      dispatchChallanNo: (formData.dispatchChallanNo || "").trim(),
      recipient: formData.recipient.trim(),
      vehicleNo: (formData.vehicleNo || "").trim().toUpperCase(),
      type: formData.type,
      authorizedBy: (formData.authorizedBy || "").trim(),
      plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : (formData.plantLocation || ""),
      gateSignOffTime: nowTime,
      status: "Dispatched"
    };

    try {
      setIsSaving(true);
      const saved = await apiCreateMaterialOutward(payload);
      if (saved && saved.id) {
        setOutwardLogs((prev) => {
          const withoutDup = prev.filter((item) => item.id !== saved.id);
          const next = [saved, ...withoutDup];
          try {
            localStorage.setItem(STORAGE_KEYS.MATERIAL_OUTWARD, JSON.stringify(next));
          } catch { }
          return next;
        });
      } else {
        const refreshed = await apiGetMaterialOutward();
        setOutwardLogs(refreshed);
      }
      setFormData(getEmptyOutwardForm());
      setFormKey((k) => k + 1);
      setIsModalOpen(false);
    } catch (err) {
      const msg = err?.message || "Failed to save outward gate pass. Please try again.";
      setSubmitError(msg);
      showAlert(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const scopedOutwardLogs = plantScope.isPlantRestricted
    ? filterRecordsByPlant(outwardLogs, (item) => item.plantLocation)
    : outwardLogs;

  const filtered = scopedOutwardLogs.filter((item) => {
    const q = searchTerm.toLowerCase();
    return (
      (item.itemDescription || "").toLowerCase().includes(q) ||
      (item.recipient || "").toLowerCase().includes(q) ||
      (item.dispatchChallanNo || "").toLowerCase().includes(q) ||
      String(item.outwardCode || item.id || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="vm-submodule-container">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Header */}
      <div className="vm-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Enforce strict gate pass control for finished CBG cascades, returnable tools, scrap consignments, and laboratory samples.
        </p>
        {!isModalOpen && (
          <button onClick={handleOpenNewOutward} className="vm-btn-primary text-xs" style={{ flexShrink: 0, marginLeft: "auto" }}>
            <Plus size={16} /> Issue Outward Gate Pass
          </button>
        )}
      </div>

      {/* If isModalOpen is true, render Full-Page Form Card. Otherwise, render KPIs and Table */}
      {isModalOpen ? (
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
                <LogOut size={22} color="#d97706" />
                Generate Material Outward Gate Pass
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Enforce gate pass control for finished CBG cascades, returnable tools, scrap consignments, and laboratory samples.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseForm}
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
              <ArrowLeft size={16} /> Back to Material Outward
            </button>
          </div>

          {/* Form Body */}
          <form key={formKey} autoComplete="off" onSubmit={handleCreateOutward} style={{ padding: "28px" }}>
            {submitError && (
              <div style={{
                marginBottom: "16px",
                padding: "10px 14px",
                borderRadius: "8px",
                backgroundColor: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: "13px",
                fontWeight: "500"
              }}>
                {submitError}
              </div>
            )}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
              marginBottom: "24px"
            }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Cargo / Material Description *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.itemDescription}
                  onChange={(e) => setFormData({ ...formData, itemDescription: e.target.value })}
                  placeholder="e.g. Compressed Biogas Cascade Trailer (3,200 kg @ 200 bar)"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Quantity / Units *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="e.g. 1 Trailer / 5 Nos"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Outward Challan No *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.dispatchChallanNo}
                  onChange={(e) => setFormData({ ...formData, dispatchChallanNo: e.target.value })}
                  placeholder="e.g. DC-OUT-2026-1105"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Destination / Recipient *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.recipient}
                  onChange={(e) => setFormData({ ...formData, recipient: e.target.value })}
                  placeholder="e.g. BPCL Retail Dispensing Station"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Carrier / Vehicle Plate No <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={14}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.vehicleNo}
                  onChange={(e) => setFormData({ ...formData, vehicleNo: formatIndianVehiclePlate(e.target.value) })}
                  placeholder="e.g. TS 09 UB 9100"
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Outward Classification *
                </label>
                <select
                  required
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="">-- Select Outward Classification --</option>
                  <option value="Non-Returnable (Finished Goods)">Non-Returnable (Finished Goods)</option>
                  <option value="Returnable for Recalibration / Warranty">Returnable for Recalibration / Warranty</option>
                  <option value="Non-Returnable (Scrap)">Non-Returnable (Scrap)</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Plant Authority Approval Sign-Off *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.authorizedBy}
                  onChange={(e) => setFormData({ ...formData, authorizedBy: e.target.value })}
                />
              </div>

              {!plantScope.isPlantRestricted && (
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Location
                  </label>
                  <select
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                    value={formData.plantLocation || ""}
                    onChange={(e) => setFormData({ ...formData, plantLocation: e.target.value })}
                  >
                    <option value="">-- Select Plant --</option>
                    {plants.map(p => {
                      const name = p.pltNm || p.plantNm || p.name;
                      return <option key={p.pltId || p.plantId || p.id} value={name}>{name}</option>;
                    })}
                  </select>
                </div>
              )}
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
                onClick={handleCloseForm}
                disabled={isSaving}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  fontWeight: "600",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  fontSize: "13.5px"
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: "10px 24px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: isSaving ? "#fcd34d" : "#d97706",
                  color: "#ffffff",
                  fontWeight: "600",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  fontSize: "13.5px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 2px 6px rgba(217, 119, 6, 0.3)"
                }}
              >
                <Save size={16} />
                {isSaving ? "Saving..." : "Sign & Issue Outward Pass"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="vm-kpi-grid">
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <FileBadge size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Total Outward Passes</h3>
                <span className="vm-kpi-value text-amber-700">{scopedOutwardLogs.length}</span>
              </div>
            </div>
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#d1fae5", color: "#059669" }}>
                <Truck size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Dispatched Consignments</h3>
                <span className="vm-kpi-value text-emerald-600">
                  {scopedOutwardLogs.filter((o) => o.status === "Dispatched").length}
                </span>
              </div>
            </div>
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#fee2e2", color: "#dc2626" }}>
                <ShieldAlert size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Pending Loading Clearance</h3>
                <span className="vm-kpi-value text-red-600">
                  {scopedOutwardLogs.filter((o) => (o.status || "").includes("Loading")).length}
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="vm-controls-card mb-4">
            <input
              type="text"
              placeholder="Search outward items, recipient company, vehicle plate, or dispatch challan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="vm-input-text w-100"
            />
          </div>

          {/* Table */}
          <div className="vm-table-card">
            <div className="vm-table-responsive">
              <table className="vm-data-table">
                <thead>
                  <tr>
                    <th>Gate Pass ID & Date</th>
                    <th>Cargo / Item Description</th>
                    <th>Quantity</th>
                    <th>Challan Reference</th>
                    <th>Recipient Entity</th>
                    <th>Dispatch Carrier</th>
                    <th>Category</th>
                    <th>Authorized By</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="text-center py-6 text-slate-500">
                        <div className="d-flex flex-column align-items-center justify-content-center py-4">
                          <Truck size={36} className="text-slate-300 mb-2" />
                          <div className="font-semibold text-slate-700">No outward material passes logged</div>
                          <p className="text-xs text-slate-400 mt-1 mb-0">Click "Issue Outward Gate Pass" to record outgoing goods or trailers.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id || item.outwardCode}>
                        <td>
                          <span className="font-mono font-bold text-amber-800 text-xs">{item.outwardCode || item.id}</span>
                          <div className="text-xs text-slate-500">{formatDateDDMMYYYY(item.date)} {item.gateSignOffTime || item.time || ""}</div>
                        </td>
                        <td>
                          <div className="font-bold text-slate-900 text-xs">{item.itemDescription}</div>
                        </td>
                        <td>
                          <span className="font-mono font-bold text-slate-800 text-xs">{item.quantity}</span>
                        </td>
                        <td>
                          <span className="font-mono text-xs font-semibold text-slate-700">{item.dispatchChallanNo}</span>
                        </td>
                        <td>
                          <div className="text-xs font-semibold text-slate-800">{item.recipient}</div>
                        </td>
                        <td>
                          <div className="text-xs text-slate-700 font-mono">{item.vehicleNo}</div>
                        </td>
                        <td>
                          <span className="vm-status-badge badge-pending text-xs">
                            {item.type}
                          </span>
                        </td>
                        <td>
                          <div className="text-xs text-slate-600">{item.authorizedBy}</div>
                        </td>
                        <td>
                          <span
                            className={`vm-status-badge ${item.status === "Dispatched" ? "badge-cleared" : "badge-active"
                              }`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    )))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MaterialOutward;

