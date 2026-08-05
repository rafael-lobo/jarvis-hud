#!/bin/bash
# Jarvis Hub - Stop all services

set -e

echo "🛑 Stopping Jarvis Hub services..."

# Kill saved PIDs
if [ -f /tmp/jarvis-pids.txt ]; then
    PIDS=$(cat /tmp/jarvis-pids.txt)
    for PID in $PIDS; do
        if kill -0 $PID 2>/dev/null; then
            echo "   Stopping PID $PID..."
            kill $PID 2>/dev/null
        fi
    done
    rm -f /tmp/jarvis-pids.txt
fi

# Also kill by port (fallback)
echo "   Stopping services on ports 3001, 5173..."
lsof -ti:3001,5173 | xargs -r kill -9 2>/dev/null

# Note: We don't stop Hermes dashboard as it might be used by other things
echo ""
echo "✅ Jarvis Hub services stopped"
echo "ℹ️  Hermes Dashboard (port 8000) left running (use 'hermes dashboard --stop' to stop it)"