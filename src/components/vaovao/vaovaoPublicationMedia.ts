import type { VaovaoArticle } from '../../types/vaovao'

export function hasGeneratedSummary(article: Pick<VaovaoArticle, 'resume' | 'contenu'>) {
  const blocks = article.contenu?.blocs
  if (!blocks?.length || blocks.some(block => block.type !== 'paragraphe' || block.fragments.length !== 1 || block.fragments[0].lien || block.fragments[0].marques?.length)) return false
  const text = blocks.map(block => block.type === 'paragraphe' ? block.fragments[0].texte : '').join('\n\n')
  return article.resume === Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, 1000).join('')
}

type MediaState = { state: 'idle' | 'loading' | 'ready' | 'error'; url?: string }
type Entry = { snapshot: MediaState; promise?: Promise<string>; resolve?: (url: string) => void; reject?: (error: Error) => void; priority: boolean }
// One pool belongs to one authenticated publication view. No global cache:
// at most the ten authorized snapshot media, four downloads in flight.
export function createPublicationMediaPool(ids: string[], download: (id: string) => Promise<Blob>) {
  const entries = new Map<string, Entry>(ids.map(id => [id, { snapshot: { state: 'idle' }, priority: false }]))
  const listeners = new Set<() => void>()
  const queue: string[] = []
  let active = 0, disposed = false, owners = 0, owned = false
  let disposal: ReturnType<typeof setTimeout> | undefined
  const unavailable: MediaState = { state: 'error' }
  function inactive() { return disposed || (owned && owners === 0) }
  function emit() { if (!disposed) listeners.forEach(listener => listener()) }
  function drain() {
    while (!inactive() && active < 4 && queue.length) {
      const prioritized = queue.findIndex(id => entries.get(id)!.priority)
      const id = queue.splice(prioritized < 0 ? 0 : prioritized, 1)[0], entry = entries.get(id)!
      active++
      void Promise.resolve().then(() => { if (inactive()) throw new Error('Disposed'); return download(id) }).then(blob => {
        if (inactive()) throw new Error('Disposed')
        const url = URL.createObjectURL(blob)
        entry.snapshot = { state: 'ready', url }; entry.resolve?.(url); emit()
      }).catch(() => { entry.snapshot = { state: 'error' }; entry.reject?.(new Error('Media unavailable')); emit() })
        .finally(() => { active--; drain() })
    }
  }
  function dispose() {
    disposed = true; queue.length = 0
    for (const entry of entries.values()) {
      if (entry.snapshot.url) URL.revokeObjectURL(entry.snapshot.url)
      entry.snapshot = unavailable
      entry.reject?.(new Error('Disposed'))
    }
    listeners.clear()
  }
  return {
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } },
    snapshot(id: string) { return entries.get(id)?.snapshot ?? unavailable },
    request(id: string, priority = false): Promise<string> {
      const entry = entries.get(id)
      if (!entry || inactive() || entry.snapshot.state === 'error') return Promise.reject(new Error('Media unavailable'))
      entry.priority ||= priority
      if (entry.promise) return entry.promise
      entry.snapshot = { state: 'loading' }
      entry.promise = new Promise<string>((resolve, reject) => { entry.resolve = resolve; entry.reject = reject })
      queue.push(id); emit(); drain(); return entry.promise
    },
    fail(id: string) {
      const entry = entries.get(id)
      if (entry) { if (entry.snapshot.url) URL.revokeObjectURL(entry.snapshot.url); entry.snapshot = unavailable; emit() }
    },
    isActive() { return !inactive() },
    retain() {
      owned = true; owners++; clearTimeout(disposal); drain()
      return () => { if (--owners === 0) disposal = setTimeout(dispose, 0) }
    },
    dispose,
  }
}
export type PublicationMediaPool = ReturnType<typeof createPublicationMediaPool>
