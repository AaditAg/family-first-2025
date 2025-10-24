import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, X } from "lucide-react";

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export default function QRScanner({ onScanSuccess, onClose }: QRScannerProps) {
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const hasStoppedRef = useRef(false);
  const qrCodeRegionId = "qr-reader";

  useEffect(() => {
    return () => {
      if (scannerRef.current && !hasStoppedRef.current) {
        scannerRef.current.stop().catch((err) => {
          if (!err.message?.includes('not running')) {
            console.error('Scanner cleanup error:', err);
          }
        });
      }
    };
  }, []);

  const startScanning = async () => {
    try {
      hasStoppedRef.current = false;
      const html5QrCode = new Html5Qrcode(qrCodeRegionId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          if (hasStoppedRef.current) return;
          
          hasStoppedRef.current = true;
          html5QrCode.stop().catch(console.error);
          setScanning(false);
          onScanSuccess(decodedText);
        },
        undefined
      );
      setScanning(true);
    } catch (err) {
      console.error("Error starting scanner:", err);
    }
  };

  const stopScanning = async () => {
    if (scannerRef.current && !hasStoppedRef.current) {
      hasStoppedRef.current = true;
      await scannerRef.current.stop().catch(console.error);
      setScanning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>Scan QR Code</CardTitle>
            <CardDescription>
              Scan your QR code to verify and take or upload a photo
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div id={qrCodeRegionId} className="w-full" />
        {!scanning ? (
          <Button onClick={startScanning} className="w-full mt-4">
            <Camera className="mr-2 h-4 w-4" />
            Start Scanning
          </Button>
        ) : (
          <Button onClick={stopScanning} variant="destructive" className="w-full mt-4">
            Stop Scanning
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
