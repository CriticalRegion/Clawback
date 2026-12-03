11:21 @csanjiv lib/store exports giftFor/emit/savePack/getPack/saveWin/getWin/latestPayForward; getStore().getRoom(roomId,{plan,since}); in-memory only (no Upstash yet), so one Node server per demo
11:38 @abhi CREEM rejects success_url with an IP host (400 'URL must be valid'); use http://localhost:<port>, lib/creem/pack.ts baseUrl() maps 127.0.0.1 -> localhost
12:45 @abhi CREEM test checkout pays headless: y.uno iframe card-form.html input[name=number|expirationDate|cvv] + page input[name=cardHolderName], submit 'Pay €…'; €0 discount checkouts skip the card form
13:41 @csanjiv Deploy prod from the Spark: worktree of origin/main at scratchpad/wt-deploy (already vercel-linked to hackathons15/clawback) -> git checkout --detach origin/main -> npx vercel deploy --prod --yes. A next/font Google-fonts TypeError on the V
13:48 @bhavin Keenable keyless /v1/*/public needs header X-Keenable-Title; live fetch (max_age_hours 0) of dna.fi takes ~5 s, comparison sites ~1.3 s, search ~0.2 s: fetch one URL per call and use what landed
13:48 @bhavin KEENABLE_BASE_URL=http://127.0.0.1:9/v1 rehearses Keenable down (instant REPLAY); http://10.255.255.1/v1 rehearses Keenable slow (REPLAY at 2.8 s); KEENABLE_LIVE_JOIN=0 turns live joins off
14:17 @bhavin Keenable /fetch takes 4-9 s per page (max_age_hours 0); /search with site= is ~0.2-2.5 s and returns snippet+acquired_at, usable as REPLAY price
