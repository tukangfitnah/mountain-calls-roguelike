# AUDIT — When the Mountain Calls: The ASCII Roguelike

- **Entri:** `/home/hatch/workspace/makefun/mountain-calls-entry/` (repo `tukangfitnah/mountain-calls-roguelike`, belum di-push/di-submit oleh auditor)
- **Lomba:** When the Mountain Calls: The ASCII Roguelike — slug `u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890`, hadiah $8, deadline 16 Des 2026 20:00 WIB, harness program/v1
- **Tanggal audit:** 10 Des 2026, ~23:35–23:55 WIB
- **Auditor:** independen (subagent); tidak ada file entri yang diubah — hanya file ini yang ditulis, plus harness uji sementara di `/tmp/mf-audit/` (maps.mjs, harness.mjs, mech.mjs, beast2/3.mjs, render ulang screenshot).

## Verdict: LOLOS PENUH

Tidak ada temuan blocking. Semua gate kit lolos (determinisme, dossier byte-identik, vendor, LICENSE, README, screenshot, offline, 9 region, ketiga quest dapat diselesaikan, death/win). Ditemukan 3 temuan minor (satu bug statistik nyata, dua soal akurasi staging screenshot) + beberapa catatan kualitas taktis — semuanya tidak menghalangi submit, tapi layak diperbaiki bila masih ada waktu sebelum deadline.

---

## Temuan

### Blocking — (tidak ada)

### Minor

**M1 — Statistik "foes slain" selalu 0 di permainan nyata** (bug nyata, kosmetik/statistik)
- `game/src/main.js:67` menginisialisasi `kills: 0`; `game/src/main.js:260` memakai `game.kills` di ringkasan akhir run (`'… · ' + game.kills + ' foes slain'`).
- `game/src/combat.js` (fungsi `playerAttack`, cabang `if (enemy.hp <= 0)`) tidak pernah menaikkan `game.kills` — grep `kills` di seluruh `game/src/` hanya menemukan init, pemakaian di ringkasan, dan dua assignment staging di `shots.js:144` (`kills = 4`) dan `shots.js:173` (`kills = 7`).
- Bukti: autopilot playthrough relic penuh (587 turn, 0 kill — konsisten) dan uji beast dengan kite: beast terbunuh (`beastSlain: true`) tapi ringkasan win tetap berbunyi `0 foes slain`. Perbaikan: tambah `game.kills += 1` di cabang kematian `playerAttack`.
- Dampak: layar akhir run nyata selalu berbohong soal jumlah musuh yang dibunuh. Screenshot `4-end.png` mengklaim "7 foes slain" — angka yang tidak bisa dihasilkan permainan nyata (lihat M2).

