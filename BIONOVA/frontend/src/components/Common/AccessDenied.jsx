import React from "react";
import { Lock } from "lucide-react";
import Sidebar from "../Sidebar.jsx";
import Header from "../Header.jsx";
import "../../styles/InventoryManagement.css";

/**
 * Reusable full-page Access Denied view for RBAC-restricted screens.
 */
const AccessDenied = ({
  title = "Access Denied",
  message = "You do not have permission to view this screen. Please contact your administrator to request access.",
  userRole,
  onLogout
}) => {
  return (
    <div className="inv-container">
      <Sidebar userRole={userRole} onLogout={onLogout} />
      <div
        className="inv-main"
        style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
      >
        <Header title={title} onLogout={onLogout} userRole={userRole} />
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
          <h2
            style={{
              fontSize: "24px",
              fontWeight: "800",
              color: "#0f172a",
              marginBottom: "8px"
            }}
          >
            Access Denied
          </h2>
          <p
            style={{
              fontSize: "15px",
              color: "#64748b",
              maxWidth: "480px",
              lineHeight: "1.6"
            }}
          >
            {message}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AccessDenied;
