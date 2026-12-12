# What the redesign needs from you

For: Fathul (the owner). Short and practical. Tick each box when it's done.

- **Part A** is one time only, for the redesign.
- **Part B** is what you hand over for every new project from now on.

Every item in Part A has a **default**. If you don't answer, the work goes ahead with the default, and you can change it later. Answer in a message, or edit this file and tick the boxes.

---

## Part A — One time, for the redesign

### A1. Seven decisions

| # | Decision | Default (used if you don't answer) | Your answer |
| --- | --- | --- | --- |
| 1 | Colours | **Kertas**: light paper, ink text. The dark set **Tinta** is ready if you prefer to stay dark (no toggle on the site; one or the other). | |
| 2 | Pattern | **Folio marks** (the corner brackets of your logo). The walasuji lattice is used **only if** you tell me you have a personal connection to Bugis-Makassar heritage. | |
| 3 | Screenshots with other people's data | **Remove** them (see A3 for the list). Or send blurred versions with the same file names. | |
| 4 | WA Daily Scrum Bot | Stays in the **lab**, marked "Internal tool", no link. Say "government" to move it to /work. | |
| 5 | Removed images in git history | **Leave the history alone.** Phase 0's pull request has the exact command if you want to purge it; it is destructive and only you should run it. | |
| 6 | Montara and Edutara | A **generated cover** (title, one number, "Internal system", "Ask for a walkthrough"). Or send screenshots with demo data (A5). | |
| 7 | Icons for the 7 systems that use the OIKN emblem | A **monogram** (first letter of the name). Or send each product's own icon (A4). | |

One more small one: the CV's "selected lab projects" list will follow the "selected" order. Today that drops **Cubiq** and adds **Anatomi Rupiah**. Default: accept. Say "keep Cubiq" if you want it back.

- [ ] A1 answered (or defaults accepted)

### A2. Check your career dates and education

The new About page and home page show a dated career line. These facts come from your CV on the site. Please check every line.

| From | To | Role | Where |
| --- | --- | --- | --- |
| Jun 2025 | now | Fullstack developer (civil service title: Junior Policy Analyst) | Otorita IKN, Directorate of Data and Artificial Intelligence. Nusantara, on-site |
| Dec 2021 | May 2025 | Software developer | Kubikasi. South Jakarta, hybrid |
| Feb 2022 | Feb 2023 | Python developer (contract) | Platon. Yogyakarta, remote |
| Jun 2021 | Nov 2021 | Software engineer intern | PT PLN UIP Sulawesi. Makassar, on-site |

