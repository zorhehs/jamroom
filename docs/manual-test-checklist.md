# Manual test checklist

Run through this with the server and client running (see the README). Use two browsers: a normal window for the host and a private window for the guest. Tick each box when the expected result appears.

Start by loading the demo data:

```bash
npm --prefix server run seed
```

## Accounts

- [ ] 1. Open http://localhost:5173. The start page shows the JamRoom title over the violet background and one card with a Log in / Create account switch (Log in selected) and the heading "Welcome back". Switching to Create account changes the heading to "Create your account".
- [ ] 2. In the Create account card, submit a password of 3 characters. The form refuses it.
- [ ] 3. Register with a new name, email and a 6+ character password. You land on the dashboard and your name is in the header.
- [ ] 4. Reload the page. You are still logged in.
- [ ] 5. Click "Log out", then try to open http://localhost:5173/dashboard. You are sent to the login page.
- [ ] 6. Log in with the right email and a wrong password. The message "Wrong email or password" appears.
- [ ] 7. Register again with the same email. The message "An account with this email already exists" appears.

## Rooms

- [ ] 8. Log in as `host@jamroom.demo` / `demo1234`. "Demo Party" with code `JAMMER` is listed under "My rooms".
- [ ] 9. Create a room called "Test room". The room page opens and shows a 6-character code with no O, 0, I or 1.
- [ ] 10. In the private window, log in as `sara@jamroom.demo` / `demo1234` and join with the code `ZZZZZZ`. The message "No room found with that code" appears.
- [ ] 11. Join with `jammer` in lower case. The Demo Party room opens and says "Hosted by Demo Host".
- [ ] 12. As Sara, check that there is no "Close room" or "Open host player" button.

## Songs and votes

- [ ] 13. As Sara, paste `https://vimeo.com/123` and add it. The message "Please paste a YouTube or Spotify song link" appears.
- [ ] 14. As Sara, paste `https://youtu.be/dQw4w9WgXcQ`. The message "This song is already in the room" appears.
- [ ] 15. As Sara, add `https://www.youtube.com/watch?v=hT_nvWreIhg`. It appears at the bottom of the queue with its title and thumbnail.
- [ ] 16. Look at the host window without reloading. The new song is already there.
- [ ] 17. As Sara, upvote the song you added. Its score goes up by one and the button turns lime.
- [ ] 18. As Sara, press upvote on it again. The score does not change.
- [ ] 19. As Sara, downvote the same song. The score drops by two, because the downvote replaced the upvote.
- [ ] 20. As the host, upvote "Ed Sheeran - Shape of You". Its score becomes 1 but it stays below "Despacito" (also 1), because the earlier song wins a tie. Now upvote it as Sara too: it moves above "Despacito" in both windows.
- [ ] 21. As Sara, check that "Remove" shows only on songs Sara added. Remove your own song; it disappears in both windows.

## Host player

- [ ] 22. As the host, open Demo Party and click "Open host player", then "Start the music". The top song starts playing with sound.
- [ ] 23. In Sara's window, "Now playing" shows the same song and it has left the queue.
- [ ] 24. Click "Skip". The next song by score starts, and Sara's window updates.
- [ ] 25. Drag the video to its last few seconds. When it ends, the next song starts by itself.
- [ ] 26. As the host, remove a song that Sara added. It disappears in both windows.
- [ ] 27. Skip until the queue is empty. The player shows "Nothing to play". Add a song as Sara; it starts playing on the host without any click.

## Host-only protection and closing

- [ ] 28. As Sara, open http://localhost:5173/room/JAMMER/host. You are sent back to the normal room page.
- [ ] 29. Stop the server (Ctrl+C in its terminal), then start it again. Both room pages keep working without a refresh: a new song added afterwards appears on both.
- [ ] 30. As the host, click "Close room" and confirm. The host returns to the dashboard and Sara sees "This room has been closed".

## Invites

- [ ] 33. As the host, open the host player. The invite card shows the code, a QR code on a white tile, and a link in the form `10-1-2-3.sslip.io:5173` built from your Wi-Fi address (not `localhost`, and not a bare IP).
- [ ] 34. Scan the QR code with a phone on the same Wi-Fi. The login page opens with "Log in to join room ...". After logging in, the phone lands in that room.
- [ ] 35. Click "Code" and "Copy link". The button briefly shows "Copied" and the text pastes correctly.
- [ ] 36. As Sara, open the dashboard. The room appears under "Rooms you've joined"; the host's dashboard lists it under "Your rooms" only.

## Live room feel

