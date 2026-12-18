export type UsageWindow = { percent: number; resetsAt: string | null }
export type UsageSnap = {
  session: UsageWindow | null
  weekly: UsageWindow | null
  measuredAt: number
}

declare module 'claude-code' {
  interface PluginState {
    'usage-bar': { snap: Shaped<UsageSnap | null> }
  }
}
