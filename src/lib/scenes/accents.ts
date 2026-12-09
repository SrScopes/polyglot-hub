/**
 * Quita las tildes de las letras latinas: «José» → «Jose». No toca otros alfabetos, porque en ruso
 * «й» es otra letra. Con keepUmlauts conserva ä, ö y ü, que en alemán se revisan aparte.
 */
export function foldAccents(text: string, { keepUmlauts = false } = {}): string {
  const marks = keepUmlauts ? /(\p{Script=Latin})[^\P{M}\u0308]+/gu : /(\p{Script=Latin})\p{M}+/gu
  return text.normalize('NFD').replace(marks, '$1').normalize('NFC')
}
