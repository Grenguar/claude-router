import { CLIP_MARKER } from './facts.mjs';

const MASK = '[redacted]';
const marker = CLIP_MARKER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Prefer a matching END across the clip marker so a retained tail of the key is masked too.
const privateKey = new RegExp(
  String.raw`-----BEGIN ((?:[A-Z0-9]+ )*PRIVATE KEY)-----(?:[\s\S]*?-----END \1-----|[\s\S]*?(?=${marker}|$))`,
  'g',
);

/** @param {string} text */
export function redactSecrets(text) {
  return text
    .replace(privateKey, MASK)
    .replace(/(\bAuthorization:[ \t]*)[^\r\n]+/gi, `$1${MASK}`)
    .replace(
      /(^[ \t]*(?:export[ \t]+)?(?:[A-Z_][A-Z0-9_]*)?(?:KEY|TOKEN|SECRET|PASSWORD|CREDENTIALS)[ \t]*[=:][ \t]*)[^\r\n]+/gim,
      `$1${MASK}`,
    )
    .replace(/(\bBearer[ \t]+)[\w~+/-]+(?:\.+[\w~+/-]+)*=*/gi, `$1${MASK}`)
    .replace(/(?<![\w-])sk-(?:ant-[\w-]{32,}|(?:proj|svcacct)-[\w-]{48,}|[A-Za-z0-9]{48})(?![\w-])/g, MASK)
    .replace(/\b(?:gh[op]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{82})(?!\w)/g, MASK)
    .replace(/\bglpat-[\w-]{20,}(?![\w-])/g, MASK)
    .replace(/\bxox[abprs]-\d{10,}-[\w-]{10,}(?![\w-])/g, MASK)
    .replace(/\bAKIA[A-Z0-9]{16}\b/g, MASK)
    .replace(/\bAIza[\w-]{35}(?![\w-])/g, MASK);
}
