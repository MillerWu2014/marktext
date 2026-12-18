import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../../../../..')
const editorVue = readFileSync(
  resolve(repo, 'packages/desktop/src/renderer/src/components/editorWithTabs/editor.vue'),
  'utf8'
)
const decorationsVue = readFileSync(
  resolve(
    repo,
    'packages/desktop/src/renderer/src/components/comments/CommentDecorations.vue'
  ),
  'utf8'
)

describe('keystroke work on json-change', () => {
  it('does not deep-clone the block tree on every edit', () => {
    expect(editorVue).not.toMatch(/blocks:\s*editor\.value\.getState\(\)/)
  })

  it('skips the comment quote DOM walk when there are no underlines to draw', () => {
    expect(decorationsVue).toMatch(/threadsToDraw\.value\.length === 0/)
  })
})
