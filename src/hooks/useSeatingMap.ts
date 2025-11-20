"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import type { Seat, VenueData } from "@/types/venue";

const MAX_SELECTIONS = 8;
const STORAGE_KEY = "selected-seats";

export function useSeatingMap(venueData: VenueData | null) {
  const [selectedSeats, setSelectedSeats] = useState<Set<string>>(new Set());
  const [focusedSeat, setFocusedSeat] = useState<Seat | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    let isMounted = true;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (seatId): seatId is string => typeof seatId === "string"
          );

          startTransition(() => {
            if (isMounted) {
              setSelectedSeats(new Set(cleaned));
            }
          });
        }
      }
    } catch (error) {
      console.error("Failed to load selections from localStorage:", error);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Save to localStorage whenever selections change
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(Array.from(selectedSeats))
      );
    } catch (error) {
      console.error("Failed to save selections to localStorage:", error);
    }
  }, [selectedSeats]);

  const toggleSeat = useCallback((seat: Seat) => {
    // Can't select sold, reserved, or held seats
    if (seat.status !== "available") {
      return;
    }

    setSelectedSeats((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(seat.id)) {
        newSet.delete(seat.id);
      } else if (newSet.size < MAX_SELECTIONS) {
        newSet.add(seat.id);
      }

      return newSet;
    });
  }, []);

  const clearSelections = useCallback(() => {
    setSelectedSeats(new Set());
  }, []);

  const getSelectedSeatsData = useCallback((): Seat[] => {
    if (!venueData) {
      return [];
    }

    const seats: Seat[] = [];

    venueData.sections.forEach((section) => {
      section.rows.forEach((row) => {
        row.seats.forEach((seat) => {
          if (selectedSeats.has(seat.id)) {
            seats.push(seat);
          }
        });
      });
    });

    return seats;
  }, [venueData, selectedSeats]);

  const getSubtotal = useCallback((): number => {
    if (!venueData) {
      return 0;
    }

    const seats = getSelectedSeatsData();
    return seats.reduce((sum, seat) => {
      const priceTier = venueData.priceTiers[seat.priceTier];
      return sum + (priceTier?.price || 0);
    }, 0);
  }, [venueData, getSelectedSeatsData]);

  return {
    selectedSeats,
    focusedSeat,
    setFocusedSeat,
    toggleSeat,
    clearSelections,
    getSelectedSeatsData,
    getSubtotal,
    maxSelections: MAX_SELECTIONS,
  };
}
