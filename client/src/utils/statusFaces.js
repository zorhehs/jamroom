const mid = [20, 20, 20, 20, 20, 20]
const line = (x1, y1, x2, y2) => [x1, y1, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2]

const mark = (segments) => {
  const numbers = []
  const opacity = []
  for (let i = 0; i < 5; i++) {
    numbers.push(...(segments[i] || mid))
    opacity.push(segments[i] ? 1 : 0)
  }
  return [...numbers, ...opacity]
}

export const states = {
  waiting: {
    label: 'Waiting',
    face: mark([line(20, 11.5, 20, 20), line(20, 20, 26, 23.5)]),
    filled: false
  },
  playing: {
    label: 'Playing',
    face: mark([line(17, 13.5, 27, 20), line(27, 20, 17, 26.5), line(17, 26.5, 17, 13.5)]),
    filled: false
  },
  paused: {
    label: 'Paused',
    face: mark([line(16.5, 14, 16.5, 26), line(23.5, 14, 23.5, 26)]),
    filled: false
  },
  locked: {
    label: 'Locked',
    face: mark([
      [16.5, 21, 20, 4.5, 23.5, 21],
      line(14, 21, 26, 21),
      line(14, 28, 26, 28),
      line(14, 21, 14, 28),
      line(26, 21, 26, 28)
    ]),
    filled: false
  },
  closed: {
    label: 'Closed',
    face: mark([line(14.5, 25.5, 25.5, 14.5)]),
    filled: false
  },
  done: {
    label: 'All played',
    face: mark([line(13.5, 20.5, 18.5, 25.5), line(18.5, 25.5, 27, 15)]),
    filled: true
  }
}

export const stateNames = Object.keys(states)
