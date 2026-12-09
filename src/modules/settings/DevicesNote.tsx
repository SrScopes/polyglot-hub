import { describeLastExport } from '../../lib/backup'
import { useToday } from '../../lib/hooks'

export function DevicesNote({ lastExportAt }: { lastExportAt: string | null }) {
  return (
    <>
      <p>
        <strong>Opción extra: usar la app en varios dispositivos</strong>
      </p>
      <p className="hint">
        Tu progreso se guarda solo en este dispositivo. Para continuar en otro (por ejemplo, del PC al celular), exporta
        un archivo aquí e impórtalo allá. Tendrás que hacerlo cada vez que cambies de dispositivo.
      </p>
      <p className="hint">
        En celular y en PC la app se ve y se usa distinto, porque cada pantalla tiene su propia forma de mostrar las
        cosas. Tu nombre, tus ajustes y tu avance son los mismos.
      </p>
      <p>{describeLastExport(lastExportAt, useToday())}</p>
    </>
  )
}
