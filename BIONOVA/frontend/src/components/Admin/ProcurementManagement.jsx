import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../Sidebar.jsx";
import Header from "../Header.jsx";
import {
  ShoppingCart,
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
  Building,
  DollarSign,
  FileText,
  FileCheck,
  PackageCheck,
  Truck,
  X,
  Save,
  Printer,
  ArrowLeft,
  Lock,
  Layers,
  Calendar
} from "lucide-react";
import ProcurementDashboard from "./supplychain/ProcurementDashboard.jsx";
import TableActionMenu from "../TableActionMenu.jsx";
import "../../styles/SupplyChainOperations.css";
import { getScreenPermission } from "../../utils/permissions";
import { fetchActivePlants, getUserPlantScope, filterRecordsByPlant, isPlantMatch } from "../../utils/plantContext";
import {
  getProcurementSuppliers,
  saveProcurementSupplier,
  deleteProcurementSupplier,
  getPurchaseRequisitions,
  savePurchaseRequisition,
  deletePurchaseRequisition,
  getPurchaseOrders,
  savePurchaseOrder,
  deletePurchaseOrder,
  getDeliveryNotes,
  saveDeliveryNote,
  deleteDeliveryNote
} from "../../utils/supplyChainApi";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../Common/BionovaDialogs.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

// Utility: Format any date representation strictly into DD-MM-YYYY format across all devices
export const formatToDDMMYYYY = (val) => {
  if (!val) return "";
  const str = String(val).trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const parts = str.split("T")[0].split("-");
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
  }
  const d = new Date(val);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }
  return str;
};

