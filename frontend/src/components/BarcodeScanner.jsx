import { useEffect, useId, useRef, useState } from 'react';
import { Camera, CameraOff, Keyboard } from 'lucide-react';

/**
 * Camera barcode/QR scanner (html5-qrcode) with manual fallback.
 * Requires HTTPS or localhost for camera access.
 */
export default function BarcodeScanner({ onDetected }) {
  const rawId = useId();
  const elementId = `scanner-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');
  const scannerRef = useRef(null);
  const doneRef = useRef(false);
  const onDetectedRef = useRef(onDetected);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    let disposed = false;
    let scanner = null;

    (async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (disposed) return;
        scanner = new Html5Qrcode(elementId, { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 170 } },
          (text) => {
            if (doneRef.current) return;
            doneRef.current = true;
            onDetectedRef.current(String(text).trim());
            scanner.stop().catch(() => {});
          },
          () => {},
        );
      } catch (err) {
        if (!disposed) {
          setError(err?.message || 'Camera unavailable. Enter the code manually below.');
        }
      }
    })();

    return () => {
      disposed = true;
      const active = scannerRef.current;
      if (active) {
        active.stop().then(() => active.clear()).catch(() => {});
      }
    };
  }, [elementId]);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40">
        <div id={elementId} className="min-h-[220px] w-full [&_video]:w-full" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-[150px] w-[240px] rounded-xl border-2 border-cyan-300/60 shadow-[0_0_40px_rgba(34,211,238,0.25)]">
            <div className="mx-auto mt-[72px] h-0.5 w-[200px] animate-pulse-soft bg-cyan-300/70" />
          </div>
        </div>
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
          <CameraOff size={15} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : (
        <p className="flex items-center gap-2 text-xs muted">
          <Camera size={14} /> Point the camera at a barcode or QR code.
        </p>
      )}

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (manual.trim()) onDetected(manual.trim());
        }}
      >
        <div className="relative flex-1">
          <Keyboard size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            className="input pl-9"
            placeholder="Enter barcode / SKU"
            value={manual}
            onChange={(event) => setManual(event.target.value)}
            autoFocus
          />
        </div>
        <button type="submit" className="btn btn-ghost" disabled={!manual.trim()}>
          Use
        </button>
      </form>
    </div>
  );
}
