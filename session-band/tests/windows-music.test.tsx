import { expect, test } from 'claude-code/testing'
import type { MountTarget } from 'claude-code/testing'

const OK = { stderr: '', isStdoutTruncated: false, isStderrTruncated: false }
const out = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, ...OK } })
const BAND = {
  plugin: 'session-band',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120 },
} as unknown as MountTarget<'terminal', 'AbovePrompt'>
const CLIAMP = 'C:\\Users\\ann\\go\\bin\\cliamp.exe'
const SPOTIFY = 'C:\\Users\\ann\\AppData\\Local\\Packages\\SpotifyAB.SpotifyMusic_zpdnekdrzrea0'

// A Windows computer with cliamp 3 and the Spotify app: what each answered on 2026-12-31.
function windows(on: any) {
  const pc = { runs: [] as string[][], env: [] as unknown[], store: new Map<string, unknown>(), db: 0, spotify: 'paused', percent: 100, hasFfmpeg: false }
  on('store.get', (_: unknown, e: any) => ({ value: pc.store.get(e.key) }))
  on('store.set', (_: unknown, e: any) => {
    pc.store.set(e.key, e.value)
    return { value: undefined }
  })
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'genre' } }))
  on('session.cwd', () => ({ value: 'C:\\work\\my-project' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000 }, rateLimits: [] } }))
  on('clock.every', () => ({ value: undefined }))
  on('clock.sleep', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('fs.exists', (_: unknown, e: any) => ({ value: [CLIAMP, SPOTIFY].some(f => e.path === f || e.path.endsWith(`/${f}`)) }))
  on('process.run', (_: unknown, e: any) => {
    const argv: string[] = [...e.argv]
    pc.runs.push(argv)
    if (argv[0] === 'cmd.exe') return out('C:\\Users\\ann\r\n')
    if (argv[0] === 'git') return out('', 128)
    if (argv[0] === 'ffmpeg') return out('', pc.hasFfmpeg ? 0 : 1)
    if (argv[0] === CLIAMP) {
      pc.env.push(e.env?.CLIAMP_CONFIG_DIR ?? e.init?.env?.CLIAMP_CONFIG_DIR)
      if (argv[1] === 'volume') pc.db = Number(argv[2])
      if (argv[1] === 'remote' && argv[2] === 'state') {
        return out(JSON.stringify({ player: { state: 'playing' }, track: { title: 'So Broke', artist: 'HoliznaCC0', station: 'Lofi' }, queue: { index: 0, length: 15 }, settings: { volume: pc.db } }))
      }
      if (argv[3] === 'provider.search') {
        return out(JSON.stringify({ items: ['AAC', 'MP3'].map(codec => ({ title: `Jazz ${codec}`, path: `https://radio.example/${codec}`, provider_meta: { 'radio.codec': codec } })) }))
      }
      return out('{}')
    }
    const script = argv[4] ?? ''
    if (script.includes('.PlaybackStatus)')) return out(`${pc.spotify}\tDolly Parton\tJolene\r\n`)
    if (script.includes('TryPlayAsync')) pc.spotify = 'playing'
    if (script.includes('TryPauseAsync')) pc.spotify = 'paused'
    const move = /Move\('Spotify',(-?[\d.]+)\)/.exec(script)
    if (move) return out(`${(pc.percent += Number(move[1]) * 100)}\r\n`)
    return out('')
  })
  return pc
}

test('with cliamp 3 each volume press goes one step further, and its folder is outside AppData', async ($, on) => {
  const pc = windows(on)
  await $.session.start({ cwd: 'C:\\work\\my-project', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(BAND)
  expect((await ui.find({ type: 'Text', text: /ON AIR ·/ }))?.text).toBe('● ON AIR · CH 01/15 · 0 dB')
  await ui.press({ key: 'quieter' })
  await ui.press({ key: 'quieter' })
  expect(pc.runs.filter(r => r[1] === 'volume').map(r => r[2])).toEqual(['-6', '-12'])
  expect((await ui.find({ type: 'Text', text: /ON AIR ·/ }))?.text).toBe('● ON AIR · CH 01/15 · -12 dB')
  await ui.press({ key: 'louder' })
  expect(pc.db).toBe(-6)
  expect(new Set(pc.env)).toEqual(new Set(['C:\\Users\\ann\\.config\\cliamp']))
  await ui.unmount()
})

test('with cliamp 3 a genre is searched, saved and played by the version 3 names', async ($, on) => {
  const pc = windows(on)
  await $.session.start({ cwd: 'C:\\work\\my-project', surface: 'desktop', isInteractive: true })
  expect((await $.command.run({ command: 'genre', args: 'jazz' } as never)) as unknown).toMatchObject({ text: 'jazz: 1 stations. ⏮ ⏭ switch between them.' })
  const calls = pc.runs.filter(r => r[2] === 'call')
  expect(calls.map(r => r[3])).toEqual(['provider.search', 'playlist.create', 'playlist.replace', 'queue.load', 'player.play'])
  expect(calls.some(r => r.includes('--wait'))).toBe(false)
  // Without ffmpeg an AAC station would not play, so only the MP3 one is saved; with it, both are.
  expect(JSON.parse(calls[2]?.[5] ?? '{}').tracks.map((t: { title: string }) => t.title)).toEqual(['Jazz MP3'])
  pc.hasFfmpeg = true
  expect((await $.command.run({ command: 'genre', args: 'jazz' } as never)) as unknown).toMatchObject({ text: 'jazz: 2 stations. ⏮ ⏭ switch between them.' })
  expect(JSON.parse(calls[1]?.[5] ?? '{}')).toEqual({ provider: 'local', name: 'session-band genre' })
})

test('on Windows the band switches to Spotify, plays, turns it down and opens a playlist or a search', async ($, on) => {
  const pc = windows(on)
  const ran = (text: string) => pc.runs.some(r => r[0] === 'powershell.exe' && r[4]?.includes(text))
  await $.session.start({ cwd: 'C:\\work\\my-project', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'source' })
  expect((await ui.find({ type: 'Text', text: /Jolene/ }))?.text).toBe('Dolly Parton - Jolene')
  // No volume is shown before the mixer was asked for one.
  expect((await ui.find({ type: 'Text', text: /^● ON AIR/ }))?.text).toBe('● ON AIR')
  await ui.press({ key: 'quieter' })
  await ui.press({ key: 'quieter' })
  expect((await ui.find({ type: 'Text', text: /ON AIR ·/ }))?.text).toBe('● ON AIR · 80%')
  await ui.press({ key: 'next' })
  expect(ran('TrySkipNextAsync')).toBe(true)
  await ui.select({ key: 'genre-list', value: 'jazz' })
  expect(ran("Start-Process 'spotify:playlist:37i9dQZF1DXbITWG1ZJKYt'")).toBe(true)
  await ui.input({ key: 'genre-search', text: "rock 'n' roll" })
  expect(ran("Start-Process 'spotify:search:rock%20%27n%27%20roll'")).toBe(true)
  await ui.press({ key: 'source' })
  expect(pc.spotify).toBe('paused')
  expect(pc.runs.some(r => r[0] === '/usr/bin/osascript' || r[0] === '/usr/bin/open')).toBe(false)
  await ui.unmount()
})