- [ ] 37. With the host and Sara both in the room, both pages show two avatars and "2 listening". The host's avatar has a lime ring. Close Sara's tab: the host's page drops to "1 listening".
- [ ] 38. When Sara opens the room, the host sees a notice "Demo Sara joined". When Sara adds or upvotes a song, the host sees a notice. Sara does not get notices for her own actions.
- [ ] 39. After the host starts the music, Sara's "Now playing" card shows a progress bar that moves and matches the host's video within a second or two.
- [ ] 40. Pause the video on the host. Sara's bar stops and shows "Paused". Press play again and it continues.
- [ ] 41. Click Skip. Everyone gets a "Now playing: ..." notice, and the previous song appears under "Recently played".
- [ ] 42. Under "Recently played", click "Again" on a song. It goes back into the queue. Clicking "Again" on a song that is already queued shows "This song is already in the room".

## Host controls

- [ ] 43. In the host player, start the music and press the pause button. The video pauses, the button changes to play, and Sara's progress bar shows "Paused". Press play to continue.
- [ ] 44. Drag the volume slider and press the speaker icon. The volume changes and mute works.
- [ ] 45. Under "Room controls", switch on "Lock the queue". Sara's add box is replaced by "The host has locked the queue" and she gets a notice. She can still vote. The host can still add songs.
- [ ] 46. Switch the lock off and set "Songs per guest" to 1. Sara sees how many songs she has left; once she has one waiting, adding another shows "You can have at most 1 song in the queue at once".
- [ ] 47. Under "People here now", press "Remove" next to Sara and confirm. Sara's page changes to "You were removed from this room", her queued songs disappear, and the host's count drops. Reloading does not let her back in.
- [ ] 48. As Sara, run the console command from the demo script against `/api/rooms/<code>` with `method: 'PATCH'` and body `{"locked": true}`. It returns 403 "Only the host can do this".

## Smarter voting

- [ ] 49. As Sara, upvote a song, then tap the lit-up arrow again. The vote is taken back and the score drops by one.
- [ ] 50. Tap a song's score. A small list shows who voted up and who voted down. Tap it again to hide it.
- [ ] 51. With the host, Sara and Ali in the room and a song playing, Sara presses "Vote to skip". Everyone sees "1 of 2 needed" and the host sees "1 of 2 want to skip".
- [ ] 52. Sara presses it again: the button stays disabled ("You voted to skip").
- [ ] 53. Ali presses "Vote to skip". The song is skipped for everyone and moves to "Recently played".
- [ ] 54. With 4 people in the room, one vote to skip shows "1 of 2". Two people close their tabs: the room drops to 2, and the song is skipped straight away because 1 of 1 is now enough.

## Host player status

- [ ] 55. With no host player open, Sara's "Now playing" card shows the "Waiting" badge and no listen button. The host's phone view shows an "Open host player" button there.
- [ ] 56. The host opens the host player and presses Start. Sara's card switches to the "Playing" badge with the progress bar. When the host closes the host player tab, Sara's card goes back to "Waiting".

## Card look and status

- [ ] 57. In the Log in card, press "Show" next to the password: the text becomes readable and the button says "Hide". Press it again: the dots return.
- [ ] 58. In a room with nothing queued and nothing playing, the page says "Nothing yet" under "Now playing" and "Nothing queued" under "Up next", each with a short hint.
- [ ] 59. The status badge on the "Now playing" card follows the host: "Playing" with a progress ring while music plays, "Paused" when the host pauses (Sara's progress bar stops too), "Waiting" without a host player.
- [ ] 60. The host player has no status badge and no green bars, only the song title and who added it.

## Listening on a phone

- [ ] 61. As Sara, while music plays, the "Now playing" card shows "Listen on this phone" and the line "The music plays on the host's device. Tap to hear it on yours too."
- [ ] 62. Press it. A video player opens under the card and the button says "Listening on this phone". If the phone blocks the sound, a dark "Tap to hear the music" cover appears; tapping it starts the sound in step with the host.
- [ ] 63. Pause the host. Sara's player pauses. Resume: it continues at the host's position, within a couple of seconds.
- [ ] 64. When the song changes, Sara's player loads the next song. If the phone blocks it again, the "Tap to hear the music" cover shows again.
- [ ] 65. If YouTube refuses to play a song inside the page, a cover says so and offers "Open it on YouTube". The page keeps working.
- [ ] 66. A friend on the same Wi-Fi opens the `...sslip.io` invite link and presses "Listen on this phone". The video plays (a link that is a bare IP such as `http://10.1.2.3:5173` makes YouTube refuse every video with error 150).

## Phone and layout

- [ ] 31. On a phone, the room page shows "Now playing", then the ranked queue, with the add-song box fixed to the bottom of the screen. Nothing scrolls sideways.
- [ ] 32. On a laptop, the host player shows three columns: invite and QR on the left, the video in the middle, the queue on the right.
