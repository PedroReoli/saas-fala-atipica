export type Custom = { phrases: string[]; tasks: string[] }
export const empty: Custom = { phrases: [], tasks: [] }
export function lines(text: string) {
  const values = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (values.length > 6 || values.some((line) => line.length > 48 || /[\u0000-\u001f]/.test(line)))
    return null
  return values
}
