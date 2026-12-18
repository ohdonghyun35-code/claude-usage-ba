import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { UsageSnap, UsageWindow } from '../types'

const CMD = 'usage-bar'
const snap = atom({ plugin: 'usage-bar', key: 'snap' } as const, null, {
  shape: 'snap-1',
})

const pick = (list: SessionRateLimit[], kind: string): UsageWindow | null => {
  const w = list.find(one => one.kind === kind)
  return w ? { percent: w.percentUsed, resetsAt: w.resetsAt ?? null } : null
}

// 남은 시간: "2일 3시간", "3시간 12분", "45분"
const left = (resetsAt: string | null, now: number): string => {
  if (!resetsAt) return '?'
  const ms = Date.parse(resetsAt) - now
  if (!(ms > 0)) return '곧'
  const min = Math.floor(ms / 60000)
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  const m = min % 60
  if (d > 0) return `${d}일 ${h}시간`
  if (h > 0) return `${h}시간 ${m}분`
  return `${m}분`
}

const pct = (n: number) => `${Math.round(n)}%`

const part = (label: string, w: UsageWindow | null, now: number) =>
  w ? `${label} ${pct(w.percent)} (${left(w.resetsAt, now)} 후 리셋)` : `${label} –`

const line = (s: UsageSnap) =>
  `${part('세션', s.session, s.measuredAt)} · ${part('주간', s.weekly, s.measuredAt)}`

// 엔진이 이미 들고 있는 값(마지막 응답의 한도 정보)을 읽기만 함: API 호출 없음
const refresh = async ($: EngineInterface): Promise<UsageSnap | null> => {
  const { rateLimits } = await $.session.usage()
  const next: UsageSnap = {
    session: pick(rateLimits, 'five_hour'),
    weekly: pick(rateLimits, 'seven_day'),
    measuredAt: await $.clock.now(),
  }
  if (!next.session && !next.weekly) {
    const old = await read($, snap)
    if (!old) $.ui.status('사용량: 다음 응답 후 표시')
    return old
  }
  await update($, snap, () => next)
  $.ui.status(line(next))
  return next
}

const PANE = 'usage'
const openPane = ($: EngineInterface) =>
  $.ui.open({ id: PANE, title: 'Claude 사용량', placement: 'widget', rows: 3 })

// 띠와 패널이 같이 쓰는 그림: 값이 없을 때도 한 줄은 늘 보임
const view = (
  $: EngineInterface,
  e: Parameters<EngineInterface['ui']['resolve']>[0],
  s: UsageSnap | null,
) => {
  const { Box, Text } = $.ui.resolve(e)
  if (!s) {
    return <Text dimColor>사용량: 다음 응답이 끝나면 표시돼요</Text>
  }
  const isTerm = e.surface === 'terminal'
  const bar = (label: string, w: UsageWindow | null) => {
    if (!w) return <Text dimColor>{label} –</Text>
    const p = Math.max(0, Math.min(100, Math.round(w.percent)))
    const color = p >= 90 ? 'error' : p >= 70 ? 'warning' : 'success'
    return (
      <Box flexDirection="column" flexGrow={1} gap="xs">
        <Text dimColor>
          {label} {pct(w.percent)} · {left(w.resetsAt, s.measuredAt)} 후 리셋
        </Text>
        <Box
          width="100%"
          height={isTerm ? 1 : 0.3}
          backgroundColor={isTerm ? 'userMessageBackground' : 'promptBorder'}
        >
          <Box width={`${p}%`} height={isTerm ? 1 : 0.3} backgroundColor={color} />
        </Box>
      </Box>
    )
  }
  return (
    <Box gap="md">
      {bar('세션(5시간)', s.session)}
      {bar('주간', s.weekly)}
    </Box>
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      await $.command.register({
        name: CMD,
        description: '사용량 표시 새로고침 (5시간·주간)',
        immediate: true,
      })
    } catch {
      $.ui.toast('usage-bar: 슬래시 명령 등록 실패')
    }
    // 시작·재로드 때 엔진이 이미 가진 값을 한 번 읽음 (반복 아님, API 호출 없음)
    const old = await read($, snap)
    if (old) $.ui.status(line(old))
    await refresh($).catch(() => null)
    void openPane($).catch(() => null)
    return next(e)
  })

  on('command.run', { command: CMD }, async $ => {
    const s = await refresh($)
    void openPane($).catch(() => null)
    return { text: s ? line(s) : '사용량 정보가 아직 없어요 (첫 응답 이후에 표시됩니다).' }
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (!e.agentId) await refresh($)
    return done
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    return view($, e, await read($, snap))
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) =>
    view($, e, await read($, snap)),
  )
}
