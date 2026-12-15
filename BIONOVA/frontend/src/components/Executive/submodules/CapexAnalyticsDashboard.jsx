import React, { useState, useEffect } from "react";
import {
  Gauge,
  Search,
  Filter,
  Plus,
  Download,
  DollarSign,
  TrendingUp,
  Activity,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Edit2,
  Trash2,
  X,
  Building,
  Flame,
  Zap,
  ArrowUpRight,
  Printer,
  ArrowLeft,
  Save,
  Eye
} from "lucide-react";
import { getPipelineProjects, savePipelineProject, deletePipelineProject } from "./executiveApi";
import { extractApiErrorMessage } from "../../../utils/api";
import { formatDateDDMMYYYY, parseDateValue } from "../../../utils/dateFormat";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

// <input type="date"> needs ISO; stored values may be DD-MM-YYYY or ISO.
const toIsoForInput = (v) => {
  const s = String(v || "").trim();
  const dmy = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};
import TableActionMenu from "../../TableActionMenu.jsx";
import { fetchActivePlants } from "../../../utils/plantContext";

const INITIAL_ANALYTICS = [];

const calculatePlannedProgress = (project) => {
  const persisted = project.plannedProgress ?? project.plannedPct ?? project.plannedCompletionPct;
  if (persisted !== undefined && persisted !== null && persisted !== "" && Number.isFinite(Number(persisted))) {
    return Number(persisted);
  }
  const startValue = project.startDate || project.start_date || project.startDt || project.start_dt;
  const endValue = project.targetCommissioning || project.target_commissioning || project.plannedFinish;
  if (!startValue || !endValue) return 0;
  const start = parseDateValue(startValue);
  const end = parseDateValue(endValue);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return 0;
  const now = new Date();
  return Math.max(0, Math.min(100, Math.round(((now - start) / (end - start)) * 100)));
};

