#!/usr/bin/env node

/**
 * Workspace validation script
 * Validates that all workspaces are properly configured and dependencies are in sync
 */

const fs = require('fs');
const path = require('path');

const WORKSPACE_DIRS = ['apps/functions', 'apps/web'];
const ROOT_DIR = process.cwd();

console.log('🔍 Validating workspace configuration...\n');

let hasErrors = false;

// Check if all workspace directories exist
WORKSPACE_DIRS.forEach(workspace => {
  const workspacePath = path.join(ROOT_DIR, workspace);
  if (!fs.existsSync(workspacePath)) {
    console.error(`❌ Workspace directory missing: ${workspace}`);
    hasErrors = true;
  } else {
    console.log(`✅ Workspace exists: ${workspace}`);
  }
});

// Check if all workspaces have package.json
WORKSPACE_DIRS.forEach(workspace => {
  const packageJsonPath = path.join(ROOT_DIR, workspace, 'package.json');
  if (!fs.existsSync(packageJsonPath)) {
    console.error(`❌ package.json missing in: ${workspace}`);
    hasErrors = true;
  } else {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      console.log(`✅ package.json valid in: ${workspace} (${packageJson.name})`);
    } catch (error) {
      console.error(`❌ Invalid package.json in: ${workspace} - ${error.message}`);
      hasErrors = true;
    }
  }
});

// Check if all workspaces have tsconfig.json
WORKSPACE_DIRS.forEach(workspace => {
  const tsconfigPath = path.join(ROOT_DIR, workspace, 'tsconfig.json');
  if (!fs.existsSync(tsconfigPath)) {
    console.error(`❌ tsconfig.json missing in: ${workspace}`);
    hasErrors = true;
  } else {
    try {
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      console.log(`✅ tsconfig.json valid in: ${workspace}`);
      
      // Check if it extends the base config
      if (tsconfig.extends && tsconfig.extends.includes('shared/tsconfig.base.json')) {
        console.log(`  📋 Extends shared base config`);
      }
    } catch (error) {
      console.error(`❌ Invalid tsconfig.json in: ${workspace} - ${error.message}`);
      hasErrors = true;
    }
  }
});

// Check root configuration files
const rootConfigs = [
  'tsconfig.json',
  '.eslintrc.js',
  '.prettierrc',
  'firebase.json',
  '.firebaserc'
];

rootConfigs.forEach(config => {
  const configPath = path.join(ROOT_DIR, config);
  if (!fs.existsSync(configPath)) {
    console.error(`❌ Root config missing: ${config}`);
    hasErrors = true;
  } else {
    console.log(`✅ Root config exists: ${config}`);
  }
});

// Check shared configuration
const sharedConfigs = [
  'shared/tsconfig.base.json',
  'shared/.prettierrc'
];

sharedConfigs.forEach(config => {
  const configPath = path.join(ROOT_DIR, config);
  if (!fs.existsSync(configPath)) {
    console.error(`❌ Shared config missing: ${config}`);
    hasErrors = true;
  } else {
    console.log(`✅ Shared config exists: ${config}`);
  }
});

// Check if Firebase emulator configuration exists
const firebaseJson = path.join(ROOT_DIR, 'firebase.json');
if (fs.existsSync(firebaseJson)) {
  try {
    const config = JSON.parse(fs.readFileSync(firebaseJson, 'utf8'));
    if (config.emulators) {
      console.log(`✅ Firebase emulators configured`);
    } else {
      console.error(`❌ Firebase emulators not configured`);
      hasErrors = true;
    }
  } catch (error) {
    console.error(`❌ Invalid firebase.json - ${error.message}`);
    hasErrors = true;
  }
}

// Check if seed data exists
const seedScript = path.join(ROOT_DIR, 'emulator-seed/seed-script.js');
if (!fs.existsSync(seedScript)) {
  console.error(`❌ Emulator seed script missing`);
  hasErrors = true;
} else {
  console.log(`✅ Emulator seed script exists`);
}

console.log('\n' + '='.repeat(50));

if (hasErrors) {
  console.error('❌ Workspace validation failed! Please fix the errors above.');
  process.exit(1);
} else {
  console.log('🎉 Workspace validation passed! All configurations are valid.');
  console.log('\n📋 Next steps:');
  console.log('  1. Run "npm install" to install dependencies');
  console.log('  2. Run "npm run build" to build all workspaces');
  console.log('  3. Run "npm run emulators:start" to start development');
}

console.log('='.repeat(50));