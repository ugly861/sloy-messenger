import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demo, keysFor, login, register, restoreSession, saveProfile, setSession } from '../src/auth/accounts.js'
import { me } from '../src/social/data.js'
import { change, feedItems, filterPosts, initialState, readState } from '../src/social/model.js'

class Storage {
  values = new Map()
  get length() { return this.values.size }
  key(index) { return [...this.values.keys()][index] }
  getItem(key) { return this.values.get(key) ?? null }
  setItem(key, value) { this.values.set(key, String(value)) }
  removeItem(key) { this.values.delete(key) }
}

const form = { name: '  Алексей  ', handle: 'Alex.01', password: 'Test:12345', confirm: 'Test:12345' }

test('регистрация, обновление вкладки, выход и повторный вход', async () => {
  const local = new Storage()
  const tab = new Storage()
  assert.equal(restoreSession(local, tab), null)
  const account = await register(local, form)
  assert.equal(account.handle, 'alex.01')
  assert.equal(account.name, 'Алексей')
  assert.ok(!JSON.stringify([...local.values.values()]).includes(form.password))
  assert.ok(!('hash' in account))
  setSession(tab, account)
  assert.deepEqual(restoreSession(local, tab), account)
  setSession(tab, null)
  assert.equal(restoreSession(local, tab), null)
  assert.deepEqual(await login(local, ' @ALEX.01 ', form.password), account)
  await assert.rejects(login(local, account.handle, 'wrongPassword'), /Неверный логин или пароль/)
  await assert.rejects(login(local, 'unknown', form.password), /Неверный логин или пароль/)
})

test('проверка полей, занятых логинов и регистра букв', async () => {
  const local = new Storage()
  for (const data of [{ name: '  ' }, { handle: 'йцук' }, { handle: 'me @ mail' }, { handle: 'maria.design' },
    { handle: me.handle }, { password: 'tiny', confirm: 'tiny' }, { confirm: 'mismatch' }]) {
    await assert.rejects(register(local, { ...form, ...data }))
  }
  assert.equal(local.length, 0)
  await register(local, form)
  await assert.rejects(register(local, { ...form, handle: '@ALEX.01' }), /занят/)
  assert.equal(local.length, 1)
})

test('старое состояние и исходные ключи принадлежат только демопрофилю', () => {
  const local = new Storage()
  const tab = new Storage()
  assert.deepEqual(keysFor(demo), { social: 'sloy-social-v1', resumes: 'careerboard-resumes', draft: 'sloy-draft' })
  const previous = { ...initialState(123), user: { ...me, name: 'Сохранённое имя' } }
  local.setItem('sloy-social-v1', JSON.stringify(previous))
  setSession(tab, me)
  const restored = restoreSession(local, tab)
  assert.deepEqual(readState(local.getItem(keysFor(restored.id).social), Date.now(), restored), previous)
  setSession(tab, null)
  assert.deepEqual(JSON.parse(local.getItem('sloy-social-v1')), previous)
})

test('данные аккаунтов разделены и выдерживают смену логина', async () => {
  const local = new Storage()
  const tab = new Storage()
  const one = await register(local, form)
  const two = await register(local, { ...form, handle: 'second', name: 'Елена' })
  const records = [...local.values.values()].map(text => JSON.parse(text))
  assert.notDeepEqual(records[0].salt, records[1].salt)
  assert.notDeepEqual(records[0].hash, records[1].hash)
  for (const key of ['social', 'resumes', 'draft']) {
    assert.equal(new Set([one.id, two.id, demo].map(id => keysFor(id)[key])).size, 3)
  }
  setSession(tab, one)
  let state = change(initialState(1, one), { type: 'create', id: 'my-post', now: 2, post: { title: 'Пост', text: 'Текст' } })
  state = change(state, { type: 'comment', id: 'alps', text: 'Отлично!', now: 3, commentId: 'reply' })
  state = change(state, { type: 'bookmarked', id: 'alps' })
  local.setItem(keysFor(one.id).social, JSON.stringify({ ...state, user: undefined }))
  local.setItem(keysFor(one.id).resumes, '["Резюме"]')
  tab.setItem(keysFor(one.id).draft, 'Черновик первого пользователя')
  setSession(tab, null)
  setSession(tab, two)
  const keys = keysFor(restoreSession(local, tab).id)
  assert.deepEqual(readState(local.getItem(keys.social), 123, two), initialState(123, two))
  assert.equal(tab.getItem(keys.draft), null)
  assert.equal(local.getItem(keys.resumes), null)
  assert.throws(() => saveProfile(local, { ...two, handle: one.handle }), /занят/)
  const renamed = { ...one, handle: 'new.login', name: 'Олег' }
  saveProfile(local, renamed)
  await assert.rejects(login(local, one.handle, form.password))
  setSession(tab, await login(local, renamed.handle, form.password))
  const profile = restoreSession(local, tab)
  assert.deepEqual(profile, renamed)
  const ownKeys = keysFor(profile.id)
  const restored = readState(local.getItem(ownKeys.social), 8, profile)
  const posts = feedItems(restored)
  assert.deepEqual(filterPosts(posts, new URLSearchParams('kind=mine'), []).map(post => post.id), ['my-post'])
  assert.deepEqual(posts[0].author, renamed)
  assert.equal(posts.find(post => post.id === 'alps').comments.at(-1).author.name, 'Олег')
  assert.equal(restored.actions.alps.bookmarked, true)
  assert.equal(tab.getItem(ownKeys.draft), 'Черновик первого пользователя')
  assert.equal(local.getItem(ownKeys.resumes), '["Резюме"]')
})

test('ошибка хранилища не создаёт фиктивную запись, устаревший сеанс не открывает профиль', async () => {
  const local = new Storage()
  const tab = new Storage()
  local.setItem = () => { throw new Error('Нет места') }
  await assert.rejects(register(local, form), /Нет места/)
  assert.equal(local.length, 0)
  setSession(tab, { id: 'unknown' })
  assert.equal(restoreSession(local, tab), null)
})

test('новый аккаунт удаляет только свои комментарии и редактирует свои публикации', () => {
  const profile = { id: 'account-a', name: 'Павел', handle: 'pavel' }
  const state = initialState(1, profile)
  const add = change(state, { type: 'comment', id: 'alps', text: 'Текст', now: 4, commentId: 'reply' })
  const removed = change(add, { type: 'remove-comment', id: 'alps', commentId: 'reply' })
  assert.equal(removed.actions.alps.comments.length, 0)
  assert.equal(feedItems(removed)[0].comments.length, feedItems(state)[0].comments.length)
  const posted = change(state, { type: 'create', id: 'p1', now: 3, post: { title: 'Пост', text: 'Текст' } })
  const edited = change(posted, { type: 'edit', id: 'p1', post: { title: 'Новое', text: 'Текст' } })
  assert.equal(edited.posts[0].title, 'Новое')
  assert.equal(edited.posts[0].authorId, profile.id)
  assert.equal(change(edited, { type: 'delete', id: 'p1' }).posts.length, 0)
})
