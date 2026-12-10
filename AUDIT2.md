# AUDIT-2 — When the Mountain Calls: The ASCII Roguelike (verifikasi perbaikan)

- **Entri:** `/home/hatch/workspace/makefun/mountain-calls-entry/` (repo `tukangfitnah/mountain-calls-roguelike`, belum di-push/di-submit oleh auditor)
- **Lomba:** When the Mountain Calls: The ASCII Roguelike — slug `u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890`, hadiah $8, deadline 16 Des 2026 20:00 WIB, harness program/v1
- **Tanggal audit:** 10 Des 2026, ~23:56–24:05 WIB
- **Auditor:** independen putaran ke-2 (subagent); tidak ada file entri yang diubah — hanya file ini yang ditulis, plus harness uji sementara di `/tmp/mf-audit2/` (harness2.mjs, render ulang screenshot) dan output `main.ts` sementara di `/tmp/mf-out1`, `/tmp/mf-out2`.
- **Rujukan:** AUDIT.md (putaran 1, verdict LOLOS PENUH, 3 temuan minor M1–M3).

## Verdict: LOLOS PENUH

Ketiga perbaikan yang diklaim builder **terbukti** — diverifikasi lewat kode, simulasi engine nyata, dan render ulang headless Chrome. Regresi penuh lolos. Tidak ada temuan blocking baru dan tidak ada temuan minor baru.

---

## Status perbaikan

### M1 — Counter kills — TERBUKTI DIPERBAIKI

- **Kode:** `game/src/combat.js:21` kini berisi `game.kills += 1` di cabang kematian `playerAttack` (`if (enemy.hp <= 0)`), sebelum baris log kematian dan sebelum musuh difilter dari `game.enemies`.
- **Bukti simulasi engine nyata (Node, DOM stub, `/tmp/mf-audit2/harness2.mjs`):**
  - Bunuh 1 wolf lewat `tryMove` (bump-attack): wolf mati setelah 2 serangan, `kills === 1` — PASS.
  - Autopilot penuh quest relic seed MOUNTAIN-7 (596 turn, torch → rumor → boots → clue → rope → crevasse → dagger → Summit shrine → pulang 8 region → altar): `phase === 'win'`, outcome berbunyi `'… · 596 turns · 9/9 regions · 1 foes slain'` — angka `1` sama persis dengan `game.kills` akhir. Audit 1 memberi `0 foes slain` pada run yang sama; kini counter hidup. (Autopilot kebanyakan menghindari musuh, jadi 1 kill adalah hasil yang wajar untuk jalur itu.)
- **Catatan:** angka "7 foes slain" di `4-end.png` tetap staged, tapi kini *dapat* dihasilkan permainan nyata — counter-nya bekerja, dan 7 kill berada dalam jangkauan wajar pemain yang bertarung (ada 20+ musuh di 9 region).

### M2 — Engine pass-change per-region + staging return/end — TERBUKTI DIPERBAIKI

