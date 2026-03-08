/**
 * ToastContainer — renders stacked toast notifications.
 */
import React from "react";

const TYPE_STYLES = {
    success: { bg: "rgba(21,128,61,0.95)", border: "#15803d", icon: "✅" },
    warn: { bg: "rgba(161,98,7,0.95)", border: "#a16207", icon: "⚠️" },
    error: { bg: "rgba(153,27,27,0.95)", border: "#991b1b", icon: "❌" },
    info: { bg: "rgba(30,58,138,0.95)", border: "#1e3a8a", icon: "ℹ️" },
};

export default function ToastContainer({ toasts, onRemove }) {
    if (!toasts.length) return null;
    return (
        <div style={{
            position: "fixed", bottom: "20px", right: "20px",
            zIndex: 9999, display: "flex", flexDirection: "column", gap: "8px",
            maxWidth: "360px",
        }}>
            {toasts.map(t => {
                const s = TYPE_STYLES[t.type] || TYPE_STYLES.info;
                return (
                    <div key={t.id} style={{
                        background: s.bg, border: `1px solid ${s.border}`,
                        borderRadius: "8px", padding: "12px 14px",
                        color: "#fff", fontSize: "13px", lineHeight: "1.5",
                        display: "flex", alignItems: "flex-start", gap: "10px",
                        boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
                        animation: "slideInToast 0.2s ease",
                    }}>
                        <span style={{ flexShrink: 0 }}>{s.icon}</span>
                        <span style={{ flex: 1 }}>{t.message}</span>
                        <button
                            onClick={() => onRemove(t.id)}
                            style={{ background: "none", border: "none", color: "rgba(255,255,255,0.7)", cursor: "pointer", fontSize: "16px", lineHeight: 1, padding: 0 }}
                        >✕</button>
                    </div>
                );
            })}
            <style>{`
        @keyframes slideInToast {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
        </div>
    );
}
