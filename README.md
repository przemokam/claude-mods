# claude-mods

Mods for Claude Code.

## session-band

A band above the prompt that shows, at a glance:

- the project, branch, session cost and how long the prompt cache stays warm;
- context fill against the auto-compact point, with a segmented buffer bar;
- the 5-hour and 7-day usage limits with their reset times (account-wide: a session that has no reading yet shows the last one any session saw, until that window resets);
- **REC**: masks e-mails, IPs, tokens, passwords and your login on screen while you record or share it (`/rec on|off|add <word>|remove <word>|list`);
- **New chat**: asks Claude to write a handoff note to `~/.claude/handoffs/` and puts the prompt for the next conversation on the clipboard;
- a music strip for [cliamp](https://github.com/bjarneo/cliamp) radio or the Spotify app (macOS and Windows): play/pause, previous, next, volume, a genre list and a search field.

### Skins

Three skins, switched live with the **◐** button in the band (hotkey `s`) or `/skin [neon|hacker|pro|list]`. The choice is remembered between sessions.

**neon**

![neon skin](screenshots/neon.webp)

**hacker**

![hacker skin](screenshots/hacker.webp)

**pro**

![pro skin](screenshots/pro.webp)

### Install

At the prompt of a terminal session:

```
/plugin install session-band --marketplace przemokam/claude-mods
```

Answer `y` to add the marketplace, then choose a scope.

From a shell:

```bash
claude plugin install session-band --marketplace przemokam/claude-mods
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `przemokam/claude-mods`, then Add plugin.

### Radio: installing cliamp

The radio strip drives [cliamp](https://github.com/bjarneo/cliamp) (MIT), a terminal music player with about 58,000 online radio stations. Without cliamp the strip stays offline and everything else in the band works.

**macOS**

```bash
brew install bjarneo/cliamp/cliamp
```

**Windows** (PowerShell, no admin rights needed)

```powershell
$zip = "$env:TEMP\cliamp.zip"
Invoke-WebRequest https://github.com/bjarneo/cliamp/releases/latest/download/cliamp-windows-amd64.zip -OutFile $zip
Expand-Archive $zip -DestinationPath "$env:TEMP\cliamp" -Force
New-Item -ItemType Directory -Force "$HOME\go\bin" | Out-Null
Copy-Item "$env:TEMP\cliamp\cliamp-windows-amd64\cliamp.exe" "$HOME\go\bin\"
```

`cliamp.exe` needs no other files. The band keeps its settings and control socket in `~\.config\cliamp`, not in `%APPDATA%`: programs started by the Claude desktop app see a private copy of AppData, where the socket does not work. To use the same player from a terminal, set `CLIAMP_CONFIG_DIR` to that folder there.

Optional, for YouTube, SoundCloud and AAC/Opus streams (both must be on `Path`; without ffmpeg the genres hold only MP3 stations):

```powershell
winget install Gyan.FFmpeg
winget install yt-dlp.yt-dlp
```

**Linux**: see [cliamp's install guide](https://github.com/bjarneo/cliamp#install).

The band finds cliamp by itself: on macOS and Linux at `/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin` or `~/go/bin`, on Windows at `~\go\bin` or `%LOCALAPPDATA%\Programs\cliamp\cliamp-windows-amd64`, and otherwise on `Path`. If you install cliamp while Claude is open, just press ▶: the band looks for it again.

The band speaks to cliamp 2 and cliamp 3.

> **Windows status.** Run on Windows 11 on 2026-12-31 with cliamp 3.1.0 and the Spotify app from the Microsoft Store: starting the radio, stations, volume, genres, and Spotify's play, pause, skip and volume. If something does not work, please open an issue.

### Music by genre

Under the player sit a **Genre** list and a search field; the **♫** button (hotkey `g`) steps to the next genre, and `/genre` does the same from the prompt (`/genre jazz`, `/genre next`, `/genre list`).

- **cliamp radio**: the list holds cliamp's own channels and 26 genres. Any word typed in the field searches cliamp's [Radio Browser](https://www.radio-browser.info) directory by station name and loads up to 20 MP3/AAC stations (for example `country`, `polska`, `k-pop`); ⏮ ⏭ move between them. The stations go into one local cliamp playlist, `session-band genre`, rewritten on each pick. `/genre cliamp` brings back cliamp's channels.
- **Spotify (macOS)**: with the Spotify app installed, the **⇄** button (hotkey `m`) or `/genre spotify` switches the strip to the app and pauses cliamp; `/genre cliamp` or ⇄ switches back and pauses Spotify. It drives the app through AppleScript with the app's own login, so no developer account or API key. The list holds 26 genre playlists; a pasted Spotify link (playlist, album, artist or track) plays at once. AppleScript cannot search Spotify, so any other word opens the app's own search for it. The first use may ask macOS to let Claude control Spotify.
- **Spotify (Windows)**: the same **⇄** button, through Windows' own media controls and volume mixer, again with the app's own login. A genre or a pasted link opens in Spotify, where you press play: Windows has no way to start a playlist from outside. The volume shows after the first press of VOL − or VOL +.

### Notes

- The context gauge counts against 500K tokens (`COMPACT_AT` in `hooks/register.tsx`); keep it in step with `autoCompactWindow` in your `~/.claude/settings.json`.
- Tests: `claude plugin test session-band`.

## License

MIT
