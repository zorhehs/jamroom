import { useRef, useState } from 'react'
import { useInviteUrl } from '../hooks/useInviteUrl.js'
import { canShare, shareInvite } from '../utils/invite.js'
import CopyButton from './CopyButton.jsx'
import Icon from './Icon.jsx'
import QrCode from './QrCode.jsx'
import ShareMenu from './ShareMenu.jsx'

const InviteCard = ({ room, showQr }) => {
  const url = useInviteUrl(room.code)
  const [sharing, setSharing] = useState(false)
  const shareRef = useRef(null)

  const closeShare = () => {
    setSharing(false)
    if (shareRef.current) {
      shareRef.current.focus()
    }
  }

  const handleShare = () => {
    if (canShare()) {
      shareInvite(room, url)
    } else {
      setSharing(!sharing)
    }
  }

  return (
    <section className="card invite">
      <div className="section-head">
        <h2>Invite friends</h2>
      </div>
      <p className="invite-code">
        <span className="visually-hidden">Room code </span>
        <span className="code code-large">{room.code}</span>
      </p>
      {showQr && url && (
        <div className="invite-qr">
          <QrCode text={url} />
        </div>
      )}
      <p className="invite-url" title={url}>{url || 'Making invite link...'}</p>
      <div className="invite-actions">
        <CopyButton text={url} label="Copy link" />
        <div className="share-wrap">
          <button type="button" className="button" onClick={handleShare} disabled={!url} aria-expanded={sharing} aria-controls="share-menu" ref={shareRef}>
            <Icon name="share" size={18} />
            Share
          </button>
          {sharing && <ShareMenu room={room} url={url} onClose={closeShare} />}
        </div>
      </div>
    </section>
  )
}

export default InviteCard
