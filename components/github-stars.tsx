'use client'

import { useEffect, useState } from 'react'

type Snapshot = { count: number; checked: string; updated: number }
const refreshMs = 15 * 60 * 1000

export function GitHubStars({ url, fallback, checked }: {
  url: string
  fallback: number
  checked?: string
}) {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  useEffect(() => {
    const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?$/.exec(url)?.[1]
    if (!repo) return
    const key = 'github-stars:' + repo
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      try {
        const response = await fetch('https://api.github.com/repos/' + repo, { signal: controller.signal })
        if (!response.ok) return
        const count = (await response.json()).stargazers_count
        if (!Number.isSafeInteger(count) || count < 0 || controller.signal.aborted) return
        const value = { count, checked: new Date().toISOString().slice(0, 10), updated: Date.now() }
        setSnapshot(value)
        localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // Keep the last reading when GitHub or browser storage is unavailable.
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, refreshMs)
      }
    }
    let delay = 0
    try {
      const cached = JSON.parse(localStorage.getItem(key) || 'null')
      if (Number.isSafeInteger(cached?.count) && cached.count >= 0 && Number.isFinite(cached.updated)
          && cached.updated <= Date.now() && cached.updated >= Date.parse(checked || '1970-01-01')) {
        setSnapshot(cached)
        delay = Math.max(0, cached.updated + refreshMs - Date.now())
      }
    } catch {
      // Storage is optional.
    }
    timer = setTimeout(refresh, delay)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [url, checked])

  const count = snapshot?.count ?? fallback
  return (
    <a href={url} target="_blank" rel="noreferrer" className="hover:text-accent"
      title={snapshot || checked ? `Count checked on ${snapshot?.checked ?? checked}` : undefined}>
      <span aria-hidden="true">★ </span>
      {count} GitHub {count === 1 ? 'star' : 'stars'}
    </a>
  )
}
