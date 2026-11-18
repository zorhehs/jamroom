import { useState } from 'react'
import Icon from './Icon.jsx'

const SkipVote = ({ song, needed, userId, onVoteSkip }) => {
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const count = song.skipVotes.length
  const voted = song.skipVotes.includes(userId)

  const handleClick = async () => {
    setError('')
    setSending(true)
    try {
      await onVoteSkip()
    } catch (err) {
      setError(err.message)
    }
    setSending(false)
  }

  return (
    <div className="skip-vote">
      <button className="button button-small skip-button" onClick={handleClick} disabled={voted || sending}>
        <Icon name="next" size={16} />
        {voted ? 'You voted to skip' : 'Vote to skip'}
      </button>
      <span className="small skip-count">{count} of {needed} needed</span>
      {error && <p className="error small">{error}</p>}
    </div>
  )
}

export default SkipVote
