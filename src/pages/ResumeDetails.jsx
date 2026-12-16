import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useResumes } from '../context/useResumes'

function ResumeDetails() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { resumes, deleteResume } = useResumes()
    const resume = resumes.find((item) => item.id === id)

    if (!resume) return <Navigate to="/resumes" replace />

    const fullName = [resume.firstName, resume.middleName, resume.lastName].filter(Boolean).join(' ')

    function handleDelete() {
        if (!window.confirm(`Удалить резюме ${fullName}?`)) return
        deleteResume(resume.id)
        navigate('/resumes')
    }

    return (
        <section className="resume-detail-page">
            <Link className="back-link" to="/resumes">← Каталог резюме</Link>
            <article className="resume-detail-card">
                <header className="resume-detail-header">
                    <span className="resume-avatar resume-avatar-large">{resume.firstName?.charAt(0)?.toUpperCase() ?? '?'}</span>
                    <div>
                        <h1>{fullName}</h1>
                        <p className="detail-speciality">{resume.speciality}</p>
                    </div>
                </header>

                <div className="resume-detail-layout">
                    <div className="resume-main-column">
                        {resume.about && (
                            <section className="detail-section">
                                <h3>О себе</h3>
                                <p>{resume.about}</p>
                            </section>
                        )}
                        <section className="detail-section">
                            <h3>Технологии и навыки</h3>
                            {(resume.technologies ?? []).length > 0
                                ? <div className="skill-list skill-list-detail">{resume.technologies.map((technology, index) => <span key={index}>{technology}</span>)}</div>
                                : <p>Навыки пока не указаны.</p>}
                        </section>
                        <section className="detail-section">
                            <h3>Языки</h3>
                            <p><strong>Основной язык:</strong> {resume.mainLanguage || 'Не указан'}</p>
                            {(resume.languages ?? []).length > 0 && <p><strong>Другие языки:</strong> {resume.languages.join(', ')}</p>}
                        </section>
                    </div>

                    <aside className="resume-contact-card">
                        <h3>Контакты и информация</h3>
                        <dl>
                            <div><dt>Email</dt><dd><a href={`mailto:${resume.email}`}>{resume.email}</a></dd></div>
                            <div><dt>Телефон</dt><dd><a href={`tel:${(resume.phone || '').replace(/[^\d+]/g, '')}`}>{resume.phone}</a></dd></div>
                            <div><dt>Город</dt><dd>{resume.city || 'Не указан'}</dd></div>
                            <div><dt>Формат обучения</dt><dd>{resume.studyFormat || 'Не указан'}</dd></div>
                            {resume.birthDate && <div><dt>Дата рождения</dt><dd>{new Date(`${resume.birthDate}T12:00:00`).toLocaleDateString('ru-RU')}</dd></div>}
                        </dl>
                        <a className="button button-primary contact-button" href={`mailto:${resume.email}?subject=${encodeURIComponent(`Предложение по вакансии: ${resume.speciality}`)}`}>Связаться <span aria-hidden="true">↗</span></a>
                    </aside>
                </div>

                <div className="detail-actions">
                    <button className="button button-primary" type="button" onClick={() => window.print()}>Печать / PDF</button>
                    <Link className="button button-secondary" to={`/edit-resume/${resume.id}`}>Редактировать резюме</Link>
                    <button className="button button-danger" type="button" onClick={handleDelete}>Удалить</button>
                </div>
            </article>
        </section>
    )
}

export default ResumeDetails
