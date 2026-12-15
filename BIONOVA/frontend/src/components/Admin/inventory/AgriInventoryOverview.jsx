import React, { useState, useEffect } from "react";
import {
  Boxes,
  Plus,
  Search,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  PackageX,
  TrendingDown,
  Edit2,
  Trash2,
  Eye,
  RefreshCw,
  Calendar,
  Layers,
  Sprout,
  FlaskConical,
  Wrench,
  X,
  Save,
  ArrowUpDown,
  ArrowLeft,
  Copy,
  Check,
  Lock,
  Sparkles,
  Clock,
  BellRing
} from "lucide-react";
import SkuPreviewCard from "./SkuPreviewCard";
import TableActionMenu from "../../TableActionMenu.jsx";
import {
  getSkuMasterDataSync,
  fetchSkuMasterData,
  fetchNextSerial,
  generateLiveSkuPreview,
  allocateBackendSku
} from "./skuService";
import {
  getInventoryItems,
  getInventoryVendors,
  saveInventoryItem,
  deleteInventoryItem,
  getExpiryTierDetails,
  saveStockAlert
} from "./inventoryApi";
import { fetchActivePlants, getUserPlantScope, filterRecordsByPlant, isPlantMatch } from "../../../utils/plantContext";
import { getTodayIso } from "../../../utils/validation";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const STORAGE_KEY = "bionova_inventory_items_v1";

const CATEGORY_UOM_OPTIONS = {
  Seeds: ["Kg", "Grams", "Packets", "Bags", "Stems"],
  Feedstock: ["Kg", "MT", "Quintal", "Bales", "Bags", "Liters", "Stems"],
  Agrochemicals: ["Liters", "ml", "Kg", "Grams", "Bottles", "Packets"],
  Equipment: ["Units", "Nos", "Sets", "Pieces", "Meters"]
};

const ITEM_TYPE_UOM_OPTIONS = {
  MZE: ["Kg", "MT", "Quintal", "Bags"],
  SOY: ["Kg", "MT", "Quintal", "Bags", "Bales"],
  RIC: ["Kg", "MT", "Quintal", "Bales", "Bags"],
  NPR: ["Kg", "MT", "Quintal", "Bales", "Stems"],
  SRG: ["Kg", "MT", "Quintal", "Stems", "Bales"],
  COT: ["Kg", "MT", "Quintal", "Bales"],
  BAG: ["Kg", "MT", "Quintal", "Bales"],
  WHT: ["Bales", "Kg", "MT", "Quintal"],
  BIO: ["Liters", "ml", "Kg", "Grams", "Bottles", "Packets"]
};

const DEFAULT_UOM_OPTIONS = ["Kg", "Grams", "Packets", "Liters", "ml", "Units", "Bags", "MT", "Stems", "Meters"];

const getUomOptions = (category, currentUom, itemType) => {
  const base = (itemType && ITEM_TYPE_UOM_OPTIONS[itemType]) || CATEGORY_UOM_OPTIONS[category] || DEFAULT_UOM_OPTIONS;
  if (currentUom && !base.includes(currentUom)) {
    return [currentUom, ...base];
  }
  return base;
};

