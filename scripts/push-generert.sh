#!/usr/bin/env bash
# Committer og pusher genererte filer (routes.json, klima.json, kalender.ics) til main.
# Konfliktsikker: genererte filer flettes aldri. Avvises pushen (main endret seg samtidig),
# hentes siste main, og filene lages på nytt fra siste plan før nytt forsøk.
# Bruk: bash scripts/push-generert.sh   (kjøres fra repo-roten, etter node scripts/oppdater.js)
# Miljø (for test): REMOTE (origin), BRANCH (main), OPPDATER (kommando), PAUSE (sekunder, 5), MAX (5).
set -u
REMOTE="${REMOTE:-origin}"; BRANCH="${BRANCH:-main}"; PAUSE="${PAUSE:-5}"; MAX="${MAX:-5}"
OPPDATER="${OPPDATER:-node scripts/oppdater.js}"
FILES=(data/routes.json data/klima.json kalender.ics)
MSG="Oppdater ruter, klima og kalender fra planen"

git config user.name >/dev/null 2>&1 || git config user.name "github-actions[bot]"
git config user.email >/dev/null 2>&1 || git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

git add -- "${FILES[@]}"
if git diff --cached --quiet; then echo "Ingen endringer i genererte filer."; exit 0; fi
git commit -q -m "$MSG"

for i in $(seq 1 "$MAX"); do
  if git push "$REMOTE" "HEAD:$BRANCH"; then echo "Pushet (forsøk $i)."; exit 0; fi
  echo "Push avvist, main endret seg samtidig. Lager filene på nytt fra siste plan (forsøk $i av $MAX) …"
  git rebase --abort 2>/dev/null || true
  [ "$i" -lt "$MAX" ] && sleep $((PAUSE * i))
  git fetch "$REMOTE" "$BRANCH" || continue
  git reset -q --hard "FETCH_HEAD"
  if ! bash -c "$OPPDATER"; then echo "Oppdatering feilet på siste plan."; exit 1; fi
  git add -- "${FILES[@]}"
  if git diff --cached --quiet; then echo "Genererte filer er allerede i takt med main."; exit 0; fi
  git commit -q -m "$MSG"
done
echo "Ga opp etter $MAX forsøk."; exit 1
