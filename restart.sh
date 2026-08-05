#!/bin/bash
# Jarvis Hub - Restart all services

set -e

echo "🔄 Restarting Jarvis Hub services..."

# Stop first
./stop.sh

# Wait a moment
sleep 2

# Start again
./start.sh