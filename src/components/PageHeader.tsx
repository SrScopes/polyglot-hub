import { SaveStatus } from './SaveStatus'

interface PageHeaderProps {
  eyebrow: string
  title: string
}

export function PageHeader({ eyebrow, title }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      <SaveStatus />
    </header>
  )
}
