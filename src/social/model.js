import { authors, me, seedPosts } from './data.js'

export function initialState(now, user = me) {
  return {
    user, theme: 'light', following: [], actions: {}, posts: [], jobs: [],
    seen: false, startedAt: now,
  }
}

export function readState(raw, now, profile = me) {
  const clean = initialState(now, profile)
  if (!raw) return clean
  const data = JSON.parse(raw)
  // Registered accounts keep their editable profile in one account record.
  if (data && profile.id !== me.id) data.user = profile
  if (!data || !Array.isArray(data.posts) || !Array.isArray(data.following) ||
    !data.actions || !Array.isArray(data.jobs) || data.user?.id !== profile.id ||
    !data.posts.every(p => p && p.authorId === profile.id && typeof p.text === 'string')) {
    throw new Error('Неверный формат данных')
  }
  return { ...clean, ...data }
}

export function feedItems(state) {
  const byId = new Map([...authors, state.user].map(user => [user.id, user]))
  return [...state.posts, ...seedPosts].map(post => {
    const action = state.actions[post.id] ?? {}
    const created = post.created ?? state.startedAt - post.minutes * 60000
    const comments = [
      ...(post.replies ?? []).map(([authorId, text], idx) => ({
        id: idx, text, authorId, created: created + (idx + 1) * 60000,
      })),
      ...(action.comments ?? []),
    ]
    return {
      ...post, created, mine: post.authorId === state.user.id, author: byId.get(post.authorId), action,
      comments: comments.map(c => ({ ...c, author: byId.get(c.authorId) })),
      likes: (post.likes ?? 0) + Number(!!action.liked),
      shares: (post.shares ?? 0) + Number(!!action.reposted),
    }
  })
}

export function filterPosts(posts, params, following) {
  const tab = params.get('tab')
  const topic = params.get('topic')
  const kind = params.get('kind')
  const q = (params.get('q') || '').toLocaleLowerCase('ru').trim().replace(/^[#@]/, '')
  const matches = posts.filter(post => {
    if (topic && post.topic !== topic) return false
    if (tab === 'following' && !following.includes(post.authorId)) return false
    if (kind === 'mine' && !post.mine) return false
    if (kind === 'reposts' && !post.action.reposted) return false
    if (kind === 'photos' && !post.photos?.length) return false
    if (kind === 'polls' && !post.poll) return false
    const content = [post.title, post.text, post.topic, post.author.name, post.author.handle, ...(post.poll ?? [])]
    return !q || content.join(' ').toLocaleLowerCase('ru').includes(q)
  })
  return tab === 'popular' ? matches.sort((a, b) => b.likes - a.likes) : matches
}

function toggle(items, id) {
  return items.includes(id) ? items.filter(item => item !== id) : [id, ...items]
}

export function change(state, event) {
  const { type, id } = event
  switch (type) {
    case 'theme': return { ...state, theme: event.value }
    case 'read': return { ...state, seen: true }
    case 'profile': return { ...state, user: { ...event.user, id: state.user.id } }
    case 'job': return { ...state, jobs: toggle(state.jobs, id) }
    case 'follow': return authors.some(user => user.id === id)
      ? { ...state, following: toggle(state.following, id) } : state
    case 'create': {
      const post = { ...event.post, id, authorId: state.user.id, created: event.now }
      return { ...state, posts: [post, ...state.posts] }
    }
  }
  const own = state.posts.find(p => p.id === id && p.authorId === state.user.id)
  const target = own || seedPosts.find(p => p.id === id)
  if (!target) return state
  const action = state.actions[id] ?? {}
  const patch = fields => ({
    ...state, actions: { ...state.actions, [id]: { ...action, ...fields } },
  })
  switch (type) {
    case 'edit':
      if (!own) return state
      return { ...state, posts: state.posts.map(p => p === own
        ? { ...p, title: event.post.title, text: event.post.text, topic: event.post.topic,
          photos: event.post.photos, edited: true } : p) }
    case 'delete': {
      if (!own) return state
      const actions = { ...state.actions }
      delete actions[id]
      return { ...state, actions, posts: state.posts.filter(p => p !== own) }
    }
    case 'liked':
    case 'reposted':
    case 'bookmarked':
      return patch({ [type]: !action[type] })
    case 'vote':
      if (!target.poll?.[event.choice]) return state
      return patch({ vote: action.vote === event.choice ? null : event.choice })
    case 'comment': {
      if (!event.text.trim()) return state
      const item = { id: event.commentId, authorId: state.user.id, created: event.now, text: event.text.trim() }
      return patch({ comments: [...(action.comments ?? []), item] })
    }
    case 'remove-comment':
      return patch({ comments: (action.comments ?? []).filter(c => c.id !== event.commentId || c.authorId !== state.user.id) })
    default: return state
  }
}

export function postCount(n) {
  if (n % 100 >= 11 && n % 100 <= 14) return n + ' публикаций'
  if (n % 10 === 1) return n + ' публикация'
  return n + (n % 10 >= 2 && n % 10 <= 4 ? ' публикации' : ' публикаций')
}

export function formatTime(timestamp, now) {
  const diff = Math.floor((now - timestamp) / 60000)
  if (diff < 1) return 'только что'
  if (diff < 60) return diff + ' мин назад'
  if (diff < 1440) return Math.floor(diff / 60) + ' ч назад'
  return new Date(timestamp).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}
