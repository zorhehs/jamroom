import { useInviteUrl } from '../hooks/useInviteUrl.js'
import { canShare, shareInvite } from '../utils/invite.js'
import CopyButton from './CopyButton.jsx'
import Icon from './Icon.jsx'
import QrCode from './QrCode.jsx'

const InviteCard = ({ room, showQr }) => {
  const url = useInviteUrl(room.code)

  return (
    <div className="card invite">
      <p className="label">Invite friends</p>
      <div className="invite-code">
        <span className="code code-large" aria-label="Room code">{room.code}</span>
        <CopyButton text={room.code} label="Code" className="button button-small" />
      </div>
      {showQr && url && (
        <div className="invite-qr">
          <QrCode text={url} />
          <p className="muted small">Scan with a phone camera to join</p>
        </div>
      )}
      <p className="invite-url" title={url}>{url || 'Making invite link...'}</p>
      <div className="invite-actions">
        <CopyButton text={url} label="Copy link" />
        {canShare() && (
          <button type="button" className="button button-primary" onClick={() => shareInvite(room, url)} disabled={!url}>
            <Icon name="share" size={18} />
            Share
          </button>
        )}
      </div>
    </div>
  )
}

export default InviteCard
