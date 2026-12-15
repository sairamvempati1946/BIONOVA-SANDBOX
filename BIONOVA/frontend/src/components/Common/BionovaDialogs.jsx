import React, { useEffect } from "react";

/**
 * Bionova in-app dialog primitives (replacing browser window.alert/confirm).
 * BionovaAlertBanner: fixed top-center toast for success/warning/error.
 * BionovaConfirmDialog: styled confirmation modal (Cancel / Confirm).
 * Both render above page modals via high z-index.
 */
export function BionovaAlertBanner({ message, onClose, autoDismissMs = 6000 }) {
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => onClose && onClose(), autoDismissMs);
    return () => clearTimeout(t);
  }, [message, onClose, autoDismissMs]);

  if (!message) return null;
  const isError = /already|fail|error|required|must|invalid|duplicate|cannot|please/i.test(message);
  return (
    <div
      role="alert"
      style={{
        position: "fixed", top: "18px", left: "50%", transform: "translateX(-50%)",
        zIndex: 100001, maxWidth: "640px", width: "calc(100% - 32px)",
        backgroundColor: "#ffffff", border: `1px solid ${isError ? "#fca5a5" : "#bbf7d0"}`,
        borderLeft: `6px solid ${isError ? "#dc2626" : "#059669"}`,
        borderRadius: "12px", boxShadow: "0 18px 40px rgba(15,23,42,0.28)",
        padding: "14px 18px", display: "flex", alignItems: "flex-start", gap: "12px"
      }}
    >
      <div style={{ fontSize: "28px", lineHeight: 1, color: isError ? "#dc2626" : "#059669", fontWeight: 800 }}>
        {isError ? "!" : "✓"}
      </div>
      <div style={{ flex: 1, fontSize: "13.5px", fontWeight: 600, color: "#1e293b", paddingTop: "4px" }}>
        {message}
      </div>
      <button
        type="button"
        onClick={() => onClose && onClose()}
        style={{ background: "none", border: "none", color: "#64748b", fontWeight: 800, cursor: "pointer", fontSize: "15px", padding: "2px 4px" }}
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  );
}

/**
 * request: { message, title?, confirmText?, cancelText?, danger?, action }
 * Rendered once per screen; onConfirm executes request.action.
 */
export function BionovaConfirmDialog({ request, onCancel, onConfirm }) {
  if (!request) return null;
  const danger = request.danger !== false;
  return (
    <div
      style={{
        position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.55)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 100000, padding: "20px"
      }}
      onClick={() => onCancel && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "#ffffff", borderRadius: "16px", maxWidth: "460px", width: "100%",
          boxShadow: "0 24px 60px rgba(15,23,42,0.35)", overflow: "hidden"
        }}
      >
        <div style={{ backgroundColor: "#0f2a44", padding: "16px 20px" }}>
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#ffffff" }}>
            {request.title || "Please Confirm"}
          </h3>
        </div>
        <div style={{ padding: "20px", fontSize: "14px", color: "#334155", lineHeight: 1.55 }}>
          {request.message}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", padding: "0 20px 20px" }}>
          <button
            type="button"
            onClick={() => onCancel && onCancel()}
            style={{
              padding: "9px 18px", borderRadius: "10px", border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff", color: "#334155", fontWeight: 600, cursor: "pointer", fontSize: "13px"
            }}
          >
            {request.cancelText || "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => onConfirm && onConfirm()}
            style={{
              padding: "9px 18px", borderRadius: "10px", border: "none",
              backgroundColor: danger ? "#dc2626" : "#0f2a44", color: "#ffffff",
              fontWeight: 700, cursor: "pointer", fontSize: "13px"
            }}
          >
            {request.confirmText || (danger ? "Delete" : "Confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Small hook bundling the confirm + alert state used by every screen:
 *   const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
 *   ...replace native confirm flows with askConfirm(msg, action)
 *   ...replace native alerts with showAlert(msg)
 * Render: <BionovaAlertBanner .../> + <BionovaConfirmDialog .../> once.
 */
export function useBionovaDialogs() {
  const [confirmRequest, setConfirmRequest] = React.useState(null);
  const [alertMessage, setAlertMessage] = React.useState("");
  const askConfirm = React.useCallback((message, action, options = {}) => {
    setConfirmRequest({ message, action, ...options });
  }, []);
  const showAlert = React.useCallback((message) => setAlertMessage(String(message ?? "")), []);
  const clearAlert = React.useCallback(() => setAlertMessage(""), []);
  const handleCancelConfirm = React.useCallback(() => setConfirmRequest(null), []);
  const handleConfirm = React.useCallback(async () => {
    const action = confirmRequest?.action;
    setConfirmRequest(null);
    if (action) await action();
  }, [confirmRequest]);
  return { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm };
}
