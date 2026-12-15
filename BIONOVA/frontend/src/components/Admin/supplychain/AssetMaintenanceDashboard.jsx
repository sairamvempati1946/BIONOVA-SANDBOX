import React, { useMemo } from "react";
import { formatDateDDMMYYYY, parseDateValue } from "../../../utils/dateFormat";
import {
  Cpu,
  AlertTriangle,
  DollarSign,
  Plus,
  ArrowRight,
  Flame,
  CheckCircle2,
  Wrench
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

const PIE_COLORS = ["#10b981", "#f59e0b", "#ef4444", "#2563eb"];
// Color by status meaning, not insertion order (BN-QA-296).
const STATUS_COLORS = {
  "operational": "#10b981",
  "maintenance due": "#f59e0b",
  "under breakdown": "#ef4444",
  "breakdown": "#ef4444",
  "decommissioned": "#2563eb",
  "unknown": "#94a3b8"
};

const AssetMaintenanceDashboard = ({
  assets = [],
  schedules = [],
  incidents = [],
  costLogs = [],
  onNavigateTab,
  onOpenCreateAsset,
  onOpenCreateSchedule,
  onOpenCreateIncident,
  onOpenCreateCost
}) => {
  const stats = useMemo(() => {
    // Exact match only: "Non-Operational" must not count as operational.
    const operationalCount = assets.filter((a) => (a.operatingStatus || "").trim().toLowerCase() === "operational").length;
    const availabilityPct = assets.length > 0 ? Math.round((operationalCount / assets.length) * 100) : 0;

    // Bucket case-insensitively (merging "operational"/"Operational") and
    // surface blank statuses as "Unknown" instead of silently inflating
    // Operational (BN-QA-296).
    const statusMap = {};
    const statusLabels = {};
    assets.forEach((a) => {
      const raw = (a.operatingStatus || "").trim();
      const key = raw.toLowerCase() || "unknown";
      if (!statusLabels[key]) {
        statusLabels[key] = raw
          ? raw.charAt(0).toUpperCase() + raw.slice(1)
          : "Unknown";
      }
      statusMap[key] = (statusMap[key] || 0) + 1;
    });
    const assetStatusData = Object.entries(statusMap)
      .map(([key, value]) => ({ name: statusLabels[key], value }))
      .filter((d) => Number(d.value) > 0);

    const sparesTotal = costLogs.reduce((sum, c) => sum + (Number(c.sparesCost) || 0), 0);
    const laborTotal = costLogs.reduce((sum, c) => sum + (Number(c.laborCost) || 0), 0);
    const vendorTotal = costLogs.reduce((sum, c) => sum + (Number(c.externalVendorFee) || 0), 0);

    const costBreakdownData = [
      { name: "Spares", amount: sparesTotal },
      { name: "Labor", amount: laborTotal },
      { name: "External Vendor", amount: vendorTotal }
    ];

    const openIncidents = incidents.filter((i) => !(i.status || "").toLowerCase().includes("resolv") && !(i.status || "").toLowerCase().includes("closed"));

    return {
      operationalCount,
      availabilityPct,
      assetStatusData,
      costBreakdownData,
      openIncidents
    };
  }, [assets, incidents, costLogs]);

  return (
    <div>
      {/* Quick Action Cards */}
      <div className="sco-dashboard-grid-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("assets")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Fleet Availability</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{stats.availabilityPct}%</div>
              <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 600 }}>{stats.operationalCount}/{assets.length} operational</div>
            </div>
            <button type="button" className="sco-btn-primary" onClick={(e) => { e.stopPropagation(); onOpenCreateAsset(); }}>
              <Plus size={15} /> Add Asset
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("schedules")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>PM Schedules</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{schedules.length}</div>
              <div style={{ fontSize: "12px", color: "#d97706", fontWeight: 600 }}>Preventive checks</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateSchedule(); }}>
              <Plus size={15} /> Schedule PM
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("incidents")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Breakdowns</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: stats.openIncidents.length > 0 ? "#dc2626" : "#0f172a" }}>{stats.openIncidents.length}</div>
              <div style={{ fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>{incidents.length} total logged</div>
            </div>
            <button type="button" className="sco-btn-primary" style={{ background: "#dc2626" }} onClick={(e) => { e.stopPropagation(); onOpenCreateIncident(); }}>
              <Flame size={15} /> Incident
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("costs")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Service Entries</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{costLogs.length}</div>
              <div style={{ fontSize: "12px", color: "#2563eb", fontWeight: 600 }}>Spares & labor logs</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateCost(); }}>
              <Plus size={15} /> Log Cost
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="sco-dashboard-grid">
        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Cpu size={18} color="#2563eb" /> Machinery Operational Status
            </h3>
          </div>
          <div className="sco-card-body" style={{ height: 270, minWidth: 0 }}>
            {stats.assetStatusData.length === 0 ? (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                No machinery assets registered yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 270 }}>
                <PieChart>
                  <Pie
                    data={stats.assetStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {stats.assetStatusData.map((entry, idx) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[String(entry.name).toLowerCase()] || PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <DollarSign size={18} color="#16a34a" /> Maintenance Cost Distribution (₹)
            </h3>
          </div>
          <div className="sco-card-body" style={{ height: 270, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 270 }}>
              <BarChart data={stats.costBreakdownData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Bar dataKey="amount" name="Cost (₹)" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Active Incidents & Upcoming PMs */}
      <div className="sco-dashboard-grid">
        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <AlertTriangle size={18} color="#dc2626" /> Active Breakdown Watchlist
            </h3>
            <button type="button" className="sco-btn-secondary" onClick={() => onNavigateTab("incidents")}>
              All Incidents <ArrowRight size={14} />
            </button>
          </div>
          <div className="sco-card-body">
            {stats.openIncidents.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: "20px", fontSize: "13px" }}>
                <CheckCircle2 size={22} color="#10b981" style={{ marginBottom: "6px" }} />
                <div>Zero active plant breakdowns.</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {stats.openIncidents.slice(0, 5).map((inc, idx) => (
                  <div key={inc.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #fecaca", borderRadius: "8px", background: "#fef2f2" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13px", color: "#991b1b" }}>{inc.ticketNumber || `INC-${idx + 1}`} — {inc.assetName || "Equipment"}</div>
                      <div style={{ fontSize: "12px", color: "#7f1d1d" }}>{inc.facility || "Plant"} • {inc.severity || "High"}</div>
                    </div>
                    <span className="sco-badge badge-red">{inc.status || "Under Repair"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, minWidth: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Wrench size={18} color="#2563eb" /> Preventive Maintenance Queue
            </h3>
            <button type="button" className="sco-btn-secondary" onClick={() => onNavigateTab("schedules")}>
              View Schedules <ArrowRight size={14} />
            </button>
          </div>
          <div className="sco-card-body">
            {schedules.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: "20px", fontSize: "13px" }}>
                No preventive maintenance schedules configured.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {[...schedules]
                  .sort((a, b) => {
                    const da = parseDateValue(a.nextDueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
                    const db = parseDateValue(b.nextDueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
                    return da - db;
                  })
                  .slice(0, 5).map((sch, idx) => (
                  <div key={sch.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: "8px", background: "#f8fafc" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>{sch.scheduleCode || `PM-${idx + 1}`} — {sch.assetName || "Machinery"}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>Due: {formatDateDDMMYYYY(sch.nextDueDate) || "Scheduled"} • Lead: {sch.leadTechnician || "Technician"}</div>
                    </div>
                    <span className="sco-badge badge-amber">{sch.status || "Upcoming"}</span>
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

export default AssetMaintenanceDashboard;
