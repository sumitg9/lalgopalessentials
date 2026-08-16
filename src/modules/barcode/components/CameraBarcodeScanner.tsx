"use client";

import * as React from "react";
import { Camera, AlertTriangle, Flashlight, Volume2, VolumeX, Keyboard, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { playBarcodeBeep } from "../hooks/use-barcode-scanner";

interface CameraBarcodeScannerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScan?: (code: string) => void;
  onDetected?: (code: string) => void;
}

export function CameraBarcodeScanner({ open, onOpenChange, onScan, onDetected }: CameraBarcodeScannerProps) {
  const [cameras, setCameras] = React.useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = React.useState<string>("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isScanning, setIsScanning] = React.useState<boolean>(false);
  const [torchOn, setTorchOn] = React.useState<boolean>(false);
  const [hasTorch, setHasTorch] = React.useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(true);
  const [manualCode, setManualCode] = React.useState<string>("");
  const [lastScannedCode, setLastScannedCode] = React.useState<string | null>(null);

  const scannerRef = React.useRef<Html5Qrcode | null>(null);
  const isStartingRef = React.useRef<boolean>(false);
  const isScannedHandledRef = React.useRef<boolean>(false);
  const readerElementId = "html5-barcode-reader-viewport";

  const handleBarcodeScanned = React.useCallback(
    (decodedText: string) => {
      if (!decodedText || !decodedText.trim() || isScannedHandledRef.current) return;
      isScannedHandledRef.current = true;
      const cleanCode = decodedText.trim();

      if (soundEnabled) {
        playBarcodeBeep("success");
      }

      setLastScannedCode(cleanCode);

      if (onScan) onScan(cleanCode);
      if (onDetected) onDetected(cleanCode);

      setTimeout(() => {
        onOpenChange(false);
      }, 300);
    },
    [soundEnabled, onScan, onDetected, onOpenChange]
  );

  // Stop any active scanner instance and clear DOM container
  const stopAndClearScanner = React.useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
      } catch (_e) {}
      try {
        scannerRef.current.clear();
      } catch (_e) {}
      scannerRef.current = null;
    }

    const container = document.getElementById(readerElementId);
    if (container) {
      container.innerHTML = "";
    }
    setIsScanning(false);
    setTorchOn(false);
    setHasTorch(false);
    isScannedHandledRef.current = false;
  }, []);

  // Initialize and start scanner with exact camera or environment fallback
  const startScanner = React.useCallback(
    async (cameraId?: string) => {
      if (isStartingRef.current) return;
      isStartingRef.current = true;
      setErrorMessage(null);
      isScannedHandledRef.current = false;

      try {
        await stopAndClearScanner();

        const container = document.getElementById(readerElementId);
        if (!container) {
          isStartingRef.current = false;
          return;
        }

        const html5Qrcode = new Html5Qrcode(readerElementId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.DATA_MATRIX,
          ],
          verbose: false,
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        });

        scannerRef.current = html5Qrcode;

        const cameraConfig = cameraId
          ? { deviceId: { exact: cameraId } }
          : { facingMode: "environment" };

        await html5Qrcode.start(
          cameraConfig,
          {
            fps: 20, // 20 FPS frame rate for rapid detection of 1D barcodes
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
              // Wide bounding box optimized for 1D linear product barcodes & 2D QR codes
              const w = Math.min(viewfinderWidth * 0.9, 360);
              const h = Math.min(viewfinderHeight * 0.65, 220);
              return { width: Math.floor(w), height: Math.floor(h) };
            },
            aspectRatio: 1.333333,
            disableFlip: false,
          },
          (decodedText) => {
            handleBarcodeScanned(decodedText);
          },
          (_error) => {
            // Scanner tick
          }
        );

        setIsScanning(true);

        try {
          const stream = html5Qrcode.getRunningTrackCameraCapabilities();
          if (stream && (stream as any).torchFeature?.().isSupported?.()) {
            setHasTorch(true);
          }
        } catch (_t) {
          setHasTorch(false);
        }
      } catch (err: any) {
        setIsScanning(false);
        setErrorMessage(
          err?.name === "NotAllowedError" || String(err).includes("Permission")
            ? "Camera permission denied. Please allow camera access in your browser settings."
            : `Unable to access camera: ${err?.message || err || "Device camera not found"}`
        );
      } finally {
        isStartingRef.current = false;
      }
    },
    [handleBarcodeScanned, stopAndClearScanner]
  );

  // Discover Available Cameras and start once dialog animation finishes
  React.useEffect(() => {
    if (!open) {
      stopAndClearScanner();
      return;
    }

    let isMounted = true;
    setLastScannedCode(null);
    isScannedHandledRef.current = false;

    // Allow Radix dialog transition to finish before initializing HTML5 video canvas
    const timer = setTimeout(() => {
      Html5Qrcode.getCameras()
        .then((devices) => {
          if (!isMounted) return;
          if (devices && devices.length > 0) {
            setCameras(devices);
            const backCam = devices.find(
              (d) =>
                d.label.toLowerCase().includes("back") ||
                d.label.toLowerCase().includes("rear") ||
                d.label.toLowerCase().includes("environment")
            );
            const chosenId = backCam?.id || devices[0].id;
            setSelectedCameraId(chosenId);
            startScanner(chosenId);
          } else {
            startScanner();
          }
        })
        .catch(() => {
          if (isMounted) startScanner();
        });
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      stopAndClearScanner();
    };
  }, [open, startScanner, stopAndClearScanner]);

  // Toggle Flashlight/Torch
  const handleToggleTorch = async () => {
    if (!scannerRef.current || !hasTorch) return;
    try {
      const newTorch = !torchOn;
      await (scannerRef.current as any).applyVideoConstraints({
        advanced: [{ torch: newTorch }],
      });
      setTorchOn(newTorch);
    } catch (_e) {}
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      handleBarcodeScanned(manualCode.trim());
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Camera className="h-5 w-5 text-emerald-600" />
              <span>Device Camera Barcode Scanner</span>
            </DialogTitle>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="h-8 w-8 p-0 text-muted-foreground"
                title={soundEnabled ? "Mute scan beep" : "Unmute scan beep"}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </Button>

              {hasTorch && (
                <Button
                  type="button"
                  variant={torchOn ? "emerald" : "outline"}
                  size="sm"
                  onClick={handleToggleTorch}
                  className="h-8 w-8 p-0"
                  title="Toggle Flashlight / Torch"
                >
                  <Flashlight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 pt-1">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-destructive/15 border border-destructive/30 text-red-600 text-xs font-semibold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => startScanner(selectedCameraId || undefined)}
                className="h-7 px-2 text-[11px] gap-1 shrink-0"
              >
                <RefreshCw className="h-3 w-3" /> Retry
              </Button>
            </div>
          )}

          {/* Camera Selection Dropdown (if multiple lenses available) */}
          {cameras.length > 1 && (
            <div className="flex items-center gap-2 text-xs">
              <label className="font-semibold text-muted-foreground shrink-0">Camera Lens:</label>
              <select
                value={selectedCameraId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setSelectedCameraId(newId);
                  startScanner(newId);
                }}
                className="h-8 flex-1 rounded-lg border bg-background px-2 text-xs font-medium"
              >
                {cameras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label || `Camera ${c.id.substring(0, 8)}...`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Camera Viewport Container */}
          <div className="relative w-full aspect-4/3 rounded-xl bg-black overflow-hidden border shadow-inner flex items-center justify-center">
            <div
              id={readerElementId}
              className="w-full h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
            />

            {/* Target Reticle & Laser Overlay */}
            {isScanning && !lastScannedCode && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative w-[85%] h-[60%] border-2 border-emerald-400/80 rounded-xl shadow-2xl overflow-hidden">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400" />

                  <div className="absolute left-0 right-0 h-0.5 bg-emerald-400/90 shadow-[0_0_8px_#34d399] animate-pulse" />
                </div>
              </div>
            )}

            {/* Scanned Success Overlay */}
            {lastScannedCode && (
              <div className="absolute inset-0 bg-emerald-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-2 animate-in zoom-in-95">
                <div className="h-12 w-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Camera className="h-6 w-6" />
                </div>
                <span className="font-bold text-sm">Barcode Decoded!</span>
                <span className="font-mono bg-black/40 px-3 py-1 rounded-lg text-emerald-300 text-xs font-semibold">
                  {lastScannedCode}
                </span>
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground text-center">
            Point camera at product barcode. Auto-detects <strong>EAN-13, EAN-8, UPC-A, Code 128 & QR</strong>.
          </p>

          {/* Manual Input Fallback */}
          <form onSubmit={handleManualSubmit} className="flex gap-2 pt-1 border-t">
            <Input
              type="text"
              placeholder="Or type barcode manually & hit Enter..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="h-9 text-xs font-mono"
            />
            <Button type="submit" variant="outline" size="sm" className="h-9 px-3 gap-1 text-xs font-semibold shrink-0">
              <Keyboard className="h-3.5 w-3.5" /> Submit
            </Button>
          </form>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                stopAndClearScanner();
                onOpenChange(false);
              }}
              className="w-full sm:w-auto text-xs"
            >
              Close Camera
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
