/**
 * Auth Service — Simulates backend JWT auth via localStorage.
 * When connecting a real backend, replace these functions with fetch() calls.
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  city: string;
  createdAt: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
}

const USERS_KEY = 'cleantech_users';
const SESSION_KEY = 'cleantech_session';

function getUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Simple hash for demo (in production, bcrypt on server)
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(36) + '_' + str.length;
}

// Generate a session token (simulates JWT)
function generateToken(userId: string): string {
  return btoa(JSON.stringify({ userId, iat: Date.now(), exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }));
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  token?: string;
  error?: string;
}

export function signup(name: string, email: string, password: string, city: string): AuthResult {
  const users = getUsers();
  const normalizedEmail = email.toLowerCase().trim();

  if (users.find(u => u.email === normalizedEmail)) {
    return { success: false, error: 'An account with this email already exists' };
  }

  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }

  const newUser: StoredUser = {
    id: 'user_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8),
    name: name.trim(),
    email: normalizedEmail,
    city,
    passwordHash: simpleHash(password),
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);

  const token = generateToken(newUser.id);
  const { passwordHash: _, ...safeUser } = newUser;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user: safeUser }));

  return { success: true, user: safeUser, token };
}

export function login(email: string, password: string): AuthResult {
  const users = getUsers();
  const normalizedEmail = email.toLowerCase().trim();
  const user = users.find(u => u.email === normalizedEmail);

  if (!user) {
    return { success: false, error: 'No account found with this email' };
  }

  if (user.passwordHash !== simpleHash(password)) {
    return { success: false, error: 'Incorrect password' };
  }

  const token = generateToken(user.id);
  const { passwordHash: _, ...safeUser } = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user: safeUser }));

  return { success: true, user: safeUser, token };
}

export function getSession(): { user: AuthUser; token: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    // Check token expiry
    const tokenData = JSON.parse(atob(session.token));
    if (tokenData.exp < Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}

export function updateUserCity(city: string) {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const session = JSON.parse(raw);
    session.user.city = city;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    // Also update in users DB
    const users = getUsers();
    const idx = users.findIndex(u => u.id === session.user.id);
    if (idx !== -1) {
      users[idx].city = city;
      saveUsers(users);
    }
  } catch { /* ignore */ }
}
