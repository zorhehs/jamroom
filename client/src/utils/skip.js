export const skipVotesNeeded = (song, people) => {
  if (song && song.skipNeeded) {
    return song.skipNeeded
  }
  return Math.max(1, Math.ceil(people.length / 2))
}
