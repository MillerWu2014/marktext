// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Muya } from '../../muya';

const hosts: HTMLElement[] = [];
beforeEach(() => {
    window.MUYA_VERSION = 'test';
});
afterEach(() => {
    while (hosts.length)
        hosts.pop()!.remove();
    document.getSelection()?.removeAllRanges();
});

function boot(md: string): Muya {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const muya = new Muya(host, { markdown: md } as ConstructorParameters<typeof Muya>[1]);
    muya.init();
    hosts.push(muya.domNode);
    return muya;
}

describe('inline renderer load path', () => {
    it('does not clone the whole document for every paragraph while loading', () => {
        const muya = boot('seed\n');
        const spy = vi.spyOn(muya.editor.jsonState, 'getState');
        const markdown = Array.from({ length: 40 }, (_, i) => `paragraph ${i}`).join('\n\n');

        muya.setContent(`${markdown}\n`);

        // `setContent` clones once to rebuild the block tree. Each paragraph
        // used to clone again inside `patch` → `_collectReferenceDefinitions`.
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('still resolves a reference link after a bulk setContent', () => {
        const muya = boot('seed\n');
        muya.setContent('[see][id]\n\n[id]: https://example.com/dest\n');

        const html = muya.domNode.innerHTML;
        expect(html).toContain('https://example.com/dest');
        expect(html).toContain('see');
    });
});
