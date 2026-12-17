export const VAOVAO_COMMENT_LIMIT = 2000
export function normalizeCommentText(value: string) { return value.replace(/\r\n?/g, '\n').trim() }
export function validCommentText(value: string, limit = VAOVAO_COMMENT_LIMIT) {
  const text = normalizeCommentText(value)
  return !!text && [...text].length <= limit && !/[\ud800-\udfff]/u.test(text)
    // eslint-disable-next-line no-control-regex -- Explicitly reject forbidden control characters in user input.
    && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)
}
