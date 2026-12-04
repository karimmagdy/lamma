# لمّة (Lamma)

Party games for up to 8 phones in one online room. Plain HTML/CSS/JS with no build step and no framework.
The UI is Egyptian Arabic and right-to-left. The word games can also be played in English.

- **Live web:** https://karimmagdy.github.io/lamma (GitHub Pages, served from `main`)
- **Android:** a Capacitor wrapper builds `Lamma.apk` from a copy of these files (`www/`). That wrapper
  currently lives only on Karim's PC and is **not** in this repo, so cloud sessions can't build the APK.
- **Realtime:** Supabase Realtime broadcast and presence only. There are no tables and no auth. The
  project URL and the publishable key are at the top of `js/app.js`. The publishable key is meant to be
  public.

## Layout

| Path | What |
|---|---|
| `index.html` | All screens (home, join, lobby, game, menu, wait) and the script tags |
| `js/kit.js` | `Lamma` (`K`): shared helpers. Answer matching (`K.norm`, `K.same`, `K.fold`, `K.nums`), sounds, confetti, chips/scores HTML |
| `js/app.js` | The room shell: create and join rooms, host logic, resending, rendering. Read its header comment |
| `games/*.js` | One file per game; each calls `Lamma.register({...})` |
| `css/app.css` | Shared styles. Games inject their own `<style>` from `style()` |
| `vendor/supabase-2.99.3.js` | supabase-js UMD build, kept in the repo so it can't drift on a CDN |
| `tests/` | Node tests: `node tests/norm.test.js` |

## How a room works

The room creator (host) holds the truth. Guests only send numbered `act` messages. The host applies them
with the game's `act()` and broadcasts the whole room state. Anything not acknowledged is resent every
2.5 s, so dropped messages recover on their own.

If the host closes the page, the room pauses until the host reopens the link. The host's state is saved in
`localStorage`. Guests who wait more than 10 s see "صاحب الأوضة مش موجود".

## Game module contract

```js
Lamma.register({
  id, name, icon, blurb, min, max,
  cat: 'party' | 'en',            // home-screen group ('en' = word games, Arabic or English)
  settings: [{ key, label, def, options:[{v, label}] }],   // lobby dropdowns; a 'lang' key = language
  init(n, prevPub, settings) -> pub,            // host: new round. pub is seen by everyone
  secrets?(pub, n) -> [seat0, …, seatN-1, hostStore],      // host: per-seat private data; index n = host-only
  act(S, seat, a),                // host: apply a move. S = {pub, secret, n, hostSeat, now}; mutate in place
  tick?(S) -> changed,            // host: every second (timers). Return true to broadcast
  render(root, ctx),              // everyone: draw from ctx.pub / ctx.priv. See ctxFor() in app.js
  sync?(ctx), onEmit?(ctx, data, fromSeat),     // after each state / live non-state messages (drawing)
});
```

Rules:
- Only the host's `act` and `tick` change state. `render` must never change `pub`. It sends moves with `ctx.act({...})`.
- Never put a secret answer in `pub`. Use `secrets()` and `S.secret[S.n]` (host only).
- Use `ctx.now()` for deadlines. It corrects guest clock skew.

## Answer matching: always use `K.norm` / `K.same`

Never write a per-game normaliser. `K.norm` handles:
- hamza and alef forms, ة/ه, ى/ي, tashkeel
- "ال" at the start of each word, and a leading a/an/the
- Arabic and Eastern digits
- number words, so اتنين = اثنان = ٢ = 2 = two
- Latin accents

Add new cases to `tests/norm.test.js`. Two games need letter-level rules and build on `K.fold` instead:
- `alpha.js` needs alphabet positions
- `words.js` keeps ة and ء as their own keyboard letters

## Adding or changing a game

1. Create `games/<id>.js` and register it as above. Keep word lists and question banks at the top of the file.
2. Add a `<script src="games/<id>.js?v=N">` before `js/app.js` in `index.html`.
3. **Bump `?v=N` on every script and CSS tag in `index.html`** whenever any file changes, or phones keep
   the cached old files.
4. Test locally: run `python3 -m http.server`, then open `http://localhost:8000/?as=a` and
   `http://localhost:8000/?as=b` in two tabs. `?as=` gives each tab its own player id.
5. Run `node tests/norm.test.js`.

## Conventions

- All UI text is Egyptian Arabic (عامية), short and friendly. English text appears only inside English-mode games.
- Commit one game or fix per commit or branch, with a plain description of what players will notice.
