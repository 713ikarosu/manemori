/**
 * ログインを許可するメールアドレス（環境変数 ALLOWED_EMAILS にカンマ区切りで設定）
 * 未設定のときは誰でもログインできる（設定前のデプロイで締め出されないため）
 */
export function isEmailAllowed(email: string | undefined | null): boolean {
  const raw = process.env.ALLOWED_EMAILS
  if (!raw || !raw.trim()) return true
  if (!email) return false
  const allowed = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return allowed.includes(email.trim().toLowerCase())
}
