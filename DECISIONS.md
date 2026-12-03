# Decisions (one line each, never re-argue)
# 2026-12-03
10:31 @csanjiv Contracts in contracts/ (types.ts, api.ts, fixtures/) are the source of truth; money in EUR cents; realtime = polling (wall 1 s, phone 2 s), no websockets; every route starts on its fixture; tests use room 'rehearsal', never 'demo'; stay inside your files (contracts/README.md owner table)
10:34 @csanjiv Phone screens (t2-phone-join, t3-phone-pack; app/join, app/p, components/phone) are @csanjiv's; @naman keeps design + wall
