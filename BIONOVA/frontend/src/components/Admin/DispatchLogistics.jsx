import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../Sidebar.jsx";
import Header from "../Header.jsx";
import { formatIndianVehiclePlate, isValidIndianVehiclePlate } from "../../utils/validation";
import {
  Truck,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building,
  Scale,
  MapPin,
  Thermometer,
  Compass,
  User,
  Phone,
  FileText,
  Printer,
  X,
  Save,
  Radio,
  Navigation,
  Lock,
  TrendingUp,
  RotateCcw
} from "lucide-react";
import DispatchLogisticsDashboard from "./supplychain/DispatchLogisticsDashboard.jsx";
import TableActionMenu from "../TableActionMenu.jsx";
import "../../styles/SupplyChainOperations.css";
import { getScreenPermission } from "../../utils/permissions";
import {
  getVehicleTripSheets,
  saveVehicleTripSheet,
  deleteVehicleTripSheet,
  getDrivers,
  saveDriver,
  deleteDriver,
  getLogisticsWeighbridgeSlips,
  saveLogisticsWeighbridgeSlip,
  deleteLogisticsWeighbridgeSlip,
  getTransitTemperatureLogs,
  saveTransitTemperatureLog,
  deleteTransitTemperatureLog,
  getDispatchRoutes,
  saveDispatchRoute,
  deleteDispatchRoute
} from "../../utils/supplyChainApi";
import {
  fetchActivePlants,
  getUserPlantScope,
  isPlantMatch
} from "../../utils/plantContext";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const DispatchLogistics = ({ onLogout, userRole }) => {
  const screenPerm = getScreenPermission("FLEET_DISPATCH");
  const { tab } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(tab || "dashboard");
  const [plants, setPlants] = useState([]);
  const [lands, setLands] = useState([]);
  const plantScope = getUserPlantScope();

  // Data states
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [weighbridgeSlips, setWeighbridgeSlips] = useState([]);
  const [tempLogs, setTempLogs] = useState([]);
  const [routes, setRoutes] = useState([]);

  const [routeForm, setRouteForm] = useState({
    corridorName: "",
    corridorCategory: "",
    origin: "",
    destination: "",
    distanceKm: 120,
    estTransitTime: "3h 00m",
    highwayRoute: "NH 163",
    assignedVehicle: "TS 08 UB 7712",
    driverName: "",
    speedKmh: 50,
    etaRemaining: "1h 30m remaining",
    transitProgressPercent: 50,
    status: ""
  });

  useEffect(() => {
    try {
      localStorage.setItem("bionova_dispatch_routes", JSON.stringify(routes));
    } catch (e) {}
  }, [routes]);

  // Filter / Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Form View States (Full Page Form)
  const [formMode, setFormMode] = useState(null); // 'create_trip' | 'create_driver' | 'create_weighbridge' | 'create_temp' | 'create_route' | null
  const [editingItem, setEditingItem] = useState(null);
  const [viewingSlip, setViewingSlip] = useState(null);

  // Form States
  const [tripForm, setTripForm] = useState({
    tripNumber: "",
    origin: "",
    destination: "",
    assignedVehicle: "TS 08 UB 7712 (10-Wheeler Tipper)",
    assignedDriver: "",
    cargoCategory: "",
    dispatchQtyMT: 25.5,
    dispatchDateTime: new Date().toISOString().slice(0, 16),
    status: "Dispatched / En Route"
  });

  const [driverForm, setDriverForm] = useState({
    name: "",
    phone: "",
    licenseNumber: "",
    licenseExpiry: "",
    hazmatCertified: true,
    assignedVehicle: "TS 08 UB 7712",
    dutyStatus: ""
  });

  const [wbForm, setWbForm] = useState({
    slipNumber: "",
    tripNumber: "",
    vehicleNo: "",
    inboundGrossMT: 36.8,
    outboundTareMT: 11.2,
    netWeightMT: 25.6,
    expectedQtyMT: 25.5,
    operatorName: "Ramesh Goud",
    scaleTimestamp: new Date().toISOString().replace("T", " ").slice(0, 19),
    status: "Verified & Stamped"
  });

  const [tempForm, setTempForm] = useState({
    sensorTag: "",
    tripNumber: "",
    cargoType: "Silage Feedstock Substrate",
    currentTempC: 18.4,
    minThresholdC: 12.0,
    maxThresholdC: 28.0,
    ambientTempC: 32.5,
    logTimestamp: new Date().toISOString().slice(0, 16),
    status: "Optimal"
  });

  // Load Initial Data
  useEffect(() => {
    loadAllData();
    fetchPlantsAndLands();
    const handlePlantsUpdated = () => fetchPlantsAndLands();
    window.addEventListener("plantsUpdated", handlePlantsUpdated);
    return () => window.removeEventListener("plantsUpdated", handlePlantsUpdated);
  }, []);

  useEffect(() => {
    if (!tab) {
      setActiveTab("dashboard");
      setFormMode(null);
      setViewingSlip(null);
    } else if (["dashboard", "trips", "drivers", "weighbridge", "routes", "temperature"].includes(tab)) {
      setActiveTab(tab);
      setFormMode(null);
      setViewingSlip(null);
    }
  }, [tab]);

  const fetchPlantsAndLands = async () => {
    try {
      const headers = { "Authorization": `Bearer ${sessionStorage.getItem("authToken") || ""}` };
      const [pData, lRes] = await Promise.all([
        fetchActivePlants().catch(() => []),
        fetch(`${apiBaseUrl}/api/lands`, { headers }).catch(() => null)
      ]);
      if (Array.isArray(pData)) {
        setPlants(pData);
      }
      if (lRes?.ok) {
        const lData = await lRes.json();
        setLands(lData || []);
      }
    } catch (e) {}
  };

  const loadAllData = async () => {
    const [trps, drvs, wbs, temps, rts] = await Promise.all([
      getVehicleTripSheets(),
      getDrivers(),
      getLogisticsWeighbridgeSlips(),
      getTransitTemperatureLogs(),
      getDispatchRoutes()
    ]);
    setTrips(trps);
    setDrivers(drvs);
    setWeighbridgeSlips(wbs);
    setTempLogs(temps);
    setRoutes(Array.isArray(rts) ? rts : []);
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setFormMode(null);
    setEditingItem(null);
    setViewingSlip(null);
    setSearchQuery("");
    setStatusFilter("All");
    navigate(`/dispatch-logistics/${newTab}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Trip Operations ---
  const handleOpenCreateTrip = () => {
    const nextSeq = String(trips.length + 1).padStart(4, "0");
    const defaultOrigin = lands[0] ? `${lands[0].landName || "Farm Lot A"} (${lands[0].district || "Warangal"})` : "Warangal Napier Feedstock Farm Hub (Lot 1)";
    const defaultDest = plants[0]?.pltNm || plants[0]?.plantNm || "20 TPD CBG Plant";

    setTripForm({
      tripNumber: `TRP-2026-${nextSeq}`,
      origin: "",
      destination: "",
      assignedVehicle: "",
      assignedDriver: "",
      cargoCategory: "",
      dispatchQtyMT: "",
      dispatchDateTime: new Date().toISOString().slice(0, 16),
      status: "Dispatched / En Route"
    });
    setEditingItem(null);
    setFormMode("create_trip");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveTrip = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    if (!isValidIndianVehiclePlate(tripForm.assignedVehicle)) {
      alert("Please enter a valid Indian Vehicle Registration Number (e.g., TS 08 UB 7712, AP 09 AB 1234, 22 BH 1234 AA).");
      return;
    }
    if (!tripForm.assignedDriver) {
      alert("Please select Commercial Driver Allocated.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        ...tripForm,
        plantLocation: plantScope.userPltNm || tripForm.destination || plants[0]?.pltNm || "",
        id: editingItem ? editingItem.id : undefined
      };
      await saveVehicleTripSheet(payload);
      await loadAllData();
      setFormMode(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSaving(false);
    }
  };

  // --- Driver Operations ---
  const handleOpenCreateDriver = () => {
    setDriverForm({
      name: "",
      phone: "",
      licenseNumber: "",
      licenseExpiry: new Date(Date.now() + 365 * 86400000 * 2).toISOString().split("T")[0],
      hazmatCertified: true,
      assignedVehicle: "",
      dutyStatus: ""
    });
    setEditingItem(null);
    setFormMode("create_driver");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const formatIndianHcvLicense = (value) => {
    const raw = String(value || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    let state = "", rto = "", year = "", serial = "", idx = 0;
    while (idx < raw.length && state.length < 2) {
      if (/[A-Z]/.test(raw[idx])) state += raw[idx];
      idx++;
    }
    while (idx < raw.length && rto.length < 2) {
      if (/[0-9]/.test(raw[idx])) rto += raw[idx];
      idx++;
    }
    while (idx < raw.length && year.length < 4) {
      if (/[0-9]/.test(raw[idx])) year += raw[idx];
      idx++;
    }
    while (idx < raw.length && serial.length < 7) {
      if (/[0-9]/.test(raw[idx])) serial += raw[idx];
      idx++;
    }
    return [state + rto, year, serial].filter(Boolean).join("-");
  };

  const handleSaveDriver = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test((driverForm.phone || "").trim())) {
      alert("Please enter a valid 10-digit Indian mobile number starting with 6-9.");
      return;
    }
    if (!/^[A-Z]{2}\d{2}[-\s]?(19|20)\d{2}[-\s]?\d{6,7}$/.test((driverForm.licenseNumber || "").trim().toUpperCase())) {
      alert("Please enter a valid Indian HCV Driving License # (e.g. TS09-2015-0048123).");
      return;
    }
    const payload = {
      ...driverForm,
      plantLocation: plantScope.userPltNm || plants[0]?.pltNm || "",
      id: editingItem ? editingItem.id : undefined
    };
    await saveDriver(payload);
    await loadAllData();
    setFormMode(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Weighbridge Slip Operations ---
  const handleOpenCreateWeighbridge = () => {
    const nextSeq = String(weighbridgeSlips.length + 1).padStart(4, "0");
    setWbForm({
      slipNumber: `WBS-2026-${nextSeq}`,
      tripNumber: "",
      vehicleNo: "",
      inboundGrossMT: "",
      outboundTareMT: "",
      netWeightMT: "",
      expectedQtyMT: "",
      operatorName: "",
      scaleTimestamp: new Date().toISOString().replace("T", " ").slice(0, 19),
      status: "Verified & Stamped"
    });
    setEditingItem(null);
    setFormMode("create_weighbridge");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveWeighbridge = async (e) => {
    e.preventDefault();
    const gross = Number(wbForm.inboundGrossMT);
    const tare = Number(wbForm.outboundTareMT);
    if (!Number.isFinite(gross) || gross <= 0) {
      alert("Inbound Gross Weight (MT) must be greater than 0.");
      return;
    }
    if (!Number.isFinite(tare) || tare <= 0) {
      alert("Outbound Empty Tare Weight (MT) must be greater than 0.");
      return;
    }
    if (gross <= tare) {
      alert("Inbound Gross Weight must be greater than Outbound Empty Tare Weight (Net Weight = Gross - Tare).");
      return;
    }
    const net = gross - tare;
    const payload = {
      ...wbForm,
      netWeightMT: Number(net.toFixed(2)),
      plantLocation: plantScope.userPltNm || plants[0]?.pltNm || "",
      id: editingItem ? editingItem.id : undefined
    };
    await saveLogisticsWeighbridgeSlip(payload);
    await loadAllData();
    setFormMode(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Temp Log Operations ---
  const handleOpenCreateTemp = () => {
    const nextSeq = String(tempLogs.length + 1).padStart(3, "0");
    setTempForm({
      sensorTag: `SNS-TMP-${nextSeq}`,
      tripNumber: "",
      cargoType: "",
      currentTempC: "",
      minThresholdC: "",
      maxThresholdC: "",
      ambientTempC: "",
      logTimestamp: new Date().toISOString().slice(0, 16),
      status: "Optimal"
    });
    setEditingItem(null);
    setFormMode("create_temp");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveTemp = async (e) => {
    e.preventDefault();
    const cur = Number(tempForm.currentTempC);
    const max = Number(tempForm.maxThresholdC);
    const status = cur > max ? "Critical Thermal Excursion!" : cur > max - 2 ? "Warning: Rising" : "Optimal";

    const payload = {
      ...tempForm,
      status,
      plantLocation: plantScope.userPltNm || plants[0]?.pltNm || "",
      id: editingItem ? editingItem.id : undefined
    };
    await saveTransitTemperatureLog(payload);
    await loadAllData();
    setFormMode(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Route / Corridor Operations ---
  const handleOpenCreateRoute = () => {
    setRouteForm({
      corridorName: "",
      corridorCategory: "",
      origin: "",
      destination: plantScope.isPlantRestricted && plantScope.userPltNm ? plantScope.userPltNm : "",
      distanceKm: "",
      estTransitTime: "",
      highwayRoute: "",
      assignedVehicle: "",
      driverName: "",
      speedKmh: "",
      etaRemaining: "",
      transitProgressPercent: "",
      status: ""
    });
    setEditingItem(null);
    setFormMode("create_route");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenEditRoute = (route) => {
    setRouteForm({
      corridorName: route.corridorName || "",
      corridorCategory: route.corridorCategory || "Agri Substrate",
      origin: route.origin || "",
      destination: route.destination || "",
      distanceKm: route.distanceKm ?? "",
      estTransitTime: route.estTransitTime || "",
      highwayRoute: route.highwayRoute || "",
      assignedVehicle: route.assignedVehicle || "",
      driverName: route.driverName || "",
      speedKmh: route.speedKmh ?? "",
      etaRemaining: route.etaRemaining || "",
      transitProgressPercent: route.transitProgressPercent ?? 0,
      status: route.status || "LIVE TRANSIT"
    });
    setEditingItem(route);
    setFormMode("create_route");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    const badgeColor =
      routeForm.corridorCategory === "CBG Mother Cascade"
        ? "badge-green"
        : routeForm.corridorCategory === "Organic Bio-Fertilizer"
        ? "badge-amber"
        : "badge-blue";

    const payload = {
      ...routeForm,
      distanceKm: Number(routeForm.distanceKm) || 0,
      speedKmh: Number(routeForm.speedKmh) || 0,
      transitProgressPercent: parseInt(routeForm.transitProgressPercent, 10) || 0,
      badgeColor,
      plantLocation: plantScope.userPltNm || routeForm.destination || plants[0]?.pltNm || "",
      id: editingItem ? editingItem.id : undefined
    };

    await saveDispatchRoute(payload);
    await loadAllData();
    setFormMode(null);
    setEditingItem(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteRoute = async (id) => {
    if (window.confirm("Are you sure you want to delete this route corridor?")) {
      await deleteDispatchRoute(id);
      await loadAllData();
    }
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

  const activePlant = plantScope.userPltNm || plants[0]?.pltNm || plants[0]?.plantNm || "";
  const scopedTrips = plantScope.isPlantRestricted && activePlant
    ? trips.filter(t => (!t.plantLocation && !t.destination) || isPlantMatch(t.plantLocation || t.destination, activePlant))
    : trips;
  const scopedDrivers = plantScope.isPlantRestricted && activePlant
    ? drivers.filter(d => !d.plantLocation || isPlantMatch(d.plantLocation, activePlant))
    : drivers;
  const scopedWeighbridgeSlips = plantScope.isPlantRestricted && activePlant
    ? weighbridgeSlips.filter(w => !w.plantLocation || isPlantMatch(w.plantLocation, activePlant))
    : weighbridgeSlips;
  const scopedTempLogs = plantScope.isPlantRestricted && activePlant
    ? tempLogs.filter(t => !t.plantLocation || isPlantMatch(t.plantLocation, activePlant))
    : tempLogs;
  const scopedRoutes = plantScope.isPlantRestricted && activePlant
    ? routes.filter(r => (!r.plantLocation && !r.destination) || isPlantMatch(r.plantLocation || r.destination, activePlant))
    : routes;

  // KPI Computations
  const activeTripsCount = scopedTrips.filter(t => t.status?.includes("En Route") || t.status?.includes("Dispatched")).length;
  const totalWeightDispatched = scopedTrips.reduce((acc, t) => acc + Number(t.dispatchQtyMT || 0), 0);
  const availableDriversCount = scopedDrivers.filter(d => d.dutyStatus === "Available").length;
  const tempAlertsCount = scopedTempLogs.filter(t => t.status?.includes("Critical") || t.status?.includes("Warning")).length;

  if (!screenPerm.canView) {
    return (
      <div className="sco-container">
        <Sidebar onLogout={onLogout} />
        <div className="sco-main" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <Header title="Fleet & Dispatch Logistics" onLogout={onLogout} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px", textAlign: "center" }}>
            <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "#fee2e2", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px" }}>
              <Lock size={36} color="#dc2626" />
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: "700", color: "#1e293b", marginBottom: "8px" }}>Access Restricted</h2>
            <p style={{ fontSize: "14px", color: "#64748b", maxWidth: "420px", margin: "0 auto" }}>
              You do not have view permissions for the Fleet & Dispatch Logistics module. Please contact your system administrator.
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
            dashboard: "Dispatch Logistics Dashboard",
            trips: "Vehicle Trip Sheets",
            drivers: "Driver Roster & Allocation",
            weighbridge: "Weighbridge Slip Logs",
            routes: "Route Tracking & Transit Telemetry",
            temperature: "Perishables & Cold Chain Temp"
          }[activeTab] || "Fleet & Dispatch Logistics"}
          onLogout={onLogout}
        />

        <div className="sco-content">
          {/* Header Row: Tagline on Left, Buttons on Right Edge */}
          <div className="sco-header-row">
            <p className="sco-tagline">
              Bridge crop yields from agricultural farm lots to processing plants and customer distribution hubs through synchronized trip sheets, driver allocation, weighbridge reconciliation, and perishable cold-chain telematics.
            </p>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
              {activeTab === "trips" && (
                <button onClick={handleOpenCreateTrip} className="sco-btn-primary">
                  <Plus size={16} /> Generate Trip Sheet
                </button>
              )}
              {activeTab === "drivers" && (
                <button onClick={handleOpenCreateDriver} className="sco-btn-primary">
                  <Plus size={16} /> Register Driver
                </button>
              )}
              {activeTab === "weighbridge" && (
                <button onClick={handleOpenCreateWeighbridge} className="sco-btn-primary">
                  <Plus size={16} /> Record Weighbridge Slip
                </button>
              )}
              {activeTab === "temperature" && (
                <button onClick={handleOpenCreateTemp} className="sco-btn-primary">
                  <Plus size={16} /> Log Temperature Sensor
                </button>
              )}
              {activeTab === "routes" && (
                <button onClick={handleOpenCreateRoute} className="sco-btn-primary">
                  <Plus size={16} /> Add Route / Corridor
                </button>
              )}
            </div>
          </div>

          {/* KPI Summary Cards (shown on Dashboard only; removed from individual pages) */}
          {activeTab === "dashboard" && (
          <div className="sco-kpi-grid">
            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>
                <Truck size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{activeTripsCount}</span>
                <span className="sco-kpi-label">Active In-Transit Trips</span>
              </div>
            </div>

            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#f0fdf4", color: "#16a34a" }}>
                <Scale size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{totalWeightDispatched.toFixed(1)} MT</span>
                <span className="sco-kpi-label">Total Weight Dispatched</span>
              </div>
            </div>

            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                <User size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{availableDriversCount}</span>
                <span className="sco-kpi-label">Drivers Available in Yard</span>
              </div>
            </div>

            <div className="sco-kpi-card">
              <div className="sco-kpi-icon" style={{ backgroundColor: "#fee2e2", color: "#dc2626" }}>
                <Thermometer size={24} />
              </div>
              <div className="sco-kpi-info">
                <span className="sco-kpi-val">{tempAlertsCount}</span>
                <span className="sco-kpi-label">Cold Chain Excursions</span>
              </div>
            </div>
          </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FULL PAGE FORM: CREATE TRIP SHEET                              */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_trip" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>Create Vehicle Dispatch Trip Sheet</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSaveTrip}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>Trip Sheet # <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={tripForm.tripNumber}
                      onChange={(e) => setTripForm({ ...tripForm, tripNumber: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Origin (Farm Lot from LandMaster) <span className="required">*</span></label>
                    <select
                      required
                      value={tripForm.origin}
                      onChange={(e) => setTripForm({ ...tripForm, origin: e.target.value })}
                    >
                      <option value="">-- Choose Origin Farm Lot --</option>
                      {lands.map(l => (
                        <option key={l.landId || l.id} value={`${l.landName || l.surveyNo || "Lot"} (${l.district || "Farm Site"})`}>
                          {l.landName || l.surveyNo || "Agri Lot"} — {l.district || "Site"} ({l.totalAcres || l.acres || 50} Acres)
                        </option>
                      ))}
                      {!lands.length && (
                        <>
                          <option value="Warangal Napier Grass Hub (Lot A)">Warangal Napier Grass Hub (Lot A)</option>
                          <option value="Karimnagar Energy Maize Parcel (Lot B)">Karimnagar Energy Maize Parcel (Lot B)</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Destination (Processing Plant / Hub) <span className="required">*</span></label>
                    <select
                      required
                      value={tripForm.destination}
                      onChange={(e) => setTripForm({ ...tripForm, destination: e.target.value })}
                    >
                      <option value="">-- Choose Destination --</option>
                      {plants.map(p => {
                        const name = p.pltNm || p.plantNm || p.name;
                        const id = p.pltId || p.plantId || p.id;
                        return (
                          <option key={id} value={name}>
                            {name} ({p.dist || p.location || "CBG Plant"})
                          </option>
                        );
                      })}
                      {!plants.length && (
                        <>
                          <option value="20 TPD CBG Plant">20 TPD CBG Plant</option>
                          <option value="CBG Plant">CBG Plant</option>
                          <option value="Atirath CBG">Atirath CBG</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Assigned Transport Vehicle <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      maxLength={14}
                      value={tripForm.assignedVehicle}
                      onChange={(e) => setTripForm({ ...tripForm, assignedVehicle: formatIndianVehiclePlate(e.target.value) })}
                      placeholder="e.g. TS 08 UB 7712"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Commercial Driver Allocated <span className="required">*</span></label>
                    <select
                      required
                      value={tripForm.assignedDriver}
                      onChange={(e) => setTripForm({ ...tripForm, assignedDriver: e.target.value })}
                    >
                      <option value="">-- Select Commercial Driver --</option>
                      {drivers.map(d => <option key={d.id} value={d.name}>{d.name} ({d.dutyStatus})</option>)}
                      {!drivers.length && <option value="Nagaraju Rao">Nagaraju Rao (Available)</option>}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Cargo Classification</label>
                    <select
                      value={tripForm.cargoCategory}
                      onChange={(e) => setTripForm({ ...tripForm, cargoCategory: e.target.value })}
                    >
                      <option value="">-- Select Cargo Classification --</option>
                      <option value="Raw Agri Biomass / Napier Grass">Raw Agri Biomass / Napier Grass</option>
                      <option value="Press Mud / Poultry Litter Substrate">Press Mud / Poultry Litter Substrate</option>
                      <option value="Compressed Bio-Gas (CBG) Cascades">Compressed Bio-Gas (CBG) Cascades</option>
                      <option value="Fermented Organic Manure (FOM) Bulk">Fermented Organic Manure (FOM) Bulk</option>
                      <option value="Liquid Bio-Fertilizer Tanker (LFOM)">Liquid Bio-Fertilizer Tanker (LFOM)</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Dispatched Quantity (MT) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={tripForm.dispatchQtyMT}
                      onChange={(e) => setTripForm({ ...tripForm, dispatchQtyMT: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Dispatch Departure Timestamp</label>
                    <input
                      type="datetime-local"
                      value={tripForm.dispatchDateTime}
                      onChange={(e) => setTripForm({ ...tripForm, dispatchDateTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSaving} className="sco-btn-primary" style={isSaving ? { opacity: 0.65, cursor: "not-allowed" } : {}}>
                    <Save size={16} /> {isSaving ? "Dispatching..." : "Dispatch Vehicle & Issue Trip Sheet"}
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FORM MODAL: REGISTER DRIVER                                    */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_driver" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>Register Commercial Fleet Driver</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSaveDriver}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>Driver Full Name <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={driverForm.name}
                      onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                      placeholder="e.g. Ramesh Naidu"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Contact Phone Number <span className="required">*</span></label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={driverForm.phone}
                      onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value.replace(/\D/g, "").replace(/^[0-5]+/, "").slice(0, 10) })}
                      placeholder="e.g. 9848012345"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Heavy Commercial Vehicle (HCV) License # <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      maxLength={17}
                      value={driverForm.licenseNumber}
                      onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: formatIndianHcvLicense(e.target.value) })}
                      placeholder="e.g. TS09-2015-0048123"
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>License Validity Expiry</label>
                    <input
                      type="date"
                      value={driverForm.licenseExpiry}
                      onChange={(e) => setDriverForm({ ...driverForm, licenseExpiry: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Default Assigned Vehicle</label>
                    <input
                      type="text"
                      value={driverForm.assignedVehicle}
                      onChange={(e) => setDriverForm({ ...driverForm, assignedVehicle: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Duty Status</label>
                    <select
                      value={driverForm.dutyStatus}
                      onChange={(e) => setDriverForm({ ...driverForm, dutyStatus: e.target.value })}
                    >
                      <option value="">-- Select Duty Status --</option>
                      <option value="Available">Available in Fleet Yard</option>
                      <option value="On Active Trip">On Active Trip</option>
                      <option value="Resting / Off-Duty">Resting / Off-Duty</option>
                    </select>
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> Save Driver Record
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FORM MODAL: RECORD WEIGHBRIDGE SLIP                            */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_weighbridge" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>Record Plant Gate Weighbridge Slip</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSaveWeighbridge}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>Weighbridge Slip # <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={wbForm.slipNumber}
                      onChange={(e) => setWbForm({ ...wbForm, slipNumber: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Linked Trip Sheet # <span className="required">*</span></label>
                    <select
                      required
                      value={wbForm.tripNumber}
                      onChange={(e) => setWbForm({ ...wbForm, tripNumber: e.target.value })}
                    >
                      <option value="">-- Select Linked Trip Sheet --</option>
                      {trips.map(t => <option key={t.id} value={t.tripNumber}>{t.tripNumber} ({t.origin})</option>)}
                      {!trips.length && <option value="TRP-2026-0001">TRP-2026-0001</option>}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Vehicle Registration Number</label>
                    <input
                      type="text"
                      required
                      value={wbForm.vehicleNo}
                      onChange={(e) => setWbForm({ ...wbForm, vehicleNo: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Inbound Gross Weight (MT) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      value={wbForm.inboundGrossMT}
                      onChange={(e) => setWbForm({ ...wbForm, inboundGrossMT: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Outbound Empty Tare Weight (MT) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      value={wbForm.outboundTareMT}
                      onChange={(e) => setWbForm({ ...wbForm, outboundTareMT: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Net Payload (Auto-Computed MT)</label>
                    <input
                      type="number"
                      disabled
                      value={Math.max(0, wbForm.inboundGrossMT - wbForm.outboundTareMT).toFixed(2)}
                      style={{ background: "#f1f5f9", fontWeight: "700" }}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Scale Weighbridge Operator</label>
                    <input
                      type="text"
                      value={wbForm.operatorName}
                      onChange={(e) => setWbForm({ ...wbForm, operatorName: e.target.value })}
                    />
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> Certify & Save Weighbridge Slip
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* FORM MODAL: LOG COLD CHAIN TEMPERATURE                         */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_temp" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>Record Transit Temperature Telematics</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSaveTemp}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>Sensor Tag ID <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={tempForm.sensorTag}
                      onChange={(e) => setTempForm({ ...tempForm, sensorTag: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Linked Trip Sheet <span className="required">*</span></label>
                    <select
                      required
                      value={tempForm.tripNumber}
                      onChange={(e) => setTempForm({ ...tempForm, tripNumber: e.target.value })}
                    >
                      <option value="">-- Select Linked Trip Sheet --</option>
                      {trips.map(t => <option key={t.id} value={t.tripNumber}>{t.tripNumber}</option>)}
                      {!trips.length && <option value="TRP-2026-0001">TRP-2026-0001</option>}
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Cargo Description <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      value={tempForm.cargoType}
                      onChange={(e) => setTempForm({ ...tempForm, cargoType: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Current Sensor Reading (°C) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={tempForm.currentTempC}
                      onChange={(e) => setTempForm({ ...tempForm, currentTempC: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Maximum Allowed Safe Temp (°C) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={tempForm.maxThresholdC}
                      onChange={(e) => setTempForm({ ...tempForm, maxThresholdC: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>External Ambient Temp (°C) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={tempForm.ambientTempC}
                      onChange={(e) => setTempForm({ ...tempForm, ambientTempC: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> Save Telemetry Record
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* FORM MODAL: CREATE ROUTE / DISPATCH CORRIDOR                  */}
          {/* ────────────────────────────────────────────────────────────── */}
          {formMode === "create_route" && (
            <div className="sco-form-modal-overlay" onClick={() => setFormMode(null)}>
              <div className="sco-form-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sco-form-card">
              <div className="sco-form-title">
                <span>{editingItem ? "Edit Dispatch Route Corridor" : "Create New Dispatch Route Corridor"}</span>
                <button onClick={() => setFormMode(null)} className="sco-btn-icon"><X size={18} /></button>
              </div>

              <form onSubmit={handleSaveRoute}>
                <div className="sco-form-grid">
                  <div className="sco-form-group">
                    <label>Corridor Name <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Corridor 3: Organic Fertilizer Corridor"
                      value={routeForm.corridorName}
                      onChange={(e) => setRouteForm({ ...routeForm, corridorName: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Corridor Category <span className="required">*</span></label>
                    <select
                      required
                      value={routeForm.corridorCategory}
                      onChange={(e) => setRouteForm({ ...routeForm, corridorCategory: e.target.value })}
                    >
                      <option value="">-- Select Corridor Category --</option>
                      <option value="Agri Substrate">Agri Substrate</option>
                      <option value="CBG Mother Cascade">CBG Mother Cascade</option>
                      <option value="Organic Bio-Fertilizer">Organic Bio-Fertilizer</option>
                      <option value="Plant Equipment & Spares">Plant Equipment & Spares</option>
                    </select>
                  </div>

                  <div className="sco-form-group">
                    <label>Origin Point <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Warangal Napier Farms / Lot A"
                      value={routeForm.origin}
                      onChange={(e) => setRouteForm({ ...routeForm, origin: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Destination Point <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Hyderabad East CBG / Retail Station"
                      value={routeForm.destination}
                      onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Distance (km) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      required
                      placeholder="e.g. 120"
                      value={routeForm.distanceKm}
                      onChange={(e) => setRouteForm({ ...routeForm, distanceKm: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Estimated Transit Time <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 2h 45m"
                      value={routeForm.estTransitTime}
                      onChange={(e) => setRouteForm({ ...routeForm, estTransitTime: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Highway / Transit Corridor Route <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. NH 163 / State Arterial Highway"
                      value={routeForm.highwayRoute}
                      onChange={(e) => setRouteForm({ ...routeForm, highwayRoute: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Assigned Vehicle Reg # <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. TS 08 UB 7712"
                      value={routeForm.assignedVehicle}
                      onChange={(e) => setRouteForm({ ...routeForm, assignedVehicle: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Assigned Driver <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Nagaraju Rao"
                      value={routeForm.driverName}
                      onChange={(e) => setRouteForm({ ...routeForm, driverName: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Transit Speed (km/h) <span className="required">*</span></label>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      required
                      placeholder="e.g. 52"
                      value={routeForm.speedKmh}
                      onChange={(e) => setRouteForm({ ...routeForm, speedKmh: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>ETA Remaining <span className="required">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 1h 15m remaining"
                      value={routeForm.etaRemaining}
                      onChange={(e) => setRouteForm({ ...routeForm, etaRemaining: e.target.value })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Transit Progress (%) <span className="required">*</span></label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      required
                      value={routeForm.transitProgressPercent}
                      onChange={(e) => setRouteForm({ ...routeForm, transitProgressPercent: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="sco-form-group">
                    <label>Telemetry Live Status <span className="required">*</span></label>
                    <select
                      required
                      value={routeForm.status}
                      onChange={(e) => setRouteForm({ ...routeForm, status: e.target.value })}
                    >
                      <option value="">-- Select Telemetry Status --</option>
                      <option value="LIVE TRANSIT">LIVE TRANSIT</option>
                      <option value="SCHEDULED">SCHEDULED</option>
                      <option value="IN DEPOT / LOADING">IN DEPOT / LOADING</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                </div>

                <div className="sco-form-actions">
                  <button type="button" onClick={() => setFormMode(null)} className="sco-btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="sco-btn-primary">
                    <Save size={16} /> {editingItem ? "Update Route Corridor" : "Create Route Corridor"}
                  </button>
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 0: DISPATCH LOGISTICS DASHBOARD                            */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <DispatchLogisticsDashboard
              trips={scopedTrips}
              drivers={scopedDrivers}
              weighbridgeSlips={scopedWeighbridgeSlips}
              tempLogs={scopedTempLogs}
              routes={scopedRoutes}
              onNavigateTab={handleTabChange}
              onOpenCreateTrip={handleOpenCreateTrip}
              onOpenCreateDriver={handleOpenCreateDriver}
              onOpenCreateWeighbridge={handleOpenCreateWeighbridge}
              onOpenCreateTemp={handleOpenCreateTemp}
            />
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 1: VEHICLE TRIP SHEETS TABLE                               */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "trips" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <Truck size={18} className="text-blue-600" />
                  Farm-to-Plant Vehicle Trip Sheets
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button onClick={() => exportToCSV(scopedTrips, "Trip_Sheets")} className="sco-btn-secondary">
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                {scopedTrips.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><Truck size={40} /></div>
                    <h3>No Trip Sheets Dispatched</h3>
                    <p>Bridge agricultural farm lots and processing facilities by generating your first trip sheet.</p>
                    <button onClick={handleOpenCreateTrip} className="sco-btn-primary">
                      <Plus size={16} /> Generate Trip Sheet
                    </button>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Trip Sheet #</th>
                          <th>Origin Farm Lot</th>
                          <th>Destination Plant</th>
                          <th>Cargo Type</th>
                          <th>Vehicle & Driver</th>
                          <th>Qty (MT)</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedTrips.map((t) => (
                          <tr key={t.id}>
                            <td style={{ fontWeight: "700" }}>{t.tripNumber}</td>
                            <td>{t.origin}</td>
                            <td>{t.destination}</td>
                            <td>{t.cargoCategory}</td>
                            <td>
                              <div style={{ fontWeight: "600" }}>{t.assignedVehicle}</div>
                              <div style={{ fontSize: "12px", color: "#64748b" }}>{t.assignedDriver}</div>
                            </td>
                            <td style={{ fontWeight: "700" }}>{t.dispatchQtyMT} MT</td>
                            <td>
                              <span className={`sco-badge ${t.status?.includes("Completed") ? "badge-green" : "badge-blue"}`}>
                                {t.status}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <TableActionMenu
                                actions={[
                                  {
                                    label: "Delete Trip Sheet",
                                    icon: Trash2,
                                    danger: true,
                                    onClick: async () => {
                                      if (window.confirm(`Delete ${t.tripNumber}?`)) {
                                        await deleteVehicleTripSheet(t.id);
                                        await loadAllData();
                                      }
                                    }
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
          {/* TAB 2: DRIVER ALLOCATION & ROSTER TABLE                        */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "drivers" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <User size={18} className="text-emerald-600" />
                  Heavy Commercial Driver Roster & Allocation
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button onClick={() => exportToCSV(scopedDrivers, "Driver_Roster")} className="sco-btn-secondary">
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                {scopedDrivers.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><User size={40} /></div>
                    <h3>No Commercial Drivers Registered</h3>
                    <p>Maintain heavy vehicle driver licenses, hazmat certifications, and availability status.</p>
                    <button onClick={handleOpenCreateDriver} className="sco-btn-primary">
                      <Plus size={16} /> Register Driver
                    </button>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Driver Name</th>
                          <th>Phone Contact</th>
                          <th>HCV Commercial License</th>
                          <th>License Expiry</th>
                          <th>Hazmat Certified</th>
                          <th>Assigned Truck</th>
                          <th>Duty Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedDrivers.map((d) => (
                          <tr key={d.id}>
                            <td style={{ fontWeight: "700" }}>{d.name}</td>
                            <td>{d.phone}</td>
                            <td style={{ fontFamily: "monospace" }}>{d.licenseNumber}</td>
                            <td>{d.licenseExpiry}</td>
                            <td>
                              <span className={`sco-badge ${d.hazmatCertified ? "badge-green" : "badge-slate"}`}>
                                {d.hazmatCertified ? "Yes (CBG Hazmat)" : "Standard"}
                              </span>
                            </td>
                            <td>{d.assignedVehicle}</td>
                            <td>
                              <span className={`sco-badge ${d.dutyStatus === "Available" ? "badge-green" : d.dutyStatus === "On Active Trip" ? "badge-blue" : "badge-amber"}`}>
                                {d.dutyStatus}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <TableActionMenu
                                actions={[
                                  {
                                    label: "Delete Driver",
                                    icon: Trash2,
                                    danger: true,
                                    onClick: async () => {
                                      if (window.confirm(`Delete ${d.name}?`)) {
                                        await deleteDriver(d.id);
                                        await loadAllData();
                                      }
                                    }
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
          {/* TAB 3: WEIGHBRIDGE SLIP LOGS TABLE                             */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "weighbridge" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <Scale size={18} className="text-purple-600" />
                  Electronic Weighbridge Slip Logs
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button onClick={() => exportToCSV(scopedWeighbridgeSlips, "Weighbridge_Slips")} className="sco-btn-secondary">
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                {scopedWeighbridgeSlips.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><Scale size={40} /></div>
                    <h3>No Weighbridge Slips Recorded</h3>
                    <p>Reconcile gross, tare, and net tonnage for incoming feedstocks and outbound CBG.</p>
                    <button onClick={handleOpenCreateWeighbridge} className="sco-btn-primary">
                      <Plus size={16} /> Record Weighbridge Slip
                    </button>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Slip Number</th>
                          <th>Trip Ref #</th>
                          <th>Vehicle Reg No</th>
                          <th>Gross (MT)</th>
                          <th>Tare (MT)</th>
                          <th>Net Weight (MT)</th>
                          <th>Scale Timestamp</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedWeighbridgeSlips.map((w) => (
                          <tr key={w.id}>
                            <td style={{ fontWeight: "700" }}>{w.slipNumber}</td>
                            <td style={{ color: "#2563eb", fontWeight: "600" }}>{w.tripNumber}</td>
                            <td style={{ fontWeight: "600" }}>{w.vehicleNo}</td>
                            <td>{w.inboundGrossMT} MT</td>
                            <td>{w.outboundTareMT} MT</td>
                            <td style={{ fontWeight: "800", color: "#0f172a" }}>{w.netWeightMT} MT</td>
                            <td>{w.scaleTimestamp}</td>
                            <td><span className="sco-badge badge-green">{w.status}</span></td>
                            <td style={{ textAlign: "right" }}>
                              <TableActionMenu
                                actions={[
                                  {
                                    label: "Print Scale Slip",
                                    icon: Printer,
                                    onClick: () => setViewingSlip(w)
                                  },
                                  {
                                    label: "Delete Slip",
                                    icon: Trash2,
                                    danger: true,
                                    onClick: async () => {
                                      if (window.confirm(`Delete ${w.slipNumber}?`)) {
                                        await deleteLogisticsWeighbridgeSlip(w.id);
                                        await loadAllData();
                                      }
                                    }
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
          {/* TAB 4: ROUTE TRACKING & TRANSIT TELEMETRY                      */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "routes" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <Navigation size={18} className="text-blue-600" />
                  Live Fleet Dispatch Corridors & Route Telemetry
                </h3>
              </div>

              <div className="sco-card-body">
                {scopedRoutes.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><Navigation size={40} /></div>
                    <h3>No Dispatch Corridors Recorded</h3>
                    <p>Track live telemetry, highway dispatch corridors, and transit ETAs across farm lots and plants.</p>
                    <button onClick={handleOpenCreateRoute} className="sco-btn-primary">
                      <Plus size={16} /> Add Route / Corridor
                    </button>
                  </div>
                ) : (
                  <div className="sco-routes-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
                    {scopedRoutes.map((r) => (
                      <div key={r.id} style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "18px", background: "#f8fafc", position: "relative" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                          <span className={`sco-badge ${r.badgeColor || "badge-blue"}`}>{r.corridorName}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "12px", color: r.status === "LIVE TRANSIT" ? "#16a34a" : "#64748b", fontWeight: "700" }}>
                              ● {r.status}
                            </span>
                            <TableActionMenu
                              actions={[
                                { label: "Edit Corridor", icon: FileText, onClick: () => handleOpenEditRoute(r) },
                                { label: "Delete Corridor", icon: Trash2, danger: true, onClick: () => handleDeleteRoute(r.id) }
                              ]}
                            />
                          </div>
                        </div>
                        <h4 style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: "0 0 6px 0" }}>
                          {r.origin} → {r.destination}
                        </h4>
                        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px 0" }}>
                          Distance: {r.distanceKm} km | Est. Transit: {r.estTransitTime} | Highway: {r.highwayRoute}
                        </p>

                        <div style={{ background: "#ffffff", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0", marginBottom: "12px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "6px" }}>
                            <span style={{ color: "#64748b" }}>Vehicle: {r.assignedVehicle}</span>
                            <span style={{ fontWeight: "700" }}>Speed: {r.speedKmh} km/h</span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px" }}>
                            <span style={{ color: "#64748b" }}>Driver: {r.driverName}</span>
                            <span style={{ color: "#2563eb", fontWeight: "700" }}>ETA: {r.etaRemaining}</span>
                          </div>
                        </div>

                        <div style={{ height: "6px", background: "#e2e8f0", borderRadius: "9999px", overflow: "hidden" }}>
                          <div style={{ width: `${Math.min(100, Math.max(0, r.transitProgressPercent || 0))}%`, height: "100%", background: r.status === "LIVE TRANSIT" ? "#2563eb" : "#16a34a" }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ────────────────────────────────────────────────────────────── */}
          {/* TAB 5: PERISHABLES & COLD CHAIN TEMPERATURE LOGS               */}
          {/* ────────────────────────────────────────────────────────────── */}
          {activeTab === "temperature" && (
            <div className="sco-card">
              <div className="sco-card-header">
                <h3 className="sco-card-title">
                  <Thermometer size={18} className="text-red-600" />
                  Perishables & Bio-Feedstock Transit Temperature Monitoring
                </h3>
                <div className="d-flex align-items-center gap-2">
                  <button onClick={() => exportToCSV(scopedTempLogs, "Temperature_Logs")} className="sco-btn-secondary">
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="sco-card-body">
                {scopedTempLogs.length === 0 ? (
                  <div className="sco-empty-state">
                    <div className="icon"><Thermometer size={40} /></div>
                    <h3>No Temperature Logs Recorded</h3>
                    <p>Prevent feedstock self-heating and silage rotting through continuous IoT sensor temperature logs.</p>
                    <button onClick={handleOpenCreateTemp} className="sco-btn-primary">
                      <Plus size={16} /> Log Temperature Reading
                    </button>
                  </div>
                ) : (
                  <div className="sco-table-wrapper">
                    <table className="sco-table">
                      <thead>
                        <tr>
                          <th>Sensor Tag</th>
                          <th>Trip Ref #</th>
                          <th>Cargo Type</th>
                          <th>Current Reading (°C)</th>
                          <th>Allowed Safe Max (°C)</th>
                          <th>Ambient (°C)</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedTempLogs.map((l) => (
                          <tr key={l.id}>
                            <td style={{ fontWeight: "700" }}>{l.sensorTag}</td>
                            <td style={{ color: "#2563eb", fontWeight: "600" }}>{l.tripNumber}</td>
                            <td>{l.cargoType}</td>
                            <td style={{ fontWeight: "800", color: l.status?.includes("Critical") ? "#dc2626" : "#0f172a" }}>
                              {l.currentTempC}°C
                            </td>
                            <td>{l.maxThresholdC}°C</td>
                            <td>{l.ambientTempC}°C</td>
                            <td>
                              <span className={`sco-badge ${l.status?.includes("Critical") ? "badge-red" : l.status?.includes("Warning") ? "badge-amber" : "badge-green"}`}>
                                {l.status}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <TableActionMenu
                                actions={[
                                  {
                                    label: "Delete Sensor Log",
                                    icon: Trash2,
                                    danger: true,
                                    onClick: async () => {
                                      if (window.confirm(`Delete ${l.sensorTag}?`)) {
                                        await deleteTransitTemperatureLog(l.id);
                                        await loadAllData();
                                      }
                                    }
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
          {/* WEIGHBRIDGE SLIP PRINT MODAL                                   */}
          {/* ────────────────────────────────────────────────────────────── */}
          {viewingSlip && (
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
                maxWidth: "600px",
                padding: "28px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #e2e8f0", paddingBottom: "14px", marginBottom: "18px" }}>
                  <div>
                    <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", margin: 0 }}>OFFICIAL WEIGHBRIDGE CERTIFICATE</h3>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>BioNova Industrial Weighbridge Station #1</p>
                  </div>
                  <button onClick={() => setViewingSlip(null)} className="sco-btn-icon"><X size={18} /></button>
                </div>

                <div className="sco-modal-info-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px", fontSize: "13.5px" }}>
                  <div>
                    <p style={{ margin: "0 0 2px 0", color: "#64748b" }}>Slip Reference:</p>
                    <p style={{ fontWeight: "700", color: "#2563eb", margin: 0 }}>{viewingSlip.slipNumber}</p>
                    <p style={{ margin: "8px 0 2px 0", color: "#64748b" }}>Vehicle Reg #:</p>
                    <p style={{ fontWeight: "700", margin: 0 }}>{viewingSlip.vehicleNo}</p>
                  </div>
                  <div>
                    <p style={{ margin: "0 0 2px 0", color: "#64748b" }}>Linked Trip:</p>
                    <p style={{ fontWeight: "700", margin: 0 }}>{viewingSlip.tripNumber}</p>
                    <p style={{ margin: "8px 0 2px 0", color: "#64748b" }}>Timestamp:</p>
                    <p style={{ fontWeight: "600", margin: 0 }}>{viewingSlip.scaleTimestamp}</p>
                  </div>
                </div>

                <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0", marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span>Gross Inbound Weight:</span>
                    <span style={{ fontWeight: "700" }}>{viewingSlip.inboundGrossMT} MT</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span>Empty Vehicle Tare:</span>
                    <span style={{ fontWeight: "700" }}>{viewingSlip.outboundTareMT} MT</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #cbd5e1", paddingTop: "8px", fontSize: "16px", fontWeight: "800", color: "#16a34a" }}>
                    <span>NET CERTIFIED PAYLOAD:</span>
                    <span>{viewingSlip.netWeightMT} MT</span>
                  </div>
                </div>

                <div className="sco-modal-footer" style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button onClick={() => window.print()} className="sco-btn-secondary">
                    <Printer size={16} /> Print Ticket
                  </button>
                  <button onClick={() => setViewingSlip(null)} className="sco-btn-primary">
                    Close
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

export default DispatchLogistics;

