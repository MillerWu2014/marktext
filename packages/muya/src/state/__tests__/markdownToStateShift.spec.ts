import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MarkdownToState } from '../markdownToState';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(resolve(here, '../markdownToState.ts'), 'utf8');

describe('markdownToState token walk', () => {
    it('does not shift/unshift the block-token array (O(n²) on large files)', () => {
        expect(src).not.toMatch(/tokens\.shift\(/);
        expect(src).not.toMatch(/tokens\.unshift\(/);
    });

    it('still emits one paragraph per blank-line separated block', () => {
        const markdown = Array.from({ length: 200 }, (_, i) => `p${i}`).join('\n\n');
        const states = new MarkdownToState().generate(`${markdown}\n`);
        expect(states).toHaveLength(200);
        expect(states[0]).toMatchObject({ name: 'paragraph', text: 'p0' });
        expect(states[199]).toMatchObject({ name: 'paragraph', text: 'p199' });
    });
});
