interface SpeakButtonProps {
  label: string
  disabled?: boolean
  onClick: () => void
}

export function SpeakButton({ label, disabled, onClick }: SpeakButtonProps) {
  return (
    <button type="button" className="icon-button speak-button" aria-label={label} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 9.5v5h3.5L13 18.5v-13L8.5 9.5ZM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
      </svg>
    </button>
  )
}
