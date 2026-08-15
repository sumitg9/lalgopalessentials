"use client";

import * as React from "react";

interface UseBarcodeScannerOptions {
  onScan: (code: string) => void;
  enabled?: boolean;
  minCharLength?: number;
  maxBufferTimeMs?: number;
}

/**
 * Global React hook for USB/Bluetooth HID hardware barcode scanners.
 * Listens for rapid keyboard buffer sequences terminated by Enter/Tab.
 * Protects active form inputs (input, textarea, select) from key interception.
 */
export function useBarcodeScanner({
  onScan,
  enabled = true,
  minCharLength = 3,
  maxBufferTimeMs = 50,
}: UseBarcodeScannerOptions) {
  const bufferRef = React.useRef<string>("");
  const lastKeyTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Check if user is actively typing inside a form input element
      const activeEl = document.activeElement;
      const isInputActive =
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          (activeEl as HTMLElement).isContentEditable);

      // If typing in input field, don't capture global HID scanner sequence
      if (isInputActive) return;

      const currentTime = Date.now();
      const timeDiff = currentTime - lastKeyTimeRef.current;
      lastKeyTimeRef.current = currentTime;

      // Reset buffer if elapsed time between keys is greater than maxBufferTimeMs
      if (timeDiff > maxBufferTimeMs && bufferRef.current.length > 0) {
        bufferRef.current = "";
      }

      if (e.key === "Enter" || e.key === "Tab") {
        if (bufferRef.current.length >= minCharLength) {
          e.preventDefault();
          const scannedCode = bufferRef.current.trim();
          bufferRef.current = "";
          onScan(scannedCode);
        } else {
          bufferRef.current = "";
        }
        return;
      }

      // Capture single character keypresses
      if (e.key.length === 1) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, minCharLength, maxBufferTimeMs, onScan]);
}
