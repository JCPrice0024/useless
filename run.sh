#!/bin/bash
set -e

echo "Terminal™ for Browser®"
echo ""

if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend deps..."
  (cd frontend && npm install)
fi

if [ ! -f "backend/go.sum" ]; then
  echo "Downloading Go deps..."
  (cd backend && go mod tidy)
fi

echo "Starting backend on :7777..."
(cd backend && go run main.go) &
BACKEND_PID=$!

echo "Starting frontend on :5173..."
(cd frontend && npm run dev) &
FRONTEND_PID=$!

sleep 2

echo "Opening browser..."
case "$(uname -s)" in
  Darwin)              open "http://localhost:5173" ;;
  Linux)               xdg-open "http://localhost:5173" ;;
  MINGW*|CYGWIN*|MSYS*) start "http://localhost:5173" ;;
esac

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
