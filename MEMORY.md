11:21 @csanjiv lib/store exports giftFor/emit/savePack/getPack/saveWin/getWin/latestPayForward; getStore().getRoom(roomId,{plan,since}); in-memory only (no Upstash yet), so one Node server per demo
11:38 @abhi CREEM rejects success_url with an IP host (400 'URL must be valid'); use http://localhost:<port>, lib/creem/pack.ts baseUrl() maps 127.0.0.1 -> localhost
12:45 @abhi CREEM test checkout pays headless: y.uno iframe card-form.html input[name=number|expirationDate|cvv] + page input[name=cardHolderName], submit 'Pay €…'; €0 discount checkouts skip the card form
