import React, { useState, useEffect } from "react";
import {
  Car,
  Search,
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  LogOut,
  Truck,
  Building,
  X,
  ArrowLeft,
  Save,
  Eye
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_VEHICLES,
  isDummyRecord,
  apiGetVisitorVehicles,
  apiCreateVisitorVehicle,
  apiUpdateVisitorVehicle
} from "./visitorData";
import TableActionMenu from "../../TableActionMenu.jsx";
import { getUserPlantScope, filterRecordsByPlant, fetchActivePlants } from "../../../utils/plantContext";
import {
  validateVehiclePlate,
  validatePersonName,
  validateDrivingLicense,
  validateWeighbridgeSlip,
  validateIndianMobile
} from "../../../utils/validation";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const getEmptyVehicleForm = () => ({
  vehicleNo: "",
  type: "",
  driverName: "",
  phone: "",
  licenseNo: "",
  purpose: "",
  consignmentWeight: "",
  sparkArrestorVerified: true,
  gateInTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  parkingBay: "",
  weighbridgeSlipNo: "",
  plantLocation: ""
});

const isVehicleInside = (status) => status === "Inside Plant" || status === "Inside";

const readCachedVehicles = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.VEHICLES);
    if (!raw) return INITIAL_VEHICLES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry) => !isDummyRecord(entry)) : INITIAL_VEHICLES;
  } catch {
    return INITIAL_VEHICLES;
  }
};

