// Račun kontrasta (WCAG) i tamnija nijansa boje linije za tekst.
const kanali = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16))
const svjetlina = (h: string) => {
  const [r = 0, g = 0, b = 0] = kanali(h).map((v) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const kontrast = (a: string, b: string) => {
  const [x, y] = [svjetlina(a), svjetlina(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

export const tamnija = (h: string, k = 0.865) =>
  `#${kanali(h)
    .map((v) =>
      Math.round(v * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
