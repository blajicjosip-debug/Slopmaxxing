# Specifikacija v2: besplatna web aplikacija za AI Shortse

*18. 12. 2026. Zamjenjuje v1 (render u oblaku + Skool). Novi smjer: besplatna PWA, render na uređaju korisnika, freemium.*

**Ukratko:** korisnik u pregledniku (mobitel ili računalo) razgovara s AI-jem, AI složi kratki vertikalni video iz gotovih stilova, korisnik ga gleda uživo i jednim klikom renderira MP4 **na svom uređaju**. Vlasnik ne plaća render ni AI (BYOK), pa besplatni plan može biti stvarno besplatan; zarađuje se na Pro planu, paketima stilova i affiliate linkovima.

---

## 1. Cilj i opseg

**Za koga:** kreatori faceless kanala i male firme koji imaju mobitel i nekoliko minuta dnevno, a nemaju znanje montaže.

**Što aplikacija radi (v1 proizvoda):**

- Napravi video od teme ili skripte: AI napiše tekst, izabere stil, složi scene, glas, natpise riječ po riječ, glazbu i prijelaze.
- Pregled uživo bez renderiranja (Remotion Player): pauza, premotavanje, petlja dijela.
- Izmjene na tri načina: chat, bilješke vezane uz sekundu videa, brze tipke (Brže, Sporije, Makni ovo, Drugi font, Druga boja, Novi glas, Jača udica).
- Sitne izmjene bez AI-ja (ne troše korisnikov kredit): tekst, boje, trajanje scene, prijelaz, redoslijed.
- Svaka izmjena je nova verzija projekta; svaka stara verzija se može vratiti.
- „Renderiraj” pravi MP4 1080×1920 **u pregledniku** (`@remotion/web-renderer`) i sprema ga na uređaj.
- BYOK: Anthropic ključ (obavezno za AI), ElevenLabs (glas, opcionalno), Pexels (besplatne snimke, opcionalno).

**Što nije u v1:** izvorne aplikacije u trgovinama (kasnije Expo), automatsko objavljivanje na mreže, videi dulji od 3 min i 16:9, ručna vremenska crta kao u CapCutu, suradnja više ljudi, AI generiranje videa (Veo i sl.).

## 2. Glavni tok (cilj: prvi video za < 15 minuta)

1. **Otvori stranicu.** Bez instalacije; „Dodaj na početni zaslon” po želji (PWA).
2. **Isprobaj bez računa:** demo projekti se mogu gledati, uređivati i renderirati bez prijave i bez ključa.
3. **Prijava** (e-mail ili Google, Supabase Auth) tek kad korisnik želi AI ili spremanje projekata u oblak.
4. **Ključevi:** vodič spoji Anthropic ključ, po želji ElevenLabs i Pexels; svaki se odmah testira jednim malim pozivom.
5. **Novi projekt:** tema ili skripta + stil iz galerije (ili „neka AI izabere”).
6. **AI složi prvu verziju** (skripta → glas → scene), napredak po koracima.
7. **Pregled i izmjene u petlji** (chat, bilješke, brze tipke, ručne izmjene). Ništa od toga ne renderira.
8. **Renderiraj na uređaju** (ekran ostaje upaljen), zatim **Spremi** ili **Podijeli** (Web Share u TikTok/Instagram/YouTube).

## 3. Zasloni

| Zaslon | Što korisnik radi | Ključne funkcije |
|---|---|---|
| Početna | vidi primjere, otvara projekte | demo projekti, „Novi projekt”, popis projekata sa sličicom |
| Prijava | prijavi se | e-mail s jednokratnim kodom ili Google |
| Ključevi | spaja API ključeve | vodič sa slikama, test ključa, prikaz samo zadnja 4 znaka, brisanje |
| Novi projekt | zada temu i stil | tema/skripta, galerija stilova (oznaka Besplatno/Pro), glas, trajanje 15–90 s |
| Projekt | gleda i mijenja video | player gore, brze tipke, trake scena, chat dolje, verzije s povratom |
| Bilješke | komentar na sekundi | pauza → „Bilješka ovdje”, oznake na traci, „Pošalji sve AI-ju” |
| Render | renderira i sprema MP4 | provjera uređaja, 1080p/720p, postotak i preostalo vrijeme, prekid, spremi/podijeli |
| Pro | nadogradnja | usporedba planova, kupnja paketa stilova |

