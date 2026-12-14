import React, { useMemo } from "react";
import {
  ShoppingCart,
  FileCheck,
  Truck,
  Plus,
  ArrowRight,
  IndianRupee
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

const STATUS_COLORS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444"];

const getPoTotal = (po) => {
  if (po.totalAmount !== undefined && po.totalAmount !== null) return Number(po.totalAmount) || 0;
  if (Array.isArray(po.items)) {
    return po.items.reduce((sum, it) => sum + (Number(it.lineTotal) || Number(it.qty || 0) * Number(it.unitPrice || 0)), 0);
  }
  return 0;
};

const ProcurementDashboard = ({
  purchaseOrders = [],
  requisitions = [],
  suppliers = [],
  deliveryNotes = [],
  onNavigateTab,
  onOpenCreatePO,
  onOpenCreatePR,
  onOpenCreateSupplier,
  onOpenCreateGRN
}) => {
  const stats = useMemo(() => {
    const totalSpend = purchaseOrders.reduce((sum, po) => sum + getPoTotal(po), 0);
    const pendingPrs = requisitions.filter((r) => {
      const status = String(r.status || "").trim().toLowerCase();
      return status === "pending" || status.startsWith("pending ");
    }).length;
    const approvedVendors = suppliers.filter((s) => (s.status || "Active").toLowerCase() === "active").length;
    const passedGrns = deliveryNotes.filter((g) => (g.inspectionStatus || "").toLowerCase().includes("pass")).length;

    const poStatusMap = {};
    purchaseOrders.forEach((po) => {
      const st = po.status || "Issued";
      poStatusMap[st] = (poStatusMap[st] || 0) + 1;
    });
    const poStatusChart = Object.entries(poStatusMap).map(([name, value]) => ({ name, value }));

    const moduleVolumeChart = [
      { name: "POs", count: purchaseOrders.length },
      { name: "Requisitions", count: requisitions.length },
      { name: "Suppliers", count: suppliers.length },
      { name: "GRN Notes", count: deliveryNotes.length }
    ];

    return {
      totalSpend,
      pendingPrs,
      approvedVendors,
      passedGrns,
      poStatusChart,
      moduleVolumeChart
    };
  }, [purchaseOrders, requisitions, suppliers, deliveryNotes]);

  return (
    <div>
      {/* Quick Action Strip */}
      <div className="sco-dashboard-grid-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("pos")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Purchase Orders</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{purchaseOrders.length}</div>
              <div style={{ fontSize: "12px", color: "#2563eb", fontWeight: 600 }}>₹{stats.totalSpend.toLocaleString("en-IN")} total</div>
            </div>
            <button type="button" className="sco-btn-primary" onClick={(e) => { e.stopPropagation(); onOpenCreatePO(); }}>
              <Plus size={15} /> New PO
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("requisitions")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Requisitions (PR)</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{requisitions.length}</div>
              <div style={{ fontSize: "12px", color: "#d97706", fontWeight: 600 }}>{stats.pendingPrs} pending approval</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreatePR(); }}>
              <Plus size={15} /> Raise PR
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("vendors")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Supplier Directory</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{suppliers.length}</div>
              <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 600 }}>{stats.approvedVendors} active approved</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateSupplier(); }}>
              <Plus size={15} /> Onboard
            </button>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0, cursor: "pointer" }} onClick={() => onNavigateTab("deliveries")}>
          <div className="sco-card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>GRN & Deliveries</div>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>{deliveryNotes.length}</div>
              <div style={{ fontSize: "12px", color: "#7c3aed", fontWeight: 600 }}>{stats.passedGrns} QC passed</div>
            </div>
            <button type="button" className="sco-btn-secondary" onClick={(e) => { e.stopPropagation(); onOpenCreateGRN(); }}>
              <Plus size={15} /> Log GRN
            </button>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="sco-dashboard-grid">
        <div className="sco-card" style={{ marginBottom: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <IndianRupee size={18} color="#2563eb" /> Procurement Pipeline Volume
            </h3>
          </div>
          <div className="sco-card-body" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.moduleVolumeChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Bar dataKey="count" name="Records" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <ShoppingCart size={18} color="#10b981" /> Purchase Order Status Mix
            </h3>
          </div>
          <div className="sco-card-body" style={{ height: 270 }}>
            {stats.poStatusChart.length === 0 ? (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                No Purchase Orders generated yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.poStatusChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {stats.poStatusChart.map((entry, idx) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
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

      {/* Recent Orders & Pending PRs */}
      <div className="sco-dashboard-grid">
        <div className="sco-card" style={{ marginBottom: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <FileCheck size={18} color="#d97706" /> Pending Purchase Requisitions
            </h3>
            <button type="button" className="sco-btn-secondary" onClick={() => onNavigateTab("requisitions")}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          <div className="sco-card-body">
            {stats.pendingPrs === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: "20px", fontSize: "13px" }}>
                No pending purchase requisitions.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {requisitions.filter((r) => {
                  const status = String(r.status || "").trim().toLowerCase();
                  return status === "pending" || status.startsWith("pending ");
                }).slice(0, 5).map((pr, idx) => (
                  <div key={pr.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: "8px", background: "#f8fafc" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>{pr.prNumber || `PR-${idx + 1}`} — {pr.department || "Operations"}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{pr.plantFacility || "Plant not specified"} • Priority: {pr.priority || "Normal"}</div>
                    </div>
                    <span className={`sco-badge ${(pr.status || "").toLowerCase().includes("approv") && !(pr.status || "").toLowerCase().includes("pending") ? "badge-green" : "badge-amber"}`}>
                      {pr.status || "Pending Approval"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="sco-card" style={{ marginBottom: 0 }}>
          <div className="sco-card-header">
            <h3 className="sco-card-title">
              <Truck size={18} color="#7c3aed" /> Recent Purchase Orders & Deliveries
            </h3>
            <button type="button" className="sco-btn-secondary" onClick={() => onNavigateTab("pos")}>
              Open PO Ledger <ArrowRight size={14} />
            </button>
          </div>
          <div className="sco-card-body">
            {purchaseOrders.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: "20px", fontSize: "13px" }}>
                No purchase orders issued yet.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {purchaseOrders.slice(0, 5).map((po, idx) => (
                  <div key={po.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: "8px", background: "#f8fafc" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>{po.poNumber || `PO-${idx + 1}`} — {po.supplierName || "Supplier"}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{po.plantFacility || "Plant not specified"} • ₹{getPoTotal(po).toLocaleString("en-IN")}</div>
                    </div>
                    <span className="sco-badge badge-blue">{po.status || "Issued"}</span>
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

export default ProcurementDashboard;