Education: D4 (applied bachelor's), Software Engineering, Politeknik Negeri Padang, graduated 2022, GPA 3.59 / 4.00.
Languages: Indonesian (native), English (professional working proficiency).

Questions:

1. Are all months right?
2. Kubikasi and Platon overlap (Feb 2022 to Feb 2023). The site will show both bars side by side. Is that correct?
3. The home page will say **"Shipping software to production since 2021."** Is 2021 the right year?

- [ ] A2 confirmed or corrected

### A3. Privacy sign-off for screenshots

Phase 0 **removes** these files (default). If you want any of them back, send a blurred version with the same name.

| Project | File | Why |
| --- | --- | --- |
| Daily Taqwa | `2_Peringkat.webp` | Names, NIP and job titles of colleagues |
| Daily Taqwa | `7_Admin Log Absensi.webp` | Five named employees with NIP and prayer times |
| Daily Taqwa | `8_Admin Pengguna.webp` | Full names with NIP |
| Daily Taqwa | `3_Profil.webp` | **Your own** NIP, email and prayer record |
| Daily Taqwa | `4_Pengaturan.webp` | Login list: colleagues' names, NIP and job titles |
| Aksara | `11_Portal Verifikator.webp` | Colleagues' names beside their directorates |
| WA Daily Scrum Bot | all 3 screenshots and `hero.webp` | Colleagues' names and when each person reported |
| Dashboard SAKTI | `5_Log Aktivitas.webp` | One colleague's full name and job title. Please look at it and decide: remove (default) or blur that row |

One more to look at, **kept** by default: Dashboard SAKTI `2_Overview.webp` (also its main image) shows **your own email** in the sidebar. Say "blur" if you'd rather hide it.

Then please **look at every remaining screenshot** of these 8 government projects. For each one, check that no other person's name, NIP/NIK, phone, email or face is visible. When a project is clean, write the date.

| Project | Screens | Clean? Date (YYYY-MM-DD) |
| --- | --- | --- |
| Aksara | 10 | |
| Daily Taqwa | 4 | |
| Dashboard SAKTI | 4 | |
| eKiosk IKN | 7 | |
| E-Monev IKN | 7 | |
| JDIH OIKN | 12 | |
| Jejak Penanaman | 5 | |
| Lantara v2 | 10 | |

The images are in `public/images/projects/<project>/screens/` (after phase 2) or `…/screenshots/` (before). Until you sign off, the build only warns for these 8. For any new project, the build **fails** until you sign off.

- [ ] A3 files removed or blurred versions sent
- [ ] A3 Dashboard SAKTI screen 5 and the email on screen 2 decided
- [ ] A3 all 8 projects signed off with a date

### A4. Icons for the 7 systems (optional)

Aksara, Dashboard SAKTI, Edutara, E-Monev, JDIH, Lantara and Montara all use the same OIKN emblem today. Ruleset (sports-codex) has no icon. If a product has **its own** logo, send it:

- SVG, or PNG at least 256 × 256 px
- the product's mark, not the OIKN emblem
- put it here: `content/projects/<slug>/_incoming/icon.svg` (or `icon.png`)

Without an icon, the site draws a monogram (first letter of the name). That's the default and it looks fine.

- [ ] A4 icons sent, or monograms accepted

### A5. Extra screenshots (optional)

- **Montara and Edutara**: 3–6 desktop screenshots with **demo data only** (no real names). Same rules as Part B. Default: the generated cover.
- **DoseRx and Jejak Penanaman**: 2–4 mobile screenshots (780 × 1688), because people use them on phones.

- [ ] A5 sent, or skipped

### A6. Are these GitHub repos public?

These repos are under `github.com/thdoikn`. The site will **not link them** until you confirm they are public (a private repo link shows a 404 to visitors).

| Project | Repo | Public? (yes / no) |
| --- | --- | --- |
| Daily Taqwa | thdoikn/daily-taqwa | |
| eKiosk IKN | thdoikn/ekiosk-cms (backend) | |
| eKiosk IKN | thdoikn/ekiosk-frontend-cms (frontend) | |
| E-Monev IKN | thdoikn/emonevp2e-backend | |
| E-Monev IKN | thdoikn/emonevp2e-frontend | |
| JDIH OIKN | thdoikn/jdih-v2-backend | |
| JDIH OIKN | thdoikn/jdih-v2-frontend | |
| Jejak Penanaman | thdoikn/jejak-penanaman | |
| Lantara v2 | thdoikn/lantara-v2 | |
| WA Daily Scrum Bot | thdoikn/wa-scrum-bot | |

- [ ] A6 answered

### A7. Short preview clips (optional)

For 5 to 8 of the simulators, a short clip makes the card come alive on hover. Good candidates: Raft Simulator, Congestion Lab, Mixed Traffic Simulator, Spectrogram, Cubiq, Chipfire, Angklung Simulator.

- 6–10 seconds, showing **one** interaction (the thing that proves the point)
- record only the page content: no browser bar, no desktop, no sound
- any size from 1280 × 720 up; the script cuts it to 960 × 540
- save as `content/projects/<slug>/_incoming/preview.mov` (or `.mp4`)

- [ ] A7 clips sent, or skipped

### A8. The pattern

- **Folio marks** (default): nothing to do. They are already drawn.
- **Walasuji lattice**: only if you said yes in A1.2. Follow `docs/redesign/PROMPT-PATTERN.md` in Gemini, then send the final SVG tile.

- [ ] A8 done, or folio marks accepted

### A9. Check the short lines about your 10 systems

The new /work page and the home register show each government system with a short name of what it is, and one sentence about the problem it solved. These are drafts. The full sentences will be in the phase 2 pull request; please read them there.

| System | What it is (EN / ID) |
| --- | --- |
| Daily Taqwa | Attendance at Masjid Negara / Presensi di Masjid Negara |
| Aksara | Knowledge library / Perpustakaan pengetahuan |
| Lantara v2 | Permit engine / Mesin perizinan |
| eKiosk IKN | Kiosks and live bus tracking / Kios dan pelacakan bus live |
| E-Monev IKN | Development monitoring / Pemantauan pembangunan |
| JDIH OIKN | Legal documents / Dokumen hukum |
| Jejak Penanaman | Tree-planting check-in / Absen penanaman pohon |
| Dashboard SAKTI | Budget data pipeline / Pipeline data anggaran |
| Montara | Construction monitoring / Pemantauan konstruksi |
| Edutara | Learning platform / Platform pembelajaran |

The list above is also the new order on /work (Daily Taqwa first, because ~2,000 employees is the strongest number). Tell me if you want a different order.

- [ ] A9 lines and order approved, or corrected

---

## Part B — For every new project from now on

### B1. What to hand over

**1. The fact sheet.** In the project's own repo, run the prompt in `docs/portfolio-intake/EXPORT_PROMPT.md` (schema v3). It writes `PORTFOLIO_CONTEXT.md` and copies it to `content/projects/<slug>/`. Then in afmstudio run:

```bash
npm run check:context -- <slug>
```

It must pass with no errors. If it fails, fix the fact sheet in the project's repo and export again.

**2. Screenshots** into `content/projects/<slug>/_incoming/`:

| | Desktop | Mobile (only for phone-first products) |
| --- | --- | --- |
| How many | 4–8 | 2–4 |
| Size | 2560 × 1600 PNG (1280 × 800 at 2×) | 780 × 1688 PNG (390 × 844 at 2×) |

- Name them in display order: `01-dashboard.png`, `02-permit-catalogue.png`, `03-…` (two digits, then what the screen shows).
- No browser chrome, no cursor, no dev tools, no cookie banner.
- **Blur or replace** other people's names, NIP/NIK, phone numbers, emails, faces and messages. Demo data is best.

**3. Optional:**

- `icon.svg` or `icon.png` (at least 256 px): the product's own mark.
- `preview.mov` or `preview.mp4`: a 6–10 second clip of one interaction.

**4. Four answers** (the intake will ask if they're missing):

| Question | Example |
| --- | --- |
| Track: government or lab? | lab |
| Launch date (the day real users first got it), or "not launched" | 2027-01-15 |
| Featured? If yes, above which project in the selected list | yes, above Climate Watch |
| Privacy sign-off: the date you checked every screenshot | 2027-01-16 |

The sign-off is only needed for government systems and internal tools. You give the date; the intake never writes it for you.

### B2. The one command

In Claude Code, in the afmstudio repo:

```
/portfolio-intake <slug>
```

It writes the case study (EN and ID), converts the screenshots, makes every image size, writes captions in both languages, runs all the checks, and makes one commit. It stops and asks you if a screenshot shows personal data or if a fact is unclear.

- [ ] B1 handed over
- [ ] B2 run, and the commit looks right
