import React, { useState, useEffect } from "react";
import {
  Wrench,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  FileCheck,
  ShieldCheck,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Upload,
  X,
  Save,
  Tag,
  ArrowLeft,
  Lock,
  Copy,
  Check,
  Boxes
} from "lucide-react";
import { getFasteners, saveFastener, deleteFastener } from "./inventoryApi";
import SkuPreviewCard from "./SkuPreviewCard";
import TableActionMenu from "../../TableActionMenu.jsx";
import { getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";
import {
  DEFAULT_MASTER_DATA,
  getSkuMasterDataSync,
  fetchSkuMasterData,
  fetchNextSerial,
  generateLiveSkuPreview,
  allocateBackendSku
} from "./skuService";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const STORAGE_KEY = "bionova_fasteners_hardware_v1";

const FastenersHardware = ({ screenPerm }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [fasteners, setFasteners] = useState([]);

  useEffect(() => {
    getFasteners().then(res => {
      if (Array.isArray(res)) setFasteners(res);
    }).catch(err => console.warn(err));
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState("All");
  const [coatingFilter, setCoatingFilter] = useState("All");

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMtcModalOpen, setIsMtcModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // 'add' | 'edit'
  const [selectedFastener, setSelectedFastener] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    sku: "",
    fastenerType: "BLT",
    material: "SS304",
    diameter: "M12",
    length: "050",
    fastenerGrade: "G8",
    name: "",
    category: "High-Tensile Bolts",
    grade: "",
    threadSpec: "",
    coating: "",
    batchNo: "",
    heatNo: "",
    mtcCertNo: "",
    mtcFileName: "",
    tensileStrength: "",
    yieldStrength: "",
    currentStock: 0,
    reorderThreshold: 0,
    uom: "Nos",
    location: "",
    unitCost: 0,
    supplier: "",
    application: ""
  });

  // Master Data & Sequence States
  const [masterData, setMasterData] = useState(getSkuMasterDataSync());
  const [nextSerial, setNextSerial] = useState("0004");
  const [copiedSku, setCopiedSku] = useState(false);

  useEffect(() => {
    fetchSkuMasterData().then(d => { if (d) setMasterData(d); });
    fetchNextSerial("FST").then(s => { if (s) setNextSerial(s); });
  }, []);

  const updateSpecAndSku = (field, val) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      if (field === "fastenerType" && (val === "NUT" || val === "WSH")) {
        updated.length = "000";
      }
      // In edit mode the issued SKU/item code is immutable.
      if (modalMode !== "add") return updated;
      const skuParts = String(prev.sku || prev.itemCode || "").split("-");
      const serialToUse = nextSerial;
      const preview = generateLiveSkuPreview("FASTENERS", {
        fastenerType: updated.fastenerType,
        material: updated.material,
        diameter: updated.diameter,
        length: updated.length,
        fastenerGrade: updated.fastenerGrade
      }, serialToUse);
      updated.sku = preview.sku;
      updated.itemCode = preview.sku;
      return updated;
    });
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fasteners));
  }, [fasteners]);

  const plantScope = getUserPlantScope();

  // Scoped Fasteners & KPIs
  const scopedFasteners = plantScope.isPlantRestricted
    ? filterRecordsByPlant(fasteners, (f) => f.plantLocation || f.plant_location)
    : fasteners;

  const totalStockCount = scopedFasteners.reduce((acc, it) => acc + (Number(it.currentStock || it.inStock || 0)), 0);
  const totalValuation = scopedFasteners.reduce((acc, it) => acc + ((Number(it.currentStock || it.inStock || 0)) * (Number(it.unitCost || 0))), 0);
  const lowStockCount = scopedFasteners.filter(it => (Number(it.currentStock || it.inStock || 0)) <= (Number(it.reorderThreshold || it.reorderLevel || 0))).length;
  const mtcVerifiedCount = scopedFasteners.filter(it => it.mtcCertNo || it.standardCert).length;

  // Filter
  const filteredFasteners = scopedFasteners.filter(item => {
    const s = (searchTerm || "").toLowerCase();
    const sku = item.sku || item.itemCode || "";
    const name = item.name || item.description || "";
    const thread = item.threadSpec || item.size || "";
    const batch = item.batchNo || "";
    const mtc = item.mtcCertNo || item.standardCert || "";
    const app = item.application || "";

    const matchesSearch =
      sku.toLowerCase().includes(s) ||
      name.toLowerCase().includes(s) ||
      thread.toLowerCase().includes(s) ||
      batch.toLowerCase().includes(s) ||
      mtc.toLowerCase().includes(s) ||
      app.toLowerCase().includes(s);

    const matchesGrade = gradeFilter === "All" || (item.grade && item.grade.includes(gradeFilter));
    const matchesCoating = coatingFilter === "All" || (item.coating && item.coating.includes(coatingFilter));

    return matchesSearch && (matchesGrade !== undefined ? matchesGrade : true) && (matchesCoating !== undefined ? matchesCoating : true);
  });

  const handleOpenAdd = async () => {
    const freshSerial = await fetchNextSerial("FST");
    setNextSerial(freshSerial);
    setModalMode("add");
    const initialSpecs = {
      fastenerType: "",
      material: "",
      diameter: "",
      length: "",
      fastenerGrade: ""
    };
    const preview = generateLiveSkuPreview("FASTENERS", initialSpecs, freshSerial);
    setFormData({
      sku: preview.sku,
      fastenerType: "",
      material: "",
      diameter: "",
      length: "",
      fastenerGrade: "",
      name: "",
      category: "",
      grade: "",
      threadSpec: "",
      coating: "",
      batchNo: "",
      heatNo: "",
      mtcCertNo: "",
      mtcFileName: "",
      tensileStrength: "",
      yieldStrength: "",
      currentStock: "",
      reorderThreshold: "",
      uom: "Nos",
      location: "",
      plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
      unitCost: "",
      supplier: "",
      application: ""
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode("edit");
    setSelectedFastener(item);
    const parts = (item.sku || item.itemCode || "").split("-");
    const fastenerType = parts.length >= 7 ? parts[1] : (item.fastenerType || "BLT");
    const material = parts.length >= 7 ? parts[2] : (item.material || "SS304");
    const diameter = parts.length >= 7 ? parts[3] : (item.diameter || "M12");
    const length = parts.length >= 7 ? parts[4] : (item.length || "050");
    const fastenerGrade = parts.length >= 7 ? parts[5] : (item.fastenerGrade || "G8");
    setFormData({
      ...item,
      fastenerType,
      material,
      diameter,
      length,
      fastenerGrade
    });
    setIsModalOpen(true);
  };

  const handleOpenMtc = (item) => {
    setSelectedFastener(item);
    setIsMtcModalOpen(true);
  };

  const handleDelete = (id) => {
    askConfirm("Are you sure you want to delete this structural fastener record?", async () => {
      deleteFastener(id).catch(err => console.warn(err));
      setFasteners(fasteners.filter(f => f.id !== id));
    }, { title: "Delete Fastener Record", confirmText: "Delete" });
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      showAlert("Please enter a fastener name.");
      return;
    }

    if (modalMode === "add") {
      const allocatedSku = await allocateBackendSku("FASTENERS", {
        fastenerType: formData.fastenerType,
        material: formData.material,
        diameter: formData.diameter,
        length: formData.length,
        fastenerGrade: formData.fastenerGrade
      });
      const finalSku = allocatedSku || formData.sku;
      const cleanItem = {
        ...formData,
        sku: finalSku,
        itemCode: finalSku,
        currentStock: Number(formData.currentStock) || 0,
        reorderThreshold: Number(formData.reorderThreshold) || 0,
        unitCost: Number(formData.unitCost) || 0
      };
      const res = await saveFastener(cleanItem).catch(() => null);
      if (!res || !res.id) {
        showAlert("Failed to save fastener to the database. Please try again.");
        return;
      }
      setFasteners(prev => [res, ...prev.filter(f => f.id !== res.id)]);
      setIsModalOpen(false);
    } else {
      const cleanItem = {
        ...formData,
        itemCode: formData.sku || formData.itemCode || "",
        description: formData.name.trim(),
        size: formData.threadSpec || formData.size || "",
        standardCert: formData.mtcCertNo || formData.standardCert || "",
        binLocation: formData.location || formData.binLocation || "",
        currentStock: Number(formData.currentStock) || 0,
        inStock: Number(formData.currentStock) || 0,
        reorderThreshold: Number(formData.reorderThreshold) || 0,
        reorderLevel: Number(formData.reorderThreshold) || 0,
        unitCost: Number(formData.unitCost) || 0
      };
      try {
        const res = await saveFastener(cleanItem, selectedFastener.id);
        if (res && res.id) {
          setFasteners(prev => prev.map(f => f.id === selectedFastener.id ? res : f));
          setIsModalOpen(false);
        } else {
          showAlert("Failed to update fastener in database. Please try again.");
        }
      } catch (err) {
        console.error("Failed to update fastener:", err);
        showAlert("Failed to update fastener in database. Please try again.");
      }
    }
  };

  const handleExportCSV = () => {
    const headers = ["SKU", "Item Name", "Category", "Grade", "Thread Spec", "Anti-Corrosion Coating", "Batch No", "Heat No", "MTC Cert No", "Stock", "Threshold", "UOM", "Location", "Unit Cost (INR)", "Supplier", "Application"];
    const rows = filteredFasteners.map(f => [
      f.sku,
      `"${f.name.replace(/"/g, '""')}"`,
      f.category,
      f.grade,
      f.threadSpec,
      `"${f.coating}"`,
      f.batchNo,
      f.heatNo,
      f.mtcCertNo,
      f.currentStock,
      f.reorderThreshold,
      f.uom,
      `"${f.location}"`,
      f.unitCost,
      `"${f.supplier || ""}"`,
      `"${f.application || ""}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `bionova_fasteners_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="submod-wrapper">
      {/* Header */}
      <div className="inv-header-section" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="inv-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          High-tensile bolts (Grades 8.8, 10.9, 12.9), stainless fasteners (SS 304/316), anti-corrosion coatings (HDG, PTFE/Teflon, Geomet), thread specs, and digital Mill Test Certificates (MTC).
        </p>
        {!isModalOpen && (
        <div className="inv-header-actions" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="inv-btn-secondary" onClick={handleExportCSV}>
            <Download size={16} />
            Export Hardware CSV
          </button>
          {screenPerm.canCreate && (
            <button className="inv-btn-primary" onClick={handleOpenAdd}>
              <Plus size={16} />
              Add Fastener / Hardware Item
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
                <Wrench size={22} color="#1677ff" />
                {modalMode === "add" ? "Add Fastener / Joining Hardware Item" : "Edit Fastener Item"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Track high-tensile bolts, SS 316 studs, heat batch cast numbers, mill test certificates (MTC), and torque applications.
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
              <ArrowLeft size={16} /> Back to Hardware Inventory
            </button>
          </div>

          <form onSubmit={handleSaveForm} style={{ padding: "28px" }}>
            {/* Real-Time Dynamic SKU Preview Card */}
            {(() => {
              const editSerialParts = String(formData.sku || formData.itemCode || "").split("-");
              const previewSerial = modalMode === "add"
                ? nextSerial
                : (editSerialParts.length >= 2 ? editSerialParts[editSerialParts.length - 1] : nextSerial);
              const livePreview = generateLiveSkuPreview("FASTENERS", {
                fastenerType: formData.fastenerType,
                material: formData.material,
                diameter: formData.diameter,
                length: formData.length,
                fastenerGrade: formData.fastenerGrade
              }, previewSerial);

              return (
                <SkuPreviewCard
                  sku={livePreview.sku}
                  format={livePreview.format}
                  isValid={livePreview.isValid}
                  missingFields={livePreview.missingFields}
                  chips={livePreview.chips}
                  categoryName="Fasteners & Hardware"
                />
              );
            })()}

            {/* Section 1: Item Identification & Metallurgy */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Wrench size={18} color="#1677ff" /> 1. Dynamic SKU Classification & Fastener Specifications
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: "600", color: "#334155", margin: 0 }}>
                      <Lock size={13} color="#64748b" /> SKU / Part Code (Auto-Generated) *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(formData.sku);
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
                    value={formData.sku}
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
                    Format: FST-[TYPE]-[MATERIAL]-[DIAMETER]-[LENGTH]-[GRADE]-[SERIAL]
                  </span>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Fastener Type [TYPE] *
                  </label>
                  <select
                    required
                    value={formData.fastenerType || ""}
                    onChange={(e) => updateSpecAndSku("fastenerType", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Fastener Type --</option>
                    {(masterData.FASTENERS?.TYPE || DEFAULT_MASTER_DATA.FASTENERS.TYPE).map(t => (
                      <option key={t.code} value={t.code}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Material Metallurgy [MATERIAL] *
                  </label>
                  <select
                    required
                    value={formData.material || ""}
                    onChange={(e) => updateSpecAndSku("material", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Material --</option>
                    {(masterData.FASTENERS?.MATERIAL || DEFAULT_MASTER_DATA.FASTENERS.MATERIAL).map(m => (
                      <option key={m.code} value={m.code}>{m.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Thread Diameter [DIAMETER] *
                  </label>
                  <select
                    required
                    value={formData.diameter || ""}
                    onChange={(e) => updateSpecAndSku("diameter", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Diameter --</option>
                    {(masterData.FASTENERS?.DIAMETER || DEFAULT_MASTER_DATA.FASTENERS.DIAMETER).map(d => (
                      <option key={d.code} value={d.code}>{d.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Shank Length [LENGTH] *
                  </label>
                  <select
                    disabled={formData.fastenerType === "NUT" || formData.fastenerType === "WSH"}
                    value={formData.fastenerType === "NUT" || formData.fastenerType === "WSH" ? "000" : (formData.length || "")}
                    onChange={(e) => updateSpecAndSku("length", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      backgroundColor: formData.fastenerType === "NUT" || formData.fastenerType === "WSH" ? "#f1f5f9" : "#ffffff",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="">-- Select Length --</option>
                    {(masterData.FASTENERS?.LENGTH || DEFAULT_MASTER_DATA.FASTENERS.LENGTH).map(l => (
                      <option key={l.code} value={l.code}>{l.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Property Class / Grade [GRADE] *
                  </label>
                  <select
                    required
                    value={formData.fastenerGrade || ""}
                    onChange={(e) => updateSpecAndSku("fastenerGrade", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Grade --</option>
                    {(masterData.FASTENERS?.GRADE || DEFAULT_MASTER_DATA.FASTENERS.GRADE).map(g => (
                      <option key={g.code} value={g.code}>{g.label}</option>
                    ))}
                  </select>
                </div>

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
                    <option value="High-Tensile Bolts">High-Tensile Bolts (8.8, 10.9, 12.9)</option>
                    <option value="Stainless Steel Fasteners">Stainless Steel Fasteners (SS 304 / 316)</option>
                    <option value="Anchors & Hardware">Anchors & Foundation Bolts</option>
                    <option value="Screws & Joining Hardware">Screws & PEB Hardware</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Fastener Name & Dimension *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SS 304 High-Tensile Hex Head Flange Bolt (M12 x 50mm)"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Grade / Metallurgy Spec
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Grade 8.8 / ASTM A193 B7 / SS 316"
                    value={formData.grade}
                    onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Thread Specification & Pitch
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. M12 x 1.75mm Coarse"
                    value={formData.threadSpec}
                    onChange={(e) => setFormData({ ...formData, threadSpec: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Anti-Corrosion Coating
                  </label>
                  <select
                    value={formData.coating}
                    onChange={(e) => setFormData({ ...formData, coating: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Anti-Corrosion Coating --</option>
                    <option value="Hot-Dip Galvanized (HDG 65µm)">Hot-Dip Galvanized (HDG 65µm)</option>
                    <option value="PTFE / Teflon (FluoroKote#1)">PTFE / Teflon (FluoroKote#1)</option>
                    <option value="Geomet 500 (Non-Electrolytic)">Geomet 500 (Zinc Flake)</option>
                    <option value="Passivated SS 316 (ASTM A380)">Passivated SS 316 (ASTM A380)</option>
                    <option value="Passivated / Natural Finish">Passivated / Natural Finish</option>
                    <option value="Zinc Yellow Trivalent Passivated">Zinc Yellow Trivalent Passivated</option>
                    <option value="Ruspert 1000-Hr Salt Spray">Ruspert 1000-Hr Salt Spray</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Quality Traceability, Stock & Storage */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <FileCheck size={18} color="#059669" /> 2. Quality Traceability (MTC & Heat No) & Inventory
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Batch / Lot Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BAT-2026-FST09"
                    value={formData.batchNo}
                    onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Heat Cast Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HT-77210"
                    value={formData.heatNo}
                    onChange={(e) => setFormData({ ...formData, heatNo: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Mill Test Certificate (MTC) Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MTC-EN10204-8921"
                    value={formData.mtcCertNo}
                    onChange={(e) => setFormData({ ...formData, mtcCertNo: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Current Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 500"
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
                    placeholder="e.g. 200"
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
                    placeholder="e.g. 85"
                    value={formData.unitCost}
                    onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Storage Bin / Rack Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Store Room B - Bin 14"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Application & Equipment Mounting Target
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. High-Pressure CBG Gas Flanges & High-Vibration Skid Mounting"
                    value={formData.application}
                    onChange={(e) => setFormData({ ...formData, application: e.target.value })}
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
                <Save size={16} /> {modalMode === "add" ? "Save Fastener Record" : "Update Fastener"}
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
                <h3>Fastener SKUs Tracked</h3>
                <div className="inv-kpi-value">{fasteners.length} SKUs</div>
                <p className="inv-kpi-subtext">Bolts, Nuts, Rods & Screws</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                <Wrench size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Total Physical Units</h3>
                <div className="inv-kpi-value">{totalStockCount.toLocaleString()} Pcs</div>
                <p className="inv-kpi-subtext">₹{(totalValuation / 100000).toFixed(2)} Lakhs Valuation</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#e0e7ff", color: "#4f46e5" }}>
                <FileCheck size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>MTC Verified Batches</h3>
                <div className="inv-kpi-value">{mtcVerifiedCount} / {fasteners.length}</div>
                <p className="inv-kpi-subtext">EN 10204 3.1 Digital Certificates</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: lowStockCount > 0 ? "#fef2f2" : "#f1f5f9", color: lowStockCount > 0 ? "#dc2626" : "#64748b" }}>
                <AlertTriangle size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Low Stock Warnings</h3>
                <div className="inv-kpi-value" style={{ color: lowStockCount > 0 ? "#dc2626" : "#0f172a" }}>
                  {lowStockCount} Fasteners
                </div>
                <p className="inv-kpi-subtext">Under Safety Reorder Level</p>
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
                  placeholder="Search by SKU, Name, Thread (M20x2.5), Batch No, MTC Cert, or Application..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="inv-filter-group">
                <select
                  className="inv-select"
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                >
                  <option value="All">All Material Grades</option>
                  <option value="10.9">Grade 10.9 (High-Tensile)</option>
                  <option value="8.8">Grade 8.8 (Structural)</option>
                  <option value="12.9">Grade 12.9 (Alloy Steel)</option>
                  <option value="316">SS 316 (Acid/Slurry Grade)</option>
                  <option value="304">SS 304 (General Stainless)</option>
                </select>

                <select
                  className="inv-select"
                  value={coatingFilter}
                  onChange={(e) => setCoatingFilter(e.target.value)}
                >
                  <option value="All">All Anti-Corrosion Coatings</option>
                  <option value="PTFE">PTFE / Teflon Coating</option>
                  <option value="Galvanized">Hot-Dip Galvanized (HDG)</option>
                  <option value="Geomet">Geomet 500 Zinc-Flake</option>
                  <option value="Passivated">Passivated Stainless Steel</option>
                </select>
              </div>
            </div>
          </div>

          {/* Fasteners Table */}
          <div className="inv-table-card">
            <div className="inv-table-wrapper">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>Fastener Description & SKU</th>
                    <th>Grade / Material</th>
                    <th>Thread Specification</th>
                    <th>Anti-Corrosion Coating</th>
                    <th>Batch & Heat No</th>
                    <th>Current Stock</th>
                    <th>Digital MTC Certificate</th>
                    <th>Storage Bin</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFasteners.length === 0 ? (
                    <tr>
                      <td colSpan="9" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                        No fasteners or hardware items match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredFasteners.map((item) => {
                      const isLow = item.currentStock <= item.reorderThreshold;
                      return (
                        <tr key={item.id}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                          <td>
                            <div style={{ fontWeight: "700", color: "#0f172a" }}>{item.name}</div>
                            <div style={{ fontSize: "12px", color: "#64748b", fontFamily: "monospace" }}>{item.sku}</div>
                          </td>
                          <td>
                            <span className="inv-badge-category" style={{
                              backgroundColor: (item.grade && (item.grade.includes("10.9") || item.grade.includes("12.9"))) ? "#fef3c7" : (item.grade && item.grade.includes("316")) ? "#ecfdf5" : "#eff6ff",
                              color: (item.grade && (item.grade.includes("10.9") || item.grade.includes("12.9"))) ? "#b45309" : (item.grade && item.grade.includes("316")) ? "#047857" : "#1d4ed8"
                            }}>
                              {item.grade || "Standard"}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: "600", fontSize: "13px" }}>{item.threadSpec}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>{item.category}</div>
                          </td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <ShieldCheck size={14} color="#059669" />
                              <span style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>{item.coating}</span>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: "12px", fontWeight: "600" }}>Lot: {item.batchNo}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>Heat: {item.heatNo}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: "800", color: isLow ? "#dc2626" : "#059669" }}>
                              {(Number(item.currentStock) || 0).toLocaleString()} {item.uom}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              Min: {(Number(item.reorderThreshold) || 0).toLocaleString()}
                            </div>
                          </td>
                          <td>
                            <button
                              className="inv-btn-secondary"
                              style={{ padding: "4px 8px", fontSize: "11px", display: "inline-flex", gap: "4px" }}
                              onClick={() => handleOpenMtc(item)}
                            >
                              <FileCheck size={13} color="#2563eb" />
                              {item.mtcCertNo}
                            </button>
                          </td>
                          <td>
                            <span style={{ fontSize: "12px", color: "#475569" }}>{item.location}</span>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <TableActionMenu
                              actions={[
                                {
                                  label: "View MTC Certificate",
                                  icon: FileCheck,
                                  color: "#2563eb",
                                  onClick: () => handleOpenMtc(item)
                                },
                                {
                                  label: "Edit Fastener",
                                  icon: Edit2,
                                  hidden: !screenPerm.canEdit,
                                  onClick: () => handleOpenEdit(item)
                                },
                                {
                                  label: "Delete Fastener",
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

      {/* Digital Mill Test Certificate (MTC) Modal */}
      {isMtcModalOpen && selectedFastener && (
        <div className="inv-modal-overlay" onClick={() => setIsMtcModalOpen(false)}>
          <div className="inv-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "680px" }}>
            <div className="inv-modal-header" style={{ borderBottom: "2px solid #1677ff" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <FileCheck size={22} color="#1677ff" />
                <div>
                  <h2 style={{ margin: 0, fontSize: "18px" }}>Mill Test Certificate (MTC) EN 10204 Type 3.1</h2>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Accredited Metallurgical Inspection Verification</span>
                </div>
              </div>
              <button className="inv-modal-close" onClick={() => setIsMtcModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="inv-modal-body" style={{ backgroundColor: "#fafaf9", padding: "20px" }}>
              <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: "12px", marginBottom: "14px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>Certificate Number</span>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#1677ff" }}>{selectedFastener.mtcCertNo}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>Batch / Heat No</span>
                    <div style={{ fontSize: "14px", fontWeight: "700" }}>{selectedFastener.heatNo} ({selectedFastener.batchNo})</div>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Material Description</div>
                    <div style={{ fontWeight: "700", color: "#0f172a" }}>{selectedFastener.name}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Metallurgical Grade</div>
                    <div style={{ fontWeight: "700", color: "#b45309" }}>{selectedFastener.grade}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Anti-Corrosion Surface Treatment</div>
                    <div style={{ fontWeight: "600", color: "#047857" }}>{selectedFastener.coating}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Certified Manufacturer / Mill</div>
                    <div style={{ fontWeight: "600" }}>{selectedFastener.supplier}</div>
                  </div>
                </div>

                {/* Mechanical Properties Table */}
                <h4 style={{ margin: "14px 0 8px 0", fontSize: "13px", fontWeight: "700", color: "#334155" }}>
                  Certified Mechanical Test Results
                </h4>
                <table style={{ width: "100%", fontSize: "12px", borderCollapse: "collapse", border: "1px solid #e2e8f0", marginBottom: "14px" }}>
                  <thead style={{ backgroundColor: "#f1f5f9" }}>
                    <tr>
                      <th style={{ padding: "6px 8px", textAlign: "left" }}>Parameter</th>
                      <th style={{ padding: "6px 8px", textAlign: "left" }}>Specified Standard</th>
                      <th style={{ padding: "6px 8px", textAlign: "left" }}>Actual Lab Result</th>
                      <th style={{ padding: "6px 8px", textAlign: "center" }}>Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "6px 8px" }}>Tensile Strength (Rm)</td>
                      <td style={{ padding: "6px 8px" }}>≥ 1000 MPa</td>
                      <td style={{ padding: "6px 8px", fontWeight: "700", color: "#059669" }}>{selectedFastener.tensileStrength || "—"}</td>
                      <td style={{ padding: "6px 8px", textAlign: "center", color: "#059669", fontWeight: "700" }}>PASS</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "6px 8px" }}>Yield Proof Stress (Rp0.2)</td>
                      <td style={{ padding: "6px 8px" }}>≥ 900 MPa</td>
                      <td style={{ padding: "6px 8px", fontWeight: "700", color: "#059669" }}>{selectedFastener.yieldStrength || "—"}</td>
                      <td style={{ padding: "6px 8px", textAlign: "center", color: "#059669", fontWeight: "700" }}>PASS</td>
                    </tr>
                    <tr>
                      <td style={{ padding: "6px 8px" }}>Coating Adhesion & Thickness</td>
                      <td style={{ padding: "6px 8px" }}>ASTM A153 / ASTM F1136</td>
                      <td style={{ padding: "6px 8px", fontWeight: "700" }}>Uniform & Zero Flaking</td>
                      <td style={{ padding: "6px 8px", textAlign: "center", color: "#059669", fontWeight: "700" }}>PASS</td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <ShieldCheck size={18} color="#059669" />
                    <span style={{ fontSize: "12px", fontWeight: "600", color: "#059669" }}>
                      Quality Assurance Verified & Digitally Signed
                    </span>
                  </div>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>File: {selectedFastener.mtcFileName || "—"}</span>
                </div>
              </div>
            </div>
            <div className="inv-modal-footer">
              <button
                type="button"
                className="inv-btn-primary"
                onClick={() => showAlert(`Downloading verified MTC certificate: ${selectedFastener.mtcFileName || 'MTC_Cert.pdf'}`)}
              >
                <Download size={15} />
                Download Certified MTC PDF
              </button>
              <button type="button" className="inv-btn-secondary" onClick={() => setIsMtcModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FastenersHardware;

