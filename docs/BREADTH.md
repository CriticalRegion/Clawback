# Breadth talk track: one engine, many prices

Glance sheet for Q&A and the 20:00 final. Every number is read from `data/more/*.json`, `docs/SUBMISSION.md`, `docs/PITCH-DRAFT.md`; market numbers only from `docs/MARKET-FACTS.md` (no source there = "I don't have a verified number"). Base URL: https://clawback-theta.vercel.app. Checked against `origin/main` d2d6b3a at 16:50 EET.

**The engine, every row:** Keenable reads the price from the seller's own page, word for word, with the date → code checks the quote is on the page and the number is in the quote → CREEM turns the proof into a price (20% of the proven gap, at most €29) and a win pays the next proof forward.

## Built today

| Category | Open this (one number it shows) | Keenable proves | CREEM monetises | Market (MARKET-FACTS) | Say (≤15 words) |
|---|---|---|---|---|---|
| **Phone plans** (core, on sale) | `/join?room=demo`: DNA Huoleton Plus 5G 400M, €40.99 vs €34.99 = **€72** over the campaign | 44 reads, 22 plans, 6 hosts; a gap counts only when two hosts quote it, dated | Live: €14.40 checkout (20%, max €29), signed webhook, 100%-off pay-forward code, Watch €2.99/month | 9M Finnish mobile subscriptions (Traficom); est. ~€1.9bn a year voice+data spend | "Same plan, same network: new customers pay €72 less. We prove it." |
| **Subscriptions** (preview) | `/more/subscriptions`: Adobe CC Pro **€685.92 a year** less (€82.25 → €25.09 Photography plan), Spotify **€66** (Student), ChatGPT **$144** (Go, USD only) | 15 quotes on 11 pages: 7 official price pages + 8 dated Reddit retention reports (counted, never turned into euros); 2 failed quotes dropped | Page already shows the rule: Spotify pack €13.20, Adobe €29 (cap); no checkout yet. "Ask before you cancel" message | Nearly half of Finns pay for subscriptions they rarely or never use (Revolut/Dynata, 1,000 people, vendor survey) | "Adobe's own page: €685.92 a year less on the plan you actually use." |
| **Big purchases** (preview) | `/more/big-buys`: Sony WH-1000XM5 sticker **€420** (sony.fi) → **€239** at power.fi and gigantti.fi = **€181** less. "Check any product" box runs live via `/api/deals` | Sticker and shop prices quoted verbatim with read time; "proven" needs two shops at or below; hintaopas is shown, not counted | Page shows "Price rule: 20% of the proven saving, at most €29" (here €29 cap); "Ask your shop to match it" message; not on sale | No verified number: say so | "Sony says €420. Two Finnish shops say €239, quoted today." |
| **Perks** (preview) | `/more/perks`: **€180 a year** (Spotify Student €66 + Notion €114; GitHub's US$ perk kept out of the total). "What do you have?" toggles | 14 verbatim quotes, 11 official pages, 8 hosts; each perk has its own Check live | Page shows the same rule: 20% of the proven saving ("I pay for this now"), at most €29; not on sale | ~350,000 degree students in Finland (Statistics Finland, est. sum) | "Your student status already saves you €180 a year. Official pages, dated." |

## Only if merged (check `git log origin/main` before saying a word)

| Category | Status at 16:50 EET | If merged: open | Say (≤15 words) |
|---|---|---|---|
| **Type anything** | Branch `anything-box` (d906ad9), **not on main**; @csanjiv: no for today's deploy, candidate for the 20:00 final | `/more` top box "Type anything you pay for": Keenable search → Claude reads price + quote → code verifies the quote verbatim → gap in gold | "Type what you pay. Keenable finds who pays less; code checks every quote." |
| **Electricity** | **No `more-energy` branch on origin and nothing on the board.** Treat as not built | (`/more/energy` would 404 today) | If asked: "Energy fits the same engine: a new-customer price on a dated page. Not built." |

Not merged = say "next", never open it on stage.

## Next (not built: say "next")

| Category | Why Keenable + CREEM fit (one line) | Verified market number |
|---|---|---|
| Insurance renewals | Renewal quote vs the insurer's own new-customer quote: a dated gap, a 20% fee | UK loyalty penalty £4.1bn a year across 5 markets incl. home insurance (Citizens Advice 2018) |
| Broadband | Exactly phone plans: same operators, same campaign pages, same allowlist | Same £4.1bn includes broadband; Ofcom: some customers saved >£110 a year after end-of-contract notices |
| Gym memberships | Joining offers sit on public pages; members on old prices ask with proof | None: say so |
| Banking fees | Price lists are public; Keenable quotes the fee, the customer asks for the cheaper package | None: say so |

## Three ready answers (≤25 words each)

1. **"Isn't this just phone plans?"** "Phone plans are the wedge we sell today. The same engine runs on subscriptions, big purchases and perks: €685.92, €181, €180, all on screen." *(open `/more`)*
2. **"Which category is biggest?"** "By spend, phone plans: about €1.9bn a year in Finland, our estimate from Traficom and Elisa. Per person, subscriptions: Adobe alone is €685.92."
3. **"Why would one product do all of these?"** "Same engine: Keenable proves the price is real and dated, code verifies, CREEM turns the proof into a price and pays it forward."

**Don't say:** "we do subscriptions/perks/big buys" (they're previews, no checkout), "live" over a REPLAY chip, a market number not in `docs/MARKET-FACTS.md`, the UK £877 as if Finnish, energy or "type anything" unless `git log origin/main` shows them merged.
