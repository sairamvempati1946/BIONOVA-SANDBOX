import React, { useState, useEffect } from "react";
import {
  Building2,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  HardHat,
  Layers,
  CheckCircle2,
  AlertTriangle,
  PackageX,
  X,
  Save,
  ArrowUpDown,
  Calendar,
  Building,
  ArrowLeft,
  Lock,
  Copy,
  Check,
  Boxes,
  Tag
} from "lucide-react";
import { getCivilMaterials, saveCivilMaterial, deleteCivilMaterial } from "./inventoryApi";
import SkuPreviewCard from "./SkuPreviewCard";
import TableActionMenu from "../../TableActionMenu.jsx";
import { getUserPlantScope, filterRecordsByPlant, fetchActivePlants } from "../../../utils/plantContext";
import {
  DEFAULT_MASTER_DATA,
  getSkuMasterDataSync,
  fetchSkuMasterData,
  fetchNextSerial,
  generateLiveSkuPreview,
  allocateBackendSku
} from "./skuService";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

// UOM options allowed per material category. The UOM dropdown only offers
// these for the selected category (previously every UOM was always shown).
const ALL_UOMS = ["MT", "Cu.m", "Bags (50Kg)", "Lengths", "Kg", "Nos"];
const CATEGORY_UOM_MAP = {
  "Concrete Grades": ["Cu.m"],
  "TMT Rebars": ["MT", "Lengths", "Kg"],
  "Structural Steel": ["MT", "Lengths", "Kg"],
  "Cement & Aggregates": ["Bags (50Kg)", "Cu.m", "MT"],
  "Mechanical Equipment": ["Nos"],
  "Electrical & Power": ["Nos"]
};
const getUomOptionsForCategory = (category) => CATEGORY_UOM_MAP[category] || ALL_UOMS;