- **Kode:** `game/src/main.js:149–154` (`changeRegion`): setiap kali pemain turun ke region lebih rendah setelah objective selesai, `changePassRegion(game, !game.storm)` dipanggil — tanpa gate sekali-saja. `changePassRegion` (`:157–193`): guard `changedRegions` per region (sekali tiap region), `storm = true`, rubble hingga 9 tile (tidak di pass, tidak <4 tile dari pemain), region pertama (`first=true`, yaitu saat `storm` masih false): 2 wolf + 1 bandit + log avalanche; region berikutnya: 1 wolf + log `"The storm has changed this stretch of the pass too…"`.
- **Bukti simulasi engine nyata (quest relic MOUNTAIN-7, objective selesai di Summit):**
  - Turun 9→8 (Summit → Beast's Den): `storm=true`, `changedRegions=[8]`, rubble region 8: 0→9 (+9), wolf 2→4 (+2), bandit 0→1 (+1), log `"AN AVALANCHE THUNDERS BEHIND YOU — the pass has changed!"` — PASS.
  - Turun 8→7 (Beast's Den → Wind Gap): `changedRegions=[8,7]`, rubble region 7: 0→9 (+9), wolf 0→1 (+1), log `"The storm has changed this stretch of the pass too. Fresh wolves move in."` — PASS.
  - Masuk ulang region 8 yang sudah berubah: rubble tetap 9, wolf tetap 3 (satu terbunuh saat jalan pulang) — tidak ada perubahan ganda — PASS.
  - Run pulang penuh: `changedRegions` akhir = 8,7,6,5,4,3,2,1 (semua region yang dilewati pulang berubah, sekali tiap region), WIN di altar.
- **Bukti staging (`stageShot`, state + visual):**
  - `?shot=return`: `region=7` (tampil **8/9 — Beast's Den**, bukan Wind Gap), `storm=true`, `passChanged=true`, rubble region 8 = 9, `kills=4`, 2 wolf + 1 bandit baru di atas musuh region. Visual `3-return.png` (dibaca langsung): `REGION 8/9 — Beast's Den`, `PASS: CHANGED — avalanche!`, tile rubble `*` terlihat di peta, log avalanche tampil — PASS.
  - `?shot=end`: `storm=true`, `passChanged=true`, `kills=7`, outcome `'… · 142 turns · 9/9 regions · 7 foes slain'`. Visual `4-end.png` (dibaca langsung): overlay `THE MOUNTAIN IS QUIET`, `PASS: CHANGED — avalanche!…` (bukan OPEN), `7 foes slain` — PASS.

### M3 — Shot play: 2+ wolf + baris THREAT pack-tactics — TERBUKTI DIPERBAIKI

- **Kode:** `game/src/shots.js` (scene `play`): setelah autopilot sampai Shepherd's Rest + baca true clue, 2 wolf ditempatkan di tile bersebelahan yang kosong di samping `@`, lalu log `"Two wolves circle you — pack tactics: +1 damage each. Fight them one at a time in a corridor, or slip away."`. `game/src/render.js:148`: threat line pack-tactics tampil bila `wolves > 1`.
- **Bukti state:** `stageShot('play')` memberi 3 wolf bersebelahan dengan pemain (1 wolf asli yang sudah dekat + 2 yang ditempatkan) dan log pack-tactics ada — PASS.
- **Bukti visual (`2-play.png`, dibaca langsung):** `@` diapit wolf (`w @ w`), HUD PASS berbunyi `THREAT: Wolf, Wolf, Wolf. 3 wolves beside you — pack tactics +1 dmg each. Fight in a corridor, or slip away.` — baris taktis tampil penuh di dalam viewport — PASS.
- **Bukti render ulang:** `?shot=play&seed=MOUNTAIN-7` di-render ulang di headless Chrome → sha256 `6a22d541d145c944187147c1c09a4bd841bf95a36246f25ca01167c8a5d97a88`, **identik** dengan `screenshots/2-play.png` — PASS.

---

## Regresi

| Poin | Hasil |
|---|---|
| Determinisme `main.ts` 2 run | LULUS — `MAKEFUN_OUTPUT_DIR=/tmp/mf-out1` vs `/tmp/mf-out2`, `diff -r` identik byte-per-byte |
| Dossier = buildDossier fresh | LULUS — `buildDossier('/tmp/mf-out1', {caps sama dengan main.ts})` byte-identik dengan `/tmp/mf-out1/dossier.json` (602.727 byte < 1,5 MiB) |
| Vendor sha256 | LULUS — `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`, sama dengan kit |
| Screenshot | LULUS — 4 file, 1280×860, 102.824 / 101.181 / 94.397 / 109.544 byte, semua ≤ 256 KiB (262.144) |
| Screenshot = render nyata game | LULUS — keempat PNG sha256 identik dengan render ulang headless Chrome dari `?shot=…&seed=MOUNTAIN-7`: 1-title `9f0cb9b1424480f1e2db0e2723b75765963f79824826fcc5174cb2047a03f23f`, 2-play `6a22d541…`, 3-return `d18bff0a…`, 4-end `3902a83c…` |
| Error JS console saat render tiap `?shot=` | LULUS — nol `CONSOLE.*error` / `Uncaught` / `Failed to load` di keempat log Chrome |
| File repo | LULUS — daftar file sama seperti audit 1 + `AUDIT.md` dan file ini (`AUDIT2.md`); `out/` tidak ada; tidak ada file baru yang tidak sengaja masuk |

## Temuan baru

### Blocking — (tidak ada)

### Minor — (tidak ada)

Catatan non-temuan: `4-end.png` tetap staged (142 turn / 7 kills adalah angka yang dipilih builder, bukan hasil satu run autopilot tertentu) — tetapi kini konsisten dengan engine: counter kills bekerja dan `PASS: CHANGED` adalah keadaan yang benar untuk run menang. Staging lewat `?shot=` tetap pola yang disediakan starter dan didokumentasikan jujur di `shots.js` dan README. Ukuran kanvas screenshot kini 1280×860 (audit 1: 1280×820) — masih dalam batas (sisi panjang ≤1280, sisi pendek ≥480).

## Ringkasan gate (checklist)

| Gate | Hasil |
|---|---|
| M1 counter kills | TERBUKTI DIPERBAIKI |
| M2 pass-change per-region + staging return/end | TERBUKTI DIPERBAIKI |
| M3 shot play 2+ wolf + pack-tactics | TERBUKTI DIPERBAIKI |
| Determinisme, dossier, vendor, screenshot, console, file repo | LULUS |

## Rekomendasi

Tidak ada perbaikan wajib tersisa. Entri siap submit (deadline 16 Des 2026 20:00 WIB) — jalankan `main.ts` sekali lagi sesaat sebelum submit bila ada perubahan terakhir, dan render ulang screenshot bila `shots.js` disentuh lagi.
