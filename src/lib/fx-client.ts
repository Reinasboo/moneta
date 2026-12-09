"use client";

import { useEffect, useState } from "react";

export type FxRateState =
  | { status: "loading"; currency: string }
  | {
      status: "ready";
      currency: string;
      rate: string;
      date: string;
      source: string;
    }
  | { status: "error"; currency: string; error: string };

type FxRateResponse = {
  data: {
    base: string;
    quote: string;
    rate: string;
    date: string;
  };
  source: string;
  error?: string;
};

function isFxRateResponse(value: unknown): value is FxRateResponse {
  if (typeof value !== "object" || value === null) return false;
  const response = value as Record<string, unknown>;
  if (typeof response.data !== "object" || response.data === null) return false;
  const data = response.data as Record<string, unknown>;
  return (
    typeof data.base === "string" &&
    typeof data.quote === "string" &&
    typeof data.rate === "string" &&
    typeof data.date === "string" &&
    typeof response.source === "string"
  );
}

export function useFxRate(currencyInput: string): FxRateState {
  const currency = currencyInput.trim().toUpperCase();
  const [state, setState] = useState<FxRateState>({
    status: "loading",
    currency,
  });

  useEffect(() => {
    let active = true;
    if (currency === "USD") {
      setState({
        status: "ready",
        currency,
        rate: "1",
        date: new Date().toISOString().slice(0, 10),
        source: "identity",
      });
      return () => {
        active = false;
      };
    }

    setState({ status: "loading", currency });
    fetch(`/api/fx/rates?base=USD&quote=${encodeURIComponent(currency)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) {
          const error =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Exchange rates are temporarily unavailable.";
          throw new Error(error);
        }
        if (!isFxRateResponse(payload)) {
          throw new Error("The exchange-rate response was invalid.");
        }
        if (
          payload.data.base !== "USD" ||
          payload.data.quote !== currency ||
          !Number.isFinite(Number(payload.data.rate)) ||
          Number(payload.data.rate) <= 0
        ) {
          throw new Error("The exchange-rate response did not match the request.");
        }
        if (active) {
          setState({
            status: "ready",
            currency,
            rate: payload.data.rate,
            date: payload.data.date,
            source: payload.source,
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          currency,
          error:
            error instanceof Error
              ? error.message
              : "Exchange rates are temporarily unavailable.",
        });
      });

    return () => {
      active = false;
    };
  }, [currency]);

  return state.currency === currency
    ? state
    : { status: "loading", currency };
}

export async function assertSupportedCurrency(currencyInput: string) {
  const currency = currencyInput.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("Reporting currency must be a three-letter code.");
  }
  if (currency === "USD") return;

  const response = await fetch(
    `/api/fx/rates?base=USD&quote=${encodeURIComponent(currency)}`,
    { cache: "no-store" },
  );
  const payload: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Reporting currency could not be validated.";
    throw new Error(message);
  }
  if (
    !isFxRateResponse(payload) ||
    payload.data.base !== "USD" ||
    payload.data.quote !== currency ||
    !Number.isFinite(Number(payload.data.rate)) ||
    Number(payload.data.rate) <= 0
  ) {
    throw new Error("The exchange-rate response was invalid.");
  }
}
