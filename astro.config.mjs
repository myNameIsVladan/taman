import node from '@astrojs/node'
import { defineConfig } from 'astro/config'
import { podesavanje, provjeri } from './src/firma/provjera.ts'

const provjeraFirme = {
  name: 'provjera-firme',
  hooks: {
    'astro:config:setup': () => {
      const lose = provjeri(podesavanje)
      if (lose.length) throw new Error(`Podešavanje firme nije potpuno (src/firma/):\n  - ${lose.join('\n  - ')}`)
    },
  },
}

export default defineConfig({
  site: process.env.SAJT_ADRESA || 'http://localhost:4670',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'never',
  // preserve: /kuhinje je kuhinje/index.html, inače istoimeni folder zakloni stranicu
  build: { format: 'preserve' },
  // Astro ne zna port ni adresu iza posrednika i odbija i naš sajt; obje AI rute same porede Origin i Host (saSajta)
  security: { checkOrigin: false },
  devToolbar: { enabled: false },
  integrations: [provjeraFirme],
})
