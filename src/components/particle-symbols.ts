// Each path is a filled shape in a shared 100 × 100 viewBox. Subpaths in the
// same string use even-odd fill, including the lettering and icon cutouts.
export const symbols = {
  linkedin: [
    'M16 8H84Q92 8 92 16V84Q92 92 84 92H16Q8 92 8 84V16Q8 8 16 8Z M28 24a5.8 5.8 0 1 1 0 11.6a5.8 5.8 0 1 1 0-11.6Z M23 41H33V76H23Z M43 41H53V46Q57 40 65 40Q79 40 79 55V76H69V57Q69 49 62 49Q54 49 54 57V76H43Z',
  ],
  github: [
    'M27 33Q21 23 24 12Q34 13 43 23Q50 21 57 21Q65 21 71 24Q80 13 90 12Q93 24 87 34Q94 42 92 53Q90 66 76 72Q70 74 66 74Q71 78 71 84V91H44V82Q37 84 30 81Q24 78 20 70Q17 66 11 67Q8 67 8 64Q9 60 14 60Q23 60 27 68Q30 74 37 74Q42 74 46 72Q30 70 24 58Q18 46 27 33Z',
  ],
  youtube: [
    'M23 20H77Q89 20 93 29Q96 36 96 50Q96 64 93 71Q89 80 77 80H23Q11 80 7 71Q4 64 4 50Q4 36 7 29Q11 20 23 20Z M41 33L69 50L41 67Z',
  ],
  email: [
    'M15 22H85Q92 22 92 29V71Q92 78 85 78H15Q8 78 8 71V29Q8 22 15 22Z M15 30L50 51L85 30V39L50 61L15 39Z',
  ],
  resume: [
    'M23 8H59L81 30V88Q81 92 77 92H23Q19 92 19 88V12Q19 8 23 8Z M58 14V32H76Z M31 45H66V52H31Z M31 59H66V66H31Z M31 73H58V80H31Z',
  ],
  projects: [
    'M30 22L37 29L15 50L37 71L30 78L2 50Z M70 22L98 50L70 78L63 71L85 50L63 29Z M56 19L65 22L44 81L35 78Z',
  ],
  about: [
    'M3 50Q24 20 50 20Q76 20 97 50Q76 80 50 80Q24 80 3 50Z M50 32a18 18 0 1 0 0 36a18 18 0 1 0 0-36Z M50 41a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z',
  ],
  writing: [
    'M10 90L14 71L67 18L83 34L30 87Z M16 83L25 81L19 75Z',
    'M70 15L76 9Q81 4 87 9L93 15Q98 20 93 26L86 32Z',
  ],
} as const

export type ParticleSymbol = keyof typeof symbols

export const socialSymbols = {
  LinkedIn: 'linkedin',
  GitHub: 'github',
  YouTube: 'youtube',
  Email: 'email',
} as const satisfies Record<string, ParticleSymbol>

export function isParticleSymbol(value: string | undefined): value is ParticleSymbol {
  return value !== undefined && Object.hasOwn(symbols, value)
}