## 4. Render na uređaju (dokazano)

Testovi s Remotion 4.0.550, `renderMediaOnWeb`:

| Test | Uređaj | Rezultat |
|---|---|---|
| Jednostavni kolaž, 10 s, 1080p | Android (Chrome) | 16,9 s |
| Pravi Short (snimke, glas, glazba, 14 fontova), 30 s, 1080p | Android (Chrome) | 68,4 s, 21 MB |
| Isti, 30 s, 720p | server bez GPU-a | 68–74 s |
| Isti, 30 s, 1080p | server bez GPU-a | 119 s |
| Faza 1 demo „kinetička”, 14 s, 720p, sa zvukom | server bez GPU-a (headless) | 7,3 s, 2,7 MB |

Procjena: Short od 60 s u 1080p na prosječnom Androidu ≈ 2,5 min. **iPhone (Safari) još nije isproban** — prvi sljedeći test.

**Pravila implementacije (naučeno):**

- `OffthreadVideo` ne radi u pregledniku → `Video` i `Audio` iz `@remotion/media`.
- Adrese datoteka uvijek relativno prema stranici (`new URL(p, document.baseURI)`), nikad od korijena domene.
- `renderMediaOnWeb({licenseKey: 'free-license'})`, Player `acknowledgeRemotionLicense`. **Licenca:** besplatna za pojedince i firme do 3 osobe; za aplikaciju koja renderira za druge treba provjeriti uvjete na remotion.dev prije javnog pokretanja (vjerojatno plaćena „Company” licenca / naknada po renderu).
- `navigator.wakeLock` tijekom rendera, ponovno ga uzeti na `visibilitychange`.
- Pregled koristi lakše medije (`media.previewSrc`), render pune (`media.src`).
- Unutar claude.ai pregleda preuzimanje radi samo preko `downloads` sposobnosti; na vlastitoj domeni običan link / Web Share.

## 5. Dozvoljeni CSS/SVG efekti za stilove

Provjereno automatski (`npm run verify:styles`): isti kadar se snimi iz živog DOM-a (pregled) i iz `renderStillOnWeb` (render), pa se uspoređuju pikseli. Laboratorij: `lab.html`.

**Smije (pregled = render):**

| Efekt | Napomena |
|---|---|
| boja pozadine, `border-radius`, `border: solid` | |
| `linear-gradient`, `radial-gradient` | |
| `box-shadow`, `text-shadow` | tvrde i meke sjene |
| `-webkit-text-stroke` | obrubljena slova |
| `transform` (translate/rotate/scale), 3D `perspective` + `rotateY` | |
| `opacity` | |
| `clip-path: polygon()` i `inset()` | poderani rubovi fotografija, otkrivanje teksta |
| `mask-image: linear-gradient()` | |
| `filter: blur()`, `grayscale()`, `contrast()`, `sepia()` | |
| `mix-blend-mode: screen` | |
| SVG: `polygon`, `path`, `text`, `pattern` (halftone točke), `linearGradient` | |
| SVG crtanje: `stroke-dasharray` + `stroke-dashoffset` (i s `pathLength`) | prošlo na statičnim i animiranim kadrovima u 4.0.550 |
| SVG `filter` na elementu **unutar** SVG-a (`feTurbulence`, `feDisplacementMap`) | |
| `<Img>` s `object-fit: cover` | sve slike ovako |
| vlastiti fontovi (`@remotion/fonts`), `letter-spacing` | |

**Ne smije (render se razlikuje ili puca):**

| Efekt | Što se dogodi | Zamjena |
|---|---|---|
| `mix-blend-mode: multiply` | pogrešan rezultat | zrnatost kao PNG/WebP s prozirnošću preko slike |
| `filter: url(#svgFilter)` na HTML elementu | ignorira se | duotone ispeći u sliku unaprijed (alat halftone.py) |
| `clip-path: url(#svg)` | ignorira se | `clip-path: polygon()` |
| `filter: drop-shadow()` na nepravokutnom obliku | sjena krivog oblika | drugi, pomaknuti poligon iste boje kao sjena |
| `background-image: url()` | krivo izrezano/prikazano | `<Img>` |
| `repeating-linear-gradient`, `conic-gradient` | ne crta se | SVG `pattern` ili `linear-gradient` |
| `backdrop-filter` | ne crta se | zamućena kopija slike ispod |
| `mask-image: url(svg)` | **render baci grešku** | `clip-path: polygon()` |
| `border: dashed` | pomaknute crtice (sitno) | SVG `stroke-dasharray` |
| `text-decoration: underline` | malo drugačija debljina | div/SVG linija ispod |

