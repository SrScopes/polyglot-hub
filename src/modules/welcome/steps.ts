import type { ComponentType } from 'react'
import type { AppData } from '../../lib/types'
import type { WelcomeAnswers, WelcomeStep } from '../../lib/welcomeDraft'
import { CountryStep } from './CountryStep'
import { ExperienceStep } from './ExperienceStep'
import { LanguagesStep } from './LanguagesStep'
import { MinutesStep } from './MinutesStep'
import { PlanStep } from './PlanStep'
import { ProfileStep } from './ProfileStep'
import { PurposeStep } from './PurposeStep'
import { SummaryStep } from './SummaryStep'

export interface StepProps {
  answers: WelcomeAnswers
  data: AppData
  onChange: (answers: WelcomeAnswers) => void
}

export const STEPS: Record<WelcomeStep, { title: string; Content: ComponentType<StepProps> }> = {
  pais: { title: '¿En qué país estás?', Content: CountryStep },
  perfil: { title: 'Sobre ti', Content: ProfileStep },
  proposito: { title: '¿Para qué quieres aprender?', Content: PurposeStep },
  idiomas: { title: '¿Qué idiomas quieres estudiar?', Content: LanguagesStep },
  experiencia: { title: '¿Lo has estudiado antes?', Content: ExperienceStep },
  minutos: { title: '¿Cuánto tiempo tienes cada día?', Content: MinutesStep },
  plan: { title: 'Tu plan por idioma', Content: PlanStep },
  final: { title: 'Todo está listo', Content: SummaryStep },
}
