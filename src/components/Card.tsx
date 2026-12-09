import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  /** Muestra el título como etiqueta pequeña en vez de encabezado grande. */
  smallTitle?: boolean
  className?: string
  children: ReactNode
}

export function Card({ title, smallTitle, className = '', children }: CardProps) {
  return (
    <section className={`card ${className}`}>
      {title && <h2 className={smallTitle ? 'eyebrow' : 'card-title'}>{title}</h2>}
      {children}
    </section>
  )
}
