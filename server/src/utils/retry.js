const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

export const withRetries = async (task, { attempts, waitMs, onRetry }) => {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await task()
    } catch (error) {
      if (attempt === attempts) {
        throw error
      }
      onRetry(attempt, error)
      await wait(waitMs)
    }
  }
}
