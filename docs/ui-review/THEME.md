# The theme

Source: your screenshot (`screenshots/00-your-wall.webp`), `app/globals.css` and `.hackathon/DESIGN.md`.

## Mood

A pure black projector board: flat, quiet and data-first. No gradients, glows, shadows, emoji or stock icons. Depth comes from one surface step and thin lines. Everything is left-aligned.

## Colour: each has one meaning

| Token | Value | Meaning |
|---|---|---|
| `--ink` | `#000000` | Page background, wall and phone |
| `--surface` | `#15181c` | Quote blocks, side panels, list rows |
| `--surface-2` | `#202429` | Pressed or selected row |
| `--line` | `rgb(242 242 238 / 0.14)` | Hairlines and gridlines |
| `--text` | `#f2f2ee` | Main text |
| `--text-2` | `#b4b6b8` | Secondary text |
| `--text-3` | `#8b8e92` | Ticks, ids, small print |
| `--you` | `#ff4f3f` | You, overpaying, the gap. Never an error colour |
| `--win` | `#ffc233` | Verified wins, money back, the seal, the gift |
| `--scan` | `#2ed3ee` | The system at work: live read, loading, selection, quote underline, the claw |
| `--web` | `#f2f2ee` | Dated web prices |

## Type

- Words: Atkinson Hyperlegible Next.
- Figures: Martian Mono, tabular, slashed zero.

| Wall token | At 1920 wide | Used for |
|---|---|---|
| `--wall-meta` | 24 px (floor) | Ticks, hosts, dates, ids |
| `--wall-body` | 32 px | Counter labels, feed, overlay text |
| `--wall-title` | 44 px | Plan name, overlay heading |
| `--wall-figure-s` | 80 px | Proof paid forward, price callouts |
| `--wall-figure` | 128 px | Loyalty tax, clawed back |

Phone scale (390 wide): 14, 16, 18, 24, 32 px, with figures at 40 and 64 px.

## Shapes

- Web price: hollow white ring.
- You: solid red disc.
- Win: solid gold disc with a seal ring.
- Gap: red vertical line to a dashed white line at the fair price.
- Selection: cyan ring.
- Corner radius: 6, 10 or 16 px, by size.

## Wall layout

```text
| Loyalty tax in this room     Clawed back        Proof paid forward        |  22% high
| €0 a year (red)              €0 (gold)          0 (white, smaller)        |
|--------------------------------------------+------------------------------|
| price ladder, euros per month              | Clawback        [Check live] |  66% high
|   o          o          o                  | plan name                    |
|  host       host       host                | QR code, join address        |
|  date       date       date                |                              |
|--------------------------------------------+------------------------------|
| (cyan dot) 15:12:35  newest event in one line                             |  8% high
              ladder 64% wide                      side panel 36% wide
```

Tapping a dot swaps the side panel for its proof: host, how it was read, dates, then each quote in a `--surface` block with the price underlined in cyan.

## Motion

One main animation: the claw drops, grabs the red dot, lowers it to the fair price and turns it gold. Everything else is a short fade. Respect reduced motion.
