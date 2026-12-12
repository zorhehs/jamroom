import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { states, stateNames } from '../utils/statusFaces.js'

const DURATION = 480
const RADIUS = 17
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const ease = (t) => 1 - Math.pow(1 - t, 4)

const useReducedMotion = () => {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return reduced
}

const useMorph = (target, reduced) => {
  const [value, setValue] = useState(target)
  const current = useRef(target)

  useEffect(() => {
    if (reduced) {
      current.current = target
      setValue(target)
      return undefined
    }
    const from = current.current
    const start = performance.now()
    let frame = 0
    const step = (now) => {
      const t = Math.min(1, (now - start) / DURATION)
      const next = from.map((number, i) => number + (target[i] - number) * ease(t))
      current.current = next
      setValue(next)
      if (t < 1) {
        frame = requestAnimationFrame(step)
      }
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, reduced])

  return value
}

const curve = (n, from) => `M${n[from]} ${n[from + 1]} Q${n[from + 2]} ${n[from + 3]} ${n[from + 4]} ${n[from + 5]}`

const Face = ({ numbers }) => {
  return (
    <g className="status-face">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={curve(numbers, i * 6)} style={{ opacity: Math.max(0, Math.min(1, numbers[30 + i])) }} />
      ))}
    </g>
  )
}

const StatusBadge = ({ state = 'waiting', progress = 0, size = 'lg' }) => {
  const info = states[state]
  const reduced = useReducedMotion()
  const numbers = useMorph(info.face, reduced)
  const labelRefs = useRef({})
  const [width, setWidth] = useState(null)

  useLayoutEffect(() => {
    const measure = () => {
      const node = labelRefs.current[state]
      if (node) {
        setWidth(node.offsetWidth)
      }
    }
    measure()
    if (document.fonts) {
      document.fonts.ready.then(measure)
    }
  }, [state])

  const arc = state === 'playing' ? Math.max(0.04, Math.min(progress, 1)) * CIRCUMFERENCE : 0

  return (
    <span className={`status-badge status-badge-${size}`} data-state={state} data-filled={info.filled} role="status">
      <svg className="status-icon" viewBox="0 0 40 40" aria-hidden="true">
        <circle className="status-disc" cx="20" cy="20" r={RADIUS} />
        <circle className="status-ring" cx="20" cy="20" r={RADIUS} />
        <circle
          className="status-arc"
          cx="20"
          cy="20"
          r={RADIUS}
          style={{ strokeDasharray: `${arc} ${CIRCUMFERENCE}` }}
        />
        <Face numbers={numbers} />
      </svg>
      <span className="status-labels" style={width ? { width } : undefined}>
        {stateNames.map((name) => {
          const index = stateNames.indexOf(name)
          const active = stateNames.indexOf(state)
          const place = name === state ? 'now' : index < active ? 'above' : 'below'
          return (
            <span
              key={name}
              className="status-label"
              data-place={place}
              ref={(node) => {
                labelRefs.current[name] = node
              }}
              aria-hidden={name !== state}
            >
              {states[name].label}
            </span>
          )
        })}
      </span>
    </span>
  )
}

export default StatusBadge
