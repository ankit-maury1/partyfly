"use client";

import { type ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}

export default function Modal({ isOpen, onClose, title, children, footer, size = "md" }: ModalProps) {
  if (!isOpen) return null;

  const maxWidth = size === "sm" ? "420px" : size === "lg" ? "720px" : "560px";

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div
        className="admin-modal"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="admin-modal-header">
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--admin-text)" }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="admin-btn-ghost"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
              fontSize: 18,
              border: "none",
              background: "transparent",
              color: "var(--admin-text-muted)",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="admin-modal-body">{children}</div>

        {/* Footer */}
        {footer && <div className="admin-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