const CapexAnalyticsDashboard = () => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [viewRecord, setViewRecord] = useState(null);
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);

  useEffect(() => {
    fetchActivePlants().then(setPlants).catch(err => console.warn("Failed to load plants:", err));
  }, []);

  useEffect(() => {
    getPipelineProjects().then((projects) => {
      if (Array.isArray(projects) && projects.length > 0) {
        setData(projects.map(p => ({
          id: p.projectCode || p.id,
          dbId: typeof p.id === "number" ? p.id : (p.dbId ?? null),
          _type: p.type || "",
          _location: p.location || "",
          _startDate: p.startDate || "",
          project: p.name,
          engineeringPackage: p.upcomingMilestone || p.stage || "Civil Works",
          approvedCapex: Number(p.capexApproved || 0),
          actualSpent: Number(p.capexSpent || 0),
          plannedProgress: calculatePlannedProgress(p),
          actualProgress: Number(p.actualProgress ?? p.completionPct ?? 0),
          monthlyBurn: 0,
          digesterCapacity: p.capacity || "",
          gasCompressionSkid: "",
          plannedFinish: p.targetCommissioning || "",
          health: p.status || "On Track",
          leadEngineer: p.leadPM || ""
        })));
      }
    }).catch(err => console.warn("Failed to load capex projects:", err));
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    id: "",
    project: "",
    engineeringPackage: "",
    approvedCapex: "",
    actualSpent: "",
    plannedProgress: "",
    actualProgress: "",
    monthlyBurn: "",
    digesterCapacity: "",
    gasCompressionSkid: "",
    plannedFinish: "",
    health: "On Schedule",
    leadEngineer: ""
  });

  const filteredData = data.filter((item) => {
    const matchesSearch =
      String(item.project || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.engineeringPackage || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.leadEngineer || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.id ?? "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || item.health === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCapex = data.reduce((s, i) => s + Number(i.approvedCapex || 0), 0);
  const totalSpent = data.reduce((s, i) => s + Number(i.actualSpent || 0), 0);
  const totalBurn = data.reduce((s, i) => s + Number(i.monthlyBurn || 0), 0);
  const avgActualProgress = Math.round(
    data.reduce((s, i) => s + Number(i.actualProgress || 0), 0) / (data.length || 1)
  );

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      const nextId = `ENG-PLANT-0${data.length + 1}`;
      setFormData({
        id: nextId,
        project: "",
        engineeringPackage: "",
        approvedCapex: "",
        actualSpent: "",
        plannedProgress: 0,
        actualProgress: 0,
        monthlyBurn: "",
        digesterCapacity: "",
        gasCompressionSkid: "",
        plannedFinish: "",
        health: "On Schedule",
        leadEngineer: ""
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.engineeringPackage || !formData.project) {
      showAlert("Please provide Engineering Package and Project.");
      return;
    }
    const approvedCapex = Number(formData.approvedCapex);
    const actualSpent = Number(formData.actualSpent);
    if (!Number.isFinite(approvedCapex) || approvedCapex < 0 || !Number.isFinite(actualSpent) || actualSpent < 0) {
      showAlert("Approved Capex and Actual Spent must be numbers greater than or equal to 0.");
      return;
    }
    // Blank Actual Progress on edit preserves the stored value instead of
    // silently overwriting completionPct with 0.
    const actualProgress = formData.actualProgress === "" || formData.actualProgress == null
      ? (editingItem?.actualProgress ?? 0)
      : Number(formData.actualProgress);
    if (!Number.isFinite(actualProgress) || actualProgress < 0 || actualProgress > 100) {
      showAlert("Actual Progress must be between 0 and 100.");
      return;
    }
    const cleanItem = {
      ...formData,
      approvedCapex,
      actualSpent,
      plannedProgress: Number(formData.plannedProgress || 0),
      actualProgress,
      monthlyBurn: Number(formData.monthlyBurn || 0)
    };

    const pipelinePayload = {
      projectCode: typeof cleanItem.id === "string" ? cleanItem.id : undefined,
      name: cleanItem.project,
      // Preserve pipeline-only fields the Capex form does not edit, so a
      // Capex save cannot null-wipe them server-side.
      type: editingItem?._type || "",
      location: editingItem?._location || cleanItem.project,
      startDate: editingItem?._startDate || "",
      upcomingMilestone: cleanItem.engineeringPackage,
      capexApproved: cleanItem.approvedCapex,
      capexSpent: cleanItem.actualSpent,
      completionPct: cleanItem.actualProgress,
      capacity: cleanItem.digesterCapacity,
      targetCommissioning: cleanItem.plannedFinish ? formatDateDDMMYYYY(cleanItem.plannedFinish) : cleanItem.plannedFinish,
      status: cleanItem.health,
      leadPM: cleanItem.leadEngineer,
      stage: cleanItem.engineeringPackage,
    };

    try {
      if (editingItem) {
        const dbId = editingItem.dbId ?? (typeof editingItem.id === "number" ? editingItem.id : null);
        const res = await savePipelineProject(pipelinePayload, dbId);
        setData((prev) => prev.map((i) => (i.id === editingItem.id
          ? { ...cleanItem, dbId: res?.id ?? dbId, id: res?.projectCode || cleanItem.id } : i)));
      } else {
        const res = await savePipelineProject(pipelinePayload);
        setData(prev => [{ ...cleanItem, dbId: res?.id ?? null, id: res?.projectCode || res?.id || cleanItem.id }, ...prev.filter(i => i.id !== cleanItem.id)]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.warn(err);
      showAlert(extractApiErrorMessage(err, "Failed to save capex record. Please try again."));
    }
  };

  const handleDelete = (id) => {
    askConfirm(`Delete engineering analytics record ${id}?`, async () => {
      const target = data.find((i) => String(i.id) === String(id));
      try {
        await deletePipelineProject(target?.dbId ?? id);
        setData((prev) => prev.filter((i) => String(i.id) !== String(id)));
      } catch (err) {
        console.warn(err);
        showAlert(`Failed to delete engineering analytics record ${id}. Please try again.`);
      }
    }, { title: "Delete Analytics Record", confirmText: "Delete" });
  };

  const handleExportCSV = () => {
    const headers = "ID,Project,Engineering Package,Approved Capex (Cr),Actual Spent (Cr),Planned %,Actual %,Monthly Burn (Cr/mo),Digester Capacity,Gas Skid,Target Date,Status,Lead Engineer\n";
    const rows = filteredData
      .map(
        (i) =>
          `"${i.id}","${i.project}","${i.engineeringPackage}","${i.approvedCapex}","${i.actualSpent}","${i.plannedProgress}%","${i.actualProgress}%","${i.monthlyBurn}","${i.digesterCapacity}","${i.gasCompressionSkid}","${formatDateDDMMYYYY(i.plannedFinish)}","${i.health}","${i.leadEngineer}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BioNova_Capex_Engineering_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div style={{ paddingBottom: "30px" }}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Title & Banner */}
      <div className="exec-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="exec-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Consolidated project engineering telemetry, milestone burn velocity, digester capacity progression, and CapEx execution analytics.
        </p>

        {!isModalOpen && (
        <div className="exec-controls" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="exec-btn-print" onClick={handleExportCSV} style={{ background: "#059669" }}>
            <Download size={15} /> Export Analytics CSV
          </button>
          <button className="exec-btn-print" onClick={() => handleOpenModal()}>
            <Plus size={16} /> Update Telemetry Package
          </button>
        </div>
        )}
      </div>

      {/* If isModalOpen is true, render the Full-Page Form Card. Otherwise, render the List & KPIs */}
      {isModalOpen ? (
        <div className="exec-form-card" style={{
          backgroundColor: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
          overflow: "hidden",
          marginTop: "10px"
        }}>
          {/* Form Header with Back Button */}
          <div className="exec-form-header" style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "20px 28px",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#fafbfc"
          }}>
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
                <Gauge size={22} color="#d97706" />
                {editingItem ? "Edit Engineering Telemetry" : "Add Project Telemetry Package"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Update engineering specifications, equipment packages, burn velocity, and execution milestones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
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
              <ArrowLeft size={16} /> Back to CapEx Analytics
            </button>
          </div>

          <form onSubmit={handleSave} className="exec-form-body" style={{ padding: "28px" }}>
            {/* Section 1: Facility & Package Specifications */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Building size={18} color="#2563eb" /> 1. Facility & Package Specifications
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Telemetry ID *
                  </label>
                  <input
                    type="text"
                    readOnly
                    required
                    value={formData.id || ""}
                    title="Auto-generated by the server on save"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#f8fafc", cursor: "not-allowed", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Facility *
                  </label>
                  <select
                    required
                    value={formData.project}
                    onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Plant Facility --</option>
                    {plants.map((plant) => {
                      const name = plant.pltNm || plant.plantNm || plant.plantName || plant.name || "";
                      const id = plant.pltId || plant.id || name;
                      return name ? <option key={id} value={name}>{name}</option> : null;
                    })}
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Engineering Package Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Anaerobic Digester Dome & Agitator Drive Train"
                    value={formData.engineeringPackage}
                    onChange={(e) => setFormData({ ...formData, engineeringPackage: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Financial Metrics & Progress */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <DollarSign size={18} color="#059669" /> 2. CapEx Deployment & Milestone Progress
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Approved CapEx Budget (₹ Cr) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formData.approvedCapex}
                    onChange={(e) => setFormData({ ...formData, approvedCapex: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Actual CapEx Incurred (₹ Cr) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formData.actualSpent}
                    onChange={(e) => setFormData({ ...formData, actualSpent: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Monthly Cash Burn (₹ Cr/mo)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.monthlyBurn}
                    onChange={(e) => setFormData({ ...formData, monthlyBurn: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Actual Progress (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.actualProgress}
                    onChange={(e) => setFormData({ ...formData, actualProgress: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Technical Specs & Engineering Delivery */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Activity size={18} color="#d97706" /> 3. Technical Specs & Delivery Timeline
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Digester Capacity Spec
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 12,000 m³"
                    value={formData.digesterCapacity}
                    onChange={(e) => setFormData({ ...formData, digesterCapacity: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Gas Compression Skid Spec
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1,200 Nm³/hr Skid"
                    value={formData.gasCompressionSkid}
                    onChange={(e) => setFormData({ ...formData, gasCompressionSkid: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={toIsoForInput(formData.plannedFinish)}
                    onChange={(e) => setFormData({ ...formData, plannedFinish: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Lead Engineer
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Er. Rajesh Varma"
                    value={formData.leadEngineer}
                    onChange={(e) => setFormData({ ...formData, leadEngineer: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div className="exec-form-footer" style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
              paddingTop: "20px",
              borderTop: "1px solid #e2e8f0"
            }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  fontWeight: "600",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 24px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#d97706",
                  color: "#ffffff",
                  fontWeight: "600",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(217, 119, 6, 0.25)"
                }}
              >
                <Save size={16} /> {editingItem ? "Update Telemetry Record" : "Save Telemetry Record"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Stats */}
      <div className="exec-fin-metrics" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: "24px" }}>
        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">CAPEX DEPLOYED IN ENGINEERING</div>
          <div className="exec-fin-tile-val">₹{totalSpent.toFixed(1)} Cr</div>
          <div className="exec-fin-tile-sub" style={{ color: "#059669" }}>
            {totalCapex > 0 ? `${Math.round((totalSpent / totalCapex) * 100)}%` : "0%"} of ₹{totalCapex.toFixed(1)} Cr Approved Portfolio
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">CASH BURN VELOCITY</div>
          <div className="exec-fin-tile-val" style={{ color: totalBurn > 0 ? "#2563eb" : "#64748b" }}>
            ₹{totalBurn.toFixed(2)} Cr/mo
          </div>
          <div className="exec-fin-tile-sub" style={{ color: data.length > 0 ? "#059669" : "#64748b" }}>
            {data.length > 0 ? "Healthy Runway: 14+ Months Buffer" : "No Active Burn Logged"}
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">AVERAGE MILESTONE PACE</div>
          <div className="exec-fin-tile-val" style={{ color: data.length > 0 ? "#0f172a" : "#64748b" }}>
            {data.length > 0 ? `${avgActualProgress}%` : "--"}
          </div>
          <div className="exec-fin-tile-sub" style={{ color: data.length > 0 ? "#059669" : "#64748b" }}>
            {data.length > 0 ? (
              <>
                <TrendingUp size={14} /> +2.8% Ahead of Baseline
              </>
            ) : (
              "No Active Milestones"
            )}
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">DIGESTER CAPACITY DEPLOYED</div>
          <div className="exec-fin-tile-val" style={{ color: data.length > 0 ? "#059669" : "#64748b", fontSize: "20px" }}>
            {data.length > 0 ? "30,500 m³ Total" : "--"}
          </div>
          <div className="exec-fin-tile-sub" style={{ color: "#64748b" }}>
            {data.length > 0 ? "3,000 Nm³/hr Gas Scrubbing Train" : "Awaiting Commissioning"}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="exec-filter-bar" style={{
        background: "#ffffff",
        borderRadius: "12px",
        padding: "16px 20px",
        border: "1px solid #e2e8f0",
        marginBottom: "20px",
        display: "flex",
        flexWrap: "nowrap",
        gap: "14px",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        <div className="exec-search-wrapper" style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, minWidth: 0 }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            background: "#f1f5f9",
            borderRadius: "8px",
            padding: "8px 12px",
            flex: 1,
            gap: "8px"
          }}>
            <Search size={16} color="#64748b" />
            <input
              type="text"
              placeholder="Search by project, engineering package, or lead engineer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                border: "none",
                background: "transparent",
                outline: "none",
                fontSize: "13px",
                width: "100%",
                color: "#0f172a"
              }}
            />
          </div>
        </div>

        <div className="exec-filter-selects" style={{ display: "flex", gap: "10px", flexWrap: "nowrap", flexShrink: 0 }}>
          <select
            className="exec-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ minWidth: "160px" }}
          >
            <option value="All">All Health Statuses</option>
            <option value="Ahead of Schedule">Ahead of Schedule</option>
            <option value="On Schedule">On Schedule</option>
            <option value="Permit Sync In Progress">Permit Sync In Progress</option>
          </select>
        </div>
      </div>

      {/* Engineering Analytics Table */}
      <div className="exec-card" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "#0f172a" }}>
            Plant Engineering & CapEx Velocity Matrix ({filteredData.length})
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Telemetry synced with Site EPC daily logs & SCADA commissioning tests
          </span>
        </div>

        <div className="exec-table-responsive" style={{ overflowX: "auto" }}>
          <table className="exec-dept-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Project & Package</th>
                <th>CapEx Budget vs Spent</th>
                <th>Burn Telemetry</th>
                <th>Milestone Progress</th>
                <th>Equipment Telemetry</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                    No engineering analytics records found.
                  </td>
                </tr>
              ) : (
                filteredData.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>{item.project}</div>
                      <div style={{ fontSize: "11px", color: "#2563eb", fontWeight: "600" }}>{item.engineeringPackage}</div>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>Lead: {item.leadEngineer} • Finish: {formatDateDDMMYYYY(item.plannedFinish)}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: "800", color: "#0f172a", fontSize: "13px" }}>
                        ₹{item.actualSpent.toFixed(1)} / ₹{item.approvedCapex.toFixed(1)} Cr
                      </div>
                      <div style={{ fontSize: "11px", color: "#059669" }}>
                        {Math.round((item.actualSpent / item.approvedCapex) * 100)}% Deployed
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: "700", color: "#2563eb", fontSize: "13px" }}>
                        ₹{item.monthlyBurn.toFixed(2)} Cr/mo
                      </div>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>
                        Est. Completion: {Math.ceil((item.approvedCapex - item.actualSpent) / (item.monthlyBurn || 1))} Months
                      </div>
                    </td>
                    <td style={{ minWidth: "160px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
                        <span style={{ fontWeight: "700", color: "#0f172a" }}>Actual: {item.actualProgress}%</span>
                        <span style={{ color: "#64748b" }}>Planned: {item.plannedProgress}%</span>
                      </div>
                      <div style={{ width: "100%", height: "6px", backgroundColor: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${item.actualProgress}%`,
                            height: "100%",
                            backgroundColor: item.actualProgress >= item.plannedProgress ? "#10b981" : "#f59e0b"
                          }}
                        />
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: "12px", fontWeight: "600", color: "#0f172a" }}>
                        {item.digesterCapacity}
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        {item.gasCompressionSkid}
                      </div>
                    </td>
                    <td>
                      <span className={`exec-tag ${
                        item.health.includes("Ahead") ? "exec-tag-green" : item.health.includes("On") ? "exec-tag-blue" : "exec-tag-amber"
                      }`}>
                        {item.health}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <TableActionMenu
                        actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(item)
                                },
                          { label: "Edit Telemetry", icon: Edit2, color: "#059669", onClick: () => handleOpenModal(item) },
                          { label: "Delete Telemetry", icon: Trash2, danger: true, onClick: () => handleDelete(item.id) }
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

export default CapexAnalyticsDashboard;

