import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import Post from '../src/components/Post'
import AuthGate from '../src/auth/AuthGate'
import App from '../src/App'
import SocialProvider from '../src/social/SocialProvider'
import { ResumeProvider } from '../src/context/ResumeProvider'

export function render(path) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <SocialProvider>
        <ResumeProvider><App /></ResumeProvider>
      </SocialProvider>
    </MemoryRouter>,
  )
}

export function renderPost(post) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <SocialProvider><Post post={post} /></SocialProvider>
    </MemoryRouter>,
  )
}

export function renderGuest(path) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <AuthGate><strong>Личные данные</strong></AuthGate>
    </MemoryRouter>,
  )
}
