import { useEffect, useRef } from 'react'

const shareLinks = (room, url) => {
  const message = `Join ${room.name} on JamRoom: ${url}`
  return [
    { name: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(message)}` },
    { name: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(`Join ${room.name} on JamRoom`)}` },
    { name: 'X', href: `https://x.com/intent/post?text=${encodeURIComponent(message)}` },
    { name: 'Email', href: `mailto:?subject=${encodeURIComponent(`Join ${room.name} on JamRoom`)}&body=${encodeURIComponent(message)}` }
  ]
}

const ShareMenu = ({ room, url, onClose }) => {
  const menuRef = useRef(null)

  useEffect(() => {
    const first = menuRef.current && menuRef.current.querySelector('a')
    if (first) {
      first.focus()
    }
    const closeOutside = (event) => {
      if (menuRef.current && !menuRef.current.parentElement.contains(event.target)) {
        onClose()
      }
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  return (
    <div className="share-menu pop" id="share-menu" ref={menuRef} role="group" aria-label="Share invite">
      {shareLinks(room, url).map((link) => (
        <a key={link.name} className="share-link" href={link.href} target="_blank" rel="noreferrer" onClick={onClose}>
          {link.name}
        </a>
      ))}
    </div>
  )
}

export default ShareMenu
