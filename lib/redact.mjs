import { CLIP_MARKER } from './facts.mjs';

const MASK = '[redacted]';
const marker = CLIP_MARKER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Prefer a matching END across the clip marker so a retained tail of the key is masked too.
const privateKey = new RegExp(
  String.raw`-----BEGIN ((?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?)-----(?:[\s\S]*?-----END \1-----|[\s\S]*?(?=${marker}|$))`,
  'g',
);

/** @param {string} name */
function secretName(name) {
  const suffix = /(?:key|token|secret|password|credentials)$/i.exec(name);
  if (!suffix) return false;
  const word = suffix[0];
  const prefix = name.slice(0, suffix.index);
  if (!prefix) return word.toLowerCase() !== 'key' || word === 'KEY';
  return /[_.-]$/.test(prefix) || /^[A-Z][a-z]+$/.test(word) || name === name.toUpperCase();
}

/** @param {string} text */
export function redactSecrets(text) {
  return text
    .replace(privateKey, MASK)
    .replace(
      /(\bAuthorization["']?[ \t]*:[ \t]*)(?:(["'])(?:\\[^\r\n]|(?!\2)[^\\\r\n])*\2|[^\r\n]+)/gi,
      `$1$2${MASK}$2`,
    )
    .replace(
      /(^[ \t]*(?:[-*][ \t]+)?(?:(?:export|const|let|var|ENV)[ \t]+)?(["']?)([A-Za-z0-9_.-]+)\2[ \t]*[=:][ \t]*)[^\r\n]+/gm,
      (line, prefix, _quote, name) => (secretName(name) ? `${prefix}${MASK}` : line),
    )
    .replace(/(\bBearer[ \t]+)([\w~+/-]+(?:\.+[\w~+/-]+)*=*)/gi, (match, prefix, token) =>
      token.length >= 16 ? `${prefix}${MASK}` : match,
    )
    .replace(/(?<![\w-])sk-(?:ant-[\w-]{32,}|(?:proj|svcacct)-[\w-]{48,}|[A-Za-z0-9]{48})(?![\w-])/g, MASK)
    .replace(/\b(?:gh[op]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{82})(?!\w)/g, MASK)
    .replace(/\bglpat-[\w-]{20,}(?![\w-])/g, MASK)
    .replace(/\bxox[abprs]-\d{10,}-[\w-]{10,}(?![\w-])/g, MASK)
    .replace(/\bAKIA[A-Z0-9]{16}\b/g, MASK)
    .replace(/\bAIza[\w-]{35}(?![\w-])/g, MASK);
}