Ranije opažanje „SVG path koji se crta ne renderira se” u 4.0.550 se nije ponovilo; i dalje se provjerava u svakom stilu.

**Pravila za svaki stil:** samo efekti s gornje liste; slučajnost samo preko `rand(seed)` (pregled = render); prije objave stil prolazi `verify:styles` na ≥10 kadrova.

## 6. Opis projekta (JSON)

AI piše, Player i render čitaju isti opis. Shema: `src/project/schema.ts` (zod, validira se prije svakog spremanja).

```jsonc
{
  "schema": 1, "id": "…", "title": "…",
  "pack": "collage",            // stil cijelog videa
  "palette": 0,                 // varijanta boja stila („Druga boja”)
  "scenes": [{
    "id": "s1", "pack": "kinetic",   // opcionalno: stil se mijenja po dijelu
    "layout": "hook",                // raspored unutar stila
    "duration": 2.6, "text": "What if…", "sub": "…", "font": "archivo",
    "colors": {"bg": "#2747c9"}, "tempo": "fast|normal|slow|hit",
    "media": {"type": "image|video", "src": "…", "previewSrc": "…", "author": "…", "sourceUrl": "…"},
    "transition": {"type": "cut|tear|slide|whip|flash|zoom", "duration": 0.35},
    "captions": true, "notes": [{"at": 1.2, "text": "ovdje sporije"}]
  }],
  "voice": {"src": "…mp3", "voiceName": "Slobodan", "words": [{"text": "What", "start": 0.12, "end": 0.3}]},
  "captions": {"enabled": true, "y": 0.82, "font": "archivo"},
  "music": {"src": "…", "volume": 0.5, "duckTo": 0.15, "from": 0},
  "watermark": true
}
```

## 7. Biblioteka stilova

Stil = paket rasporeda (layouts), palete, fontova i komponente natpisa. Agent dobiva popis rasporeda s kratkim uputama (`hint`).

