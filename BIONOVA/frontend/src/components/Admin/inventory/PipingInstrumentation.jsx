import React, { useState, useEffect } from "react";
import {
  Layers,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  Activity,
  Flame,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  X,
  Save,
  Tag,
  Gauge,
  ArrowLeft,
  Lock,
  Copy,
  Check,
  Boxes
} from "lucide-react";
import { getPipingSpares, savePipingSpare, deletePipingSpare, getInventoryVendors } from "./inventoryApi";
import SkuPreviewCard from "./SkuPreviewCard";
import TableActionMenu from "../../TableActionMenu.jsx";
import { getUserPlantScope, filterRecordsByPlant, fetchActivePlants, isPlantMatch } from "../../../utils/plantContext";
import {
  DEFAULT_MASTER_DATA,
  getSkuMasterDataSync,
  fetchSkuMasterData,
  fetchNextSerial,
  generateLiveSkuPreview,
  allocateBackendSku
} from "./skuService";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const STORAGE_KEY = "bionova_piping_instrumentation_v1";

const PipingInstrumentation = ({ screenPerm }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [spares, setSpares] = useState([]);
  const [supplierOptions, setSupplierOptions] = useState([]);

  useEffect(() => {
    getPipingSpares().then(res => {
      if (Array.isArray(res)) setSpares(res);
    }).catch(err => console.warn(err));
  }, []);

  const [plants, setPlants] = useState([]);

  useEffect(() => {
    fetchActivePlants().then(setPlants).catch(() => setPlants([]));
  }, []);

  useEffect(() => {
    getInventoryVendors().then(vendors => {
      setSupplierOptions([...new Set((vendors || []).map(v => v.name || v.vendorName).filter(Boolean))]);
    });
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // 'add' | 'edit'
  const [selectedSpare, setSelectedSpare] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    tagNo: "",
    sku: "",
    itemCategory: "PIPING", // 'PIPING' or 'INSTRUMENTATION'
    pipingType: "ELB",
    pipingMaterial: "CS",
    pipingSize: "050",
    pressureClass: "150",
    instrumentType: "PRS",
    range: "010BAR",
    connection: "THD",
    name: "",
    category: "Pipes & Tubing",
    material: "",
    sizeRating: "",
    lineSize: "",
    endConnection: "",
    operatingTemp: "",
    currentStock: "",
    reorderThreshold: "",
    uom: "Units",
    location: "",
    unitCost: 0,
    supplier: "",
    pidLineRef: "",
    notes: ""
  });

  // Master Data & Sequence States
  const [masterData, setMasterData] = useState(getSkuMasterDataSync());
  const [nextSerial, setNextSerial] = useState("0003");
  const [copiedSku, setCopiedSku] = useState(false);

  useEffect(() => {
    fetchSkuMasterData().then(d => { if (d) setMasterData(d); });
    fetchNextSerial("PIP").then(s => { if (s) setNextSerial(s); });
  }, []);

  const updateSpecAndSku = (field, val) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      const cat = updated.itemCategory;
      const specs = cat === "INSTRUMENTATION"
        ? { instrumentType: updated.instrumentType, range: updated.range, connection: updated.connection }
        : { pipingType: updated.pipingType, pipingMaterial: updated.pipingMaterial, pipingSize: updated.pipingSize, pressureClass: updated.pressureClass };
      // In edit mode the issued tag/SKU is immutable.
      if (modalMode !== "add") return updated;
      const skuParts = String(prev.tagNo || prev.sku || "").split("-");
      const serialToUse = nextSerial;
      const preview = generateLiveSkuPreview(cat, specs, serialToUse);
      updated.tagNo = preview.sku;
      updated.sku = preview.sku;
      return updated;
    });
  };

  const handleCategorySwitch = async (newCat) => {
    const prefix = newCat === "INSTRUMENTATION" ? "INS" : "PIP";
    const freshSerial = await fetchNextSerial(prefix);
    setNextSerial(freshSerial);
    setFormData(prev => {
      const updated = { ...prev, itemCategory: newCat };
      if (modalMode === "add") {
        const specs = newCat === "INSTRUMENTATION"
          ? { instrumentType: updated.instrumentType, range: updated.range, connection: updated.connection }
          : { pipingType: updated.pipingType, pipingMaterial: updated.pipingMaterial, pipingSize: updated.pipingSize, pressureClass: updated.pressureClass };
        const preview = generateLiveSkuPreview(newCat, specs, freshSerial);
        updated.tagNo = preview.sku;
        updated.sku = preview.sku;
      }
      return updated;
    });
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(spares));
  }, [spares]);

  const plantScope = getUserPlantScope();

  // Scoped Spares & KPIs. Mirror the backend legacy rule: blank locations
  // and legacy warehouse rack text (matching no known plant) stay visible;
  // only records positively assigned to another known plant are hidden.
  const scopedSpares = plantScope.isPlantRestricted
    ? spares.filter((s) => {
        const loc = s.plantLocation || s.plant_location || "";
        if (!loc.trim()) return true;
        if (isPlantMatch(loc, plantScope.userPltNm)) return true;
        const knownNames = plants.map(p => p.pltNm || p.plantNm || p.name).filter(Boolean);
        return knownNames.length === 0 || !knownNames.some(name => isPlantMatch(loc, name));
      })
    : spares;

  const totalValuation = scopedSpares.reduce((acc, it) => acc + ((Number(it.currentStock || it.stockQty || 0)) * (Number(it.unitCost || 0))), 0);
  const lowStockCount = scopedSpares.filter(it => (Number(it.currentStock || it.stockQty || 0)) <= (Number(it.reorderThreshold || it.reorderPoint || 0))).length;
  const safetyCriticalCount = scopedSpares.filter(it => (it.category || it.valveType) === "Flame Arrestors & PRVs" || (it.category || it.valveType) === "Pneumatic Valves").length;

  // Filter
  const filteredSpares = scopedSpares.filter(item => {
    const s = (searchTerm || "").toLowerCase();
    const tag = item.tagNo || item.sku || "";
    const name = item.name || item.componentName || "";
    const mat = item.material || item.materialMoc || "";
    const rating = item.sizeRating || item.pressureRating || item.lineSize || "";
    const pRef = item.pidLineRef || item.pndRef || "";
    const sup = item.supplier || "";

    const matchesSearch =
      tag.toLowerCase().includes(s) ||
      name.toLowerCase().includes(s) ||
      mat.toLowerCase().includes(s) ||
      rating.toLowerCase().includes(s) ||
      pRef.toLowerCase().includes(s) ||
      sup.toLowerCase().includes(s);

    const itemCat = item.category || item.valveType || "";
    const matchesCategory = categoryFilter === "All" || itemCat === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const handleOpenAdd = async () => {
    const freshSerial = await fetchNextSerial("PIP");
    setNextSerial(freshSerial);
    setModalMode("add");
    const initialSpecs = {
      pipingType: "",
      pipingMaterial: "",
      pipingSize: "",
      pressureClass: ""
    };
    const preview = generateLiveSkuPreview("PIPING", initialSpecs, freshSerial);
    setFormData({
      tagNo: preview.sku,
      sku: preview.sku,
      itemCategory: "PIPING",
      pipingType: "",
      pipingMaterial: "",
      pipingSize: "",
      pressureClass: "",
      instrumentType: "",
      range: "",
      connection: "",
      name: "",
      category: "",
      material: "",
      sizeRating: "",
      lineSize: "",
      endConnection: "",
      operatingTemp: "",
      currentStock: "",
      reorderThreshold: "",
      uom: "",
      location: "",
      plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
      unitCost: "",
      supplier: "",
      pidLineRef: "",
      notes: ""
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode("edit");
    setSelectedSpare(item);
    const code = item.tagNo || item.sku || "";
    const isIns = code.startsWith("INS-") || (item.category && item.category.includes("Instrumentation"));
    const parts = code.split("-");
    const itemCategory = isIns ? "INSTRUMENTATION" : "PIPING";

    let pipingType = item.pipingType || "ELB";
    let pipingMaterial = item.pipingMaterial || "CS";
    let pipingSize = item.pipingSize || "050";
    let pressureClass = item.pressureClass || "150";

    let instrumentType = item.instrumentType || "PRS";
    let range = item.range || "010BAR";
    let connection = item.connection || "THD";

    if (itemCategory === "INSTRUMENTATION" && parts.length >= 5) {
      instrumentType = parts[1];
      range = parts[2];
      connection = parts[3];
    } else if (itemCategory === "PIPING" && parts.length >= 6) {
      pipingType = parts[1];
      pipingMaterial = parts[2];
      pipingSize = parts[3];
      pressureClass = parts[4];
    }

    setFormData({
      ...item,
      // Ensure every persisted field is present in edit state (BN-QA-246);
      // fall back to canonical column names when only those were returned.
      lineSize: item.lineSize || item.line_size || "",
      uom: item.uom || "Units",
      unitCost: item.unitCost ?? item.unit_cost ?? 0,
      notes: item.notes || "",
      supplier: item.supplier || "",
      location: item.location || item.plantLocation || item.plant_location || "",
      // Never fall back to the warehouse rack text: plantLocation must be a
      // real plant or the record vanishes from the scoped GET after refresh.
      plantLocation: item.plantLocation || item.plant_location || "",
      sizeRating: item.sizeRating || item.pressureRating || item.pressure_rating || "",
      material: item.material || item.materialMoc || item.material_moc || "",
      operatingTemp: item.operatingTemp || item.tempRating || item.temp_rating || "",
      currentStock: item.currentStock ?? item.stockQty ?? item.stock_qty ?? "",
      reorderThreshold: item.reorderThreshold ?? item.reorderPoint ?? item.reorder_point ?? "",
      pidLineRef: item.pidLineRef || item.pndRef || item.pnd_ref || "",
      tagNo: code,
      sku: code,
      itemCategory,
      pipingType,
      pipingMaterial,
      pipingSize,
      pressureClass,
      instrumentType,
      range,
      connection
    });
    setIsModalOpen(true);
  };

  const handleOpenDetail = (item) => {
    setSelectedSpare(item);
    setIsDetailModalOpen(true);
  };

  const handleDelete = (id) => {
    setConfirmDeleteId(id);
  };

  const confirmDeleteSpare = () => {
    if (!confirmDeleteId) return;
    deletePipingSpare(confirmDeleteId).catch(err => console.warn(err));
    setSpares(spares.filter(s => s.id !== confirmDeleteId));
    setConfirmDeleteId(null);
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      showAlert("Please enter a component name.");
      return;
    }

    if (modalMode === "add") {
      try {
        const specs = formData.itemCategory === "INSTRUMENTATION"
          ? { instrumentType: formData.instrumentType, range: formData.range, connection: formData.connection }
          : { pipingType: formData.pipingType, pipingMaterial: formData.pipingMaterial, pipingSize: formData.pipingSize, pressureClass: formData.pressureClass };
        const allocatedSku = await allocateBackendSku(formData.itemCategory, specs);
        const finalCode = allocatedSku || formData.tagNo || formData.sku;
        const cleanItem = {
          ...formData,
          tagNo: finalCode,
          sku: finalCode,
          componentName: formData.name.trim(),
          pndRef: formData.pidLineRef || formData.pndRef || "",
          materialMoc: formData.material || formData.materialMoc || "",
          currentStock: Number(formData.currentStock) || 0,
          stockQty: Number(formData.currentStock) || 0,
          reorderThreshold: Number(formData.reorderThreshold) || 0,
          reorderPoint: Number(formData.reorderThreshold) || 0,
          unitCost: Number(formData.unitCost) || 0
        };
        const res = await savePipingSpare(cleanItem);
        if (res && res.id) {
          setSpares(prev => [res, ...prev.filter(s => s.id !== res.id)]);
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error("Failed to save piping/instrumentation item:", err);
        showAlert("Failed to save item to database. Please try again.");
      }
    } else {
      try {
        const cleanItem = {
          ...formData,
          tagNo: formData.tagNo || formData.sku,
          sku: formData.sku || formData.tagNo,
          componentName: formData.name.trim(),
          pndRef: formData.pidLineRef || formData.pndRef || "",
          materialMoc: formData.material || formData.materialMoc || "",
          currentStock: Number(formData.currentStock) || 0,
          stockQty: Number(formData.currentStock) || 0,
          reorderThreshold: Number(formData.reorderThreshold) || 0,
          reorderPoint: Number(formData.reorderThreshold) || 0,
          unitCost: Number(formData.unitCost) || 0
        };
        const res = await savePipingSpare(cleanItem, selectedSpare.id);
        if (res && res.id) {
          setSpares(prev => prev.map(s => s.id === selectedSpare.id ? res : s));
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error("Failed to update piping/instrumentation item:", err);
        showAlert("Failed to update item in database. Please try again.");
      }
    }
  };

  const handleExportCSV = () => {
    const headers = ["P&ID Tag", "Description", "Category", "Material", "Size / Pressure Rating", "End Connection", "Operating Temp", "Stock", "Threshold", "UOM", "Location", "Unit Cost (INR)", "P&ID Line Ref", "Supplier"];
    const rows = filteredSpares.map(s => [
      s.tagNo,
      `"${s.name.replace(/"/g, '""')}"`,
      s.category,
      `"${s.material}"`,
      `"${s.sizeRating}"`,
      `"${s.endConnection}"`,
      `"${s.operatingTemp}"`,
      s.currentStock,
      s.reorderThreshold,
      s.uom,
      `"${s.location}"`,
      s.unitCost,
      `"${s.pidLineRef}"`,
      `"${s.supplier || ""}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `bionova_pid_spares_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="submod-wrapper">
      {/* Header */}
      <div className="inv-header-section" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="inv-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Manage HDPE PE100 slurry pipes, carbon/stainless steel high-pressure gas pipes, ball/butterfly/pneumatic valves, flame arrestors, PRVs, and thermal mass flow meters.
        </p>
        {!isModalOpen && (
        <div className="inv-header-actions" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="inv-btn-secondary" onClick={handleExportCSV}>
            <Download size={16} />
            Export P&ID CSV
          </button>
          {screenPerm.canCreate && (
            <button className="inv-btn-primary" onClick={handleOpenAdd}>
              <Plus size={16} />
              Add P&ID Hardware / Valve
            </button>
          )}
        </div>
        )}
      </div>

      {/* If isModalOpen is true, render the Full-Page Form Card. Otherwise, render the List & KPIs */}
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
                <Layers size={22} color="#1677ff" />
                {modalMode === "add" ? "Add P&ID Hardware / Valve / Instrument" : "Edit P&ID Hardware"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Configure piping specifications, valve pressure ratings, end connections, temperature ranges, and inventory levels.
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
              <ArrowLeft size={16} /> Back to P&ID Spares
            </button>
          </div>

          <form onSubmit={handleSaveForm} style={{ padding: "28px" }}>
            {/* Real-Time Dynamic SKU Preview Card */}
            {(() => {
              const specs = formData.itemCategory === "INSTRUMENTATION"
                ? { instrumentType: formData.instrumentType, range: formData.range, connection: formData.connection }
                : { pipingType: formData.pipingType, pipingMaterial: formData.pipingMaterial, pipingSize: formData.pipingSize, pressureClass: formData.pressureClass };
              const editSerialParts = String(formData.tagNo || formData.sku || "").split("-");
              const previewSerial = modalMode === "add"
                ? nextSerial
                : (editSerialParts.length >= 2 ? editSerialParts[editSerialParts.length - 1] : nextSerial);
              const livePreview = generateLiveSkuPreview(formData.itemCategory, specs, previewSerial);

              return (
                <SkuPreviewCard
                  sku={livePreview.sku}
                  format={livePreview.format}
                  isValid={livePreview.isValid}
                  missingFields={livePreview.missingFields}
                  chips={livePreview.chips}
                  categoryName={formData.itemCategory === "INSTRUMENTATION" ? "Instrumentation & SCADA" : "Process Piping & Valves"}
                />
              );
            })()}

            {/* Section 1: Item Identification & Technical Specs */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px", flexWrap: "wrap", gap: "10px" }}>
                <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                  <Layers size={18} color="#1677ff" /> 1. Dynamic SKU Classification & Technical Specifications
                </h4>

                {/* Subsystem Selector Pill */}
                <div style={{ display: "flex", background: "#f1f5f9", padding: "4px", borderRadius: "8px", gap: "4px" }}>
                  {(modalMode !== "edit" || formData.itemCategory === "PIPING") && (
                  <button
                    type="button"
                    onClick={() => modalMode !== "edit" && handleCategorySwitch("PIPING")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      backgroundColor: formData.itemCategory === "PIPING" ? "#2563eb" : "transparent",
                      color: formData.itemCategory === "PIPING" ? "#ffffff" : "#64748b",
                      transition: "all 0.15s ease"
                    }}
                  >
                    Process Piping (PIP)
                  </button>
                  )}
                  {(modalMode !== "edit" || formData.itemCategory === "INSTRUMENTATION") && (
                  <button
                    type="button"
                    onClick={() => modalMode !== "edit" && handleCategorySwitch("INSTRUMENTATION")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      backgroundColor: formData.itemCategory === "INSTRUMENTATION" ? "#2563eb" : "transparent",
                      color: formData.itemCategory === "INSTRUMENTATION" ? "#ffffff" : "#64748b",
                      transition: "all 0.15s ease"
                    }}
                  >
                    Instrumentation (INS)
                  </button>
                  )}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: "600", color: "#334155", margin: 0 }}>
                      <Lock size={13} color="#64748b" /> SKU / Tag Number (Auto-Generated) *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(formData.tagNo);
                        setCopiedSku(true);
                        setTimeout(() => setCopiedSku(false), 2000);
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "11px",
                        color: copiedSku ? "#059669" : "#2563eb",
                        cursor: "pointer",
                        fontWeight: "600",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px"
                      }}
                    >
                      {copiedSku ? <Check size={12} /> : <Copy size={12} />}
                      {copiedSku ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    readOnly
                    value={formData.tagNo}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      backgroundColor: "#f8fafc",
                      fontFamily: "monospace",
                      fontWeight: "700",
                      color: "#0f172a",
                      cursor: "not-allowed",
                      boxSizing: "border-box"
                    }}
                  />
                  <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", display: "block" }}>
                    {formData.itemCategory === "INSTRUMENTATION"
                      ? "Format: INS-[TYPE]-[RANGE]-[CONNECTION]-[SERIAL]"
                      : "Format: PIP-[TYPE]-[MATERIAL]-[SIZE]-[PRESSURE_CLASS]-[SERIAL]"}
                  </span>
                </div>

                {formData.itemCategory === "PIPING" ? (
                  <>
                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Piping Type [TYPE] *
                      </label>
                      <select
                        required
                        value={formData.pipingType || ""}
                        onChange={(e) => updateSpecAndSku("pipingType", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Piping Type --</option>
                        {(masterData.PIPING?.TYPE || DEFAULT_MASTER_DATA.PIPING.TYPE).map(t => (
                          <option key={t.code} value={t.code}>{t.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Material Grade [MATERIAL] *
                      </label>
                      <select
                        required
                        value={formData.pipingMaterial || ""}
                        onChange={(e) => updateSpecAndSku("pipingMaterial", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Material Grade --</option>
                        {(masterData.PIPING?.MATERIAL || DEFAULT_MASTER_DATA.PIPING.MATERIAL).map(m => (
                          <option key={m.code} value={m.code}>{m.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Nominal Pipe Size (NPS) [SIZE] *
                      </label>
                      <select
                        required
                        value={formData.pipingSize || ""}
                        onChange={(e) => updateSpecAndSku("pipingSize", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Pipe Size --</option>
                        {(masterData.PIPING?.SIZE || DEFAULT_MASTER_DATA.PIPING.SIZE).map(s => (
                          <option key={s.code} value={s.code}>{s.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Pressure Rating Class [PRESSURE_CLASS] *
                      </label>
                      <select
                        required
                        value={formData.pressureClass || ""}
                        onChange={(e) => updateSpecAndSku("pressureClass", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Pressure Class --</option>
                        {(masterData.PIPING?.PRESSURE_CLASS || DEFAULT_MASTER_DATA.PIPING.PRESSURE_CLASS).map(p => (
                          <option key={p.code} value={p.code}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Instrument Sensor Type [TYPE] *
                      </label>
                      <select
                        required
                        value={formData.instrumentType || ""}
                        onChange={(e) => updateSpecAndSku("instrumentType", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Sensor Type --</option>
                        {(masterData.INSTRUMENTATION?.TYPE || DEFAULT_MASTER_DATA.INSTRUMENTATION.TYPE).map(t => (
                          <option key={t.code} value={t.code}>{t.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Measurement Range [RANGE] *
                      </label>
                      <select
                        required
                        value={formData.range || ""}
                        onChange={(e) => updateSpecAndSku("range", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Measurement Range --</option>
                        {(masterData.INSTRUMENTATION?.RANGE || DEFAULT_MASTER_DATA.INSTRUMENTATION.RANGE).map(r => (
                          <option key={r.code} value={r.code}>{r.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                        Process Connection [CONNECTION] *
                      </label>
                      <select
                        required
                        value={formData.connection || ""}
                        onChange={(e) => updateSpecAndSku("connection", e.target.value)}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                      >
                        <option value="">-- Select Connection --</option>
                        {(masterData.INSTRUMENTATION?.CONNECTION || DEFAULT_MASTER_DATA.INSTRUMENTATION.CONNECTION).map(c => (
                          <option key={c.code} value={c.code}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Category *
                  </label>
                  <select
                    required
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Category --</option>
                    <option value="Pipes & Tubing">Pipes & Tubing</option>
                    <option value="Manual Valves">Manual Valves (Ball / Butterfly)</option>
                    <option value="Pneumatic Valves">Pneumatic Actuated Valves</option>
                    <option value="Flame Arrestors & PRVs">Flame Arrestors & PRVs</option>
                    <option value="Flow Meters & Instrumentation">Flow Meters & Instrumentation</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Item Name & Technical Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 90° Long Radius Seamless Carbon Steel Pipe Elbow (2-Inch ANSI 150#)"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Material / Metallurgy *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Carbon Steel ASTM A106 Gr. B / SS 316L"
                    value={formData.material}
                    onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Size & Pressure Rating *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DN50 (2-Inch) ANSI 150# RF"
                    value={formData.sizeRating}
                    onChange={(e) => setFormData({ ...formData, sizeRating: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    End Connection Type *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Flanged ANSI 150# RF or 1/2-Inch NPT Threaded"
                    value={formData.endConnection}
                    onChange={(e) => setFormData({ ...formData, endConnection: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Operating Temperature Range
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. -20°C to +150°C"
                    value={formData.operatingTemp}
                    onChange={(e) => setFormData({ ...formData, operatingTemp: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Stock, Valuation & Process Unit */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Gauge size={18} color="#059669" /> 2. Inventory Quantities, Reorder Threshold & Line Reference
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Current Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 12"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Reorder Safety Threshold *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 4"
                    value={formData.reorderThreshold}
                    onChange={(e) => setFormData({ ...formData, reorderThreshold: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Unit Cost (₹ INR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 3500"
                    value={formData.unitCost}
                    onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Unit of Measurement *
                  </label>
                  <select
                    required
                    value={formData.uom}
                    onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select UOM --</option>
                    <option value="Units">Units</option>
                    <option value="Meters">Meters</option>
                    <option value="Lengths">Lengths</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Line Size
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2 inch / DN50"
                    value={formData.lineSize || ""}
                    onChange={(e) => setFormData({ ...formData, lineSize: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    P&ID Line / Process Unit Reference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Slurry Line 101 to CSTR Digester"
                    value={formData.pidLineRef}
                    onChange={(e) => setFormData({ ...formData, pidLineRef: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Location *
                  </label>
                  <select
                    required
                    disabled={plantScope.isPlantRestricted}
                    value={formData.plantLocation || (plantScope.isPlantRestricted ? plantScope.userPltNm : "")}
                    onChange={(e) => setFormData({ ...formData, plantLocation: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: plantScope.isPlantRestricted ? "#f8fafc" : "#ffffff", cursor: plantScope.isPlantRestricted ? "not-allowed" : "pointer", boxSizing: "border-box" }}
                    title={plantScope.isPlantRestricted ? "Assigned plant (auto-populated)" : "Select the plant for this item"}
                  >
                    <option value="">-- Select Plant Location --</option>
                    {plants.map(p => {
                      const name = p.pltNm || p.plantNm || p.name;
                      return <option key={p.pltId || p.plantId || p.id} value={name}>{name}</option>;
                    })}
                    {plantScope.isPlantRestricted && plantScope.userPltNm && !plants.some(p => (p.pltNm || p.plantNm || p.name) === plantScope.userPltNm) && (
                      <option value={plantScope.userPltNm}>{plantScope.userPltNm}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Warehouse Storage Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Instrument Store Room - Rack V1"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Approved Manufacturer / OEM
                  </label>
                  <input
                    type="text"
                    list="piping-supplier-options"
                    placeholder="e.g. L&T Valves / Endress+Hauser"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                  <datalist id="piping-supplier-options">
                    {supplierOptions.map(name => <option key={name} value={name} />)}
                  </datalist>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Engineering & Operating Notes
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div style={{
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
                  backgroundColor: "#1677ff",
                  color: "#ffffff",
                  fontWeight: "600",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(22, 119, 255, 0.25)"
                }}
              >
                <Save size={16} /> {modalMode === "add" ? "Save P&ID Hardware" : "Update Hardware"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Stats Grid */}
          <div className="inv-kpi-grid">
            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>
                <Layers size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Total P&ID Line Items</h3>
                <div className="inv-kpi-value">{spares.length} Spares</div>
                <p className="inv-kpi-subtext">Pipes, Valves, PRVs & Sensors</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                <Gauge size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Inventory Valuation</h3>
                <div className="inv-kpi-value">₹{(totalValuation / 100000).toFixed(2)} Lakhs</div>
                <p className="inv-kpi-subtext">Capital Mechanical Assets</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <Flame size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Safety Critical Units</h3>
                <div className="inv-kpi-value">{safetyCriticalCount} Items</div>
                <p className="inv-kpi-subtext">ATEX Flame Arrestors & PRVs</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: lowStockCount > 0 ? "#fef2f2" : "#f1f5f9", color: lowStockCount > 0 ? "#dc2626" : "#64748b" }}>
                <AlertTriangle size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Low Stock Warnings</h3>
                <div className="inv-kpi-value" style={{ color: lowStockCount > 0 ? "#dc2626" : "#0f172a" }}>
                  {lowStockCount} Spares
                </div>
                <p className="inv-kpi-subtext">Below Minimum Stock Level</p>
              </div>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div className="inv-controls-card">
            <div className="inv-controls-row">
              <div className="inv-search-box">
                <Search size={18} className="inv-search-icon" />
                <input
                  type="text"
                  className="inv-search-input"
                  placeholder="Search by P&ID Tag (P-101, BV-601, PRV), Material, Size, Line Ref, or Supplier..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="inv-filter-group">
                <select
                  className="inv-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="All">All P&ID Categories</option>
                  <option value="Pipes & Tubing">🚰 Pipes & Tubing (HDPE / Carbon / SS316)</option>
                  <option value="Manual Valves">🔘 Manual Valves (Ball / Butterfly)</option>
                  <option value="Pneumatic Valves">⚡ Pneumatic Actuated ESD Valves</option>
                  <option value="Flame Arrestors & PRVs">🔥 Flame Arrestors & Relief Valves</option>
                  <option value="Flow Meters & Instrumentation">📊 Thermal & Coriolis Flow Meters</option>
                </select>
              </div>
            </div>
          </div>

          {/* P&ID Spares Table */}
          <div className="inv-table-card">
            <div className="inv-table-wrapper">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>P&ID Tag & Description</th>
                    <th>Category</th>
                    <th>Material Metallurgy</th>
                    <th>Size & Pressure Rating</th>
                    <th>End Connection</th>
                    <th>Current Stock</th>
                    <th>P&ID Line Reference</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSpares.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                        No piping, valves, or instrumentation hardware match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredSpares.map((item) => {
                      const isLow = item.currentStock <= item.reorderThreshold;
                      return (
                        <tr key={item.id}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                          <td>
                            <div style={{ fontWeight: "700", color: "#0f172a" }}>{item.name}</div>
                            <div style={{ fontSize: "12px", color: "#1d4ed8", fontWeight: "700", fontFamily: "monospace" }}>{item.tagNo}</div>
                          </td>
                          <td>
                            <span className="inv-badge-category" style={{
                              backgroundColor: (item.category && item.category.includes("Flame")) ? "#fee2e2" : (item.category && item.category.includes("Pneumatic")) ? "#fef3c7" : (item.category && item.category.includes("Flow")) ? "#e0e7ff" : "#f1f5f9",
                              color: (item.category && item.category.includes("Flame")) ? "#b91c1c" : (item.category && item.category.includes("Pneumatic")) ? "#b45309" : (item.category && item.category.includes("Flow")) ? "#4338ca" : "#334155"
                            }}>
                              {item.category || "Valves"}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: "600", fontSize: "13px", color: "#334155" }}>{item.material}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>Temp: {item.operatingTemp}</div>
                          </td>
                          <td>
                            <span style={{ fontWeight: "700", fontSize: "13px", color: "#0f172a" }}>
                              {item.sizeRating}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: "12px", color: "#475569" }}>{item.endConnection}</span>
                          </td>
                          <td>
                            <div style={{ fontWeight: "800", color: isLow ? "#dc2626" : "#059669" }}>
                              {(Number(item.currentStock) || 0).toLocaleString()} {item.uom || "Units"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              Min: {(Number(item.reorderThreshold) || 0).toLocaleString()} {item.uom || "Units"}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: "12px", fontWeight: "600", color: "#1e293b" }}>{item.pidLineRef}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>Loc: {item.location}</div>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <TableActionMenu
                              actions={[
                                {
                                  label: "View Datasheet",
                                  icon: Eye,
                                  onClick: () => handleOpenDetail(item)
                                },
                                {
                                  label: "Edit Spare",
                                  icon: Edit2,
                                  hidden: !screenPerm.canEdit,
                                  onClick: () => handleOpenEdit(item)
                                },
                                {
                                  label: "Delete Spare",
                                  icon: Trash2,
                                  danger: true,
                                  hidden: !screenPerm.canDelete,
                                  onClick: () => handleDelete(item.id)
                                }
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

      {/* Engineering Datasheet Modal */}
      {isDetailModalOpen && selectedSpare && (
        <div className="inv-modal-overlay" onClick={() => setIsDetailModalOpen(false)}>
          <div className="inv-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "680px" }}>
            <div className="inv-modal-header" style={{ borderBottom: "2px solid #2563eb" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Gauge size={22} color="#2563eb" />
                <div>
                  <h2 style={{ margin: 0, fontSize: "18px" }}>P&ID Engineering Datasheet</h2>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Tag: {selectedSpare.tagNo}</span>
                </div>
              </div>
              <button className="inv-modal-close" onClick={() => setIsDetailModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="inv-modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "16px" }}>
                <div style={{ gridColumn: "span 2" }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Equipment Description</div>
                  <div style={{ fontWeight: "700", fontSize: "16px", color: "#0f172a" }}>{selectedSpare.name || selectedSpare.componentName || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Category</div>
                  <div style={{ fontWeight: "600", color: "#2563eb" }}>{selectedSpare.category || selectedSpare.valveType || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Size & Pressure Rating</div>
                  <div style={{ fontWeight: "700" }}>{selectedSpare.sizeRating || selectedSpare.pressureRating || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Material Metallurgy</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.material || selectedSpare.materialMoc || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>End Connection</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.endConnection}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Operating Temperature</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.operatingTemp || selectedSpare.tempRating || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Target Process Line</div>
                  <div style={{ fontWeight: "700", color: "#0f172a" }}>{selectedSpare.pidLineRef || selectedSpare.pndRef || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Stock on Hand</div>
                  <div style={{ fontWeight: "800", color: "#059669" }}>{selectedSpare.currentStock ?? selectedSpare.stockQty ?? 0} {selectedSpare.uom || ""}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Unit Replacement Cost</div>
                  <div style={{ fontWeight: "600" }}>₹{Number(selectedSpare.unitCost ?? selectedSpare.unit_cost ?? 0).toLocaleString()}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Line Size</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.lineSize || selectedSpare.line_size || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Reorder Threshold</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.reorderThreshold ?? selectedSpare.reorderPoint ?? "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Warehouse / Plant Location</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.location || selectedSpare.plantLocation || selectedSpare.plant_location || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>UOM</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.uom || "Units"}</div>
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Manufacturer / Supplier</div>
                  <div style={{ fontWeight: "600" }}>{selectedSpare.supplier}</div>
                </div>
                <div style={{ gridColumn: "span 2", backgroundColor: "#f8fafc", padding: "12px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Quality / Testing Compliance</div>
                  <div style={{ fontSize: "13px", color: "#334155", marginTop: "4px" }}>{selectedSpare.notes || "Standard API / IS compliant."}</div>
                </div>
              </div>
            </div>
            <div className="inv-modal-footer">
              <button type="button" className="inv-btn-secondary" onClick={() => setIsDetailModalOpen(false)}>
                Close Datasheet
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteId && (
        <div className="inv-modal-overlay" onClick={() => setConfirmDeleteId(null)}>
          <div className="inv-modal-content" style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
            <div className="inv-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <AlertTriangle size={20} color="#dc2626" />
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700" }}>Confirm P&amp;ID Deletion</h3>
              </div>
              <button className="inv-modal-close" onClick={() => setConfirmDeleteId(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="inv-modal-body" style={{ padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "14px", color: "#334155", lineHeight: 1.5 }}>
                Are you sure you want to delete this P&amp;ID hardware record?
              </p>
            </div>
            <div className="inv-modal-footer" style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" className="inv-btn-secondary" onClick={() => setConfirmDeleteId(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="inv-btn-primary"
                style={{ backgroundColor: "#dc2626", borderColor: "#dc2626" }}
                onClick={confirmDeleteSpare}
              >
                Delete Spare
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PipingInstrumentation;

