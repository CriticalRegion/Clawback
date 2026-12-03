# Wall projector readability, live, 3 Dec about 13:47 UTC

For the `ui-review-fix` agent. Seen on https://clawback-theta.vercel.app/wall/rehearsal from a Mac at 1920x1080 and
1280x720 (browser captures, not a real projector). "Branch" says what a `ui-review-fix` commit message claims (up to
`73e4060`); I did not run that branch.

`main` has since gained `51e05d1` ("ladder labels never collide"), which may close rows 1, 6 and 11; not re-checked.

Type scales with the window, so 16 px at 1280 looks the same on the screen as 24 px at 1920.

| # | P | Seen | Size | Fix | Branch |
|---|---|---|---|---|---|
| 1 | P0 | Two wins at the same price print their labels on top of each other; neither can be read (`win-labels-1920.png`) | 1920 | Stack the labels, or one dot with "2 wins, €144 back" | not claimed |
| 2 | P0 | The join address wraps to three lines and runs into the event feed, over the CREEM checkout id (`wall-1280.png`) | 1280 | Shorter address on one line (host + `/join`), or shrink the QR block so it fits | not claimed |
| 3 | P0 | An open source hides the QR and plan name, cuts the third quote (at 1280: after the first) and has no visible Close (`source-1920.png`, `source-1280.png`) | both | Keep QR pinned, drop whole blocks, Close at the top | claimed (fixes 1, 3) |
| 4 | P1 | The new-customer price is nowhere on the ladder; the room has to read the axis | both | "New customers pay €34.99" on the rung | claimed (fix 4) |
| 5 | P1 | Feed text is 32 px in a 28 px line, so g, p and y are cut off (`wall-1920.png`) | both | Line height of at least the font size x 1.2, or one-line feed | one-line feed claimed (fix 3) |
| 6 | P1 | The gap caption "€6.00 a month" sits on the dashed price line and the web rings | 1280 | Keep the caption to the right of the gap line, or above the rings | not claimed |
| 7 | P1 | Older feed rows, dates under the rings, the join address and the times are small grey on black; they will wash out on a projector | both | Use `--text-2` for anything the room must read; show fewer rows | not claimed |
| 8 | P2 | Every wall load adds a "Keenable fetch ... live" line, so reloads push joins, payments and wins out of the feed | both | Update one status line instead of adding a row | not claimed |
| 9 | P2 | "live 0.5 s" appears three times (chip, under the ring, feed) | both | Keep the ring and the chip | not claimed |
| 10 | P2 | The price axis runs from €32 to €44 for two prices, and the lower fifth of the middle band is empty | both | Fit the axis to the prices and use the full height | not claimed |
| 11 | P2 | The puhelinliittymat.fi label drops to a second row, away from its ring | 1280 | Shorter host labels or wider spacing | not claimed |
