import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  Building2,
  Wrench,
  Gauge,
  ShieldCheck,
  AlertTriangle,
  Scale,
  Users,
  TrendingUp,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Clock,
  IndianRupee,
  PackageX,
  Truck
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
  getInventoryItems,
  getCivilMaterials,
  getFasteners,
  getPipingSpares,
  getEquipmentWarranties,
  getStockAlerts,
  getWeighbridgeSlips,
  getInventoryVendors,
  getExpiryTierDetails
} from "./inventoryApi";
import { filterRecordsByPlant, getUserPlantScope } from "../../../utils/plantContext";

const InventoryDashboard = ({ screenPerm }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    agriItems: [],
    civilMaterials: [],
    fasteners: [],
    pipingSpares: [],
    warranties: [],
    alerts: [],
    weighbridgeSlips: [],
    vendors: []
  });

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [
        agriItems,
        civilMaterials,
        fasteners,
        pipingSpares,
        warranties,
        alerts,
        weighbridgeSlips,
        vendors
      ] = await Promise.all([
        getInventoryItems().catch(() => []),
        getCivilMaterials().catch(() => []),
        getFasteners().catch(() => []),
        getPipingSpares().catch(() => []),
        getEquipmentWarranties().catch(() => []),
        getStockAlerts().catch(() => []),
        getWeighbridgeSlips().catch(() => []),
        getInventoryVendors().catch(() => [])
      ]);

      const plantAcc = (item) => item?.plantLocation || item?.plant_location || "";
      setData({
        agriItems: filterRecordsByPlant(Array.isArray(agriItems) ? agriItems : [], plantAcc),
        civilMaterials: filterRecordsByPlant(Array.isArray(civilMaterials) ? civilMaterials : [], plantAcc),
        fasteners: filterRecordsByPlant(Array.isArray(fasteners) ? fasteners : [], plantAcc),
        pipingSpares: filterRecordsByPlant(Array.isArray(pipingSpares) ? pipingSpares : [], plantAcc),
        warranties: filterRecordsByPlant(Array.isArray(warranties) ? warranties : [], plantAcc),
        alerts: filterRecordsByPlant(Array.isArray(alerts) ? alerts : [], plantAcc),
        weighbridgeSlips: filterRecordsByPlant(Array.isArray(weighbridgeSlips) ? weighbridgeSlips : [], plantAcc),
        vendors: filterRecordsByPlant(Array.isArray(vendors) ? vendors : [], plantAcc)
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const metrics = useMemo(() => {
    const {
      agriItems,
      civilMaterials,
      fasteners,
      pipingSpares,
      warranties,
      alerts,
      weighbridgeSlips,
      vendors
    } = data;

    const totalSkus =
      agriItems.length +
      civilMaterials.length +
      fasteners.length +
      pipingSpares.length;

    const agriValue = agriItems.reduce(
      (sum, i) => sum + Number(i.currentStock || 0) * Number(i.unitCost || 0),
      0
    );
    const civilValue = civilMaterials.reduce(
      (sum, i) => sum + Number(i.currentStock || 0) * Number(i.unitCost || 0),
      0
    );
    const fastenerValue = fasteners.reduce(
      (sum, i) => sum + Number(i.currentStock || i.quantity || 0) * Number(i.unitCost || 0),
      0
    );
    const pipingValue = pipingSpares.reduce(
      (sum, i) => sum + Number(i.currentStock || i.quantity || 0) * Number(i.unitCost || 0),
      0
    );
    const totalValuation = agriValue + civilValue + fastenerValue + pipingValue;

    const lowStockAgri = agriItems.filter(
      (i) => Number(i.currentStock || 0) <= Number(i.reorderThreshold || 0)
    );
    const lowStockFasteners = fasteners.filter(
      (i) =>
        Number(i.currentStock || i.quantity || 0) <=
        Number(i.reorderLevel || i.reorderThreshold || 0)
    );
    const lowStockPiping = pipingSpares.filter(
      (i) =>
        Number(i.currentStock || i.quantity || 0) <=
        Number(i.reorderLevel || i.reorderThreshold || 0)
    );

    const expiryAlerts = agriItems
      .map((item) => {
        if (!item.expiryDate || item.expiryDate === "N/A") return null;
        const tier = getExpiryTierDetails(item.expiryDate);
        if (!tier || !tier.isAlert) return null;
        return { item, tier };
      })
      .filter(Boolean);

    const expiryMatKeys = new Set(
      expiryAlerts.map(({ item }) => `${(item.name || "").trim().toLowerCase()}|${(item.plantLocation || "").trim().toLowerCase()}`)
    );
    const activeManualAlerts = alerts.filter((a) => {
      if ((a.status || "Active") !== "Active") return false;
      if ((a.type || a.alertType) === "Batch Expiry Alert") {
        const key = `${(a.materialName || a.itemRef || "").trim().toLowerCase()}|${(a.plantLocation || "").trim().toLowerCase()}`;
        if (expiryMatKeys.has(key)) return false;
      }
      return true;
    });
    const activeAlertsCount = activeManualAlerts.length + expiryAlerts.length;

    const completedSlips = weighbridgeSlips.filter((s) => s.status === "Completed");
    const totalWeighedMT = completedSlips.reduce(
      (sum, s) => sum + Number(s.netWeightKg ?? s.net_weight ?? s.netWeight ?? 0) / 1000,
      0
    );

    const expiringWarranties = warranties.filter((w) => {
      const st = (w.status || "").toLowerCase();
      return st.includes("expir") || st.includes("lapse") || st.includes("due");
    }).length;

    const approvedVendors = vendors.filter(
      (v) => (v.status || "Active").toLowerCase() !== "suspended"
    ).length;

    const categoryDistribution = [
      { name: "Agri & Feedstock", count: agriItems.length, valueLakh: Number((agriValue / 100000).toFixed(2)) },
      { name: "Civil BOM", count: civilMaterials.length, valueLakh: Number((civilValue / 100000).toFixed(2)) },
      { name: "Fasteners", count: fasteners.length, valueLakh: Number((fastenerValue / 100000).toFixed(2)) },
      { name: "Piping & P&ID", count: pipingSpares.length, valueLakh: Number((pipingValue / 100000).toFixed(2)) }
    ];

    const healthyCount = Math.max(
      0,
      totalSkus - (lowStockAgri.length + lowStockFasteners.length + lowStockPiping.length + expiryAlerts.length)
    );

    const healthBreakdown = [
      { name: "Healthy Stock", value: healthyCount },
      { name: "Low / Reorder", value: lowStockAgri.length + lowStockFasteners.length + lowStockPiping.length },
      { name: "Expiry Watch", value: expiryAlerts.length }
    ].filter((d) => d.value > 0);

    return {
      totalSkus,
      totalValuation,
      lowStockCount: lowStockAgri.length + lowStockFasteners.length + lowStockPiping.length,
      expiryAlerts,
      activeAlertsCount,
      totalWeighedMT,
      pendingWeighbridge: weighbridgeSlips.filter((s) => (s.status || "").includes("Pending")).length,
      expiringWarranties,
      approvedVendors,
      categoryDistribution,
      healthBreakdown
    };
  }, [data]);

  const submodules = [
    {
      title: "Agri & Feedstock Stock",
      desc: "Seeds, bacterial inoculants, enzymes & batch expiry tracking",
      path: "/inventory/agri-stock",
      icon: Boxes,
      color: "#059669",
      bg: "#d1fae5",
      stat: `${data.agriItems.length} SKUs`
    },
    {
      title: "Plant Construction BOM",
      desc: "TMT rebar, M35 concrete, structural steel & RCC stage allocation",
      path: "/inventory/civil-bom",
      icon: Building2,
      color: "#2563eb",
      bg: "#dbeafe",
      stat: `${data.civilMaterials.length} Items`
    },
    {
      title: "Fasteners & Hardware",
      desc: "Anchor bolts, SS316 studs, flanges & structural hardware ledger",
      path: "/inventory/fasteners",
      icon: Wrench,
      color: "#d97706",
      bg: "#fef3c7",
      stat: `${data.fasteners.length} SKUs`
    },
    {
      title: "Piping & Instrumentation",
      desc: "P&ID valves, pressure gauges, SS316 pipes & gas skid spares",
      path: "/inventory/piping",
      icon: Gauge,
      color: "#7c3aed",
      bg: "#ede9fe",
      stat: `${data.pipingSpares.length} Spares`
    },
    {
      title: "Equipment Warranty",
      desc: "OEM warranty coverage, AMC renewals & lapse risk monitoring",
      path: "/inventory/warranty",
      icon: ShieldCheck,
      color: "#0284c7",
      bg: "#e0f2fe",
      stat: `${data.warranties.length} Assets`
    },
    {
      title: "Alerts & Expiry Center",
      desc: "Multi-tier expiry countdowns & low-stock reorder triggers",
      path: "/inventory/alerts",
      icon: AlertTriangle,
      color: "#dc2626",
      bg: "#fee2e2",
      stat: `${metrics.activeAlertsCount} Alerts`
    },
    {
      title: "Warehouse & Weighbridge",
      desc: "Gate scale gross/tare weighment slips & zone capacity telemetry",
      path: "/inventory/weightbridge",
      icon: Scale,
      color: "#0f766e",
      bg: "#ccfbf1",
      stat: `${data.weighbridgeSlips.length} Slips`
    },
    {
      title: "Vendor Management",
      desc: "Multi-tier supplier scorecards, SLA compliance & rate contracts",
      path: "/inventory/vendors",
      icon: Users,
      color: "#4338ca",
      bg: "#e0e7ff",
      stat: `${data.vendors.length} Vendors`
    }
  ];

  return (
    <div>
      {/* Header Row */}
      <div className="inv-header-section">
        <div className="inv-title-area">
          <h1>
            <TrendingUp size={24} color="#2563eb" />
            Inventory Management Dashboard
          </h1>
          <p className="inv-subtitle">
            Unified command view across agri-feedstock, construction BOM, P&ID spares, warranties, weighbridge operations, and supplier contracts.
          </p>
        </div>

        <div className="inv-header-actions">
          <button
            type="button"
            className="inv-btn-secondary"
            onClick={loadDashboardData}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "Syncing..." : "Refresh Live Data"}
          </button>
          {screenPerm?.canCreate && (
            <button
              type="button"
              className="inv-btn-primary"
              onClick={() => navigate("/inventory/agri-stock")}
            >
              Manage Stock Ledger <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="inv-kpi-grid">
        <div className="inv-kpi-card" style={{ cursor: "pointer" }} onClick={() => navigate("/inventory/agri-stock")}>
          <div className="inv-kpi-icon" style={{ background: "#eff6ff", color: "#2563eb" }}>
            <Boxes size={22} />
          </div>
          <div className="inv-kpi-info">
            <h3>Total Active SKUs</h3>
            <div className="inv-kpi-value">{metrics.totalSkus}</div>
            <p className="inv-kpi-subtext">Across 4 material ledgers</p>
          </div>
        </div>

        <div className="inv-kpi-card" style={{ cursor: "pointer" }} onClick={() => navigate("/inventory/civil-bom")}>
          <div className="inv-kpi-icon" style={{ background: "#ecfdf5", color: "#059669" }}>
            <IndianRupee size={22} />
          </div>
          <div className="inv-kpi-info">
            <h3>Estimated Stock Value</h3>
            <div className="inv-kpi-value">
              ₹{(metrics.totalValuation / 100000).toFixed(2)} L
            </div>
            <p className="inv-kpi-subtext">₹{Math.round(metrics.totalValuation).toLocaleString("en-IN")} on-hand</p>
          </div>
        </div>

        <div className="inv-kpi-card" style={{ cursor: "pointer" }} onClick={() => navigate("/inventory/alerts")}>
          <div className="inv-kpi-icon" style={{ background: "#fee2e2", color: "#dc2626" }}>
            <AlertTriangle size={22} />
          </div>
          <div className="inv-kpi-info">
            <h3>Alerts & Low Stock</h3>
            <div className="inv-kpi-value" style={{ color: metrics.activeAlertsCount + metrics.lowStockCount > 0 ? "#dc2626" : "#0f172a" }}>
              {metrics.activeAlertsCount} / {metrics.lowStockCount}
            </div>
            <p className="inv-kpi-subtext">Active expiry alerts / reorder SKUs</p>
          </div>
        </div>

        <div className="inv-kpi-card" style={{ cursor: "pointer" }} onClick={() => navigate("/inventory/weightbridge")}>
          <div className="inv-kpi-icon" style={{ background: "#f0fdfa", color: "#0f766e" }}>
            <Scale size={22} />
          </div>
          <div className="inv-kpi-info">
            <h3>Weighbridge Net Inward</h3>
            <div className="inv-kpi-value">{metrics.totalWeighedMT.toFixed(1)} MT</div>
            <p className="inv-kpi-subtext">
              {metrics.pendingWeighbridge} truck(s) pending tare • {metrics.approvedVendors} vendors
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="inv-dashboard-grid">
        <div className="inv-table-card" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
                SKU Distribution & Valuation (₹ Lakhs)
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                Inventory footprint across Agri, Civil BOM, Fasteners, and P&ID Spares
              </p>
            </div>
          </div>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.categoryDistribution} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="count" name="SKU Count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar yAxisId="right" dataKey="valueLakh" name="Value (₹ L)" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="inv-table-card" style={{ padding: "20px" }}>
          <div style={{ marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
              Stock Health & Expiry Risk
            </h3>
            <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
              Live split of healthy inventory, reorder thresholds, and expiry watch items
            </p>
          </div>
          <div style={{ width: "100%", height: 260 }}>
            {metrics.healthBreakdown.length === 0 ? (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                No inventory items available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.healthBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {metrics.healthBreakdown.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === "Healthy Stock"
                            ? "#10b981"
                            : entry.name === "Low / Reorder"
                            ? "#f59e0b"
                            : "#ef4444"
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Submodule Quick Navigation Grid */}
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: "0 0 14px 0" }}>
          Inventory Submodules
        </h3>
        <div className="inv-submodule-grid">
          {submodules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.path}
                className="inv-submodule-card"
                onClick={() => navigate(mod.path)}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      background: mod.bg,
                      color: mod.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "3px 9px",
                      borderRadius: "9999px",
                      background: "#f1f5f9",
                      color: "#334155"
                    }}
                  >
                    {mod.stat}
                  </span>
                </div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                  {mod.title}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.45 }}>
                  {mod.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Operational Feeds */}
      <div className="inv-dashboard-grid">
        <div className="inv-table-card" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
              <PackageX size={17} color="#dc2626" /> Expiry & Reorder Watchlist
            </h3>
            <button type="button" className="inv-btn-secondary" style={{ padding: "5px 10px", fontSize: "12px" }} onClick={() => navigate("/inventory/alerts")}>
              Open Alert Center
            </button>
          </div>
          {metrics.expiryAlerts.length === 0 ? (
            <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
              <CheckCircle2 size={24} color="#10b981" style={{ marginBottom: "6px" }} />
              <div>No urgent batch expiry alerts right now.</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {metrics.expiryAlerts.slice(0, 5).map(({ item, tier }) => (
                <div
                  key={item.id || item.sku}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc"
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{item.name}</div>
                    <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                      {item.sku} • {item.plantLocation || "Plant not specified"} • Exp: {item.expiryDate}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 9px",
                      borderRadius: "9999px",
                      background: tier.bg,
                      color: tier.color,
                      border: `1px solid ${tier.border}`,
                      whiteSpace: "nowrap"
                    }}
                  >
                    {tier.badgeText}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="inv-table-card" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
              <Truck size={17} color="#0f766e" /> Recent Weighbridge & Warranty Activity
            </h3>
            <button type="button" className="inv-btn-secondary" style={{ padding: "5px 10px", fontSize: "12px" }} onClick={() => navigate("/inventory/weightbridge")}>
              Open Weighbridge
            </button>
          </div>
          {data.weighbridgeSlips.length === 0 ? (
            <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
              <Clock size={24} color="#94a3b8" style={{ marginBottom: "6px" }} />
              <div>
                No weighbridge slips recorded yet. {metrics.expiringWarranties} equipment warranty item(s) flagged for review.
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {data.weighbridgeSlips.slice(0, 5).map((slip, idx) => (
                <div
                  key={slip.id || idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc"
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                      {slip.vehicleNo || slip.vehicle_no || "Truck"} — {slip.materialName || slip.material_name || "Biomass"}
                    </div>
                    <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                      {slip.supplier || "Supplier"} • Net: {(Number(slip.netWeightKg ?? slip.net_weight ?? slip.netWeight ?? 0) / 1000).toFixed(2)} MT
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 9px",
                      borderRadius: "9999px",
                      background: slip.status === "Completed" ? "#dcfce7" : "#fef3c7",
                      color: slip.status === "Completed" ? "#15803d" : "#b45309",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {slip.status || "Logged"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InventoryDashboard;
