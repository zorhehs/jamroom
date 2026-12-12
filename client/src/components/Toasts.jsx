import Icon from './Icon.jsx'

const icons = {
  joined: 'users',
  added: 'plus',
  upvoted: 'up',
  removed: 'trash',
  playing: 'music'
}

const Toasts = ({ toasts, onClose }) => {
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast pop toast-${toast.type}`}>
          <span className="toast-icon"><Icon name={icons[toast.type] || 'music'} size={16} /></span>
          <p>{toast.text}</p>
          <button className="toast-close" onClick={() => onClose(toast.id)} aria-label="Dismiss">
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}

export default Toasts