const AgriInventoryOverview = ({ screenPerm }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  // Inventory state (Live DB Only)
  const [items, setItems] = useState([]);
  const [supplierOptions, setSupplierOptions] = useState([]);

  const plantScope = getUserPlantScope();
  const [plants, setPlants] = useState([]);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [plantFilter, setPlantFilter] = useState("All");
  const [expiryFilter, setExpiryFilter] = useState("All");

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalMode, setModalMode] = useState("add"); // 'add' or 'edit'

  // Adjustment form state
  const [adjustmentQty, setAdjustmentQty] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("add"); // 'add' or 'subtract'
  const [adjustmentReason, setAdjustmentReason] = useState("");

  // Add/Edit Form State
  const [formData, setFormData] = useState({
    sku: "",
    itemType: "",
    grade: "",
    packSize: "",
    name: "",
    category: "",
    batchNo: "",
    currentStock: 0,
    reorderThreshold: 10,
    uom: "",
    plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
    unitCost: 0,
    expiryDate: "",
    supplier: "",
    notes: ""
  });

  // Master Data & Sequence States
  const [masterData, setMasterData] = useState(getSkuMasterDataSync());
  const [nextSerial, setNextSerial] = useState("0005");
  const [copiedSku, setCopiedSku] = useState(false);

  useEffect(() => {
    fetchSkuMasterData().then(data => { if (data) setMasterData(data); });
    fetchNextSerial("AGR").then(s => { if (s) setNextSerial(s); });
    const loadPlants = () => fetchActivePlants().then(setPlants);
    loadPlants();
    window.addEventListener("plantsUpdated", loadPlants);
    return () => window.removeEventListener("plantsUpdated", loadPlants);
  }, []);

  useEffect(() => {
    getInventoryVendors().then(vendors => {
      setSupplierOptions([...new Set((vendors || []).map(v => v.name || v.vendorName).filter(Boolean))]);
    });
  }, []);

  const updateSpecAndSku = (field, val) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      if (field === "itemType" && val && ITEM_TYPE_UOM_OPTIONS[val]) {
        const allowedUoms = ITEM_TYPE_UOM_OPTIONS[val];
        if (prev.uom && !allowedUoms.includes(prev.uom)) {
          updated.uom = "";
        }
      }
      // In edit mode the issued SKU is immutable: never regenerate it.
      if (modalMode !== "add") return updated;
      const skuParts = String(prev.sku || "").split("-");
      const serialToUse = nextSerial;
      const preview = generateLiveSkuPreview("AGRI", {
        itemType: updated.itemType,
        grade: updated.grade,
        packSize: updated.packSize
      }, serialToUse);
      updated.sku = preview.sku;
      return updated;
    });
  };

  // Persist items
  useEffect(() => {
    getInventoryItems().then(data => {
      if (Array.isArray(data)) setItems(data);
    }).catch(err => console.warn("Failed to load inventory items:", err));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn("Failed to save inventory to storage", e);
    }
  }, [items]);

  // Status helper
  const getStockStatus = (current, threshold) => {
    if (Number(current) <= 0) return { label: "Out of Stock", class: "inv-status-outstock" };
    if (Number(current) <= Number(threshold)) return { label: "Low Stock", class: "inv-status-lowstock" };
    return { label: "In Stock", class: "inv-status-instock" };
  };

  // Scoped Items & KPIs
  const scopedItems = plantScope.isPlantRestricted
    ? filterRecordsByPlant(items, (i) => i.plantLocation)
    : items;

  const totalItemsCount = scopedItems.length;
  const totalAssetVal = scopedItems.reduce((sum, item) => sum + (Number(item.currentStock) * Number(item.unitCost || 0)), 0);
  const lowStockCount = scopedItems.filter(i => Number(i.currentStock) > 0 && Number(i.currentStock) <= Number(i.reorderThreshold)).length;
  const outOfStockCount = scopedItems.filter(i => Number(i.currentStock) <= 0).length;

  // Real-Time Multi-Tier Expiry Statistics
  const expiryStats = scopedItems.reduce(
    (acc, item) => {
      const exp = getExpiryTierDetails(item.expiryDate);
      if (!exp || !exp.isAlert) return acc;
      acc.total++;
      if (exp.tierKey === "expired" || exp.tierKey === "expired_today") acc.expired++;
      else if (exp.tierKey === "below_7") acc.below7++;
      else if (exp.tierKey === "below_15") acc.below15++;
      else if (exp.tierKey === "below_30") acc.below30++;
      else if (exp.tierKey === "below_60") acc.below60++;
      else if (exp.tierKey === "below_90") acc.below90++;
      return acc;
    },
    { total: 0, expired: 0, below7: 0, below15: 0, below30: 0, below60: 0, below90: 0 }
  );

  // Filtered List with Real-Time Expiry Tier Matching
  const filteredItems = scopedItems.filter(item => {
    const s = (searchTerm || "").toLowerCase();
    const matchesSearch =
      (item.name || "").toLowerCase().includes(s) ||
      (item.sku || "").toLowerCase().includes(s) ||
      (item.batchNo || "").toLowerCase().includes(s) ||
      (item.supplier || "").toLowerCase().includes(s);

    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesPlant = plantFilter === "All" || isPlantMatch(item.plantLocation, plantFilter);

    let matchesStatus = true;
    const status = getStockStatus(item.currentStock, item.reorderThreshold).label;
    if (statusFilter !== "All") {
      matchesStatus = status === statusFilter;
    }

    let matchesExpiry = true;
    const exp = getExpiryTierDetails(item.expiryDate);
    if (expiryFilter === "expired") {
      matchesExpiry = exp.tierKey === "expired" || exp.tierKey === "expired_today";
    } else if (expiryFilter === "below_7") {
      matchesExpiry = exp.tierKey === "below_7";
    } else if (expiryFilter === "below_15") {
      matchesExpiry = exp.tierKey === "below_15";
    } else if (expiryFilter === "below_30") {
      matchesExpiry = exp.tierKey === "below_30";
    } else if (expiryFilter === "below_60") {
      matchesExpiry = exp.tierKey === "below_60";
    } else if (expiryFilter === "below_90") {
      matchesExpiry = exp.tierKey === "below_90";
    } else if (expiryFilter === "any_expiring") {
      matchesExpiry = exp.isAlert === true;
    }

    return matchesSearch && matchesCategory && matchesPlant && matchesStatus && matchesExpiry;
  });

  // Open Add Modal
  const handleOpenAddModal = async () => {
    const freshSerial = await fetchNextSerial("AGR");
    setNextSerial(freshSerial);
    setModalMode("add");
    const initialSpecs = {
      itemType: "",
      grade: "",
      packSize: ""
    };
    const preview = generateLiveSkuPreview("AGRI", initialSpecs, freshSerial);
    const defaultPlant = plantScope.isPlantRestricted
      ? plantScope.userPltNm
      : "";
    setFormData({
      sku: preview.sku,
      itemType: "",
      grade: "",
      packSize: "",
      name: "",
      category: "",
      batchNo: "",
      currentStock: "",
      reorderThreshold: "",
      uom: "",
      plantLocation: defaultPlant,
      unitCost: "",
      expiryDate: "",
      supplier: "",
      notes: ""
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (item) => {
    setModalMode("edit");
    setSelectedItem(item);
    const parts = (item.sku || "").split("-");
    const itemType = parts.length >= 5 ? parts[1] : (item.itemType || "MZE");
    const grade = parts.length >= 5 ? parts[2] : (item.grade || "A1");
    const packSize = parts.length >= 5 ? parts[3] : (item.packSize || "050");
    setFormData({
      ...item,
      itemType,
      grade,
      packSize
    });
    setIsModalOpen(true);
  };

  // Open Details Modal
  const handleOpenDetailModal = (item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
  };

  // Open Adjust Modal
  const handleOpenAdjustModal = (item) => {
    setSelectedItem(item);
    setAdjustmentQty("");
    setAdjustmentType("add");
    setAdjustmentReason("");
    setIsAdjustModalOpen(true);
  };

  // Save Item (Add or Edit)
  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      showAlert("Please enter an item name.");
      return;
    }
    if (!formData.batchNo?.trim()) {
      showAlert("Please enter a batch / lot number.");
      return;
    }
    if (formData.currentStock === "" || formData.currentStock === null || formData.currentStock === undefined) {
      showAlert("Please enter current stock quantity.");
      return;
    }
    if (formData.reorderThreshold === "" || formData.reorderThreshold === null || formData.reorderThreshold === undefined) {
      showAlert("Please enter reorder minimum threshold.");
      return;
    }
    if (!formData.uom) {
      showAlert("Please select a unit of measure (UOM).");
      return;
    }
    if (!formData.expiryDate) {
      showAlert("Please select an expiry date.");
      return;
    }
    if (formData.expiryDate < getTodayIso()) {
      showAlert("Expiry date cannot be in the past. Please select today or a future date.");
      return;
    }

    const numericSafe = (v, label) => {
      if (v === "" || v == null || !Number.isFinite(Number(v)) || Number(v) < 0) {
        showAlert(`${label} must be a number greater than or equal to 0.`);
        return null;
      }
      return Number(v);
    };
    const stock = numericSafe(formData.currentStock, "Current Stock");
    if (stock === null) return;
    const threshold = numericSafe(formData.reorderThreshold, "Reorder Threshold");
    if (threshold === null) return;
    const unitCost = numericSafe(formData.unitCost, "Unit Cost");
    if (unitCost === null) return;

    if (modalMode === "add") {
      const allocatedSku = await allocateBackendSku("AGRI", {
        itemType: formData.itemType,
        grade: formData.grade,
        packSize: formData.packSize
      });
      const finalSku = allocatedSku || formData.sku;
      const newItem = {
        ...formData,
        sku: finalSku,
        currentStock: stock,
        reorderThreshold: threshold,
        unitCost
      };
      // Await the backend first; only show the record once it is persisted.
      const res = await saveInventoryItem(newItem).catch(() => null);
      if (!res || !res.id) {
        showAlert("Failed to save inventory item to the database. Please try again.");
        return;
      }
      setItems(prev => [res, ...prev.filter(i => i.id !== res.id)]);
      setIsModalOpen(false);
    } else {
      const updatedItem = {
        ...formData,
        id: selectedItem.id,
        currentStock: stock,
        reorderThreshold: threshold,
        unitCost
      };
      const res = await saveInventoryItem(updatedItem, selectedItem.id).catch(() => null);
      if (!res || !res.id) {
        showAlert("Failed to update inventory item in the database. Please try again.");
        return;
      }
      setItems(prev => prev.map(it => it.id === selectedItem.id ? res : it));
      setIsModalOpen(false);
    }
  };

  // Apply Quick Stock Adjustment
  const handleApplyAdjustment = async (e) => {
    e.preventDefault();
    const qty = Number(adjustmentQty);
    if (isNaN(qty) || qty <= 0) {
      showAlert("Please enter a valid positive quantity.");
      return;
    }

    let updatedItemToSave = null;
    const updated = items.map(it => {
      if (it.id === selectedItem.id) {
        const updatedStock = adjustmentType === "add"
          ? it.currentStock + qty
          : Math.max(0, it.currentStock - qty);
        updatedItemToSave = { ...it, currentStock: updatedStock };
        return updatedItemToSave;
      }
      return it;
    });
    setItems(updated);
    setIsAdjustModalOpen(false);
    if (updatedItemToSave) {
      try {
        await saveInventoryItem(updatedItemToSave, selectedItem.id);
      } catch (err) {
        console.warn("Adjustment sync warning:", err);
      }
    }
  };

  // Delete Item
  const handleDeleteItem = (id) => {
    askConfirm("Are you sure you want to delete this inventory item?", async () => {
      deleteInventoryItem(id).catch(err => console.warn(err));
      setItems(items.filter(it => it.id !== id));
    }, { title: "Delete Inventory Item", confirmText: "Delete" });
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ["SKU", "Item Name", "Category", "Batch No", "Stock", "UOM", "Threshold", "Plant Location", "Unit Cost (INR)", "Total Value (INR)", "Expiry Date", "Supplier"];
    const rows = filteredItems.map(it => [
      it.sku,
      `"${it.name.replace(/"/g, '""')}"`,
      it.category,
      it.batchNo,
      it.currentStock,
      it.uom,
      it.reorderThreshold,
      `"${it.plantLocation}"`,
      it.unitCost,
      it.currentStock * it.unitCost,
      it.expiryDate || "N/A",
      `"${it.supplier || ""}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `bionova_inventory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getCategoryIcon = (cat) => {
    if (cat === "Seeds") return <Sprout size={14} />;
    if (cat === "Agrochemicals") return <FlaskConical size={14} />;
    return <Wrench size={14} />;
  };

  const getCategoryBadgeClass = (cat) => {
    if (cat === "Seeds") return "inv-badge-category inv-badge-seeds";
    if (cat === "Agrochemicals") return "inv-badge-category inv-badge-agro";
    return "inv-badge-category inv-badge-equipment";
  };

  const editSerialParts = String(formData.sku || "").split("-");
  const previewSerial = modalMode === "add"
    ? nextSerial
    : (editSerialParts.length >= 5 ? editSerialParts[editSerialParts.length - 1] : nextSerial);
  const livePreview = generateLiveSkuPreview("AGRI", {
    itemType: formData.itemType,
    grade: formData.grade,
    packSize: formData.packSize
  }, previewSerial);

  return (
    <div className="submod-wrapper">
      {/* Header Title Section */}
      <div className="inv-header-section" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="inv-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Track seeds, agrochemicals, processing equipment, batch numbers, stock levels, and automated reorder alerts.
        </p>
        {!isModalOpen && (
        <div className="inv-header-actions" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="inv-btn-secondary" onClick={handleExportCSV}>
            <Download size={16} />
            Export CSV
          </button>
          {screenPerm.canCreate && (
            <button className="inv-btn-primary" onClick={handleOpenAddModal}>
              <Plus size={16} />
              Add New Inventory Item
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
                <Boxes size={22} color="#1677ff" />
                {modalMode === "add" ? "Add New Inventory Item" : "Edit Inventory Item"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Enter feedstock details, SKU code, batch numbers, plant location, and inventory thresholds below.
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
              <ArrowLeft size={16} /> Back to Agri Inventory
            </button>
          </div>

          <form onSubmit={handleSaveItem} style={{ padding: "28px" }}>
            {/* Real-Time Dynamic SKU Preview Card */}
            <SkuPreviewCard
              sku={livePreview.sku}
              format={livePreview.format}
              isValid={livePreview.isValid}
              missingFields={livePreview.missingFields}
              chips={livePreview.chips}
              categoryName="Agri & Feedstock Stock"
            />

            {/* Section 1: Item Identification & Category */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Boxes size={18} color="#1677ff" /> 1. Dynamic SKU Classification & Feedstock Specifications
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: "600", color: "#334155", margin: 0 }}>
                      <Lock size={13} color="#64748b" /> SKU Code (Auto-Generated) *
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
                    Format: AGR-[ITEM]-[GRADE]-[PACK_SIZE]-[SERIAL]
                  </span>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Feedstock / Item Type [ITEM] *
                  </label>
                  <select
                    required
                    value={formData.itemType || ""}
                    onChange={(e) => updateSpecAndSku("itemType", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Item Type --</option>
                    {(masterData.AGRI?.ITEM_TYPE || DEFAULT_MASTER_DATA.AGRI.ITEM_TYPE).map(it => (
                      <option key={it.code} value={it.code}>{it.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Quality Grade [GRADE] *
                  </label>
                  <select
                    required
                    value={formData.grade || ""}
                    onChange={(e) => updateSpecAndSku("grade", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Grade --</option>
                    {(masterData.AGRI?.GRADE || DEFAULT_MASTER_DATA.AGRI.GRADE).map(gr => (
                      <option key={gr.code} value={gr.code}>{gr.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Pack Size / Packaging [PACK_SIZE] *
                  </label>
                  <select
                    required
                    value={formData.packSize || ""}
                    onChange={(e) => updateSpecAndSku("packSize", e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Pack Size --</option>
                    {(masterData.AGRI?.PACK_SIZE || DEFAULT_MASTER_DATA.AGRI.PACK_SIZE).map(pk => (
                      <option key={pk.code} value={pk.code}>{pk.label}</option>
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
                      const nextCategory = e.target.value;
                      const allowedUoms = CATEGORY_UOM_OPTIONS[nextCategory] || DEFAULT_UOM_OPTIONS;
                      setFormData(prev => ({
                        ...prev,
                        category: nextCategory,
                        uom: allowedUoms.includes(prev.uom) ? prev.uom : allowedUoms[0]
                      }));
                    }}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Category --</option>
                    <option value="Feedstock">Agri Feedstock</option>
                    <option value="Seeds">Seeds</option>
                    <option value="Agrochemicals">Agrochemicals</option>
                    <option value="Equipment">Equipment & Spares</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Napier Grass Hybrid Stems"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Batch / Lot Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BN-NPR-2026-B1"
                    value={formData.batchNo}
                    onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Location *
                  </label>
                  <select
                    required
                    value={formData.plantLocation}
                    disabled={plantScope.isPlantRestricted}
                    onChange={(e) => setFormData({ ...formData, plantLocation: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      backgroundColor: plantScope.isPlantRestricted ? "#f8fafc" : "#ffffff",
                      cursor: plantScope.isPlantRestricted ? "not-allowed" : "pointer",
                      appearance: plantScope.isPlantRestricted ? "none" : "auto",
                      WebkitAppearance: plantScope.isPlantRestricted ? "none" : "auto",
                      MozAppearance: plantScope.isPlantRestricted ? "none" : "auto",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="">-- Choose Plant Location --</option>
                    {plants.map(p => {
                      const pName = p.pltNm || p.plantNm || p.name;
                      const pId = p.pltId || p.plantId || p.id || pName;
                      return (
                        <option key={pId} value={pName}>
                          {pName} {p.dist ? `(${p.dist})` : ""}
                        </option>
                      );
                    })}
                    {plantScope.isPlantRestricted && formData.plantLocation && !plants.some(p => (p.pltNm || p.plantNm || p.name) === formData.plantLocation) && (
                      <option value={formData.plantLocation}>{formData.plantLocation}</option>
                    )}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Stock Levels & Valuation */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Layers size={18} color="#059669" /> 2. Inventory Quantities, Reorder Threshold & Unit Economics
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
                    placeholder="e.g. 100"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Reorder Minimum Threshold *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 20"
                    value={formData.reorderThreshold}
                    onChange={(e) => setFormData({ ...formData, reorderThreshold: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Unit of Measure (UOM) *
                  </label>
                  <select
                    required
                    value={formData.uom || ""}
                    onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Unit --</option>
                    {getUomOptions(formData.category, formData.uom, formData.itemType).map(unit => (
                      <option key={unit} value={unit}>{unit}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Unit Cost (INR ₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 22"
                    value={formData.unitCost}
                    onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={getTodayIso()}
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Supplier / Manufacturer
                  </label>
                  <input
                    type="text"
                    list="agri-supplier-options"
                    placeholder="Enter supplier / manufacturer"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                  <datalist id="agri-supplier-options">
                    {supplierOptions.map(name => <option key={name} value={name} />)}
                  </datalist>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Operational & Storage Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Primary anaerobic digester feedstock buffer..."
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
                <Save size={16} /> {modalMode === "add" ? "Create Inventory Item" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="inv-kpi-grid">
            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                <Boxes size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Total Tracked Items</h3>
                <div className="inv-kpi-value">{totalItemsCount} SKUs</div>
                <p className="inv-kpi-subtext">Across recorded inventory items</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>
                <Layers size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Total Valuation</h3>
                <div className="inv-kpi-value">₹{totalAssetVal.toLocaleString("en-IN")}</div>
                <p className="inv-kpi-subtext">Current Stock Asset Value</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <AlertTriangle size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Low Stock Warnings</h3>
                <div className="inv-kpi-value">{lowStockCount} Items</div>
                <p className="inv-kpi-subtext">Below Reorder Threshold</p>
              </div>
            </div>

            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#fee2e2", color: "#dc2626" }}>
                <PackageX size={22} />
              </div>
              <div className="inv-kpi-info">
                <h3>Depleted Stock</h3>
                <div className="inv-kpi-value">{outOfStockCount} Items</div>
                <p className="inv-kpi-subtext">Requires immediate restock</p>
              </div>
            </div>
          </div>

          {/* Real-Time Multi-Tier Expiry Notification Banner */}
          {expiryStats.total > 0 && (
            <div style={{
              background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
              border: "1.5px solid #fde68a",
              borderRadius: "10px",
              padding: "12px 18px",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  backgroundColor: "#fef3c7",
                  color: "#d97706",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "2px solid #f59e0b",
                  flexShrink: 0
                }}>
                  <Clock size={18} />
                </div>
                <div>
                  <div style={{ fontSize: "13.5px", fontWeight: "800", color: "#92400e" }}>
                    Live Batch Expiry Monitor: {expiryStats.total} Feedstock Batches Expiring / Overdue
                  </div>
                  <div style={{ fontSize: "12px", color: "#b45309", display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "2px" }}>
                    {expiryStats.expired > 0 && <span style={{ color: "#dc2626", fontWeight: "700" }}>• {expiryStats.expired} Expired (Daily Overdue)</span>}
                    {expiryStats.below7 > 0 && <span style={{ color: "#dc2626", fontWeight: "600" }}>• {expiryStats.below7} &lt; 7 Days</span>}
                    {expiryStats.below15 > 0 && <span style={{ color: "#ea580c", fontWeight: "600" }}>• {expiryStats.below15} &lt; 15 Days</span>}
                    {expiryStats.below30 > 0 && <span style={{ color: "#d97706", fontWeight: "600" }}>• {expiryStats.below30} &lt; 30 Days</span>}
                    {expiryStats.below60 > 0 && <span style={{ color: "#ca8a04", fontWeight: "600" }}>• {expiryStats.below60} &lt; 60 Days</span>}
                    {expiryStats.below90 > 0 && <span style={{ color: "#0284c7", fontWeight: "600" }}>• {expiryStats.below90} &lt; 90 Days</span>}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setExpiryFilter(expiryFilter === "any_expiring" ? "All" : "any_expiring")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: "600",
                    backgroundColor: expiryFilter === "any_expiring" ? "#92400e" : "#d97706",
                    color: "#ffffff",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 1px 3px rgba(217, 119, 6, 0.3)"
                  }}
                >
                  {expiryFilter === "any_expiring" ? "Clear Expiry Filter" : "Filter Expiring Batches"}
                </button>
              </div>
            </div>
          )}

          {/* Search & Filter Controls */}
          <div className="inv-controls-card">
            <div className="inv-controls-row">
              <div className="inv-search-box">
                <Search size={18} className="inv-search-icon" />
                <input
                  type="text"
                  className="inv-search-input"
                  placeholder="Search by SKU, item name, batch number, or supplier..."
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
                  <option value="Seeds">🌱 Seeds & Propagation</option>
                  <option value="Agrochemicals">🧪 Agrochemicals & Nutrients</option>
                  <option value="Equipment">⚙️ Equipment & Spares</option>
                </select>

                <select
                  className="inv-select"
                  value={expiryFilter}
                  onChange={(e) => setExpiryFilter(e.target.value)}
                  style={{ fontWeight: expiryFilter !== "All" ? "700" : "normal" }}
                >
                  <option value="All">All Expiry Statuses</option>
                  <option value="any_expiring">⚠️ All Expiring / Overdue Batches</option>
                  <option value="expired">🚨 Expired (Daily Overdue)</option>
                  <option value="below_7">🔴 Below 7 Days (&lt; 7d)</option>
                  <option value="below_15">🟠 Below 15 Days (&lt; 15d)</option>
                  <option value="below_30">🟡 Below 30 Days (&lt; 30d)</option>
                  <option value="below_60">⏳ Below 60 Days (&lt; 60d)</option>
                  <option value="below_90">📅 Below 90 Days (&lt; 90d)</option>
                </select>

                <select
                  className="inv-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Stock Levels</option>
                  <option value="In Stock">In Stock (Healthy)</option>
                  <option value="Low Stock">Low Stock Alert</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>

                <select
                  className="inv-select"
                  value={plantScope.isPlantRestricted ? plantScope.userPltNm : plantFilter}
                  disabled={plantScope.isPlantRestricted}
                  onChange={(e) => setPlantFilter(e.target.value)}
                >
                  {!plantScope.isPlantRestricted && <option value="All">All Plant Locations</option>}
                  {plants.map(p => {
                    const pName = p.pltNm || p.plantNm || p.name;
                    const pId = p.pltId || p.plantId || p.id || pName;
                    return <option key={pId} value={pName}>{pName}</option>;
                  })}
                  {plantScope.isPlantRestricted && plantScope.userPltNm && !plants.some(p => (p.pltNm || p.plantNm || p.name) === plantScope.userPltNm) && (
                    <option value={plantScope.userPltNm}>{plantScope.userPltNm}</option>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Inventory Table */}
          <div className="inv-table-card">
            <div className="inv-table-wrapper">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>Item & SKU</th>
                    <th>Category</th>
                    <th>Batch / Lot No</th>
                    <th>Current Stock</th>
                    <th>Reorder Threshold</th>
                    <th>Location</th>
                    <th>Expiry Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan="9" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                        No inventory records match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const statusInfo = getStockStatus(item.currentStock, item.reorderThreshold);
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="inv-item-name">{item.name}</div>
                            <div className="inv-item-sku">{item.sku}</div>
                          </td>
                          <td>
                            <span className={getCategoryBadgeClass(item.category)}>
                              {getCategoryIcon(item.category)}
                              {item.category}
                            </span>
                          </td>
                          <td>
                            <span className="inv-batch-text">{item.batchNo}</span>
                          </td>
                          <td>
                            <span className="inv-stock-qty">{(Number(item.currentStock) || 0).toLocaleString()}</span>{" "}
                            <span className="inv-stock-uom">{item.uom}</span>
                          </td>
                          <td>
                            <span className="inv-threshold-text">
                              {(Number(item.reorderThreshold) || 0).toLocaleString()} {item.uom}
                            </span>
                          </td>
                          <td>
                            <span className="inv-location-text">{item.plantLocation}</span>
                          </td>
                          <td>
                            {(() => {
                              const exp = getExpiryTierDetails(item.expiryDate);
                              return (
                                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                                  <span className="inv-date-text" style={{ fontWeight: "600", color: "#1e293b" }}>
                                    {item.expiryDate || "N/A"}
                                  </span>
                                  {exp.isAlert && (
                                    <span style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      padding: "2px 7px",
                                      borderRadius: "8px",
                                      fontSize: "10.5px",
                                      fontWeight: "700",
                                      backgroundColor: exp.bg,
                                      color: exp.color,
                                      border: `1px solid ${exp.border}`,
                                      width: "fit-content"
                                    }}>
                                      <Clock size={10} />
                                      {exp.badgeText}
                                    </span>
                                  )}
                                  {!exp.isAlert && exp.daysLeft !== null && exp.daysLeft > 90 && (
                                    <span style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      padding: "1px 6px",
                                      borderRadius: "8px",
                                      fontSize: "10px",
                                      fontWeight: "600",
                                      backgroundColor: "#ecfdf5",
                                      color: "#059669",
                                      border: "1px solid #a7f3d0",
                                      width: "fit-content"
                                    }}>
                                      Valid ({exp.daysLeft}d left)
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td>
                            <span className={`inv-status-pill ${statusInfo.label === "In Stock" ? "inv-status-in" :
                              statusInfo.label === "Low Stock" ? "inv-status-low" : "inv-status-out"
                              }`}>
                              {statusInfo.label}
                            </span>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <TableActionMenu
                              actions={[
                                {
                                  label: "Adjust Stock (+/-)",
                                  icon: ArrowUpDown,
                                  color: "#2563eb",
                                  hidden: !screenPerm.canEdit,
                                  onClick: () => handleOpenAdjustModal(item)
                                },
                                {
                                  label: "View Details",
                                  icon: Eye,
                                  onClick: () => handleOpenDetailModal(item)
                                },
                                {
                                  label: "Edit Item",
                                  icon: Edit2,
                                  hidden: !screenPerm.canEdit,
                                  onClick: () => handleOpenEditModal(item)
                                },
                                {
                                  label: "Delete Item",
                                  icon: Trash2,
                                  danger: true,
                                  hidden: !screenPerm.canDelete,
                                  onClick: () => handleDeleteItem(item.id)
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

      {/* Quick Adjustment Modal */}
      {isAdjustModalOpen && selectedItem && (
        <div className="inv-modal-overlay" onClick={() => setIsAdjustModalOpen(false)}>
          <div className="inv-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "500px" }}>
            <div className="inv-modal-header">
              <h2>Quick Stock Adjustment</h2>
              <button className="inv-modal-close" onClick={() => setIsAdjustModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleApplyAdjustment}>
              <div className="inv-modal-body">
                <div style={{ backgroundColor: "#f8fafc", padding: "14px", borderRadius: "8px", marginBottom: "16px", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontWeight: "700", color: "#0f172a" }}>{selectedItem.name}</div>
                  <div style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}>
                    Current Stock: <strong style={{ color: "#1677ff" }}>{selectedItem.currentStock} {selectedItem.uom}</strong>
                  </div>
                </div>

                <div className="inv-form-group" style={{ marginBottom: "16px" }}>
                  <label>Adjustment Type</label>
                  <div style={{ display: "flex", gap: "12px", marginTop: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>
                      <input
                        type="radio"
                        name="adjType"
                        value="add"
                        checked={adjustmentType === "add"}
                        onChange={() => setAdjustmentType("add")}
                      />
                      Add Inward Stock (+)
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>
                      <input
                        type="radio"
                        name="adjType"
                        value="subtract"
                        checked={adjustmentType === "subtract"}
                        onChange={() => setAdjustmentType("subtract")}
                      />
                      Deduct Outward Usage (-)
                    </label>
                  </div>
                </div>

                <div className="inv-form-group" style={{ marginBottom: "16px" }}>
                  <label>Quantity to {adjustmentType === "add" ? "Add" : "Deduct"} ({selectedItem.uom})</label>
                  <input
                    type="number"
                    className="inv-input"
                    value={adjustmentQty}
                    onChange={(e) => setAdjustmentQty(e.target.value)}
                    placeholder="Enter quantity"
                    min="1"
                    required
                  />
                </div>

                <div className="inv-form-group">
                  <label>Reason for Adjustment *</label>
                  <select
                    className="inv-select"
                    required
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                  >
                    <option value="">-- Select Reason for Adjustment --</option>
                    <option value="Received Shipment">Received Shipment from Vendor</option>
                    <option value="Transferred to Field">Dispatched to Farmland / Digester</option>
                    <option value="Cycle Count Variance">Audit / Physical Count Variance</option>
                    <option value="Damaged / Spoiled">Damaged or Expired Stock Write-off</option>
                  </select>
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn-secondary" onClick={() => setIsAdjustModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="inv-btn-primary">
                  <CheckCircle2 size={16} />
                  Apply Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details View Modal */}
      {isDetailModalOpen && selectedItem && (
        <div className="inv-modal-overlay" onClick={() => setIsDetailModalOpen(false)}>
          <div className="inv-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <div className="inv-modal-header">
              <h2>Inventory Item Details</h2>
              <button className="inv-modal-close" onClick={() => setIsDetailModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="inv-modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>SKU Code</div>
                  <div style={{ fontWeight: "700", color: "#0f172a" }}>{selectedItem.sku}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Category</div>
                  <div style={{ fontWeight: "600", color: "#1677ff" }}>{selectedItem.category}</div>
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Item Name</div>
                  <div style={{ fontWeight: "700", fontSize: "16px", color: "#0f172a" }}>{selectedItem.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Batch / Lot Number</div>
                  <div style={{ fontWeight: "600" }}>{selectedItem.batchNo}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Plant Facility</div>
                  <div style={{ fontWeight: "600" }}>{selectedItem.plantLocation}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Current On-Hand Stock</div>
                  <div style={{ fontWeight: "800", fontSize: "16px", color: "#059669" }}>
                    {selectedItem.currentStock} {selectedItem.uom}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Minimum Threshold</div>
                  <div style={{ fontWeight: "600" }}>{selectedItem.reorderThreshold} {selectedItem.uom}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Unit Cost</div>
                  <div style={{ fontWeight: "600" }}>₹{selectedItem.unitCost || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Total Valuation</div>
                  <div style={{ fontWeight: "700", color: "#0f172a" }}>
                    ₹{((selectedItem.currentStock || 0) * (selectedItem.unitCost || 0)).toLocaleString("en-IN")}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Expiry Date</div>
                  <div style={{ fontWeight: "600" }}>{selectedItem.expiryDate || "N/A"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Supplier</div>
                  <div style={{ fontWeight: "600" }}>{selectedItem.supplier || "N/A"}</div>
                </div>
                <div style={{ gridColumn: "span 2", backgroundColor: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Notes</div>
                  <div style={{ fontSize: "13px", color: "#334155", marginTop: "4px" }}>{selectedItem.notes || "None."}</div>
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
    </div>
  );
};

export default AgriInventoryOverview;

