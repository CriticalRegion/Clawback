# UI review fixes: critique and wireframes (ui-review-fix)

## Critique, in one breath

The wall has the right bones (black board, three colours with one meaning each, the ladder) but it does not
explain itself: no sentence says what Clawback is, the key price (€34.99) is never written, the room opens on
three zeros, and the claw is invisible until a win. Opening a source hides the QR and the plan name while the
chart still says "Scan the code", and the panel overflows at 1280 x 720. Labels collide when several people
join at one price. Copy is developer wording ("Keenable fetch, REPLAY", "Read in 6.4 s when cached") and the
Finnish has no English. The phone is mostly sound; its weak spots are Finnish reasons on dropped offers, the
"[name blurred]" placeholder in the gift, and a waiting-for-payment screen that does not say what to do.

## Wall, 16:9 (counters 22%, ladder 64% | panel 36%, one-line feed)

Empty
```text
| What does your loyalty cost?                        |                           |
| Scan the code and enter what you pay.               | Proof paid forward  0     |
|-----------------------------------------------------+---------------------------|
|        (claw parked)                                | Clawback     [Check live] |
| €36 ------------------------------------------------| Your operator sells your  |
|   New customers pay €34.99                          | exact plan cheaper.       |
| €35 --o-----------o-----------o                     | Claw it back.             |
|      dna.fi    puhelin..   teleop..                 | DNA Huoleton Plus 5G 400M |
|  o web price, read 3 Dec by Keenable                | [QR]  Scan to check       |
|-----------------------------------------------------+---------------------------|
| . 15:12:35  Waiting for the first phone                                         |
```

First person joined (the gap huge)
```text
| Loyalty tax in this room   Clawed back              | Proof paid forward        |
| €72 a year (red, 128)      €0 (gold)                | 0                         |
|-----------------------------------------------------+---------------------------|
|                     (claw parked over the red dot)  | Clawback     [live 0.6 s] |
| €41 ----------------------------------- Judge 1 *   | headline                  |
|                                €6.00 a month    |   | plan name                 |
|   New customers pay €34.99     €72 over 12 mo.  |   |                           |
| €35 --o---------o---------o - - - - - - - - - - +   | [QR]  Scan to check       |
```

Source open (QR, plan name and Check live stay)
```text
|                                                     | Clawback     [Check live] |
|                                                     | DNA Huoleton Plus 5G 400M |
|                                                     | dna.fi            [Close] |
|                                                     | Read by Keenable. Saved   |
|                                                     | copy, read 12:50 [REPLAY] |
|                                                     | Read 3 Dec 2026, 12:50    |
|                                                     | Page dated 16 Jun 2025    |
|                                                     | [ 34,99 €/kk  (quote)   ] |
|                                                     |   In English (our transl.)|
|                                                     | [QR] Scan to check (small)|
```

Win, pay-forward redeemed: same panel frame; the win shows the offer quote + English, "Matches DNA's own
price", the scripted-read or demo note, and only the winner's own "Paid via CREEM, signature verified".
Connection lost: feed line in white "Lost the room at 15:12:35. Retrying every second", disc grey.

## Phone, 390 x 844

```text
Gap                         Must-keeps applied            Waiting for payment
Huoleton Plus 5G 400M       Must keep [60 GB] [No contr.] Waiting for CREEM to confirm €14.40
DNA sells your exact plan   DNA Huoleton Plus 20M €26.99  ---- (cyan bar)
€34.99                        Only 50 GB of EU data       Pay in the CREEM tab with the test card.
You pay €40.99                dna.fi "EU Data 50 Gt/kk"   This page opens your pack when it lands.
€72 over the campaign         In English: EU data 50 GB   (after 30 s) Still waiting. [Check again]
[Buy proof pack €14.40]
Paid via CREEM ...          Gift: Their written offer [Demo offer] quote + "In English" line, no placeholder
```
