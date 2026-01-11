# Installation Guide

## Quick Start

1. **Navigate to web directory:**
   ```bash
   cd apps/web
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open browser:**
   ```
   http://localhost:3000
   ```

## If Installation Fails

### Option 1: Install Core Dependencies First
```bash
npm install react react-dom
npm install vite @vitejs/plugin-react
npm install typescript @types/react @types/react-dom
npm install tailwindcss postcss autoprefixer
```

### Option 2: Use Yarn Instead
```bash
yarn install
yarn dev
```

### Option 3: Clear Cache and Retry
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

## Dependencies Overview

### Core Dependencies
- `react` - React library
- `react-dom` - React DOM rendering
- `vite` - Build tool
- `typescript` - TypeScript support
- `tailwindcss` - CSS framework

### Authentication (Install Later)
- `firebase` - Firebase SDK
- `react-router-dom` - Routing
- `react-hook-form` - Form handling
- `react-query` - Data fetching
- `lucide-react` - Icons
- `react-hot-toast` - Notifications

## Troubleshooting

### "Module not found" errors
- Make sure you're in the `apps/web` directory
- Run `npm install` to install dependencies

### "Command not found" errors
- Make sure Node.js and npm are installed
- Check Node.js version: `node --version` (should be 18+)

### Port already in use
- Change port in package.json: `"dev": "vite --port 3001"`
- Or kill process using port 3000

## Next Steps

Once the basic app is running:
1. Install Firebase dependencies
2. Configure Firebase authentication
3. Add routing and navigation
4. Implement customer management
5. Add loan management features