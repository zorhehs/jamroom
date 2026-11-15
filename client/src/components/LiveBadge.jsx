const LiveBadge = ({ live }) => {
  return (
    <span className={live ? 'badge badge-live' : 'badge'} role="status">
      {live ? 'Live' : 'Reconnecting...'}
    </span>
  )
}

export default LiveBadge
