const waiting = new Map()

export const withRoomLock = (key, task) => {
  const before = waiting.get(key) || Promise.resolve()
  const run = before.then(task, task)
  const tail = run.catch(() => {})
  waiting.set(key, tail)
  tail.then(() => {
    if (waiting.get(key) === tail) {
      waiting.delete(key)
    }
  })
  return run
}
