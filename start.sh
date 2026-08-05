#!/bin/bash
# Jarvis Hub - Start all services

set -e

echo "🚀 Starting Jarvis Hub services..."

# 1. Start Obsidian Graph API server
echo "📊 Starting Obsidian Graph API server on port 3001..."
cd /home/lobo/projects/jarvis-hud
nohup node server.js > /tmp/jarvis-graph-api.log 2>&1 &
GRAPH_PID=$!
echo "   Graph API PID: $GRAPH_PID"

# 2. Start Jarvis Hub Frontend (Vite dev server)
echo "🌐 Starting Jarvis Hub Frontend on port 5173..."
cd /home/lobo/projects/jarvis-hud
nohup npm run dev > /tmp/jarvis-frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"

# 3. Start Hermes Dashboard (if not already running)
echo "🤖 Checking Hermes Dashboard on port 8000..."
if ! curl -s http://localhost:8000/health > /dev/null 2>&1; then
    echo "   Starting Hermes Dashboard on port 8000..."
    hermes dashboard --port 8000 --host 127.0.0.1 --no-open > /tmp/jarvis-hermes.log 2>&1 &
    HERMES_PID=$!
    echo "   Hermes Dashboard PID: $HERMES_PID"
    sleep 5
else
    echo "   Hermes Dashboard already running"
fi

# Wait a moment for services to start
sleep 3

# Verify services
echo ""
echo "🔍 Verifying services..."
echo -n "   Graph API (3001): "
curl -s http://localhost:3001/api/graph > /dev/null && echo "✅ Running" || echo "❌ Not responding"

echo -n "   Frontend (5173): "
curl -s http://localhost:5173 > /dev/null && echo "✅ Running" || echo "❌ Not responding"

echo -n "   Hermes Dashboard (8000): "
curl -s http://localhost:8000/health > /dev/null && echo "✅ Running" || echo "❌ Not responding"

echo ""
echo "✅ All services started!"
echo ""
echo "📱 Access URLs (via SSH tunnel from Mac):"
echo "   Jarvis Hub:     http://localhost:5173"
echo "   Obsidian Graph: http://localhost:3001/api/graph"
echo "   Hermes Dashboard: http://localhost:8000"
echo ""
echo "📋 To stop all services, run: ./stop.sh"
echo "📋 To restart all services, run: ./restart.sh"

# Save PIDs for stop script
echo "$GRAPH_PID $FRONTEND_PID" > /tmp/jarvis-pids.txt