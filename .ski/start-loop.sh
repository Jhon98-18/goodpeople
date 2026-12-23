#!/usr/bin/env bash
set -e
PWD="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PWD"
mkdir -p "$PWD/.ski"
: >> "$PWD/.ski/events.jsonl"
: >> "$PWD/.ski/commands.jsonl"

SKILL_DIR="$PWD/.cursor/skills/ski"
[ -f "$SKILL_DIR/heartbeat.py" ] || SKILL_DIR="$HOME/.agents/skills/ski"
[ -f "$SKILL_DIR/heartbeat.py" ] || SKILL_DIR="$HOME/.claude/skills/ski"
echo "SKILL_DIR=$SKILL_DIR"

PY=python3
"$PY" -c "" >/dev/null 2>&1 || PY=python
echo "PY=$PY"

ANCHOR_PID="$$"
[ -r "/proc/$$/winpid" ] && ANCHOR_PID="$(cat /proc/$$/winpid)"
echo "ANCHOR_PID=$ANCHOR_PID"

"$PY" "$SKILL_DIR/heartbeat.py" "$HOME/.ski/agents.sock" "$PWD" "$ANCHOR_PID" &
echo "heartbeat_pid=$!"

printf '%s\n' '{"command":"tts.speak","text":"Connected. What do you need?"}' >> "$PWD/.ski/commands.jsonl"
echo "hello_sent"

tail -f "$PWD/.ski/events.jsonl" | grep --line-buffered -E '"event": *"(utterance\.final|meeting\.join_request|agentcall\.leave|screen\.(captured|capture_failed)|summarize|session\.started|tts\.(done|interrupted))"'
