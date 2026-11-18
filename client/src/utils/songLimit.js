export const songLimitHint = (room, queue, userId) => {
  const limit = room.maxSongsPerGuest
  if (room.isHost || limit === 0) {
    return ''
  }
  const mine = queue.filter((song) => song.addedBy.id === userId).length
  if (mine >= limit) {
    return `You've reached the limit of ${limit} ${limit === 1 ? 'song' : 'songs'}. Wait for one to play.`
  }
  return `You have ${mine} of ${limit} songs in the queue`
}
