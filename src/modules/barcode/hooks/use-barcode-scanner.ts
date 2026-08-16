"use client";

import * as React from "react";

/**
 * Generates an instant Web Audio API beep sound for hardware/camera scan feedback.
 */
export function playBarcodeBeep(type: "success" | "error" = "success") {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      // Pleasant high-pitch cash register scanner chirp (1750Hz -> 0.08s)
      osc.type = "sine";
      osc.frequency.setValueAtTime(1750, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    } else {
      // Low dual error buzz (300Hz -> 0.15s)
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.15);
    }
  } catch (_e) {
    // Audio context may be restricted by browser until first user interaction
  }
}

interface UseBarcodeScannerOptions {
  onScan: (code: string) => void;
  enabled?: boolean;
  minCharLength?: number;
  maxBufferTimeMs?: number;
  playSound?: boolean;
}

/**
 * Universal Hardware Barcode Scanner Hook for USB, 2.4GHz Wireless, and Bluetooth HID Scanners.
 *
 * How Hardware Scanners Work:
 * 1. Hardware scanners act like high-speed keyboards (keystrokes arriving < 80ms apart).
 * 2. They terminate the sequence with an `Enter` (or `Tab`) key.
 *
 * This hook automatically differentiates between:
 * - A high-speed hardware scanner scan (inter-character timing < 120ms) -> Captures barcode automatically everywhere on page.
 * - Normal human keyboard typing (> 120ms between keys) -> Lets user type in inputs uninterrupted.
 */
export function useBarcodeScanner({
  onScan,
  enabled = true,
  minCharLength = 3,
  maxBufferTimeMs = 120, // generous tolerance for wireless 2.4G & Bluetooth scanners
  playSound = true,
}: UseBarcodeScannerOptions) {
  const bufferRef = React.useRef<string>("");
  const keyTimestampsRef = React.useRef<number[]>([]);
  const lastKeyTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore navigation / modifier keys
      if (
        e.key === "Shift" ||
        e.key === "Control" ||
        e.key === "Alt" ||
        e.key === "Meta" ||
        e.key === "CapsLock" ||
        e.key === "Escape"
      ) {
        return;
      }

      const now = Date.now();
      const timeSinceLastKey = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      // 1. If too much time has elapsed since previous keystroke, reset the scanner buffer
      if (timeSinceLastKey > maxBufferTimeMs && bufferRef.current.length > 0) {
        bufferRef.current = "";
        keyTimestampsRef.current = [];
      }

      // 2. Handle Scanner Terminator (Enter or Tab)
      if (e.key === "Enter" || e.key === "Tab") {
        const candidate = bufferRef.current.trim();
        const timestamps = keyTimestampsRef.current;

        // Verify if characters arrived at hardware scanner speeds
        let isScannerSpeed = true;
        if (timestamps.length >= 2) {
          const totalDuration = timestamps[timestamps.length - 1] - timestamps[0];
          const avgInterval = totalDuration / (timestamps.length - 1);
          // Human typing is typically > 150ms per key; hardware scanner is < 90ms per key
          isScannerSpeed = avgInterval < 120;
        }

        // Also check if no text input is focused (e.g. cashier clicked anywhere on screen)
        const activeEl = document.activeElement;
        const isInputFocused =
          activeEl &&
          (activeEl.tagName === "INPUT" ||
            activeEl.tagName === "TEXTAREA" ||
            (activeEl as HTMLElement).isContentEditable);

        if (candidate.length >= minCharLength && (isScannerSpeed || !isInputFocused)) {
          e.preventDefault();
          e.stopPropagation();

          // Clear buffer
          bufferRef.current = "";
          keyTimestampsRef.current = [];

          // Play scan chirp
          if (playSound) {
            playBarcodeBeep("success");
          }

          // If an input was focused and filled by the scanner, clear it so it doesn't leave trailing text
          if (isInputFocused && activeEl instanceof HTMLInputElement) {
            if (activeEl.type === "search" || activeEl.type === "text") {
              activeEl.value = "";
              activeEl.blur(); // Release focus to keep POS responsive
            }
          }

          onScan(candidate);
          return;
        }

        // Reset buffer if not meeting criteria
        bufferRef.current = "";
        keyTimestampsRef.current = [];
        return;
      }

      // 3. Accumulate single printable characters
      if (e.key.length === 1) {
        bufferRef.current += e.key;
        keyTimestampsRef.current.push(now);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true); // Use capture phase to intercept before inputs
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [enabled, minCharLength, maxBufferTimeMs, playSound, onScan]);
}
