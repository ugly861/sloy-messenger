import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResumes } from '../context/useResumes'

function ResumeCatalog() {
    const { resumes } = useResumes()
    const [search, setSearch] = useState('')
    const [specialityFilter, setSpecialityFilter] = useState('')
    const specialities = useMemo(
        () => [...new Set(resumes.map((resume) => resume.speciality).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru')),
        [resumes],
    )
    const filteredResumes = resumes.filter((resume) => {
        const name = [resume.firstName, resume.middleName, resume.lastName].filter(Boolean).join(' ')
        const matchesSearch = `${name} ${resume.city || ''} ${resume.speciality} ${(resume.technologies ?? []).join(' ')}`
            .toLocaleLowerCase('ru')
            .includes(search.trim().toLocaleLowerCase('ru'))
        return matchesSearch && (!specialityFilter || resume.speciality === specialityFilter)
    })

    function resetFilters() {
        setSearch('')
        setSpecialityFilter('')
    }

    return (
        <section className="catalog-page">
            <div className="page-heading page-heading-row">
                <div>
                    <h1>Каталог резюме</h1>
                    <p>Ищите специалистов по имени, городу и навыкам.</p>
                </div>
                <Link className="button button-primary" to="/create-resume">Создать резюме <span aria-hidden="true">↗</span></Link>
            </div>

            <form className="search-panel" onSubmit={(event) => event.preventDefault()}>
                <label className="form-field">
                    <span>Имя, город или навык</span>
                    <input
                        type="search" name="search" autoComplete="off"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Например, Анна или React"
                    />
                </label>
                <label className="form-field">
                    <span>Специальность</span>
                    <select name="filter" value={specialityFilter} onChange={(event) => setSpecialityFilter(event.target.value)}>
                        <option value="">Все специальности</option>
                        {specialities.map((speciality) => <option key={speciality} value={speciality}>{speciality}</option>)}
                    </select>
                </label>

                <button className="search-reset" type="button" onClick={resetFilters}>Сбросить</button>
            </form>

            <div className="results-heading">
                <p>Специалисты</p>
                <span>{filteredResumes.length} резюме</span>
            </div>

            {filteredResumes.length > 0 ? (
                <div className="resume-grid">
                    {filteredResumes.map((resume) => {
                        const fullName = [resume.firstName, resume.middleName, resume.lastName].filter(Boolean).join(' ')
                        return (
                            <article className="resume-card" key={resume.id}>
                                <div className="resume-card-top">
                                    <span className="resume-avatar">{resume.firstName?.charAt(0)?.toUpperCase() ?? '?'}</span>
                                    <span className="resume-speciality">{resume.speciality}</span>
                                </div>
                                <h3>{fullName}</h3>
                                <p className="resume-location">{resume.city || 'Город не указан'}{resume.studyFormat ? ` · ${resume.studyFormat}` : ''}</p>
                                <p className="resume-summary">{resume.about || 'Специалист открыт к новым возможностям.'}</p>
                                <div className="skill-list">
                                    {(resume.technologies ?? []).slice(0, 4).map((technology, index) => <span key={index}>{technology}</span>)}
                                    {(resume.technologies ?? []).length > 4 && <span>+{resume.technologies.length - 4}</span>}
                                    {(resume.technologies ?? []).length === 0 && <span>Навыки не указаны</span>}
                                </div>
                                <Link className="resume-card-link" to={`/resume/${resume.id}`}>Подробнее <span aria-hidden="true">↗</span></Link>
                            </article>
                        )
                    })}
                </div>
            ) : (
                <div className="empty-panel">
                    <span className="empty-icon">⌕</span>
                    <h3>Ничего не нашлось</h3>
                    <p>Попробуйте изменить запрос или сбросить фильтры.</p>
                    <button className="button button-secondary" type="button" onClick={resetFilters}>Сбросить фильтры</button>
                </div>
            )}
        </section>
    )
}

export default ResumeCatalog
