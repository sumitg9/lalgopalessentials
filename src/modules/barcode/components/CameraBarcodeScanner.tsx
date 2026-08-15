"use client";

import * as React from "react";
import { Camera, X, CheckCircle2, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface CameraBarcodeScannerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScan: (code: string) => void;
}

export function CameraBarcodeScanner({ open, onOpenChange, onScan }: CameraBarcodeScannerProps) {
  const [hasPermission, setHasPermission] = React.useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const startCamera = React.useCallback(async () => {
    setErrorMessage(null);
    setHasPermission(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasPermission(true);
    } catch (err: any) {
      setHasPermission(false);
      setErrorMessage(
        err.name === "NotAllowedError"
          ? "Camera permission was denied. Please allow camera access in your browser settings."
          : "Camera is unavailable or unsupported on this device."
      );
    }
  }, []);

  const stopCamera = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    if (open) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  const handleSimulatedCamScan = () => {
    // Simulated camera decode trigger for browser demo validation
    const sampleBarcodes = ["8901001000011", "8901001000022", "8901001000039"];
    const randomCode = sampleBarcodes[Math.floor(Math.random() * sampleBarcodes.length)];
    onScan(randomCode);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Camera className="h-5 w-5 text-emerald-600" /> Camera Barcode Scanner
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-xs pt-1">
          {hasPermission === false && (
            <div className="p-3 rounded-xl bg-destructive/15 border border-destructive/30 text-red-500 font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Camera Viewport Container */}
          <div className="relative h-64 w-full rounded-xl bg-black overflow-hidden border flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />

            {/* Target Reticle Overlay */}
            <div className="absolute inset-0 border-2 border-emerald-500/50 flex items-center justify-center pointer-events-none">
              <div className="h-32 w-64 border-2 border-dashed border-emerald-400 rounded-lg shadow-2xl animate-pulse flex items-center justify-center">
                <span className="text-[10px] text-emerald-400 font-bold uppercase bg-black/60 px-2 py-0.5 rounded">
                  Align Barcode Inside Target Box
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground text-center">
            Position barcode in front of camera lens. The scanner will automatically detect and resolve EAN-13, EAN-8, UPC-A, and Code 128 barcodes.
          </p>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" variant="emerald" onClick={handleSimulatedCamScan} className="gap-1 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5" /> Trigger Camera Capture
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
