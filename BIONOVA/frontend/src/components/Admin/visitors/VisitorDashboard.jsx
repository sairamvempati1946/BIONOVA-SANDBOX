import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  Clock,
  AlertTriangle,
  FileBadge,
  Plus,
  ArrowRight,
  CheckCircle2,
  Car,
  HardHat,
  RefreshCw,
  LogOut,
  QrCode,
  Package,
  CalendarClock,
  ShieldCheck
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import {
  STORAGE_KEYS,
  INITIAL_VISITORS,
  getStoredData,
  fetchLiveVisitorData
} from "./visitorData";
import TableActionMenu from "../../TableActionMenu.jsx";
import { getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";

const VisitorDashboard = ({ onNavigate }) => {
  const navigate = useNavigate();
  // Fall back to direct route navigation when no onNavigate prop is supplied.
  // Previously a missing callback threw on KPI-card clicks (e.g. "Active
  // Vehicles Inside"), leaving a blank page via the error boundary.
  const handleNavigate = onNavigate || ((key) => navigate(`/visitor-management/${key}`));
  const plantScope = getUserPlantScope();
  const [visitors, setVisitors] = useState(() =>
    getStoredData(STORAGE_KEYS.VISITORS, INITIAL_VISITORS)
  );
  const [requests, setRequests] = useState(() =>
    getStoredData(STORAGE_KEYS.REQUESTS, [])
  );
  const [appointments, setAppointments] = useState(() =>
    getStoredData(STORAGE_KEYS.APPOINTMENTS, [])
  );
  const [vehicles, setVehicles] = useState(() =>
    getStoredData(STORAGE_KEYS.VEHICLES, [])
  );
  const [materialInward, setMaterialInward] = useState(() =>
    getStoredData(STORAGE_KEYS.MATERIAL_INWARD, [])
  );
  const [materialOutward, setMaterialOutward] = useState(() =>
    getStoredData(STORAGE_KEYS.MATERIAL_OUTWARD, [])
  );
  const [safetyClearances, setSafetyClearances] = useState(() =>
    getStoredData(STORAGE_KEYS.SAFETY_CLEARANCE, [])
  );
  const [filterType, setFilterType] = useState("All");

  const refreshData = () => {
    setVisitors(getStoredData(STORAGE_KEYS.VISITORS, INITIAL_VISITORS));
    setRequests(getStoredData(STORAGE_KEYS.REQUESTS, []));
    setAppointments(getStoredData(STORAGE_KEYS.APPOINTMENTS, []));
    setVehicles(getStoredData(STORAGE_KEYS.VEHICLES, []));
    setMaterialInward(getStoredData(STORAGE_KEYS.MATERIAL_INWARD, []));
    setMaterialOutward(getStoredData(STORAGE_KEYS.MATERIAL_OUTWARD, []));
    setSafetyClearances(getStoredData(STORAGE_KEYS.SAFETY_CLEARANCE, []));
  };

  useEffect(() => {
    // Pull live scoped data so these KPIs match the Admin Dashboard counts
    // (BN-QA-299), instead of a possibly stale localStorage cache.
    [STORAGE_KEYS.VISITORS, STORAGE_KEYS.REQUESTS, STORAGE_KEYS.APPOINTMENTS, STORAGE_KEYS.VEHICLES, STORAGE_KEYS.MATERIAL_INWARD, STORAGE_KEYS.MATERIAL_OUTWARD, STORAGE_KEYS.SAFETY_CLEARANCE, STORAGE_KEYS.CONFIG]
      .forEach((key) => fetchLiveVisitorData(key).catch(() => {}));
    refreshData();
    const handleUpdate = () => refreshData();
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => window.removeEventListener("bionova_visitor_updated", handleUpdate);
  }, []);

  // Scoped Lists & KPIs
  const scopedVisitors = plantScope.isPlantRestricted
    ? filterRecordsByPlant(visitors, (v) => v.plantLocation)
    : visitors;
  const scopedRequests = plantScope.isPlantRestricted
    ? filterRecordsByPlant(requests, (r) => r.plantLocation)
    : requests;
  const scopedAppointments = plantScope.isPlantRestricted
    ? filterRecordsByPlant(appointments, (a) => a.plantLocation)
    : appointments;
  const scopedVehicles = plantScope.isPlantRestricted
    ? filterRecordsByPlant(vehicles, (v) => v.plantLocation)
    : vehicles;
  const scopedMatInward = plantScope.isPlantRestricted
    ? filterRecordsByPlant(materialInward, (m) => m.plantLocation)
    : materialInward;
  const scopedMatOutward = plantScope.isPlantRestricted
    ? filterRecordsByPlant(materialOutward, (m) => m.plantLocation)
    : materialOutward;
  const scopedSafetyClearances = plantScope.isPlantRestricted
    ? filterRecordsByPlant(safetyClearances, (record) => record.plantLocation)
    : safetyClearances;

  const normalizedStatus = (visitor) => String(visitor.status || visitor.visitStatus || "").toLowerCase().replace(/[_-]+/g, " ").trim();
  const liveCount = scopedVisitors.filter((v) => ["checked in", "inside", "inside plant"].includes(normalizedStatus(v))).length;
  const totalToday = scopedVisitors.length;
  const pendingApprovals =
    scopedVisitors.filter((v) => ["pending approval", "under review"].includes(normalizedStatus(v))).length +
    scopedRequests.filter((request) => ["pending approval", "under review"].includes(String(request.status || "").toLowerCase())).length +
    scopedAppointments.filter((appointment) => ["pending approval", "under review", "pending"].includes(String(appointment.status || "").toLowerCase())).length;
  const checkedOutCount = scopedVisitors.filter((v) => ["checked out", "exited", "outside"].includes(normalizedStatus(v))).length;
  const overdueCount = scopedVisitors.filter((v) => v.isOverdue || normalizedStatus(v) === "overdue" || (["checked in", "inside", "inside plant"].includes(normalizedStatus(v)) && Number(v.overdueMinutes) > 0)).length;
  const safetyClearanceCount = scopedSafetyClearances.filter((record) => !record.status || String(record.status).toLowerCase() === "cleared").length;
  const activeVehiclesCount = scopedVehicles.filter((v) => ["inside plant", "inside"].includes(String(v.status || v.vehicleStatus || "").toLowerCase().replace(/[_-]+/g, " ").trim())).length;
  const checkedInChartCount = scopedVisitors.filter((v) =>
    ["checked in", "inside", "inside plant"].includes(normalizedStatus(v)) && !v.isOverdue && !(Number(v.overdueMinutes) > 0)
  ).length;

  const statusChartData = useMemo(() => {
    return [
      { name: "Checked-In", value: checkedInChartCount, color: "#2563eb" },
      { name: "Pending Approval", value: pendingApprovals, color: "#f59e0b" },
      { name: "Checked-Out", value: checkedOutCount, color: "#10b981" },
      { name: "Overdue", value: overdueCount, color: "#ef4444" }
    ].filter((d) => d.value > 0);
  }, [checkedInChartCount, pendingApprovals, checkedOutCount, overdueCount]);

  const gateActivityData = useMemo(() => ([
    { name: "Visitors", count: totalToday },
    { name: "Requests", count: scopedRequests.length },
    { name: "Appointments", count: scopedAppointments.length },
    { name: "Vehicles", count: scopedVehicles.length },
    { name: "Mat. Inward", count: scopedMatInward.length },
    { name: "Mat. Outward", count: scopedMatOutward.length }
  ]), [totalToday, scopedRequests.length, scopedAppointments.length, scopedVehicles.length, scopedMatInward.length, scopedMatOutward.length]);

  const filteredVisitors = scopedVisitors.filter((v) => {
    if (filterType === "All") return true;
    if (filterType === "Inside") return v.status === "Checked-In";
    if (filterType === "Pending") return v.status === "Pending Approval";
    if (filterType === "CheckedOut") return v.status === "Checked-Out";
    return true;
  });

  return (
    <div className="vm-submodule-container">
      {/* Top Banner Alert if Overdue visitors exist */}
      {overdueCount > 0 && (
        <div className="vm-alert-banner alert-warning mb-4">
          <div className="d-flex align-items-center gap-3">
            <div className="vm-alert-icon-box">
              <AlertTriangle size={20} className="text-amber-500" />
            </div>
            <div>
              <h4 className="m-0 font-bold text-amber-900" style={{ fontSize: "14px" }}>
                Active Overdue Alert: {overdueCount} Visitor(s) Exceeded Authorized Pass Duration
              </h4>
              <p className="m-0 text-amber-700 text-xs mt-0.5">
                Immediate security action recommended. Check the Overdue Visitor Tracking terminal to alert plant security hosts.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleNavigate("overdue-tracking")}
            className="vm-btn-secondary text-xs font-semibold"
            style={{ padding: "6px 14px", borderColor: "#f59e0b", color: "#b45309" }}
          >
            Review Overdue Visitors →
          </button>
        </div>
      )}

      {/* Header & Quick Action Buttons */}
      <div className="vm-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Real-time perimeter telemetry, active gate passes, hazardous zone clearances, and security roll call.
        </p>
        <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
          <button
            onClick={refreshData}
            className="vm-btn-secondary text-xs"
            title="Refresh Live Data"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            onClick={() => handleNavigate("gate-checkin")}
            className="vm-btn-secondary text-xs font-semibold"
            style={{ borderColor: "#10b981", color: "#047857" }}
          >
            <UserCheck size={14} /> Quick Check-In
          </button>
          <button
            onClick={() => handleNavigate("registration")}
            className="vm-btn-primary text-xs"
          >
            <Plus size={16} /> New Visitor Pass
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="vm-kpi-grid">
        <div className="vm-kpi-card" onClick={() => handleNavigate("live-tracking")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#dbeafe", color: "#2563eb" }}>
            <Users size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Currently Inside Plant</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-blue-600">{liveCount}</span>
              <span className="text-xs font-semibold text-emerald-600">● Live Active</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("list")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#e0e7ff", color: "#4f46e5" }}>
            <FileBadge size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Total Visitor Passes</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-slate-800">{totalToday}</span>
              <span className="text-xs text-slate-500">Database records</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("approvals")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
            <Clock size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Pending Approvals</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-amber-600">{pendingApprovals}</span>
              <span className="text-xs text-amber-700 font-semibold">Requires Sign-off</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("overdue-tracking")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: overdueCount > 0 ? "#fee2e2" : "#f1f5f9", color: overdueCount > 0 ? "#dc2626" : "#64748b" }}>
            <AlertTriangle size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Overdue Pass Duration</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className={`vm-kpi-value ${overdueCount > 0 ? "text-red-600 font-black" : "text-slate-600"}`}>
                {overdueCount}
              </span>
              <span className="text-xs text-slate-500">Exceeded Time</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("safety-clearance")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#d1fae5", color: "#059669" }}>
            <HardHat size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Safety & PPE Inducted</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-emerald-600">{safetyClearanceCount}</span>
              <span className="text-xs text-emerald-700 font-semibold">HSE Verified</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("security-vehicles")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#f3e8ff", color: "#7c3aed" }}>
            <Car size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Active Vehicles Inside</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-purple-700">{activeVehiclesCount}</span>
              <span className="text-xs text-purple-600">Spark Arrested</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("material-inward")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#e0f2fe", color: "#0284c7" }}>
            <Package size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Material Gate Logs</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-blue-700">{scopedMatInward.length + scopedMatOutward.length}</span>
              <span className="text-xs text-slate-500">{scopedMatInward.length} In / {scopedMatOutward.length} Out</span>
            </div>
          </div>
        </div>

        <div className="vm-kpi-card" onClick={() => handleNavigate("appointments")} style={{ cursor: "pointer" }}>
          <div className="vm-kpi-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
            <CalendarClock size={24} />
          </div>
          <div className="vm-kpi-info">
            <h3>Scheduled Appointments</h3>
            <div className="d-flex align-items-baseline gap-2">
              <span className="vm-kpi-value text-emerald-700">{scopedAppointments.length}</span>
              <span className="text-xs text-slate-500">{scopedRequests.length} pre-visit reqs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "18px", marginBottom: "20px" }}>
        <div className="vm-table-card" style={{ padding: "18px", marginBottom: 0, minWidth: 0 }}>
          <div style={{ marginBottom: "10px" }}>
            <h3 className="vm-table-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldCheck size={17} color="#2563eb" /> Gate & Security Activity Volume
            </h3>
            <p className="vm-table-subtitle">Live counts across visitor passes, appointments, vehicles & material gates</p>
          </div>
          <div style={{ width: "100%", height: 220, minWidth: 0 }}>
            {gateActivityData.some((item) => item.count > 0) ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 220 }}>
                <BarChart data={gateActivityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Records" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                No gate or security activity recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="vm-table-card" style={{ padding: "18px", marginBottom: 0, minWidth: 0 }}>
          <div style={{ marginBottom: "10px" }}>
            <h3 className="vm-table-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={17} color="#059669" /> Visitor Perimeter Mix
            </h3>
            <p className="vm-table-subtitle">Real-time split of inside, pending, checked-out & overdue passes</p>
          </div>
          <div style={{ width: "100%", height: 220, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 220 }}>
                <PieChart>
                  <Pie
                    data={statusChartData.length ? statusChartData : [{ name: "No visitors", value: 1, color: "#cbd5e1", isPlaceholder: true }]}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {(statusChartData.length ? statusChartData : [{ name: "No visitors", value: 1, color: "#cbd5e1" }]).map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
            </ResponsiveContainer>
            {statusChartData.length === 0 && (
              <div style={{ marginTop: "-28px", position: "relative", textAlign: "center", color: "#64748b", fontSize: "12px", pointerEvents: "none" }}>
                No visitor records logged yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feature Navigation Tiles */}
      <div className="vm-features-banner mb-4">
        <div className="vm-feature-tile" onClick={() => handleNavigate("registration")}>
          <div className="vm-feature-icon bg-blue-50 text-blue-600">
            <Plus size={20} />
          </div>
          <div>
            <div className="vm-feature-name">Register Visitor</div>
            <div className="vm-feature-desc">Issue Gate Pass & Govt ID check</div>
          </div>
        </div>

        <div className="vm-feature-tile" onClick={() => handleNavigate("gate-checkin")}>
          <div className="vm-feature-icon bg-emerald-50 text-emerald-600">
            <UserCheck size={20} />
          </div>
          <div>
            <div className="vm-feature-name">Gate Check-In</div>
            <div className="vm-feature-desc">RFID Badge & PPE checklist</div>
          </div>
        </div>

        <div className="vm-feature-tile" onClick={() => handleNavigate("gate-checkout")}>
          <div className="vm-feature-icon bg-slate-100 text-slate-700">
            <LogOut size={20} />
          </div>
          <div>
            <div className="vm-feature-name">Gate Check-Out</div>
            <div className="vm-feature-desc">Dwell time audit & pass close</div>
          </div>
        </div>

        <div className="vm-feature-tile" onClick={() => handleNavigate("gate-pass")}>
          <div className="vm-feature-icon bg-indigo-50 text-indigo-600">
            <FileBadge size={20} />
          </div>
          <div>
            <div className="vm-feature-name">Digital Gate Passes</div>
            <div className="vm-feature-desc">Print & barcode visual badge</div>
          </div>
        </div>

        <div className="vm-feature-tile" onClick={() => handleNavigate("qr-verification")}>
          <div className="vm-feature-icon bg-cyan-50 text-cyan-600">
            <QrCode size={20} />
          </div>
          <div>
            <div className="vm-feature-name d-flex align-items-center gap-1.5">
              QR Verification
              <span className="badge-soon">Coming Soon</span>
            </div>
            <div className="vm-feature-desc">Smart turnstile auto-scan</div>
          </div>
        </div>
      </div>

      {/* Today's Live Visitors Table */}
      <div className="vm-table-card">
        <div className="vm-table-header-row">
          <div>
            <h3 className="vm-table-title">Today's Live Plant Visitor Roster</h3>
            <p className="vm-table-subtitle">Real-time status of personnel entering plant perimeter</p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <div className="vm-filter-pill-group">
              <button
                className={`vm-filter-pill ${filterType === "All" ? "active" : ""}`}
                onClick={() => setFilterType("All")}
              >
                All ({scopedVisitors.length})
              </button>
              <button
                className={`vm-filter-pill ${filterType === "Inside" ? "active" : ""}`}
                onClick={() => setFilterType("Inside")}
              >
                Inside Plant ({liveCount})
              </button>
              <button
                className={`vm-filter-pill ${filterType === "Pending" ? "active" : ""}`}
                onClick={() => setFilterType("Pending")}
              >
                Pending ({pendingApprovals})
              </button>
              <button
                className={`vm-filter-pill ${filterType === "CheckedOut" ? "active" : ""}`}
                onClick={() => setFilterType("CheckedOut")}
              >
                Checked Out ({checkedOutCount})
              </button>
            </div>
            <button
              onClick={() => handleNavigate("list")}
              className="vm-btn-secondary text-xs"
            >
              View Full Directory <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="vm-table-responsive">
          <table className="vm-data-table">
            <thead>
              <tr>
                <th>Pass No & Visitor</th>
                <th>Organization</th>
                <th>Category</th>
                <th>Host & Department</th>
                <th>In / Out Timings</th>
                <th>Safety & PPE</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVisitors.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-6 text-slate-500">
                    <div className="d-flex flex-column align-items-center justify-content-center py-4">
                      <Users size={36} className="text-slate-300 mb-2" />
                      <div className="font-semibold text-slate-700">No visitors logged today</div>
                      <p className="text-xs text-slate-400 mt-1 mb-0">Use "New Visitor Pass" above to register and check in visitors.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVisitors.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2.5">
                      <div className="vm-avatar-initials">
                        {v.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900" style={{ fontSize: "13.5px" }}>
                          {v.name}
                        </div>
                        <div className="text-xs text-blue-600 font-mono font-medium">
                          {v.passNo}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="text-xs font-semibold text-slate-800">{v.organization}</div>
                    <div className="text-xs text-slate-500">{v.phone}</div>
                  </td>
                  <td>
                    <span className="vm-badge-category">{v.visitorType}</span>
                  </td>
                  <td>
                    <div className="text-xs font-medium text-slate-900">{v.hostEmployee}</div>
                    <div className="text-xs text-slate-500">{v.department || v.plantLocation}</div>
                  </td>
                  <td>
                    <div className="text-xs font-mono">
                      <span className="text-slate-500">In:</span>{" "}
                      <span className="font-semibold text-slate-800">{v.actualInTime || v.expectedInTime}</span>
                    </div>
                    {v.actualOutTime ? (
                      <div className="text-xs font-mono text-slate-500">
                        Out: <span className="font-semibold text-emerald-700">{v.actualOutTime}</span>
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-slate-400">
                        Exp. Out: {v.expectedOutTime || "N/A"}
                      </div>
                    )}
                  </td>
                  <td>
                    {v.ppeIssued ? (
                      <span className="vm-status-badge badge-cleared">
                        <CheckCircle2 size={12} /> HSE Cleared
                      </span>
                    ) : (
                      <span className="vm-status-badge badge-warning">
                        Pending PPE
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`vm-status-badge ${
                        v.status === "Checked-In"
                          ? "badge-active"
                          : v.status === "Pending Approval"
                          ? "badge-pending"
                          : "badge-closed"
                      }`}
                    >
                      {v.status}
                    </span>
                    {v.isOverdue && (
                      <span className="vm-overdue-chip">Overdue</span>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <TableActionMenu
                      actions={[
                        {
                          label: "View Gate Pass",
                          icon: FileBadge,
                          onClick: () => handleNavigate("gate-pass")
                        },
                        {
                          label: "Check-Out",
                          icon: LogOut,
                          color: "#d97706",
                          hidden: v.status !== "Checked-In",
                          onClick: () => handleNavigate("gate-checkout")
                        },
                        {
                          label: "Review Approval",
                          icon: CheckCircle2,
                          color: "#059669",
                          hidden: v.status !== "Pending Approval",
                          onClick: () => handleNavigate("approvals")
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
    </div>
  );
};

export default VisitorDashboard;

