import { useState } from 'react'
import { resumeContext } from './resumeContext'
import { keysFor } from '../auth/accounts'
import { useAccount } from '../auth/useAccount'

const sampleResumes = [
    {
        id: 'resume-alex',
        firstName: 'Александр',
        middleName: 'Игоревич',
        lastName: 'Петров',
        email: 'alex.petrov@example.com',
        phone: '+7 900 123-45-67',
        city: 'Москва',
        studyFormat: 'Очный',
        speciality: 'Frontend-разработчик',
        about: 'Создаю быстрые и удобные интерфейсы. Ищу команду, где смогу расти и работать над полезными продуктами.',
        technologies: ['React', 'JavaScript', 'HTML', 'CSS'],
        mainLanguage: 'Русский',
        languages: ['Английский — B2'],
        birthDate: '',
    },
    {
        id: 'resume-maria',
        firstName: 'Мария',
        middleName: 'Андреевна',
        lastName: 'Соколова',
        email: 'maria.sokolova@example.com',
        phone: '+7 901 234-56-78',
        city: 'Санкт-Петербург',
        studyFormat: 'Очно-заочный',
        speciality: 'UX/UI-дизайнер',
        about: 'Проектирую понятные цифровые продукты: от исследований и прототипов до готового визуального языка.',
        technologies: ['Figma', 'Прототипирование', 'Исследования'],
        mainLanguage: 'Русский',
        languages: ['Английский — B2'],
        birthDate: '',
    },
    {
        id: 'resume-dmitry',
        firstName: 'Дмитрий',
        middleName: '',
        lastName: 'Орлов',
        email: 'd.orlov@example.com',
        phone: '+7 902 345-67-89',
        city: 'Казань',
        studyFormat: 'Заочный',
        speciality: 'Python-разработчик',
        about: 'Изучаю backend-разработку и базы данных. Хочу применить знания в реальных задачах.',
        technologies: ['Python', 'Django', 'PostgreSQL', 'Git'],
        mainLanguage: 'Русский',
        languages: ['Английский — B1'],
        birthDate: '',
    },
]

function readResumes(storageKey) {
    if (typeof window === "undefined") return sampleResumes
    try {
        const savedResumes = window.localStorage.getItem(storageKey)
        if (!savedResumes) return sampleResumes

        const parsedResumes = JSON.parse(savedResumes)
        if (Array.isArray(parsedResumes)) return parsedResumes

        console.error('Сохранённые резюме имеют неверный формат.')
    } catch (error) {
        console.error('Не удалось загрузить сохранённые резюме.', error)
    }

    return sampleResumes
}

export function ResumeProvider({ children }) {
    const { profile } = useAccount()
    const storageKey = keysFor(profile.id).resumes
    const [resumes, setResumes] = useState(() => readResumes(storageKey))
    const [warning, setWarning] = useState(false)

    function save(next) {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(next))
            setWarning(false)
        } catch {
            setWarning(true)
        }
        setResumes(next)
    }

    function addResume(resume) {
        const id = crypto.randomUUID()
        save([{ ...resume, id }, ...resumes])
        return id
    }

    function updateResume(id, updatedResume) {
        save(resumes.map(resume => resume.id === id ? { ...updatedResume, id } : resume))
    }

    function deleteResume(id) {
        save(resumes.filter(resume => resume.id !== id))
    }

    return (
        <resumeContext.Provider value={{ resumes, addResume, updateResume, deleteResume }}>
            {warning && <p role="alert" className="warning">Резюме не удалось сохранить в браузере. Освободите место для данных сайта.</p>}
            {children}
        </resumeContext.Provider>
    )
}
