import katex from 'katex';
import 'katex/dist/contrib/mhchem.mjs';

export type TMathStyle = '' | 'gitlab' | 'brackets';

export interface IMathToken {
    type: 'inlineMath' | 'multiplemath';
    raw: string;
    text: string;
    displayMode: boolean;
    mathStyle?: TMathStyle;
    marker?: string;
}

interface IOptions {
    throwOnError?: boolean;
    useKatexRender?: boolean;
}

const inlineStartRule = /(\s|^)\${1,2}(?!\$)/;
const inlineRule
    = /^(\${1,2})(?!\$)((?:\\.|[^\\\n])*?(?:\\.|[^\\\n$]))\1(?=[\s?!.,:]|$)/;
const blockRule = /^(\${1,2})\n((?:\\[\s\S]|[^\\])+?)\n\1[ \t]*(?:\n|$)/;
const latexInlineParenRule = /^\\\(((?:\\.|[^\\\n])+?)\\\)/;
const latexInlineBracketRule = /^\\\[((?:\\.|[^\\\n])+?)\\\]/;
const latexBlockRule = /^ {0,3}\\\[(?:[ \t]*\n)?([\s\S]*?)(?:\n[ \t]*)?\\\][ \t]*(?:\n|$)/;
const latexStartRule = /(?<!\\)\\(?:\(|\[)/;

const DEFAULT_OPTIONS = {
    throwOnError: false,
    useKatexRender: false,
};

export default function (options: IOptions = {}) {
    const opts = Object.assign({}, DEFAULT_OPTIONS, options);

    return {
        extensions: [
            inlineKatex(createRenderer(opts, false)),
            blockKatex(createRenderer(opts, true)),
        ],
    };
}

function wrapInlineMath(text: string, marker: string | undefined, displayMode: boolean) {
    if (marker === '\\(')
        return `\\(${text}\\)`;
    if (marker === '\\[')
        return `\\[${text}\\]`;
    const wrap = displayMode ? '$$' : '$';
    return `${wrap}${text}${wrap}`;
}

function createRenderer(options: IOptions, newlineAfter: boolean) {
    return (token: IMathToken) => {
        const { useKatexRender, ...otherOpts } = options;
        const { type, text, displayMode, mathStyle, marker } = token;
        if (useKatexRender) {
            return (
                katex.renderToString(text, {
                    ...otherOpts,
                    displayMode,
                }) + (newlineAfter ? '\n' : '')
            );
        }
        else {
            return type === 'inlineMath'
                ? wrapInlineMath(text, marker, displayMode)
                : `<pre class="multiple-math" data-math-style="${mathStyle}">${text}</pre>\n`;
        }
    };
}

function inlineKatex(renderer: (token: IMathToken) => string) {
    return {
        name: 'inlineMath',
        level: 'inline' as const,
        start(src: string) {
            const indexes: number[] = [];
            const dollar = src.match(inlineStartRule);
            if (dollar)
                indexes.push((dollar.index || 0) + dollar[1].length);

            const latex = src.match(latexStartRule);
            if (latex)
                indexes.push(latex.index || 0);

            if (!indexes.length)
                return;

            return Math.min(...indexes);
        },
        tokenizer(src: string) {
            const dollar = src.match(inlineRule);
            if (dollar) {
                return {
                    type: 'inlineMath',
                    raw: dollar[0],
                    text: dollar[2].trim(),
                    displayMode: dollar[1].length === 2,
                    marker: dollar[1],
                };
            }

            const paren = src.match(latexInlineParenRule);
            if (paren) {
                return {
                    type: 'inlineMath',
                    raw: paren[0],
                    text: paren[1].trim(),
                    displayMode: false,
                    marker: '\\(',
                };
            }

            const bracket = src.match(latexInlineBracketRule);
            if (bracket) {
                return {
                    type: 'inlineMath',
                    raw: bracket[0],
                    text: bracket[1].trim(),
                    displayMode: true,
                    marker: '\\[',
                };
            }
        },
        renderer,
    };
}

function blockKatex(renderer: (token: IMathToken) => string) {
    return {
        name: 'multiplemath',
        level: 'block' as const,
        start(src: string) {
            const dollar = src.indexOf('\n$');
            const bracket = src.search(/(?:^|\n) {0,3}\\\[/);
            const hits = [dollar, bracket].filter(i => i >= 0);
            if (!hits.length)
                return;

            return Math.min(...hits);
        },
        tokenizer(src: string) {
            const dollar = src.match(blockRule);
            if (dollar) {
                return {
                    type: 'multiplemath',
                    raw: dollar[0],
                    text: dollar[2].trim(),
                    displayMode: dollar[1].length === 2,
                    mathStyle: '' as const,
                };
            }

            const latex = src.match(latexBlockRule);
            if (latex) {
                return {
                    type: 'multiplemath',
                    raw: latex[0],
                    text: latex[1].trim(),
                    displayMode: true,
                    mathStyle: 'brackets' as const,
                };
            }
        },
        renderer,
    };
}
