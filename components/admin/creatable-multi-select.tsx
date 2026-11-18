"use client";

import { useEffect, useRef, useState, useId } from "react";
import { MdAdd, MdClose, MdKeyboardArrowDown, MdSearch, MdCheck, MdClear } from "react-icons/md";

export interface CreatableOption {
  label: string;
  value: string;
  icon?: string;
  description?: string;
}

interface CreatableMultiSelectProps {
  options: CreatableOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  emptyLabel?: string;
  onCreate?: (label: string) => Promise<CreatableOption | null>;
  disabled?: boolean;
  single?: boolean;
  maxItems?: number;
  className?: string;
  id?: string;
  /** When set, collapse tags after this many into a "+N more" chip */
  compactAfter?: number;
  /** When true, dropdown opens upward (useful inside tables near bottom) */
  dropUp?: boolean;
}

export default function CreatableMultiSelect({
  options,
  value = [],
  onChange,
  placeholder = "Select options...",
  emptyLabel = "No options found",
  onCreate,
  disabled = false,
  single = false,
  maxItems,
  className = "",
  id,
  compactAfter,
  dropUp = false,
}: CreatableMultiSelectProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoId = useId();
  const selectId = id || autoId;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredOptions = options.filter(
    (option) =>
      option.label.toLowerCase().includes(normalizedSearch) ||
      option.value.toLowerCase().includes(normalizedSearch)
  );

  const canCreate = Boolean(
    onCreate &&
      search.trim() &&
      !options.some(
        (option) =>
          option.label.toLowerCase() === normalizedSearch ||
          option.value.toLowerCase() === normalizedSearch
      )
  );

  useEffect(() => {
    function closeOnOutside(event: MouseEvent | TouchEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("touchstart", closeOnOutside);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("touchstart", closeOnOutside);
    };
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    } else {
      setSearch("");
    }
  }, [open]);

  function isSelected(val: string): boolean {
    return value.includes(val);
  }

  function toggle(option: CreatableOption) {
    if (single) {
      onChange(isSelected(option.value) ? [] : [option.value]);
      setOpen(false);
      return;
    }

    if (isSelected(option.value)) {
      onChange(value.filter((item) => item !== option.value));
    } else {
      if (maxItems && value.length >= maxItems) return;
      onChange([...value, option.value]);
    }
  }

  function remove(itemVal: string, event?: React.MouseEvent) {
    if (event) event.stopPropagation();
    onChange(value.filter((val) => val !== itemVal));
  }

  function clearAll(event?: React.MouseEvent) {
    if (event) event.stopPropagation();
    onChange([]);
  }

  function selectAllFiltered() {
    if (single) return;
    const newValues = Array.from(
      new Set([...value, ...filteredOptions.map((o) => o.value)])
    );
    if (maxItems) {
      onChange(newValues.slice(0, maxItems));
    } else {
      onChange(newValues);
    }
  }

  async function createOption() {
    if (!onCreate || !search.trim() || isCreating) return;
    setIsCreating(true);
    try {
      const created = await onCreate(search.trim());
      if (created) {
        if (single) {
          onChange([created.value]);
          setOpen(false);
        } else {
          onChange([...value, created.value]);
        }
        setSearch("");
      }
    } finally {
      setIsCreating(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (canCreate) {
        void createOption();
      } else if (filteredOptions.length === 1) {
        toggle(filteredOptions[0]);
      }
    }
  }

  // Find label and icon for a selected value
  function getDisplayOption(item: string): { label: string; icon?: string } {
    const found = options.find(
      (opt) =>
        opt.value === item ||
        opt.label.toLowerCase() === item.toLowerCase() ||
        (opt.value && item && opt.value.startsWith(`${item}-`)) ||
        (item && opt.value && item.startsWith(`${opt.value}-`))
    );
    return {
      label: found?.label || item,
      icon: found?.icon,
    };
  }

  return (
    <div
      ref={rootRef}
      className={`admin-creatable-select ${className}`}
      style={{
        position: "relative",
        width: "100%",
        zIndex: open ? 10000 : "auto",
      }}
    >
      <button
        id={selectId}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className="admin-input"
        style={{
          minHeight: 36,
          height: "auto",
          display: open ? "none" : "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
          paddingRight: 48,
          position: "relative",
          background: "var(--admin-surface)",
          borderColor: open ? "var(--admin-accent)" : "var(--admin-border)",
          boxShadow: open ? "0 0 0 2px var(--admin-accent-soft)" : "none",
          transition: "all 0.15s ease",
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {value.length > 0 ? (
          (() => {
            const showCount = compactAfter ?? value.length;
            const visibleValues = value.slice(0, showCount);
            const hiddenCount = value.length - visibleValues.length;
            return (
              <>
                {visibleValues.map((item) => {
                  const display = getDisplayOption(item);
                  return (
                    <span
                      key={item}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        borderRadius: 6,
                        padding: "3px 7px",
                        background: "var(--admin-accent-soft)",
                        color: "var(--admin-accent)",
                        border: "1px solid rgba(217, 70, 239, 0.25)",
                        fontSize: 12,
                        fontWeight: 500,
                        lineHeight: 1.2,
                        maxWidth: "100%",
                      }}
                    >
                      {display.icon && <span>{display.icon}</span>}
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {display.label}
                      </span>
                      {!disabled && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => remove(item, e)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              remove(item);
                            }
                          }}
                          aria-label={`Remove ${display.label}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            padding: 1,
                            marginLeft: 2,
                            borderRadius: 4,
                            opacity: 0.7,
                            transition: "opacity 0.15s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.7")}
                        >
                          <MdClose size={13} />
                        </span>
                      )}
                    </span>
                  );
                })}
                {hiddenCount > 0 && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      borderRadius: 6,
                      padding: "3px 7px",
                      background: "var(--admin-surface-hover)",
                      color: "var(--admin-text-muted)",
                      fontSize: 11,
                      fontWeight: 600,
                      lineHeight: 1.2,
                      whiteSpace: "nowrap",
                    }}
                  >
                    +{hiddenCount} more
                  </span>
                )}
              </>
            );
          })()
        ) : (
          <span style={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
            {placeholder}
          </span>
        )}

        <div
          style={{
            position: "absolute",
            right: 8,
            top: "50%",
            transform: "translateY(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          {value.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={clearAll}
              title="Clear all"
              aria-label="Clear all"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                padding: 2,
                color: "var(--admin-text-muted)",
                borderRadius: 4,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--admin-danger)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--admin-text-muted)")}
            >
              <MdClear size={16} />
            </span>
          )}
          <MdKeyboardArrowDown
            size={20}
            style={{
              color: "var(--admin-text-muted)",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.2s ease",
            }}
          />
        </div>
      </button>

      {/* Inline search input — replaces the trigger when open */}
      {open && !disabled && (
        <div
          className="admin-input"
          style={{
            minHeight: 36,
            display: "flex",
            alignItems: "center",
            gap: 6,
            position: "relative",
            background: "var(--admin-surface)",
            borderColor: "var(--admin-accent)",
            boxShadow: "0 0 0 2px var(--admin-accent-soft)",
            padding: 0,
            overflow: "hidden",
          }}
        >
          <MdSearch
            size={16}
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--admin-text-muted)",
              pointerEvents: "none",
            }}
          />
          <input
            ref={inputRef}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={onCreate ? "Search or type to create..." : "Search..."}
            style={{
              width: "100%",
              height: "100%",
              minHeight: 34,
              padding: "6px 36px 6px 32px",
              fontSize: 13,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--admin-text)",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {search && (
              <span
                role="button"
                tabIndex={0}
                onClick={() => setSearch("")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  cursor: "pointer",
                  color: "var(--admin-text-muted)",
                  padding: 1,
                }}
              >
                <MdClose size={14} />
              </span>
            )}
            <MdKeyboardArrowDown
              size={20}
              style={{
                color: "var(--admin-text-muted)",
                transform: "rotate(180deg)",
                transition: "transform 0.2s ease",
                cursor: "pointer",
              }}
              onClick={() => setOpen(false)}
            />
          </div>
        </div>
      )}

      {open && !disabled && (
        <div
          role="listbox"
          className="admin-creatable-dropdown"
          style={{
            position: "absolute",
            zIndex: 9999,
            ...(dropUp
              ? { bottom: "calc(100% + 4px)" }
              : { top: "calc(100% + 4px)" }),
            left: 0,
            right: 0,
            padding: 6,
            border: "1px solid var(--admin-border-hover)",
            borderRadius: 10,
            background: "var(--admin-bg-alt)",
            boxShadow: "var(--admin-shadow-lg)",
          }}
        >
          {/* Controls bar: counter & quick select/clear */}
          {!single && options.length > 2 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "4px 6px 6px",
                fontSize: 11,
                color: "var(--admin-text-muted)",
                borderBottom: "1px solid var(--admin-border)",
                marginBottom: 4,
              }}
            >
              <span>
                {value.length} selected · {filteredOptions.length} available
              </span>
              <div style={{ display: "flex", gap: 10 }}>
                {filteredOptions.length > 0 && (
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--admin-accent)",
                      cursor: "pointer",
                      fontSize: 11,
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    Select visible
                  </button>
                )}
                {value.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--admin-text-muted)",
                      cursor: "pointer",
                      fontSize: 11,
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options list */}
          <div
            style={{
              maxHeight: 200,
              overflowY: "auto",
              overscrollBehavior: "contain",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {filteredOptions.map((option) => {
              const selected = isSelected(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggle(option)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "8px 10px",
                    border: 0,
                    borderRadius: 8,
                    background: selected ? "var(--admin-accent-soft)" : "transparent",
                    color: selected ? "var(--admin-accent)" : "var(--admin-text)",
                    cursor: "pointer",
                    textAlign: "left",
                    fontSize: 13,
                    fontWeight: selected ? 600 : 400,
                    transition: "all 0.12s ease",
                  }}
                  onMouseEnter={(e) => {
                    if (!selected) {
                      e.currentTarget.style.background = "var(--admin-surface-hover)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!selected) {
                      e.currentTarget.style.background = "transparent";
                    }
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    {option.icon && <span style={{ fontSize: 15 }}>{option.icon}</span>}
                    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {option.label}
                      </span>
                      {option.description && (
                        <span style={{ fontSize: 11, color: "var(--admin-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {option.description}
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 4,
                      border: `1.5px solid ${selected ? "var(--admin-accent)" : "var(--admin-border-hover)"}`,
                      background: selected ? "var(--admin-accent)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      transition: "all 0.12s ease",
                    }}
                  >
                    {selected && <MdCheck size={14} color="#ffffff" />}
                  </div>
                </button>
              );
            })}

            {!filteredOptions.length && !canCreate && (
              <div
                style={{
                  padding: "16px 12px",
                  color: "var(--admin-text-muted)",
                  fontSize: 13,
                  textAlign: "center",
                }}
              >
                {emptyLabel}
              </div>
            )}

            {canCreate && (
              <button
                type="button"
                onClick={() => void createOption()}
                disabled={isCreating}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 6,
                  padding: "10px 12px",
                  border: "1px dashed var(--admin-accent)",
                  borderRadius: 8,
                  background: "var(--admin-accent-soft)",
                  color: "var(--admin-accent)",
                  cursor: isCreating ? "not-allowed" : "pointer",
                  textAlign: "center",
                  fontSize: 13,
                  fontWeight: 600,
                  transition: "all 0.15s ease",
                }}
              >
                {isCreating ? (
                  <>
                    <span className="admin-spinner" style={{ width: 14, height: 14 }} />
                    Creating “{search.trim()}”...
                  </>
                ) : (
                  <>
                    <MdAdd size={18} />
                    Create “{search.trim()}”
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
