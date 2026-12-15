import React, { useMemo } from "react";
import {
  Truck,
  Scale,
  Navigation,
  Thermometer,
  Plus,
  ArrowRight,
  CheckCircle2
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

const TRIP_COLORS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6"];
const TRIP_STATUS_COLORS = {
  "dispatched / en route": "#2563eb",
  "en route": "#2563eb",
  dispatched: "#2563eb",
  "in transit": "#f59e0b",
  "delivered": "#10b981",
  "completed": "#10b981",
  "checked-in": "#10b981",
  "cancelled": "#ef4444",
  "returned": "#8b5cf6"
};

const DispatchLogisticsDashboard = ({
  trips = [],
  drivers = [],
  weighbridgeSlips = [],
  tempLogs = [],
  routes = [],
  onNavigateTab,
  onOpenCreateTrip,
  onOpenCreateDriver,
  onOpenCreateWeighbridge,
  onOpenCreateTemp
}) => {
  const stats = useMemo(() => {
    // Group case-insensitively (merging "completed"/"Completed") and keep the
    // first-seen display label, so live statuses render as accurate slices.
    const tripStatusMap = {};
    const tripStatusLabels = {};
    trips.forEach((t) => {
      const raw = String(t.status || t.tripStatus || t.trip_status || "").trim();
      const key = raw.toLowerCase();
      if (!tripStatusLabels[key]) tripStatusLabels[key] = raw || "Unknown";
      tripStatusMap[key] = (tripStatusMap[key] || 0) + 1;
    });
    const tripStatusData = Object.entries(tripStatusMap)
      .map(([key, value]) => ({ name: tripStatusLabels[key], value }))
      .filter((d) => Number(d.value) > 0);

    const isNonOptimal = (t) => {
      const st = String(t.status || "").toLowerCase();
      return st.includes("alert") || st.includes("excur") || st.includes("critical") || st.includes("warning");
    };
    const tempComparison = [
      {
        name: "Optimal",
        count: tempLogs.filter((t) => !isNonOptimal(t)).length
      },
      {
        name: "Excursions",
        count: tempLogs.filter(isNonOptimal).length
      }
    ];

    const availableDrivers = drivers.filter((d) => {
      const st = (d.dutyStatus || d.status || "").toLowerCase();
      return st.includes("avail");
    }).length;
    const totalNetMT = weighbridgeSlips.reduce((sum, w) => sum + (Number(w.netWeightMT) || 0), 0);

    return {
      tripStatusData,
      tempComparison,
      availableDrivers,
      totalNetMT
    };
  }, [trips, drivers, weighbridgeSlips, tempLogs]);
  const tripChartData = stats.tripStatusData;

  return (
    <div>
      {/* Quick Action Cards */}
      <div className="sco-dashboard-grid-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("trips")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Trip Sheets</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{trips.length}</div>
              <div style={{ fontSize: "12px", color: "#2563eb", fontWeight: 600 }}>Active & completed</div>
            </div>
            <button type="button" className="sco-btn-primary" onClick={(e) => { e.stopPropagation(); onOpenCreateTrip(); }}>
              <Plus size={15} /> Trip
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("drivers")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Driver Roster</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{drivers.length}</div>
              <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 600 }}>{stats.availableDrivers} yard ready</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateDriver(); }}>
              <Plus size={15} /> Driver
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("weighbridge")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Weighbridge Slips</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{stats.totalNetMT.toFixed(1)} MT</div>
              <div style={{ fontSize: "12px", color: "#7c3aed", fontWeight: 600 }}>{weighbridgeSlips.length} verified slips</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateWeighbridge(); }}>
              <Plus size={15} /> Slip
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("temperature")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Cold-Chain Sensors</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{tempLogs.length}</div>
              <div style={{ fontSize: "12px", color: "#d97706", fontWeight: 600 }}>{routes.length} active corridors</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateTemp(); }}>
              <Plus size={15} /> Sensor
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="sco-dashboard-grid">
        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Truck size={18} color="#2563eb" /> Trip Execution Breakdown
            </h3>
          </div>
          <div className="sco-card-body" style={{ height: 270, minWidth: 0 }}>
            {tripChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 270 }}>
                <PieChart>
                  <Pie
                    data={tripChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {tripChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={TRIP_STATUS_COLORS[String(entry.name).toLowerCase()] || TRIP_COLORS[idx % TRIP_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#64748b", fontSize: "12px" }}>
                No vehicle trip sheets created yet.
              </div>
            )}
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Thermometer size={18} color="#dc2626" /> Transit Cold-Chain Compliance
            </h3>
          </div>
          <div className="sco-card-body" style={{ height: 270, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 270 }}>
              <BarChart data={stats.tempComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Bar dataKey="count" name="Sensor Logs" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Corridors & Recent Weighbridge Slips */}
      <div className="sco-dashboard-grid">
        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Navigation size={18} color="#2563eb" /> Active Transit Corridors
            </h3>
            <button type="button" className="sco-btn-secondary" onClick={() => onNavigateTab("routes")}>
              Telemetry <ArrowRight size={14} />
            </button>
          </div>
          <div className="sco-card-body">
            {routes.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: "20px", fontSize: "13px" }}>
                No transit corridors configured.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {routes.slice(0, 4).map((rt) => (
                  <div key={rt.id} style={{ padding: "12px", border: "1px solid #e2e8f0", borderRadius: "10px", background: "#f8fafc" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{rt.corridorName}</strong>
                      <span className="sco-badge badge-blue">{rt.status || "LIVE TRANSIT"}</span>
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "8px" }}>
                      {rt.origin} → {rt.destination} • {rt.assignedVehicle} ({rt.driverName})
                    </div>
                    <div style={{ height: "6px", background: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                      <div style={{ width: `${Math.min(100, Math.max(0, Number(rt.transitProgressPercent) || 0))}%`, height: "100%", background: "#2563eb" }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Scale size={18} color="#16a34a" /> Recent Weighbridge Slips
            </h3>
            <button type="button" className="sco-btn-secondary" onClick={() => onNavigateTab("weighbridge")}>
              All Slips <ArrowRight size={14} />
            </button>
          </div>
          <div className="sco-card-body">
            {weighbridgeSlips.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: "20px", fontSize: "13px" }}>
                <CheckCircle2 size={22} color="#94a3b8" style={{ marginBottom: "6px" }} />
                <div>No weighbridge slips logged yet.</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {weighbridgeSlips.slice(0, 5).map((slip, idx) => (
                  <div key={slip.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: "8px", background: "#f8fafc" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>{slip.slipNumber || `WB-${idx + 1}`} • {slip.vehicleNo || "Vehicle"}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>Net: {Number(slip.netWeightMT || 0).toFixed(2)} MT • Operator: {slip.operatorName || "Scale"}</div>
                    </div>
                    <span className="sco-badge badge-green">{slip.status || "Verified"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DispatchLogisticsDashboard;
