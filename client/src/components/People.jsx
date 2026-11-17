import { initials } from '../utils/format.js'

const maxShown = 5

const People = ({ people, hostId }) => {
  if (people.length === 0) {
    return null
  }
  const shown = people.slice(0, maxShown)
  const hidden = people.length - shown.length
  const names = people.map((person) => person.name).join(', ')

  return (
    <div className="people" title={names}>
      <div className="avatars">
        {shown.map((person) => (
          <span key={person.id} className={person.id === hostId ? 'avatar avatar-host' : 'avatar'}>
            {initials(person.name)}
          </span>
        ))}
        {hidden > 0 && <span className="avatar avatar-more">+{hidden}</span>}
      </div>
      <span className="muted small">{people.length} listening</span>
      <span className="visually-hidden">: {names}</span>
    </div>
  )
}

export default People
