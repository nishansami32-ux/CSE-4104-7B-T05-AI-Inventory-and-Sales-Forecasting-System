import { useEffect, useState, useRef } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { ScanLine, Camera, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function Scanner() {
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState(null)
  const scannerRef = useRef(null)
  const html5QrCodeRef = useRef(null)

  const startScan = async () => {
    try {
      const html5QrCode = new Html5Qrcode('qr-reader')
      html5QrCodeRef.current = html5QrCode
      setScanning(true)

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          // Lookup product
          try {
            const res = await api.get(`/products/barcode/${decodedText}`)
            setResult(res.data.product)
            toast.success(`Found: ${res.data.product.name}`)
            stopScan()
          } catch {
            toast.error('Product not found for this barcode')
          }
        },
        () => {} // ignore errors
      )
    } catch (err) {
      toast.error('Camera access denied or not available')
      setScanning(false)
    }
  }

  const stopScan = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop()
      } catch {}
      html5QrCodeRef.current = null
    }
    setScanning(false)
  }

  useEffect(() => {
    return () => { stopScan() }
  }, [])

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <ScanLine size={24} className="text-teal-500" /> Barcode / QR Scanner
      </h1>

      <div className="glass rounded-2xl p-6 text-center">
        <div id="qr-reader" className="rounded-xl overflow-hidden mb-4" style={{ minHeight: scanning ? 300 : 0 }} />

        {!scanning ? (
          <button onClick={startScan} className="btn-primary flex items-center gap-2 mx-auto">
            <Camera size={18} /> Start Camera Scanner
          </button>
        ) : (
          <button onClick={stopScan} className="btn-secondary flex items-center gap-2 mx-auto text-red-500">
            <X size={18} /> Stop Scanner
          </button>
        )}
      </div>

      {result && (
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold text-lg mb-3">Product Found</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-slate-500">Name:</span> <strong>{result.name}</strong></p>
            <p><span className="text-slate-500">SKU:</span> {result.sku || '—'}</p>
            <p><span className="text-slate-500">Barcode:</span> {result.barcode}</p>
            <p><span className="text-slate-500">Stock:</span> <strong className="text-teal-500">{result.total_stock}</strong></p>
            <p><span className="text-slate-500">Price:</span> ৳{Number(result.selling_price).toLocaleString()}</p>
          </div>
        </div>
      )}

      <p className="text-center text-sm text-slate-500">
        Point your camera at a barcode or QR code to look up the product instantly.
      </p>
    </div>
  )
}
