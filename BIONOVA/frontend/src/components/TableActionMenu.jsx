import React, { useState, useRef, useEffect } from "react";
import { MoreVertical } from "lucide-react";

const TableActionMenu = ({ actions = [], buttonTitle = "Actions", buttonStyle = {} }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0, bottom: 0, openUp: false });
  const btnRef = useRef(null);

  const visibleActions = (actions || []).filter((a) => a && !a.hidden);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const handleScroll = () => setIsOpen(false);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [isOpen]);

  if (visibleActions.length === 0) {
    return null;
  }

  const handleToggle = (e) => {
    e.stopPropagation();
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const estimatedHeight = visibleActions.length * 38 + 16;
      const openUp = window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight;
      setMenuPos({
        top: rect.bottom + 4,
        bottom: window.innerHeight - rect.top + 4,
        right: Math.max(8, window.innerWidth - rect.right),
        openUp
      });
    }
    setIsOpen(true);
  };

  return (
    <div
      style={{ position: "relative", display: "inline-flex", justifyContent: "center" }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={btnRef}
        type="button"
        title={buttonTitle}
        aria-label={buttonTitle}
        aria-expanded={isOpen}
        onClick={handleToggle}
        style={{
          background: isOpen ? "#f1f5f9" : "transparent",
          border: "1px solid transparent",
          borderRadius: "6px",
          padding: "5px 7px",
          cursor: "pointer",
          color: "#475569",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "background-color 0.15s ease, color 0.15s ease",
          ...buttonStyle
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = "#f1f5f9";
          e.currentTarget.style.color = "#0f172a";
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "#475569";
          }
        }}
      >
        <MoreVertical size={17} />
      </button>

      {isOpen && (
        <>
          <div
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9998
            }}
          />
          <div
            role="menu"
            style={{
              position: "fixed",
              right: `${menuPos.right}px`,
              top: menuPos.openUp ? "auto" : `${menuPos.top}px`,
              bottom: menuPos.openUp ? `${menuPos.bottom}px` : "auto",
              minWidth: "165px",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.18), 0 4px 10px -4px rgba(15, 23, 42, 0.08)",
              padding: "5px",
              zIndex: 9999,
              display: "flex",
              flexDirection: "column",
              gap: "2px"
            }}
          >
            {visibleActions.map((action, idx) => {
              const Icon = action.icon;
              const isDanger = !!action.danger;
              const textColor = action.disabled
                ? "#94a3b8"
                : action.color || (isDanger ? "#dc2626" : "#334155");
              return (
                <button
                  key={`${action.label}-${idx}`}
                  type="button"
                  role="menuitem"
                  disabled={!!action.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (action.disabled) return;
                    setIsOpen(false);
                    if (action.onClick) action.onClick(e);
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    padding: "8px 11px",
                    border: "none",
                    borderRadius: "7px",
                    background: "transparent",
                    color: textColor,
                    fontSize: "13px",
                    fontWeight: 500,
                    textAlign: "left",
                    cursor: action.disabled ? "not-allowed" : "pointer",
                    transition: "background-color 0.15s ease",
                    whiteSpace: "nowrap"
                  }}
                  onMouseEnter={(e) => {
                    if (!action.disabled) {
                      e.currentTarget.style.backgroundColor = isDanger ? "#fef2f2" : "#f1f5f9";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  {Icon && <Icon size={15} style={{ flexShrink: 0 }} />}
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default TableActionMenu;
