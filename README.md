# JamRoom

A collaborative music room. A host creates a room and gets a 6-character code. Friends join on their phones, add YouTube songs by link, and vote them up or down. The queue re-orders live for everyone, and the host's device plays the top song in a YouTube player and moves on automatically when it ends.

**Live:** https://jamroom-coral.vercel.app (website on Vercel) with the server at https://jamroom-api-1e4u.onrender.com (Render, free plan; the first visit after 15 idle minutes takes about a minute while it wakes up).

Built for a Web Engineering course with the MERN stack: MongoDB Atlas, Express, React (Vite) and Node, plus Socket.IO for live updates.

## Contents

- [Setup on a Mac](#setup-on-a-mac)
- [Running the app](#running-the-app)
- [Song search](#song-search)
- [Inviting friends](#inviting-friends)
- [Demo data](#demo-data)
- [Project layout](#project-layout)
- [Architecture](#architecture)
- [Data model](#data-model)
- [REST API](#rest-api)
- [Socket.IO events](#socketio-events)
- [Rules enforced on the server](#rules-enforced-on-the-server)
- [How JWT works here](#how-jwt-works-here)
- [How Socket.IO works here](#how-socketio-works-here)
- [Tests](#tests)
- [Deployment](#deployment)

## Setup on a Mac

1. Install Node.js 20 or newer (this project was built on Node 26):

   ```bash
   brew install node
   ```

2. Install the packages for both halves of the project:

   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

3. Create a free MongoDB Atlas cluster, add a database user, allow your IP address under Network Access, and copy the connection string from Connect > Drivers.

4. Create the server settings file and fill it in:

   ```bash
   cp server/.env.example server/.env
   ```

   | Variable | Meaning |
   | --- | --- |
   | `PORT` | Port for the API. 4000 is used because macOS reserves 5000 for AirPlay. |
   | `MONGO_URI` | Atlas connection string, with `/jamroom` as the database name. |
   | `JWT_SECRET` | Any long random string. It signs the login tokens. |
   | `CLIENT_URL` | Address of the client, used for CORS. `http://localhost:5173` in development. |
   | `YOUTUBE_API_KEY` | Optional. Turns on "search songs by name" and Spotify links. Without it, pasting YouTube links still works. See [Song search](#song-search). |

   `server/.env` is listed in `.gitignore` and must never be committed.

## Running the app

Open two terminal tabs in the project folder.

```bash
npm --prefix server run dev
```

```bash
npm --prefix client run dev
```

Then open http://localhost:5173.

If Atlas is slow or briefly unreachable, the server does not give up straight away: it tries to connect up to 5 times, 3 seconds apart, and prints each failed attempt. If all 5 fail it stops with a message telling you to check `MONGO_URI`, your internet connection and Network Access in Atlas.

To join from a phone, connect the phone to the same Wi-Fi and open the invite link shown on the host player (see Inviting friends below). The client forwards `/api` and `/socket.io` to the server, so the phone only needs to reach port 5173.

## Song search

The add box takes three kinds of input:

- **A song name**, such as `yellow coldplay`. JamRoom searches YouTube and shows up to 8 results that can be played in the player; tap Add on one.
- **A YouTube link**, as before.
- **A Spotify song link**, such as `https://open.spotify.com/track/...`. JamRoom reads the song name and artist from Spotify's public song page, searches YouTube for them, and adds the top result. No Spotify account is needed. Album and playlist links are refused.

Searching uses the YouTube Data API, which needs a free API key:

1. Open https://console.cloud.google.com, create a project, and enable **YouTube Data API v3** for it.
2. Under **APIs & Services → Credentials**, create an **API key**. Restrict it to the YouTube Data API v3.
3. Put it in `server/.env` as `YOUTUBE_API_KEY=...` and restart the server.

The free quota allows 100 searches a day per project. Each search, and each Spotify link, uses one. JamRoom remembers each search for 10 minutes, so repeating the same search is free. When the quota runs out, search answers "Song search is unavailable right now" and pasting YouTube links keeps working.

## Inviting friends

Every room has an invite link, `/room/CODE`, that opens the room directly. A friend who is not logged in is sent to log in or register and then lands straight in the room. The host player shows the link as a QR code, with buttons to copy the code, copy the link, or share it where the browser supports sharing.

In development the page runs on `localhost`, which a phone cannot open. The client therefore asks the server for the computer's Wi-Fi address (`GET /api/network`) and builds the link from it as a host name, for example `http://192-168-1-20.sslip.io:5173/room/JAMMER` (sslip.io is a public name service that points such a name back at that address). A bare address like `http://192.168.1.20:5173` would also open the room, but YouTube refuses to play embedded videos on a page opened from a bare IP address (player error 150), so nobody on it could hear the music. The Vite config allows these names with `allowedHosts: ['.sslip.io']`. Phones must be on the same Wi-Fi. In production the link simply uses the site's own address.

## Listening on a phone

The music plays on the host player's device. A guest who also wants to hear it presses "Listen on this phone" on the "Now playing" card. That opens a second YouTube player under the card, kept in step with the host's position and pause state from the `playback` events (`client/src/components/ListenAlong.jsx`).

Phones often block sound that starts without a tap. The player unmutes itself when it is ready, and if the song is not actually playing a couple of seconds later, or is muted, a "Tap to hear the music" cover appears; tapping it unmutes, jumps to the host's position and plays. If YouTube refuses to play a song inside the page, the cover offers "Open it on YouTube" instead.

Rooms you join appear under "Rooms you've joined" on your dashboard.

## Demo data

```bash
npm --prefix server run seed
```

This creates three demo accounts and a room with five songs and some votes. Running it again resets the demo data and leaves everything else alone.

| Account | Email | Password |
| --- | --- | --- |
| Demo Host | `host@jamroom.demo` | `demo1234` |
| Demo Sara | `sara@jamroom.demo` | `demo1234` |
| Demo Ali | `ali@jamroom.demo` | `demo1234` |

Room code: `JAMMER`

## Project layout

```
jamroom/
  client/                 React app (Vite)
    src/
      api.js              fetch helper that adds the JWT
      socket.js           Socket.IO connection
      context/            AuthContext (current user, login, logout)
      hooks/useRoom.js    room state, REST actions and live events
      components/         Header, NowPlaying, SongList, InviteCard, QrCode, YouTubePlayer ...
      utils/invite.js     invite link, copy and share helpers
      pages/              Home, Register, Login, Dashboard, Room, HostPlayer
  server/                 Express API
    src/
      server.js           starts HTTP + Socket.IO after connecting to MongoDB
      app.js              Express app (also used by the tests)
      socket.js           Socket.IO setup and JWT handshake
      config/db.js        Mongoose connection
      models/             User, Room, Song
      middleware/         auth, room lookup, host check, error handler
      routes/             auth, rooms, songs, health, network
      services/           queue sorting and broadcasting
      utils/              JWT, room codes, YouTube link parsing, HttpError
      seed.js             demo data
    tests/                Jest + Supertest
  docs/
    manual-test-checklist.md
```

## Architecture

```mermaid
flowchart LR
  subgraph Browsers
    Phone[Guest phones<br/>Room page]
    Host[Host laptop<br/>Host Player page]
  end

  subgraph Server[Node server on port 4000]
    API[Express REST API]
    IO[Socket.IO]
  end

  DB[(MongoDB Atlas)]
  YT[YouTube<br/>oEmbed + IFrame player]

  Phone -- "REST with JWT: add song, vote" --> API
  Host -- "REST with JWT: next, remove, close" --> API
  API -- Mongoose --> DB
  API -- "title + thumbnail lookup" --> YT
  API -- "after every change" --> IO
  IO -- "queue-updated, now-playing" --> Phone
  IO -- "queue-updated, now-playing" --> Host
  Host -- "plays video" --> YT
```

Every change goes through the REST API, which checks the rules, saves to MongoDB, and then tells Socket.IO to broadcast the new queue to everyone in that room. Sockets never change saved data. The one thing they accept is the host player's playback position, which is not stored in the database: the server checks that it comes from the host and relays it so guests can show a progress bar.

## Data model

```mermaid
erDiagram
  USER ||--o{ ROOM : hosts
  USER ||--o{ SONG : adds
  USER }o--o{ ROOM : joins
  ROOM ||--o{ SONG : contains
  ROOM |o--o| SONG : "currentSong"

  USER {
    ObjectId _id
    string name
    string email "unique"
    string passwordHash "bcrypt"
    date createdAt
  }
  ROOM {
    ObjectId _id
    string code "6 chars, unique"
    string name
    ObjectId host "User"
    ObjectId currentSong "Song or null"
    array members "Users who joined"
    array banned "Users the host removed"
    boolean locked "only the host can add"
    number maxSongsPerGuest "0 means no limit"
    date createdAt
  }
  SONG {
    ObjectId _id
    ObjectId room "Room"
    string youtubeId
    string title
    string thumbnail
    ObjectId addedBy "User"
    array votes "user + value (1 or -1)"
    array skipVotes "Users who voted to skip while it plays"
    number score
    string status "queued, playing, played"
    date playedAt "set when it finishes"
    date createdAt
  }
```

`score` is stored on the song (the sum of its votes) so the queue can be sorted by the database with `score` descending, then `createdAt` ascending.

## REST API

All routes start with `/api`. Every error has the same shape: `{ "error": "message" }`.

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| POST | `/auth/register` | anyone | Create an account. Returns `{ token, user }`. |
| POST | `/auth/login` | anyone | Log in. Returns `{ token, user }`. |
| GET | `/auth/me` | logged in | Return the current user. |
| GET | `/rooms` | logged in | Rooms you host (`rooms`) and rooms you have joined (`joinedRooms`). |
| POST | `/rooms` | logged in | Create a room. You become the host. |
| GET | `/rooms/:code` | logged in | Room details, queue, current song and recently played songs. |
| POST | `/rooms/:code/join` | logged in | Same as GET, and records you as a member so the room shows on your dashboard. |
| DELETE | `/rooms/:code` | host only | Close the room and delete its songs. |
| PATCH | `/rooms/:code` | host only | Change settings. Body: `{ locked }` and/or `{ maxSongsPerGuest }` (0 to 20, 0 means no limit). |
| DELETE | `/rooms/:code/members/:userId` | host only | Remove a guest: they are sent out, cannot come back, and their queued songs are deleted. |
| POST | `/rooms/:code/songs` | logged in | Add a song. Body: `{ url }`, a YouTube or Spotify song link. |
| POST | `/rooms/:code/next` | host only | Mark the current song as played and play the top queued song. |
| POST | `/songs/:id/vote` | logged in | Vote. Body: `{ value: 1 }` or `{ value: -1 }`. |
| DELETE | `/songs/:id/vote` | logged in | Take back your vote on a queued song. |
| POST | `/rooms/:code/skip-vote` | logged in | Vote to skip the song that is playing. Skips once at least half the people in the room have voted. |
| DELETE | `/songs/:id` | host, or whoever added it | Remove a queued song. |
| GET | `/health` | anyone | Server and database status, and whether song search is set up (`search`). |
| GET | `/search?q=...` | logged in | Search YouTube for songs by name. Returns up to 8 `{ youtubeId, title, channel, thumbnail }`. |
| GET | `/network` | anyone | The computer's Wi-Fi address in development, so invite links and QR codes work on phones. Returns `null` in production. |

`GET /rooms`, `POST /rooms/:code/join`, `PATCH /rooms/:code`, `DELETE /rooms/:code/members/:userId`, `DELETE /songs/:id/vote`, `POST /rooms/:code/skip-vote` and `GET /network` are not in the original brief. They were added for the dashboard room lists, invite links, host controls and smarter voting.

Status codes used: 200, 201, 400 (bad input), 401 (not logged in), 403 (not allowed), 404 (not found), 409 (duplicate), 502 (YouTube unreachable).

## Socket.IO events

| Direction | Event | Payload | When |
| --- | --- | --- | --- |
| client to server | `join-room` | room code | After connecting, and again after every reconnect. |
| server to client | `queue-updated` | `{ queue }` | After any add, vote, remove or next. |
| server to client | `now-playing` | `{ currentSong, history }` | When the host starts or skips a song. |
| server to client | `presence` | `{ people: [{ id, name }] }` | When someone opens or leaves the room. |
| server to client | `activity` | `{ id, actorId, type, text }` | Short notices: someone joined, added or upvoted a song, the host removed a song, a new song started. |
| client to server | `playback` | `{ songId, position, duration, playing }` | The host player, every 3 seconds and whenever it pauses or resumes. Ignored unless it comes from the host. |
| server to client | `playback` | same, plus `savedAt` | Relayed to everyone else in the room, and sent to anyone who joins later. |
| server to client | `skip-votes` | `{ songId, votes, needed }` | When someone votes to skip, and whenever people join or leave while there are skip votes. |
| server to client | `room-settings` | `{ locked, maxSongsPerGuest }` | When the host changes a setting. |
| server to client | `removed` | `{}` | Sent only to a guest the host removed, and to a removed guest who tries to join again. |
| server to client | `player-status` | `{ live }` | On joining, and whenever the host player starts sending playback or its page closes. Guests see "Waiting for the host's player" while it is `false`. |
| server to client | `room-closed` | `{}` | When the host closes the room. |

## Rules enforced on the server

- Login is required for everything except register, login and health.
- Queue order is highest score first; the earliest added song wins a tie.
- One vote per user per song. Voting again replaces the earlier vote, and a user can take their vote back.
- Each vote is saved in a single database update that also recalculates the score, so votes sent at the same moment from different phones are never lost.
- Everyone can see who voted for and against each song.
- Anyone can vote to skip the playing song, once per song. It is skipped when the votes reach half the people currently in the room, rounded up (1 of 1, 1 of 2, 2 of 3, 2 of 4). The server checks again whenever someone joins or leaves, so if people leave and the votes are now enough, the song is skipped straight away.
- Only the host can skip, close the room, or remove any song. Someone who added a song may remove their own.
- Links must be YouTube links (`youtube.com/watch`, `youtu.be`, `shorts`, `embed`, `live`, `music.youtube.com`) or Spotify song links (`open.spotify.com/track/...`, `spotify:track:...`). A Spotify link is turned into the matching YouTube video before it is added.
- A song that is already queued or playing in a room cannot be added again.
- Title and thumbnail come from YouTube's oEmbed endpoint, which needs no API key. A video that oEmbed reports as not embeddable is rejected when it is added. If a video still fails in the player, the host player skips it and shows a notice.
- Passwords are hashed with bcrypt. Tokens expire after 7 days.
- Only the host's socket can send playback progress; the same message from a guest is ignored.
- When the host locks the queue, guests cannot add songs (they can still vote). The host can always add.
- With a song limit, a guest cannot have more than that many songs waiting in the queue. Songs that are playing or played do not count. The host has no limit.
- A guest the host removed gets 403 "The host removed you from this room" on every room and song request, and their socket is turned away.
- Songs that finished playing are kept as history (newest first, last 10) and can be added again.

## How JWT works here

A JSON Web Token is a signed string that proves who you are without the server keeping a session.

1. You register or log in. The server checks the password with bcrypt and creates a token containing your user id, signed with `JWT_SECRET`, valid for 7 days (`server/src/utils/token.js`).
2. The client stores the token in `localStorage` and sends it with every request in the header `Authorization: Bearer <token>` (`client/src/api.js`).
3. The `requireAuth` middleware verifies the signature, loads the user, and puts it on `req.user` (`server/src/middleware/auth.js`). If the token is missing, changed or expired, the request gets a 401.
4. The token is signed, not encrypted. Anyone can read the user id inside it, but nobody can change it without the secret, because the signature would no longer match.

## How Socket.IO works here

HTTP is request and response: the server cannot speak first. Socket.IO keeps one connection open per browser so the server can push messages at any time.

1. When a room page opens, the client connects and sends its JWT in the handshake (`client/src/socket.js`).
2. The server verifies the token before accepting the connection (`server/src/socket.js`). A bad token is refused.
3. The client emits `join-room` with the room code. The server puts that socket into a Socket.IO "room" named after the code.
4. Whenever a REST route changes a queue, it calls `emitToRoom(code, 'queue-updated', { queue })`. Every socket in that room receives the new queue and React re-renders the list.
5. The server also keeps track of which sockets are in each room, so it can tell everyone who is listening right now (`presence`) and send short notices such as "Sara added Despacito" (`activity`).
6. The host player reports its position every few seconds. The server forwards it only if that socket belongs to the host, remembers the last value for people who join later, and every guest's progress bar counts forward on its own between updates.
7. If the connection drops, Socket.IO reconnects by itself. The client then joins the room again and reloads the queue, so nothing is missed.

## Tests

The server tests use Jest and Supertest. They run against an in-memory MongoDB (`mongodb-memory-server`), so they never touch the Atlas database, and YouTube's oEmbed call is replaced with a fake.

```bash
npm --prefix server test
```

The first run downloads a MongoDB binary and can take a minute.

Result on 15 November 2026:

```
PASS tests/songs.test.js
  adding songs
    ✓ adding a song requires login
    ✓ a logged in guest can add a song
    ✓ short youtu.be links are accepted
    ✓ a link that is not YouTube is rejected
    ✓ the same song cannot be added twice to one room
  voting rules
    ✓ voting requires login
    ✓ an upvote raises the score by one
    ✓ voting twice the same way counts only once
    ✓ a new vote replaces the previous vote
    ✓ votes from different users add up
    ✓ a vote other than 1 or -1 is rejected
    ✓ the queue is ordered by score, then by earliest added
  removing songs
    ✓ another guest cannot remove the song
    ✓ the person who added the song can remove it
    ✓ the host can remove any song

PASS tests/rooms.test.js
  rooms
    ✓ creating a room requires login
    ✓ a new room gets a 6 character code without confusing characters
    ✓ a guest can open a room by its code in any letter case
    ✓ an unknown code returns 404
  host-only protection
    ✓ a guest cannot close the room
    ✓ the host can close the room
    ✓ a guest cannot skip to the next song
    ✓ the host can play the top song and it leaves the queue
    ✓ next with an empty queue clears the current song

PASS tests/auth.test.js
  registration
    ✓ creates an account and returns a token
    ✓ stores a bcrypt hash instead of the password
    ✓ rejects an email that is already registered
    ✓ rejects an invalid email
    ✓ rejects a short password
    ✓ rejects a missing name
  login
    ✓ returns a token for the correct password
    ✓ rejects a wrong password
    ✓ rejects an unknown email
    ✓ rejects missing fields
  current user
    ✓ returns the user for a valid token
    ✓ rejects a request without a token
    ✓ rejects a made-up token

Test Suites: 3 passed, 3 total
Tests:       37 passed, 37 total
Snapshots:   0 total
Ran all test suites.
```

Manual tests for the screens, live updates and the player are in [docs/manual-test-checklist.md](docs/manual-test-checklist.md).

## Deployment

The website (the React client) goes on **Vercel** and the server (Express + Socket.IO) goes on **Render**. Limits below were checked on 28 November 2026 from each provider's documentation; check again before relying on them.

| Part | Host | Free-plan limits that matter |
| --- | --- | --- |
| Website | Vercel Hobby | Static files from `client/dist`; 100 GB of data transfer a month. |
| Server | Render web service, Free | Sleeps after 15 minutes without traffic and takes about a minute to wake. 750 instance hours a month. WebSockets are supported, and an open room keeps it awake because the host player reports its position every few seconds. |
| Database | MongoDB Atlas Free cluster | 0.5 GB storage, 500 connections, pauses after 30 days without activity. |
| Song search | YouTube Data API | 100 searches a day per Google Cloud project. |

Why not put the server on Vercel too: Vercel Functions now accept WebSockets (public beta), but connections close when a function reaches its maximum duration and new connections can reach a different instance. JamRoom keeps who is in each room and the host player's position in memory, so it would need a shared store such as Redis first. A single always-on server on Render keeps the code as it is.

When the free server is asleep, the website shows "Waking up the server…" until it answers.

### Steps

These steps were used for the live deployment above. Two things differed from the plan: Render asked for a card for identity verification even on the free plan (the workspace's build spend limit is $0 and billing shows $0), and the Render service was created from the public repository URL instead of the Blueprint, so Render does **not** redeploy on push; use **Manual Deploy** in Render after changing server code. The Vercel project was created with the Vercel CLI from the `client` folder (`vercel link`, `vercel env add VITE_API_URL ... --no-sensitive`, `vercel deploy --prod`), so it also deploys only when you run `vercel deploy --prod` again (or connect the Git repository in the Vercel project settings).

1. **Push the code to GitHub** (already done for this project: `zorhehs/jamroom`).
2. **Atlas:** under Network Access, allow `0.0.0.0/0`, because Render's free servers have no fixed IP address.
3. **Render (server):**
   1. Sign in at https://dashboard.render.com with GitHub.
   2. Choose **New → Blueprint**, pick the `jamroom` repository. Render reads `render.yaml` and creates the `jamroom-api` web service on the Free plan, with root directory `server`, build command `npm ci` and start command `npm start`.
   3. Fill in the secret values it asks for: `MONGO_URI` (your Atlas connection string), `YOUTUBE_API_KEY` (optional), and `CLIENT_URL` (leave it as `http://localhost:5173` for now). `JWT_SECRET` is generated for you.
   4. When the deploy finishes, open `https://<your-service>.onrender.com/api/health`. It should show `"database":"connected"`.
4. **Vercel (website):**
   1. Sign in at https://vercel.com with GitHub and choose **Add New → Project**, then import `jamroom`.
   2. Set **Root Directory** to `client`. Vercel detects Vite (build `npm run build`, output `dist`).
   3. Add the environment variable `VITE_API_URL` = your Render address, for example `https://jamroom-api.onrender.com` (no slash at the end).
   4. Deploy. `client/vercel.json` sends every path to `index.html`, so links such as `/room/JAMMER` work.
5. **Connect them:** in Render, set `CLIENT_URL` to your Vercel address, for example `https://jamroom.vercel.app`. Several addresses can be listed with commas (for example your production and preview addresses). Save; Render redeploys.
6. **Demo data (optional):** run `npm --prefix server run seed` on your Mac; it writes to the same Atlas database.
7. Open the Vercel address, register, create a room, and scan its QR code with a phone. Open the site a minute before presenting so the server is awake.
