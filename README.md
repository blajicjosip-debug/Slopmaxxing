# Shorts studio (radni naziv)

Besplatna web aplikacija (PWA) za kratke vertikalne videe uz pomoć AI-ja. Pregled uživo (Remotion Player) i **render MP4 na uređaju korisnika** (`@remotion/web-renderer`).

Specifikacija: [docs/SPEC.md](docs/SPEC.md)

## Pokretanje

```bash
npm install
npm run dev            # http://localhost:5173  (aplikacija)  i  /lab.html (laboratorij efekata)
npm run build          # dist/ — statične datoteke, rade iz bilo koje pod-putanje
npm run verify:styles  # uz pokrenut dev server: pregled ↔ render usporedba (Playwright)
```

## Struktura

- `src/project/schema.ts` — opis projekta (JSON, zod). AI ga piše, Player i render ga čitaju.
- `src/styles/` — paketi stilova (`collage`, `kinetic`); `shared.tsx` sadrži pravila o dozvoljenim efektima.
- `src/video/ProjectVideo.tsx` — kompozicija: scene, prijelazi, natpisi riječ po riječ, glazba sa stišavanjem, žig.
- `src/render/onDevice.ts` — render u pregledniku, wake lock, spremanje.
- `src/app/` — sučelje (Player, brze tipke, scene, verzije, render, JSON).
- `src/lab/` + `scripts/verify-styles.mjs` — laboratorij efekata i automatska usporedba.
