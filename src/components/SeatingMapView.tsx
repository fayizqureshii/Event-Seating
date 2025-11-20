"use client";

import { useCallback, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import { SeatComponent } from "@/components/SeatComponent";
import { useSeatingMap } from "@/hooks/useSeatingMap";
import type { Seat, SeatStatus, VenueData } from "@/types/venue";

type SeatMeta = {
  seat: Seat;
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
  priceTierName: string;
  price: number;
};

const STATUS_LABELS: Record<SeatStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  held: "Held",
};

const STATUS_FEEDBACK: Record<Exclude<SeatStatus, "available">, string> = {
  reserved: "This seat is already reserved.",
  sold: "This seat has been sold.",
  held: "This seat is currently on hold.",
};

const STATUS_COLORS: Record<SeatStatus, string> = {
  available: "#4ade80",
  reserved: "#fbbf24",
  sold: "#ef4444",
  held: "#a78bfa",
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

interface SeatingMapViewProps {
  venue: VenueData;
}

export function SeatingMapView({ venue }: SeatingMapViewProps) {
  const [activeSeatId, setActiveSeatId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const {
    selectedSeats,
    focusedSeat,
    setFocusedSeat,
    toggleSeat,
    clearSelections,
    maxSelections,
  } = useSeatingMap(venue);

  const seatMetaMap = useMemo(() => {
    const map = new Map<string, SeatMeta>();

    venue.sections.forEach((section) => {
      section.rows.forEach((row) => {
        row.seats.forEach((seat) => {
          const tier = venue.priceTiers[String(seat.priceTier)];
          map.set(seat.id, {
            seat,
            sectionId: section.id,
            sectionLabel: section.label,
            rowIndex: row.index,
            priceTierName: tier?.name ?? `Tier ${seat.priceTier}`,
            price: tier?.price ?? 0,
          });
        });
      });
    });

    return map;
  }, [venue]);

  const seatsWithMeta = useMemo(
    () => Array.from(seatMetaMap.values()),
    [seatMetaMap]
  );

  const selectedSeatMetas = useMemo(() => {
    return Array.from(selectedSeats)
      .map((seatId) => seatMetaMap.get(seatId))
      .filter((meta): meta is SeatMeta => Boolean(meta));
  }, [seatMetaMap, selectedSeats]);

  const subtotal = useMemo(
    () => selectedSeatMetas.reduce((total, seat) => total + seat.price, 0),
    [selectedSeatMetas]
  );

  const activeSeat = useMemo(() => {
    const prioritizedId = activeSeatId ?? focusedSeat?.id ?? null;
    if (!prioritizedId) return null;
    return seatMetaMap.get(prioritizedId) ?? null;
  }, [activeSeatId, focusedSeat, seatMetaMap]);

  const handleSeatFocus = useCallback(
    (seatMeta: SeatMeta) => {
      setActiveSeatId(seatMeta.seat.id);
      setFocusedSeat(seatMeta.seat);
    },
    [setFocusedSeat]
  );

  const handleSeatBlur = useCallback(
    (seatMeta: SeatMeta) => {
      setFocusedSeat((current) =>
        current?.id === seatMeta.seat.id ? null : current
      );
    },
    [setFocusedSeat]
  );

  const handleSeatSelection = useCallback(
    (seatMeta: SeatMeta) => {
      handleSeatFocus(seatMeta);

      if (seatMeta.seat.status !== "available") {
        setFeedback(STATUS_FEEDBACK[seatMeta.seat.status]);
        return;
      }

      const alreadySelected = selectedSeats.has(seatMeta.seat.id);
      if (!alreadySelected && selectedSeats.size >= maxSelections) {
        setFeedback(`You can select up to ${maxSelections} seats.`);
        return;
      }

      toggleSeat(seatMeta.seat);
      setFeedback(null);
    },
    [handleSeatFocus, maxSelections, selectedSeats, toggleSeat]
  );

  const handleRemoveSeat = useCallback(
    (seatMeta: SeatMeta) => {
      toggleSeat(seatMeta.seat);
      setFeedback(null);

      if (activeSeatId === seatMeta.seat.id) setActiveSeatId(null);

      setFocusedSeat((current) =>
        current?.id === seatMeta.seat.id ? null : current
      );
    },
    [activeSeatId, setFocusedSeat, toggleSeat]
  );

  const handleSeatKeyDown = useCallback(
    (seatMeta: SeatMeta, event: KeyboardEvent<SVGCircleElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleSeatSelection(seatMeta);
      }
    },
    [handleSeatSelection]
  );

  const clearAllSelections = useCallback(() => {
    clearSelections();
    setFeedback(null);
  }, [clearSelections]);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100 sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:flex-row">
        <section className="flex-1 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-slate-950/50 backdrop-blur-sm">
          <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-widest text-slate-400">
                {venue.name}
              </p>
              <h1 className="text-3xl font-semibold text-white">
                Select your seats
              </h1>
            </div>
            <p className="text-sm text-slate-400">
              Map size: {venue.map.width} × {venue.map.height}px
            </p>
          </header>

          <div className="mt-6 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/60">
            <div className="relative w-full">
              <svg
                viewBox={`0 0 ${venue.map.width} ${venue.map.height}`}
                role="group"
                aria-label="Event seating chart"
                className="h-full w-full"
              >
                {seatsWithMeta.map((seatMeta) => (
                  <SeatComponent
                    key={seatMeta.seat.id}
                    seat={seatMeta.seat}
                    isSelected={selectedSeats.has(seatMeta.seat.id)}
                    isFocused={focusedSeat?.id === seatMeta.seat.id}
                    priceTierName={seatMeta.priceTierName}
                    price={seatMeta.price}
                    sectionLabel={seatMeta.sectionLabel}
                    rowIndex={seatMeta.rowIndex}
                    onClick={() => handleSeatSelection(seatMeta)}
                    onFocus={() => handleSeatFocus(seatMeta)}
                    onBlur={() => handleSeatBlur(seatMeta)}
                    onKeyDown={(event) => handleSeatKeyDown(seatMeta, event)}
                  />
                ))}
              </svg>
            </div>
          </div>

          <div className="mt-5 grid gap-3 text-sm text-slate-300 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(STATUS_COLORS).map(([status, color]) => (
              <div key={status} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-3 w-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span>{STATUS_LABELS[status as SeatStatus]}</span>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-3 w-3 rounded-full bg-blue-500"
              />
              <span>Selected</span>
            </div>
          </div>
        </section>

        <aside className="w-full shrink-0 space-y-5 lg:w-80">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg shadow-slate-950/40">
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Seat details
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Click or focus a seat to inspect its details.
                </p>
              </div>
              {activeSeat ? (
                <span className="inline-flex rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-blue-200">
                  {activeSeat.priceTierName}
                </span>
              ) : null}
            </header>

            <div className="mt-4 space-y-3 text-sm">
              {activeSeat ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Section</span>
                    <span className="font-medium text-white">
                      {activeSeat.sectionLabel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Row</span>
                    <span className="font-medium text-white">
                      {activeSeat.rowIndex}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Seat</span>
                    <span className="font-medium text-white">
                      {activeSeat.seat.col}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status</span>
                    <span className="font-medium text-white">
                      {STATUS_LABELS[activeSeat.seat.status]}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-white">
                    <span>Price</span>
                    <span>{currencyFormatter.format(activeSeat.price)}</span>
                  </div>
                </>
              ) : (
                <p className="text-slate-400">
                  No seat selected yet. Choose a seat to view its information
                  here.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg shadow-slate-950/40">
            <header className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Your selection
              </h2>
              <span className="text-sm text-slate-400">
                {selectedSeatMetas.length} / {maxSelections}
              </span>
            </header>

            <div className="mt-4 space-y-4">
              <div className="space-y-2">
                <ul className="space-y-2 text-sm" aria-live="polite">
                  {selectedSeatMetas.length === 0 ? (
                    <li className="text-slate-500">
                      You haven&apos;t selected any seats yet.
                    </li>
                  ) : (
                    selectedSeatMetas.map((seat) => (
                      <li
                        key={seat.seat.id}
                        className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-white">
                            {seat.sectionLabel} · Row {seat.rowIndex} · Seat{" "}
                            {seat.seat.col}
                          </p>
                          <p className="text-xs text-slate-400">
                            {seat.priceTierName}
                          </p>
                        </div>
                        <div className="text-sm font-semibold text-white">
                          {currencyFormatter.format(seat.price)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSeat(seat)}
                          className="h-8 rounded-full border border-slate-700 px-3 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                          aria-label={`Remove seat ${seat.sectionLabel}, row ${seat.rowIndex}, seat ${seat.seat.col}`}
                        >
                          Remove
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              {feedback ? (
                <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
                  {feedback}
                </p>
              ) : null}

              <div className="flex items-center justify-between text-base font-semibold text-white">
                <span>Subtotal</span>
                <span>{currencyFormatter.format(subtotal)}</span>
              </div>

              <button
                type="button"
                onClick={clearAllSelections}
                disabled={selectedSeatMetas.length === 0}
                className="w-full rounded-full bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
              >
                Clear selection
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
