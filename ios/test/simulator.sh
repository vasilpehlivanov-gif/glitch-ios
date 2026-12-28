#!/bin/bash
# Builds the app for the simulator, lets test.js use it and takes the screenshots it asks for.
set -uo pipefail
cd "$(dirname "$0")/../.."
mkdir -p out/shots
limit() { perl -e 'alarm shift; exec @ARGV' "$@"; } # gives up after so many seconds
step() { echo "$(date +%T) $*" | tee -a out/steps.txt; }
step start
ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
best=[]
for run,l in json.load(sys.stdin)['devices'].items():
    if 'iOS-2' in run and int(run.split('iOS-')[1].split('-')[0]) >= 26:
        v=tuple(int(x) for x in run.split('iOS-')[1].split('-'))
        best+=[(v,'17 Pro' in d['name'] and 'Max' not in d['name'],d['name'],d['udid']) for d in l if d['name'].startswith('iPhone')]
b=sorted(best)[-1]; print(b[3]); print(b[2],b[0],file=sys.stderr)")
echo "simulator $ID"
xcrun simctl boot "$ID"; limit 420 xcrun simctl bootstatus "$ID" -b | tail -1; step booted
xcodebuild -project ios/GLITCH.xcodeproj -scheme GLITCH -configuration Debug -sdk iphonesimulator -destination "id=$ID" -derivedDataPath build-sim build > out/build-simulator.log 2>&1 || { grep -E "error" out/build-simulator.log | head -30; exit 1; }
step built
xcrun simctl install "$ID" build-sim/Build/Products/Debug-iphonesimulator/GLITCH.app
xcrun simctl ui "$ID" appearance dark
xcrun simctl status_bar "$ID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
DATA=$(xcrun simctl get_app_container "$ID" app.glitch.editor data)/Documents
mkdir -p "$DATA/Media" && cp ios/test/*.mp4 ios/test/*.wav "$DATA/Media/" && cp ios/test/page.html "$DATA/"; cp "ios/test/${TEST:-test.js}" "$DATA/test.js"
xcrun simctl io "$ID" recordVideo --codec h264 --force out/start.mov >/dev/null 2>&1 & REC=$!
sleep 3
xcrun simctl launch "$ID" app.glitch.editor
(sleep 22; kill -INT $REC) &
echo "$DATA" > out/data.txt; step launched; END=$(($(date +%s) + ${MINUTES:-14} * 60))
while [ "$(date +%s)" -lt $END ]; do
  if [ -f "$DATA/shot-want" ]; then
    N=$(cat "$DATA/shot-want"); rm -f "$DATA/shot-want"
    limit 25 xcrun simctl io "$ID" screenshot "out/shots/$N.png" >/dev/null 2>&1; touch "$DATA/shot-done"
  fi
  grep -q "^log END" "$DATA/log.txt" 2>/dev/null && break
  sleep 0.15
done
step finished; cp "$DATA/log.txt" out/log.txt 2>/dev/null
limit 25 xcrun simctl io "$ID" screenshot out/shots/99-last.png >/dev/null 2>&1
limit 150 xcrun simctl spawn "$ID" log show --last 12m --predicate 'process == "GLITCH" AND (messageType == error OR messageType == fault OR eventMessage CONTAINS "GLITCH")' --style compact 2>/dev/null | tail -400 > out/system.log
for f in "$(dirname "$DATA")"/tmp/glitch/*GLITCH*.mp4 "$(dirname "$DATA")"/tmp/glitch/*.mp4; do [ -f "$f" ] && [ "$(stat -f%z "$f")" -lt 40000000 ] && cp "$f" out/exported.mp4; done
for f in out/shots/*.png; do sips -Z 1400 -s format jpeg -s formatOptions 82 "$f" --out "${f%.png}.jpg" >/dev/null 2>&1 && rm "$f"; done
xcrun simctl terminate "$ID" app.glitch.editor; sleep 4; limit 25 xcrun simctl io "$ID" screenshot out/icon.png >/dev/null 2>&1
limit 60 xcrun simctl shutdown "$ID"; step end
cat out/log.txt
grep -q "^log END" out/log.txt && ! grep -q "^log NO" out/log.txt