const CivilMaterialsBOM = ({ screenPerm }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [materials, setMaterials] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [plants, setPlants] = useState([]);

  useEffect(() => {
    getCivilMaterials().then(res => {
      if (Array.isArray(res)) setMaterials(res);
    }).catch(err => console.warn(err));
    fetchActivePlants().then(setPlants).catch(() => setPlants([]));
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // 'add' | 'edit'
  const [selectedMaterial, setSelectedMaterial] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    code: "",
    discipline: "",
    item: "",
    specification: "",
    name: "",
    category: "",
    gradeSpec: "",
    uom: "",
    bomRequiredQty: 0,
    procuredQty: 0,
    currentStock: 0,
    allocatedQty: 0,
    allocatedStructure: "",
    yardLocation: "",
    unitCost: 0,
    supplier: "",
    status: "",
    notes: ""
  });

  // Master Data & Sequence States
  const [masterData, setMasterData] = useState(getSkuMasterDataSync());
  const [nextSerial, setNextSerial] = useState("0004");
  const [copiedSku, setCopiedSku] = useState(false);

  useEffect(() => {
    fetchSkuMasterData().then(d => { if (d) setMasterData(d); });
    fetchNextSerial("PCB").then(s => { if (s) setNextSerial(s); });
  }, []);

  const updateSpecAndSku = (field, val) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      // Dependent selections must not survive a discipline/item change:
      // Item Codes are filtered by discipline, so clear a now-invalid item
      // (and its specification) instead of keeping a stale SKU segment.
      if (field === "discipline") {
        updated.item = "";
        updated.specification = "";
      } else if (field === "item") {
        updated.specification = "";
      }
      // In edit mode the issued spec code is immutable.
      if (modalMode !== "add") return updated;
      const skuParts = String(prev.code || prev.sku || "").split("-");
      const serialToUse = nextSerial;
      const preview = generateLiveSkuPreview("CIVIL_BOM", {
        discipline: updated.discipline,
        item: updated.item,
        specification: updated.specification
      }, serialToUse);
      updated.code = preview.sku;
      updated.sku = preview.sku;
      updated.specCode = preview.sku;
      return updated;
    });
  };

  // Usage allocation state
  const [usageQty, setUsageQty] = useState("");
  const [usageStructure, setUsageStructure] = useState("");

  // Materials are loaded from the API on mount; do not mirror the initial
  // empty array into localStorage (it overwrote the cache before fetch).

  const plantScope = getUserPlantScope();

  // Scoped Materials & KPIs
  const scopedMaterials = plantScope.isPlantRestricted
    ? filterRecordsByPlant(materials, (m) => m.plantLocation || m.plant_location)
    : materials;

  const totalBOMValue = scopedMaterials.reduce((acc, it) => acc + (it.procuredQty * it.unitCost), 0);
  const totalStockValue = scopedMaterials.reduce((acc, it) => acc + (it.currentStock * it.unitCost), 0);
  const criticalCount = scopedMaterials.filter(it => it.status === "Critical Shortage").length;
  const reorderCount = scopedMaterials.filter(it => it.status === "Reorder Needed").length;

  // Filter
  const filteredMaterials = scopedMaterials.filter(item => {
    const s = (searchTerm || "").toLowerCase();
    const code = item.code || item.specCode || item.sku || "";
    const name = item.name || item.materialName || "";
    const grade = item.gradeSpec || "";
    const struct = item.allocatedStructure || item.targetStructure || item.stage || "";
    const sup = item.supplier || "";

    const matchesSearch =
      code.toLowerCase().includes(s) ||
      name.toLowerCase().includes(s) ||
      grade.toLowerCase().includes(s) ||
      struct.toLowerCase().includes(s) ||
      sup.toLowerCase().includes(s);

    const itemCat = item.category || item.stage || "";
    const matchesCategory = categoryFilter === "All" || itemCat === categoryFilter;
    const itemStatus = item.status || item.deliveryStatus || "";
    const matchesStatus = statusFilter === "All" || itemStatus === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleOpenAddModal = async () => {
    const freshSerial = await fetchNextSerial("PCB");
    setNextSerial(freshSerial);
    setModalMode("add");
    const initialSpecs = {
      discipline: "",
      item: "",
      specification: ""
    };
    const preview = generateLiveSkuPreview("CIVIL_BOM", initialSpecs, freshSerial);
    setFormData({
      code: preview.sku,
      discipline: "",
      item: "",
      specification: "",
      name: "",
      category: "",
      gradeSpec: "",
      uom: "",
      bomRequiredQty: "",
      procuredQty: "",
      currentStock: "",
      allocatedQty: "",
      allocatedStructure: "",
      yardLocation: "",
      plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
      unitCost: "",
      supplier: "",
      status: "",
      notes: ""
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setModalMode("edit");
    setSelectedMaterial(item);
    const parts = (item.code || item.sku || "").split("-");
    const discipline = parts.length >= 5 ? parts[1] : (item.discipline || "CIV");
    const itemCode = parts.length >= 5 ? parts[2] : (item.item || "CON");
    const specification = parts.length >= 5 ? parts[3] : (item.specification || "001");
    setFormData({
      ...item,
      yardLocation: item.yardLocation || item.storageLocation || item.plantLocation || "",
      discipline,
      item: itemCode,
      specification
    });
    setIsModalOpen(true);
  };

  const handleOpenDetailModal = (item) => {
    setSelectedMaterial(item);
    setIsDetailModalOpen(true);
  };

  const handleOpenUsageModal = (item) => {
    setSelectedMaterial(item);
    setUsageQty("");
    setUsageStructure(item.allocatedStructure || "");
    setIsUsageModalOpen(true);
  };

  const handleDelete = (id) => {
    setConfirmDeleteId(id);
  };

  const confirmDeleteMaterial = () => {
    if (!confirmDeleteId) return;
    deleteCivilMaterial(confirmDeleteId).catch(err => console.warn(err));
    setMaterials(materials.filter(m => m.id !== confirmDeleteId));
    setConfirmDeleteId(null);
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!formData.discipline || !formData.item || !formData.specification) {
      showAlert("Please select Discipline, Item, and Specification.");
      return;
    }
    if (!formData.name?.trim()) {
      showAlert("Please enter a valid Material Name.");
      return;
    }
    if (!formData.category) {
      showAlert("Please select a Category.");
      return;
    }
    if (!formData.gradeSpec?.trim()) {
      showAlert("Please enter Engineering Grade / Standard.");
      return;
    }
    if (!formData.uom) {
      showAlert("Please select a Unit of Measure (UOM).");
      return;
    }
    if (!formData.plantLocation && !plantScope.userPltNm) {
      showAlert("Please select a Plant Location.");
      return;
    }

    const numericFields = [
      { label: "BOM Required Qty", val: formData.bomRequiredQty },
      { label: "Procured Qty", val: formData.procuredQty },
      { label: "Current Stock", val: formData.currentStock },
      { label: "Allocated Qty", val: formData.allocatedQty },
      { label: "Unit Cost", val: formData.unitCost }
    ];
    for (const nf of numericFields) {
      if (nf.val !== "" && nf.val !== null && nf.val !== undefined) {
        const num = Number(nf.val);
        if (isNaN(num) || num < 0) {
          showAlert(`${nf.label} must be a valid non-negative number.`);
          return;
        }
      }
    }
    const requiredQty = Number(formData.bomRequiredQty) || 0;
    const stockQty = Number(formData.currentStock) || 0;
    const computedStatus = stockQty <= 0
      ? "Critical Shortage"
      : stockQty < requiredQty * 0.15
        ? "Reorder Needed"
        : "Adequate";

    if (modalMode === "add") {
      try {
        const allocatedSku = await allocateBackendSku("CIVIL_BOM", {
          discipline: formData.discipline,
          item: formData.item,
          specification: formData.specification
        });
        const finalCode = allocatedSku || formData.code;
        const cleanItem = {
          ...formData,
          code: finalCode,
          sku: finalCode,
          specCode: finalCode,
          name: formData.name.trim(),
          materialName: formData.name.trim(),
          stage: formData.category,
          gradeSpec: formData.gradeSpec.trim(),
          bomRequiredQty: Number(formData.bomRequiredQty) || 0,
          plannedQty: Number(formData.bomRequiredQty) || 0,
          procuredQty: Number(formData.procuredQty) || 0,
          currentStock: Number(formData.currentStock) || 0,
          allocatedQty: Number(formData.allocatedQty) || 0,
          issuedQty: Number(formData.allocatedQty) || 0,
          unitCost: Number(formData.unitCost) || 0,
          costPerUnit: Number(formData.unitCost) || 0,
          targetStructure: formData.allocatedStructure || "",
          plantLocation: formData.plantLocation || (plantScope.isPlantRestricted ? plantScope.userPltNm : ""),
          status: computedStatus,
          deliveryStatus: computedStatus
        };
        const res = await saveCivilMaterial(cleanItem);
        if (res && res.id) {
          setMaterials(prev => [res, ...prev.filter(m => m.id !== res.id)]);
          setIsModalOpen(false);
        } else {
          showAlert("Failed to save BOM item to database. Please try again.");
        }
      } catch (err) {
        console.error("Failed to save civil material:", err);
        showAlert("Failed to save BOM item to database. Please try again.");
      }
    } else {
      try {
        const cleanItem = {
          ...formData,
          code: formData.code || formData.specCode || "",
          sku: formData.code || formData.sku || formData.specCode || "",
          specCode: formData.code || formData.specCode || "",
          name: formData.name.trim(),
          materialName: formData.name.trim(),
          stage: formData.category,
          gradeSpec: formData.gradeSpec.trim(),
          bomRequiredQty: Number(formData.bomRequiredQty) || 0,
          plannedQty: Number(formData.bomRequiredQty) || 0,
          procuredQty: Number(formData.procuredQty) || 0,
          currentStock: Number(formData.currentStock) || 0,
          allocatedQty: Number(formData.allocatedQty) || 0,
          issuedQty: Number(formData.allocatedQty) || 0,
          unitCost: Number(formData.unitCost) || 0,
          costPerUnit: Number(formData.unitCost) || 0,
          targetStructure: formData.allocatedStructure || "",
          allocatedStructure: formData.allocatedStructure || "",
          plantLocation: formData.plantLocation || (plantScope.isPlantRestricted ? plantScope.userPltNm : ""),
          status: computedStatus,
          deliveryStatus: computedStatus
        };
        const res = await saveCivilMaterial(cleanItem, selectedMaterial.id);
        if (!res) {
          showAlert("Failed to update BOM item in database. Please try again.");
          getCivilMaterials().then((data) => { if (Array.isArray(data)) setMaterials(data); }).catch(() => {});
          return;
        }
        // Reflect the persisted record (including the updated SKU code and
        // material attributes returned by the backend) in the list view.
        setMaterials(prev => prev.map(m => String(m.id) === String(selectedMaterial.id) ? { ...m, ...cleanItem, ...res, id: selectedMaterial.id } : m));
        setIsModalOpen(false);
      } catch (err) {
        console.error("Failed to update civil material:", err);
        showAlert("Failed to update BOM item in database. Please try again.");
      }
    }
  };

  const handleSaveUsage = (e) => {
    e.preventDefault();
    const qty = Number(usageQty);
    if (!qty || qty <= 0) return;

    if (qty > selectedMaterial.currentStock) {
      showAlert(`Error: Allocation quantity (${qty} ${selectedMaterial.uom}) exceeds current yard stock (${selectedMaterial.currentStock} ${selectedMaterial.uom}).`);
      return;
    }

    const updated = materials.map(m => {
      if (m.id === selectedMaterial.id) {
        const newStock = m.currentStock - qty;
        const newAllocated = m.allocatedQty + qty;
        const newStatus = newStock <= 0 ? "Critical Shortage" : newStock < (m.bomRequiredQty * 0.15) ? "Reorder Needed" : "Adequate";
        const itemObj = {
          ...m,
          currentStock: newStock,
          allocatedQty: newAllocated,
          allocatedStructure: usageStructure,
          status: newStatus
        };
        saveCivilMaterial(itemObj, m.id).catch(err => console.warn(err));
        return itemObj;
      }
      return m;
    });
    setMaterials(updated);
    setIsUsageModalOpen(false);
  };

  const handleExportCSV = () => {
    const headers = ["Material Code", "Name", "Category", "Grade / Standard", "Unit", "BOM Required", "Procured", "Current Stock", "Allocated Qty", "Allocated Structure", "Yard Location", "Unit Cost (INR)", "Status", "Supplier"];
    const rows = filteredMaterials.map(m => [
      m.code,
      `"${m.name.replace(/"/g, '""')}"`,
      m.category,
      `"${m.gradeSpec}"`,
      m.uom,
      m.bomRequiredQty,
      m.procuredQty,
      m.currentStock,
      m.allocatedQty,
      `"${m.allocatedStructure || ""}"`,
      `"${m.yardLocation || ""}"`,
      m.unitCost,
      m.status,
      `"${m.supplier || ""}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `bionova_civil_bom_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="submod-wrapper">
      {/* Submodule Hero Header */}
      <div className="inv-header-section" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="inv-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Repository of civil construction materials: concrete grades (M25–M50), reinforcement TMT rebars (Fe 500D/550D), structural beams, channels, and columns with site structure allocation.
        </p>
        {!isModalOpen && (
        <div className="inv-header-actions" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="inv-btn-secondary" onClick={handleExportCSV}>
            <Download size={16} />
            Export BOM CSV
          </button>
          {screenPerm.canCreate && (
            <button className="inv-btn-primary" onClick={handleOpenAddModal}>
              <Plus size={16} />
              Add Civil Material / BOM Item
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
                <HardHat size={22} color="#1677ff" />
                {modalMode === "add" ? "Add Civil Construction Material to BOM" : "Edit Civil Material"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Specify structural materials, standard grades, BOM requirements, yard locations, and allocated plant foundations.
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
              <ArrowLeft size={16} /> Back to Civil BOM Ledger
            </button>
          </div>

          <form onSubmit={handleSaveForm} style={{ padding: "28px" }}>
            {/* Real-Time Dynamic SKU Preview Card */}
            {(() => {
              const editSerialParts = String(formData.code || formData.sku || "").split("-");
              const previewSerial = modalMode === "add"
                ? nextSerial
                : (editSerialParts.length >= 5 ? editSerialParts[editSerialParts.length - 1] : nextSerial);
              const livePreview = generateLiveSkuPreview("CIVIL_BOM", {
                discipline: formData.discipline,
                item: formData.item,
                specification: formData.specification
              }, previewSerial);

              return (
                <SkuPreviewCard
                  sku={livePreview.sku}
                  format={livePreview.format}
                  isValid={livePreview.isValid}
                  missingFields={livePreview.missingFields}
                  chips={livePreview.chips}
                  categoryName="Plant Construction BOM"
                />
              );
            })()}

            {/* Section 1: Material Identification & Engineering Grade */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <HardHat size={18} color="#1677ff" /> 1. Dynamic SKU Classification & BOM Specifications
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: "600", color: "#334155", margin: 0 }}>
                      <Lock size={13} color="#64748b" /> SKU / Material Code (Auto-Generated) *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(formData.code);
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
                    value={formData.code}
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
                    Format: PCB-[DISCIPLINE]-[ITEM]-[SPECIFICATION]-[SERIAL]
                  </span>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Engineering Discipline [DISCIPLINE] *
                  </label>
                  <select
                    required
                    value={formData.discipline || ""}
                    onChange={(e) => updateSpecAndSku("discipline", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Discipline --</option>
                    {(masterData.CIVIL_BOM?.DISCIPLINE || DEFAULT_MASTER_DATA.CIVIL_BOM.DISCIPLINE).map(d => (
                      <option key={d.code} value={d.code}>{d.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Item Code / Equipment [ITEM] *
                  </label>
                  <select
                    required
                    value={formData.item || ""}
                    onChange={(e) => updateSpecAndSku("item", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Item Code --</option>
                    {(masterData.CIVIL_BOM?.ITEM || DEFAULT_MASTER_DATA.CIVIL_BOM.ITEM)
                      .filter(it => !!formData.discipline && (!it.metadata || it.metadata === formData.discipline))
                      .map(it => (
                        <option key={it.code} value={it.code}>{it.label}</option>
                      ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Engineering Specification [SPECIFICATION] *
                  </label>
                  <select
                    required
                    value={formData.specification || ""}
                    onChange={(e) => updateSpecAndSku("specification", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Specification --</option>
                    {(masterData.CIVIL_BOM?.SPECIFICATION || DEFAULT_MASTER_DATA.CIVIL_BOM.SPECIFICATION)
                      .filter(sp => {
                        // Civil-specific mix/rebar specs only apply to Civil discipline;
                        // generic specs apply to every discipline.
                        if (!formData.discipline || formData.discipline === "CIV") return true;
                        return !sp.metadata || sp.metadata !== "CivilSpec";
                      })
                      .map(sp => (
                        <option key={sp.code} value={sp.code}>{sp.label}</option>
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
                    onChange={(e) => {
                      const cat = e.target.value;
                      const allowedUoms = getUomOptionsForCategory(cat);
                      // Keep the current UOM only if it is valid for the new
                      // category; otherwise preselect the category's UOM.
                      const nextUom = allowedUoms.includes(formData.uom) ? formData.uom : (allowedUoms[0] || "");
                      setFormData({ ...formData, category: cat, uom: nextUom });
                    }}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Category --</option>
                    <option value="Concrete Grades">Concrete Grades</option>
                    <option value="TMT Rebars">TMT Rebars</option>
                    <option value="Structural Steel">Structural Steel</option>
                    <option value="Cement & Aggregates">Cement & Aggregates</option>
                    <option value="Mechanical Equipment">Mechanical Equipment</option>
                    <option value="Electrical & Power">Electrical & Power</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Material Name & Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter material name and description"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Specification / Standard Grade *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter grade / standard specification"
                    value={formData.gradeSpec}
                    onChange={(e) => setFormData({ ...formData, gradeSpec: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Unit of Measurement (UOM) *
                  </label>
                  <select
                    required
                    value={formData.uom}
                    onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select UOM --</option>
                    {getUomOptionsForCategory(formData.category).map((u) => (
                      <option key={u} value={u}>
                        {u === "MT" ? "MT (Metric Ton)" : u === "Cu.m" ? "Cu.m (Cubic Meter)" : u === "Bags (50Kg)" ? "Bags (50Kg)" : u === "Lengths" ? "Lengths (12m Standard)" : u}
                      </option>
                    ))}
                  </select>
                  {formData.category && (
                    <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", display: "block" }}>
                      Showing units applicable to {formData.category}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Section 2: Quantities, Cost & Site Allocation */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Layers size={18} color="#059669" /> 2. BOM Quantities, Yard Storage & Foundation Allocation
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Total BOM Required Qty *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 100"
                    value={formData.bomRequiredQty}
                    onChange={(e) => setFormData({ ...formData, bomRequiredQty: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Total Procured / Received Qty *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 80"
                    value={formData.procuredQty}
                    onChange={(e) => setFormData({ ...formData, procuredQty: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Current Available Yard Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 20"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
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
                    placeholder="e.g. 5000"
                    value={formData.unitCost}
                    onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Primary Allocated Structure
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CSTR Digester 1 Raft Foundation"
                    value={formData.allocatedStructure}
                    onChange={(e) => setFormData({ ...formData, allocatedStructure: e.target.value })}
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
                    title={plantScope.isPlantRestricted ? "Assigned plant (auto-populated)" : "Select the plant for this BOM item"}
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
                    Yard / Storage Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rebar Fabrication Yard - Bay 1"
                    value={formData.yardLocation}
                    onChange={(e) => setFormData({ ...formData, yardLocation: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Manufacturer / Supplier Mill
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tata Steel / UltraTech / JSW / SAIL"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Engineering & Quality Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="MTC mill test certificates, cube strength testing specs, bend test results..."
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
                <Save size={16} /> {modalMode === "add" ? "Save BOM Item" : "Update Material"}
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
                <h3>Total BOM Civil Items</h3>
                <div className="inv-kpi-value">{materials.length} Materials</div>
                <p className="inv-kpi-subtext">Across Concrete, Steel & Rebars</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                <Building2 size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Procured Capital Value</h3>
                <div className="inv-kpi-value">₹{(totalBOMValue / 100000).toFixed(2)} Lakhs</div>
                <p className="inv-kpi-subtext">Cumulative Civil Procurement</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <ArrowUpDown size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Yard Stock Available</h3>
                <div className="inv-kpi-value">₹{(totalStockValue / 100000).toFixed(2)} Lakhs</div>
                <p className="inv-kpi-subtext">Unallocated Material on Site</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: criticalCount > 0 ? "#fee2e2" : "#f1f5f9", color: criticalCount > 0 ? "#dc2626" : "#64748b" }}>
                <AlertTriangle size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Critical / Low Alerts</h3>
                <div className="inv-kpi-value" style={{ color: criticalCount > 0 ? "#dc2626" : "#0f172a" }}>
                  {criticalCount + reorderCount} Items
                </div>
                <p className="inv-kpi-subtext">{criticalCount} Critical Shortage, {reorderCount} Reorder</p>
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
                  placeholder="Search by Code, Material Name, Spec (IS 456, Fe 500D), Structure or Supplier..."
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
                  <option value="All">All Categories</option>
                  <option value="Concrete Grades">🧱 Concrete Grades (M25 to M50)</option>
                  <option value="TMT Rebars">🔩 TMT Rebars (Fe 500D / 550D)</option>
                  <option value="Structural Steel">🏗️ Structural Steel (Beams / Channels / Columns)</option>
                  <option value="Cement & Aggregates">🧪 Cement & Aggregates</option>
                </select>

                <select
                  className="inv-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Stock Statuses</option>
                  <option value="Adequate">Adequate Stock</option>
                  <option value="Reorder Needed">Reorder Needed</option>
                  <option value="Critical Shortage">Critical Shortage</option>
                </select>
              </div>
            </div>
          </div>

          {/* Main BOM Ledger Table */}
          <div className="inv-table-card">
            <div className="inv-table-wrapper">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>Code & Material Description</th>
                    <th>Category</th>
                    <th>Specification / Grade</th>
                    <th>BOM Required</th>
                    <th>Procured / Received</th>
                    <th>Available Yard Stock</th>
                    <th>Allocated Structure</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMaterials.length === 0 ? (
                    <tr>
                      <td colSpan="9" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                        No civil construction materials match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredMaterials.map((mat) => {
                      return (
                        <tr key={mat.id}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                          <td>
                            <div style={{ fontWeight: "700", color: "#0f172a" }}>{mat.name}</div>
                            <div style={{ fontSize: "12px", color: "#64748b", fontFamily: "monospace" }}>{mat.code}</div>
                          </td>
                          <td>
                            <span className="inv-badge-category inv-badge-seeds" style={{ backgroundColor: "#eff6ff", color: "#1d4ed8" }}>
                              {mat.category}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>
                              {mat.gradeSpec}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontWeight: "700" }}>{(Number(mat.bomRequiredQty) || 0).toLocaleString()}</span> {mat.uom}
                          </td>
                          <td>
                            <div style={{ fontWeight: "600", color: "#0f172a" }}>
                              {(Number(mat.procuredQty) || 0).toLocaleString()} {mat.uom}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              ₹{((Number(mat.procuredQty) || 0) * (Number(mat.unitCost) || 0)).toLocaleString("en-IN")}
                            </div>
                          </td>
                          <td>
                            <div style={{
                              fontWeight: "800",
                              color: (Number(mat.currentStock) || 0) <= 0 ? "#dc2626" : (Number(mat.currentStock) || 0) < ((Number(mat.bomRequiredQty) || 0) * 0.15) ? "#d97706" : "#059669"
                            }}>
                              {(Number(mat.currentStock) || 0).toLocaleString()} {mat.uom}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {mat.yardLocation}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: "600", color: "#1e293b", fontSize: "13px" }}>
                              {mat.allocatedStructure || "-"}
                            </div>
                            <div style={{ fontSize: "12px", color: "#1e40af", fontWeight: "700", marginTop: "2px" }}>
                              {(Number(mat.allocatedQty) || 0).toLocaleString()} {mat.uom}
                            </div>
                          </td>
                          <td>
                            <span className={`inv-status-pill ${mat.status === "Adequate" ? "inv-status-in" :
                              mat.status === "Reorder Needed" ? "inv-status-low" : "inv-status-out"
                              }`}>
                              {mat.status}
                            </span>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <TableActionMenu
                              actions={[
                                {
                                  label: "Record Usage (+/-)",
                                  icon: ArrowUpDown,
                                  color: "#2563eb",
                                  hidden: !screenPerm.canEdit,
                                  onClick: () => handleOpenUsageModal(mat)
                                },
                                {
                                  label: "View Specification",
                                  icon: Eye,
                                  onClick: () => handleOpenDetailModal(mat)
                                },
                                {
                                  label: "Edit Material",
                                  icon: Edit2,
                                  hidden: !screenPerm.canEdit,
                                  onClick: () => handleOpenEditModal(mat)
                                },
                                {
                                  label: "Delete Material",
                                  icon: Trash2,
                                  danger: true,
                                  hidden: !screenPerm.canDelete,
                                  onClick: () => handleDelete(mat.id)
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

      {/* Record Usage / Allocation Modal */}
      {isUsageModalOpen && selectedMaterial && (
        <div className="inv-modal-overlay" onClick={() => setIsUsageModalOpen(false)}>
          <div className="inv-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "550px" }}>
            <div className="inv-modal-header">
              <h2>Record Structure Material Usage</h2>
              <button className="inv-modal-close" onClick={() => setIsUsageModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveUsage}>
              <div className="inv-modal-body">
                <div style={{ backgroundColor: "#f8fafc", padding: "14px", borderRadius: "8px", marginBottom: "16px", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontWeight: "700", color: "#0f172a" }}>{selectedMaterial.name}</div>
                  <div style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}>
                    Available Yard Stock: <strong style={{ color: "#059669" }}>{selectedMaterial.currentStock} {selectedMaterial.uom}</strong>
                  </div>
                </div>

                <div className="inv-form-group" style={{ marginBottom: "16px" }}>
                  <label>Quantity Consumed / Poured ({selectedMaterial.uom})</label>
                  <input
                    type="number"
                    className="inv-input"
                    value={usageQty}
                    onChange={(e) => setUsageQty(e.target.value)}
                    placeholder={`Max: ${selectedMaterial.currentStock}`}
                    max={selectedMaterial.currentStock}
                    min="1"
                    required
                  />
                </div>

                <div className="inv-form-group">
                  <label>Plant Structure / Pour Zone *</label>
                  <select
                    className="inv-select"
                    required
                    value={usageStructure}
                    onChange={(e) => setUsageStructure(e.target.value)}
                  >
                    <option value="">-- Select Plant Structure / Pour Zone --</option>
                    <option value="CSTR Digester 1 Raft Foundation">CSTR Digester 1 Raft Foundation</option>
                    <option value="CSTR Digester 2 Cylindrical Shell">CSTR Digester 2 Cylindrical Shell</option>
                    <option value="High-Pressure Gas Compressor Plinth">High-Pressure Gas Compressor Plinth</option>
                    <option value="PSA Gas Upgradation Skid Platform">PSA Gas Upgradation Skid Platform</option>
                    <option value="Biomass Bunker Storage Pit">Biomass Bunker Storage Pit</option>
                    <option value="Elevated Slurry Piperack Trestles">Elevated Slurry Piperack Trestles</option>
                    <option value="Admin & Substation Building">Admin & Substation Building</option>
                  </select>
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn-secondary" onClick={() => setIsUsageModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="inv-btn-primary">
                  <Save size={16} />
                  Confirm Structure Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Material Details Modal */}
      {isDetailModalOpen && selectedMaterial && (
        <div className="inv-modal-overlay" onClick={() => setIsDetailModalOpen(false)}>
          <div className="inv-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "650px" }}>
            <div className="inv-modal-header">
              <h2>Civil Material BOM Specification Sheet</h2>
              <button className="inv-modal-close" onClick={() => setIsDetailModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="inv-modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Material Code</div>
                  <div style={{ fontWeight: "700", color: "#0f172a" }}>{selectedMaterial.code}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Category</div>
                  <div style={{ fontWeight: "600", color: "#2563eb" }}>{selectedMaterial.category}</div>
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Material Description</div>
                  <div style={{ fontWeight: "700", fontSize: "16px", color: "#0f172a" }}>{selectedMaterial.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Engineering Spec / Standard</div>
                  <div style={{ fontWeight: "600" }}>{selectedMaterial.gradeSpec}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Storage Yard Location</div>
                  <div style={{ fontWeight: "600" }}>{selectedMaterial.yardLocation || selectedMaterial.storageLocation || selectedMaterial.plantLocation || "-"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Total BOM Required</div>
                  <div style={{ fontWeight: "700" }}>{selectedMaterial.bomRequiredQty} {selectedMaterial.uom}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Total Procured</div>
                  <div style={{ fontWeight: "700" }}>{selectedMaterial.procuredQty} {selectedMaterial.uom}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Currently Available in Yard</div>
                  <div style={{ fontWeight: "800", color: "#059669" }}>{selectedMaterial.currentStock} {selectedMaterial.uom}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Allocated to Structure</div>
                  <div style={{ fontWeight: "700", color: "#1e40af" }}>{selectedMaterial.allocatedQty} {selectedMaterial.uom}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Target Structure</div>
                  <div style={{ fontWeight: "600" }}>{selectedMaterial.allocatedStructure || "-"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Unit Procurement Rate</div>
                  <div style={{ fontWeight: "600" }}>₹{(Number(selectedMaterial.unitCost) || 0).toLocaleString("en-IN")} / {selectedMaterial.uom}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Plant Location</div>
                  <div style={{ fontWeight: "600" }}>{selectedMaterial.plantLocation || "-"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Stock Status</div>
                  <div style={{ fontWeight: "600" }}>{selectedMaterial.status || "-"}</div>
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Approved Supplier / Mill</div>
                  <div style={{ fontWeight: "600" }}>{selectedMaterial.supplier || selectedMaterial.approvedSupplier || "-"}</div>
                </div>
                <div style={{ gridColumn: "span 2", backgroundColor: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>QA / Structural Notes</div>
                  <div style={{ fontSize: "13px", color: "#334155", marginTop: "4px" }}>{selectedMaterial.notes || "No additional quality notes."}</div>
                </div>
              </div>
            </div>
            <div className="inv-modal-footer">
              <button type="button" className="inv-btn-secondary" onClick={() => setIsDetailModalOpen(false)}>
                Close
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
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700" }}>Confirm Material Deletion</h3>
              </div>
              <button className="inv-modal-close" onClick={() => setConfirmDeleteId(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="inv-modal-body" style={{ padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "14px", color: "#334155", lineHeight: 1.5 }}>
                Are you sure you want to delete this civil material BOM record?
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
                onClick={confirmDeleteMaterial}
              >
                Delete Material
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CivilMaterialsBOM;

