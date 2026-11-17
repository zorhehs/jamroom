import { useState } from 'react'
import { copyText } from '../utils/invite.js'
import Icon from './Icon.jsx'

const CopyButton = ({ text, label, className = 'button' }) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await copyText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <button type="button" className={className} onClick={handleCopy} disabled={!text}>
      <Icon name={copied ? 'check' : 'copy'} size={18} />
      {copied ? 'Copied' : label}
    </button>
  )
}

export default CopyButton
