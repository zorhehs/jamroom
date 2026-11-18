# 5-minute demo script

## Before you start (not part of the 5 minutes)

1. Reset the demo data and start everything, each command in its own terminal tab:

   ```bash
   npm --prefix server run seed
   ```

   ```bash
   npm --prefix server run dev
   ```

   ```bash
   npm --prefix client run dev
   ```

2. Open three browser windows side by side:
   - **Host:** a normal Chrome window at http://localhost:5173, logged in as `host@jamroom.demo`.
   - **Sara:** a Chrome private window, logged in as `sara@jamroom.demo`.
   - **Ali:** your phone on the same Wi-Fi, logged in as `ali@jamroom.demo` (or Safari on the Mac if there is no phone).

   Every demo password is `demo1234`. Two Chrome private windows share one login, so Ali needs a different browser.
3. Turn the Mac's volume up so the music is heard.
4. Keep a fourth terminal tab open in the `jamroom` folder for the tests.

## The demo

**0:00 to 0:30, what it is.** "JamRoom is a shared music queue. A host creates a room, friends join with a code on their phones, add YouTube songs and vote. The queue re-orders live and the host's laptop plays the top song. It is MERN: MongoDB Atlas, Express, React and Node, with Socket.IO for live updates."

**0:30 to 1:00, host creates a room.** In the Host window, type "Demo night" under "Host a room" and click "Create room". The host player opens with the code and a QR code. Point at the code: "No O, 0, I or 1, so nobody misreads it."

**1:00 to 1:30, two guests join.** Scan the QR code with your phone (Ali): it opens the room straight away. In Sara's window, type the code in lower case on the dashboard and click "Join room". Point at the green "Live" badge and the avatars: "That is the Socket.IO connection, opened with the user's JWT. The server knows who is in the room, so everyone sees who is listening, and the host got a notice when each friend joined."

**1:30 to 2:30, songs added.**
- Sara pastes `https://www.youtube.com/watch?v=dQw4w9WgXcQ` and adds it. Show that it appears in all three windows without reloading.
- Ali pastes `https://youtu.be/9bZkp7q19f0` and adds it.
- Sara pastes `https://vimeo.com/123`: "Please paste a valid YouTube link".
- Ali pastes the Rick Astley link again: "This song is already in the room".

"The title and thumbnail come from YouTube's oEmbed endpoint, which needs no API key."

**2:30 to 3:15, live voting.**
- Ali upvotes the PSY song. It jumps to the top in every window.
- Sara upvotes Rick Astley: both songs now have 1, and Rick stays second, "because the earlier song wins a tie".
- Sara presses the down arrow on the same song: the score drops by 2. "One vote per user per song; a new vote replaces the old one." She taps it again and her vote is taken back. Tap the score to show who voted.

**3:15 to 4:00, host player and skip.**
- In the Host window click "Start the music". "Browsers block sound until a click, which is why this button exists." The top song plays.
- Point at Sara's window: "Now playing" changed, the song left her queue, and her progress bar follows the host's video. "Only the host's socket is allowed to send the position; the server ignores it from anyone else."
- Instead of the host skipping, Sara and Ali both press "Vote to skip". With 3 people in the room 2 votes are needed, so the second vote skips the song for everyone and it moves to "Recently played". "The server decides when half the room agrees; guests can't just skip on their own." "When a song ends on its own the player moves on by itself, and a video that cannot be embedded is skipped with a notice."

**3:55 to 4:00, host controls (optional, if time allows).** Under "Room controls", switch on "Lock the queue": Sara's add box turns into a lock notice, but she can still vote. Switch it off again.

**4:00 to 4:30, a refused host-only action.**
- In Sara's window, point out that she has no Skip, Close or host player button.
- "Hiding buttons is not security, so the server checks too." Open the console with Cmd+Option+J (Chrome may ask you to type `allow pasting` first) and run:

  ```js
  fetch('/api/rooms/' + location.pathname.split('/')[2], { method: 'DELETE', headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } }).then((r) => r.json()).then(console.log)
  ```

  It prints `{error: 'Only the host can do this'}` with status 403.
- Start the tests now in the fourth terminal tab, because they take about 30 seconds:

  ```bash
  npm --prefix server test
  ```

**4:30 to 5:00, tests and close.**
- Show the result: 89 tests passing across registration, login, voting rules, host-only protection, host controls, simultaneous votes, vote to skip and the live Socket.IO events. "They run against an in-memory MongoDB, so they never touch the real database."
- In the Host window click "Close room" and confirm. Sara and Ali both see "This room has been closed".

## If something goes wrong

- **"Reconnecting..." badge:** the server stopped. Restart `npm --prefix server run dev`; the pages reconnect by themselves.
- **No sound:** click "Start the music" again and check the Mac's volume.
- **Login fails on the demo accounts:** run `npm --prefix server run seed` again.
