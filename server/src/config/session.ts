import session from 'express-session';
import createFileStore from 'session-file-store';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

// Create FileStore class bound to express-session
const FileStore = createFileStore(session);

/**
 * Creates and returns the session middleware with conditional file-based storage
 * FileStore is used in production for session persistence across restarts
 * MemoryStore (default) is used in development for simplicity
 */
export function createSessionMiddleware() {
  const NODE_ENV = process.env.NODE_ENV || 'development';
  const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-secret-change-in-production';
  const SESSION_PATH = process.env.SESSION_PATH || './sessions';
  
  const isProduction = NODE_ENV === 'production';
  
  // Configure store based on environment
  let store: session.Store | undefined;
  
  if (isProduction) {
    // Create sessions directory if it doesn't exist
    try {
      mkdirSync(SESSION_PATH, { recursive: true });
    } catch (err) {
      console.warn(`Warning: Could not create sessions directory at ${SESSION_PATH}:`, err);
    }
    
    // Use FileStore in production for persistence
    store = new FileStore({
      path: SESSION_PATH,
      ttl: 86400, // 24 hours in seconds
      secret: SESSION_SECRET, // Encrypts session files
      reapInterval: 3600, // Cleanup expired sessions every hour
    });
    
    console.log(`📁 Session store: FileStore at ${SESSION_PATH}`);
  } else {
    console.log('🧠 Session store: MemoryStore (development)');
  }
  
  return session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store,
    name: 'gcpdash.sid', // Custom session cookie name
    cookie: {
      secure: isProduction, // HTTPS only in production
      httpOnly: true, // Prevent JavaScript access
      sameSite: 'lax', // CSRF protection while allowing OAuth callback
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  });
}
