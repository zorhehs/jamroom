import { useState } from 'react'
import { initials } from '../utils/format.js'
import Icon from './Icon.jsx'
import Switch from './Switch.jsx'

const limitOptions = [0, 1, 2, 3, 5, 10]

const PersonRow = ({ person, isHostPerson, onRemove }) => {
  return (
    <li className="person">
      <span className={isHostPerson ? 'avatar avatar-host' : 'avatar'}>{initials(person.name)}</span>
      <span className="person-name">{person.name}</span>
      {isHostPerson ? (
        <span className="muted small">Host</span>
      ) : (
        <button className="button button-small button-danger" onClick={() => onRemove(person)} aria-label={`Remove ${person.name}`}>
          <Icon name="userx" size={16} />
          Remove
        </button>
      )}
    </li>
  )
}

const RoomControls = ({ room, people, onUpdate, onRemovePerson }) => {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const run = async (action) => {
    setError('')
    setSaving(true)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    }
    setSaving(false)
  }

  const handleRemove = (person) => {
    const question = `Remove ${person.name} from the room? Their queued songs will be removed and they cannot come back in.`
    if (window.confirm(question)) {
      run(() => onRemovePerson(person.id))
    }
  }

  return (
    <section className="card controls-card">
      <p className="label">Room controls</p>

      <div className="setting">
        <span className="setting-icon"><Icon name={room.locked ? 'lock' : 'unlock'} size={20} /></span>
        <div className="setting-text">
          <p className="setting-title">Lock the queue</p>
          <p className="muted small">{room.locked ? 'Only you can add songs. Guests can still vote.' : 'Everyone can add songs.'}</p>
        </div>
        <Switch
          checked={room.locked}
          onChange={(locked) => run(() => onUpdate({ locked }))}
          label="Lock the queue"
          disabled={saving}
        />
      </div>

      <label className="setting">
        <span className="setting-icon"><Icon name="music" size={20} /></span>
        <span className="setting-text">
          <span className="setting-title">Songs per guest</span>
          <span className="muted small">How many songs each guest can have waiting.</span>
        </span>
        <select
          value={room.maxSongsPerGuest}
          onChange={(event) => run(() => onUpdate({ maxSongsPerGuest: Number(event.target.value) }))}
          disabled={saving}
        >
          {limitOptions.map((value) => (
            <option key={value} value={value}>{value === 0 ? 'No limit' : value}</option>
          ))}
        </select>
      </label>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="people-here">
        <p className="setting-title">People here now</p>
        <ul className="person-list">
          {people.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              isHostPerson={person.id === String(room.host.id)}
              onRemove={handleRemove}
            />
          ))}
        </ul>
      </div>
    </section>
  )
}

export default RoomControls
