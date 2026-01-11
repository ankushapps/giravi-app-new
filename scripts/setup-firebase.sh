#!/bin/bash

# Giravi Backend API - Firebase Setup Script
# This script helps set up Firebase for local development

echo "🔥 Giravi Backend API - Firebase Setup"
echo "======================================"

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found. Installing..."
    npm install -g firebase-tools
else
    echo "✅ Firebase CLI found"
fi

# Check if user is logged in
echo ""
echo "🔐 Checking Firebase authentication..."
if firebase projects:list &> /dev/null; then
    echo "✅ Firebase CLI authenticated"
else
    echo "❌ Not authenticated. Please login:"
    firebase login
fi

# List available projects
echo ""
echo "📋 Available Firebase projects:"
firebase projects:list

# Check current project
echo ""
echo "🎯 Current project configuration:"
if [ -f ".firebaserc" ]; then
    echo "✅ .firebaserc found"
    cat .firebaserc | grep -A 10 '"projects"'
else
    echo "❌ .firebaserc not found"
fi

echo ""
echo "🚀 Setup Options:"
echo ""
echo "Option 1: Use Firebase Emulators (Recommended for Development)"
echo "  - No Firebase project needed"
echo "  - Run locally with test data"
echo "  - Command: firebase emulators:start"
echo ""
echo "Option 2: Create Firebase Projects"
echo "  - Create projects in Firebase Console:"
echo "    • giravi-dev (development)"
echo "    • giravi-staging (staging)"  
echo "    • giravi-prod (production)"
echo "  - Enable Authentication, Firestore, Storage"
echo "  - Command: firebase use giravi-dev"
echo ""

read -p "Do you want to start Firebase Emulators now? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧪 Starting Firebase Emulators..."
    firebase emulators:start
else
    echo ""
    echo "📚 Next Steps:"
    echo "1. Create Firebase projects in console: https://console.firebase.google.com/"
    echo "2. Enable required services (Auth, Firestore, Storage)"
    echo "3. Set active project: firebase use giravi-dev"
    echo "4. Start emulators: firebase emulators:start"
    echo "5. Deploy functions: firebase deploy --only functions"
    echo ""
    echo "📖 See FIREBASE_SETUP.md for detailed instructions"
fi