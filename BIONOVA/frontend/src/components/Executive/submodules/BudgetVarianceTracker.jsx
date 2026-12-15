import React, { useState, useEffect } from "react";
import {
  DollarSign,
  Search,
  Filter,
  Plus,
  Download,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  Edit2,
  Trash2,
  Building,
  PieChart,
  X,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeft,
  Save,
  Eye
} from "lucide-react";
import { getBudgetItems, saveBudgetItem, deleteBudgetItem } from "./executiveApi";
import TableActionMenu from "../../TableActionMenu.jsx";
import { fetchActivePlants } from "../../../utils/plantContext";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const INITIAL_COST_CENTERS = [];

const BudgetVarianceTracker = () => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [viewRecord, setViewRecord] = useState(null);
  const [costCenters, setCostCenters] = useState(INITIAL_COST_CENTERS);

  const [plants, setPlants] = useState([]);

  useEffect(() => {
    getBudgetItems().then(data => {
      if (Array.isArray(data) && data.length > 0) setCostCenters(data);
    }).catch(err => console.warn("Failed to load budget items:", err));
    // Plant/facility dropdowns are driven by Plant Master data so newly
    // created plants appear without a code change.
    const loadPlants = () => fetchActivePlants().then(list => { if (Array.isArray(list)) setPlants(list); }).catch(() => {});
    loadPlants();
    window.addEventListener("plantsUpdated", loadPlants);
    return () => window.removeEventListener("plantsUpdated", loadPlants);
  }, []);

  const plantNames = [...new Set([
    ...plants.map(p => p.pltNm || p.plantNm || p.name).filter(Boolean),
    ...costCenters.map(c => c.plant).filter(Boolean)
  ])];
  const [searchQuery, setSearchQuery] = useState("");
  const [natureFilter, setNatureFilter] = useState("All");
  const [plantFilter, setPlantFilter] = useState("All");
  const [varianceFilter, setVarianceFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    nature: "",
    plant: "",
    baselineBudget: "",
    actualIncurred: "",
    committedPO: "",
    leadDept: "",
    notes: ""
  });

  const getVarianceDetails = (baseline, actual) => {
    const diff = actual - baseline;
    const pct = baseline > 0 ? (diff / baseline) * 100 : 0;
    const isOverrun = pct > 5.0; // > 5% overrun threshold
    const isUnder = pct < -1.0;
    return {
      diff,
      pct,
      isOverrun,
      isUnder,
      status: isOverrun
        ? "Cost Overrun (>5%)"
        : pct > 0
        ? "Mild Overrun (1-5%)"
        : isUnder
        ? "Favorable / Under Budget"
        : "On Track"
    };
  };

  const filteredItems = costCenters.filter((item) => {
    const matchesSearch =
      String(item.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.id ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.leadDept || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesNature = natureFilter === "All" || item.nature === natureFilter;
    const matchesPlant = plantFilter === "All" || String(item.plant || "").includes(plantFilter);

    const { isOverrun, isUnder } = getVarianceDetails(item.baselineBudget, item.actualIncurred);
    let matchesVariance = true;
    if (varianceFilter === "Overrun") matchesVariance = isOverrun;
    if (varianceFilter === "Under") matchesVariance = isUnder;

    return matchesSearch && matchesNature && matchesPlant && matchesVariance;
  });

  const totalBaseline = costCenters.reduce((sum, c) => sum + Number(c.baselineBudget || 0), 0);
  const totalActual = costCenters.reduce((sum, c) => sum + Number(c.actualIncurred || 0), 0);
  const netVariance = totalActual - totalBaseline;
  const netVariancePct = totalBaseline > 0 ? (netVariance / totalBaseline) * 100 : 0;

  const overrunAlertCount = costCenters.filter((c) => {
    const { isOverrun } = getVarianceDetails(c.baselineBudget, c.actualIncurred);
    return isOverrun;
  }).length;

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      const nextId = `CC-NEW-0${costCenters.length + 1}`;
      setFormData({
        id: nextId,
        name: "",
        nature: "",
        plant: "",
        baselineBudget: "",
        actualIncurred: "",
        committedPO: "",
        leadDept: "",
        notes: ""
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      showAlert("Please provide Cost Center Name.");
      return;
    }
    const duplicate = costCenters.some(center =>
      String(center.name || "").trim().toLowerCase() === String(formData.name || "").trim().toLowerCase() &&
      String(center.plant || "").trim().toLowerCase() === String(formData.plant || "").trim().toLowerCase() &&
      String(center.id) !== String(editingItem?.id ?? "")
    );
    if (duplicate) {
      showAlert("Already Exists: this cost center is already registered for the selected plant.");
      return;
    }
    const cleanItem = {
      ...formData,
      baselineBudget: Number(formData.baselineBudget),
      actualIncurred: Number(formData.actualIncurred),
      committedPO: Number(formData.committedPO || 0)
    };
    if (!editingItem && typeof cleanItem.id !== "number") {
      delete cleanItem.id;
    }

    try {
      if (editingItem) {
        const res = await saveBudgetItem(cleanItem, editingItem.id);
        if (res) setCostCenters(prev => prev.map(c => c.id === editingItem.id ? res : c));
      } else {
        const res = await saveBudgetItem(cleanItem);
        if (res) setCostCenters(prev => [res, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Failed to save budget item:", err);
      showAlert(String(err?.message || "").includes("Already Exists")
        ? "Already Exists: this cost center is already registered for the selected plant."
        : "Failed to save budget item to database. Please try again.");
    }
  };

  const handleDelete = (id) => {
    const record = costCenters.find((c) => String(c.id) === String(id));
    const label = record?.name ? `${record.name}${record.plant ? ` (${record.plant})` : ""}` : id;
    askConfirm(`Are you sure you want to delete cost center record "${label}"?`, async () => {
      try {
        await deleteBudgetItem(id);
        setCostCenters((prev) => prev.filter((c) => String(c.id) !== String(id)));
      } catch (err) {
        console.warn(err);
        showAlert(`Failed to delete cost center "${label}". Please try again.`);
      }
    }, { title: "Delete Cost Center Record", confirmText: "Delete" });
  };

  const handleExportCSV = () => {
    const headers = "Cost Center ID,Name,Nature,Plant Project,Baseline Budget (Cr),Actual Incurred (Cr),Committed PO (Cr),Variance (Cr),Variance %,Status,Notes\n";
    const rows = filteredItems
      .map((c) => {
        const { diff, pct, status } = getVarianceDetails(c.baselineBudget, c.actualIncurred);
        return `"${c.id}","${c.name}","${c.nature}","${c.plant}","${c.baselineBudget}","${c.actualIncurred}","${c.committedPO}","${diff.toFixed(2)}","${pct.toFixed(1)}%","${status}","${c.notes}"`;
      })
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BioNova_Budget_Variance_Matrix_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div style={{ paddingBottom: "30px" }}>
      {/* Header & Controls */}
      <div className="exec-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="exec-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Granular cost-center tracking comparing baseline approved budgets against actual expenditures and encumbrances.
        </p>

        {!isModalOpen && (
        <div className="exec-controls" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="exec-btn-print" onClick={handleExportCSV} style={{ background: "#059669" }}>
            <Download size={15} /> Export Variance CSV
          </button>
          <button className="exec-btn-print" onClick={() => handleOpenModal()}>
            <Plus size={16} /> Add Cost Center Record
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
                <DollarSign size={22} color="#059669" />
                {editingItem ? "Edit Cost Center Budget" : "Add Cost Center Record"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Configure baseline allocations, actual incurred costs, committed purchase orders, and variance thresholds.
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
              <ArrowLeft size={16} /> Back to Budget Tracker
            </button>
          </div>

          <form onSubmit={handleSave} className="exec-form-body" style={{ padding: "28px" }}>
            {/* Section 1: Cost Center Identification */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Building size={18} color="#059669" /> 1. Cost Center & Department Mapping
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Cost Center Code *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    value={formData.costCenterCode || formData.id || ""}
                    title="Auto-generated by the server on save (preview shown for new records)"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#f8fafc", cursor: "not-allowed", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Expense Nature *
                  </label>
                  <select
                    required
                    value={formData.nature}
                    onChange={(e) => setFormData({ ...formData, nature: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Expense Nature --</option>
                    <option value="CapEx">CapEx (Capital Expenditure)</option>
                    <option value="OpEx">OpEx (Operational Expenditure)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Facility *
                  </label>
                  <select
                    required
                    value={formData.plant}
                    onChange={(e) => setFormData({ ...formData, plant: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Plant Facility --</option>
                    {plantNames.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                    {formData.plant && !plantNames.includes(formData.plant) && (
                      <option key={formData.plant} value={formData.plant}>{formData.plant}</option>
                    )}
                    <option value="All Operations">All Operations / Corporate</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Lead Department
                  </label>
                  <input
                    type="text"
                    value={formData.leadDept}
                    onChange={(e) => setFormData({ ...formData, leadDept: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Cost Center Name / Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gas Purification Membranes & Booster Trains"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Financial Metrics */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <PieChart size={18} color="#2563eb" /> 2. Budget Allocations & Commitments
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Baseline Approved Budget (₹ Cr) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.baselineBudget}
                    onChange={(e) => setFormData({ ...formData, baselineBudget: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Actual Incurred (₹ Cr) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.actualIncurred}
                    onChange={(e) => setFormData({ ...formData, actualIncurred: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Committed / Encumbered PO (₹ Cr)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.committedPO}
                    onChange={(e) => setFormData({ ...formData, committedPO: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Variance Justification / Audit Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Provide justification if cost variance deviates beyond 5%..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="exec-form-footer" style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "12px",
              paddingTop: "20px",
              borderTop: "1px solid #e2e8f0"
            }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: "10px 22px",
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
                  backgroundColor: "#059669",
                  color: "#ffffff",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13.5px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 2px 6px rgba(5, 150, 105, 0.3)"
                }}
              >
                <Save size={16} />
                {editingItem ? "Update Cost Center" : "Save Record"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
      {overrunAlertCount > 0 && (
        <div style={{
          backgroundColor: "#fff7ed",
          border: "1px solid #fed7aa",
          borderLeft: "5px solid #ea580c",
          borderRadius: "10px",
          padding: "14px 18px",
          marginBottom: "20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              backgroundColor: "#ffedd5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#c2410c"
            }}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <div style={{ fontWeight: "700", color: "#9a3412", fontSize: "14px" }}>
                Executive Budget Overrun Threshold Trigger ({overrunAlertCount} Cost Centers &gt; 5% Overrun)
              </div>
              <div style={{ fontSize: "12px", color: "#7c2d12" }}>
                {overrunAlertCount} cost center records have exceeded approved tolerance limits.
              </div>
            </div>
          </div>
          <button
            onClick={() => setVarianceFilter("Overrun")}
            style={{
              backgroundColor: "#ea580c",
              color: "#ffffff",
              border: "none",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Filter Overruns
          </button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="exec-fin-metrics" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: "24px" }}>
        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">APPROVED BASELINE BUDGET</div>
          <div className="exec-fin-tile-val">₹{totalBaseline.toFixed(1)} Cr</div>
          <div className="exec-fin-tile-sub" style={{ color: "#2563eb" }}>
            CapEx: ₹{costCenters.filter(c => c.nature === 'CapEx').reduce((s, c) => s + Number(c.baselineBudget || 0), 0).toFixed(1)} Cr • OpEx: ₹{costCenters.filter(c => c.nature === 'OpEx').reduce((s, c) => s + Number(c.baselineBudget || 0), 0).toFixed(1)} Cr
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">ACTUAL CAPITAL INCURRED</div>
          <div className="exec-fin-tile-val">₹{totalActual.toFixed(1)} Cr</div>
          <div className="exec-fin-tile-sub" style={{ color: totalActual <= totalBaseline ? "#059669" : "#dc2626" }}>
            Utilization Rate: {totalBaseline > 0 ? `${Math.round((totalActual / totalBaseline) * 100)}%` : "0%"}
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">NET PORTFOLIO VARIANCE</div>
          <div className="exec-fin-tile-val" style={{ color: netVariance <= 0 ? "#059669" : "#dc2626" }}>
            {totalBaseline > 0 ? `${netVariance <= 0 ? "-" : "+"}₹${Math.abs(netVariance).toFixed(2)} Cr` : "₹0.00 Cr"}
          </div>
          <div className="exec-fin-tile-sub" style={{ color: netVariance <= 0 ? "#059669" : "#dc2626" }}>
            {totalBaseline > 0 ? (
              <>
                {netVariancePct <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />} {Math.abs(netVariancePct).toFixed(1)}% {netVariance <= 0 ? "Favorable Savings" : "Over Budget"}
              </>
            ) : (
              "No Active Variances"
            )}
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">CRITICAL OVERRUN WATCH (&gt;5%)</div>
          <div className="exec-fin-tile-val" style={{ color: overrunAlertCount > 0 ? "#ea580c" : "#059669" }}>
            {overrunAlertCount} Centers
          </div>
          <div className="exec-fin-tile-sub" style={{ color: "#64748b" }}>
            {overrunAlertCount > 0 ? "Requires Audit Approval" : "Zero Cost Overruns"}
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
              placeholder="Search by cost center name, code, or department..."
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
            value={natureFilter}
            onChange={(e) => setNatureFilter(e.target.value)}
            style={{ minWidth: "150px" }}
          >
            <option value="All">All Expenses (CapEx & OpEx)</option>
            <option value="CapEx">CapEx Only</option>
            <option value="OpEx">OpEx Only</option>
          </select>

          <select
            className="exec-select"
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value)}
            style={{ minWidth: "150px" }}
          >
            <option value="All">All Plants & Facilities</option>
            {plantNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <select
            className="exec-select"
            value={varianceFilter}
            onChange={(e) => setVarianceFilter(e.target.value)}
            style={{ minWidth: "150px" }}
          >
            <option value="All">All Variances</option>
            <option value="Overrun">Overruns (&gt; 5%)</option>
            <option value="Under">Under Budget (Savings)</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="exec-card" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "#0f172a" }}>
            Cost-Center Variance Matrix ({filteredItems.length})
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Threshold: Overrun flagged when variance exceeds +5.0%
          </span>
        </div>

        <div className="exec-table-responsive" style={{ overflowX: "auto" }}>
          <table className="exec-dept-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Cost Center & Department</th>
                <th>Classification</th>
                <th>Baseline Budget</th>
                <th>Actual Incurred</th>
                <th>Committed PO</th>
                <th>Variance (₹ & %)</th>
                <th>Variance Health</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                    No cost center records match the current filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((c) => {
                  const { diff, pct, isOverrun, isUnder, status } = getVarianceDetails(c.baselineBudget, c.actualIncurred);
                  return (
                    <tr key={c.id}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                      <td>
                        <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>{c.name}</div>
                        <div style={{ fontSize: "11px", color: "#64748b", fontFamily: "monospace" }}>{c.id} • {c.leadDept}</div>
                        <div style={{ fontSize: "11px", color: "#2563eb", marginTop: "2px" }}>{c.plant}</div>
                      </td>
                      <td>
                        <span style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "700",
                          backgroundColor: c.nature === "CapEx" ? "#eff6ff" : "#f0fdf4",
                          color: c.nature === "CapEx" ? "#1e40af" : "#15803d"
                        }}>
                          {c.nature}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>₹{c.baselineBudget.toFixed(2)} Cr</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>₹{c.actualIncurred.toFixed(2)} Cr</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          {Math.round((c.actualIncurred / c.baselineBudget) * 100)}% utilized
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: "13px", color: "#475569" }}>₹{c.committedPO.toFixed(2)} Cr</div>
                      </td>
                      <td>
                        <div style={{
                          fontWeight: "700",
                          fontSize: "13px",
                          color: isOverrun ? "#ea580c" : isUnder ? "#059669" : "#0f172a"
                        }}>
                          {diff > 0 ? `+₹${diff.toFixed(2)} Cr` : diff < 0 ? `-₹${Math.abs(diff).toFixed(2)} Cr` : "₹0.00 Cr"}
                        </div>
                        <div style={{
                          fontSize: "11px",
                          fontWeight: "600",
                          color: isOverrun ? "#ea580c" : isUnder ? "#059669" : "#64748b"
                        }}>
                          {pct > 0 ? `+${pct.toFixed(1)}%` : `${pct.toFixed(1)}%`}
                        </div>
                      </td>
                      <td>
                        <span style={{
                          display: "inline-block",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: "700",
                          backgroundColor: isOverrun ? "#fee2e2" : isUnder ? "#dcfce7" : "#f1f5f9",
                          color: isOverrun ? "#991b1b" : isUnder ? "#166534" : "#475569"
                        }}>
                          {status}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <TableActionMenu
                          actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(c)
                                },
                            { label: "Edit Record", icon: Edit2, color: "#059669", onClick: () => handleOpenModal(c) },
                            { label: "Delete Record", icon: Trash2, danger: true, onClick: () => handleDelete(c.id) }
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })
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

export default BudgetVarianceTracker;
