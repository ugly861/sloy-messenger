import { useContext } from 'react'
import { resumeContext } from './resumeContext'

export function useResumes() {
    const context = useContext(resumeContext)
    if (!context) throw new Error('useResumes должен вызываться внутри ResumeProvider.')
    return context
}
