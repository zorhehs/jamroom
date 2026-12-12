import { useEffect, useRef, useState } from 'react'
import { initials } from '../utils/format.js'
import Icon from './Icon.jsx'

const maxShown = 5

const Avatars = ({ people, hostId }) => {
  const shown = people.slice(0, maxShown)
  const hidden = people.length - shown.length
  return (
    <span className="avatars">
      {shown.map((person) => (
        <span key={person.id} className={person.id === hostId ? 'avatar avatar-host' : 'avatar'}>
          {initials(person.name)}
        </span>
      ))}
      {hidden > 0 && <span className="avatar avatar-more">+{hidden}</span>}
    </span>
  )
}

const PeopleMenu = ({ people, hostId, onRemove, onClose }) => {
  const menuRef = useRef(null)

  useEffect(() => {
    const first = menuRef.current && menuRef.current.querySelector('button')
    if (first) {
      first.focus()
    }
  }, [])

  return (
    <div className="people-pop pop" role="group" aria-label="People in the room" ref={menuRef}>
      <p className="label">In the room now</p>
      <ul className="people-pop-list">
        {people.map((person) => (
          <li key={person.id} className="people-pop-row">
            <span className={person.id === hostId ? 'avatar avatar-host' : 'avatar'}>{initials(person.name)}</span>
            <span className="person-name">{person.name}</span>
            {person.id === hostId ? (
              <span className="people-pop-tag">Host</span>
            ) : (
              <button
                type="button"
                className="button button-small button-danger"
                onClick={() => {
                  onClose()
                  onRemove(person)
                }}
                aria-label={`Remove ${person.name}`}
              >
                <Icon name="userx" size={15} />
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

const People = ({ people, hostId, onRemove }) => {
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  const buttonRef = useRef(null)

  const closeMenu = () => {
    setOpen(false)
    if (buttonRef.current) {
      buttonRef.current.focus()
    }
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const closeOutside = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        closeMenu()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  if (people.length === 0) {
    return null
  }
  const names = people.map((person) => person.name).join(', ')
  const text = <span className="muted small">{people.length} listening</span>

  if (!onRemove) {
    return (
      <div className="people" title={names}>
        <Avatars people={people} hostId={hostId} />
        {text}
        <span className="visually-hidden">: {names}</span>
      </div>
    )
  }

  return (
    <div className="people-wrap" ref={boxRef}>
      <button type="button" className="people people-button" onClick={() => setOpen(!open)} aria-expanded={open} ref={buttonRef}>
        <Avatars people={people} hostId={hostId} />
        {text}
        <Icon name={open ? 'up' : 'down'} size={16} />
      </button>
      {open && <PeopleMenu people={people} hostId={hostId} onRemove={onRemove} onClose={closeMenu} />}
    </div>
  )
}

export default People
