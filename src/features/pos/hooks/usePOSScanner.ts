import { useEffect, useRef, useState, useCallback } from 'react'
import jsQR from 'jsqr'
import { posService } from '../services/pos.service'

interface ScanResult {
  id: string
  variantId: string
  sku: string
  productName: string
  variantName: string | null
  sellingPrice: number
  qrCode: string
  serialNumber: number
  vendorName: string | null
  status: string
}

interface ScannerCallbacks {
  onSuccess: (item: ScanResult) => void
  onError: (message: string) => void
}

export const usePOSScanner = ({ onSuccess, onError }: ScannerCallbacks) => {
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scanBufferRef = useRef('')
  const lastScannedRef = useRef<string | null>(null)
  const lastScanTimeRef = useRef<number>(0)
  const scanQueueRef = useRef<string[]>([])
  const processingQueueRef = useRef(false)

  const processQR = useCallback(async (qrCode: string) => {
    // Detect and prevent duplicates within 500ms
    if (lastScannedRef.current === qrCode && Date.now() - lastScanTimeRef.current < 500) {
      return
    }

    lastScannedRef.current = qrCode
    lastScanTimeRef.current = Date.now()
    scanQueueRef.current.push(qrCode)

    if (processingQueueRef.current) return
    processingQueueRef.current = true

    try {
      while (scanQueueRef.current.length > 0) {
        const code = scanQueueRef.current.shift()
        if (!code) continue

        const item = await posService.lookupByQRCode(code)
        if (!item) {
          onError('QR tidak ditemukan')
          continue
        }

        const statusMessages: Record<string, string> = {
          SOLD: 'Barang sudah terjual',
          DAMAGED: 'Barang dalam kondisi rusak',
          LOST: 'Barang dilaporkan hilang',
          RETURNED: 'Barang sudah diretur',
          DISPOSED: 'Barang sudah dibuang',
        }

        if (item.status !== 'AVAILABLE') {
          onError(statusMessages[item.status] || `Status barang: ${item.status}`)
          continue
        }

        onSuccess(item)
      }
    } catch {
      onError('Gagal memproses QR')
    } finally {
      processingQueueRef.current = false
    }
  }, [onSuccess, onError])

  // USB Barcode Scanner / Manual Input — keyboard emulation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // CTRL+L: Toggle camera
      if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        setIsCameraActive((prev) => !prev)
        return
      }

      // ESC: Clear scanner buffer
      if (e.key === 'Escape') {
        scanBufferRef.current = ''
        return
      }

      // ENTER: Process scanned code
      if (e.key === 'Enter') {
        const code = scanBufferRef.current.trim()
        if (code) {
          processQR(code)
          scanBufferRef.current = ''
        }
        e.preventDefault()
        return
      }

      // Capture printable characters for scanner/manual input
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        scanBufferRef.current += e.key
        // Reset buffer after 300ms of inactivity (allows scanner emulation)
        setTimeout(() => {
          if (scanBufferRef.current) {
            scanBufferRef.current = ''
          }
        }, 300)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [processQR])

  // Camera QR Scanner
  useEffect(() => {
    if (!isCameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      return
    }

    let animationId: number

    const startCamera = async () => {
      try {
        setCameraError(null)
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        const canvas = document.createElement('canvas')
        canvasRef.current = canvas

        const scan = () => {
          if (!videoRef.current || !canvasRef.current) {
            animationId = requestAnimationFrame(scan)
            return
          }

          const video = videoRef.current
          if (video.readyState !== video.HAVE_ENOUGH_DATA) {
            animationId = requestAnimationFrame(scan)
            return
          }

          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) return

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = jsQR(imageData.data, imageData.width, imageData.height)

          if (code && code.data) {
            processQR(code.data)
          }

          animationId = requestAnimationFrame(scan)
        }

        animationId = requestAnimationFrame(scan)
      } catch (err) {
        const message = err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Gunakan input manual atau scanner USB.'
          : 'Kamera tidak tersedia. Gunakan input manual.'
        setCameraError(message)
        setIsCameraActive(false)
      }
    }

    startCamera()

    return () => {
      cancelAnimationFrame(animationId)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }
  }, [isCameraActive, processQR])

  return {
    isCameraActive,
    setIsCameraActive,
    cameraError,
    videoRef,
    processQR,
  }
}
