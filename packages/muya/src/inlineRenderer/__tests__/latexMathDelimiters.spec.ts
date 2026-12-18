import type { CodeEmojiMathToken } from '../types';
import { describe, expect, it } from 'vitest';
import { tokenizer } from '../lexer';

// TeX-style delimiters `\(...\)` (inline) and `\[...\]` (display) must be
// recognized by the live WYSIWYG lexer. `tryBacklash` otherwise consumes
// `\(` / `\[` as escaped punctuation, so these handlers have to win first.

function mathToken(src: string): CodeEmojiMathToken | undefined {
    return tokenizer(src).find(t => t.type === 'inline_math') as
        | CodeEmojiMathToken
        | undefined;
}

function mathTokens(src: string): CodeEmojiMathToken[] {
    return tokenizer(src).filter(t => t.type === 'inline_math') as CodeEmojiMathToken[];
}

describe('latex math delimiters — tokenizer', () => {
    it('tokenizes \\(x^2\\) as inline_math with marker \\(', () => {
        const token = mathToken('see \\(x^2\\) here');
        expect(token).toBeDefined();
        expect(token!.marker).toBe('\\(');
        expect(token!.content).toBe('x^2');
        expect(token!.raw).toBe('\\(x^2\\)');
    });

    it('tokenizes \\[x^2\\] as inline_math with marker \\[', () => {
        const token = mathToken('see \\[x^2\\] here');
        expect(token).toBeDefined();
        expect(token!.marker).toBe('\\[');
        expect(token!.content).toBe('x^2');
        expect(token!.raw).toBe('\\[x^2\\]');
    });

    it('still tokenizes $x^2$ as inline_math with marker $', () => {
        const token = mathToken('see $x^2$ here');
        expect(token).toBeDefined();
        expect(token!.marker).toBe('$');
        expect(token!.content).toBe('x^2');
    });

    it('does not treat an unmatched \\( as math', () => {
        const tokens = tokenizer('a \\(x^2 b');
        expect(tokens.some(t => t.type === 'inline_math')).toBe(false);
    });

    it('does not treat an unmatched \\[ as math', () => {
        const tokens = tokenizer('a \\[x^2 b');
        expect(tokens.some(t => t.type === 'inline_math')).toBe(false);
    });

    it('tokenizes two \\( spans in the same paragraph independently', () => {
        const tokens = mathTokens('see \\(a\\) and \\(b\\) done');
        expect(tokens).toHaveLength(2);
        expect(tokens[0].content).toBe('a');
        expect(tokens[1].content).toBe('b');
    });

    it('keeps $ and \\( math in the same paragraph', () => {
        const tokens = mathTokens('$a$ plus \\(b\\)');
        expect(tokens).toHaveLength(2);
        expect(tokens[0].marker).toBe('$');
        expect(tokens[0].content).toBe('a');
        expect(tokens[1].marker).toBe('\\(');
        expect(tokens[1].content).toBe('b');
    });
});
