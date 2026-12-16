import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useResumes } from '../context/useResumes'

const emptyResume = {
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: '',
    city: '',
    studyFormat: '',
    speciality: '',
    about: '',
    technologies: [],
    mainLanguage: '',
    languages: [],
}

function ResumeForm() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { resumes, addResume, updateResume } = useResumes()
    const existingResume = id ? resumes.find((resume) => resume.id === id) : null
    const isEditing = Boolean(id)
    const [form, setForm] = useState(() => existingResume ? { ...emptyResume, ...existingResume } : emptyResume)
    const [technologies, setTechnologies] = useState(() => (existingResume?.technologies ?? []).join(', '))
    const [languages, setLanguages] = useState(() => (existingResume?.languages ?? []).join(', '))

    if (isEditing && !existingResume) return <Navigate to="/resumes" replace />

    function updateField(field, value) {
        setForm((currentForm) => ({ ...currentForm, [field]: value }))
    }

    function handleSubmit(event) {
        event.preventDefault()
        const resume = {
            ...form,
            technologies: [...new Set(technologies.split(',').map((item) => item.trim()).filter(Boolean))],
            languages: [...new Set(languages.split(',').map((item) => item.trim()).filter(Boolean))],
        }

        if (isEditing) {
            updateResume(id, resume)
            navigate(`/resume/${id}`)
            return
        }

        const newId = addResume(resume)
        navigate('/resume/' + newId)
    }

    return (
        <section className="resume-form-page">
            <Link className="back-link" to={isEditing ? `/resume/${id}` : '/resumes'}>← Назад</Link>
            <div className="resume-form-card">
                <div className="page-heading">
                    <h1>{isEditing ? 'Редактировать резюме' : 'Создать резюме'}</h1>
                    <p>Данные сохранятся в этом браузере. Готовое резюме можно распечатать или сохранить в PDF.</p>
                </div>
                <form className="resume-form" onSubmit={handleSubmit}>
                    <fieldset>
                        <legend>Личная информация</legend>
                        <div className="form-grid">
                            <label className="form-field"><span>Имя *</span><input autoComplete="given-name" pattern=".*\S.*" name="firstName" value={form.firstName} onChange={(event) => updateField('firstName', event.target.value)} required /></label>
                            <label className="form-field"><span>Фамилия *</span><input autoComplete="family-name" pattern=".*\S.*" name="lastName" value={form.lastName} onChange={(event) => updateField('lastName', event.target.value)} required /></label>
                            <label className="form-field"><span>Отчество</span><input name="middleName" value={form.middleName} onChange={(event) => updateField('middleName', event.target.value)} /></label>
                            <label className="form-field"><span>Дата рождения</span><input type="date" name="birthDate" value={form.birthDate ?? ''} onChange={(event) => updateField('birthDate', event.target.value)} /></label>
                            <label className="form-field"><span>Email *</span><input type="email" spellCheck="false" autoComplete="email" name="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} required /></label>
                            <label className="form-field"><span>Телефон *</span><input type="tel" pattern=".*[0-9].*" autoComplete="tel" name="phone" value={form.phone} onChange={(event) => updateField('phone', event.target.value)} required /></label>
                        </div>
                    </fieldset>

                    <fieldset>
                        <legend>Профессиональный профиль</legend>
                        <div className="form-grid">
                            <label className="form-field"><span>Специальность *</span><input pattern=".*\S.*" name="speciality" value={form.speciality} onChange={(event) => updateField('speciality', event.target.value)} placeholder="Например, Frontend-разработчик" required /></label>
                            <label className="form-field"><span>Город</span><input autoComplete="address-level2" name="city" value={form.city} onChange={(event) => updateField('city', event.target.value)} placeholder="Москва" /></label>
                            <label className="form-field"><span>Формат обучения</span>
                                <select name="studyFormat" value={form.studyFormat} onChange={(event) => updateField('studyFormat', event.target.value)}>
                                    <option value="">Выбери формат</option>
                                    <option>Очный</option><option>Очно-заочный</option><option>Заочный</option><option>Не учусь сейчас</option>
                                </select>
                            </label>
                            <label className="form-field"><span>Основной язык</span><input name="mainLanguage" value={form.mainLanguage} onChange={(event) => updateField('mainLanguage', event.target.value)} placeholder="Русский" /></label>
                            <label className="form-field form-field-wide"><span>Технологии и навыки</span><input name="technologies" value={technologies} onChange={(event) => setTechnologies(event.target.value)} placeholder="React, Figma, Python" /><small>Перечисли через запятую.</small></label>
                            <label className="form-field form-field-wide"><span>Другие языки</span><input name="languages" value={languages} onChange={(event) => setLanguages(event.target.value)} placeholder="Английский — B2, Немецкий — A1" /><small>Перечисли через запятую.</small></label>
                            <label className="form-field form-field-wide"><span>О себе</span><textarea rows="5" maxLength="800" name="about" value={form.about} onChange={(event) => updateField('about', event.target.value)} placeholder="Расскажи о своём опыте, целях и проектах." /><small>{form.about.length}/800 символов</small></label>
                        </div>
                    </fieldset>

                    <div className="form-actions">
                        <button className="button button-primary" type="submit">{isEditing ? 'Сохранить изменения' : 'Сохранить резюме'} <span aria-hidden="true">↗</span></button>
                        <Link className="cancel-link" to={isEditing ? `/resume/${id}` : '/resumes'}>Отмена</Link>
                    </div>
                </form>
            </div>
        </section>
    )
}

export default ResumeForm
