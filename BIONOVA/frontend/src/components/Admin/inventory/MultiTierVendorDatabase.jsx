import React, { useState, useEffect } from "react";
import {
  Users,
  Building,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Star,
  FileText,
  CreditCard,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  X,
  Save,
  Award,
  Sparkles,
  TrendingUp,
  Percent,
  Layers,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  ArrowLeft
} from "lucide-react";
import { getInventoryVendors, saveInventoryVendor, deleteInventoryVendor } from "./inventoryApi";
import TableActionMenu from "../../TableActionMenu.jsx";
import "../../../styles/InventoryManagement.css";
import { getScreenPermission } from "../../../utils/permissions";
import { fetchActivePlants, getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";
import {
  validateIndianMobile,
  validateGstin,
  validatePan,
  validateUdyam,
  validateEmail
} from "../../../utils/validation";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const INITIAL_VENDORS = [];

const TIERS = [
  "All Tiers",
  "Tier 1 - Strategic EPC / OEM",
  "Tier 2 - Equipment / Fabricator",
  "Tier 3 - Feedstock & Consumables"
];

const CATEGORIES = [
  "All Categories",
  "Plant Construction & Civil",
  "Piping & Valves",
  "Gas Upgradation & Compressors",
  "Biomass Feedstock & Silage",
  "Structural Hardware & Fasteners"
];

const MSME_CLASSES = [
  "All MSME Classes",
  "Micro Enterprise",
  "Small Enterprise",
  "Medium Enterprise",
  "Large / Non-MSME"
];

const GRADES = [
  "All Grades",
  "Grade A+ (Preferred Partner)",
  "Grade A (Qualified)",
  "Grade B (Monitored)"
];

const MultiTierVendorDatabase = ({ screenPerm: propPerm }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const perm = propPerm || getScreenPermission("VENDOR_MANAGEMENT");
  const plantScope = getUserPlantScope();
  const [plants, setPlants] = useState([]);

  const [vendors, setVendors] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [duplicateAlert, setDuplicateAlert] = useState(null);

  useEffect(() => {
    getInventoryVendors()
      .then((data) => {
        if (Array.isArray(data)) setVendors(data);
      })
      .catch((err) => console.warn("Failed to load inventory vendors:", err));
    const loadPlants = () => fetchActivePlants().then(setPlants);
    loadPlants();
    window.addEventListener("plantsUpdated", loadPlants);
    return () => window.removeEventListener("plantsUpdated", loadPlants);
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [tierFilter, setTierFilter] = useState("All Tiers");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [msmeFilter, setMsmeFilter] = useState("All MSME Classes");
  const [gradeFilter, setGradeFilter] = useState("All Grades");

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // 'add' | 'edit'
  const [selectedVendor, setSelectedVendor] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    vendorCode: "",
    name: "",
    tier: "",
    category: "",
    gstin: "",
    panNo: "",
    msmeStatus: "",
    udyamRegNo: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
    ratingStars: "",
    onTimeDeliveryRate: "",
    qualityAcceptanceRate: "",
    performanceGrade: "",
    paymentTerms: "",
    creditLimit: "",
    activeContractRef: "",
    contractStartDate: "",
    contractEndDate: "",
    slaResponseHours: "",
    slaStatus: "",
    notes: ""
  });

  // NOTE: vendors are loaded from the API on mount. Do not mirror them into
  // localStorage here — the initial empty array used to overwrite the cache
  // before the fetch resolved, making Tier 1/2/3 lists look reset on refresh.

  // Scoped Vendors & KPIs
  const scopedVendors = plantScope.isPlantRestricted
    ? filterRecordsByPlant(vendors, (v) => v.plantLocation)
    : vendors;

  const totalCount = scopedVendors.length;
  const tier1Count = scopedVendors.filter(v => (v.tier || "").includes("Tier 1")).length;
  const tier2Count = scopedVendors.filter(v => (v.tier || "").includes("Tier 2")).length;
  const tier3Count = scopedVendors.filter(v => (v.tier || "").includes("Tier 3")).length;
  const msmeCount = scopedVendors.filter(v => (v.msmeStatus || "") !== "Large / Non-MSME").length;
  const msmePercent = totalCount > 0 ? Math.round((msmeCount / totalCount) * 100) : 0;
  const totalCreditExposure = scopedVendors.reduce((sum, v) => sum + Number(v.creditLimit || 0), 0);
  const creditContractCount = scopedVendors.filter((v) =>
    Number(v.creditLimit || 0) > 0 || Boolean(String(v.activeContractRef || "").trim()) || Boolean(String(v.contractValue || "").trim())
  ).length;
  const avgOnTime = totalCount > 0 ? (scopedVendors.reduce((s, v) => s + Number(v.onTimeDeliveryRate || 0), 0) / totalCount).toFixed(1) : "0.0";
  const avgQuality = totalCount > 0 ? (scopedVendors.reduce((s, v) => s + Number(v.qualityAcceptanceRate || 0), 0) / totalCount).toFixed(1) : "0.0";

  // Filter Logic
  const filteredVendors = scopedVendors.filter(item => {
    const term = (searchTerm || "").toLowerCase();
    const matchesSearch =
      (item.vendorCode || item.vendor_code || "").toLowerCase().includes(term) ||
      (item.name || item.vendorName || item.vendor_name || "").toLowerCase().includes(term) ||
      (item.gstin || "").toLowerCase().includes(term) ||
      (item.contactPerson || item.contact_person || "").toLowerCase().includes(term) ||
      (item.category || "").toLowerCase().includes(term) ||
      (item.udyamRegNo && item.udyamRegNo.toLowerCase().includes(term));

    const matchesTier = tierFilter === "All Tiers" || (item.tier || "").includes(tierFilter);
    const matchesCategory = categoryFilter === "All Categories" || item.category === categoryFilter;
    const matchesMsme = msmeFilter === "All MSME Classes" || item.msmeStatus === msmeFilter;
    const matchesGrade = gradeFilter === "All Grades" || item.performanceGrade === gradeFilter;

    return matchesSearch && matchesTier && matchesCategory && matchesMsme && matchesGrade;
  });

  const handleOpenAdd = () => {
    setModalMode("add");
    setFormData({
      vendorCode: "",
      name: "",
      tier: "",
      category: "",
      gstin: "",
      panNo: "",
      msmeStatus: "",
      udyamRegNo: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
      ratingStars: "",
      onTimeDeliveryRate: "",
      qualityAcceptanceRate: "",
      performanceGrade: "",
      paymentTerms: "",
      creditLimit: "",
      activeContractRef: "",
      contractStartDate: "",
      contractEndDate: "",
      slaResponseHours: "",
      slaStatus: "",
      notes: ""
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode("edit");
    setSelectedVendor(item);
    setFormData({
      vendorCode: "",
      name: "",
      tier: "",
      category: "",
      gstin: "",
      panNo: "",
      msmeStatus: "",
      udyamRegNo: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      plantLocation: "",
      ratingStars: "",
      onTimeDeliveryRate: "",
      qualityAcceptanceRate: "",
      performanceGrade: "",
      paymentTerms: "",
      creditLimit: "",
      activeContractRef: "",
      contractStartDate: "",
      contractEndDate: "",
      slaResponseHours: "",
      slaStatus: "",
      notes: "",
      ...item,
      // Canonical keys only: drop stale alias copies so an edited PAN/Legal
      // Name cannot be overwritten by the old alias value on save.
      vendorName: undefined,
      pan: undefined,
      vendor_code: undefined
    });
    setIsModalOpen(true);
  };

  const handleOpenDetail = (item) => {
    setSelectedVendor(item);
    setIsDetailModalOpen(true);
  };

  const handleDelete = (id) => {
    setConfirmDeleteId(id);
  };

  const confirmDeleteVendor = async () => {
    if (!confirmDeleteId) return;
    const idToDelete = confirmDeleteId;
    setConfirmDeleteId(null);
    await deleteInventoryVendor(idToDelete).catch(err => console.warn(err));
    setVendors(prev => prev.filter(v => v.id !== idToDelete));
    // Resync from the database so the list reflects persisted state.
    getInventoryVendors().then((data) => { if (Array.isArray(data)) setVendors(data); }).catch(() => {});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.vendorCode?.trim()) {
      showAlert("Please enter a Vendor Code.");
      return;
    }
    if (!formData.name?.trim()) {
      showAlert("Please enter Company Legal Name.");
      return;
    }
    if (!/^[A-Za-z\s]+$/.test(formData.name.trim())) {
      showAlert("Company Legal Name may contain letters and spaces only.");
      return;
    }

    const gstinCheck = validateGstin(formData.gstin, { required: true });
    if (!gstinCheck.valid) {
      showAlert(gstinCheck.message);
      return;
    }

    const panCheck = validatePan(formData.panNo, { required: true });
    if (!panCheck.valid) {
      showAlert(panCheck.message);
      return;
    }

    const udyamCheck = validateUdyam(formData.udyamRegNo, { required: false });
    if (!udyamCheck.valid) {
      showAlert(udyamCheck.message);
      return;
    }

    if (!formData.slaStatus) {
      showAlert("Please select SLA Health Status.");
      return;
    }

    const normGstin = formData.gstin.trim().toUpperCase();
    const normPan = formData.panNo.trim().toUpperCase();
    const normUdyam = (formData.udyamRegNo || "").trim().toUpperCase();
    const normCode = (formData.vendorCode || "").trim().toUpperCase();
    const normName = (formData.name || "").trim().toLowerCase();
    const excludeId = modalMode === "edit" ? selectedVendor?.id : null;
    const isOther = (v) => v.id !== excludeId;

    if (vendors.some(v => isOther(v) && (v.gstin || "").trim().toUpperCase() === normGstin)) {
      setDuplicateAlert("A vendor with this GSTIN already exists. Please use a different GSTIN.");
      return;
    }
    if (vendors.some(v => isOther(v) && (v.panNo || v.pan || "").trim().toUpperCase() === normPan)) {
      setDuplicateAlert("A vendor with this PAN Number already exists. Please use a different PAN Number.");
      return;
    }
    if (normUdyam && vendors.some(v => isOther(v) && (v.udyamRegNo || "").trim().toUpperCase() === normUdyam)) {
      setDuplicateAlert("A vendor with this Udyam Registration Number already exists. Please use a different Udyam number.");
      return;
    }
    if (normCode && vendors.some(v => isOther(v) && (v.vendorCode || v.vendor_code || "").trim().toUpperCase() === normCode)) {
      setDuplicateAlert("A vendor with this Vendor Code already exists. Please use a different Vendor Code.");
      return;
    }
    if (normName && vendors.some(v => isOther(v) && (v.name || v.vendorName || "").trim().toLowerCase() === normName)) {
      setDuplicateAlert("A vendor with this Company Legal Name already exists. Please check the name and try again.");
      return;
    }

    const phoneCheck = validateIndianMobile(formData.phone, { required: false });
    if (!phoneCheck.valid) {
      showAlert(phoneCheck.message);
      return;
    }

    const emailCheck = validateEmail(formData.email, { required: false });
    if (!emailCheck.valid) {
      showAlert(emailCheck.message);
      return;
    }

    if (formData.creditLimit !== "" && Number(formData.creditLimit) < 0) {
      showAlert("Approved Credit Limit cannot be negative.");
      return;
    }
    if (formData.ratingStars !== "" && (Number(formData.ratingStars) < 1 || Number(formData.ratingStars) > 5)) {
      showAlert("Star Quality Rating must be between 1.0 and 5.0.");
      return;
    }
    if (formData.onTimeDeliveryRate !== "" && (Number(formData.onTimeDeliveryRate) < 0 || Number(formData.onTimeDeliveryRate) > 100)) {
      showAlert("On-Time Delivery Rate must be between 0% and 100%.");
      return;
    }

    const cleanItem = {
      ...formData,
      // Drop stale alias copies so edited PAN / Legal Name are what persist.
      vendorName: undefined,
      pan: undefined,
      vendor_code: undefined,
      gstin: formData.gstin.trim().toUpperCase(),
      panNo: (formData.panNo || "").trim().toUpperCase(),
      udyamRegNo: (formData.udyamRegNo || "").trim().toUpperCase(),
      ratingStars: Number(formData.ratingStars),
      rating: Number(formData.ratingStars),
      onTimeDeliveryRate: Number(formData.onTimeDeliveryRate),
      qualityAcceptanceRate: Number(formData.qualityAcceptanceRate),
      creditLimit: Number(formData.creditLimit),
      contractValue: formData.contractValue === "" || formData.contractValue == null ? "" : String(formData.contractValue),
      slaResponseHours: formData.slaResponseHours === "" || formData.slaResponseHours == null ? null : Number(formData.slaResponseHours)
    };

    try {
      const res = modalMode === "add"
        ? await saveInventoryVendor(cleanItem)
        : await saveInventoryVendor(cleanItem, selectedVendor.id);
      if (!res) {
        // Backend rejected the save (e.g. duplicate GSTIN/PAN/Udyam on the
        // server, 409). Keep the form open and resync the list from the DB
        // instead of showing an optimistic record that vanishes on refresh.
        setDuplicateAlert("This vendor could not be saved because a record with the same GSTIN, PAN, Udyam, Vendor Code or Company Legal Name already exists.");
        getInventoryVendors().then((data) => { if (Array.isArray(data)) setVendors(data); }).catch(() => {});
        return;
      }
      if (modalMode === "add") {
        setVendors(prev => [res, ...prev.filter(v => v.id !== res.id)]);
      } else {
        setVendors(prev => prev.map(v => v.id === selectedVendor.id ? res : v));
      }
      setIsModalOpen(false);
    } catch (err) {
      console.warn("Failed to save vendor:", err);
      setDuplicateAlert("This vendor could not be saved. Please try again.");
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Vendor Code",
      "Company Name",
      "Supplier Tier",
      "Category",
      "GSTIN",
      "PAN Number",
      "MSME Status",
      "Udyam Reg No",
      "Contact Person",
      "Phone",
      "Email",
      "Star Rating",
      "On-Time Delivery %",
      "Quality Acceptance %",
      "Performance Grade",
      "Payment Terms",
      "Credit Limit (Cr)",
      "Contract Reference",
      "SLA Response Hours",
      "SLA Status",
      "Plant Site"
    ];

    const rows = filteredVendors.map(v => [
      v.vendorCode,
      `"${v.name.replace(/"/g, '""')}"`,
      `"${v.tier}"`,
      `"${v.category}"`,
      v.gstin,
      v.panNo,
      `"${v.msmeStatus}"`,
      `"${v.udyamRegNo || "N/A"}"`,
      `"${v.contactPerson}"`,
      `"${v.phone}"`,
      v.email,
      v.ratingStars,
      `${v.onTimeDeliveryRate}%`,
      `${v.qualityAcceptanceRate}%`,
      `"${v.performanceGrade}"`,
      `"${v.paymentTerms}"`,
      `₹${v.creditLimit} Cr`,
      `"${v.activeContractRef}"`,
      `${v.slaResponseHours} Hrs`,
      `"${v.slaStatus}"`,
      `"${v.plantLocation}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `bionova_vendor_performance_ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="submod-wrapper">
      {/* Title & Action Header */}
      <div className="inv-header-section" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="inv-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Multi-Tier supplier database tracking validated GSTIN/PAN tax credentials, MSME Udyam status, star quality ratings, payment terms, and active SLA contract compliance.
        </p>
        {!isModalOpen && (
        <div className="inv-header-actions" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="inv-btn-secondary" onClick={handleExportCSV}>
            <Download size={16} />
            Export Ledger CSV
          </button>
          <button className="inv-btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} />
            Register New Vendor
          </button>
        </div>
        )}
      </div>

      {/* If isModalOpen is true, render the Full-Page Form Card. Otherwise, render the List & Ribbon */}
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
                <Users size={22} color="#1677ff" />
                {modalMode === "add" ? "Register New Supplier Profile" : "Edit Vendor Profile & Terms"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Register verified suppliers, GSTIN credentials, MSME classification, star performance ratings, and payment terms.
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
              <ArrowLeft size={16} /> Back to Vendor Database
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: "28px" }}>
            {/* Section 1: Vendor Legal Identity & Tax Profiles */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Building size={18} color="#1677ff" /> 1. Vendor Identity & Tax Credentials
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Vendor Code *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={modalMode === "edit"}
                    title={modalMode === "edit" ? "Vendor Code is immutable after creation" : "Unique vendor code (checked on server)"}
                    value={formData.vendorCode}
                    onChange={(e) => setFormData({ ...formData, vendorCode: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: modalMode === "edit" ? "#f8fafc" : "#ffffff", cursor: modalMode === "edit" ? "not-allowed" : "text", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Supplier Tier *
                  </label>
                  <select
                    required
                    value={formData.tier}
                    onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Supplier Tier --</option>
                    <option value="Tier 1 - Strategic EPC / OEM">Tier 1 - Strategic EPC / OEM</option>
                    <option value="Tier 2 - Equipment / Fabricator">Tier 2 - Equipment / Fabricator</option>
                    <option value="Tier 3 - Feedstock & Consumables">Tier 3 - Feedstock & Consumables</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Company Legal Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter company legal name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value.replace(/[^A-Za-z\s]/g, "") })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Procurement Category *
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Procurement Category --</option>
                    <option value="Plant Construction & Civil">Plant Construction & Civil</option>
                    <option value="Piping & Valves">Piping & Valves</option>
                    <option value="Gas Upgradation & Compressors">Gas Upgradation & Compressors</option>
                    <option value="Biomass Feedstock & Silage">Biomass Feedstock & Silage</option>
                    <option value="Structural Hardware & Fasteners">Structural Hardware & Fasteners</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Target Plant Facility
                  </label>
                  <select
                    required
                    disabled={plantScope.isPlantRestricted}
                    value={formData.plantLocation}
                    onChange={(e) => setFormData({ ...formData, plantLocation: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      backgroundColor: plantScope.isPlantRestricted ? "#f8fafc" : "#ffffff",
                      cursor: plantScope.isPlantRestricted ? "not-allowed" : "pointer",
                      appearance: "none",
                      WebkitAppearance: "none",
                      MozAppearance: "none",
                      paddingRight: "38px",
                      backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "right 12px center",
                      backgroundSize: "16px",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="">-- Choose Target Plant Facility --</option>
                    {plants.map(p => {
                      const pName = p.pltNm || p.plantNm || p.name;
                      const pId = p.pltId || p.plantId || p.id || pName;
                      return <option key={pId} value={pName}>{pName}</option>;
                    })}
                    {plantScope.isPlantRestricted && formData.plantLocation && !plants.some(p => (p.pltNm || p.plantNm || p.name) === formData.plantLocation) && (
                      <option value={formData.plantLocation}>{formData.plantLocation}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    GSTIN (15 Digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={15}
                    placeholder="Enter GSTIN"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 15) })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${formData.gstin && !validateGstin(formData.gstin, { required: true }).valid ? "#ef4444" : "#cbd5e1"}`,
                      fontSize: "13.5px",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  />
                  {formData.gstin && !validateGstin(formData.gstin, { required: true }).valid && (
                    <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                      {validateGstin(formData.gstin, { required: true }).message}
                    </span>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    PAN Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="Enter PAN number"
                    value={formData.panNo}
                    onChange={(e) => setFormData({ ...formData, panNo: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 10) })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${formData.panNo && !validatePan(formData.panNo, { required: true }).valid ? "#ef4444" : "#cbd5e1"}`,
                      fontSize: "13.5px",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  />
                  {formData.panNo && !validatePan(formData.panNo, { required: false }).valid && (
                    <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                      {validatePan(formData.panNo, { required: false }).message}
                    </span>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    MSME Classification
                  </label>
                  <select
                    value={formData.msmeStatus}
                    onChange={(e) => setFormData({ ...formData, msmeStatus: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select MSME Classification --</option>
                    <option value="Micro Enterprise">Micro Enterprise</option>
                    <option value="Small Enterprise">Small Enterprise</option>
                    <option value="Medium Enterprise">Medium Enterprise</option>
                    <option value="Large / Non-MSME">Large / Non-MSME</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Udyam Registration Number
                  </label>
                  <input
                    type="text"
                    maxLength={19}
                    placeholder="Enter Udyam registration number"
                    value={formData.udyamRegNo}
                    onChange={(e) => setFormData({ ...formData, udyamRegNo: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 19) })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${formData.udyamRegNo && !validateUdyam(formData.udyamRegNo, { required: false }).valid ? "#ef4444" : "#cbd5e1"}`,
                      fontSize: "13.5px",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  />
                  {formData.udyamRegNo && !validateUdyam(formData.udyamRegNo, { required: false }).valid && (
                    <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                      {validateUdyam(formData.udyamRegNo, { required: false }).message}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Section 2: Contact, Commercials & SLA */}
            <div style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <CreditCard size={18} color="#059669" /> 2. Commercials, Contact Details & SLA Terms
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Contact Person & Designation
                  </label>
                  <input
                    type="text"
                    placeholder="Enter contact person"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter 10-digit mobile number"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${formData.phone && !validateIndianMobile(formData.phone, { required: false }).valid ? "#ef4444" : "#cbd5e1"}`,
                      fontSize: "13.5px",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  />
                  {formData.phone && !validateIndianMobile(formData.phone, { required: false }).valid && (
                    <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                      {validateIndianMobile(formData.phone, { required: false }).message}
                    </span>
                  )}
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Official Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="Enter email address"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${formData.email && !validateEmail(formData.email, { required: false }).valid ? "#ef4444" : "#cbd5e1"}`,
                      fontSize: "13.5px",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  />
                  {formData.email && !validateEmail(formData.email, { required: false }).valid && (
                    <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                      {validateEmail(formData.email, { required: false }).message}
                    </span>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Payment Terms
                  </label>
                  <select
                    value={formData.paymentTerms}
                    onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Payment Terms --</option>
                    <option value="Net 30 Days">Net 30 Days</option>
                    <option value="Net 45 Days">Net 45 Days</option>
                    <option value="Net 15 Days">Net 15 Days</option>
                    <option value="20% Advance + 80% on Dispatch">20% Advance + 80% on Dispatch</option>
                    <option value="Milestone Progress Billing">Milestone Progress Billing</option>
                    <option value="100% LC at Sight">100% LC at Sight</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Approved Credit Limit (₹ Cr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.creditLimit}
                    onChange={(e) => setFormData({ ...formData, creditLimit: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Star Quality Rating (1.0 to 5.0)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={formData.ratingStars}
                    onChange={(e) => setFormData({ ...formData, ratingStars: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    On-Time Delivery Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.onTimeDeliveryRate}
                    onChange={(e) => setFormData({ ...formData, onTimeDeliveryRate: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Quality Acceptance Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={formData.qualityAcceptanceRate ?? ""}
                    onChange={(e) => setFormData({ ...formData, qualityAcceptanceRate: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    SLA Response Hours
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={formData.slaResponseHours ?? ""}
                    onChange={(e) => setFormData({ ...formData, slaResponseHours: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Contract Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.contractStartDate ? String(formData.contractStartDate).slice(0, 10) : ""}
                    onChange={(e) => setFormData({ ...formData, contractStartDate: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Contract End Date
                  </label>
                  <input
                    type="date"
                    value={formData.contractEndDate ? String(formData.contractEndDate).slice(0, 10) : ""}
                    onChange={(e) => setFormData({ ...formData, contractEndDate: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Contract Value (₹ Cr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.contractValue ?? ""}
                    onChange={(e) => setFormData({ ...formData, contractValue: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Address
                  </label>
                  <input
                    type="text"
                    value={formData.address ?? ""}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Performance Grade
                  </label>
                  <select
                    value={formData.performanceGrade}
                    onChange={(e) => setFormData({ ...formData, performanceGrade: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Performance Grade --</option>
                    <option value="Grade A+ (Preferred Partner)">Grade A+ (Preferred Partner)</option>
                    <option value="Grade A (Qualified)">Grade A (Qualified)</option>
                    <option value="Grade B (Monitored)">Grade B (Monitored)</option>
                    <option value="Grade C (Probation)">Grade C (Probation)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    SLA Health Status *
                  </label>
                  <select
                    required
                    value={formData.slaStatus}
                    onChange={(e) => setFormData({ ...formData, slaStatus: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select SLA Health Status --</option>
                    <option value="100% Compliant">100% Compliant</option>
                    <option value="Satisfactory">Satisfactory</option>
                    <option value="Review Required">Review Required</option>
                    <option value="Breach Penalty">Breach Penalty</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Active Contract Reference & PO Details
                  </label>
                  <input
                    type="text"
                    placeholder="Enter active contract reference"
                    value={formData.activeContractRef}
                    onChange={(e) => setFormData({ ...formData, activeContractRef: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Vendor Audit Notes & Capabilities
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
                <Save size={16} /> {modalMode === "add" ? "Save Vendor Record" : "Update Profile"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* MSME & SLA Statutory Compliance Ribbon */}
          <div style={{
            background: "linear-gradient(135deg, #02153f 0%, #002b80 60%, #1e40af 100%)",
            color: "#ffffff",
            borderRadius: "14px",
            padding: "18px 24px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
            boxShadow: "0 4px 16px -2px rgba(2, 21, 63, 0.28)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <div style={{
                width: "46px",
                height: "46px",
                borderRadius: "12px",
                backgroundColor: "rgba(255, 255, 255, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#38bdf8",
                flexShrink: 0
              }}>
                <ShieldCheck size={26} />
              </div>
              <div>
                <div style={{ fontSize: "15px", fontWeight: "800", letterSpacing: "-0.2px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>MSME Priority Procurement & SLA Compliance Directive</span>
                  <span style={{
                    background: "#059669",
                    color: "#ffffff",
                    padding: "2px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: "700"
                  }}>
                    Active Target Met
                  </span>
                </div>
                <div style={{ fontSize: "13px", color: "#bfdbfe", marginTop: "4px", lineHeight: "1.4" }}>
                  <strong>{msmePercent}% of active vendor base</strong> is verified Micro, Small & Medium Enterprises (Udyam Verified). Average SLA specification adherence is operating at <strong>{avgQuality}%</strong> across all plant sites.
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <span style={{
                background: "rgba(16, 185, 129, 0.22)",
                border: "1px solid rgba(16, 185, 129, 0.6)",
                color: "#6ee7b7",
                padding: "6px 14px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "700",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px"
              }}>
                <CheckCircle2 size={14} /> 100% Tax Compliant (GSTIN Validated)
              </span>
            </div>
          </div>

          {/* 4 Gorgeous KPI Summary Cards */}
          <div className="inv-kpi-grid">
            {/* Card 1 */}
            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>
                <Building size={24} />
              </div>
              <div className="inv-kpi-info">
                <h3>Registered Suppliers</h3>
                <div className="inv-kpi-value">{totalCount} Vendors</div>
                <p className="inv-kpi-subtext">
                  {tier1Count} Tier-1 Strategic • {tier2Count} Tier-2 • {tier3Count} Tier-3
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                <Award size={24} />
              </div>
              <div className="inv-kpi-info">
                <h3>MSME Udyam Certified</h3>
                <div className="inv-kpi-value" style={{ color: "#15803d" }}>
                  {msmeCount} Enterprises ({msmePercent}%)
                </div>
                <p className="inv-kpi-subtext" style={{ color: "#059669" }}>
                  Micro, Small & Medium Accredited
                </p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#fffbeb", color: "#d97706" }}>
                <Star size={24} />
              </div>
              <div className="inv-kpi-info">
                <h3>Performance Scorecard</h3>
                <div className="inv-kpi-value" style={{ color: "#d97706" }}>
                  {avgOnTime}% On-Time
                </div>
                <p className="inv-kpi-subtext" style={{ color: "#059669" }}>
                  {avgQuality}% Quality Acceptance Rate
                </p>
              </div>
            </div>

            {/* Card 4 */}
            <div className="inv-kpi-card">
              <div className="inv-kpi-icon" style={{ backgroundColor: "#f5f3ff", color: "#7c3aed" }}>
                <CreditCard size={24} />
              </div>
              <div className="inv-kpi-info">
                <h3>Credit & Contract Enterprises</h3>
                <div className="inv-kpi-value">{creditContractCount} Enterprises</div>
                <p className="inv-kpi-subtext">Credit exposure: ₹{totalCreditExposure.toFixed(1)} Cr</p>
              </div>
            </div>
          </div>

          {/* Search and Filters Card */}
          <div className="inv-controls-card">
            <div className="inv-controls-row">
              <div className="inv-search-box">
                <Search className="inv-search-icon" size={16} />
                <input
                  type="text"
                  className="inv-search-input"
                  placeholder="Search by vendor name, code, GSTIN, contact person, or category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="inv-filter-group">
                <select
                  className="inv-select"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                >
                  <option value="All Tiers">All Supplier Tiers</option>
                  <option value="Tier 1 - Strategic EPC / OEM">Tier 1 (Strategic EPC)</option>
                  <option value="Tier 2 - Equipment / Fabricator">Tier 2 (Fabricator)</option>
                  <option value="Tier 3 - Feedstock & Consumables">Tier 3 (Consumables)</option>
                </select>

                <select
                  className="inv-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="All Categories">All Categories</option>
                  <option value="Plant Construction & Civil">Civil & Construction</option>
                  <option value="Piping & Valves">Piping & Valves</option>
                  <option value="Gas Upgradation & Compressors">Gas Upgradation</option>
                  <option value="Biomass Feedstock & Silage">Biomass Feedstock</option>
                  <option value="Structural Hardware & Fasteners">Hardware & Fasteners</option>
                </select>

                <select
                  className="inv-select"
                  value={msmeFilter}
                  onChange={(e) => setMsmeFilter(e.target.value)}
                >
                  {MSME_CLASSES.map((m, idx) => (
                    <option key={idx} value={m}>{m}</option>
                  ))}
                </select>

                <select
                  className="inv-select"
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                >
                  <option value="All Grades">All Grades</option>
                  <option value="Grade A+ (Preferred Partner)">Grade A+ (Preferred)</option>
                  <option value="Grade A (Qualified)">Grade A (Qualified)</option>
                  <option value="Grade B (Monitored)">Grade B (Monitored)</option>
                  <option value="Grade C (Probation)">Grade C (Probation)</option>
                </select>

                {(searchTerm || tierFilter !== "All Tiers" || categoryFilter !== "All Categories" || msmeFilter !== "All MSME Classes" || gradeFilter !== "All Grades") && (
                  <button
                    type="button"
                    className="inv-btn-secondary"
                    style={{ padding: "8px 12px", fontSize: "12.5px", gap: "6px" }}
                    onClick={() => {
                      setSearchTerm("");
                      setTierFilter("All Tiers");
                      setCategoryFilter("All Categories");
                      setMsmeFilter("All MSME Classes");
                      setGradeFilter("All Grades");
                    }}
                  >
                    <RotateCcw size={13} /> Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Master Vendor Table Card */}
          <div className="inv-table-card">
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "#0f172a" }}>
                  Multi-Tier Vendor Master & Performance Ledger ({filteredVendors.length})
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Verified GSTIN tax IDs, MSME Udyam status, on-time delivery ratings, and payment term matrices.
                </p>
              </div>
              <span style={{ fontSize: "12px", color: "#2563eb", fontWeight: "600" }}>
                Showing {filteredVendors.length} of {totalCount} Suppliers
              </span>
            </div>

            <div className="inv-table-wrapper">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>Vendor Code & Legal Name</th>
                    <th>Supplier Tier & Category</th>
                    <th>Tax Credentials & MSME</th>
                    <th>Performance Ratings</th>
                    <th>Commercial Payment Terms</th>
                    <th>SLA Contract Health</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVendors.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                        No vendor profiles match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredVendors.map((vendor) => {
                      const isMsme = vendor.msmeStatus !== "Large / Non-MSME";
                      const tierClass = vendor.tier.includes("Tier 1") ? "tier-1" : vendor.tier.includes("Tier 2") ? "tier-2" : "tier-3";
                      const slaClass = vendor.slaStatus.includes("100%") ? "compliant" : vendor.slaStatus.includes("Satisfactory") ? "satisfactory" : "warning";

                      return (
                        <tr key={vendor.id} className="vnd-vendor-row">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                          {/* Name & Contact */}
                          <td>
                            <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13.5px" }}>
                              {vendor.name}
                            </div>
                            <div style={{ fontSize: "11px", color: "#2563eb", fontWeight: "600", fontFamily: "monospace", marginTop: "1px" }}>
                              {vendor.vendorCode} • {vendor.plantLocation}
                            </div>
                            <div style={{ fontSize: "11.5px", color: "#64748b", display: "flex", alignItems: "center", gap: "4px", marginTop: "3px" }}>
                              <Phone size={12} color="#64748b" /> {vendor.contactPerson} ({vendor.phone})
                            </div>
                          </td>

                          {/* Tier & Category */}
                          <td>
                            <span className={`vnd-tier-pill ${tierClass}`}>
                              {vendor.tier.split(" - ")[0]}
                            </span>
                            <div style={{ fontSize: "12.5px", fontWeight: "600", color: "#334155", marginTop: "4px" }}>
                              {vendor.category}
                            </div>
                          </td>

                          {/* Tax Credentials & MSME */}
                          <td>
                            <div className="vnd-tax-id">
                              GST: {vendor.gstin}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b", fontFamily: "monospace", marginTop: "1px" }}>
                              PAN: {vendor.panNo}
                            </div>
                            <div style={{ marginTop: "4px" }}>
                              <span className={`vnd-msme-pill ${!isMsme ? "non-msme" : ""}`}>
                                {isMsme ? <ShieldCheck size={11} /> : null}
                                {isMsme ? `MSME: ${vendor.msmeStatus}` : "Non-MSME (Large)"}
                              </span>
                            </div>
                          </td>

                          {/* Ratings */}
                          <td style={{ minWidth: "160px" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <div className="vnd-rating-pill">
                                <Star size={13} fill="#b45309" color="#b45309" />
                                <span>{vendor.ratingStars} / 5.0</span>
                              </div>
                              <span style={{
                                fontSize: "10.5px",
                                fontWeight: "700",
                                color: vendor.performanceGrade.includes("A+") ? "#15803d" : vendor.performanceGrade.includes("A") ? "#2563eb" : "#d97706"
                              }}>
                                {vendor.performanceGrade.split(" ")[0]} {vendor.performanceGrade.split(" ")[1]}
                              </span>
                            </div>

                            <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px", display: "flex", justifyContent: "space-between" }}>
                              <span>On-Time: <strong>{vendor.onTimeDeliveryRate}%</strong></span>
                              <span>Quality: <strong>{vendor.qualityAcceptanceRate}%</strong></span>
                            </div>
                            <div className="vnd-progress-bar-mini">
                              <div
                                className="vnd-progress-fill"
                                style={{
                                  width: `${vendor.onTimeDeliveryRate}%`,
                                  backgroundColor: vendor.onTimeDeliveryRate > 95 ? "#10b981" : vendor.onTimeDeliveryRate > 90 ? "#3b82f6" : "#f59e0b"
                                }}
                              />
                            </div>
                          </td>

                          {/* Payment Terms & Credit */}
                          <td>
                            <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "12.5px" }}>
                              {vendor.paymentTerms}
                            </div>
                            <div style={{ fontSize: "12px", color: "#2563eb", fontWeight: "600", marginTop: "2px" }}>
                              Credit Line: <strong>₹{vendor.creditLimit} Cr</strong>
                            </div>
                            <div style={{ fontSize: "10.5px", color: "#64748b", fontFamily: "monospace", marginTop: "1px" }}>
                              PO: {vendor.activeContractRef}
                            </div>
                          </td>

                          {/* SLA Health */}
                          <td>
                            <span className={`vnd-sla-badge ${slaClass}`}>
                              <CheckCircle2 size={12} />
                              {vendor.slaStatus}
                            </span>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px" }}>
                              Response: &lt; {vendor.slaResponseHours}h
                            </div>
                          </td>

                          {/* Actions */}
                          <td style={{ textAlign: "right" }}>
                            <TableActionMenu
                              actions={[
                                {
                                  label: "View Vendor Dossier",
                                  icon: Eye,
                                  onClick: () => handleOpenDetail(vendor)
                                },
                                {
                                  label: "Edit Vendor",
                                  icon: Edit2,
                                  onClick: () => handleOpenEdit(vendor)
                                },
                                {
                                  label: "Delete Vendor",
                                  icon: Trash2,
                                  danger: true,
                                  onClick: () => handleDelete(vendor.id)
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

      {/* Detailed Dossier Modal */}
      {isDetailModalOpen && selectedVendor && (
        <div className="inv-modal-overlay">
          <div className="inv-modal" style={{ maxWidth: "680px" }}>
            <div className="inv-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  backgroundColor: "#eff6ff",
                  color: "#2563eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #bfdbfe"
                }}>
                  <Building size={22} />
                </div>
                <div>
                  <h2 style={{ fontSize: "16px", margin: 0, color: "#0f172a" }}>{selectedVendor.name}</h2>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    Dossier Code: <strong>{selectedVendor.vendorCode}</strong> • {selectedVendor.tier}
                  </span>
                </div>
              </div>
              <button className="inv-modal-close" onClick={() => setIsDetailModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="inv-modal-body" style={{ padding: "20px 24px" }}>
              {/* Profile Card Header */}
              <div className="vnd-dossier-hero">
                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>PRIMARY CATEGORY</div>
                  <div style={{ fontSize: "13.5px", fontWeight: "700", color: "#0f172a", marginTop: "2px" }}>
                    {selectedVendor.category}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>TARGET PLANT SITE</div>
                  <div style={{ fontSize: "13.5px", fontWeight: "700", color: "#2563eb", marginTop: "2px" }}>
                    {selectedVendor.plantLocation}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>CONTACT EXECUTIVE</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#0f172a", marginTop: "2px" }}>
                    {selectedVendor.contactPerson}
                  </div>
                  <div style={{ fontSize: "11.5px", color: "#64748b" }}>{selectedVendor.phone}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>OFFICIAL EMAIL & HQ</div>
                  <div style={{ fontSize: "12px", color: "#2563eb", marginTop: "2px" }}>{selectedVendor.email}</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>{selectedVendor.address}</div>
                </div>
              </div>

              {/* Statutory Tax IDs & MSME Accreditation */}
              <div style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "16px",
                marginBottom: "18px"
              }}>
                <h4 style={{ margin: "0 0 12px 0", fontSize: "13px", fontWeight: "700", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
                  <ShieldCheck size={16} color="#059669" /> Statutory Tax Credentials & MSME Accreditation
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
                  <div style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>GSTIN (Verified)</div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", fontFamily: "monospace", marginTop: "2px" }}>
                      {selectedVendor.gstin}
                    </div>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "10px 12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>PAN Identification</div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", fontFamily: "monospace", marginTop: "2px" }}>
                      {selectedVendor.panNo}
                    </div>
                  </div>
                  <div style={{ background: "#f0fdf4", padding: "10px 12px", borderRadius: "8px", border: "1px solid #bbf7d0" }}>
                    <div style={{ fontSize: "11px", color: "#166534", fontWeight: "700" }}>MSME STATUS</div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#15803d", marginTop: "2px" }}>
                      {selectedVendor.msmeStatus}
                    </div>
                    <div style={{ fontSize: "10.5px", color: "#166534", fontFamily: "monospace" }}>
                      Udyam: {selectedVendor.udyamRegNo || "N/A"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Historical Performance Ratings & SLA Scorecard */}
              <div style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "16px",
                marginBottom: "18px"
              }}>
                <h4 style={{ margin: "0 0 12px 0", fontSize: "13px", fontWeight: "700", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Award size={16} color="#d97706" /> Historical Performance & SLA Scorecard
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "12px" }}>
                  <div style={{ textAlign: "center", background: "#fffbeb", padding: "12px 8px", borderRadius: "8px", border: "1px solid #fef3c7" }}>
                    <div style={{ fontSize: "20px", fontWeight: "800", color: "#d97706" }}>
                      ★ {selectedVendor.ratingStars}
                    </div>
                    <div style={{ fontSize: "11px", color: "#92400e", fontWeight: "600" }}>Quality Score (5.0)</div>
                  </div>

                  <div style={{ textAlign: "center", background: "#eff6ff", padding: "12px 8px", borderRadius: "8px", border: "1px solid #bfdbfe" }}>
                    <div style={{ fontSize: "20px", fontWeight: "800", color: "#2563eb" }}>
                      {selectedVendor.onTimeDeliveryRate}%
                    </div>
                    <div style={{ fontSize: "11px", color: "#1e40af", fontWeight: "600" }}>On-Time Delivery</div>
                  </div>

                  <div style={{ textAlign: "center", background: "#f0fdf4", padding: "12px 8px", borderRadius: "8px", border: "1px solid #bbf7d0" }}>
                    <div style={{ fontSize: "20px", fontWeight: "800", color: "#16a34a" }}>
                      {selectedVendor.qualityAcceptanceRate}%
                    </div>
                    <div style={{ fontSize: "11px", color: "#166534", fontWeight: "600" }}>Quality Acceptance</div>
                  </div>

                  <div style={{ textAlign: "center", background: "#f8fafc", padding: "12px 8px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#0f172a" }}>
                      &lt; {selectedVendor.slaResponseHours}h
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "600" }}>SLA Response Time</div>
                  </div>
                </div>
              </div>

              {/* Commercial Terms & Credit Ledger */}
              <div style={{
                background: "#f8fafc",
                borderRadius: "10px",
                padding: "16px",
                border: "1px solid #e2e8f0"
              }}>
                <h4 style={{ margin: "0 0 10px 0", fontSize: "13px", fontWeight: "700", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
                  <CreditCard size={16} color="#2563eb" /> Commercial Terms & Active Contract Details
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "12.5px" }}>
                  <div>
                    <span style={{ color: "#64748b" }}>Payment Terms:</span> <strong>{selectedVendor.paymentTerms}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Credit Exposure:</span> <strong style={{ color: "#2563eb" }}>₹{selectedVendor.creditLimit} Cr</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Agreement Ref:</span> <strong>{selectedVendor.activeContractRef}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>SLA Compliance:</span> <strong style={{ color: "#059669" }}>{selectedVendor.slaStatus}</strong>
                  </div>
                  <div style={{ gridColumn: "span 2", marginTop: "4px" }}>
                    <span style={{ color: "#64748b" }}>Procurement Notes:</span> <span>{selectedVendor.notes}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="inv-modal-footer">
              <button className="inv-btn-primary" onClick={() => setIsDetailModalOpen(false)}>
                Close Dossier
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
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700" }}>Confirm Vendor Deletion</h3>
              </div>
              <button className="inv-modal-close" onClick={() => setConfirmDeleteId(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="inv-modal-body" style={{ padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "14px", color: "#334155", lineHeight: 1.5 }}>
                Are you sure you want to remove this vendor from the database? This action cannot be undone.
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
                onClick={confirmDeleteVendor}
              >
                Delete Vendor
              </button>
            </div>
          </div>
        </div>
      )}
      {duplicateAlert && (
        <div className="inv-modal-overlay" onClick={() => setDuplicateAlert(null)} style={{ zIndex: 1065 }}>
          <div className="inv-modal-content" style={{ maxWidth: "440px" }} onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true" aria-label="Duplicate vendor">
            <div className="inv-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <AlertTriangle size={20} color="#dc2626" />
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700" }}>Already Exists</h3>
              </div>
              <button className="inv-modal-close" onClick={() => setDuplicateAlert(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="inv-modal-body" style={{ padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "14px", color: "#334155", lineHeight: 1.5 }}>
                {duplicateAlert}
              </p>
            </div>
            <div className="inv-modal-footer" style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="inv-btn-primary" onClick={() => setDuplicateAlert(null)}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiTierVendorDatabase;
