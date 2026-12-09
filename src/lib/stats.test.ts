import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  formatMonth,
  formatRelativeDate,
  greetingFor,
  isDateKey,
  monthWeeks,
  startOfWeek,
  toDateKey,
  weekDays,
} from './dates'
import { describeMinutes, formatClock, formatDuration, formatPercent } from './format'
import { calculateStreak, entriesOfWeek, minutesByDay, minutesByLanguage, recentEntries, sumMinutes } from './stats'
import type { LanguageId, StudyEntry } from './types'

let nextId = 0
const entry = (date: string, minutes: number, language: LanguageId = 'en'): StudyEntry => ({
  id: `e${nextId++}`,
  date,
  minutes,
  language,
  activity: 'study',
  source: 'manual',
  material: null,
  createdAt: '2026-01-01T00:00:00.000Z',
})

describe('fechas', () => {
  it('usa el día local aunque en UTC ya sea mañana', () => {
    // 04:30 UTC del día 7 son las 22:30 del día 6 en Ciudad de México.
    expect(toDateKey(new Date('2026-12-07T04:30:00Z'))).toBe('2026-12-06')
  })

  it('cruza meses, años y días bisiestos', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })

  it('la semana empieza en lunes', () => {
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30') // domingo
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07') // lunes
  })

  it('rechaza fechas que no existen', () => {
    expect(isDateKey('2026-02-30')).toBe(false)
    expect(isDateKey('6/12/2026')).toBe(false)
    expect(isDateKey('2026-02-28')).toBe(true)
  })
})

describe('racha', () => {
  const today = '2026-12-06'

  it('es 0 sin registros', () => {
    expect(calculateStreak([], today)).toEqual({ days: 0, minutesToday: 0, securedToday: false })
  })

  it('cuenta hoy en cuanto llega a 10 minutos', () => {
    const entries = [entry('2026-12-05', 10), entry(today, 10)]
    expect(calculateStreak(entries, today)).toMatchObject({ days: 2, securedToday: true })
  })

  it('no se rompe mientras hoy no termine', () => {
    const entries = [entry('2026-12-04', 60), entry('2026-12-05', 60), entry(today, 9)]
    expect(calculateStreak(entries, today)).toEqual({ days: 2, minutesToday: 9, securedToday: false })
  })

  it('se rompe si ayer no hubo 10 minutos', () => {
    const entries = [entry('2026-12-04', 60), entry('2026-12-05', 9)]
    expect(calculateStreak(entries, today).days).toBe(0)
  })

  it('suma varios registros e idiomas del mismo día', () => {
    const entries = [entry(today, 5, 'en'), entry(today, 5, 'de')]
    expect(calculateStreak(entries, today).days).toBe(1)
  })
})

describe('totales', () => {
  it('suma por idioma y limita la semana de lunes a domingo', () => {
    const entries = [entry('2026-11-29', 100), entry('2026-11-30', 20), entry('2026-12-06', 30, 'de'), entry('2026-12-07', 7)]
    expect(minutesByLanguage(entries)).toEqual({ en: 127, de: 30, ru: 0, zh: 0 })
    expect(sumMinutes(entriesOfWeek(entries, '2026-12-03'))).toBe(50)
  })
})

describe('formatos', () => {
  it('muestra duraciones, porcentajes y reloj', () => {
    expect([0, 45, 60, 85].map(formatDuration)).toEqual(['0 min', '45 min', '1 h', '1 h 25 min'])
    expect([0, 0.0001, 0.0555, 0.9997, 1].map(formatPercent)).toEqual(['0 %', '< 0.1 %', '5.5 %', '99 %', '100 %'])
    expect([900_000, 59_001, 500, 0].map(formatClock)).toEqual(['15:00', '01:00', '00:01', '00:00'])
  })
})

describe('calendario', () => {
  it('acomoda el mes de lunes a domingo', () => {
    const weeks = monthWeeks('2026-12')
    expect(weeks).toHaveLength(5)
    expect(weeks[0]).toEqual([null, ...['01', '02', '03', '04', '05', '06'].map((day) => `2026-12-${day}`)])
    expect(weeks.flat().filter(Boolean)).toHaveLength(31)
    expect(monthWeeks('2027-02')).toHaveLength(4) // empieza en lunes y tiene 28 días
    expect(monthWeeks('2026-08')).toHaveLength(6) // empieza en sábado
  })

  it('cambia de mes cruzando el año', () => {
    expect([addMonths('2026-12', 1), addMonths('2026-01', -1)]).toEqual(['2027-01', '2025-12'])
    expect(formatMonth('2026-12')).toBe('Diciembre de 2026')
    expect(weekDays('2026-12-31').at(-1)).toBe('2027-01-03')
  })

  it('suma los minutos de cada día por idioma y los describe', () => {
    const day = minutesByDay([entry('2026-12-06', 5), entry('2026-12-06', 30), entry('2026-12-06', 10, 'de')]).get('2026-12-06')
    expect(day).toEqual({ en: 35, de: 10, ru: 0, zh: 0 })
    expect(day && describeMinutes(day)).toBe('35 min de inglés, 10 min de alemán')
  })

  it('ordena la actividad reciente sin alterar los registros', () => {
    const older = entry('2026-12-01', 1)
    const first = entry('2026-12-06', 2)
    const last = { ...entry('2026-12-06', 3), createdAt: '2026-01-01T00:00:01.000Z' }
    const entries = [first, older, last]
    expect(recentEntries(entries, 2)).toEqual([last, first])
    expect(entries).toEqual([first, older, last])
  })

  it('nombra fechas cercanas y saluda según la hora', () => {
    expect(['2026-12-06', '2026-12-05'].map((date) => formatRelativeDate(date, '2026-12-06'))).toEqual(['Hoy', 'Ayer'])
    const greetings = [4, 5, 12, 19].map((hour) => greetingFor(new Date(2026, 11, 6, hour)))
    expect(greetings).toEqual(['Buenas noches', 'Buenos días', 'Buenas tardes', 'Buenas noches'])
  })
})
