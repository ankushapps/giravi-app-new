#!/bin/bash

# Giravi Development Setup Script
echo "🚀 Setting up Giravi development environment..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI is not installed. Installing..."
    npm install -g firebase-tools
fi

echo "✅ Prerequisites check passed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build all workspaces
echo "🔨 Building all workspaces..."
npm run build

# Set up Firebase project
echo "🔥 Setting up Firebase project..."
if [ ! -f ".firebaserc" ]; then
    echo "⚠️  No Firebase project configured. Please run 'firebase use --add' to select a project."
else
    echo "✅ Firebase project already configured"
fi

# Start emulators and seed data
echo "🌱 Starting emulators and seeding data..."
npm run emulators:start &
EMULATOR_PID=$!

# Wait for emulators to start
sleep 10

# Seed data
npm run emulators:seed

echo "🎉 Development environment setup complete!"
echo ""
echo "📋 Available commands:"
echo "  npm run dev              - Start all development servers"
echo "  npm run emulators:start  - Start Firebase emulators"
echo "  npm run emulators:seed   - Seed emulator with test data"
echo "  npm run test             - Run all tests"
echo "  npm run lint             - Lint all code"
echo "  npm run format           - Format all code"
echo ""
echo "🔗 Important URLs:"
echo "  Emulator UI: http://localhost:4000"
echo "  API: http://localhost:5001/giravi-dev/us-central1/api"
echo "  Health Check: http://localhost:5001/giravi-dev/us-central1/api/health"
echo ""
echo "👥 Test Accounts:"
echo "  business1@giravi.com / password123 (Tenant 1)"
echo "  business2@giravi.com / password123 (Tenant 2)"
echo "  admin@giravi.com / password123 (Admin)"

# Keep emulators running
wait $EMULATOR_PID