**M2 — Screenshot `3-return.png` dan `4-end.png` adalah staged state, bukan state yang persis bisa dihasilkan permainan nyata di region/keadaan itu**
- `game/src/shots.js:130–150` (`return`) dan `:165–176` (`end`) men-stage state secara manual — didokumentasikan jujur di komentar kode ("staged through the game's own state") dan README ("Screenshots are taken from the game's own `?shot=` scenes").
- Render-nya sendiri 100% asli: keempat PNG byte-identik (sha256 sama persis) dengan render ulang headless Chrome dari URL `?shot=…&seed=MOUNTAIN-7` milik game. Bukan edit/komposit/pinjaman. Jadi ini BUKAN pelanggaran aturan "real renders of the game's own code".
- Namun ada dua ketidakakuratan depiction vs permainan nyata:
  1. `3-return.png` menampilkan rubble avalanche di Wind Gap (region 6). Di engine nyata, `triggerPassChange` (`game/src/main.js:149–150,154`) hanya jalan sekali — kondisi `!game.storm` memblokir pemicu ulang — sehingga rubble + serigala baru hanya jatuh di region PERTAMA yang dimasuki saat kembali (dari Summit: Beast's Den, region 8). Wind Gap tidak pernah mendapat rubble avalanche di permainan nyata. (Terverifikasi: uji mekanik — rubble region 8: 0 → 9 setelah turun pertama; rubble Wind Gap tetap 5 sebelum/sesudah turun berikutnya.)
  2. `4-end.png` menampilkan `PASS: OPEN`, padahal run menang yang nyata selalu pulang melewati storm sehingga HUD seharusnya `PASS: CHANGED`; dan "7 foes slain" tidak mungkin (M1).
- Dampak: juri yang membandingkan screenshot dengan permainan nyata bisa menilai depiction return/win sedikit melebih-lebihkan. Saran (opsional): stage `return` di Beast's Den (region 8) dan set `storm = true` + `kills` yang konsisten di scene `end` — atau biarkan, karena staging via `?shot=` adalah pola yang disediakan starter.

**M3 — Pilihan taktis di screenshot `2-play.png` tampil lemah: hanya 1 serigala, tanpa teks pack-tactics**
- Shot play menampilkan 1 wolf di samping `@` dengan threat line hanya `THREAT: Wolf.` Baris log taktis (`"A wolf circles you. Fight it here, or slip away down the corridor."`, `shots.js`) ada di log tapi terpotong di bawah lipatan viewport — tidak terlihat di screenshot.
- Teks saran "fight in a corridor" di `render.js` (threat line) hanya muncul bila 2+ wolf berdekatan; di shot ini tidak muncul. Untuk kriteria juri #1 ("ordinary encounter offers a real tactical choice"), shot ini kurang menjual pilihan taktisnya dibanding bila 2 wolf + teks pack tactics terlihat.
- Dampak: kualitas presentasi juri, bukan fungsionalitas. Saran (opsional): stage play shot dengan 2 wolf bersebelahan agar teks pack-tactics tampil.

### Catatan (bukan temuan)

- **N1 — Beast toe-to-toe hampir mustahil, tapi bisa dibunuh dengan kite (by design).** Beast: 30 HP, dmg 6+rand(0..1)/turn; pemain 20 HP, dagger 5–7/turn vs beast. Duel tatap muka tanpa heal: pemain mati dalam ~3 pukulan sementara beast butuh ~5 pukulan — terverifikasi: 2x uji toe-to-toe (dengan herb/ration) berakhir mati. Dengan taktik kite (serang → mundur → heal dari jarak ≥2 → serang lagi) terverifikasi menang: 6 serangan, 6 heal, HP akhir 18, `beastSlain: true`, lalu WIN di altar. Ini taktik roguelike yang sah; tidak ada softlock. Namun tidak ada hint kite di help text (hanya "find the silver dagger").
- **N2 — Peta di screenshot 2/3 hanya berlian kecil yang menyala di kanvas hitam besar.** Fog-of-war (sight radius 9–12) membuat peta terbaca kecil saat dikecilkan; HUD kanan yang membawa informasi. Bukan bug.
- **N3 — Dead code (harmless):** `game/src/main.js` (onStepTile) punya cabang pickup `herbs`/`rations` sebagai item, tapi `GEAR_PLACEMENT` (`gear.js`) tidak pernah menempatkan item tersebut — herbs/rations hanya datang dari drop musuh (`combat.js: deathDrop`) dan stok awal. Tidak berpengaruh.
- **N4 — `N` (new seed) di title screen memakai `Math.random`** (`main.js`, `onNewSeed`). Tidak memengaruhi determinisme `main.ts`/dossier (program hand-in tidak menjalankan game), hanya seed acak di title screen.

---

## Hasil tiap poin verifikasi

### 1. Offline / tanpa network — LULUS
- Grep seluruh `game/`: tidak ada `fetch(`, `XMLHttpRequest`, `WebSocket`, `eval`, `Function(`, atau URL `http(s):` (kecuali komentar). Semua `src`/`href`/`import` lokal: `index.html` hanya memuat `./style.css` + `./src/main.js`; semua modul saling import relatif.
- Uji live: server statis lokal (python http.server, port 8931) + Chrome headless (`chrome-headless-shell`) me-render keempat `?shot=` dan game polos. Log akses server: 53 request, semuanya `GET /…` lokal (`index.html`, `style.css`, 11 file `src/*.js`), semua 200, nol request eksternal. Tidak ada error console/JS (grep `CONSOLE.*error|Uncaught|Failed to load` kosong) di keempat shot maupun game polos.

### 2. Determinisme + dossier — LULUS
- `MAKEFUN_OUTPUT_DIR=/tmp/mf-out1 node main.ts` dan `.../mf-out2` → `diff -r` identik byte-per-byte (game/, screenshots/, dossier.json).
- Verifikasi independen: `buildDossier('/tmp/mf-out1', {…caps yang sama dengan main.ts…})` dari `vendor/makefun-game.ts` menghasilkan bytes yang identik dengan `/tmp/mf-out1/dossier.json` (580.647 byte < 1,5 MiB). (Catatan metodologi: perbandingan pertama sempat false karena membandingkan Uint8Array dengan string; setelah konversi Buffer, identik.)
- `main.ts` memakai standard library saja (`node:fs`, `node:path`, `node:url`) + `buildDossier` vendor; berjalan di Node v24.22.1 di VM ini (grader memakai Node 22; pola ini adalah pola hand-in standar kit).

### 3. Sembilan region — LULUS
- Harness Node (`/tmp/mf-audit/maps.mjs`, import langsung `rng.js`/`world.js`/`quest.js`): 10 seed diuji (`MOUNTAIN-7`, `MOUNTAIN-1/2/3/42/100`, `SEED-9`, `ALPHA`, `BETA-5`, `TEST-123`).
- Semua seed: 9 region, `upPos` ada di region 2–9, `downPos` ada di region 1–8, BFS up→down berhasil di tiap region dengan gear lengkap (rope+boots). Crevasse hadir di Frozen Fall (region 5) di semua seed (2–15 tile `~`).
- Ketiga quest kind muncul di seed berbeda: `MOUNTAIN-7`/`ALPHA`/`BETA-5` = relic (target region 9), `MOUNTAIN-1/2/42/100` = curse (region 7), `MOUNTAIN-3`/`SEED-9`/`TEST-123` = beast (region 8). `questForSeed` = `seedNumber % 3` — deterministik per seed.
- Gear placement berurutan benar sebelum bahaya yang membutuhkannya: torch region 1 → boots region 3 → rope region 4 → dagger region 6 (`gear.js: GEAR_PLACEMENT`).

### 4. Mekanik inti — LULUS (semua diverifikasi lewat engine nyata dengan stub DOM di Node)
- **Clue benar vs rumor salah:** autopilot MOUNTAIN-7 membaca rumor di Pinewood (`"the relic waits in Frozen Fall, region 5"` — salah) dan true clue di Shepherd's Rest (`"The Sunken Relic sleeps beneath the Summit shrine, region 9…"` — benar). Rumor menunjuk region yang memang bukan target (`quest.js: rumorText`, `wrong = target===8 ? 4 : target+1`).
- **Gear gating:** crevasse terblokir tanpa rope (log `"A crevasse blocks the way. You need rope & piton."`, posisi tidak berubah) dan bisa dilewati dengan rope; rubble terblokir tanpa boots dan bisa dilewati dengan boots. Wraith: dull blade = 1 dmg (`"Your dull blade barely bites the wraith (1 HP). Silver would wound it."`, HP 8→7); dengan silver dagger = 3–7 dmg (HP 8→3 pada uji). Beast dengan dagger = 5–7 dmg (30→24).
- **Pack tactics wolf:** 2 wolf bersebelahan dengan pemain → serangan wolf = 3 dmg (2 + rand 0..1 + 1 pack bonus), sesuai `enemies.js: attackPlayer`.
- **Pass berubah saat kembali:** setelah objective selesai, turun region pertama memicu `triggerPassChange` — `storm=true`, `passChanged=true`, rubble region 8: 0→9, +2 wolf +1 bandit baru, log `"AN AVALANCHE THUNDERS BEHIND YOU — the pass has changed!"`. HUD `PASS: CHANGED — avalanche!…`.
- **Death:** HP 1 + wolf bersebelahan → `waitTurn` → `phase='dead'`, outcome `"YOU DIED in region 1 (Foothills). The mountain keeps its dead. Seed MOUNTAIN-7 · Recover the Relic · 1 turns · 1/9 regions · 0 foes slain"`.
- **Win gate:** altar Foothills sebelum objective → tidak menang (phase tetap `play`, log `"The old altar waits…"`) — terverifikasi. Setelah objective → WIN (lihat poin 10).
- Catatan: pemicu avalanche hanya sekali (M2).

### 5. Screenshot — LULUS (dengan catatan M2/M3)
- Keempat file: PNG 1280×820 (sisi panjang 1280 ≤ 1280, sisi pendek 820 ≥ 480), ukuran 102.403 / 94.708 / 90.644 / 104.317 byte — semuanya ≤ 256 KiB (262.144 byte). Nama sesuai `shots.json` (`1-title`, `2-play`, `3-return`, `4-end`, semua `?seed=MOUNTAIN-7`).
- **Render nyata, bukan edit:** sha256 keempat file submitted SAMA PERSIS dengan render ulang headless Chrome dari URL `?shot=` game itu sendiri:
  - `1-title.png` `6f432240d9fcaf4abf4e8561d5184b6e7822ef745bbf3982f4e240e4dff0bdb4`
  - `2-play.png` `e55485ddbadf34bcc34d2925442a327cf73361c7333d96f0647f3b9617298bf2`
  - `3-return.png` `d2bb5c818d1bc23d2d639500ef753292092e32e26ea41205e4de1503c27604ee`
  - `4-end.png` `24749f64272b2a6c70a8ef688412113b8584ea0441cc8c144448d73cf54581cd`
- **Isi visual (dibaca langsung dari file gambar):**
  - `1-title`: overlay judul + seed MOUNTAIN-7, quest Recover the Relic, region 1/9 Foothills, HUD lengkap (seed/region/quest/clue/gear/HP/log), credits line `"All art drawn in ASCII by the author. No external assets. Built for make.fun."` Terbaca baik.
  - `2-play`: region 3/9 Shepherd's Rest, turn 99, TRUE CLUE + RUMOR keduanya tampil di HUD, gear Torch, HP 20/20, `@` bersebelahan dengan wolf `w`, `THREAT: Wolf.`, item `!` terlihat. Encounter taktis tampil, tapi teks pilihan taktisnya terpotong (M3).
  - `3-return`: region 6/9 Wind Gap, turn 87, `OBJECTIVE DONE`, `PASS: CHANGED — avalanche!`, rubble `*` di peta, wolf + bandit `b` di dekat `@`, gear lengkap (Torch · Rope & Piton · Climbing Boots · Silver Dagger), HP 14/20. Menunjukkan pass berubah — dengan catatan staging M2.
  - `4-end`: overlay `THE MOUNTAIN IS QUIET`, outcome `"You carried the quest home. Seed MOUNTAIN-7 · relic quest · 142 turns · 9/9 regions · 7 foes slain"`, HUD lengkap. Menunjukkan outcome run — dengan catatan M1/M2.

### 6. Vendor — LULUS
- `sha256 vendor/makefun-game.ts` = `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129` — sama dengan nilai di `kit.json` dan sama dengan `starter/vendor/makefun-game.ts`. Vendor tidak berubah.

### 7. LICENSE + README — LULUS
- `LICENSE`: baris 1 `SPDX-License-Identifier: 0BSD`, isi 0BSD valid (teks standar 0BSD lengkap, 652 byte).
- `README.md`: 3 badge make.fun live — badge kompetisi (slug benar), badge rank + badge reward dengan owner `tukangfitnah` + repo `mountain-calls-roguelike` (URL benar semua); grep `{owner}|{repo}|{slug}` = 0 placeholder. README juga menjelaskan cara main, seed, dan bahwa screenshot dari scene `?shot=`.

### 8. Originalitas — LULUS
- Perbandingan sha256 tiap file entri vs `starter/` di kit: **tidak ada satu pun file yang identik** selain `vendor/makefun-game.ts` (yang memang wajib sama). `game/index.html`, `game/src/{input,main,render,shots,world}.js`, `main.ts`, `shots.json`, `LICENSE` — semuanya berbeda dari starter.
- File game baru yang tidak ada di starter: `rng.js`, `regions.js`, `quest.js`, `gear.js`, `enemies.js`, `combat.js` (starter hanya punya `config/random/world/render/input/main/shots.js`). Logika game (region, quest, gear gating, combat, musuh) orisinal, ditulis untuk brief ini. `main.ts` mengikuti pola hand-in standar kit (pola yang sama dipakai entri turkey-run) — diperbolehkan sesuai instruksi audit.

### 9. Kualitas taktis (penilaian juri) — CUKUP BAIK, dengan catatan
- Encounter biasa memang menawarkan pilihan nyata di kode: wolf pack tactics (+1 dmg/wolf bersebelahan → lawan di koridor satu-per-satu atau kabur), bandit di chokepoint, wraith butuh silver/torchlight (wraith mundur dari torch dalam jarak 3, `enemies.js`), troll bergerak tiap 2 turn (`speed: 2`, `cool`), beast butuh dagger + kite. Threat line di HUD mengeja pilihan itu saat musuh dekat (`render.js: drawHud`).
- Yang kurang: screenshot play (satu-satunya bukti encounter yang dilihat juri) hanya menunjukkan 1 wolf tanpa teks pack-tactics dan log taktisnya terpotong (M3). Juri menilai dari screenshot — pilihan taktisnya ada di kode tapi kurang tampil di gambar.
- Keterbacaan saat dikecilkan: HUD kanan (teks besar, kontras tinggi) terbaca baik; peta ASCII sendiri kecil/redup karena fog-of-war (N2). Judul/quest/clue/gear/HP semua tampil di tiap screenshot — sesuai yang diminta RULES ("panel naming the seed, the region, the quest, the clue and the gear").

### 10. Bug hunt — tidak ada softlock / jalan buntu yang mustahil
- **Quest relic MOUNTAIN-7 dimainkan sampai selesai lewat autopilot engine nyata:** torch → rumor → boots → clue → rope → Frozen Fall (lewat crevasse dengan rope) → dagger → Summit → shrine (`relicTaken: true`, `objectiveDone: true`) → kembali 8 region (storm aktif, HP 11) → altar Foothills → **WIN** (`"THE MOUNTAIN IS QUIET. You carried the quest home. Seed MOUNTAIN-7 · Recover the Relic · 587 turns · 9/9 regions · 0 foes slain"`). Semua leg BFS berhasil; tidak ada jalan buntu.
- **Curse (MOUNTAIN-1):** 3 curse-stone di Chapel bisa di-smash semua (`stonesSmashed: 3` → `objectiveDone: true`) → WIN di altar. **Beast (MOUNTAIN-3):** beast ada di Den; bisa dibunuh dengan kite → `beastSlain: true` → WIN di altar (lihat N1).
- **Konektivitas:** BFS up→down lolos di semua 9 region × 10 seed (poin 3). Pass selalu diletakkan setelah hazard, jadi hazard tidak pernah menutupi pass (`world.js: buildRegionMap` — pass di-set setelah scatter/crevasse). Rubble avalanche tidak pernah menutupi pass dan tidak pernah dalam jarak <4 dari pemain (`main.js: triggerPassChange`).
- **Console:** nol error JS saat main di headless Chrome (keempat shot + game polos, `--dump-dom` + `--enable-logging=stderr`).
- **Tile tak tercapai / musuh tak bisa dibunuh:** tidak ditemukan — semua tile floor di room terhubung lewat koridor; semua musuh bisa dibunuh (wraith tanpa dagger pun masih kena 1 dmg/serangan, jadi tidak ada musuh yang imun total; wraith bisa juga dilewati dengan torch).
- **Satu-satunya bug fungsional yang ditemukan:** M1 (counter kills). Tidak ada softlock, tidak ada quest yang tidak bisa selesai, tidak ada error JS.

---

## Ringkasan gate (checklist)

| Gate | Hasil |
|---|---|
| game/ file statis offline, tanpa network/eval | LULUS (0 request eksternal, 13 file, 54.854 byte, 0 symlink, index.html 3.647 byte) |
| Determinisme 2 run `main.ts` | LULUS (byte-identik) |
| dossier.json = buildDossier | LULUS (byte-identik, 580.647 byte) |
| Screenshot 3–4, ≤256 KiB, sisi panjang ≤1280, sisi pendek ≥480 | LULUS (4 PNG 1280×820, 90–104 KiB) |
| Screenshot = render nyata game | LULUS (sha256 sama dengan render ulang `?shot=`) |
| Vendor sha256 | LULUS (`dc671875…`) |
| LICENSE 0BSD baris 1 SPDX | LULUS |
| README 3 badge, tanpa placeholder | LULUS |
| 9 region terhubung, 3 quest kind | LULUS |
| JS parse sebagai ES module | LULUS (11/11 file) |
| Originalitas vs starter | LULUS (tidak ada file identik kecuali vendor) |

## Rekomendasi (opsional, sebelum deadline 16 Des 20:00 WIB)

1. Perbaiki M1: `game.kills += 1` di `game/src/combat.js` saat musuh mati — satu baris, lalu re-render `4-end.png` agar angka "foes slain" jujur.
2. Perbaiki M2: stage `return` di Beast's Den (region 8, tempat avalanche nyata jatuh) dan set `storm = true` di scene `end`; re-render kedua screenshot.
3. Perbaiki M3: stage `play` dengan 2 wolf bersebelahan supaya teks pack-tactics + saran koridor terlihat di screenshot.
4. Setelah perbaikan apa pun, jalankan ulang `main.ts` 2x dan render ulang screenshot untuk memastikan sha tetap konsisten dengan `?shot=`.
