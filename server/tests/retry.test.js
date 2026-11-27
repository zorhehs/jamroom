import { withRetries } from '../src/utils/retry.js'

const failTimes = (times) => {
  let calls = 0
  return async () => {
    calls++
    if (calls <= times) {
      throw new Error(`failure ${calls}`)
    }
    return 'connected'
  }
}

describe('retrying the database connection', () => {
  test('returns straight away when the first try works', async () => {
    const retries = []
    const result = await withRetries(failTimes(0), { attempts: 5, waitMs: 0, onRetry: (attempt) => retries.push(attempt) })

    expect(result).toBe('connected')
    expect(retries).toEqual([])
  })

  test('keeps trying until it works', async () => {
    const retries = []
    const result = await withRetries(failTimes(2), { attempts: 5, waitMs: 0, onRetry: (attempt) => retries.push(attempt) })

    expect(result).toBe('connected')
    expect(retries).toEqual([1, 2])
  })

  test('gives up after the last attempt and passes on the last error', async () => {
    const retries = []
    const task = withRetries(failTimes(10), { attempts: 3, waitMs: 0, onRetry: (attempt) => retries.push(attempt) })

    await expect(task).rejects.toThrow('failure 3')
    expect(retries).toEqual([1, 2])
  })
})
