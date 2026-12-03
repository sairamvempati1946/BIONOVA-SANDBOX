import React, { useMemo } from "react";
import {
  Wheat,
  MapPin,
  Tractor,
  Layers,
  ArrowRight,
  Plus,
  Droplets,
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
  Legend
} from "recharts";

const HarvestingDashboard = ({
  harvestBatches = [],
  plantationParcels = [],
  machineryFleet = [],
  silageBunkers = [],
  onNavigateTab,
  onOpenScheduleModal,
  canCreate = true
}) => {
  const stats = useMemo(() => {
    const totalEstimatedMT = harvestBatches.reduce((sum, b) => sum + (Number(b.estimatedYieldMT) || 0), 0);
    const totalActualMT = harvestBatches.reduce((sum, b) => sum + (Number(b.actualHarvestedMT) || 0), 0);
    const totalBunkerCap = silageBunkers.reduce((sum, b) => sum + (Number(b.capacityMT) || 0), 0);
    const totalBunkerStock = silageBunkers.reduce((sum, b) => sum + (Number(b.currentStockMT) || 0), 0);
    const totalAcres = plantationParcels.reduce((sum, p) => sum + (Number(p.areaAcres) || 0), 0);

    const yieldChartData = harvestBatches.slice(0, 6).map((b) => ({
      batch: b.id,
      estimated: Number(b.estimatedYieldMT) || 0,
      actual: Number(b.actualHarvestedMT) || 0
    }));

    const bunkerChartData = silageBunkers.map((b) => ({
      name: b.id,
      stock: Number(b.currentStockMT) || 0,
      capacity: Number(b.capacityMT) || 0
    }));

    return {
      totalEstimatedMT,
      totalActualMT,
      totalBunkerCap,
      totalBunkerStock,
      totalAcres,
      yieldChartData,
      bunkerChartData
    };
  }, [harvestBatches, plantationParcels, silageBunkers]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Submodule Summary Cards */}
      <div className="harvest-kpi-grid">
        <div className="harvest-kpi-card" style={{ cursor: "pointer" }} onClick={() => onNavigateTab("harvest-cycles")}>
          <div className="harvest-kpi-title">
            <span>Harvesting Cycles</span>
            <Wheat size={16} className="harvest-icon-green" />
          </div>
          <div className="harvest-kpi-value">{harvestBatches.length} Batches</div>
          <span className="harvest-kpi-badge harvest-kpi-badge-green">
            {stats.totalActualMT.toLocaleString()} / {stats.totalEstimatedMT.toLocaleString()} MT logged
          </span>
        </div>

        <div className="harvest-kpi-card" style={{ cursor: "pointer" }} onClick={() => onNavigateTab("plantation-parcels")}>
          <div className="harvest-kpi-title">
            <span>Contracted Plantation</span>
            <MapPin size={16} className="harvest-icon-blue" />
          </div>
          <div className="harvest-kpi-value">{stats.totalAcres.toLocaleString()} Ac</div>
          <span className="harvest-kpi-badge harvest-kpi-badge-blue">
            {plantationParcels.length} active FPO blocks
          </span>
        </div>

        <div className="harvest-kpi-card" style={{ cursor: "pointer" }} onClick={() => onNavigateTab("machinery-fleet")}>
          <div className="harvest-kpi-title">
            <span>Harvester Machinery</span>
            <Tractor size={16} className="harvest-icon-amber" />
          </div>
          <div className="harvest-kpi-value">{machineryFleet.length} Units</div>
          <span className="harvest-kpi-badge harvest-kpi-badge-amber">
            Forage choppers & balers
          </span>
        </div>

        <div className="harvest-kpi-card" style={{ cursor: "pointer" }} onClick={() => onNavigateTab("silage-bunkers")}>
          <div className="harvest-kpi-title">
            <span>Silage Bunker Reserve</span>
            <Layers size={16} className="harvest-icon-purple" />
          </div>
          <div className="harvest-kpi-value">{stats.totalBunkerStock.toLocaleString()} MT</div>
          <span className="harvest-kpi-badge harvest-kpi-badge-purple">
            {stats.totalBunkerCap > 0 ? Math.round((stats.totalBunkerStock / stats.totalBunkerCap) * 100) : 0}% of {stats.totalBunkerCap.toLocaleString()} MT cap
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="harvest-dashboard-grid">
        <div className="harvest-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
                Batch Yield Performance (Est vs Actual MT)
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                Comparison across scheduled and completed harvest batches
              </p>
            </div>
            <button type="button" className="harvest-action-btn-edit" onClick={() => onNavigateTab("harvest-cycles")}>
              View Cycles <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.yieldChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="batch" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="estimated" name="Estimated (MT)" fill="#93c5fd" radius={[6, 6, 0, 0]} />
                <Bar dataKey="actual" name="Actual (MT)" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="harvest-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
                Silage Bunker Fill vs Capacity (MT)
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                Anaerobic ensiling reserve readiness across storage bunkers
              </p>
            </div>
            <button type="button" className="harvest-action-btn-edit" onClick={() => onNavigateTab("silage-bunkers")}>
              View Bunkers <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bunkerChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="stock" name="Current Stock (MT)" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                <Bar dataKey="capacity" name="Capacity (MT)" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Panels */}
      <div className="harvest-dashboard-grid">
        <div className="harvest-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
              <Droplets size={17} color="#2563eb" /> Active & Scheduled Harvest Batches
            </h3>
            {canCreate && onOpenScheduleModal && (
              <button type="button" className="harvest-action-btn-edit" onClick={() => onOpenScheduleModal()}>
                <Plus size={13} /> Schedule Cut
              </button>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {harvestBatches.slice(0, 4).map((b) => (
              <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: "10px", background: "#f8fafc" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{b.farmName}</div>
                  <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                    {b.id} • {b.crop} • Moisture {b.moisturePercent}%
                  </div>
                </div>
                <span className={`harvest-status-badge ${b.status === "Completed" ? "harvest-status-completed" : b.status === "Harvest In-Progress" ? "harvest-status-progress" : "harvest-status-scheduled"}`}>
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="harvest-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tractor size={17} color="#d97706" /> Harvester Machinery Deployment
            </h3>
            <button type="button" className="harvest-action-btn-edit" onClick={() => onNavigateTab("machinery-fleet")}>
              Full Fleet <ArrowRight size={13} />
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {machineryFleet.map((m) => (
              <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: "10px", background: "#f8fafc" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{m.machine}</div>
                  <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                    {m.id} • {m.activeLocation} • {m.operator}
                  </div>
                </div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 700, padding: "4px 9px", borderRadius: "9999px", background: "#dcfce7", color: "#15803d", whiteSpace: "nowrap" }}>
                  <CheckCircle2 size={12} /> {m.capacity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HarvestingDashboard;
