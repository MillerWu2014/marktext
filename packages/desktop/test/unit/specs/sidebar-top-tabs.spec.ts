import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../../../../..')
const sidebarVue = readFileSync(
  resolve(repo, 'packages/desktop/src/renderer/src/components/sideBar/index.vue'),
  'utf8'
)

describe('sidebar files/search/toc tabs', () => {
  it('lays the icon bar out as a top row, not a side strip', () => {
    expect(sidebarVue).toMatch(/\.side-bar\s*\{[^}]*flex-direction:\s*column/)
    expect(sidebarVue).toMatch(/\.left-column\s*\{[^}]*flex-direction:\s*row/)
    expect(sidebarVue).toMatch(/\.left-column\s*\{[^}]*justify-content:\s*center/)
    expect(sidebarVue).toMatch(/\.left-column ul\s*\{[^}]*flex-direction:\s*row/)
  })

  it('does not collapse the sidebar to a 45px icon column', () => {
    expect(sidebarVue).not.toContain("min-width': '45px'")
    expect(sidebarVue).not.toMatch(/return 45\b/)
  })
})
