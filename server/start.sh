#!/bin/bash
echo "Starting Moonside Server..."

cd "$(dirname "$0")"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "ERROR: Failed to install dependencies"
        exit 1
    fi
fi

# Create data directory if it doesn't exist
mkdir -p data

# Copy .env.example to .env if .env doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating .env file from .env.example..."
    cp .env.example .env
    echo ""
    echo "IMPORTANT: Please edit .env file with your configuration"
    echo "Then run ./start.sh again"
    exit 0
fi

# Start the server
echo ""
echo "========================================"
echo "  Moonside Server"
echo "  IP: 176.32.37.47"
echo "  Port: 1111"
echo "========================================"
echo ""

node src/index.js
