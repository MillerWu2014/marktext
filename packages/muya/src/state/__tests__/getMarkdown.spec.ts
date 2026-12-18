// @vitest-environment happy-dom

import type Content from '../../block/base/content';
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

describe('getMarkdown', () => {
    it('serializes from the live document without cloning the whole state tree', () => {
        const muya = boot('hello world\n');
        const spy = vi.spyOn(muya.editor.jsonState, 'getState');

        const md = muya.getMarkdown();

        expect(md).toContain('hello world');
        expect(spy).not.toHaveBeenCalled();
    });

    it('still sees a flushed in-place edit', () => {
        const muya = boot('hello\n');
        const leaf = muya.editor.scrollPage!.firstContentInDescendant() as Content;
        leaf.text = 'hello world';
        muya.flush();
        expect(muya.getMarkdown().trim()).toBe('hello world');
    });
});
