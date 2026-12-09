import { WeekdayMinutesFields } from '../../components/WeekdayMinutesFields'
import type { StepProps } from './steps'

export function MinutesStep({ answers, onChange }: StepProps) {
  return <WeekdayMinutesFields answers={answers} onChange={onChange} />
}
