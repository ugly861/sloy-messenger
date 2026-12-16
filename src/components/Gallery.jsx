import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { photo } from '../social/media'

export default function Gallery({ post, priority, children }) {
  const [index, setIndex] = useState(0)
  const dialog = useRef(null)
  const start = useRef(null)
  const count = post.photos.length
  const alt = post.captions?.[index] || post.title || 'Фотография к публикации'

  function move(direction) {
    setIndex(i => (i + direction + count) % count)
  }

  const controls = count > 1 && <div className="photo-controls">
    <span className="counter" aria-live="polite">{index + 1} / {count}</span>
    <button aria-label="Предыдущее фото" onClick={() => move(-1)}><ArrowLeft size={19} /></button>
    <button aria-label="Следующее фото" onClick={() => move(1)}><ArrowRight size={19} /></button>
  </div>

  return <div className={'gallery' + (children ? ' cover' : '')}
    onKeyDown={event => {
      if (event.key === 'ArrowRight') move(1)
      if (event.key === 'ArrowLeft') move(-1)
    }}
    onTouchStart={event => { start.current = event.touches[0] }}
    onTouchEnd={event => {
      if (!start.current) return
      const end = event.changedTouches[0]
      const dx = start.current.clientX - end.clientX
      const dy = start.current.clientY - end.clientY
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx))
      start.current = null
    }}>
    <button className="photo-open" onClick={() => dialog.current.showModal()} aria-label={'Увеличить фото. ' + alt}>
      <img src={photo(post.photos[index])} width="800" height="530" alt={alt} loading={priority ? 'eager' : 'lazy'} />
    </button>
    {children}
    {controls}
    <dialog aria-label="Просмотр фотографий" ref={dialog}>
      <img src={photo(post.photos[index])} width="800" height="530" alt={alt} loading="lazy" />
      {controls}
      <button className="close" aria-label="Закрыть фото" onClick={() => dialog.current.close()}><X size={21} /></button>
    </dialog>
  </div>
}
