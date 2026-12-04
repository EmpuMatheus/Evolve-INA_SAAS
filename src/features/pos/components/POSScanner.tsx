import { Camera, CameraOff, Scan, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePOSScanner } from '../hooks/usePOSScanner'

interface POSScannerProps {
  onItemScanned: (item: {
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
  }) => void
  onScanError: (message: string) => void
}

export const POSScanner = ({ onItemScanned, onScanError }: POSScannerProps) => {
  const { isCameraActive, setIsCameraActive, cameraError, videoRef } = usePOSScanner({
    onSuccess: onItemScanned,
    onError: onScanError,
  })

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant={isCameraActive ? 'default' : 'outline'}
            size="sm"
            className="h-8 text-xs"
            onClick={() => setIsCameraActive(!isCameraActive)}
          >
            {isCameraActive ? <CameraOff size={14} className="mr-1" /> : <Camera size={14} className="mr-1" />}
            {isCameraActive ? 'Tutup Kamera' : 'Buka Kamera'}
          </Button>
        </div>
        <span className="text-[10px] text-muted-foreground">
          [CTRL+L] Toggle • [ESC] Clear
        </span>
      </div>

      {isCameraActive && (
        <div className="relative overflow-hidden rounded-[12px] border border-border bg-black">
          {cameraError ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-danger">
              <CameraOff size={16} />
              {cameraError}
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                className="h-48 w-full object-cover"
                playsInline
                muted
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-32 w-32 rounded-[16px] border-2 border-accent/50" />
              </div>
              <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1">
                <Loader2 size={12} className="animate-spin text-accent" />
                <span className="text-[10px] text-white">Memindai...</span>
              </div>
            </>
          )}
        </div>
      )}

      {!isCameraActive && (
        <div className="flex items-center gap-2 rounded-[10px] border border-dashed border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
          <Scan size={14} />
          <div className="flex-1">
            <p>Scanner USB atau Manual Input</p>
            <p className="text-[10px]">Scan QR Code → ENTER | [CTRL+L] Kamera | [ESC] Clear | [F3] Search</p>
          </div>
        </div>
      )}
    </div>
  )
}
