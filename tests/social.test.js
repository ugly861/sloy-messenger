import assert from 'node:assert/strict'
import { test } from 'node:test'
import { change, initialState, feedItems, filterPosts, readState, formatTime, postCount } from '../src/social/model.js'
import { authors, topics } from '../src/social/data.js'

const now = Date.UTC(2026, 8, 24, 10)
const empty = initialState(now)
const feed = state => feedItems(state)
const find = (state, query) => filterPosts(feed(state), new URLSearchParams(query), state.following)
const sample = { title: 'Пробный проект', text: 'Тест с опросом', topic: 'Дизайн', poll: ['А', 'Б'], photos: ['x.jpg'] }
const posted = change(empty, { type: 'create', id: 'my-post', post: sample, now })

test('у публикаций и комментариев есть автор, тема и время', () => {
  for (const post of feed(empty)) {
    assert.ok(authors.includes(post.author))
    assert.ok(topics.includes(post.topic))
    assert.ok(post.created < now)
    assert.ok(post.comments.every(c => c.author && c.created > post.created && c.created <= now))
  }
})

test('поиск по теме, автору, логину, заголовку и тексту', () => {
  for (const q of ['путешествия', 'ВЕТРОВА', '@alina.film', 'доломитах', '  целая долина  ']) {
    assert.equal(find(empty, { q })[0].id, 'alps')
  }
  assert.equal(find(empty, { topic: 'Карьера', q: 'реакт' }).length, 0)
  assert.equal(find(empty, { q: 'отсутствующий автор' }).length, 0)
})

test('подписки фильтруют ленту, повторное действие отменяет подписку', () => {
  const follow = { type: 'follow', id: 'u-alina' }
  const state = change(empty, follow)
  assert.deepEqual(find(state, { tab: 'following', kind: 'photos' }).map(p => p.id), ['alps', 'water'])
  assert.deepEqual(find(change(state, follow), { tab: 'following' }), [])
  assert.equal(change(empty, { type: 'follow', id: 'current-user' }), empty)
})

test('сортировка по лайкам не меняет исходный порядок ленты', () => {
  const all = feed(empty)
  const sorted = filterPosts(all, new URLSearchParams('tab=popular'), [])
  assert.ok(sorted.every((p, i) => i === 0 || p.likes <= sorted[i - 1].likes))
  assert.equal(all[0].id, 'alps')
})

test('лайки, репосты, закладки и вакансии не дублируются', () => {
  let state = empty
  for (const type of ['liked', 'reposted', 'bookmarked']) state = change(state, { type, id: 'alps' })
  assert.equal(feed(state)[0].likes, 129)
  assert.equal(feed(state)[0].shares, 13)
  assert.equal(find(state, { kind: 'reposts' }).length, 1)
  assert.equal(feed(state)[0].action.bookmarked, true)
  for (const type of ['liked', 'reposted', 'bookmarked']) state = change(state, { type, id: 'alps' })
  assert.equal(feed(state)[0].likes, 128)
  assert.equal(find(state, { kind: 'reposts' }).length, 0)
  const event = { type: 'job', id: 2 }
  assert.deepEqual(change(state, event).jobs, [2])
  assert.deepEqual(change(change(state, event), event).jobs, [])
})

test('доступно изменение и удаление только своих постов', () => {
  assert.equal(change(posted, { type: 'delete', id: 'alps' }), posted)
  assert.equal(change(posted, { type: 'edit', id: 'alps', post: sample }), posted)
  const changed = change(posted, { type: 'edit', id: 'my-post', post: { ...sample, title: 'Результаты', authorId: 'u-alina' } })
  const mine = find(changed, { kind: 'mine' })
  assert.equal(mine.length, 1)
  assert.equal(mine[0].title, 'Результаты')
  assert.deepEqual(mine[0].photos, sample.photos)
  const liked = change(changed, { type: 'liked', id: 'my-post' })
  const removed = change(liked, { type: 'delete', id: 'my-post' })
  assert.equal(removed.actions['my-post'], undefined)
  assert.deepEqual(feed(removed), feed(empty))
})

test('один голос в опросе можно поменять и отменить', () => {
  const vote = { type: 'vote', id: 'my-post', choice: 0 }
  let state = change(posted, vote)
  assert.equal(find(state, { kind: 'polls' })[0].action.vote, 0)
  state = change(state, { ...vote, choice: 1 })
  assert.equal(feed(state)[0].action.vote, 1)
  assert.equal(change(state, { ...vote, choice: 2 }), state)
  assert.equal(feed(change(state, { ...vote, choice: 1 }))[0].action.vote, null)
})

test('комментарии сохраняются и удаляются с проверкой авторства', () => {
  const add = { type: 'comment', id: 'alps', commentId: 'abc', text: ' Красиво! ', now }
  assert.equal(change(empty, { ...add, text: '  ' }), empty)
  const state = change(empty, add)
  const read = readState(JSON.stringify(state), now + 30000)
  assert.equal(feed(read)[0].comments.at(-1).text, 'Красиво!')
  const remove = { type: 'remove-comment', id: 'alps', commentId: 'abc' }
  assert.equal(feed(change(read, { ...remove, commentId: 0 }))[0].comments.length, 6)
  assert.deepEqual(feed(change(read, remove))[0].comments, feed(empty)[0].comments)
})

test('профиль обновляется в уже созданных постах и комментариях', () => {
  const state = change(posted, { type: 'comment', id: 'my-post', commentId: '123', text: 'Тест', now })
  const changed = change(state, { type: 'profile', user: { ...state.user, name: 'Тестовый автор', handle: 'new.name' } })
  const result = find(changed, { q: '@new.name' })[0]
  assert.equal(result.author.name, 'Тестовый автор')
  assert.equal(result.comments[0].author.name, result.author.name)
})

test('сохранённое состояние можно открыть заново, повреждённое обнаруживается', () => {
  const state = change(posted, { type: 'theme', value: 'dark' })
  assert.deepEqual(readState(JSON.stringify(state), now + 10), state)
  assert.deepEqual(readState(null, now), empty)
  assert.throws(() => readState('{"posts":"invalid"}', now))
  assert.throws(() => readState('invalid', now))
})

test('время и подписи учитывают русскую локаль', () => {
  assert.equal(formatTime(now, now), 'только что')
  assert.equal(formatTime(now - 3600000, now), '1 ч назад')
  assert.equal(postCount(21), '21 публикация')
  assert.equal(postCount(22), '22 публикации')
  assert.equal(postCount(12), '12 публикаций')
})
