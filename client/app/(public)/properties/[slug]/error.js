"use client";

import { useEffect } from "react";
import { PropertyDetailErrorState } from "@/components/public/PropertyDetailErrorState";

export default function PropertyDetailError({ error, reset }) {
  useEffect(() => {
    if (error && process.env.NODE_ENV !== "production") {
      console.error("Property detail route error:", error);
    }
  }, [error]);

  return (
    <PropertyDetailErrorState
      message="Something went wrong while loading this property listing. Please try again."
      onRetry={reset}
    />
  );
}
