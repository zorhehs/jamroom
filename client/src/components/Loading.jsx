const Loading = ({ text }) => {
  return (
    <div className="state" role="status">
      <span className="spinner spinner-large" />
      <p className="muted">{text}</p>
    </div>
  )
}

export default Loading