// Utility: Convert DD-MM-YYYY to YYYY-MM-DD for native HTML5 date picker sync
export const parseDDMMYYYYToISO = (val) => {
  if (!val) return "";
  const str = String(val).trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(str)) {
    const [d, m, y] = str.split("-");
    return `${y}-${m}-${d}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.split("T")[0];
  }
  return str;
};

const getPrLineEstimate = (item) => {
  const directCost = item.estCost ?? item.estimatedCost ?? item.estimated_cost ?? item.lineTotal ?? item.totalCost;
  if (directCost !== "" && directCost !== null && directCost !== undefined) {
    return Number(directCost) || 0;
  }
  const quantity = Number(item.qty ?? item.quantity ?? 0) || 0;
  const unitCost = Number(item.unitCost ?? item.unitPrice ?? item.estimatedUnitCost ?? 0) || 0;
  return quantity * unitCost;
};

const getPrEstimatedBudget = (pr) => {
  const storedTotal = Number(pr.totalEstCost ?? pr.total_est_cost ?? pr.estimatedCost ?? pr.estimated_cost);
  if (Number.isFinite(storedTotal) && storedTotal > 0) return storedTotal;
  return Array.isArray(pr.items) ? pr.items.reduce((sum, item) => sum + getPrLineEstimate(item), 0) : 0;
};

// CustomDateInput: Guaranteed DD-MM-YYYY display on every device/OS/browser
const CustomDateInput = ({ value, onChange, required, placeholder = "DD-MM-YYYY", min }) => {
  const hiddenInputRef = React.useRef(null);
  const displayVal = formatToDDMMYYYY(value);
  const isoVal = parseDDMMYYYYToISO(value);
  const minIso = min ? parseDDMMYYYYToISO(min) : undefined;

  const handlePickerChange = (e) => {
    const pickedIso = e.target.value;
    if (pickedIso) {
      onChange(formatToDDMMYYYY(pickedIso));
    }
  };

  const handleManualInput = (e) => {
    onChange(e.target.value);
  };

  const openCalendar = () => {
    if (hiddenInputRef.current) {
      try {
        if (hiddenInputRef.current.showPicker) {
          hiddenInputRef.current.showPicker();
        } else {
          hiddenInputRef.current.focus();
          hiddenInputRef.current.click();
        }
      } catch (err) {
        hiddenInputRef.current.click();
      }
    }
  };

  return (
    <div style={{ position: "relative", width: "100%", display: "flex", alignItems: "center" }}>
      <input
        type="text"
        required={required}
        value={displayVal}
        onChange={handleManualInput}
        placeholder={placeholder}
        style={{
          width: "100%",
          paddingRight: "40px",
          fontFamily: "inherit",
          fontSize: "14px"
        }}
        onClick={openCalendar}
      />
      <input
        ref={hiddenInputRef}
        type="date"
        tabIndex={-1}
        min={minIso || undefined}
        value={isoVal}
        onChange={handlePickerChange}
        style={{
          position: "absolute",
          right: "10px",
          top: "50%",
          transform: "translateY(-50%)",
          opacity: 0,
          width: "24px",
          height: "24px",
          cursor: "pointer",
          pointerEvents: "none"
        }}
      />
      <button
        type="button"
        onClick={openCalendar}
        style={{
          position: "absolute",
          right: "10px",
          top: "50%",
          transform: "translateY(-50%)",
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: "4px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#64748B"
        }}
        title="Select Date (DD-MM-YYYY)"
      >
        <Calendar size={18} />
      </button>
    </div>
  );
};

const DateInputDDMMYYYY = CustomDateInput;

const ProcurementManagement = ({ onLogout, userRole }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const screenPerm = getScreenPermission("PROCUREMENT_MANAGEMENT");
  const { tab } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(tab || "dashboard");
  const [plants, setPlants] = useState([]);
  const plantScope = getUserPlantScope();

  // Data states
  const [suppliers, setSuppliers] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [deliveryNotes, setDeliveryNotes] = useState([]);

  // Filter / Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Form View States (Full Page Form)
  const [formMode, setFormMode] = useState(null); // 'create_po' | 'create_pr' | 'create_supplier' | 'create_grn' | null
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [supplierErrors, setSupplierErrors] = useState({});
  const [grnErrors, setGrnErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: null
  });

  // Form States
  const [poForm, setPoForm] = useState({
    poNumber: "",
    supplierName: "",
    plantFacility: "",
    orderDate: formatToDDMMYYYY(new Date()),
    deliveryDate: formatToDDMMYYYY(new Date(Date.now() + 14 * 86400000)),
    paymentTerms: "",
    deliveryTerms: "FOR Destination Plant Site",
    shippingAddress: "",
    items: [{ description: "", sku: "", qty: 1, unit: "", unitPrice: 0, taxRate: "", lineTotal: 0 }],
    status: "Issued"
  });

  const [prForm, setPrForm] = useState({
    prNumber: "",
    department: "",
    plantFacility: "",
    priority: "",
    requiredDate: "",
    justification: "",
    items: [{ itemName: "", qty: 1, uom: "MT", estCost: 0 }],
    status: "Pending Approval"
  });

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    tier: "",
    category: "",
    gstin: "",
    pan: "",
    udyamRegNo: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    paymentTerms: "",
    plantFacility: "",
    rating: 5,
    status: "Active"
  });

  const [grnForm, setGrnForm] = useState({
    grnNumber: "",
    poNumber: "",
    supplierName: "",
    transporter: "",
    vehicleNo: "",
    eWayBill: "",
    receivedDate: new Date().toISOString().split("T")[0],
    receivingZone: "Raw Feedstock Silo Yard",
    orderedQty: 0,
    dispatchedQty: 0,
    receivedQty: 0,
    acceptedQty: 0,
    rejectedQty: 0,
    inspectionStatus: "",
    remarks: ""
  });

  // Load Initial Data
  useEffect(() => {
    loadAllData();
    fetchPlants();
    const handlePlantsUpdated = () => fetchPlants();
    window.addEventListener("plantsUpdated", handlePlantsUpdated);
    return () => window.removeEventListener("plantsUpdated", handlePlantsUpdated);
  }, []);

  useEffect(() => {
    if (!tab) {
      setActiveTab("dashboard");
      setFormMode(null);
      setViewingItem(null);
    } else if (["dashboard", "pos", "requisitions", "vendors", "deliveries"].includes(tab)) {
      setActiveTab(tab);
      setFormMode(null);
      setViewingItem(null);
    }
  }, [tab]);

  const fetchPlants = async () => {
    const active = await fetchActivePlants();
    if (Array.isArray(active)) {
      setPlants(active);
    }
  };

  const loadAllData = async () => {
    const [sups, prs, pos, grns] = await Promise.all([
      getProcurementSuppliers(),
      getPurchaseRequisitions(),
      getPurchaseOrders(),
      getDeliveryNotes()
    ]);
    setSuppliers(sups);
    setRequisitions(prs);
    setPurchaseOrders(pos);
    setDeliveryNotes(grns);
  };

  // Switch Tab Handler
  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setFormMode(null);
    setEditingItem(null);
    setViewingItem(null);
    setSupplierErrors({});
    setGrnErrors({});
    setSearchQuery("");
    setStatusFilter("All");
    navigate(`/procurement/${newTab}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Purchase Order Form Operations ---
  const generateNextPoNumber = (poList = purchaseOrders) => {
    const currentYear = new Date().getFullYear();
    const prefix = `PO-${currentYear}-`;
    let maxSeq = 0;
    (poList || []).forEach(po => {
      const num = po.poNumber || po.po_number || "";
      if (num.startsWith(prefix)) {
        const digits = num.substring(prefix.length).replace(/[^0-9]/g, "");
        if (digits) {
          const val = parseInt(digits, 10);
          if (!isNaN(val) && val > maxSeq) {
            maxSeq = val;
          }
        }
      }
    });
    return `PO-${currentYear}-${String(maxSeq + 1).padStart(4, "0")}`;
  };

  const handleOpenCreatePO = async () => {
    let nextPoNumber = generateNextPoNumber(purchaseOrders);

    try {
      const token = sessionStorage.getItem("authToken") || localStorage.getItem("authToken") || "";
      const res = await fetch(`${apiBaseUrl}/api/procurement/next-po-number`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.nextPoNumber) {
          nextPoNumber = data.nextPoNumber;
        }
      }
    } catch (e) {
      console.warn("Using offline next PO calculation:", e);
    }

    const defaultPlant = plantScope.isPlantRestricted
      ? plantScope.userPltNm
      : "";
    const todayDDMMYYYY = formatToDDMMYYYY(new Date());
    const deliveryDDMMYYYY = formatToDDMMYYYY(new Date(Date.now() + 14 * 86400000));

    setPoForm({
      poNumber: nextPoNumber,
      supplierName: "",
      plantFacility: defaultPlant,
      orderDate: todayDDMMYYYY,
      deliveryDate: deliveryDDMMYYYY,
      paymentTerms: "",
      deliveryTerms: "",
      shippingAddress: "",
      items: [{ description: "", sku: "", qty: "", unit: "", unitPrice: "", taxRate: "", lineTotal: 0 }],
      status: "Issued"
    });
    setEditingItem(null);
    setFormMode("create_po");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePoItemChange = (index, field, value) => {
    const updatedItems = [...poForm.items];
    updatedItems[index][field] = value;
    const qty = parseFloat(updatedItems[index].qty) || 0;
    const price = parseFloat(updatedItems[index].unitPrice) || 0;
    const taxRate = parseFloat(updatedItems[index].taxRate) || 0;
    const sub = qty * price;
    updatedItems[index].lineTotal = Math.round(sub + (sub * taxRate) / 100);
    setPoForm({ ...poForm, items: updatedItems });
  };

  const handleAddPoItem = () => {
    setPoForm({
      ...poForm,
      items: [
        ...poForm.items,
        { description: "", sku: "", qty: 1, unit: "", unitPrice: 0, taxRate: "", lineTotal: 0 }
      ]
    });
  };

  const handleRemovePoItem = (index) => {
    if (poForm.items.length <= 1) return;
    setPoForm({ ...poForm, items: poForm.items.filter((_, i) => i !== index) });
  };

  const handleSavePO = async (e) => {
    e.preventDefault();
    // Compare as real dates: DD-MM-YYYY strings do not order lexicographically.
    const orderIso = parseDDMMYYYYToISO(poForm.orderDate);
    const deliveryIso = parseDDMMYYYYToISO(poForm.deliveryDate);
    if (orderIso && deliveryIso && /^\d{4}-\d{2}-\d{2}$/.test(orderIso) && /^\d{4}-\d{2}-\d{2}$/.test(deliveryIso) && deliveryIso < orderIso) {
      showAlert("Expected Delivery Date cannot be earlier than PO Order Date.");
      return;
    }
    if (!poForm.shippingAddress || !poForm.shippingAddress.trim()) {
      showAlert("Please enter Delivery Terms & Shipping Address.");
      return;
    }
    const numOr0 = (v) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    };
    const normalizedItems = poForm.items.map(it => ({
      ...it,
      qty: numOr0(it.qty),
      unitPrice: numOr0(it.unitPrice),
      taxRate: numOr0(it.taxRate)
    }));
    const subtotal = normalizedItems.reduce((acc, it) => acc + (it.qty * it.unitPrice), 0);
    const taxAmount = normalizedItems.reduce((acc, it) => acc + (it.qty * it.unitPrice * (it.taxRate / 100)), 0);
    const totalAmount = Math.round(subtotal + taxAmount);

    const payload = {
      ...poForm,
      items: normalizedItems,
      id: editingItem ? editingItem.id : undefined,
      subtotal,
      taxAmount,
      totalAmount
    };

    const savedPo = await savePurchaseOrder(payload);
    if (!savedPo) {
      showAlert("Failed to save purchase order to the database. Please try again.");
      return;
    }
    await loadAllData();
    setFormMode(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Purchase Requisition Operations ---
  const handleOpenCreatePR = () => {
    const currentYear = new Date().getFullYear();
    const maxSeq = requisitions.reduce((max, r) => {
      const m = String(r.prNumber || "").match(new RegExp(`^PR-${currentYear}-(\\d+)$`));
      const n = m ? parseInt(m[1], 10) : 0;
      return n > max ? n : max;
    }, requisitions.length);
    const nextSeq = String(maxSeq + 1).padStart(4, "0");
    const defaultPlant = plantScope.isPlantRestricted
      ? plantScope.userPltNm
      : "";
    setPrForm({
      prNumber: `PR-${currentYear}-${nextSeq}`,
      department: "",
      plantFacility: defaultPlant,
      priority: "",
      requiredDate: formatToDDMMYYYY(new Date(Date.now() + 7 * 86400000)),
      justification: "",
      items: [{ itemName: "", qty: "", uom: "Kg", estCost: "" }],
      status: "Pending Approval"
    });
    setEditingItem(null);
    setFormMode("create_pr");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrItemChange = (index, field, value) => {
    const updated = [...prForm.items];
    updated[index][field] = value;
    setPrForm({ ...prForm, items: updated });
  };

  const handleAddPrItem = () => {
    setPrForm({
      ...prForm,
      items: [...prForm.items, { itemName: "", qty: 1, uom: "MT", estCost: 0 }]
    });
  };

  const handleRemovePrItem = (index) => {
    if (prForm.items.length <= 1) return;
    setPrForm({ ...prForm, items: prForm.items.filter((_, i) => i !== index) });
  };

  const handleSavePR = async (e) => {
    e.preventDefault();
    if (!prForm.priority) {
      showAlert("Please select Urgency / Priority.");
      return;
    }
    const estTotal = prForm.items.reduce((acc, it) => acc + getPrLineEstimate(it), 0);
    const payload = {
      ...prForm,
      id: editingItem ? editingItem.id : undefined,
      // Entity field is estTotalCost (unknown keys were silently dropped).
      estTotalCost: estTotal
    };
    const savedPr = await savePurchaseRequisition(payload);
    if (!savedPr) {
      showAlert("Failed to save purchase requisition to the database. Please try again.");
      return;
    }
    await loadAllData();
    setFormMode(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleApprovePR = async (pr, newStatus) => {
    await savePurchaseRequisition({ ...pr, status: newStatus });
    await loadAllData();
  };

  // --- Vendor Form Operations ---
  const handleOpenCreateSupplier = () => {
    setSupplierErrors({});
    setSupplierForm({
      name: "",
      tier: "",
      category: "",
      gstin: "",
      pan: "",
      udyamRegNo: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      paymentTerms: "",
      plantFacility: plantScope.isPlantRestricted ? plantScope.userPltNm : "",
      rating: 5,
      status: "Active"
    });
    setEditingItem(null);
    setFormMode("create_supplier");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenEditSupplier = (supplier) => {
    setSupplierErrors({});
    setEditingItem(supplier);
    setSupplierForm({
      name: supplier.name || "",
      tier: supplier.tier || "Tier 1 - Strategic EPC / OEM",
      category: supplier.category || "Biomass Feedstock & Silage",
      gstin: supplier.gstin || "",
      // Backend field is panNo (legacy alias "pan" also exposed); reading
      // only `pan` left the field blank and wiped PAN on save (BN-QA-242).
      pan: supplier.panNo || supplier.pan || "",
      udyamRegNo: supplier.udyamRegNo || supplier.udyamRegistrationNumber || "",
      supplierCode: supplier.supplierCode || "",
      plantFacility: supplier.plantFacility || "",
      msmeType: supplier.msmeType || "",
      activePosCount: supplier.activePosCount ?? "",
      contactPerson: supplier.contactPerson || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      paymentTerms: supplier.paymentTerms || "Net 30 Days",
      rating: supplier.rating || 5,
      status: supplier.status || "Active"
    });
    setFormMode("create_supplier");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    const errors = {};

    // 1. Vendor / Legal Entity Name validation
    if (!supplierForm.name || !supplierForm.name.trim()) {
      errors.name = "Vendor / Legal Entity Name is required";
    }

    // 2. GSTIN validation (15 alphanumeric characters: 2 digits + 5 letters + 4 digits + 1 letter + 1 char + Z + 1 char)
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const cleanGstin = (supplierForm.gstin || "").trim().toUpperCase();
    if (!cleanGstin) {
      errors.gstin = "GSTIN Number is required";
    } else if (!gstinRegex.test(cleanGstin)) {
      errors.gstin = "Invalid GSTIN format (15 characters alphanumeric, e.g. 36AABCB1234F1Z8)";
    }

    // 3. Contact Person validation (Names only, no numbers allowed)
    if (supplierForm.contactPerson) {
      if (/\d/.test(supplierForm.contactPerson)) {
        errors.contactPerson = "Contact person name cannot contain numbers";
      }
    }

    // 4. Phone Number validation (Digits only, must start with 6, 7, 8, or 9, exactly 10 digits)
    if (supplierForm.phone) {
      const cleanPhone = supplierForm.phone.trim();
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        errors.phone = "Phone number must be exactly 10 digits starting with 6, 7, 8, or 9";
      }
    }

    // 4b. PAN / Udyam validation when provided (BN-QA-242)
    const cleanPan = (supplierForm.pan || "").trim().toUpperCase();
    if (cleanPan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(cleanPan)) {
      errors.pan = "Invalid PAN format (10 chars, e.g. AAACB1234F)";
    }
    const cleanUdyam = (supplierForm.udyamRegNo || "").trim().toUpperCase();
    if (cleanUdyam && !/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/.test(cleanUdyam)) {
      errors.udyamRegNo = "Invalid Udyam format (e.g. UDYAM-TS-02-0004821)";
    }

    // 5. Email validation (Valid format with domain like @gmail.com or corporate/business emails)
    if (supplierForm.email) {
      const cleanEmail = supplierForm.email.trim();
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(cleanEmail)) {
        errors.email = "Please enter a valid email address (e.g. contact@domain.com or name@gmail.com)";
      }
    }

    if (Object.keys(errors).length > 0) {
      setSupplierErrors(errors);
      return;
    }

    setSupplierErrors({});
    const payload = {
      ...supplierForm,
      id: editingItem ? editingItem.id : undefined,
      gstin: cleanGstin,
      pan: cleanPan || undefined,
      panNo: cleanPan || undefined,
      udyamRegNo: cleanUdyam || undefined,
      udyamRegistrationNumber: cleanUdyam || undefined,
      contactPerson: (supplierForm.contactPerson || "").trim(),
      phone: (supplierForm.phone || "").trim(),
      email: (supplierForm.email || "").trim()
    };
    const savedSupplier = await saveProcurementSupplier(payload);
    if (!savedSupplier) {
      showAlert("Failed to save supplier to the database. Please try again.");
      return;
    }
    await loadAllData();
    setFormMode(null);
    setEditingItem(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Delivery Note Operations ---
  const generateNextGrnNumber = (grnList = deliveryNotes) => {
    const currentYear = new Date().getFullYear();
    const prefix = `GRN-${currentYear}-`;
    let maxSeq = 0;
    (grnList || []).forEach(g => {
      const num = g.grnNumber || g.grn_number || "";
      if (num.startsWith(prefix)) {
        const digits = num.substring(prefix.length).replace(/[^0-9]/g, "");
        if (digits) {
          const val = parseInt(digits, 10);
          if (!isNaN(val) && val > maxSeq) {
            maxSeq = val;
          }
        }
      }
    });
    return `GRN-${currentYear}-${String(maxSeq + 1).padStart(4, "0")}`;
  };

  const handleOpenCreateGRN = () => {
    setGrnErrors({});
    const nextGrnNumber = generateNextGrnNumber(deliveryNotes);
    const defaultPlant = plantScope.isPlantRestricted
      ? plantScope.userPltNm
      : "";
    setGrnForm({
      grnNumber: nextGrnNumber,
      poNumber: "",
      supplierName: "",
      plantFacility: defaultPlant,
      transporter: "",
      vehicleNo: "",
      eWayBill: "",
      receivedDate: formatToDDMMYYYY(new Date()),
      receivingZone: "",
      orderedQty: "",
      dispatchedQty: "",
      receivedQty: "",
      acceptedQty: "",
      rejectedQty: "",
      inspectionStatus: "",
      remarks: ""
    });
    setEditingItem(null);
    setFormMode("create_grn");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenEditGRN = (grn) => {
    setGrnErrors({});
    setEditingItem(grn);
    setGrnForm({
      grnNumber: grn.grnNumber,
      poNumber: grn.poNumber || "",
      supplierName: grn.supplierName || "",
      // plantFacility was omitted here, so every edit silently sent "" and
      // the record stayed non-editable/mis-scoped (BN-QA-213).
      plantFacility: grn.plantFacility || (plantScope.isPlantRestricted ? plantScope.userPltNm : ""),
      transporter: grn.transporter || "",
      vehicleNo: grn.vehicleNo || "",
      // Backend now serializes as "eWayBill"; accept legacy "EWayBill" too.
      eWayBill: grn.eWayBill || grn.EWayBill || "",
      receivedDate: grn.receivedDate || formatToDDMMYYYY(new Date()),
      receivingZone: grn.receivingZone || "Raw Feedstock Silo Yard",
      orderedQty: grn.orderedQty || 0,
      dispatchedQty: grn.dispatchedQty || 0,
      receivedQty: grn.receivedQty || 0,
      acceptedQty: grn.acceptedQty || 0,
      rejectedQty: grn.rejectedQty || 0,
      inspectionStatus: grn.inspectionStatus || "Passed QC - Stock Updated",
      remarks: grn.remarks || ""
    });
    setFormMode("create_grn");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveGRN = async (e) => {
    e.preventDefault();
    const errors = {};

    // 1. Delivery Truck / Vehicle Reg No validation (Indian standard format)
    const vehicleRegex = /^[A-Z]{2}[ -]?[0-9]{1,2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}$/;
    const cleanVehicle = (grnForm.vehicleNo || "").trim().toUpperCase();
    if (!cleanVehicle) {
      errors.vehicleNo = "Delivery truck / vehicle registration number is required";
    } else if (!vehicleRegex.test(cleanVehicle)) {
      errors.vehicleNo = "Invalid vehicle registration format (e.g. TS 08 UB 7712 or AP 29 TA 1234)";
    }

    // 2. E-Way Bill Number validation (no alphabets, exactly 12 numeric digits)
    const rawEwb = (grnForm.eWayBill || "").trim();
    const digitsOnlyEwb = rawEwb.replace(/[^0-9]/g, "");
    if (!rawEwb) {
      errors.eWayBill = "E-Way Bill Number is required";
    } else if (/[a-zA-Z]/.test(rawEwb)) {
      errors.eWayBill = "E-Way Bill Number cannot contain alphabets";
    } else if (digitsOnlyEwb.length !== 12) {
      errors.eWayBill = "E-Way Bill Number must be exactly 12 numeric digits (e.g. 2418-9921-0842 or 241899210842)";
    }

    // 3. Received quantity validation
    if (grnForm.receivedQty === undefined || grnForm.receivedQty === null || Number(grnForm.receivedQty) <= 0) {
      errors.receivedQty = "Actual inward weight received must be greater than 0";
    }

    if (Object.keys(errors).length > 0) {
      setGrnErrors(errors);
      return;
    }

    setGrnErrors({});
    const payload = {
      ...grnForm,
      id: editingItem ? editingItem.id : undefined,
      plantFacility: grnForm.plantFacility || (plantScope.isPlantRestricted ? plantScope.userPltNm : ""),
      vehicleNo: cleanVehicle,
      eWayBill: rawEwb,
      orderedQty: Number(grnForm.orderedQty) || 0,
      dispatchedQty: Number(grnForm.dispatchedQty) || 0,
      receivedQty: Number(grnForm.receivedQty) || 0,
      acceptedQty: Number(grnForm.acceptedQty) || 0,
      rejectedQty: Number(grnForm.rejectedQty) || 0
    };
    const savedGrn = await saveDeliveryNote(payload);
    if (!savedGrn) {
      showAlert("Failed to save GRN to the database. Please try again.");
      return;
    }
    await loadAllData();
    setFormMode(null);
    setEditingItem(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Export to CSV
  const exportToCSV = (data, filename) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).filter(k => typeof data[0][k] !== "object").join(",");
    const rows = data.map(obj =>
      Object.keys(obj)
        .filter(k => typeof obj[k] !== "object")
        .map(k => `"${String(obj[k] || "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `${filename}_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Scoped Arrays & KPI Computations
  const scopedPOs = plantScope.isPlantRestricted
    ? filterRecordsByPlant(purchaseOrders, (p) => p.plantFacility)
    : purchaseOrders;
  const scopedPRs = plantScope.isPlantRestricted
    ? filterRecordsByPlant(requisitions, (r) => r.plantFacility)
    : requisitions;
  const filteredPRs = scopedPRs.filter((pr) => {
    const q = (searchQuery || "").trim().toLowerCase();
    if (!q) return true;
    return [pr.prNumber, pr.department, pr.plantFacility, pr.priority, pr.status, pr.requestedBy]
      .some((v) => String(v ?? "").toLowerCase().includes(q));
  });
  const scopedSuppliers = plantScope.isPlantRestricted
    ? suppliers.filter((s) => !s.plantFacility || isPlantMatch(s.plantFacility, plantScope.userPltNm))
    : suppliers;
  const scopedDeliveryNotes = plantScope.isPlantRestricted
    ? deliveryNotes.filter((g) => g.plantFacility
        ? isPlantMatch(g.plantFacility, plantScope.userPltNm)
        : scopedPOs.some((p) => p.poNumber === g.poNumber))
    : deliveryNotes;

  const totalPoSpend = scopedPOs.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
  const pendingPrCount = scopedPRs.filter(r => r.status === "Pending Approval").length;
  const activeSuppliersCount = scopedSuppliers.filter(s => s.status === "Active").length;
  const totalDeliveriesCount = scopedDeliveryNotes.length;

  if (!screenPerm.canView) {
    return (
      <div className="sco-container">
        <Sidebar onLogout={onLogout} />
        <div className="sco-main" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <Header title="Procurement & Purchase Order Management" onLogout={onLogout} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px", textAlign: "center" }}>
            <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "#fee2e2", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px" }}>
              <Lock size={36} color="#dc2626" />
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: "700", color: "#1e293b", marginBottom: "8px" }}>Access Restricted</h2>
            <p style={{ fontSize: "14px", color: "#64748b", maxWidth: "420px", margin: "0 auto" }}>
              You do not have view permissions for the Procurement & PO Management module. Please contact your system administrator.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sco-container">
      <Sidebar onLogout={onLogout} />
      <div className="sco-main">
        <Header
          title={{
            dashboard: "Procurement Dashboard",
            pos: "Purchase Orders (PO)",
            requisitions: "Purchase Requisitions (PR)",
            vendors: "Vendor & Supplier Directory",
            deliveries: "Delivery Notes & GRN Tracking"
          }[activeTab] || "Procurement & Purchase Order Management"}
          onLogout={onLogout}
        />

        <div className="sco-content">
          {/* Header Row: Tagline on Left, Buttons on Right Edge */}
          <div className="sco-header-row">
            <p className="sco-tagline">
              Manage multi-tier supplier contracts, purchase requisition approval pipelines, automated purchase order generation, and delivery note receipts.
            </p>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
              {activeTab === "pos" && (
                <button onClick={handleOpenCreatePO} className="sco-btn-primary">
                  <Plus size={16} /> Generate Purchase Order
                </button>
              )}
              {activeTab === "requisitions" && (
                <button onClick={handleOpenCreatePR} className="sco-btn-primary">
                  <Plus size={16} /> Raise Requisition (PR)
                </button>
              )}
              {activeTab === "vendors" && (
                <button onClick={handleOpenCreateSupplier} className="sco-btn-primary">
                  <Plus size={16} /> Onboard New Supplier
                </button>
              )}
              {activeTab === "deliveries" && (
                <button onClick={handleOpenCreateGRN} className="sco-btn-primary">
                  <Plus size={16} /> Log Inward Delivery Note
                </button>
              )}
            </div>
          </div>

          {/* KPI Summary Cards (shown on Dashboard only; removed from individual pages) */}
          {activeTab === "dashboard" && (
          <div className="sco-kpi-grid">
            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>
                <DollarSign size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">₹{totalPoSpend.toLocaleString("en-IN")}</span>
                <span className="sco-kpi-label">Total Active PO Value</span>
              </div>
            </div>

            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#f0fdf4", color: "#16a34a" }}>
                <Building size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{activeSuppliersCount}</span>
                <span className="sco-kpi-label">Active Approved Vendors</span>
              </div>
            </div>

            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <Clock size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{pendingPrCount}</span>
                <span className="sco-kpi-label">Pending PR Approvals</span>
              </div>
            </div>

            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#f3e8ff", color: "#9333ea" }}>
                <PackageCheck size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{totalDeliveriesCount}</span>
                <span className="sco-kpi-label">Inbound GRN Receipts</span>
              </div>
            </div>
          </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FULL PAGE FORM: CREATE / EDIT PURCHASE ORDER                   */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_po" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>{editingItem ? "Edit Purchase Order" : "Generate Enterprise Purchase Order (PO)"}</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSavePO}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>PO Number <span className="required">*</span></label>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                      <input
                        type="text"
                        required
                        readOnly
                        disabled
                        value={poForm.poNumber}
                        style={{
                          backgroundColor: "#f1f5f9",
                          cursor: "not-allowed",
                          color: "#334155",
                          fontWeight: "600",
                          paddingRight: "36px"
                        }}
                        title="Auto-generated sequential PO number (Non-editable)"
                      />
                      <Lock
                        size={16}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          color: "#94a3b8",
                          pointerEvents: "none"
                        }}
                      />
                    </div>
                  </div>

                  <div className="sco-form-group">
                    <label>Select Supplier / Vendor <span className="required">*</span></label>
                    <select
                      required
                      value={poForm.supplierName}
                      onChange={(e) => setPoForm({ ...poForm, supplierName: e.target.value })}
                    >
                      <option value="">-- Choose Vendor --</option>
                      {scopedSuppliers.map(s => <option key={s.id} value={s.name}>{s.name} ({s.tier})</option>)}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Receiving Plant Facility <span className="required">*</span></label>
                    <select
                      required
                      value={poForm.plantFacility}
                      disabled={plantScope.isPlantRestricted}
                      onChange={(e) => setPoForm({ ...poForm, plantFacility: e.target.value })}
                      style={plantScope.isPlantRestricted ? { backgroundColor: "#f8fafc", cursor: "not-allowed" } : {}}
                    >
                      <option value="" style={{ color: "#0f172a", backgroundColor: "#ffffff" }}>-- Choose Plant / Facility --</option>
                      {plants.map(p => {
                        const name = p.pltNm || p.plantNm || p.plantName || p.name;
                        const id = p.pltId || p.plantId || p.id;
                        return (
                          <option key={id} value={name} style={{ color: "#0f172a", backgroundColor: "#ffffff" }}>
                            {name} {p.dist ? `(${p.dist})` : ""}
                          </option>
                        );
                      })}
                      {plantScope.isPlantRestricted && poForm.plantFacility && !plants.some(p => (p.pltNm || p.plantNm || p.plantName || p.name) === poForm.plantFacility) && (
                        <option value={poForm.plantFacility}>{poForm.plantFacility}</option>
                      )}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>PO Order Date</label>
                    <CustomDateInput
                      value={poForm.orderDate}
                      onChange={(formattedVal) => setPoForm({ ...poForm, orderDate: formattedVal })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Expected Delivery Date <span className="required">*</span></label>
                    <CustomDateInput
                      required
                      min={poForm.orderDate}
                      value={poForm.deliveryDate}
                      onChange={(formattedVal) => setPoForm({ ...poForm, deliveryDate: formattedVal })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Payment Terms</label>
                    <select
                      value={poForm.paymentTerms}
                      onChange={(e) => setPoForm({ ...poForm, paymentTerms: e.target.value })}
                    >
                      <option value="">-- Select Payment Terms --</option>
                      <option value="Immediate on Delivery">Immediate on Delivery</option>
                      <option value="Net 15 Days">Net 15 Days</option>
                      <option value="Net 30 Days">Net 30 Days</option>
                      <option value="Net 45 Days">Net 45 Days</option>
                      <option value="Advance 20% + Balance on GRN">Advance 20% + Balance on GRN</option>
                    </select>
                  </div>

                  <div className="sco-form-group col-span-full">
                    <label>Delivery Terms & Shipping Address <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={poForm.shippingAddress}
                      onChange={(e) => setPoForm({ ...poForm, shippingAddress: e.target.value })}
                      placeholder="e.g. BioNova Plant 1, Inward Bay #3, Hyderabad East"
                    />
                  </div>
                </div>

                {/* Line Items Section */}
                <div style={{ marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#334155", margin: 0 }}>PO Line Items & Schedule of Quantities</h4>
                    <button type="button" onClick={handleAddPoItem} className="sco-btn-secondary" style={{ fontSize: "12px", padding: "4px 10px" }}>
                      + Add Item Row
                    </button>
                  </div>

                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Item Description</th>
                          <th style={{ width: "120px" }}>SKU / Code</th>
                          <th style={{ width: "90px" }}>Qty</th>
                          <th style={{ width: "90px" }}>Unit</th>
                          <th style={{ width: "120px" }}>Unit Price (₹)</th>
                          <th style={{ width: "90px" }}>GST %</th>
                          <th style={{ width: "130px" }}>Line Total (₹)</th>
                          <th style={{ width: "60px" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {poForm.items.map((it, idx) => (
                          <tr key={idx}>
                            <td>
                              <input
                                type="text"
                                required
                                value={it.description}
                                placeholder="Item name / specification"
                                onChange={(e) => handlePoItemChange(idx, "description", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                value={it.sku}
                                placeholder="e.g. SKU-01"
                                onChange={(e) => handlePoItemChange(idx, "sku", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0.1"
                                step="any"
                                required
                                value={it.qty}
                                onChange={(e) => handlePoItemChange(idx, "qty", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <select
                                required
                                value={it.unit}
                                onChange={(e) => handlePoItemChange(idx, "unit", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              >
                                <option value="">-- Unit --</option>
                                <option value="MT">MT</option>
                                <option value="Kg">Kg</option>
                                <option value="Ltr">Ltr</option>
                                <option value="Nos">Nos</option>
                                <option value="Meters">Meters</option>
                                <option value="Sets">Sets</option>
                              </select>
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                required
                                value={it.unitPrice}
                                onChange={(e) => handlePoItemChange(idx, "unitPrice", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <select
                                required
                                value={it.taxRate}
                                onChange={(e) => handlePoItemChange(idx, "taxRate", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              >
                                <option value="">-- GST --</option>
                                <option value="0">0%</option>
                                <option value="5">5%</option>
                                <option value="12">12%</option>
                                <option value="18">18%</option>
                                <option value="28">28%</option>
                              </select>
                            </td>
                            <td style={{ fontWeight: "700", color: "#0f172a" }}>
                              ₹{it.lineTotal.toLocaleString("en-IN")}
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleRemovePoItem(idx)}
                                className="sco-btn-icon danger"
                                title="Remove Item"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> Save & Issue Purchase Order
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FORM MODAL: CREATE REQUISITION (PR)                            */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_pr" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>Raise Purchase Requisition (PR)</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSavePR}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>PR Requisition # <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      readOnly
                      value={prForm.prNumber}
                      style={{ backgroundColor: "#f8fafc", cursor: "not-allowed" }}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Requesting Department <span className="required">*</span></label>
                    <select
                      required
                      value={prForm.department}
                      onChange={(e) => setPrForm({ ...prForm, department: e.target.value })}
                    >
                      <option value="">-- Select Department --</option>
                      <option value="Biogas Operations">Biogas Operations</option>
                      <option value="Mechanical Maintenance">Mechanical Maintenance</option>
                      <option value="Agri Logistics">Agri Logistics</option>
                      <option value="Civil Infrastructure">Civil Infrastructure</option>
                      <option value="Quality Assurance & Lab">Quality Assurance & Lab</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Target Facility <span className="required">*</span></label>
                    <select
                      required
                      value={prForm.plantFacility}
                      disabled={plantScope.isPlantRestricted}
                      onChange={(e) => setPrForm({ ...prForm, plantFacility: e.target.value })}
                      style={plantScope.isPlantRestricted ? { backgroundColor: "#f8fafc", cursor: "not-allowed" } : {}}
                    >
                      <option value="" style={{ color: "#0f172a", backgroundColor: "#ffffff" }}>-- Choose Plant / Facility --</option>
                      {plants.map(p => {
                        const name = p.pltNm || p.plantNm || p.plantName || p.name;
                        const id = p.pltId || p.plantId || p.id;
                        return (
                          <option key={id} value={name} style={{ color: "#0f172a", backgroundColor: "#ffffff" }}>
                            {name} {p.dist ? `(${p.dist})` : ""}
                          </option>
                        );
                      })}
                      {plantScope.isPlantRestricted && prForm.plantFacility && !plants.some(p => (p.pltNm || p.plantNm || p.plantName || p.name) === prForm.plantFacility) && (
                        <option value={prForm.plantFacility}>{prForm.plantFacility}</option>
                      )}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Urgency / Priority <span className="required">*</span></label>
                    <select
                      required
                      value={prForm.priority}
                      onChange={(e) => setPrForm({ ...prForm, priority: e.target.value })}
                    >
                      <option value="">-- Select Priority --</option>
                      <option value="Low">Low - Planned Buffer</option>
                      <option value="Normal">Normal - Standard Cycle</option>
                      <option value="Urgent">Urgent - Imminent Plant Downtime</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Required By Date (DD-MM-YYYY)</label>
                    <CustomDateInput
                      value={prForm.requiredDate}
                      onChange={(val) => setPrForm({ ...prForm, requiredDate: val })}
                    />
                  </div>

                  <div className="sco-form-group col-span-full">
                    <label>Business Justification & Operational Context</label>
                    <textarea
                      rows="2"
                      required
                      value={prForm.justification}
                      onChange={(e) => setPrForm({ ...prForm, justification: e.target.value })}
                      placeholder="Explain why these items are required and consequence of delay..."
                    ></textarea>
                  </div>
                </div>

                {/* PR Line Items */}
                <div style={{ marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#334155", margin: 0 }}>Required Materials & Estimated Budget</h4>
                    <button type="button" onClick={handleAddPrItem} className="sco-btn-secondary" style={{ fontSize: "12px", padding: "4px 10px" }}>
                      + Add Item Row
                    </button>
                  </div>

                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Item Name & Specification</th>
                          <th style={{ width: "120px" }}>Quantity</th>
                          <th style={{ width: "120px" }}>UOM</th>
                          <th style={{ width: "160px" }}>Est. Total Cost (₹)</th>
                          <th style={{ width: "60px" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {prForm.items.map((it, idx) => (
                          <tr key={idx}>
                            <td>
                              <input
                                type="text"
                                required
                                value={it.itemName}
                                placeholder="e.g. Napier Stems / High-Pressure Seals"
                                onChange={(e) => handlePrItemChange(idx, "itemName", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="1"
                                required
                                value={it.qty}
                                onChange={(e) => handlePrItemChange(idx, "qty", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                required
                                value={it.uom}
                                placeholder="MT / Nos"
                                onChange={(e) => handlePrItemChange(idx, "uom", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                required
                                value={it.estCost}
                                onChange={(e) => handlePrItemChange(idx, "estCost", e.target.value)}
                                style={{ width: "100%", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                              />
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleRemovePrItem(idx)}
                                className="sco-btn-icon danger"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> Submit Requisition for Approval
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FORM MODAL: ONBOARD SUPPLIER                                   */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_supplier" && (
            <div className="sco-form-modal-overlay" onClick={() => { setFormMode(null); setEditingItem(null); setSupplierErrors({}); }}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>{editingItem ? "Edit Vendor / Supplier Profile" : "Onboard Vendor / Supplier"}</span>
                <button onClick={() => { setFormMode(null); setEditingItem(null); setSupplierErrors({}); }} className="sco-btn-icon"><X size={18} /></button>
              </div>

              {Object.keys(supplierErrors).length > 0 && (
                <div style={{
                  background: "#fef2f2",
                  border: "1px solid #fca5a5",
                  borderRadius: "8px",
                  padding: "12px 16px",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  color: "#991b1b",
                  fontSize: "13.5px"
                }}>
                  <AlertTriangle size={18} style={{ color: "#dc2626", marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: "700" }}>Please review and fix the following errors:</span>
                    <ul style={{ margin: "4px 0 0 16px", padding: 0, fontSize: "13px" }}>
                      {Object.values(supplierErrors).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveSupplier}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>Vendor / Legal Entity Name <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={supplierForm.name}
                      onChange={(e) => {
                        setSupplierForm({ ...supplierForm, name: e.target.value });
                        if (supplierErrors.name) setSupplierErrors({ ...supplierErrors, name: null });
                      }}
                      placeholder="e.g. Deccan Biomass & Agritech Pvt Ltd"
                      style={supplierErrors.name ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.name && (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.name}
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Vendor Strategic Tier</label>
                    <select
                      value={supplierForm.tier}
                      onChange={(e) => setSupplierForm({ ...supplierForm, tier: e.target.value })}
                    >
                      <option value="">-- Select Vendor Tier --</option>
                      <option value="Tier 1 - Strategic EPC / OEM">Tier 1 - Strategic EPC / OEM</option>
                      <option value="Tier 2 - Equipment & Spares">Tier 2 - Equipment & Spares</option>
                      <option value="Tier 3 - Feedstock & Consumables">Tier 3 - Feedstock & Consumables</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Supply Category</label>
                    <select
                      value={supplierForm.category}
                      onChange={(e) => setSupplierForm({ ...supplierForm, category: e.target.value })}
                    >
                      <option value="">-- Select Supply Category --</option>
                      <option value="Biomass Feedstock & Silage">Biomass Feedstock & Silage</option>
                      <option value="Plant Construction & Civil">Plant Construction & Civil</option>
                      <option value="Piping & Valves (P&ID)">Piping & Valves (P&ID)</option>
                      <option value="Gas Upgradation & Compressors">Gas Upgradation & Compressors</option>
                      <option value="Chemicals, Enzymes & Consumables">Chemicals, Enzymes & Consumables</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>GSTIN Number <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      maxLength={15}
                      value={supplierForm.gstin}
                      onChange={(e) => {
                        const upper = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);
                        setSupplierForm({ ...supplierForm, gstin: upper });
                        if (supplierErrors.gstin) setSupplierErrors({ ...supplierErrors, gstin: null });
                      }}
                      placeholder="e.g. 36AABCB1234F1Z8"
                      style={supplierErrors.gstin ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.gstin ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.gstin}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        15 characters alphanumeric format (e.g. 36AABCB1234F1Z8)
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>PAN Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={supplierForm.pan}
                      onChange={(e) => {
                        const upper = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
                        setSupplierForm({ ...supplierForm, pan: upper });
                        if (supplierErrors.pan) setSupplierErrors({ ...supplierErrors, pan: null });
                      }}
                      placeholder="e.g. AAACB1234F"
                      style={supplierErrors.pan ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.pan && (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.pan}
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Udyam Registration Number</label>
                    <input
                      type="text"
                      value={supplierForm.udyamRegNo}
                      onChange={(e) => {
                        setSupplierForm({ ...supplierForm, udyamRegNo: e.target.value.toUpperCase() });
                        if (supplierErrors.udyamRegNo) setSupplierErrors({ ...supplierErrors, udyamRegNo: null });
                      }}
                      placeholder="e.g. UDYAM-TS-02-0004821"
                      style={supplierErrors.udyamRegNo ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.udyamRegNo ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.udyamRegNo}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        Format: UDYAM-XX-00-0000000
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Address</label>
                    <input
                      type="text"
                      value={supplierForm.address || ""}
                      onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                      placeholder="Full postal address"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Rating (1-5)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      step="0.1"
                      value={supplierForm.rating}
                      onChange={(e) => setSupplierForm({ ...supplierForm, rating: Number(e.target.value) })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Status</label>
                    <select
                      value={supplierForm.status || "Active"}
                      onChange={(e) => setSupplierForm({ ...supplierForm, status: e.target.value })}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Contact Person</label>
                    <input
                      type="text"
                      value={supplierForm.contactPerson}
                      onChange={(e) => {
                        // Accept only alphabets, spaces and dots - numbers are strictly rejected
                        const lettersOnly = e.target.value.replace(/[^a-zA-Z\s.]/g, "");
                        setSupplierForm({ ...supplierForm, contactPerson: lettersOnly });
                        if (supplierErrors.contactPerson) setSupplierErrors({ ...supplierErrors, contactPerson: null });
                      }}
                      placeholder="e.g. Rajesh Kumar (alphabets only)"
                      style={supplierErrors.contactPerson ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.contactPerson ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.contactPerson}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        Accepts names only (numbers are blocked)
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Phone Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={supplierForm.phone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        // Must start with 6, 7, 8, or 9
                        if (digits === "" || ["6", "7", "8", "9"].includes(digits[0])) {
                          setSupplierForm({ ...supplierForm, phone: digits.slice(0, 10) });
                        }
                        if (supplierErrors.phone) setSupplierErrors({ ...supplierErrors, phone: null });
                      }}
                      placeholder="e.g. 9876543210 (starts with 6, 7, 8, or 9)"
                      style={supplierErrors.phone ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.phone ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.phone}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        10 digits starting with 6, 7, 8, or 9
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={supplierForm.email}
                      onChange={(e) => {
                        setSupplierForm({ ...supplierForm, email: e.target.value });
                        if (supplierErrors.email) setSupplierErrors({ ...supplierErrors, email: null });
                      }}
                      placeholder="e.g. vendor@company.com or name@gmail.com"
                      style={supplierErrors.email ? { borderColor: "#dc2626" } : undefined}
                    />
                    {supplierErrors.email ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {supplierErrors.email}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        Valid email format (e.g. @gmail.com or corporate domain)
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Default Payment Terms</label>
                    <select
                      value={supplierForm.paymentTerms}
                      onChange={(e) => setSupplierForm({ ...supplierForm, paymentTerms: e.target.value })}
                    >
                      <option value="">-- Select Payment Terms --</option>
                      <option value="Net 30 Days">Net 30 Days</option>
                      <option value="Net 45 Days">Net 45 Days</option>
                      <option value="Advance 10% + Net 30">Advance 10% + Net 30</option>
                    </select>
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => { setFormMode(null); setEditingItem(null); setSupplierErrors({}); }} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> {editingItem ? "Update Supplier Record" : "Save Supplier Record"}
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FORM MODAL: CREATE DELIVERY NOTE (GRN)                         */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_grn" && (
            <div className="sco-form-modal-overlay" onClick={() => { setFormMode(null); setEditingItem(null); setGrnErrors({}); }}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>{editingItem ? "Edit Delivery Note (GRN)" : "Record Inward Delivery Note (GRN)"}</span>
                <button onClick={() => { setFormMode(null); setEditingItem(null); setGrnErrors({}); }} className="sco-btn-icon"><X size={18} /></button>
              </div>

              {Object.keys(grnErrors).length > 0 && (
                <div style={{
                  background: "#fef2f2",
                  border: "1px solid #fca5a5",
                  borderRadius: "8px",
                  padding: "12px 16px",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  color: "#991b1b",
                  fontSize: "13.5px"
                }}>
                  <AlertTriangle size={18} style={{ color: "#dc2626", marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: "700" }}>Please review and fix the following errors:</span>
                    <ul style={{ margin: "4px 0 0 16px", padding: 0, fontSize: "13px" }}>
                      {Object.values(grnErrors).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveGRN}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>
                      GRN Note # <span className="required">*</span>
                      <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "6px" }}>
                        (Auto-generated: Prefix + Year + Serial, Non-editable)
                      </span>
                    </label>
                    <div style={{ position: "relative" }}>
                      <input
                        type="text"
                        readOnly
                        value={grnForm.grnNumber}
                        style={{
                          backgroundColor: "#f1f5f9",
                          cursor: "not-allowed",
                          fontWeight: "700",
                          color: "#1e293b",
                          paddingRight: "36px"
                        }}
                        title="GRN Note number is system generated (Prefix + Year + Serial) and cannot be edited"
                      />
                      <Lock
                        size={16}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          color: "#94a3b8"
                        }}
                      />
                    </div>
                  </div>

                  <div className="sco-form-group">
                    <label>Reference Purchase Order (PO) <span className="required">*</span></label>
                    <select
                      required
                      value={grnForm.poNumber}
                      onChange={(e) => {
                        const selPo = scopedPOs.find(p => p.poNumber === e.target.value);
                        setGrnForm({
                          ...grnForm,
                          poNumber: e.target.value,
                          supplierName: selPo?.supplierName || grnForm.supplierName,
                          plantFacility: selPo?.plantFacility || grnForm.plantFacility
                        });
                      }}
                    >
                      <option value="">-- Choose Reference Purchase Order --</option>
                      {scopedPOs.map(p => <option key={p.id} value={p.poNumber}>{p.poNumber} — {p.supplierName}</option>)}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Supplier / Vendor Name</label>
                    <input
                      type="text"
                      value={grnForm.supplierName}
                      onChange={(e) => setGrnForm({ ...grnForm, supplierName: e.target.value })}
                      placeholder="e.g. Atirath Bio Supplies Ltd"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Carrier / Logistics Transporter</label>
                    <input
                      type="text"
                      value={grnForm.transporter}
                      onChange={(e) => setGrnForm({ ...grnForm, transporter: e.target.value })}
                      placeholder="e.g. Gati-KWE Logistics Fleet"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Delivery Truck / Vehicle Reg No <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={grnForm.vehicleNo}
                      onChange={(e) => {
                        setGrnForm({ ...grnForm, vehicleNo: e.target.value.toUpperCase() });
                        if (grnErrors.vehicleNo) setGrnErrors({ ...grnErrors, vehicleNo: null });
                      }}
                      placeholder="e.g. TS 08 UB 7712"
                      style={grnErrors.vehicleNo ? { borderColor: "#dc2626" } : undefined}
                    />
                    {grnErrors.vehicleNo ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {grnErrors.vehicleNo}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        Proper vehicle format (e.g. TS 08 UB 7712 or AP 29 TA 1234)
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>E-Way Bill Number <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={grnForm.eWayBill}
                      onChange={(e) => {
                        // Strictly reject all alphabets in real-time
                        const digitsAndHyphen = e.target.value.replace(/[a-zA-Z]/g, "").replace(/[^0-9-]/g, "").slice(0, 16);
                        setGrnForm({ ...grnForm, eWayBill: digitsAndHyphen });
                        if (grnErrors.eWayBill) setGrnErrors({ ...grnErrors, eWayBill: null });
                      }}
                      placeholder="e.g. 2418-9921-0842 (12 digits only)"
                      style={grnErrors.eWayBill ? { borderColor: "#dc2626" } : undefined}
                    />
                    {grnErrors.eWayBill ? (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {grnErrors.eWayBill}
                      </span>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "11.5px", marginTop: "3px", display: "block" }}>
                        12 digits numeric only (no alphabets, e.g. 2418-9921-0842)
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Inward Received Date (DD-MM-YYYY)</label>
                    <CustomDateInput
                      value={grnForm.receivedDate}
                      onChange={(val) => setGrnForm({ ...grnForm, receivedDate: val })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Receiving Plant Site / Zone</label>
                    <input
                      type="text"
                      value={grnForm.receivingZone}
                      onChange={(e) => setGrnForm({ ...grnForm, receivingZone: e.target.value })}
                      placeholder="e.g. Raw Feedstock Silo Yard"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Ordered Qty (MT)</label>
                    <input
                      type="number"
                      step="any"
                      value={grnForm.orderedQty}
                      onChange={(e) => setGrnForm({ ...grnForm, orderedQty: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Dispatched Qty (Challan MT)</label>
                    <input
                      type="number"
                      step="any"
                      value={grnForm.dispatchedQty}
                      onChange={(e) => setGrnForm({ ...grnForm, dispatchedQty: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Actual Inward Weight Received (MT) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={grnForm.receivedQty}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGrnForm({ ...grnForm, receivedQty: val, acceptedQty: val });
                        if (grnErrors.receivedQty) setGrnErrors({ ...grnErrors, receivedQty: null });
                      }}
                      style={grnErrors.receivedQty ? { borderColor: "#dc2626" } : undefined}
                    />
                    {grnErrors.receivedQty && (
                      <span style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {grnErrors.receivedQty}
                      </span>
                    )}
                  </div>

                  <div className="sco-form-group">
                    <label>Accepted Qty (MT)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={grnForm.acceptedQty}
                      onChange={(e) => setGrnForm({ ...grnForm, acceptedQty: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Rejected Qty (MT)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={grnForm.rejectedQty}
                      onChange={(e) => setGrnForm({ ...grnForm, rejectedQty: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Inspection Quality Status</label>
                    <select
                      value={grnForm.inspectionStatus}
                      onChange={(e) => setGrnForm({ ...grnForm, inspectionStatus: e.target.value })}
                    >
                      <option value="">-- Select Inspection Quality Status --</option>
                      <option value="Passed QC - Stock Updated">Passed QC - Stock Updated</option>
                      <option value="Under Inspection">Under Inspection</option>
                      <option value="Discrepancy / Weight Shortage Flagged">Discrepancy / Weight Shortage Flagged</option>
                      <option value="Rejected Off-Spec">Rejected Off-Spec</option>
                    </select>
                  </div>

                  <div className="sco-form-group" style={{ gridColumn: "1 / -1" }}>
                    <label>Inspector Remarks / QC Notes</label>
                    <input
                      type="text"
                      value={grnForm.remarks}
                      onChange={(e) => setGrnForm({ ...grnForm, remarks: e.target.value })}
                      placeholder="Material verified and cleared for unloading..."
                    />
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => { setFormMode(null); setEditingItem(null); setGrnErrors({}); }} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> {editingItem ? "Update Delivery Note Record" : "Confirm Receipt & Update Inventory"}
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 0: PROCUREMENT DASHBOARD                                   */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <ProcurementDashboard
              purchaseOrders={scopedPOs}
              requisitions={scopedPRs}
              suppliers={scopedSuppliers}
              deliveryNotes={scopedDeliveryNotes}
              onNavigateTab={handleTabChange}
              onOpenCreatePO={handleOpenCreatePO}
              onOpenCreatePR={handleOpenCreatePR}
              onOpenCreateSupplier={handleOpenCreateSupplier}
              onOpenCreateGRN={handleOpenCreateGRN}
            />
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 1: PURCHASE ORDERS (PO) TABLE                              */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "pos" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <ShoppingCart size={18} className="text-blue-600" />
                  Active Purchase Orders & Commitments
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button
                    onClick={() => exportToCSV(scopedPOs, "Purchase_Orders")}
                    className="sco-btn-secondary"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                <div className="sco-toolbar">
                  <div className="sco-search-box">
                    <Search size={16} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search by PO #, supplier, or facility..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="sco-filter-group">
                    <select
                      className="sco-select"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="All">All Statuses</option>
                      <option value="Issued">Issued / Sent</option>
                      <option value="Partially Delivered">Partially Delivered</option>
                      <option value="Fully Delivered">Fully Delivered</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>
                </div>

                {scopedPOs.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><ShoppingCart size={40} /></div>
                    <h3>No Purchase Orders Found</h3>
                    <p>There are currently no purchase orders issued. Click below to generate your first PO.</p>
                    <button onClick={handleOpenCreatePO} className="sco-btn-primary">
                      <Plus size={16} /> Generate First PO
                    </button>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>PO Number</th>
                          <th>Supplier Name</th>
                          <th>Delivery Plant</th>
                          <th>PO Date</th>
                          <th>Expected Delivery</th>
                          <th>Line Items</th>
                          <th>Total Value (₹)</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedPOs
                          .filter(po => {
                            const matchSearch =
                              po.poNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              po.supplierName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              po.plantFacility?.toLowerCase().includes(searchQuery.toLowerCase());
                            const matchStatus = statusFilter === "All" || po.status === statusFilter;
                            return matchSearch && matchStatus;
                          })
                          .map((po) => (
                            <tr key={po.id}>
                              <td style={{ fontWeight: "700", color: "#1e293b" }}>{po.poNumber}</td>
                              <td>{po.supplierName}</td>
                              <td>{po.plantFacility}</td>
                              <td>{formatToDDMMYYYY(po.orderDate)}</td>
                              <td>{formatToDDMMYYYY(po.deliveryDate)}</td>
                              <td>{po.items?.length || 1} items</td>
                              <td style={{ fontWeight: "700", color: "#0f172a" }}>
                                ₹{Number(po.totalAmount || 0).toLocaleString("en-IN")}
                              </td>
                              <td>
                                <span className={`sco-badge ${po.status === "Fully Delivered" ? "badge-green" : po.status === "Issued" ? "badge-blue" : "badge-amber"}`}>
                                  {po.status}
                                </span>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <TableActionMenu
                                  actions={[
                                    {
                                      label: "View / Print PO",
                                      icon: Printer,
                                      onClick: () => setViewingItem({ type: "po", data: po })
                                    },
                                    {
                                      label: "Delete PO",
                                      icon: Trash2,
                                      danger: true,
                                      onClick: () =>
                                        setDeleteConfirm({
                                          isOpen: true,
                                          title: "Delete Purchase Order",
                                          message: `Are you sure you want to delete Purchase Order "${po.poNumber}"? This action cannot be undone.`,
                                          onConfirm: async () => {
                                            await deletePurchaseOrder(po.id);
                                            await loadAllData();
                                          }
                                        })
                                    }
                                  ]}
                                />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 2: PURCHASE REQUISITIONS (PR) TABLE                        */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "requisitions" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <FileCheck size={18} className="text-emerald-600" />
                  Departmental Purchase Requisitions & Approvals Pipeline
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "6px 10px", background: "#ffffff", minWidth: "230px" }}>
                    <Search size={14} color="#64748b" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by PR #, department, plant, priority, status..."
                      aria-label="Search purchase requisitions"
                      style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontSize: "13px", color: "#0f172a" }}
                    />
                    {searchQuery && (
                      <button type="button" onClick={() => setSearchQuery("")} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#64748b", padding: 0 }} aria-label="Clear search">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => exportToCSV(filteredPRs, "Purchase_Requisitions")}
                    className="sco-btn-secondary"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                {scopedPRs.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><FileCheck size={40} /></div>
                    <h3>No Requisitions Found</h3>
                    <p>No purchase requisitions have been raised yet. Raise a PR to initiate the approval cycle.</p>
                    <button onClick={handleOpenCreatePR} className="sco-btn-primary">
                      <Plus size={16} /> Raise Requisition
                    </button>
                  </div>
                ) : filteredPRs.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><FileCheck size={40} /></div>
                    <h3>No Requisitions Match Your Search</h3>
                    <p>No purchase requisitions match “{searchQuery}”. Try a different keyword.</p>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>PR Number</th>
                          <th>Department</th>
                          <th>Plant Facility</th>
                          <th>Priority</th>
                          <th>Items</th>
                          <th>Est. Budget (₹)</th>
                          <th>Approval Status</th>
                          <th style={{ textAlign: "right" }}>Workflow Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPRs.map((pr) => (
                          <tr key={pr.id}>
                            <td style={{ fontWeight: "700" }}>{pr.prNumber}</td>
                            <td>{pr.department}</td>
                            <td>{pr.plantFacility}</td>
                            <td>
                              <span className={`sco-badge ${pr.priority === "Urgent" ? "badge-red" : pr.priority === "High" ? "badge-amber" : "badge-slate"}`}>
                                {pr.priority}
                              </span>
                            </td>
                            <td>{pr.items?.length || 1} items</td>
                            <td style={{ fontWeight: "700" }}>
                              ₹{Number(
                                getPrEstimatedBudget(pr)
                              ).toLocaleString("en-IN")}
                            </td>
                            <td>
                              <span className={`sco-badge ${pr.status === "Approved" ? "badge-green" : pr.status === "Rejected" ? "badge-red" : "badge-amber"}`}>
                                {pr.status}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <TableActionMenu
                                actions={[
                                  {
                                    label: "Approve Requisition",
                                    icon: CheckCircle2,
                                    color: "#16a34a",
                                    hidden: pr.status !== "Pending Approval",
                                    onClick: () => handleApprovePR(pr, "Approved")
                                  },
                                  {
                                    label: "Reject Requisition",
                                    icon: X,
                                    danger: true,
                                    hidden: pr.status !== "Pending Approval",
                                    onClick: () => handleApprovePR(pr, "Rejected")
                                  },
                                  {
                                    label: "Delete Requisition",
                                    icon: Trash2,
                                    danger: true,
                                    hidden: pr.status === "Pending Approval",
                                    onClick: () =>
                                      setDeleteConfirm({
                                        isOpen: true,
                                        title: "Delete Purchase Requisition",
                                        message: `Are you sure you want to delete Requisition "${pr.prNumber}"? This action cannot be undone.`,
                                        onConfirm: async () => {
                                          await deletePurchaseRequisition(pr.id);
                                          await loadAllData();
                                        }
                                      })
                                  }
                                ]}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 3: VENDOR / SUPPLIER DATABASE TABLE                        */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "vendors" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <Building size={18} className="text-purple-600" />
                  Supplier Directory & Strategic Tiering
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button
                    onClick={() => exportToCSV(scopedSuppliers, "Suppliers_Directory")}
                    className="sco-btn-secondary"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                <div className="sco-toolbar">
                  <div className="sco-search-box">
                    <Search size={16} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search by vendor name, category, tier, contact, phone, GSTIN..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                {scopedSuppliers.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><Building size={40} /></div>
                    <h3>No Suppliers Registered</h3>
                    <p>Build your multi-tier supply network by onboarding your first vendor.</p>
                    <button onClick={handleOpenCreateSupplier} className="sco-btn-primary">
                      <Plus size={16} /> Onboard Supplier
                    </button>
                  </div>
                ) : scopedSuppliers.filter((s) => {
                    if (!searchQuery.trim()) return true;
                    const q = searchQuery.toLowerCase().trim();
                    return (
                      (s.name && s.name.toLowerCase().includes(q)) ||
                      (s.tier && s.tier.toLowerCase().includes(q)) ||
                      (s.category && s.category.toLowerCase().includes(q)) ||
                      (s.gstin && s.gstin.toLowerCase().includes(q)) ||
                      (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
                      (s.phone && s.phone.toLowerCase().includes(q)) ||
                      (s.email && s.email.toLowerCase().includes(q)) ||
                      (s.paymentTerms && s.paymentTerms.toLowerCase().includes(q))
                    );
                  }).length === 0 ? (
                  <div className="sco-empty-state" style={{ padding: "32px 16px" }}>
                    <div className="icon"><Search size={32} /></div>
                    <h3>No Matching Suppliers Found</h3>
                    <p>No suppliers match "{searchQuery}". Try searching by another keyword.</p>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Vendor Name</th>
                          <th>Tier</th>
                          <th>Category</th>
                          <th>GSTIN</th>
                          <th>Contact Person</th>
                          <th>Phone</th>
                          <th>Payment Terms</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedSuppliers
                          .filter((s) => {
                            if (!searchQuery.trim()) return true;
                            const q = searchQuery.toLowerCase().trim();
                            return (
                              (s.name && s.name.toLowerCase().includes(q)) ||
                              (s.tier && s.tier.toLowerCase().includes(q)) ||
                              (s.category && s.category.toLowerCase().includes(q)) ||
                              (s.gstin && s.gstin.toLowerCase().includes(q)) ||
                              (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
                              (s.phone && s.phone.toLowerCase().includes(q)) ||
                              (s.email && s.email.toLowerCase().includes(q)) ||
                              (s.paymentTerms && s.paymentTerms.toLowerCase().includes(q))
                            );
                          })
                          .map((s) => (
                            <tr key={s.id}>
                              <td style={{ fontWeight: "700" }}>{s.name}</td>
                              <td><span className="sco-badge badge-purple">{s.tier}</span></td>
                              <td>{s.category}</td>
                              <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{s.gstin}</td>
                              <td>{s.contactPerson || "—"}</td>
                              <td>{s.phone || "—"}</td>
                              <td>{s.paymentTerms}</td>
                              <td><span className="sco-badge badge-green">{s.status}</span></td>
                              <td style={{ textAlign: "right" }}>
                                <TableActionMenu
                                  actions={[
                                    {
                                      label: "View Details",
                                      icon: Eye,
                                      onClick: () => setViewingItem({ type: "supplier", data: s })
                                    },
                                    {
                                      label: "Edit Supplier",
                                      icon: Edit2,
                                      onClick: () => handleOpenEditSupplier(s)
                                    },
                                    {
                                      label: "Delete Supplier",
                                      icon: Trash2,
                                      danger: true,
                                      onClick: () =>
                                        setDeleteConfirm({
                                          isOpen: true,
                                          title: "Delete Supplier Record",
                                          message: `Are you sure you want to delete "${s.name}"? This action cannot be undone.`,
                                          onConfirm: async () => {
                                            await deleteProcurementSupplier(s.id);
                                            await loadAllData();
                                          }
                                        })
                                    }
                                  ]}
                                />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 4: DELIVERY NOTES & GRN TRACKING TABLE                     */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "deliveries" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <Truck size={18} className="text-amber-600" />
                  Inward Delivery Notes & Goods Receipt Notes (GRN)
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button
                    onClick={() => exportToCSV(scopedDeliveryNotes, "Delivery_Notes_GRN")}
                    className="sco-btn-secondary"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                <div className="sco-toolbar">
                  <div className="sco-search-box">
                    <Search size={16} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search by GRN #, PO #, supplier, vehicle reg, transporter..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                {scopedDeliveryNotes.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><Truck size={40} /></div>
                    <h3>No Delivery Notes Logged</h3>
                    <p>Track incoming consignments and auto-reconcile delivered weights against purchase orders.</p>
                    <button onClick={handleOpenCreateGRN} className="sco-btn-primary">
                      <Plus size={16} /> Log Inward Delivery
                    </button>
                  </div>
                ) : scopedDeliveryNotes.filter((g) => {
                    if (!searchQuery.trim()) return true;
                    const q = searchQuery.toLowerCase().trim();
                    return (
                      (g.grnNumber && g.grnNumber.toLowerCase().includes(q)) ||
                      (g.poNumber && g.poNumber.toLowerCase().includes(q)) ||
                      (g.supplierName && g.supplierName.toLowerCase().includes(q)) ||
                      (g.vehicleNo && g.vehicleNo.toLowerCase().includes(q)) ||
                      (g.transporter && g.transporter.toLowerCase().includes(q)) ||
                      (g.eWayBill && g.eWayBill.toLowerCase().includes(q)) ||
                      (g.inspectionStatus && g.inspectionStatus.toLowerCase().includes(q))
                    );
                  }).length === 0 ? (
                  <div className="sco-empty-state" style={{ padding: "32px 16px" }}>
                    <div className="icon"><Search size={32} /></div>
                    <h3>No Matching Delivery Notes Found</h3>
                    <p>No delivery notes match "{searchQuery}". Try searching by another keyword.</p>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>GRN Number</th>
                          <th>PO Reference</th>
                          <th>Supplier Name</th>
                          <th>Vehicle Reg No</th>
                          <th>Received Date</th>
                          <th>Inward Qty (MT)</th>
                          <th>QC Inspection Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedDeliveryNotes
                          .filter((g) => {
                            if (!searchQuery.trim()) return true;
                            const q = searchQuery.toLowerCase().trim();
                            return (
                              (g.grnNumber && g.grnNumber.toLowerCase().includes(q)) ||
                              (g.poNumber && g.poNumber.toLowerCase().includes(q)) ||
                              (g.supplierName && g.supplierName.toLowerCase().includes(q)) ||
                              (g.vehicleNo && g.vehicleNo.toLowerCase().includes(q)) ||
                              (g.transporter && g.transporter.toLowerCase().includes(q)) ||
                              (g.eWayBill && g.eWayBill.toLowerCase().includes(q)) ||
                              (g.inspectionStatus && g.inspectionStatus.toLowerCase().includes(q))
                            );
                          })
                          .map((g) => (
                            <tr key={g.id}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
                              <td style={{ fontWeight: "700" }}>{g.grnNumber}</td>
                              <td style={{ color: "#2563eb", fontWeight: "600" }}>{g.poNumber}</td>
                              <td>{g.supplierName}</td>
                              <td style={{ fontWeight: "600" }}>{g.vehicleNo}</td>
                              <td>{formatToDDMMYYYY(g.receivedDate)}</td>
                              <td style={{ fontWeight: "700" }}>{g.receivedQty} MT</td>
                              <td>
                                <span className={`sco-badge ${g.inspectionStatus?.includes("Passed") ? "badge-green" : "badge-amber"}`}>
                                  {g.inspectionStatus}
                                </span>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <TableActionMenu
                                  actions={[
                                    {
                                      label: "View Delivery Note",
                                      icon: Eye,
                                      onClick: () => setViewingItem({ type: "grn", data: g })
                                    },
                                    {
                                      label: "Edit Delivery Note",
                                      icon: Edit2,
                                      onClick: () => handleOpenEditGRN(g)
                                    },
                                    {
                                      label: "Delete Delivery Note",
                                      icon: Trash2,
                                      danger: true,
                                      onClick: () =>
                                        setDeleteConfirm({
                                          isOpen: true,
                                          title: "Delete Delivery Note",
                                          message: `Are you sure you want to delete Delivery Note "${g.grnNumber}"? This action cannot be undone.`,
                                          onConfirm: async () => {
                                            await deleteDeliveryNote(g.id);
                                            await loadAllData();
                                          }
                                        })
                                    }
                                  ]}
                                />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* PO PRINT / VIEW MODAL                                          */}
          {/* ────────────────────────────────────────────────────────────── */}
          {viewingItem?.type === "po" && (
            <div className="sco-modal-overlay" style={{
              position: "fixed",
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1050,
              padding: "20px"
            }}>
              <div className="sco-modal-card" style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "750px",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: "32px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #e2e8f0", paddingBottom: "16px", marginBottom: "20px" }}>
                  <div>
                    <h2 style={{ fontSize: "22px", fontWeight: "800", color: "#0f172a", margin: "0 0 4px 0" }}>BIONOVA ENERGY PRIVATE LIMITED</h2>
                    <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>Corporate Procurement & Materials Management Division</p>
                  </div>
                  <button onClick={() => setViewingItem(null)} className="sco-btn-icon"><X size={20} /></button>
                </div>

                <div className="sco-modal-info-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "24px", fontSize: "13.5px" }}>
                  <div>
                    <p style={{ margin: "0 0 4px 0", color: "#64748b" }}>PO Reference:</p>
                    <p style={{ fontSize: "16px", fontWeight: "700", color: "#2563eb", margin: 0 }}>{viewingItem.data.poNumber}</p>
                    <p style={{ margin: "8px 0 4px 0", color: "#64748b" }}>Order Date:</p>
                    <p style={{ fontWeight: "600", margin: 0 }}>{formatToDDMMYYYY(viewingItem.data.orderDate)}</p>
                    {viewingItem.data.deliveryDate && (
                      <>
                        <p style={{ margin: "8px 0 4px 0", color: "#64748b" }}>Expected Delivery Date:</p>
                        <p style={{ fontWeight: "600", margin: 0 }}>{formatToDDMMYYYY(viewingItem.data.deliveryDate)}</p>
                      </>
                    )}
                    <p style={{ margin: "8px 0 4px 0", color: "#64748b" }}>Payment Terms:</p>
                    <p style={{ fontWeight: "600", margin: 0 }}>{viewingItem.data.paymentTerms}</p>
                  </div>

                  <div>
                    <p style={{ margin: "0 0 4px 0", color: "#64748b" }}>Vendor / Consignee:</p>
                    <p style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: 0 }}>{viewingItem.data.supplierName}</p>
                    <p style={{ margin: "8px 0 4px 0", color: "#64748b" }}>Delivery Destination:</p>
                    <p style={{ fontWeight: "600", margin: 0 }}>{viewingItem.data.plantFacility}</p>
                    <p style={{ margin: "8px 0 4px 0", color: "#64748b" }}>Delivery Terms:</p>
                    <p style={{ fontWeight: "600", margin: 0 }}>{viewingItem.data.deliveryTerms}</p>
                  </div>
                </div>

                <div className="sco-table-wrapper" style={{ marginBottom: "20px" }}>
                  <table className="sco-table">
                    <thead>
                      <tr>
                        <th>Item Description</th>
                        <th>Qty</th>
                        <th>Unit Rate (₹)</th>
                        <th>GST</th>
                        <th style={{ textAlign: "right" }}>Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingItem.data.items?.map((it, idx) => (
                        <tr key={idx}>
                          <td style={{ fontWeight: "600" }}>{it.description}</td>
                          <td>{it.qty} {it.unit}</td>
                          <td>₹{Number(it.unitPrice).toLocaleString("en-IN")}</td>
                          <td>{it.taxRate}%</td>
                          <td style={{ textAlign: "right", fontWeight: "700" }}>₹{Number(it.lineTotal).toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="sco-modal-summary-wrapper" style={{ display: "flex", justifyContent: "flex-end", marginBottom: "24px" }}>
                  <div style={{ width: "260px", background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "13px" }}>
                      <span>Subtotal:</span>
                      <span>₹{Number(viewingItem.data.subtotal || viewingItem.data.totalAmount).toLocaleString("en-IN")}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13px" }}>
                      <span>Estimated Taxes:</span>
                      <span>₹{Number(viewingItem.data.taxTotal || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #cbd5e1", paddingTop: "8px", fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>
                      <span>Grand Total:</span>
                      <span>₹{Number(viewingItem.data.totalAmount).toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <div className="sco-modal-footer" style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button onClick={() => window.print()} className="sco-btn-secondary">
                    <Printer size={16} /> Print Voucher
                  </button>
                  <button onClick={() => setViewingItem(null)} className="sco-btn-primary">
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* VIEW SUPPLIER DETAILS MODAL                                    */}
          {/* ────────────────────────────────────────────────────────────── */}
          {viewingItem?.type === "supplier" && (
            <div
              className="sco-modal-overlay"
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(15, 23, 42, 0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1050,
                padding: "20px"
              }}
            >
              <div
                className="sco-modal-card"
                style={{
                  background: "#ffffff",
                  borderRadius: "14px",
                  width: "100%",
                  maxWidth: "680px",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  padding: "28px",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    borderBottom: "2px solid #e2e8f0",
                    paddingBottom: "16px",
                    marginBottom: "20px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "10px",
                        background: "#f3e8ff",
                        color: "#7c3aed",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      <Building size={22} />
                    </div>
                    <div>
                      <h2 style={{ fontSize: "20px", fontWeight: "800", color: "#0f172a", margin: 0 }}>
                        {viewingItem.data.name}
                      </h2>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: "2px 0 0 0" }}>
                        Supplier Profile & Compliance Details
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setViewingItem(null)} className="sco-btn-icon">
                    <X size={20} />
                  </button>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "14px",
                    marginBottom: "20px"
                  }}
                >
                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Strategic Tier</p>
                    <span className="sco-badge badge-purple" style={{ fontSize: "12px" }}>{viewingItem.data.tier || "—"}</span>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Supply Category</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.category || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>GSTIN Number</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", fontFamily: "monospace", color: "#2563eb", margin: 0 }}>{viewingItem.data.gstin || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Account Status</p>
                    <span className="sco-badge badge-green" style={{ fontSize: "12px" }}>{viewingItem.data.status || "Active"}</span>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Contact Person</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.contactPerson || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Phone Number</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.phone || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Email Address</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.email || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Default Payment Terms</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.paymentTerms || "—"}</p>
                  </div>
                </div>

                {viewingItem.data.address && (
                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0", marginBottom: "20px" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Registered Office Address</p>
                    <p style={{ fontSize: "13.5px", color: "#1e293b", margin: 0 }}>{viewingItem.data.address}</p>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button onClick={() => setViewingItem(null)} className="sco-btn-primary">
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* VIEW DELIVERY NOTE (GRN) DETAILS MODAL                         */}
          {/* ────────────────────────────────────────────────────────────── */}
          {viewingItem?.type === "grn" && (
            <div
              className="sco-modal-overlay"
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(15, 23, 42, 0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1050,
                padding: "20px"
              }}
            >
              <div
                className="sco-modal-card"
                style={{
                  background: "#ffffff",
                  borderRadius: "14px",
                  width: "100%",
                  maxWidth: "680px",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  padding: "28px",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    borderBottom: "2px solid #e2e8f0",
                    paddingBottom: "16px",
                    marginBottom: "20px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "10px",
                        background: "#fef3c7",
                        color: "#d97706",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      <Truck size={22} />
                    </div>
                    <div>
                      <h2 style={{ fontSize: "20px", fontWeight: "800", color: "#0f172a", margin: 0 }}>
                        {viewingItem.data.grnNumber}
                      </h2>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: "2px 0 0 0" }}>
                        Inward Delivery Note & Goods Receipt Details
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setViewingItem(null)} className="sco-btn-icon">
                    <X size={20} />
                  </button>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "14px",
                    marginBottom: "20px"
                  }}
                >
                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>PO Reference</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", color: "#2563eb", margin: 0 }}>{viewingItem.data.poNumber || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Supplier / Consignor</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.supplierName || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Logistics Transporter</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.transporter || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Vehicle Registration No</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", color: "#0f172a", margin: 0 }}>{viewingItem.data.vehicleNo || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>E-Way Bill Number</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", fontFamily: "monospace", color: "#16a34a", margin: 0 }}>{viewingItem.data.eWayBill || viewingItem.data.EWayBill || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Received Date</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{formatToDDMMYYYY(viewingItem.data.receivedDate)}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Receiving Zone</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.receivingZone || "—"}</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>QC Inspection Status</p>
                    <span className={`sco-badge ${viewingItem.data.inspectionStatus?.includes("Passed") ? "badge-green" : "badge-amber"}`} style={{ fontSize: "12px" }}>
                      {viewingItem.data.inspectionStatus || "Under Inspection"}
                    </span>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Ordered Qty</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", color: "#0f172a", margin: 0 }}>{viewingItem.data.orderedQty || 0} MT</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Inward Received Qty</p>
                    <p style={{ fontSize: "15px", fontWeight: "800", color: "#16a34a", margin: 0 }}>{viewingItem.data.receivedQty || 0} MT</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Dispatched Qty (Challan)</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", color: "#0f172a", margin: 0 }}>{viewingItem.data.dispatchedQty ?? "—"} MT</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Accepted Qty</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", color: "#16a34a", margin: 0 }}>{viewingItem.data.acceptedQty ?? "—"} MT</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Rejected Qty</p>
                    <p style={{ fontSize: "14px", fontWeight: "700", color: "#dc2626", margin: 0 }}>{viewingItem.data.rejectedQty ?? "—"} MT</p>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>Plant / Facility</p>
                    <p style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a", margin: 0 }}>{viewingItem.data.plantFacility || "—"}</p>
                  </div>
                </div>

                {viewingItem.data.remarks && (
                  <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0", marginBottom: "20px" }}>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 4px 0", fontWeight: "600", textTransform: "uppercase" }}>QC Remarks & Notes</p>
                    <p style={{ fontSize: "13.5px", color: "#1e293b", margin: 0 }}>{viewingItem.data.remarks}</p>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button onClick={() => window.print()} className="sco-btn-secondary">
                    <Printer size={16} /> Print Receipt
                  </button>
                  <button onClick={() => setViewingItem(null)} className="sco-btn-primary">
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* CUSTOM WEB CONFIRMATION MODAL (NO BROWSER POPUPS)             */}
          {/* ────────────────────────────────────────────────────────────── */}
          {deleteConfirm.isOpen && (
            <div
              className="sco-modal-overlay"
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(15, 23, 42, 0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1100,
                padding: "20px"
              }}
            >
              <div
                className="sco-modal-card"
                style={{
                  background: "#ffffff",
                  borderRadius: "14px",
                  width: "100%",
                  maxWidth: "440px",
                  padding: "26px",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
                  textAlign: "center"
                }}
              >
                <div
                  style={{
                    width: "52px",
                    height: "52px",
                    borderRadius: "50%",
                    background: "#fee2e2",
                    color: "#dc2626",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px auto"
                  }}
                >
                  <Trash2 size={26} />
                </div>

                <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", marginBottom: "8px" }}>
                  {deleteConfirm.title || "Confirm Deletion"}
                </h3>
                <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px 0", lineHeight: "1.5" }}>
                  {deleteConfirm.message}
                </p>

                <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm({ isOpen: false, title: "", message: "", onConfirm: null })}
                    className="sco-btn-secondary"
                    style={{ minWidth: "110px" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (deleteConfirm.onConfirm) {
                        await deleteConfirm.onConfirm();
                      }
                      setDeleteConfirm({ isOpen: false, title: "", message: "", onConfirm: null });
                    }}
                    className="sco-btn-primary"
                    style={{ background: "#dc2626", borderColor: "#dc2626", minWidth: "110px" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProcurementManagement;

