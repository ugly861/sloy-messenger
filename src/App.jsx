import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Discover from './components/Discover'
import { Currency, Weather } from './components/DashboardWidgets'
import Home from './pages/Home'
import { Authors, Bookmarks, Profile, SinglePost } from './pages/Community'
import CreatePost from './pages/CreatePost'
import Settings from './pages/Settings'
import About from './pages/About'
import ResumeCatalog from './pages/ResumeCatalog'
import ResumeDetails from './pages/ResumeDetails'
import ResumeForm from './pages/ResumeForm'
import Vacancies from './pages/Vacancies'
import './App.css'
import './styles/feed.css'
import './styles/pages.css'
import './styles/responsive.css'

export default function App() {
  const { pathname } = useLocation()
  const wide = /^\/(vacancies|resumes|resume|edit-resume|create-resume)(\/|$)/.test(pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = (document.querySelector('main h1')?.textContent || 'Сообщество') + ' — Слой'
  }, [pathname])
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus() }}>К содержанию</a>
    <Header />
    <div className={'layout workspace' + (wide ? ' career' : '')}>
      <main id="main" tabIndex="-1" className={wide ? 'wide' : ''} key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/authors" element={<Authors />} />
          <Route path="/author/:id" element={<Profile />} />
          <Route path="/post/:id" element={<SinglePost />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route path="/create" element={<CreatePost />} />
          <Route path="/edit/:id" element={<CreatePost />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/weather" element={<Weather />} />
          <Route path="/currency" element={<Currency />} />
          <Route path="/resumes" element={<ResumeCatalog />} />
          <Route path="/resume/:id" element={<ResumeDetails />} />
          <Route path="/create-resume" element={<ResumeForm />} />
          <Route path="/edit-resume/:id" element={<ResumeForm />} />
          <Route path="/vacancies" element={<Vacancies />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!wide && <Discover />}
    </div>
  </>
}