const VehicleManagement = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const plantScope = getUserPlantScope();
  const [viewRecord, setViewRecord] = useState(null);
  const [vehicles, setVehicles] = useState(() => readCachedVehicles());
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [plants, setPlants] = useState([]);

  useEffect(() => {
    fetchActivePlants().then(setPlants).catch(() => setPlants([]));
  }, []);

  useEffect(() => {
    let active = true;
    apiGetVisitorVehicles()
      .then((liveList) => {
        if (active && Array.isArray(liveList)) {
          setVehicles(liveList);
        }
      })
      .catch((err) => {
        console.warn("Failed to load vehicles from server:", err);
      });

    const handleUpdate = (event) => {
      if (event?.detail?.key === STORAGE_KEYS.VEHICLES && Array.isArray(event.detail.data)) {
        setVehicles(event.detail.data.filter((entry) => !isDummyRecord(entry)));
      }
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => {
      active = false;
      window.removeEventListener("bionova_visitor_updated", handleUpdate);
    };
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState(() => getEmptyVehicleForm());

  const handleOpenNewVehicle = () => {
    setFormData(getEmptyVehicleForm());
    setSubmitError("");
    setFormKey((k) => k + 1);
    setIsModalOpen(true);
  };

  const handleCloseForm = () => {
    setFormData(getEmptyVehicleForm());
    setSubmitError("");
    setFormKey((k) => k + 1);
    setIsModalOpen(false);
  };

  const handleCreateVehicle = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setSubmitError("");

    const plateCheck = validateVehiclePlate(formData.vehicleNo, { required: true });
    if (!plateCheck.valid) {
      showAlert(plateCheck.message);
      return;
    }

    const driverCheck = validatePersonName(formData.driverName, {
      required: true,
      label: "Driver Full Name"
    });
    if (!driverCheck.valid) {
      showAlert(driverCheck.message);
      return;
    }

    const licenseCheck = validateDrivingLicense(formData.licenseNo, { required: true });
    if (!licenseCheck.valid) {
      showAlert(licenseCheck.message);
      return;
    }

    const phoneCheck = validateIndianMobile(formData.phone, { required: false });
    if (!phoneCheck.valid) {
      showAlert("Driver phone must be a valid 10-digit Indian mobile number starting with 6-9 (no leading 0).");
      return;
    }

    if (formData.parkingBay && formData.parkingBay.trim() && !/^[A-Za-z0-9][A-Za-z0-9\s\-()/]{1,49}$/.test(formData.parkingBay.trim())) {
      showAlert("Assigned Parking Bay must be 2 to 50 valid alphanumeric characters (e.g. Bay-4 (Feedstock Yard)).");
      return;
    }

    const slipCheck = validateWeighbridgeSlip(formData.weighbridgeSlipNo, { required: false });
    if (!slipCheck.valid) {
      showAlert(slipCheck.message);
      return;
    }

    if (!formData.type || !String(formData.type).trim()) {
      showAlert("Vehicle Type is required.");
      return;
    }

    if (formData.purpose && formData.purpose.trim() && (!/[A-Za-z]/.test(formData.purpose) || formData.purpose.trim().length < 3)) {
      showAlert("Purpose of Vehicle Movement must be a valid description (at least 3 characters with letters).");
      return;
    }

    const payload = {
      vehicleNo: formData.vehicleNo.trim().toUpperCase(),
      type: formData.type,
      driverName: formData.driverName.trim(),
      phone: (formData.phone || "").trim(),
      licenseNo: (formData.licenseNo || "").trim().toUpperCase(),
      parkingBay: (formData.parkingBay || "").trim(),
      weighbridgeSlipNo: (formData.weighbridgeSlipNo || "").trim().toUpperCase(),
      purpose: (formData.purpose || "").trim(),
      consignmentWeight: (formData.consignmentWeight || "").trim(),
      sparkArrestorVerified: Boolean(formData.sparkArrestorVerified),
      gateInTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      plantLocation: plantScope.isPlantRestricted ? plantScope.userPltNm : (formData.plantLocation || ""),
      status: "Inside Plant",
      gateOutTime: null
    };

    try {
      setIsSaving(true);
      const saved = await apiCreateVisitorVehicle(payload);
      if (saved && saved.id) {
        setVehicles((prev) => {
          const withoutDup = prev.filter((item) => item.id !== saved.id);
          const next = [saved, ...withoutDup];
          try {
            localStorage.setItem(STORAGE_KEYS.VEHICLES, JSON.stringify(next));
          } catch { }
          return next;
        });
      } else {
        const refreshed = await apiGetVisitorVehicles();
        setVehicles(refreshed);
      }
      setFormData(getEmptyVehicleForm());
      setFormKey((k) => k + 1);
      setIsModalOpen(false);
    } catch (err) {
      const msg = err?.message || "Failed to save vehicle entry. Please try again.";
      setSubmitError(msg);
      showAlert(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkExit = async (vehicle) => {
    const outTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const updatedPayload = { ...vehicle, status: "Exited", gateOutTime: outTime };
    try {
      const saved = await apiUpdateVisitorVehicle(vehicle.id, updatedPayload);
      setVehicles((prev) => {
        const next = prev.map((v) => (v.id === vehicle.id ? (saved || updatedPayload) : v));
        try {
          localStorage.setItem(STORAGE_KEYS.VEHICLES, JSON.stringify(next));
        } catch { }
        return next;
      });
    } catch (err) {
      showAlert(err?.message || "Failed to update vehicle gate exit.");
    }
  };

  const scopedVehicles = plantScope.isPlantRestricted
    ? filterRecordsByPlant(vehicles, (v) => v.plantLocation)
    : vehicles;

  const filtered = scopedVehicles.filter((v) => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      (v.vehicleNo || "").toLowerCase().includes(q) ||
      (v.driverName || "").toLowerCase().includes(q) ||
      (v.purpose || "").toLowerCase().includes(q);
    const matchType =
      filterType === "All" ||
      (filterType === "Inside" ? isVehicleInside(v.status) : v.status === "Exited");
    return matchSearch && matchType;
  });

  const insideCount = scopedVehicles.filter((v) => isVehicleInside(v.status)).length;

  return (
    <div className="vm-submodule-container">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Header */}
      <div className="vm-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Monitor feedstock trailers, CBG cascade carriers, visitor sedans, spark arrestor compliance, and parking bays.
        </p>
        {!isModalOpen && (
          <button onClick={handleOpenNewVehicle} className="vm-btn-primary text-xs" style={{ flexShrink: 0, marginLeft: "auto" }}>
            <Plus size={16} /> Register Vehicle Entry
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
                <Truck size={22} color="#7c3aed" />
                Register Vehicle Gate Entry
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Monitor feedstock trailers, CBG cascade carriers, visitor sedans, spark arrestor compliance, and parking bays.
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
              <ArrowLeft size={16} /> Back to Vehicle Management
            </button>
          </div>

          {/* Form Body */}
          <form key={formKey} autoComplete="off" onSubmit={handleCreateVehicle} style={{ padding: "28px" }}>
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
              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Vehicle Registration No *
                </label>
                <input
                  type="text"
                  maxLength={15}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: `1px solid ${formData.vehicleNo && !validateVehiclePlate(formData.vehicleNo, { required: true }).valid ? "#ef4444" : "#cbd5e1"}`,
                    fontSize: "13.5px",
                    backgroundColor: "#ffffff",
                    boxSizing: "border-box"
                  }}
                  value={formData.vehicleNo}
                  onChange={(e) => setFormData({ ...formData, vehicleNo: e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 15) })}
                  placeholder="e.g. TS 08 UB 7712"
                  required
                />
                {formData.vehicleNo && !validateVehiclePlate(formData.vehicleNo, { required: true }).valid && (
                  <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                    {validateVehiclePlate(formData.vehicleNo, { required: true }).message}
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Vehicle Category *
                </label>
                <select
                  required
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="">-- Select Vehicle Category --</option>
                  <option value="Heavy Commercial Tipper">Heavy Commercial Tipper</option>
                  <option value="CBG Cascade Transport Trailer">CBG Cascade Transport Trailer</option>
                  <option value="Maintenance Van / SUV">Maintenance Van / SUV</option>
                  <option value="Official Passenger Car">Official Passenger Car</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Driver Full Name *
                </label>
                <input
                  type="text"
                  maxLength={80}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: `1px solid ${formData.driverName && !validatePersonName(formData.driverName, { required: true, label: "Driver Full Name" }).valid ? "#ef4444" : "#cbd5e1"}`,
                    fontSize: "13.5px",
                    backgroundColor: "#ffffff",
                    boxSizing: "border-box"
                  }}
                  value={formData.driverName}
                  onChange={(e) => setFormData({ ...formData, driverName: e.target.value.replace(/[^A-Za-z .'-]/g, "") })}
                  placeholder="e.g. Ramesh Kumar"
                  required
                />
                {formData.driverName && !validatePersonName(formData.driverName, { required: true, label: "Driver Full Name" }).valid && (
                  <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                    {validatePersonName(formData.driverName, { required: true, label: "Driver Full Name" }).message}
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Driver License Number <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={22}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: `1px solid ${formData.licenseNo && !validateDrivingLicense(formData.licenseNo, { required: true }).valid ? "#ef4444" : "#cbd5e1"}`,
                    fontSize: "13.5px",
                    backgroundColor: "#ffffff",
                    boxSizing: "border-box"
                  }}
                  value={formData.licenseNo}
                  onChange={(e) => setFormData({ ...formData, licenseNo: e.target.value.toUpperCase().replace(/[^A-Z0-9 :-]/g, "").slice(0, 22) })}
                  placeholder="e.g. DL: TS092015099812"
                />
                {formData.licenseNo && !validateDrivingLicense(formData.licenseNo, { required: true }).valid && (
                  <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                    {validateDrivingLicense(formData.licenseNo, { required: true }).message}
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Driver Phone
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  placeholder="10-digit mobile (6-9)"
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Consignment Weight
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.consignmentWeight}
                  onChange={(e) => setFormData({ ...formData, consignmentWeight: e.target.value })}
                  placeholder="e.g. 12 MT Biomass"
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

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Assigned Parking Bay
                </label>
                <input
                  type="text"
                  maxLength={50}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: `1px solid ${formData.parkingBay && !/^[A-Za-z0-9][A-Za-z0-9\s\-()/]{1,49}$/.test(formData.parkingBay.trim()) ? "#ef4444" : "#cbd5e1"}`,
                    fontSize: "13.5px",
                    backgroundColor: "#ffffff",
                    boxSizing: "border-box"
                  }}
                  value={formData.parkingBay}
                  onChange={(e) => setFormData({ ...formData, parkingBay: e.target.value.replace(/[^A-Za-z0-9\s\-()/]/g, "").slice(0, 50) })}
                  placeholder="e.g. Bay-4 (Feedstock Yard)"
                />
                {formData.parkingBay && !/^[A-Za-z0-9][A-Za-z0-9\s\-()/]{1,49}$/.test(formData.parkingBay.trim()) && (
                  <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                    Assigned Parking Bay must be 2 to 50 valid alphanumeric characters.
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Weighbridge Gross Slip No
                </label>
                <input
                  type="text"
                  maxLength={15}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: `1px solid ${formData.weighbridgeSlipNo && !validateWeighbridgeSlip(formData.weighbridgeSlipNo, { required: false }).valid ? "#ef4444" : "#cbd5e1"}`,
                    fontSize: "13.5px",
                    backgroundColor: "#ffffff",
                    boxSizing: "border-box"
                  }}
                  value={formData.weighbridgeSlipNo}
                  onChange={(e) => setFormData({ ...formData, weighbridgeSlipNo: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 15) })}
                  placeholder="e.g. WB-2026-10492"
                />
                {formData.weighbridgeSlipNo && !validateWeighbridgeSlip(formData.weighbridgeSlipNo, { required: false }).valid && (
                  <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                    {validateWeighbridgeSlip(formData.weighbridgeSlipNo, { required: false }).message}
                  </span>
                )}
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Purpose of Vehicle Movement
                </label>
                <input
                  type="text"
                  maxLength={150}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: `1px solid ${formData.purpose && (!/[A-Za-z]/.test(formData.purpose) || formData.purpose.trim().length < 3) ? "#ef4444" : "#cbd5e1"}`,
                    fontSize: "13.5px",
                    backgroundColor: "#ffffff",
                    boxSizing: "border-box"
                  }}
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="e.g. Biomass Pressmud Delivery / Gas Bottle Dispatch"
                />
                {formData.purpose && (!/[A-Za-z]/.test(formData.purpose) || formData.purpose.trim().length < 3) && (
                  <span style={{ display: "block", marginTop: "4px", fontSize: "11.5px", color: "#dc2626", fontWeight: "500" }}>
                    Purpose must be a valid description (at least 3 characters with letters).
                  </span>
                )}
              </div>
            </div>

            {/* Spark Arrestor Verification */}
            <div style={{
              padding: "16px 20px",
              backgroundColor: "#f5f3ff",
              border: "1px solid #ddd6fe",
              borderRadius: "10px",
              marginBottom: "24px"
            }}>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13.5px", fontWeight: "600", color: "#5b21b6" }}>
                <input
                  type="checkbox"
                  checked={formData.sparkArrestorVerified}
                  onChange={(e) => setFormData({ ...formData, sparkArrestorVerified: e.target.checked })}
                />
                <span>Exhaust Spark Arrestor Device physically inspected and certified for explosive ATEX zone</span>
              </label>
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
                  backgroundColor: isSaving ? "#a78bfa" : "#7c3aed",
                  color: "#ffffff",
                  fontWeight: "600",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  fontSize: "13.5px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 2px 6px rgba(124, 58, 237, 0.3)"
                }}
              >
                <Save size={16} />
                {isSaving ? "Saving..." : "Authorize Vehicle Entry"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="vm-kpi-grid">
            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#f3e8ff", color: "#7c3aed" }}>
                <Car size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Vehicles Inside Plant</h3>
                <span className="vm-kpi-value text-purple-700">{insideCount}</span>
              </div>
            </div>

            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#d1fae5", color: "#059669" }}>
                <ShieldCheck size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Spark Arrestor Tested</h3>
                <span className="vm-kpi-value text-emerald-600">
                  {scopedVehicles.length > 0
                    ? `${Math.round((scopedVehicles.filter((v) => v.sparkArrestorVerified).length / scopedVehicles.length) * 100)}%`
                    : "--"}
                </span>
              </div>
            </div>

            <div className="vm-kpi-card">
              <div className="vm-kpi-icon" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
                <Truck size={22} />
              </div>
              <div className="vm-kpi-info">
                <h3>Total Vehicle Movements</h3>
                <span className="vm-kpi-value">{scopedVehicles.length}</span>
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="vm-controls-card mb-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <input
                type="text"
                placeholder="Search vehicle registration number, driver, or purpose..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="vm-input-text flex-1"
                style={{ maxWidth: "380px" }}
              />
              <div className="d-flex gap-2">
                {["All", "Inside", "Exited"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilterType(tab)}
                    className={`vm-filter-pill ${filterType === tab ? "active" : ""}`}
                  >
                    {tab === "Inside" ? `Inside (${insideCount})` : tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="vm-table-card">
            <div className="vm-table-responsive">
              <table className="vm-data-table">
                <thead>
                  <tr>
                    <th>Vehicle Registration No</th>
                    <th>Type & Category</th>
                    <th>Driver & License</th>
                    <th>Purpose & Cargo</th>
                    <th>Bay & Weighbridge</th>
                    <th>Spark Arrestor</th>
                    <th>Timings</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="text-center py-6 text-slate-500">
                        <div className="d-flex flex-column align-items-center justify-content-center py-4">
                          <Truck size={36} className="text-slate-300 mb-2" />
                          <div className="font-semibold text-slate-700">No vehicles currently registered or inside plant</div>
                          <p className="text-xs text-slate-400 mt-1 mb-0">Click "Register Vehicle Entry" above to log a vehicle.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <span className="font-mono font-bold text-slate-900 text-sm">{v.vehicleNo}</span>
                        </td>
                        <td>
                          <span className="text-xs font-semibold text-slate-700">{v.type}</span>
                        </td>
                        <td>
                          <div className="text-xs font-bold text-slate-800">{v.driverName}</div>
                          <div className="text-xs text-slate-500 font-mono">{v.licenseNo}</div>
                        </td>
                        <td>
                          <div className="text-xs font-medium text-slate-900">{v.purpose}</div>
                          <div className="text-xs text-slate-500">{v.consignmentWeight}</div>
                        </td>
                        <td>
                          <div className="text-xs font-semibold text-indigo-700">{v.parkingBay}</div>
                          <div className="text-xs text-slate-400 font-mono">{v.weighbridgeSlipNo || "N/A"}</div>
                        </td>
                        <td>
                          {v.sparkArrestorVerified ? (
                            <span className="vm-status-badge badge-cleared">
                              <CheckCircle2 size={11} /> Fitted & Passed
                            </span>
                          ) : (
                            <span className="vm-status-badge badge-danger">
                              <AlertTriangle size={11} /> Missing
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="text-xs font-mono">
                            In: <span className="font-semibold text-slate-800">{v.gateInTime}</span>
                          </div>
                          {v.gateOutTime && (
                            <div className="text-xs font-mono text-slate-500">
                              Out: <span className="font-semibold text-emerald-700">{v.gateOutTime}</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`vm-status-badge ${isVehicleInside(v.status) ? "badge-active" : "badge-closed"
                              }`}
                          >
                            {v.status === "Inside" ? "Inside Plant" : v.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <TableActionMenu
                            actions={[
                                {
                                  label: "View",
                                  icon: Eye,
                                  color: "#0ea5e9",
                                  onClick: () => setViewRecord(v)
                                },
                              {
                                label: "Mark Gate Out",
                                icon: LogOut,
                                color: "#d97706",
                                hidden: !isVehicleInside(v.status),
                                onClick: () => handleMarkExit(v)
                              }
                            ]}
                          />
                        </td>
                      </tr>
                    )))}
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

export default VehicleManagement;

