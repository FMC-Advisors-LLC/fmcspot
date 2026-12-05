"use client";

import React from "react";

interface FormFieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "tel" | "url" | "textarea" | "select" | "checkbox";
  value: string | boolean;
  onChange: (value: string) => void;
  placeholder?: string;
  helpText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  options?: Array<{ value: string; label: string }>;
}

export default function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  helpText,
  error,
  required = false,
  disabled = false,
  options = [],
}: FormFieldProps) {
  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    fontSize: 14,
    border: `1px solid ${error ? "#ef4444" : "#d1d5db"}`,
    borderRadius: 6,
    outline: "none",
    transition: "border-color 0.15s ease",
    backgroundColor: disabled ? "#f9fafb" : "white",
    cursor: disabled ? "not-allowed" : "text",
    opacity: disabled ? 0.6 : 1,
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: 500,
    color: "#374151",
  };

  const helpTextStyle: React.CSSProperties = {
    marginTop: 4,
    fontSize: 12,
    color: "#6b7280",
  };

  const errorStyle: React.CSSProperties = {
    marginTop: 4,
    fontSize: 12,
    color: "#ef4444",
  };

  const renderInput = () => {
    if (type === "textarea") {
      return (
        <textarea
          id={name}
          name={name}
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          rows={4}
          style={{ ...inputStyle, resize: "vertical", minHeight: 80 }}
        />
      );
    }

    if (type === "select") {
      return (
        <select
          id={name}
          name={name}
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={required}
          style={{ ...inputStyle, cursor: disabled ? "not-allowed" : "pointer" }}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (type === "checkbox") {
      return (
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: disabled ? "not-allowed" : "pointer" }}>
          <input
            type="checkbox"
            id={name}
            name={name}
            checked={value as boolean}
            onChange={(e) => onChange(e.target.checked ? "true" : "false")}
            disabled={disabled}
            style={{ width: 16, height: 16, cursor: "pointer" }}
          />
          <span style={{ fontSize: 14, color: "#374151" }}>{label}</span>
        </label>
      );
    }

    return (
      <input
        type={type}
        id={name}
        name={name}
        value={value as string}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        style={inputStyle}
        onFocus={(e) => {
          if (!disabled) e.currentTarget.style.borderColor = "#3b82f6";
        }}
        onBlur={(e) => {
          if (!disabled) e.currentTarget.style.borderColor = error ? "#ef4444" : "#d1d5db";
        }}
      />
    );
  };

  if (type === "checkbox") {
    return (
      <div style={{ marginBottom: 16 }}>
        {renderInput()}
        {helpText && <p style={helpTextStyle}>{helpText}</p>}
        {error && <p style={errorStyle}>{error}</p>}
      </div>
    );
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={name} style={labelStyle}>
        {label}
        {required && <span style={{ color: "#ef4444", marginLeft: 2 }}>*</span>}
      </label>
      {renderInput()}
      {helpText && !error && <p style={helpTextStyle}>{helpText}</p>}
      {error && <p style={errorStyle}>{error}</p>}
    </div>
  );
}
