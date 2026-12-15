import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  Search,
  Filter,
  Plus,
  Download,
  DollarSign,
  CheckCircle2,
  Clock,
  AlertCircle,
  Edit2,
  Trash2,
  FileText,
  X,
  CreditCard,
  Building,
  Flame,
  Sprout,
  Wind,
  Truck,
  ArrowLeft,
  Save,
  Eye
} from "lucide-react";
import { getRevenueRecords, saveRevenueRecord, deleteRevenueRecord } from "./executiveApi";
import TableActionMenu from "../../TableActionMenu.jsx";
import { fetchActivePlants } from "../../../utils/plantContext";
import { formatDateDDMMYYYY } from "../../../utils/dateFormat";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

// DD-MM-YYYY typing mask + strict real-calendar conversion to ISO for storage.
const formatDmyInput = (v) => {
  const d = String(v || "").replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}-${d.slice(2)}`;
  return `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`;
};
const parseDmyToIso = (v) => {
  const m = String(v || "").trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!m) return null;
  const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (date.getFullYear() !== Number(m[3]) || date.getMonth() + 1 !== Number(m[2]) || date.getDate() !== Number(m[1])) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
};

const INITIAL_TRANSACTIONS = [];

const STREAMS = [
  "All Streams",
  "Compressed Biogas (CBG)",
  "Fermented Organic Manure (FOM)",
  "Carbon Offset Credits (CERs)",
  "Municipal Tipping Fees"
];

const MultiStreamRevenue = () => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const [viewRecord, setViewRecord] = useState(null);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [plants, setPlants] = useState([]);

  useEffect(() => {
    getRevenueRecords().then(data => {
      if (Array.isArray(data)) setTransactions(data);
    }).catch(err => console.warn("Failed to load revenue records:", err));
  }, []);
  useEffect(() => {
    fetchActivePlants().then(data => {
      if (Array.isArray(data)) setPlants(data);
    }).catch(err => console.warn("Failed to load plant sites:", err));
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [streamFilter, setStreamFilter] = useState("All Streams");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formWarning, setFormWarning] = useState("");

  const [formData, setFormData] = useState({
    id: "",
    stream: "",
    offtaker: "",
    volume: "",
    unitRate: "",
    amount: "",
    invoiceDate: "",
    dueDate: "",
    paymentStatus: "",
    utr: "",
    plant: ""
  });

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      String(t.offtaker || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(t.id ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(t.plant || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStream = streamFilter === "All Streams" || t.stream === streamFilter;
    const matchesStatus = statusFilter === "All" || t.paymentStatus === statusFilter;
    return matchesSearch && matchesStream && matchesStatus;
  });

  const totalRevenue = transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const settledRevenue = transactions
    .filter((t) => t.paymentStatus === "Settled")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const pendingRevenue = transactions
    .filter((t) => t.paymentStatus === "Pending")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const overdueRevenue = transactions
    .filter((t) => t.paymentStatus === "Overdue")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  // Breakdown by stream
  const cbgTotal = transactions.filter((t) => String(t.stream || "").includes("Biogas")).reduce((s, t) => s + Number(t.amount || 0), 0);
  const fomTotal = transactions.filter((t) => String(t.stream || "").includes("Manure")).reduce((s, t) => s + Number(t.amount || 0), 0);
  const cerTotal = transactions.filter((t) => String(t.stream || "").includes("Carbon")).reduce((s, t) => s + Number(t.amount || 0), 0);
  const tipTotal = transactions.filter((t) => String(t.stream || "").includes("Tipping")).reduce((s, t) => s + Number(t.amount || 0), 0);

  const handleOpenModal = (item = null) => {
    setFormWarning("");
    if (item) {
      setEditingItem(item);
      setFormData({
        ...item,
        invoiceDate: item.invoiceDate ? formatDateDDMMYYYY(item.invoiceDate) : "",
        dueDate: item.dueDate ? formatDateDDMMYYYY(item.dueDate) : ""
      });
    } else {
      setEditingItem(null);
      const currentYear = new Date().getFullYear();
      const lastSequence = transactions.reduce((max, transaction) => {
        const match = String(transaction.id || "").match(new RegExp(`^REV-INV-${currentYear}-(\\d+)$`));
        return match ? Math.max(max, Number(match[1])) : max;
      }, 120);
      const nextId = `REV-INV-${currentYear}-${lastSequence + 1}`;
      setFormData({
        id: nextId,
        stream: "",
        offtaker: "",
        volume: "",
        unitRate: "",
        amount: "",
        invoiceDate: formatDateDDMMYYYY(new Date()),
        dueDate: "",
        paymentStatus: "",
        utr: "",
        plant: ""
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormWarning("");
    if (!formData.offtaker || !formData.amount) {
      showAlert("Please provide Offtaker and Amount.");
      return;
    }
    if (!formData.paymentStatus) {
      showAlert("Payment Status is mandatory. Please select a Payment Status.");
      return;
    }
    if (!formData.utr || !formData.utr.trim()) {
      showAlert("Please enter Bank UTR Reference.");
      return;
    }
    const cleanUtr = String(formData.utr).trim().toLowerCase();
    const cleanInvoiceId = String(formData.id || "").trim().toLowerCase();
    const normText = (v) => String(v || "").trim().toLowerCase();
    const normDateKey = (v) => {
      const s = String(v || "").trim();
      return parseDmyToIso(s) || s.slice(0, 10);
    };
    const isSelfRecord = (t) => editingItem
      ? String(t.dbId ?? t.id) === String(editingItem.dbId ?? editingItem.id)
      : false;
    const duplicate = transactions.some((t) => {
      if (isSelfRecord(t)) return false;
      const dupUtr = cleanUtr && String(t.utr || "").trim().toLowerCase() === cleanUtr;
      const dupInvoice = cleanInvoiceId && String(t.id || "").trim().toLowerCase() === cleanInvoiceId;
      return dupUtr || dupInvoice;
    });
    const comboComplete = normText(formData.offtaker) && normText(formData.stream)
      && normText(formData.plant) && normDateKey(formData.invoiceDate);
    const dupCombo = comboComplete && transactions.some((t) =>
      !isSelfRecord(t)
      && normText(t.offtaker) === normText(formData.offtaker)
      && normText(t.stream) === normText(formData.stream)
      && normText(t.plant) === normText(formData.plant)
      && normDateKey(t.invoiceDate) === normDateKey(formData.invoiceDate));
    if (duplicate || dupCombo) {
      const msg = dupCombo && !duplicate
        ? "Duplicate entry warning: A revenue record with the same Offtaker, Revenue Stream, Plant Facility and Invoice Date already exists."
        : "Already Exists: an invoice with this UTR reference / Invoice ID is already recorded. Duplicate entry warning: A revenue record with these details already exists.";
      setFormWarning(msg);
      showAlert(msg);
      return;
    }
    const invoiceIso = formData.invoiceDate ? parseDmyToIso(formData.invoiceDate) : "";
    if (formData.invoiceDate && !invoiceIso) {
      showAlert("Invoice Date must be a valid date in DD-MM-YYYY format.");
      return;
    }
    const dueIso = formData.dueDate ? parseDmyToIso(formData.dueDate) : "";
    if (formData.dueDate && !dueIso) {
      showAlert("Due Date must be a valid date in DD-MM-YYYY format.");
      return;
    }
    const cleanItem = {
      ...formData,
      amount: Number(formData.amount),
      invoiceDate: invoiceIso,
      dueDate: dueIso
    };

    try {
      if (editingItem) {
        const res = await saveRevenueRecord(cleanItem, editingItem.dbId ?? editingItem.id);
        setTransactions(prev => prev.map(t => t.id === editingItem.id ? (res || cleanItem) : t));
      } else {
        const res = await saveRevenueRecord(cleanItem);
        setTransactions(prev => [res || cleanItem, ...prev.filter(t => t.id !== cleanItem.id)]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.warn(err);
      const backendMsg = String(err?.message || "");
      if (backendMsg.includes("Already Exists") || backendMsg.includes("Duplicate")) {
        const msg = backendMsg.includes("Duplicate entry warning")
          ? "Duplicate entry warning: A revenue record with these details already exists."
          : "Already Exists: an invoice with this UTR reference / Invoice ID is already recorded. Duplicate entry warning: A revenue record with these details already exists.";
        setFormWarning(msg);
        showAlert(msg);
      } else {
        showAlert("Failed to save revenue record to database. Please try again.");
      }
    }
  };

  const handleDelete = (id) => {
    askConfirm(`Are you sure you want to delete revenue invoice ${id}?`, async () => {
      const trans = transactions.find((t) => String(t.id) === String(id));
      const dbId = trans?.dbId ?? trans?.id ?? id;
      try {
        await deleteRevenueRecord(dbId);
        setTransactions((prev) => prev.filter((t) => String(t.id) !== String(id)));
      } catch (err) {
        console.warn(err);
        showAlert(`Failed to delete revenue invoice ${id}. Please try again.`);
      }
    }, { title: "Delete Revenue Record", confirmText: "Delete" });
  };

  const handleExportCSV = () => {
    const headers = "Invoice ID,Stream,Offtaker,Volume,Unit Rate,Amount (INR),Invoice Date,Due Date,Status,UTR Ref,Plant Site\n";
    const rows = filteredTransactions
      .map(
        (t) =>
          `"${t.id}","${t.stream}","${t.offtaker}","${t.volume}","${t.unitRate}","${t.amount}","${formatDateDDMMYYYY(t.invoiceDate)}","${formatDateDDMMYYYY(t.dueDate)}","${t.paymentStatus}","${t.utr}","${t.plant}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BioNova_MultiStream_Revenue_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const formatINR = (val) => {
    if (val >= 10000000) {
      return `₹${(val / 10000000).toFixed(2)} Cr`;
    }
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2)} Lac`;
    }
    return `₹${val.toLocaleString()}`;
  };

  return (
    <div style={{ paddingBottom: "30px" }}>
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Title & Banner */}
      <div className="exec-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="exec-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Multi-stream revenue telemetry aggregating CBG cascade off-takes, organic manure sales, carbon credits (CERs), and municipal tipping fees.
        </p>

        {!isModalOpen && (
        <div className="exec-controls" style={{ display: "flex", gap: "12px", alignItems: "center", flexShrink: 0, marginLeft: "auto" }}>
          <button className="exec-btn-print" onClick={handleExportCSV} style={{ background: "#059669" }}>
            <Download size={15} /> Export Revenue CSV
          </button>
          <button className="exec-btn-print" onClick={() => handleOpenModal()}>
            <Plus size={16} /> Record Revenue Invoice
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
                <TrendingUp size={22} color="#1677ff" />
                {editingItem ? "Edit Revenue Invoice" : "Record Revenue Invoice"}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Record enterprise off-take invoices across CBG volumes, organic fertilizer, carbon offsets, and tipping tariffs.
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
              <ArrowLeft size={16} /> Back to Revenue Sourcing
            </button>
          </div>

          <form onSubmit={handleSave} className="exec-form-body" style={{ padding: "28px" }}>
            {formWarning && (
              <div
                role="alert"
                style={{
                  display: "flex", alignItems: "flex-start", gap: "12px",
                  backgroundColor: "#fef2f2", border: "1px solid #fca5a5",
                  borderLeft: "6px solid #dc2626", borderRadius: "10px",
                  padding: "14px 16px", marginBottom: "20px"
                }}
              >
                <div style={{ fontSize: "22px", lineHeight: 1, color: "#dc2626", fontWeight: 800 }}>!</div>
                <div style={{ flex: 1, fontSize: "13.5px", fontWeight: 600, color: "#7f1d1d", lineHeight: 1.5 }}>
                  {formWarning}
                </div>
                <button
                  type="button"
                  onClick={() => setFormWarning("")}
                  style={{ background: "none", border: "none", color: "#991b1b", fontWeight: 800, cursor: "pointer", fontSize: "15px", padding: "2px 4px" }}
                  aria-label="Dismiss warning"
                >
                  ✕
                </button>
              </div>
            )}
            {/* Section 1: Invoice & Offtaker Details */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <Building size={18} color="#1677ff" /> 1. Invoice Identification & Offtaker
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Invoice ID *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    value={formData.id}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#f8fafc", boxSizing: "border-box", fontFamily: "monospace" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Revenue Stream *
                  </label>
                  <select
                    required
                    value={formData.stream}
                    onChange={(e) => setFormData({ ...formData, stream: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Revenue Stream --</option>
                    <option value="Compressed Biogas (CBG)">Compressed Biogas (CBG)</option>
                    <option value="Fermented Organic Manure (FOM)">Fermented Organic Manure (FOM)</option>
                    <option value="Carbon Offset Credits (CERs)">Carbon Offset Credits (CERs)</option>
                    <option value="Municipal Tipping Fees">Municipal Tipping Fees</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Offtaker / Buyer / Municipal Corporation *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Indian Oil Corporation Ltd (IOCL)"
                    value={formData.offtaker}
                    onChange={(e) => setFormData({ ...formData, offtaker: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Plant Site <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <select
                    required
                    value={formData.plant}
                    onChange={(e) => setFormData({ ...formData, plant: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Plant Site --</option>
                    {plants.map((p, index) => {
                      const name = p.pltNm || p.plantNm || p.plantName || p.name || "";
                      const id = p.pltId || p.plantId || p.id || name || index;
                      return name ? <option key={id} value={name}>{name}</option> : null;
                    })}
                    {formData.plant && !plants.some(p => (p.pltNm || p.plantNm || p.plantName || p.name) === formData.plant) && (
                      <option value={formData.plant}>{formData.plant}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Offtake Volume & Unit
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 150 MT or 5,000 Credits"
                    value={formData.volume}
                    onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Financial Valuation & Settlement */}
            <div className="exec-form-section" style={{
              marginBottom: "28px",
              padding: "22px 24px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
            }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b", textTransform: "uppercase", letterSpacing: "0.5px", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <DollarSign size={18} color="#059669" /> 2. Invoice Financials & Settlement Status
              </h4>
              <div className="exec-form-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Unit Rate
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹76.00 / kg"
                    value={formData.unitRate}
                    onChange={(e) => setFormData({ ...formData, unitRate: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Total Invoice Amount (₹ INR) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Invoice Date (DD-MM-YYYY)
                  </label>
                  <input
                    type="text"
                    placeholder="DD-MM-YYYY"
                    maxLength={10}
                    value={formData.invoiceDate}
                    onChange={(e) => setFormData({ ...formData, invoiceDate: formatDmyInput(e.target.value) })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Due Date (DD-MM-YYYY)
                  </label>
                  <input
                    type="text"
                    placeholder="DD-MM-YYYY"
                    maxLength={10}
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: formatDmyInput(e.target.value) })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Payment Status <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <select
                    required
                    value={formData.paymentStatus}
                    onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Payment Status --</option>
                    <option value="Pending">Pending</option>
                    <option value="Settled">Settled (Received)</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                    Bank UTR Reference <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. IOCL/RTGS/992144"
                    value={formData.utr}
                    onChange={(e) => setFormData({ ...formData, utr: e.target.value })}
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
                  backgroundColor: "#1677ff",
                  color: "#ffffff",
                  fontWeight: "600",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(22, 119, 255, 0.25)"
                }}
              >
                <Save size={16} /> {editingItem ? "Update Invoice" : "Save Invoice"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
      <div className="exec-fin-metrics" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: "24px" }}>
        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">TOTAL BOOKED REVENUE</div>
          <div className="exec-fin-tile-val">{formatINR(totalRevenue)}</div>
          <div className="exec-fin-tile-sub" style={{ color: "#059669" }}>
            Settled: {formatINR(settledRevenue)} ({totalRevenue > 0 ? Math.round((settledRevenue / totalRevenue) * 100) : 0}%)
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">CBG SALES REALIZATION</div>
          <div className="exec-fin-tile-val">{formatINR(cbgTotal)}</div>
          <div className="exec-fin-tile-sub" style={{ color: "#2563eb" }}>
            {totalRevenue > 0 ? Math.round((cbgTotal / totalRevenue) * 100) : 0}% of Total Revenue Portfolio
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">CARBON CREDIT MONETIZATION</div>
          <div className="exec-fin-tile-val">{formatINR(cerTotal)}</div>
          <div className="exec-fin-tile-sub" style={{ color: cerTotal > 0 ? "#059669" : "#64748b" }}>
            {cerTotal > 0 ? "Verified Carbon Credits Active" : "No Active Carbon Credits"}
          </div>
        </div>

        <div className="exec-fin-tile">
          <div className="exec-fin-tile-label">RECEIVABLES & OVERDUE</div>
          <div className="exec-fin-tile-val" style={{ color: overdueRevenue > 0 ? "#dc2626" : "#f59e0b" }}>
            {formatINR(pendingRevenue + overdueRevenue)}
          </div>
          <div className="exec-fin-tile-sub" style={{ color: overdueRevenue > 0 ? "#dc2626" : "#64748b" }}>
            Overdue: {formatINR(overdueRevenue)}
          </div>
        </div>
      </div>

      {/* Revenue Stream Contributions Matrix */}
      <div style={{
        background: "#ffffff",
        borderRadius: "12px",
        padding: "18px 24px",
        border: "1px solid #e2e8f0",
        marginBottom: "20px"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: "#0f172a" }}>
            Revenue Stream Distribution Portfolio
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Target: 60% CBG, 20% FOM, 15% CERs, 5% Municipal
          </span>
        </div>

        <div className="exec-stream-grid" style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "14px"
        }}>
          <div style={{ background: "#eff6ff", padding: "12px 14px", borderRadius: "8px", borderLeft: "4px solid #2563eb", minWidth: 0, boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "700", color: "#1e40af" }}>
              <Flame size={14} /> CBG Cascade Offtakes
            </div>
            <div style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
              {formatINR(cbgTotal)}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {totalRevenue > 0 ? Math.round((cbgTotal / totalRevenue) * 100) : 0}% share
            </div>
          </div>

          <div style={{ background: "#f0fdf4", padding: "12px 14px", borderRadius: "8px", borderLeft: "4px solid #10b981", minWidth: 0, boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "700", color: "#166534" }}>
              <Sprout size={14} /> Organic Fertilizer (FOM)
            </div>
            <div style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
              {formatINR(fomTotal)}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {totalRevenue > 0 ? Math.round((fomTotal / totalRevenue) * 100) : 0}% share
            </div>
          </div>

          <div style={{ background: "#f5f3ff", padding: "12px 14px", borderRadius: "8px", borderLeft: "4px solid #7c3aed", minWidth: 0, boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "700", color: "#5b21b6" }}>
              <Wind size={14} /> Carbon Credits (CERs)
            </div>
            <div style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
              {formatINR(cerTotal)}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {totalRevenue > 0 ? Math.round((cerTotal / totalRevenue) * 100) : 0}% share
            </div>
          </div>

          <div style={{ background: "#fffbeb", padding: "12px 14px", borderRadius: "8px", borderLeft: "4px solid #f59e0b", minWidth: 0, boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "700", color: "#92400e" }}>
              <Truck size={14} /> Municipal Tipping Fees
            </div>
            <div style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
              {formatINR(tipTotal)}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {Math.round((tipTotal / (totalRevenue || 1)) * 100)}% share
            </div>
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
              placeholder="Search by offtaker, invoice ID, or plant..."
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
            value={streamFilter}
            onChange={(e) => setStreamFilter(e.target.value)}
            style={{ minWidth: "150px" }}
          >
            {STREAMS.map((s, idx) => (
              <option key={idx} value={s}>{s}</option>
            ))}
          </select>

          <select
            className="exec-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ minWidth: "160px" }}
          >
            <option value="All">All Payment Statuses</option>
            <option value="Settled">Settled (Received)</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="exec-card" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "#0f172a" }}>
            Enterprise Invoices & Revenue Telemetry ({filteredTransactions.length})
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Real-time synchronization with SATAT & Bio-Fertilizer Offtake agreements
          </span>
        </div>

        <div className="exec-table-responsive" style={{ overflowX: "auto" }}>
          <table className="exec-dept-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Invoice & Stream</th>
                <th>Offtaker & Facility</th>
                <th>Offtake Volume & Rate</th>
                <th>Invoice Amount</th>
                <th>Billing Dates</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                    No revenue transactions found matching filters.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>{t.id}</div>
                      <div style={{ fontSize: "11px", color: "#2563eb", fontWeight: "600" }}>{t.stream}</div>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>UTR: {t.utr}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "13px" }}>{t.offtaker}</div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>{t.plant}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: "600", color: "#0f172a", fontSize: "13px" }}>{t.volume}</div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>{t.unitRate}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: "800", color: "#0f172a", fontSize: "14px" }}>
                        {formatINR(t.amount)}
                      </div>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>
                        ₹{t.amount.toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: "12px", color: "#0f172a" }}>Inv: {formatDateDDMMYYYY(t.invoiceDate)}</div>
                      <div style={{ fontSize: "11px", color: t.paymentStatus === "Overdue" ? "#dc2626" : "#64748b" }}>
                        Due: {formatDateDDMMYYYY(t.dueDate)}
                      </div>
                    </td>
                    <td>
                      <span className={`exec-tag ${
                        t.paymentStatus === "Settled"
                          ? "exec-tag-green"
                          : t.paymentStatus === "Pending"
                          ? "exec-tag-blue"
                          : "exec-tag-amber"
                      }`}>
                        {t.paymentStatus}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <TableActionMenu
                        actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(t)
                                },
                          { label: "Edit Transaction", icon: Edit2, color: "#059669", onClick: () => handleOpenModal(t) },
                          { label: "Delete Record", icon: Trash2, danger: true, onClick: () => handleDelete(t.id) }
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
                      {k === "invoiceDate" || k === "dueDate" ? formatDateDDMMYYYY(v) : String(v)}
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

export default MultiStreamRevenue;

