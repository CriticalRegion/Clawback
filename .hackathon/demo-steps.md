# Backup demo video: Clawback, room `rehearsal`. Record only after the real-CREEM run is green.
# Base URL: NEXT_PUBLIC_BASE_URL was unset in the env when this was written, so the runbook's
# local server http://127.0.0.1:3001 is used. Change the two goto lines below if the base URL differs.
# Payment is CREEM TEST MODE (test card 4111 1111 1111 1111). Evidence is cached and shown as REPLAY.
# The teammate's written offer (win) is posted from outside this file: see the record command in the PR note.
goto http://127.0.0.1:3001/wall/rehearsal
say "If you've kept the same phone plan for years, you're probably paying more than someone who signed up yesterday, for the exact same plan."
wait 1
goto http://127.0.0.1:3001/join?room=rehearsal
say "Judge 1 scans the code, picks DNA Huoleton Plus 5G 400M and types what they pay: 40,99 euros."
click Huoleton Plus 5G 400M
type input[inputmode="decimal"] | 40,99
click Check my plan
wait 3
say "DNA sells the same plan to new customers for 34,99. That is 72 euros over the campaign. Sources are cached, labelled REPLAY with their read time."
wait 2
say "Keep what you need: 60 GB of EU data and no contract. Offers that break it drop out."
click 60 GB EU
click No contract
wait 3
say "Buy the proof pack for 14,40 euros. This is CREEM test mode, with the test card, so no real money moves."
click Buy proof pack
wait 14
say "CREEM's signed payment event unlocks the proof and the message. The judge sends it to DNA."
click Send it to DNA now
wait 2
goto http://127.0.0.1:3001/wall/rehearsal
say "A written offer for the same plan arrives. Code checks it against DNA's own price, and the claw drops: the red dot turns gold. This win is a staged demo offer."
wait 8
say "Judge 2 scans next. Someone on their plan just won, and that win paid for their proof."
goto http://127.0.0.1:3001/join?room=rehearsal
click Huoleton Plus 5G 400M
type input[inputmode="decimal"] | 40,99
click Check my plan
wait 3
say "Redeem the gift: a zero euro checkout, no card."
click Redeem
wait 12
say "The pack opens. Judge 2 sends it too."
click Send it to DNA now
wait 2
goto http://127.0.0.1:3001/wall/rehearsal
say "Proof paid forward: zero becomes one."
wait 3
say "Clawback. Your operator sells your exact plan cheaper. Claw it back."
wait 2
