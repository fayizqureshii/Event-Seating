"use client";

import { memo } from "react";
import type { KeyboardEvent } from "react";
import type { Seat } from "@/types/venue";

interface SeatComponentProps {
  seat: Seat;
  isSelected: boolean;
  isFocused: boolean;
  priceTierName: string;
  price: number;
  sectionLabel: string;
  rowIndex: number;
  onClick: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onKeyDown: (event: KeyboardEvent<SVGCircleElement>) => void;
}

const STATUS_COLORS: Record<Seat["status"], string> = {
  available: "#4ade80",
  reserved: "#fbbf24",
  sold: "#ef4444",
  held: "#a78bfa",
};

const STATUS_LABELS: Record<Seat["status"], string> = {
  available: "available",
  reserved: "reserved",
  sold: "sold",
  held: "held",
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function SeatComponentBase({
  seat,
  isSelected,
  isFocused,
  onClick,
  onFocus,
  onBlur,
  onKeyDown,
  priceTierName,
  price,
  sectionLabel,
  rowIndex,
}: SeatComponentProps) {
  const isSelectable = seat.status === "available";
  const priceLabel = currencyFormatter.format(price);
  const statusLabel = STATUS_LABELS[seat.status];
  const fillColor = isSelected ? "#3b82f6" : STATUS_COLORS[seat.status];
  const strokeColor = isFocused
    ? "#1e40af"
    : isSelected
    ? "#1e3a8a"
    : "#1f2937";

  return (
    <circle
      cx={seat.x}
      cy={seat.y}
      r={5}
      fill={fillColor}
      stroke={strokeColor}
      strokeWidth={isFocused ? 2.5 : 1.5}
      opacity={isSelectable ? 1 : 0.65}
      focusable="true"
      style={{
        cursor: isSelectable ? "pointer" : "not-allowed",
        transition: "stroke 0.2s ease, fill 0.2s ease",
      }}
      onClick={onClick}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Seat ${
        seat.col
      } in row ${rowIndex} of ${sectionLabel}. ${priceTierName} ${priceLabel}. Status: ${statusLabel}${
        isSelected ? ", selected" : ""
      }.`}
      aria-pressed={isSelected}
      aria-disabled={!isSelectable}
      data-seat-id={seat.id}
    />
  );
}

export const SeatComponent = memo(SeatComponentBase);

SeatComponent.displayName = "SeatComponent";
