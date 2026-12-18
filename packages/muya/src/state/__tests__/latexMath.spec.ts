// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Muya } from '../../muya';
import { MarkdownToState } from '../markdownToState';
import { renderToStaticHTML } from '../renderToStaticHTML';
import ExportMarkdown from '../stateToMarkdown';

// TeX-style `\(...\)` is inline math; `\[...\]` is display math and must
// render centered (KaTeX `displayMode` → `.katex-display`). `$` / `$$` stay
// working. Block `\[...\]` round-trips via mathStyle `'brackets'` so we do
// not rewrite the author's delimiters to `$$`.

interface IMathLike {
    name: string;
    text?: string;
    meta?: { mathStyle?: string };
}

function parse(markdown: string): IMathLike[] {
    return new MarkdownToState({
        footnote: false,
        math: true,
        isGitlabCompatibilityEnabled: false,
        trimUnnecessaryCodeBlockEmptyLines: false,
        frontMatter: false,
    } as never).generate(markdown) as unknown as IMathLike[];
}

function serialize(states: IMathLike[]): string {
    return new ExportMarkdown({ listIndentation: 1 } as never).generate(
        states as never,
    );
}

const bootedHosts: HTMLElement[] = [];
let originalVersion: string | undefined;
let hadVersion = false;

beforeEach(() => {
    hadVersion = 'MUYA_VERSION' in window;
    originalVersion = window.MUYA_VERSION;
    window.MUYA_VERSION = 'test';
});

afterEach(() => {
    while (bootedHosts.length) {
        const host = bootedHosts.pop()!;
        host.remove();
    }
    document.getSelection()?.removeAllRanges();
    if (hadVersion)
        window.MUYA_VERSION = originalVersion as string;
    else
        delete (window as Partial<Window>).MUYA_VERSION;
});

function bootMuya(markdown: string): Muya {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const muya = new Muya(host, { markdown, math: true } as ConstructorParameters<typeof Muya>[1]);
    muya.init();
    bootedHosts.push(muya.domNode);
    return muya;
}

describe('latex math — marked parse / serialize', () => {
    it('parses a multiline \\[...\\] block as math-block with mathStyle brackets', () => {
        const [block] = parse('\\[\nx^2\n\\]\n');
        expect(block.name).toBe('math-block');
        expect(block.meta?.mathStyle).toBe('brackets');
        expect(block.text).toBe('x^2');
    });

    it('parses a single-line \\[...\\] paragraph as a centered math-block', () => {
        const [block] = parse('\\[x^2\\]\n');
        expect(block.name).toBe('math-block');
        expect(block.meta?.mathStyle).toBe('brackets');
        expect(block.text).toBe('x^2');
    });

    it('serializes a brackets math-block back to \\[...\\]', () => {
        const states = parse('\\[\nx^2\n\\]\n');
        expect(serialize(states)).toBe('\\[\nx^2\n\\]\n');
    });

    it('still round-trips $$ unchanged', () => {
        const md = '$$\nx^2\n$$\n';
        expect(serialize(parse(md))).toBe(md);
    });

    it('leaves a \\( span inside a paragraph (not a math-block)', () => {
        const [block] = parse('see \\(x^2\\) here\n');
        expect(block.name).toBe('paragraph');
        expect(block.text).toContain('\\(x^2\\)');
    });
});

describe('latex math — HTML export', () => {
    // `sanitize: false` asserts the KaTeX renderer contract. DOMPurify's MathML
    // profile rewrites wrappers; centering is `displayMode` → `.katex-display`.
    it('renders \\(x^2\\) as inline KaTeX, not display mode', () => {
        const html = renderToStaticHTML('see \\(x^2\\) here', { math: true, sanitize: false });
        expect(html).toMatch(/katex|<math/i);
        expect(html).not.toMatch(/katex-display/);
    });

    it('renders a \\[x^2\\] block as centered display KaTeX', () => {
        const html = renderToStaticHTML('\\[\nx^2\n\\]\n', { math: true, sanitize: false });
        expect(html).toMatch(/katex-display/);
    });

    it('renders inline \\[x^2\\] inside a paragraph as centered display KaTeX', () => {
        const html = renderToStaticHTML('see \\[x^2\\] here', { math: true, sanitize: false });
        expect(html).toMatch(/katex-display/);
    });

    it('still renders $x^2$ as inline KaTeX', () => {
        const html = renderToStaticHTML('see $x^2$ here', { math: true, sanitize: false });
        expect(html).toMatch(/katex|<math/i);
        expect(html).not.toMatch(/katex-display/);
    });

    it('still renders $$x^2$$ as display KaTeX', () => {
        const html = renderToStaticHTML('$$\nx^2\n$$', { math: true, sanitize: false });
        expect(html).toMatch(/katex-display/);
    });
});

describe('latex math — live WYSIWYG', () => {
    it('renders \\(x^2\\) as inline math, not a math-block', () => {
        const muya = bootMuya('see \\(x^2\\) here\n');
        expect(muya.getState()[0].name).toBe('paragraph');
        expect(muya.domNode.innerHTML).toMatch(/mu-math/);
        expect(muya.domNode.innerHTML).not.toMatch(/mu-display-math/);
        expect(muya.domNode.querySelector('.katex-display')).toBeNull();
    });

    it('renders paragraph \\[x^2\\] as centered display math', () => {
        const muya = bootMuya('see \\[x^2\\] here\n');
        expect(muya.getState()[0].name).toBe('paragraph');
        expect(muya.domNode.innerHTML).toMatch(/mu-display-math/);
        expect(muya.domNode.querySelector('.katex-display')).not.toBeNull();
    });

    it('loads a \\[ block as a math-block figure', () => {
        const muya = bootMuya('\\[\nx^2\n\\]\n');
        expect(muya.getState()[0].name).toBe('math-block');
        expect((muya.getState()[0] as { meta: { mathStyle: string } }).meta.mathStyle).toBe('brackets');
        expect(muya.domNode.querySelector('.mu-math-block')).not.toBeNull();
    });
});
