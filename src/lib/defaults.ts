import { FSI_GOALS, SUGGESTED_PHASES } from './plan'
import type { CardLimits, DeviceSettings, LanguageId, LanguagePlan, Profile, StudyPlan } from './types'

// Valores iniciales. Las migraciones también los usan: si cambian, migrations.test.ts avisa.

export const DEFAULT_CARD_LIMITS: CardLimits = { newPerDay: 10, reviewsPerDay: 100 }

export function createDefaultDevice(): DeviceSettings {
  return {
    voices: { en: null, de: null, ru: null, zh: null },
    allowOnlineRecognition: false,
    silenceSeconds: 3,
    lastExportAt: null,
  }
}

export function createDefaultProfile(): Profile {
  return {
    name: null,
    ageRange: null,
    identity: null,
    selfDescription: null,
    pronouns: null,
    address: 'sin-marcas',
    practiceForms: 'ambas',
    purposes: [],
    purposeOther: null,
    profession: null,
    routeMain: null,
    routeSecondary: null,
    country: 'MX',
    variant: 'es-MX',
    setup: 'pendiente',
  }
}

const createLanguagePlan = (language: LanguageId): LanguagePlan => ({
  status: 'activo',
  studiedBefore: null,
  currentLevel: null,
  levelSource: null,
  startDate: null,
  targetDate: null,
  targetLevel: null,
  goalHours: FSI_GOALS[language],
})

export function createDefaultPlan(): StudyPlan {
  return {
    languages: {
      en: createLanguagePlan('en'),
      de: createLanguagePlan('de'),
      ru: createLanguagePlan('ru'),
      zh: createLanguagePlan('zh'),
    },
    weekdayMinutes: [60, 60, 60, 60, 60, 60, 60],
    phases: SUGGESTED_PHASES.map((phase) => ({ ...phase, maintenance: [...phase.maintenance] })),
    activePhaseId: 'fase-1',
  }
}
