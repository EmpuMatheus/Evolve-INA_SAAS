import { useState } from 'react'

export const usePOSCheckout = () => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [paymentAmount, setPaymentAmount] = useState(0)

  const openModal = () => setIsModalOpen(true)
  const closeModal = () => setIsModalOpen(false)

  return { isModalOpen, openModal, closeModal, paymentMethod, setPaymentMethod, paymentAmount, setPaymentAmount }
}
