import { Input } from '@/components/ui/input'
import { formatPrice } from '@/lib/utils'

const methods = ['Cash', 'QRIS', 'Transfer', 'Debit Card', 'Credit Card'] as const

interface POSPaymentProps {
  method: string
  onMethodChange: (method: string) => void
  amount: number
  onAmountChange: (amount: number) => void
  grandTotal: number
}

export const POSPayment = ({ method, onMethodChange, amount, onAmountChange, grandTotal }: POSPaymentProps) => (
  <div className="space-y-2">
    <p className="text-xs font-medium text-muted-foreground">Pembayaran</p>
    <div className="grid grid-cols-3 gap-1.5">
      {methods.map((m) => (
        <button
          key={m}
          type="button"
          className={`rounded-[6px] border px-2 py-1.5 text-[10px] font-medium transition-colors ${
            method === m ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground hover:bg-muted'
          }`}
          onClick={() => onMethodChange(m)}
        >
          {m}
        </button>
      ))}
    </div>
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground shrink-0">Bayar</span>
      <Input
        type="number"
        className="h-8 text-sm text-right"
        value={amount || ''}
        onChange={(e) => onAmountChange(Math.max(0, Number(e.target.value)))}
        placeholder="0"
      />
    </div>
    {amount > 0 && (
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">Kembali</span>
        <span className={amount >= grandTotal ? 'text-success font-semibold' : 'text-danger'}>
          {formatPrice(Math.max(0, amount - grandTotal))}
        </span>
      </div>
    )}
  </div>
)
