import { Link } from 'react-router'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { isNewPerson } from '../../lib/welcomeDraft'
import type { StepProps } from './steps'

const AVAILABLE_COUNTRY = 'México'
/** En el orden en que se van a agregar. */
const UPCOMING_COUNTRIES = ['Argentina', 'Colombia', 'Chile', 'Perú', 'España']

export function CountryStep({ data }: StepProps) {
  return (
    <>
      <p className="hint">Define el español de la app: palabras, ejemplos y formatos.</p>
      <ChoiceGroup
        legend="País"
        hideLegend
        value={AVAILABLE_COUNTRY}
        // Por ahora solo hay un país disponible, que es el que ya trae el perfil.
        onChange={() => {}}
        choices={[
          { value: AVAILABLE_COUNTRY, label: AVAILABLE_COUNTRY },
          ...UPCOMING_COUNTRIES.map((name) => ({ value: name, label: name, detail: 'Próximamente', disabled: true })),
        ]}
      />
      <p className="notice">Todo lo que respondas se guarda solo en este dispositivo. No se envía a ningún servidor.</p>
      {isNewPerson(data) && (
        <div>
          <p className="hint">¿Ya usas la app en otro equipo? Importa tu progreso desde Ajustes.</p>
          <Link to="/settings" className="text-link">
            Ya tengo un respaldo
          </Link>
        </div>
      )}
    </>
  )
}
