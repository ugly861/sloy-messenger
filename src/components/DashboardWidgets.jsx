import { useEffect, useState } from 'react'

const initialLocation = {
    name: 'Москва',
    country: 'Россия',
    latitude: 55.7558,
    longitude: 37.6173,
}

const currencyNames = {
    USD: 'Доллар США',
    EUR: 'Евро',
    RUB: 'Российский рубль',
    CNY: 'Китайский юань',
    GBP: 'Фунт стерлингов',
}

const weatherDescriptions = {
    0: ['Ясно', '☀'],
    1: ['Преимущественно ясно', '🌤'],
    2: ['Переменная облачность', '⛅'],
    3: ['Пасмурно', '☁'],
    45: ['Туман', '🌫'],
    48: ['Изморозь', '🌫'],
    51: ['Лёгкая морось', '🌦'],
    53: ['Морось', '🌦'],
    55: ['Сильная морось', '🌧'],
    61: ['Небольшой дождь', '🌦'],
    63: ['Дождь', '🌧'],
    65: ['Сильный дождь', '🌧'],
    71: ['Небольшой снег', '🌨'],
    73: ['Снег', '🌨'],
    75: ['Сильный снег', '❄'],
    80: ['Кратковременный дождь', '🌦'],
    81: ['Ливень', '🌧'],
    82: ['Сильный ливень', '⛈'],
    95: ['Гроза', '⛈'],
    96: ['Гроза с градом', '⛈'],
    99: ['Сильная гроза с градом', '⛈'],
}

function formatNumber(number, maximumFractionDigits = 2) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits }).format(number)
}

async function getJson(url, signal) {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error('Сервис недоступен')
    return response.json()
}

export function Weather() {
    const [city, setCity] = useState('')
    const [query, setQuery] = useState({ city: '' })
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')

    function search(value) {
        setError('')
        setResult(null)
        setQuery({ city: value })
    }

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal
        async function load() {
            let place = initialLocation
            if (query.city) {
                const params = new URLSearchParams({ name: query.city, count: 1, language: 'ru' })
                const data = await getJson('https://geocoding-api.open-meteo.com/v1/search?' + params, signal)
                place = data.results?.[0]
                if (!place) return setError('Город не найден. Проверьте название.')
            }
            const params = new URLSearchParams({
                latitude: place.latitude, longitude: place.longitude, timezone: 'auto',
                current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
            })
            const data = await getJson('https://api.open-meteo.com/v1/forecast?' + params, signal)
            if (!Number.isFinite(data.current?.temperature_2m)) throw new Error()
            if (!signal.aborted) setResult({ ...data.current, place })
        }
        load().catch(() => {
            if (!signal.aborted) setError('Не удалось получить прогноз. Проверьте подключение к интернету.')
        })
        return () => controller.abort()
    }, [query])

    const [label, icon] = weatherDescriptions[result?.weather_code] || ['Погода сейчас', '']
    return <>
        <h1>Погода</h1>
        <section className="panel sheet">
            <form className="city-search" onSubmit={e => { e.preventDefault(); search(city.trim()) }}>
                <input type="search" aria-label="Город" name="city" autoComplete="address-level2" value={city}
                    placeholder="Например, Москва…" onChange={e => setCity(e.target.value)} />
                <button className="button button-primary" disabled={!city.trim()}>Найти</button>
            </form>
            {error ? <><p className="danger" role="alert">{error}</p><button className="text-link" onClick={() => search(query.city)}>Повторить запрос</button></>
                : !result ? <p role="status">Загружаем прогноз…</p> : <>
                    <h2>{[result.place.name, result.place.country].filter(Boolean).join(', ')}</h2>
                    <div className="weather-now"><span aria-hidden="true">{icon}</span>{Math.round(result.temperature_2m)}°</div>
                    <p>{label}. Ощущается как {Math.round(result.apparent_temperature)}°</p>
                    <p>Влажность {result.relative_humidity_2m}% · Ветер {formatNumber(result.wind_speed_10m)} км/ч</p>
                    <a className="text-link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
                </>}
        </section>
    </>
}

const codes = Object.keys(currencyNames)
async function loadRates(signal) {
    try {
        const data = await getJson('https://www.cbr-xml-daily.ru/daily_json.js', signal)
        const rates = { RUB: 1 }
        const changes = {}
        for (const code of codes.filter(c => c !== 'RUB')) {
            const v = data.Valute[code]
            rates[code] = v.Value / v.Nominal
            if (!(rates[code] > 0)) throw new Error()
            changes[code] = (v.Value - v.Previous) / v.Nominal
        }
        return { rates, changes, date: data.Date, source: 'ЦБ РФ' }
    } catch (error) {
        if (signal.aborted) throw error
        const data = await getJson('https://open.er-api.com/v6/latest/USD', signal)
        if (!codes.every(code => data.rates[code] > 0)) throw new Error('Нет курсов', { cause: error })
        return {
            rates: Object.fromEntries(codes.map(code => [code, data.rates.RUB / data.rates[code]])),
            changes: {}, date: data.time_last_update_utc, source: 'ExchangeRate-API',
        }
    }
}

export function Currency() {
    const [data, setData] = useState(null)
    const [error, setError] = useState(false)
    const [refresh, setRefresh] = useState(0)
    const [amount, setAmount] = useState('1')
    const [from, setFrom] = useState('USD')
    const [to, setTo] = useState('RUB')

    useEffect(() => {
        const controller = new AbortController()
        loadRates(controller.signal).then(result => {
            if (!controller.signal.aborted) setData(result)
        }).catch(() => {
            if (!controller.signal.aborted) setError(true)
        })
        return () => controller.abort()
    }, [refresh])

    const options = codes.map(code => <option key={code}>{code}</option>)
    return <>
        <h1>Курсы валют</h1>
        <section className="panel sheet">
            {error ? <p role="alert" className="danger">Не удалось загрузить курсы. Проверьте подключение к интернету.</p> :
                !data ? <p role="status">Загружаем курсы…</p> : <>
                    <div className="rate-list">
                        {codes.filter(c => c !== 'RUB').map(code => <div key={code}>
                            <b>{code}</b><span>{currencyNames[code]}</span>
                            <strong>{formatNumber(data.rates[code])} ₽</strong>
                            {data.changes[code] != null && <small>{data.changes[code] > 0 && '+'}{formatNumber(data.changes[code], 4)} ₽</small>}
                        </div>)}
                    </div>
                    <small>{data.source === 'ЦБ РФ' ? 'ЦБ РФ · Изменение к прошлому курсу' :
                        <a href="https://www.exchangerate-api.com/">ExchangeRate-API</a>} · {new Date(data.date).toLocaleDateString('ru-RU')}</small>
                    <h2>Конвертер валют</h2>
                    <div className="convert">
                        <input type="number" aria-label="Сумма" min="0" step="any" name="amount" value={amount} onChange={e => setAmount(e.target.value)} />
                        <select aria-label="Исходная валюта" value={from} onChange={e => setFrom(e.target.value)}>{options}</select>
                        <output>{amount && Number(amount) >= 0 ? formatNumber(Number(amount) * data.rates[from] / data.rates[to], 4) : '—'}</output>
                        <select aria-label="Целевая валюта" value={to} onChange={e => setTo(e.target.value)}>{options}</select>
                    </div>
                </>}
            <button disabled={!data && !error} className="text-link" onClick={() => {
                setError(false); setData(null); setRefresh(n => n + 1)
            }}>Обновить курсы</button>
        </section>
    </>
}
