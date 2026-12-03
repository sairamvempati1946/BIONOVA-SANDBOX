import React from "react";
import Sidebar from "../Sidebar.jsx";
import Header from "../Header.jsx";
import { Lock } from "lucide-react";
import "../../styles/InventoryManagement.css";
import { getScreenPermission } from "../../utils/permissions";
import MultiTierVendorDatabase from "./inventory/MultiTierVendorDatabase.jsx";

const VendorManagement = ({ onLogout }) => {
  const screenPerm = getScreenPermission("VENDOR_MANAGEMENT");

  if (!screenPerm.canView) {
    return (
      <div className="inv-container">
        <Sidebar onLogout={onLogout} />
        <div className="inv-main" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <Header title="Vendor Management" onLogout={onLogout} />
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "40px",
              textAlign: "center"
            }}
          >
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                backgroundColor: "#fee2e2",
                color: "#ef4444",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "20px",
                boxShadow: "0 10px 15px -3px rgba(239, 68, 68, 0.2)",
                border: "2px solid #fca5a5"
              }}
            >
              <Lock size={40} />
            </div>
            <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#0f172a", marginBottom: "8px" }}>
              Access Denied
            </h2>
            <p style={{ fontSize: "15px", color: "#64748b", maxWidth: "480px", lineHeight: "1.6" }}>
              You do not have permission to view Vendor Management. Please contact your administrator to request access.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="inv-container">
      <Sidebar onLogout={onLogout} />
      <div className="inv-main">
        <Header title="Vendor Management" onLogout={onLogout} />
        <div className="inv-content">
          <MultiTierVendorDatabase screenPerm={screenPerm} />
        </div>
      </div>
    </div>
  );
};

export default VendorManagement;
