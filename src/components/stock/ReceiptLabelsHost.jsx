import { useEffect, useState } from 'react'
import ReceiptLabelsModal from './ReceiptLabelsModal'

/** Abre «Para etiquetar» desde cualquier pantalla: escucha a openReceiptLabels() (hooks/useReceiptLabels). */
export default function ReceiptLabelsHost() {
  const [receiptId, setReceiptId] = useState(null)
  useEffect(() => {
    const open = (e) => setReceiptId(e.detail?.receiptId ?? null)
    window.addEventListener('eazystock:receipt-labels', open)
    return () => window.removeEventListener('eazystock:receipt-labels', open)
  }, [])
  return receiptId ? <ReceiptLabelsModal key={receiptId} receiptId={receiptId} onClose={() => setReceiptId(null)} /> : null
}