| Stil | Plan | Rasporedi | Stanje |
|---|---|---|---|
| Papirnati kolaž (#2747c9 / #f0e8d6 / #151311 / #d63a2f / #e9a92b, 12 fps stop-motion) | besplatno | Udica, Fotografija, Činjenica, Rascjep, Tišina | **faza 1, gotovo** |
| Kinetička tipografija | besplatno | Udarac, Slaganje, Brojač, Otkrivanje, Tišina | **faza 1, gotovo** |
| Risograf | Pro | | plan |
| Novine | besplatno ili Pro | | plan |
| Spomenar | Pro | | plan |
| Kartografski stol | Pro | | plan |
| Filmski kadar (crne trake) | Pro | | plan |

**Pravila za dobar video** (Croatia Explained), ugrađena u rasporede i u upute agentu: udica u prve 3 s („What if…”); kadrovi različitih duljina, nešto se mijenja svakih ~0,5 s; jedan kontinuirani tok; trenutak mira (raspored „Tišina”) prije udarca; tempo, fontovi i boje se mijenjaju po dijelovima; bez trake napretka na vrhu, bez gomile emojija, bez šarenila; glas s osobnošću (ElevenLabs `eleven_v3` s audio tagovima), glazba se utiša ispod glasa, zvučni efekti < 0,7 s i tihi.

## 8. AI agent

- Claude preko Anthropic Messages API-ja s alatima, korisnikovim ključem. Jači model za prvu verziju i velike izmjene, Haiku za brze tipke i sitnice. Procjena cijene prije veće izmjene.
- Agent ne piše kod videa, nego opis projekta iz gotovih rasporeda.
- **Alati:** `write_script`, `set_scenes`, `generate_voice` (ElevenLabs *with-timestamps* → `voice.words`), `search_media` (Pexels, autor za zasluge, `previewSrc` u nižoj rezoluciji), `set_music`, `validate` (zod shema + pravila: trajanja, prazni tekstovi, nedostajući mediji, udica ≤ 3 s).
- **Ograničenja:** mijenja samo ono što je traženo; nikad ne renderira, ne objavljuje i ne dira ključeve bez klika korisnika; ako validacija padne dvaput, vraća zadnju ispravnu verziju.

## 9. Arhitektura

| Dio | Tehnologija |
|---|---|
| Aplikacija | Vite + React + TypeScript, PWA (manifest + service worker) |
| Pregled | `@remotion/player`, lakši mediji |
| Render | `@remotion/web-renderer` na uređaju; kasnije Remotion Lambda za Pro „render u oblaku” |
| Mediji u videu | `@remotion/media` (Video, Audio), `@remotion/fonts` |
| Server | mali API: Vercel funkcije ili Supabase Edge Functions — samo prosljeđuje pozive Anthropicu/ElevenLabsu/Pexelsu s korisnikovim ključem (preglednik ne može zvati Anthropic izravno bez izlaganja ključa) |
| Baza i pohrana | Supabase Postgres (projekti, verzije, šifrirani ključevi), Storage (glasovi, korisnički mediji) |
| Hosting | Vercel ili Cloudflare Pages |
| Prijava | Supabase Auth (e-mail, Google); „Prijava preko Skoola” kasnije (OAuth 2.0 + PKCE + DCR, dokumentacija nije javna; rezerva: e-mail + Zapier „New Paid Member” webhook) |

**Sigurnost ključeva:** šifrirani na serveru (AES-256-GCM, glavni ključ u tajnama, ne u bazi); nikad se ne prikazuju cijeli (samo zadnja 4 znaka); ne idu u logove ni u kod na mobitelu; brišu se jednim klikom i s računom; jasne poruke „nema kredita” / „previše zahtjeva”.

## 10. Zarada (freemium)

| Plan | Cijena | Uključeno |
|---|---|---|
| Besplatno | 0 | 2–3 stila, render na uređaju bez ograničenja, mali žig „Made with [ime]” |
| Pro | ~10–20 $/mj | svi stilovi, bez žiga, render u oblaku (Lambda, uz pošteno korištenje), prioritetni novi stilovi |
| Paketi stilova | jednokratno | npr. 5–15 $ po paketu |

Dodatno: affiliate link za ElevenLabs u vodiču za ključeve; kasnije Skool zajednica (usporedba: Creatorize, 67 $/mj, 554 člana). Naplata: Stripe (ili Lemon Squeezy zbog PDV-a u EU). Troškovi vlasnika na početku: hosting i Supabase (0–25 $/mj), domena; render i AI ne koštaju vlasnika. Remotion licenca je jedini veći otvoreni trošak.

## 11. Plan rada

1. **Faza 1 – jezgra (ovaj korak):** opis projekta (JSON + validacija), 2 stila samo s dozvoljenim efektima, laboratorij efekata i automatska usporedba pregled/render, Player, render na uređaju s wake lockom i spremanjem MP4, verzije s povratom, ručne izmjene i brze tipke koje ne trebaju AI.
2. **Faza 2 – AI agent:** chat, alati, ElevenLabs glas s vremenima riječi, Pexels, bilješke na sekundi, „Novi glas” i „Jača udica”.
3. **Faza 3 – računi:** Supabase Auth, ključevi, projekti u oblaku, žig/Pro zastavica, naplata.
4. **Faza 4 – proba:** iPhone testovi, još stilova, 10–20 probnih korisnika, javno otvaranje (tek uz vlasnikov „da”).

## 12. Rizici i otvorena pitanja

| Rizik | Što se radi |
|---|---|
| iPhone/Safari ne renderira ili je prespor | test odmah; rezerva: 720p, pa render u oblaku |
| Remotion licenca za aplikaciju koja renderira za druge | provjeriti uvjete prije javnog pokretanja; render ostaje zamjenjiv |
| Novi stil izgleda drugačije u renderu | `verify:styles` prije objave svakog stila |
| Slabiji mobiteli zapinju u pregledu | `previewSrc`, manje slojeva |
| Korisnici ne znaju napraviti API ključ | vodič sa slikama, demo projekti bez ključa |
| Ekran se ugasi tijekom rendera | wake lock + upozorenje; nastavak nije moguć, render kreće ispočetka |

- [ ] Ime aplikacije (za žig i domenu)
- [ ] iPhone test
- [ ] Remotion licenca: točni uvjeti za ovaj slučaj
- [ ] Cijena Pro plana nakon prvih korisnika
