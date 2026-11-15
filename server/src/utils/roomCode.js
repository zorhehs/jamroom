import { randomInt } from 'crypto'

const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const createRoomCode = () => {
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += letters[randomInt(letters.length)]
  }
  return code
}
