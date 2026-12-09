/** crypto.randomUUID() solo existe con HTTPS o localhost; por wifi (http://192.168…) fallaría. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
