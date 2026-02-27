/**
 * OAuth Configuration Verification Script
 * 
 * Run with: npm run verify-oauth
 * 
 * Verifies:
 * - OAuth2 client initializes without errors
 * - Environment variables are loaded correctly
 * - Client ID and secret are accessible
 * - Redirect URI matches configuration
 */

import { getOAuth2Client, generateAuthUrl, GCP_SCOPES } from '../config/oauth.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from server/.env
dotenv.config({ path: join(__dirname, '../../.env') });

console.log('🔍 OAuth Configuration Verification\n');

// Check environment variables
const requiredEnvVars = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'FRONTEND_URL',
];

let allVarsPresent = true;
console.log('📋 Environment Variables:');
for (const varName of requiredEnvVars) {
  const value = process.env[varName];
  if (value) {
    // Mask sensitive values
    const displayValue = varName.includes('SECRET')
      ? `${value.slice(0, 8)}...${value.slice(-4)}`
      : varName === 'GOOGLE_CLIENT_ID'
      ? `${value.slice(0, 20)}...${value.slice(-10)}`
      : value;
    console.log(`  ✅ ${varName}: ${displayValue}`);
  } else {
    console.log(`  ❌ ${varName}: NOT SET`);
    allVarsPresent = false;
  }
}

if (!allVarsPresent) {
  console.error('\n❌ Missing required environment variables');
  process.exit(1);
}

// Check GCP scopes
console.log('\n🔐 OAuth Scopes:');
GCP_SCOPES.forEach((scope: string) => {
  console.log(`  • ${scope}`);
});

// Test OAuth2 client initialization
try {
  console.log('\n🔧 Testing OAuth2 Client Initialization...');
  const client = getOAuth2Client();
  console.log('  ✅ OAuth2 client created successfully');
  
  // Test auth URL generation
  const testState = 'test-state-verification';
  const authUrl = generateAuthUrl(testState);
  console.log('  ✅ Auth URL generated successfully');
  
  // Parse and verify URL components
  const url = new URL(authUrl);
  console.log('\n🔗 Auth URL Configuration:');
  console.log(`  • Endpoint: ${url.origin}${url.pathname}`);
  console.log(`  • Client ID: ${url.searchParams.get('client_id')?.slice(0, 20)}...`);
  console.log(`  • Redirect URI: ${url.searchParams.get('redirect_uri')}`);
  console.log(`  • Access Type: ${url.searchParams.get('access_type')}`);
  console.log(`  • Prompt: ${url.searchParams.get('prompt')}`);
  console.log(`  • State: ${url.searchParams.get('state') ? 'included' : 'missing'}`);
  
  const scopes = url.searchParams.get('scope')?.split(' ') || [];
  console.log(`  • Scopes (${scopes.length}):`);
  scopes.forEach(scope => console.log(`    - ${scope}`));
  
  // Verify redirect URI matches
  const expectedRedirect = process.env.GOOGLE_REDIRECT_URI;
  const actualRedirect = url.searchParams.get('redirect_uri');
  
  if (actualRedirect === expectedRedirect) {
    console.log('\n✅ Redirect URI matches configuration');
  } else {
    console.error(`\n❌ Redirect URI mismatch!`);
    console.error(`   Expected: ${expectedRedirect}`);
    console.error(`   Actual: ${actualRedirect}`);
    process.exit(1);
  }
  
  console.log('\n✅ All OAuth configuration checks passed!');
  console.log('\n📌 Next Steps:');
  console.log('   1. Ensure the redirect URI is registered in GCP Console');
  console.log('   2. Test the auth flow by visiting the auth endpoint');
  console.log('   3. Verify tokens are stored securely after callback');
  
} catch (error) {
  console.error('\n❌ OAuth2 client initialization failed:');
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
