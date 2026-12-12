const Loading = ({ text }) => {
  return (
    <div className="state loading-state" role="status">
      <span className="loading-dots" aria-hidden="true"><i /><i /><i /></span>
      <p className="muted loading-text">{text}</p>
    </div>
  )
}

export default Loading
