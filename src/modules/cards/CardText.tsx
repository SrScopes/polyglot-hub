import { splitArticle } from '../../lib/cards/german'
import type { CardContent, Gender } from '../../lib/types'

function Article({ gender, children }: { gender: Gender; children: string }) {
  return (
    <span className="article" data-gender={gender}>
      {children}
    </span>
  )
}

/** El texto de una tarjeta. En alemán, el artículo siempre lleva su color: der azul, die rojo, das verde. */
export function CardText({ language, text, gender }: Pick<CardContent, 'language' | 'text' | 'gender'>) {
  const parts = language === 'de' ? splitArticle(text) : null
  return (
    <span lang={language}>
      {parts ? (
        <>
          <Article gender={parts.article}>{parts.written}</Article> {parts.noun}
        </>
      ) : (
        <>
          {text}
          {gender && (
            <>
              {' '}
              (<Article gender={gender}>{gender}</Article>)
            </>
          )}
        </>
      )}
    </span>
  )
}
