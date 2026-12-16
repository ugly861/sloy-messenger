import { authors, me } from '../social/data.js'

const accountsPrefix = 'sloy-account-v1:'
const sessionKey = 'sloy-session-v1'
const loginError = 'Неверный логин или пароль.'
export const demo = me.id

export function keysFor(id) {
  const suffix = id === demo ? '' : ':' + id
  return {
    social: 'sloy-social-v1' + suffix,
    resumes: 'careerboard-resumes' + suffix,
    draft: 'sloy-draft' + suffix,
  }
}

export class AccountError extends Error {}

export function accountErrorText(error) {
  if (error instanceof AccountError) return error.message
  return 'Не удалось сохранить данные. Разрешите браузеру хранить данные сайта и проверьте свободное место.'
}

export function normalizeHandle(handle) {
  return handle.trim().replace(/^@/, '').toLowerCase()
}

export function validateProfile(name, handle) {
  if (!name.trim() || name.trim().length > 40) throw new AccountError('Введите имя длиной до 40 символов.')
  if (!/^[a-z0-9_.-]{2,30}$/.test(handle)) {
    throw new AccountError('Логин должен содержать от 2 до 30 символов. Подойдут латинские буквы, цифры, точка, дефис и подчёркивание.')
  }
}

function findAccount(storage, handle) {
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key?.startsWith(accountsPrefix)) continue
    const account = JSON.parse(storage.getItem(key))
    if (account?.profile?.handle === handle && key === accountsPrefix + account.profile.id) return account
  }
  return null
}

function checkAvailable(storage, handle, id) {
  const other = findAccount(storage, handle)
  let demoHandle = me.handle
  if (id !== demo) {
    const saved = storage.getItem(keysFor(demo).social)
    if (saved) {
      try { demoHandle = normalizeHandle(JSON.parse(saved).user.handle) }
      catch { /* The original demo can still be opened in temporary mode. */ }
    }
  }
  const taken = authors.some(author => author.handle === handle) || (other && other.profile.id !== id)
  if (taken || (id !== demo && handle === demoHandle)) {
    throw new AccountError('Этот логин уже занят. Выберите другой.')
  }
}

function webCrypto() {
  if (!globalThis.crypto?.subtle) {
    throw new AccountError('Браузер не поддерживает вход на этой странице. Откройте сайт через localhost или HTTPS.')
  }
  return globalThis.crypto
}

async function hashPassword(password, salt) {
  const { subtle } = webCrypto()
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(salt), iterations: 600000,
  }, key, 256)
  return Array.from(new Uint8Array(bits))
}

export async function register(storage, form) {
  const name = form.name.trim()
  const handle = normalizeHandle(form.handle)
  validateProfile(name, handle)
  if (form.password.length < 8 || form.password.length > 128 || !form.password.trim()) {
    throw new AccountError('Введите пароль от 8 до 128 символов.')
  }
  if (form.password !== form.confirm) throw new AccountError('Пароли не совпадают.')
  checkAvailable(storage, handle)
  const crypto = webCrypto()
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
  const hash = await hashPassword(form.password, salt)
  // Recheck after the asynchronous password calculation in case another tab registered.
  checkAvailable(storage, handle)
  const profile = { id: crypto.randomUUID(), name, handle, avatar: '', bio: '' }
  storage.setItem(accountsPrefix + profile.id, JSON.stringify({ profile, salt, hash }))
  return profile
}

export async function login(storage, handle, password) {
  const record = findAccount(storage, normalizeHandle(handle))
  if (!record) throw new AccountError(loginError)
  const candidate = await hashPassword(password, record.salt)
  if (record.hash.length !== candidate.length || candidate.some((value, i) => value !== record.hash[i])) {
    throw new AccountError(loginError)
  }
  return record.profile
}

export function saveProfile(storage, profile) {
  validateProfile(profile.name, profile.handle)
  checkAvailable(storage, profile.handle, profile.id)
  if (profile.id === demo) return
  const key = accountsPrefix + profile.id
  const record = JSON.parse(storage.getItem(key))
  if (record?.profile?.id !== profile.id) throw new AccountError('Аккаунт не найден. Войдите заново.')
  storage.setItem(key, JSON.stringify({ ...record, profile }))
}

export function restoreSession(storage, tab) {
  const id = tab.getItem(sessionKey)
  if (!id) return null
  if (id === demo) return me
  const record = JSON.parse(storage.getItem(accountsPrefix + id))
  return record?.profile?.id === id ? record.profile : null
}

export function setSession(tab, profile) {
  if (profile) tab.setItem(sessionKey, profile.id)
  else tab.removeItem(sessionKey)
}
