import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.hoisted(() => {
  const w = globalThis as unknown as {
    window?: {
      path?: { sep: string }
      electron?: { ipcRenderer: { send: () => void; on: () => void } }
      marktext?: { env?: { windowId?: number } }
    }
    localStorage?: Storage
  }
  w.window ??= {}
  w.window.path ??= { sep: '/' }
  w.window.electron ??= { ipcRenderer: { send: () => {}, on: () => {} } }
  w.window.marktext ??= { env: { windowId: 1 } }
})

import { useLayoutStore } from '@/store/layout'

describe('sidebar effective width', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('is zero when the sidebar is hidden', () => {
    const store = useLayoutStore()
    store.$patch({ showSideBar: false, rightColumn: 'files', sideBarWidth: 280 })
    expect(store.effectiveSideBarWidth).toBe(0)
  })

  it('keeps the expanded width when the files/search/toc panel is closed', () => {
    const store = useLayoutStore()
    store.$patch({ showSideBar: true, rightColumn: '', sideBarWidth: 320 })
    // Top tabs stay visible; there is no 45px side strip to collapse into.
    expect(store.effectiveSideBarWidth).toBe(320)
  })

  it('uses the stored width when a panel is open', () => {
    const store = useLayoutStore()
    store.$patch({ showSideBar: true, rightColumn: 'search', sideBarWidth: 400 })
    expect(store.effectiveSideBarWidth).toBe(400)
  })
})
