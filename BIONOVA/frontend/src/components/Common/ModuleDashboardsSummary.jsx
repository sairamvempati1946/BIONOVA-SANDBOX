import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  Truck,
  Sprout,
  ClipboardList,
  ArrowUpRight,
  RefreshCw,
  Building2,
  Globe
} from "lucide-react";
import { apiGet } from "../../utils/api";
import { getUserPlantScope } from "../../utils/plantContext";

const formatInrCompact = (amount) => {
  const num = Number(amount || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
};

/**
 * Shared Operations & Supply Chain Modules Dashboard Summary Widget.
 * - scope="PLANT": strictly displays stats for the user's assigned plant (or plantLocation prop).
 * - scope="ALL": displays consolidated enterprise-wide stats across all plants.
 */
const ModuleDashboardsSummary = ({
  scope = "PLANT",
  plantLocation = "",
  title = "Operational & Supply Chain Modules Overview",
  subtitle
}) => {
  const navigate = useNavigate();
  const plantScope = getUserPlantScope();
  const isAllScope = scope === "ALL";
  const effectivePlant = !isAllScope ? (plantLocation || plantScope.userPltNm || "") : "";

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("scope", isAllScope ? "ALL" : "PLANT");
      if (!isAllScope && effectivePlant) {
        params.set("plantLocation", effectivePlant);
      }
      const res = await apiGet(`/api/dashboard/modules-summary?${params.toString()}`);
      if (res && typeof res === "object") {
        setSummary(res);
        setLoadFailed(false);
      } else {
        setLoadFailed(true);
      }
    } catch (e) {
      console.warn("Failed to load modules summary:", e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  // Until the database-backed summary arrives, show a placeholder instead of
  // misleading zeroes that look like real (empty) database counts.
  const hasSummary = !!summary;
  const live = (value) => (hasSummary ? value : "—");

  useEffect(() => {
    loadSummary();
    const handleRefresh = () => loadSummary();
    window.addEventListener("bionova:refresh", handleRefresh);
    window.addEventListener("plantsUpdated", handleRefresh);
    return () => {
      window.removeEventListener("bionova:refresh", handleRefresh);
      window.removeEventListener("plantsUpdated", handleRefresh);
    };
  }, [isAllScope, effectivePlant]);

  const inv = summary?.inventory || {};
  const vis = summary?.visitors || {};
  const proc = summary?.procurement || {};
  const cmms = summary?.assetMaintenance || {};
  const disp = summary?.dispatchLogistics || {};
  const harv = summary?.harvesting || {};
  const dpr = summary?.dpr || {};

  const cards = [
    {
      key: "inventory",
      title: "Inventory Management",
      path: "/inventory/dashboard",
      icon: Boxes,
      color: "#2563eb",
      bg: "#eff6ff",
      primaryValue: live(`${inv.totalSkus ?? 0} SKUs`),
      primaryLabel: formatInrCompact(inv.estimatedStockValueInr),
      stats: [
        { label: "Alerts / Low", value: `${inv.activeAlerts ?? 0} / ${inv.lowStockCount ?? 0}` },
        { label: "Weighbridge", value: `${inv.weighbridgeNetMT ?? 0} MT` },
        { label: "Vendors", value: `${inv.vendorCount ?? 0}` }
      ]
    },
    {
      key: "harvesting",
      title: "Harvesting & Agro",
      path: "/harvesting/dashboard",
      icon: Sprout,
      color: "#059669",
      bg: "#ecfdf5",
      primaryValue: live(`${harv.harvestedMT ?? 0} MT`),
      primaryLabel: `${harv.totalBatches ?? 0} Cycles`,
      stats: [
        { label: "Blocks", value: `${harv.plantationParcels ?? 0} (${harv.totalAcreage ?? 0} Ac)` },
        { label: "Fleet Units", value: `${harv.machineryFleet ?? 0}` },
        { label: "Bunker Reserve", value: `${harv.bunkerReserveMT ?? 0} MT` }
      ]
    },
    {
      key: "procurement",
      title: "Procurement & POs",
      path: "/procurement/dashboard",
      icon: ShoppingCart,
      color: "#7c3aed",
      bg: "#f5f3ff",
      primaryValue: live(`${proc.totalPOs ?? 0} POs`),
      primaryLabel: formatInrCompact(proc.totalPoSpendInr),
      stats: [
        { label: "Pending PRs", value: `${proc.pendingPRs ?? 0}` },
        { label: "Active Vendors", value: `${proc.activeSuppliers ?? 0}` },
        { label: "GRNs Logged", value: `${proc.totalGRNs ?? 0}` }
      ]
    },
    {
      key: "assetMaintenance",
      title: "Asset Maintenance (CMMS)",
      path: "/asset-maintenance/dashboard",
      icon: Wrench,
      color: "#d97706",
      bg: "#fffbeb",
      primaryValue: live(`${cmms.totalAssets ?? 0} Assets`),
      primaryLabel: formatInrCompact(cmms.totalServicingCostInr),
      stats: [
        { label: "Operational", value: `${cmms.operationalAssets ?? 0}` },
        { label: "Breakdowns", value: `${cmms.activeBreakdowns ?? 0}` },
        { label: "Upcoming PM", value: `${cmms.upcomingPM ?? 0}` }
      ]
    },
    {
      key: "dispatchLogistics",
      title: "Fleet & Dispatch Logistics",
      path: "/dispatch-logistics/dashboard",
      icon: Truck,
      color: "#0284c7",
      bg: "#f0f9ff",
      primaryValue: live(`${disp.totalTrips ?? 0} Trips`),
      primaryLabel: `${disp.activeRoutes ?? 0} Routes`,
      stats: [
        { label: "In-Transit", value: `${disp.activeTransitTrips ?? 0}` },
        { label: "Drivers Ready", value: `${disp.availableDrivers ?? 0}/${disp.totalDrivers ?? 0}` },
        { label: "Weighed", value: `${disp.logisticsWeighbridgeMT ?? 0} MT` }
      ]
    },
    {
      key: "visitors",
      title: "Visitor & Gate Security",
      path: "/visitor-management/dashboard",
      icon: ShieldCheck,
      color: "#0f766e",
      bg: "#f0fdfa",
      primaryValue: live(`${vis.checkedIn ?? 0} Inside`),
      primaryLabel: `${vis.totalVisitors ?? 0} Total`,
      stats: [
        { label: "Pending", value: `${vis.pendingApprovals ?? 0}` },
        { label: "Overdue", value: `${vis.overdue ?? 0}` },
        { label: "Vehicles In", value: `${vis.vehiclesInside ?? 0}` }
      ]
    },
    {
      key: "dpr",
      title: "Daily Progress Report (DPR)",
      path: "/dpr",
      icon: ClipboardList,
      color: "#4338ca",
      bg: "#eef2ff",
      primaryValue: live(`${dpr.totalDprs ?? 0} Reports`),
      primaryLabel: `${dpr.approvedDprs ?? 0} Approved`,
      stats: [
        { label: "Pending", value: `${dpr.pendingDprs ?? 0}` },
        { label: "Returned/Rej", value: `${dpr.returnedDprs ?? 0}` }
      ]
    }
  ];

  // The backend re-derives scope from the logged-in employee even for
  // scope=ALL, so label the card with the *effective* scope it actually
  // counted (BN-QA-299), not a blanket "All Plants".
  const backendScope = summary?.effectivePlant || "";
  const badgeText = isAllScope
    ? (backendScope && backendScope !== "All Plants"
        ? `Scope: ${backendScope}`
        : `Enterprise Scope: All Plants (${summary?.totalPlants ?? "—"} Plants)`)
    : `Plant Scope: ${summary?.effectivePlant || effectivePlant || "Assigned Plant"}`;

  return (
    <div style={{
      backgroundColor: "#ffffff",
      border: "1px solid #e2e8f0",
      borderRadius: "14px",
      padding: "20px",
      marginTop: "20px",
      marginBottom: "20px",
      boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)"
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px",
        marginBottom: "16px"
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>
            {title}
          </h3>
          <p style={{ margin: "3px 0 0 0", fontSize: "12.5px", color: "#64748b" }}>
            {subtitle || (isAllScope
              ? "Live aggregated KPIs across all plants for Inventory, Harvesting, Supply Chain, Visitors & DPR"
              : "Live operational metrics scoped exclusively to your assigned plant across all modules")}
          </p>
          {loadFailed && !hasSummary && (
            <p style={{ margin: "4px 0 0 0", fontSize: "12.5px", color: "#b45309", fontWeight: 600 }}>
              Live database counts could not be loaded — values shown as “—”. Use Refresh to retry.
            </p>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 600,
            backgroundColor: isAllScope ? "#eef2ff" : "#ecfdf5",
            color: isAllScope ? "#4338ca" : "#047857",
            border: `1px solid ${isAllScope ? "#c7d2fe" : "#a7f3d0"}`
          }}>
            {isAllScope ? <Globe size={13} /> : <Building2 size={13} />}
            {badgeText}
          </span>
          <button
            type="button"
            onClick={loadSummary}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 11px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              color: "#334155",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            <RefreshCw size={13} />
            {loading ? "Syncing..." : "Refresh"}
          </button>
        </div>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: "14px"
      }}>
        {cards.map((card) => {
          const IconComp = card.icon;
          return (
            <div
              key={card.key}
              onClick={() => navigate(card.path)}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "15px",
                backgroundColor: "#fafcff",
                cursor: "pointer",
                transition: "all 0.2s ease",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = card.color;
                e.currentTarget.style.boxShadow = "0 6px 16px rgba(15, 23, 42, 0.06)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#e2e8f0";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    backgroundColor: card.bg,
                    color: card.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}>
                    <IconComp size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{card.title}</div>
                    <div style={{ fontSize: "11.5px", fontWeight: 600, color: card.color }}>{card.primaryLabel}</div>
                  </div>
                </div>
                <ArrowUpRight size={15} color="#94a3b8" />
              </div>

              <div style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", lineHeight: 1.1 }}>
                {card.primaryValue}
              </div>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                paddingTop: "10px",
                borderTop: "1px solid #e2e8f0"
              }}>
                {card.stats.map((s, idx) => (
                  <div key={idx} style={{
                    flex: "1 1 70px",
                    backgroundColor: "#ffffff",
                    border: "1px solid #f1f5f9",
                    borderRadius: "6px",
                    padding: "5px 8px"
                  }}>
                    <div style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 500 }}>{s.label}</div>
                    <div style={{ fontSize: "12.5px", color: "#1e293b", fontWeight: 700 }}>{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ModuleDashboardsSummary;
