import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'
import { feedItems, initialState } from '../src/social/model.js'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
after(() => vite.close())
const { render, renderPost, renderGuest } = await vite.ssrLoadModule('/tests/render.jsx')

const screens = {
  '/': 'Три дня в Доломитах',
  '/?tab=following': 'Здесь будут посты ваших авторов',
  '/?kind=polls': 'Всего голосов',
  '/?q=xyzzy777': 'Публикаций не найдено',
  '/profile': 'Михаил Турченко',
  '/profile?tab=reposts': 'Здесь появятся репосты',
  '/authors': 'Все авторы',
  '/author/u-alina': 'Два оттенка одного озера',
  '/post/alps': 'Свет на первом кадре',
  '/post/unknown': 'Пост недоступен',
  '/bookmarks': 'Сохранённых постов пока нет',
  '/bookmarks?tab=jobs': 'Сохранённых вакансий пока нет',
  '/create': 'Новый пост',
  '/create?poll=1': 'Варианты ответа',
  '/settings': 'Оформление',
  '/weather': 'Загружаем прогноз',
  '/currency': 'Загружаем курсы',
  '/resumes': 'Каталог резюме',
  '/resume/resume-maria': 'Печать / PDF',
  '/edit-resume/resume-maria': 'Редактировать резюме',
  '/create-resume': 'Профессиональный профиль',
  '/vacancies': 'Bright Studio',
  '/about': 'Где хранятся данные',
}

for (const [path, title] of Object.entries(screens)) {
  test('React · ' + path, () => {
    const html = render(path)
    assert.ok(html.includes(title), title)
    assert.equal(html.match(/<h1[ >]/g)?.length, 1)
    assert.doesNotMatch(html, /src="undefined"|Invalid Date|NaN/)
  })
}

test('поиск в ленте исключает нерелевантные записи', () => {
  const html = render('/?q=Доломитах')
  assert.equal(html.match(/<article/g)?.length, 1)
  assert.match(html, /Три дня/)
})

test('в ленте есть быстрые действия для телефона и компьютера', () => {
  const html = render('/')
  const dock = html.match(/<nav class="dock".*?<\/nav>/)?.[0]
  assert.ok(dock)
  for (const route of ['/', '/authors', '/create', '/bookmarks', '/profile']) {
    assert.ok(dock.includes('href="' + route + '"'), route)
  }
  assert.match(html, /href="\/create\?poll=1"/)
  assert.match(html, /aria-label="Добавить фото"/)
  assert.doesNotMatch(render('/create'), /class="composer"/)
})

test('обложка альбома содержит тему, автора, ссылку на пост и смену фото', () => {
  const html = render('/post/alps')
  assert.match(html, /class="gallery cover"/)
  assert.match(html, /class="post-topic"/)
  assert.match(html, /href="\/author\/u-alina"/)
  assert.match(html, /href="\/post\/alps"/)
  assert.match(html, /1 \/ 3/)
  assert.match(html, /aria-label="Следующее фото"/)
  assert.match(html, /aria-label="Сохранить в закладки"/)
})

test('у одиночного фото есть просмотр без стрелок, у опроса нет галереи', () => {
  const single = render('/post/water')
  assert.match(single, /aria-label="Увеличить фото/)
  assert.doesNotMatch(single, /class="photo-controls"/)
  const poll = render('/post/workspace')
  assert.doesNotMatch(poll, /class="gallery/)
  assert.match(poll, /aria-label="Голосование"/)
})

test('длинный заголовок и текст вынесены за пределы фотографии', () => {
  const album = feedItems(initialState(Date.now())).find(post => post.id === 'alps')
  const title = 'Рассказ о путешествии в Альпы, трёх днях в горах и прогулке у озера'
  const html = renderPost({ ...album, title })
  assert.doesNotMatch(html, /class="gallery cover"/)
  assert.ok(html.includes(title))
  assert.match(html, /<h2>.*?<\/h2><p class="post-text">.*?<\/p><div class="gallery">/)
  assert.match(html, /aria-label="Следующее фото"/)
})

test('экраны авторизации и защита страниц после выхода', () => {
  const login = renderGuest('/login')
  assert.match(login, /Вход в Слой/)
  assert.match(login, /Открыть демопрофиль/)
  assert.match(login, /href="\/register"/)
  assert.match(login, /type="password"/)
  const registration = renderGuest('/register')
  assert.match(registration, /Новый аккаунт/)
  assert.match(registration, /Повторите пароль/)
  assert.match(registration, /href="\/login"/)
  for (const path of ['/', '/profile', '/bookmarks', '/resumes', '/settings', '/create']) {
    assert.doesNotMatch(renderGuest(path), /Личные данные/)
  }
})

test('выход виден в своём профиле и настройках, отсутствует в чужом профиле', () => {
  assert.match(render('/profile'), /Выйти/)
  assert.match(render('/settings'), /Выйти/)
  assert.match(render('/settings'), /href="\/register"/)
  assert.doesNotMatch(render('/author/u-alina'), /Выйти/)
})
