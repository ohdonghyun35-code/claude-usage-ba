import { expect, test, mock } from 'claude-code/testing'

test('/usage-bar shows both windows in Korean', async ($, on) => {
  const now = Date.parse('2026-12-18T00:00:00Z')
  mock.clock(on, { now })
  on('session.usage', () => ({ value: {
    startedAt: 0,
    context: { percent: 10 } as never,
    rateLimits: [
      { kind: 'five_hour', percentUsed: 42.4, resetsAt: '2026-12-18T02:15:00Z' },
      { kind: 'seven_day', percentUsed: 7, resetsAt: '2026-12-20T03:00:00Z' },
    ],
  } }))
  const out = await $.command.run({ command: 'usage-bar', args: '' } as never)
  expect(JSON.stringify(out)).toContain('세션 42%')
  expect(JSON.stringify(out)).toContain('주간 7%')
  expect(JSON.stringify(out)).toContain('세션 42% (2시간 15분 후 리셋)')
  expect(JSON.stringify(out)).toContain('주간 7% (2일 3시간 후 리셋)')
})
