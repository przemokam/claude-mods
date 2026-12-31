import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'session-band',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120 },
} as const

const ok = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })

// Outside a git repository the project is the working folder's name, and on Windows that path has backslashes.
test('in a Windows folder without git the band names the folder, and the handoff file name holds no path', async ($, on) => {
  let copied = ''
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('session.cwd', () => ({ value: 'C:\\Users\\ann\\Documents\\analysis' }))
  on('session.usage', () => ({ value: { startedAt: Date.now(), context: { tokens: 10_000, window: 1_000_000, percent: 1 }, rateLimits: [] } }))
  on('fs.exists', () => ({ value: false }))
  on('clock.every', () => ({ value: undefined }))
  on('clock.sleep', () => ({ value: undefined }))
  on('ui.copy', (_, e) => {
    copied = e.text
    return { value: { isCopied: true } }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('prompt.submit', () => ({ drop: 'test' }))
  on('process.run', (_, e) => (e.argv[0] === 'cmd.exe' ? ok('C:\\Users\\ann\r\n') : ok('', 128)))

  await $.session.start({ cwd: 'C:\\Users\\ann\\Documents\\analysis', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  await ui.press({ key: 'handoff' })
  expect(copied).toMatch(/^Read C:\\Users\\ann\\\.claude\\handoffs\\analysis-\d{4}-\d{2}-\d{2}-\d{4}\.md and continue/)
  expect((await ui.find({ type: 'Text', text: /^ANALYSIS$/ }))?.text).toBe('ANALYSIS')
  await ui.unmount()
})
