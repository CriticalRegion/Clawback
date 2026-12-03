#!/usr/bin/env bash
# Smoke test of a running Clawback: health, plans, join, state. PASS/FAIL per step, exit 1 on any FAIL.
#
#   scripts/smoke-deploy.sh https://<app>.vercel.app
#   SMOKE_NO_KEYS=1 scripts/smoke-deploy.sh http://127.0.0.1:3000   # local server without .env.local
#
# It only touches room "rehearsal" and leaves one participant called "smoke" there (it never resets the room).
# SMOKE_NO_KEYS=1 accepts a health answer whose only failures are keys that are "not set". Not for a deploy.
# Needs curl and node.
set -u

BASE="${1:-}"
case "$BASE" in
  http://*|https://*) BASE="${BASE%/}" ;;
  *) echo "usage: $0 <base url, e.g. https://clawback.vercel.app>" >&2; exit 2 ;;
esac

ROOM=rehearsal
PLAN="FI:dna:huoleton-plus-5g-400m"
BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT
FAILED=0

pass() { echo "PASS  $1: $2"; }
fail() { echo "FAIL  $1: $2"; FAILED=1; }

# request <method> <path> [json body] → sets CODE, writes the answer to BODY_FILE
request() {
  : >"$BODY_FILE"
  if [ $# -ge 3 ]; then
    CODE=$(curl -sS -m 30 -o "$BODY_FILE" -w '%{http_code}' -X "$1" -H 'content-type: application/json' --data "$3" "$BASE$2" 2>/dev/null)
  else
    CODE=$(curl -sS -m 30 -o "$BODY_FILE" -w '%{http_code}' -X "$1" "$BASE$2" 2>/dev/null)
  fi
  CODE="${CODE:-000}"
}

# check <js> [args…]: runs js with `b` = the parsed answer; prints its message; exit status = pass/fail
check() {
  local js="$1"; shift
  node -e '
    const fs = require("fs");
    const [file, js, ...args] = process.argv.slice(1);
    let b;
    try { b = JSON.parse(fs.readFileSync(file, "utf8")); }
    catch { console.log("answer is not JSON: " + fs.readFileSync(file, "utf8").slice(0, 80).replace(/\s+/g, " ")); process.exit(1); }
    const [ok, msg] = new Function("b", "args", js)(b, args);
    console.log(msg);
    process.exit(ok ? 0 : 1);
  ' "$BODY_FILE" "$js" "$@"
}

# 1. health: every sponsor key answers (503 with the failing checks otherwise)
request GET /api/health
if OUT=$(check '
  const bad = (b.checks || []).filter((c) => !c.ok);
  const list = bad.map((c) => `${c.name} (${c.detail})`).join("; ");
  if (b.ok === true) return [true, `ok, ${b.checks.length} checks`];
  if (args[0] === "1" && bad.length && bad.every((c) => / not set$/.test(c.detail))) return [true, `app up, keys not set, accepted by SMOKE_NO_KEYS: ${list}`];
  return [false, list || "ok is not true"];
' "${SMOKE_NO_KEYS:-0}"); then pass health "$OUT"; else fail health "HTTP $CODE, $OUT"; fi

# 2. plans: the evidence cache is deployed and holds the demo plan
request GET /api/plans
if OUT=$(check '
  const plans = b.plans || [];
  return [plans.some((p) => p.planKey === args[0]), `${plans.length} plans, demo plan ${plans.some((p) => p.planKey === args[0]) ? "present" : "MISSING"}`];
' "$PLAN") && [ "$CODE" = 200 ]; then pass plans "$OUT"; else fail plans "HTTP $CODE, $OUT"; fi

# 3. join: the gap is proven for the demo plan
PID_JOINED=""
request POST "/api/rooms/$ROOM/join" "{\"planKey\":\"$PLAN\",\"youPayCents\":4099,\"label\":\"smoke\"}"
if OUT=$(check '
  const p = b.participant;
  if (!p || !p.id) return [false, b.error ? JSON.stringify(b.error) : "no participant in the answer"];
  const g = p.gap || {};
  return [g.proven === true && g.totalGapCents > 0, `${p.id} proven=${g.proven} total gap ${g.totalGapCents} cents`];
') && [ "$CODE" = 200 ]; then pass join "$OUT"; else fail join "HTTP $CODE, $OUT"; fi
PID_JOINED=$(check 'return [true, (b.participant && b.participant.id) || ""]' 2>/dev/null)
case "$PID_JOINED" in p_*) ;; *) PID_JOINED="" ;; esac

# 4. state: the join is still there on later requests (a serverless deploy without Redis loses it)
if [ -z "$PID_JOINED" ]; then
  fail state "skipped: nobody joined"
else
  SEEN=0
  for _ in 1 2 3; do
    request GET "/api/rooms/$ROOM/state"
    if OUT=$(check '
      const n = (b.participants || []).length;
      return [(b.participants || []).some((p) => p.id === args[0]), `${n} participants`];
    ' "$PID_JOINED") && [ "$CODE" = 200 ]; then SEEN=$((SEEN + 1)); fi
  done
  if [ "$SEEN" = 3 ]; then pass state "participant seen in 3 of 3 reads, $OUT"; else fail state "participant seen in $SEEN of 3 reads (last: HTTP $CODE, $OUT)"; fi
fi

if [ "$FAILED" = 0 ]; then echo "SMOKE PASS $BASE"; else echo "SMOKE FAIL $BASE"; fi
exit "$FAILED"
