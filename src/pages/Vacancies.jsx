import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark } from 'lucide-react'
import { useSocial } from '../social/useSocial'
import { Empty } from '../components/UI'

const vacancies = [
    { id: 1, title: 'Стажёр Frontend-разработчик', company: 'Bright Studio', city: 'Москва', format: 'Гибрид', salary: 'от 60 000 ₽', category: 'Разработка', tags: ['React', 'JavaScript', 'CSS'], description: 'Помогай команде создавать понятные интерфейсы и развивайся рядом с опытными разработчиками.', email: 'jobs@brightstudio.example' },
    { id: 2, title: 'Junior UX/UI-дизайнер', company: 'Forma Digital', city: 'Санкт-Петербург', format: 'Удалённо', salary: 'от 55 000 ₽', category: 'Дизайн', tags: ['Figma', 'Прототипирование', 'UI/UX'], description: 'Участвуй в создании цифровых продуктов: от первых идей и исследований до готовых макетов.', email: 'team@formadigital.example' },
    { id: 3, title: 'Младший Python-разработчик', company: 'Data Garden', city: 'Казань', format: 'Гибрид', salary: 'от 70 000 ₽', category: 'Разработка', tags: ['Python', 'Django', 'SQL'], description: 'Работай над backend-сервисами, изучай архитектуру и участвуй в командных code review.', email: 'career@datagarden.example' },
    { id: 4, title: 'Ассистент маркетолога', company: 'Север', city: 'Москва', format: 'Офис', salary: 'от 45 000 ₽', category: 'Маркетинг', tags: ['Контент', 'Аналитика', 'SMM'], description: 'Помогай команде запускать кампании, анализировать результаты и создавать контент.', email: 'hello@sever.example' },
    { id: 5, title: 'Стажёр-графический дизайнер', company: 'Линия', city: 'Екатеринбург', format: 'Удалённо', salary: 'от 50 000 ₽', category: 'Дизайн', tags: ['Figma', 'Айдентика', 'Графика'], description: 'Создавай визуальные материалы для брендов и помогай поддерживать целостный стиль проектов.', email: 'work@line.example' },
    { id: 6, title: 'Junior аналитик данных', company: 'Точка роста', city: 'Новосибирск', format: 'Гибрид', salary: 'от 65 000 ₽', category: 'Аналитика', tags: ['SQL', 'Excel', 'Python'], description: 'Ищи закономерности в данных, готовь отчёты и помогай команде принимать решения.', email: 'hr@tochkarosta.example' },
]

function Vacancies({ savedOnly = false }) {
    const { jobs, dispatch } = useSocial()
    const [search, setSearch] = useState('')
    const [formatFilter, setFormatFilter] = useState('')
    const filteredVacancies = useMemo(() => vacancies.filter((vacancy) => {
        const haystack = `${vacancy.title} ${vacancy.company} ${vacancy.city} ${vacancy.category} ${vacancy.tags.join(' ')}`
            .toLocaleLowerCase('ru')
        return (!savedOnly || jobs.includes(vacancy.id)) && haystack.includes(search.trim().toLocaleLowerCase('ru')) && (!formatFilter || vacancy.format === formatFilter)
    }), [search, formatFilter, savedOnly, jobs])

    if (savedOnly && !jobs.length) return (
        <Empty title="Сохранённых вакансий пока нет" text="Добавляйте в закладки предложения, которые хотите изучить позже.">
            <Link to="/vacancies" className="text-link">Смотреть вакансии</Link>
        </Empty>
    )
    return (
        <section className="vacancies-page">
            {!savedOnly && <div className="page-heading">
                <h1>Вакансии</h1>
                <p>Стажировки и стартовые позиции для тех, кто готов расти.</p>
            </div>}
            <div className="vacancy-toolbar">
                <label className="form-field">
                    <span>Профессия, компания или город</span>
                    <input type="search" name="search" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Например, дизайнер" />
                </label>
                <label className="form-field">
                    <span>Формат работы</span>
                    <select name="filter" value={formatFilter} onChange={(event) => setFormatFilter(event.target.value)}>
                        <option value="">Любой формат</option><option>Удалённо</option><option>Гибрид</option><option>Офис</option>
                    </select>
                </label>
            </div>
            <div className="results-heading">
                <p>Подходящие вакансии</p>
                <span>{filteredVacancies.length}</span>
            </div>
            {filteredVacancies.length > 0 ? (
                <div className={savedOnly ? 'vacancy-list' : 'vacancy-list job-grid'}>
                    {filteredVacancies.map((vacancy) => (
                        <article className="vacancy-card" key={vacancy.id}>
                            <div className="vacancy-card-heading">
                                <div className="company-mark">{vacancy.company.charAt(0)}</div>
                                <div className="vacancy-title"><h3>{vacancy.title}</h3><p>{vacancy.company} <span>·</span> {vacancy.city}</p></div>
                                <span className="work-format">{vacancy.format}</span>
                                <button className="icon save" aria-label={jobs.includes(vacancy.id) ? 'Убрать вакансию из закладок' : 'Сохранить вакансию'}
                                    aria-pressed={jobs.includes(vacancy.id)}
                                    onClick={() => dispatch({ type: 'job', id: vacancy.id }, jobs.includes(vacancy.id) ? 'Удалено из закладок' : 'Вакансия в закладках')}>
                                    <Bookmark />
                                </button>
                            </div>
                            <p className="vacancy-description">{vacancy.description}</p>
                            <div className="vacancy-card-bottom">
                                <div className="skill-list">{vacancy.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                                <div className="vacancy-action"><strong>{vacancy.salary}</strong><a className="button button-primary" href={`mailto:${vacancy.email}?subject=${encodeURIComponent(`Отклик на вакансию: ${vacancy.title}`)}`}>Откликнуться <span aria-hidden="true">↗</span></a></div>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="empty-panel">
                    <span className="empty-icon">⌕</span>
                    <h3>Вакансий не найдено</h3>
                    <p>Измените запрос или выберите другой формат работы.</p>
                    <button className="button button-secondary" type="button" onClick={() => { setSearch(''); setFormatFilter('') }}>Сбросить фильтры</button>
                </div>
            )}
            <p className="vacancy-note">Это учебные вакансии. Кнопка отклика открывает черновик письма на демонстрационный адрес.</p>
        </section>
    )
}

export default Vacancies
