import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

const QrCode = ({ text }) => {
  const [image, setImage] = useState('')

  useEffect(() => {
    if (text) {
      QRCode.toDataURL(text, { margin: 1, width: 320 }).then(setImage)
    }
  }, [text])

  if (!image) {
    return <div className="qr qr-loading" aria-label="Making QR code" />
  }

  return <img className="qr" src={image} alt={`QR code that opens ${text}`} />
}

export default QrCode
