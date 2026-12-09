// Catálogo de rutas de estudio: qué contenido le toca a cada persona según su profesión o propósito.
// Son solo datos. No confundir con las rutas de navegación, que están en App.tsx.

export const ROUTE_IDS = [
  'ingenieria-construccion',
  'salud',
  'negocios',
  'derecho-gobierno',
  'tecnologia',
  'educacion',
  'ciencias',
  'turismo-gastronomia',
  'arte-comunicacion',
  'sociales-humanidades',
  'viajes',
  'cultura',
  'estudios',
  'general',
] as const
export type RouteId = (typeof ROUTE_IDS)[number]

/** Ruta de una escena; null = contenido general, que sirve a todas las personas. */
export type SceneRoute = Exclude<RouteId, 'general'> | null

export const ROUTE_NAMES: Record<RouteId, string> = {
  'ingenieria-construccion': 'Ingeniería y construcción',
  salud: 'Salud',
  negocios: 'Negocios, administración y contabilidad',
  'derecho-gobierno': 'Derecho y gobierno',
  tecnologia: 'Tecnología e informática',
  educacion: 'Educación',
  ciencias: 'Ciencias',
  'turismo-gastronomia': 'Turismo y gastronomía',
  'arte-comunicacion': 'Arte, diseño y comunicación',
  'sociales-humanidades': 'Ciencias sociales y humanidades',
  viajes: 'Viajes y vida en otro país',
  cultura: 'Cultura y entretenimiento',
  estudios: 'Estudios y posgrado',
  general: 'General',
}

export interface Profession {
  /** Número del Anexo B de la especificación. Es lo que se guarda en el perfil: no se reutiliza ni se cambia. */
  id: number
  name: string
  route: RouteId
}

export interface ProfessionArea {
  name: string
  professions: Profession[]
}

export const PROFESSION_AREAS: ProfessionArea[] = [
  {
    name: 'Administración y negocios',
    professions: [
      { id: 1, name: 'Administración de empresas', route: 'negocios' },
      { id: 2, name: 'Contaduría', route: 'negocios' },
      { id: 3, name: 'Finanzas, banca y seguros', route: 'negocios' },
      { id: 4, name: 'Mercadotecnia y publicidad', route: 'negocios' },
      { id: 5, name: 'Negocios y comercio internacional', route: 'negocios' },
      { id: 6, name: 'Recursos humanos', route: 'negocios' },
      { id: 7, name: 'Logística y cadena de suministro', route: 'negocios' },
      { id: 8, name: 'Turismo y hotelería', route: 'turismo-gastronomia' },
    ],
  },
  {
    name: 'Derecho y ciencias sociales',
    professions: [
      { id: 9, name: 'Derecho', route: 'derecho-gobierno' },
      { id: 10, name: 'Psicología', route: 'sociales-humanidades' },
      { id: 11, name: 'Ciencias de la comunicación y periodismo', route: 'arte-comunicacion' },
      { id: 12, name: 'Economía', route: 'negocios' },
      { id: 13, name: 'Ciencias políticas y relaciones internacionales', route: 'derecho-gobierno' },
      { id: 14, name: 'Trabajo social y sociología', route: 'sociales-humanidades' },
      { id: 15, name: 'Criminología y criminalística', route: 'derecho-gobierno' },
    ],
  },
  {
    name: 'Educación',
    professions: [
      { id: 16, name: 'Docencia (preescolar, primaria, secundaria)', route: 'educacion' },
      { id: 17, name: 'Pedagogía y ciencias de la educación', route: 'educacion' },
      { id: 18, name: 'Enseñanza de idiomas', route: 'educacion' },
    ],
  },
  {
    name: 'Salud',
    professions: [
      { id: 19, name: 'Medicina', route: 'salud' },
      { id: 20, name: 'Enfermería', route: 'salud' },
      { id: 21, name: 'Odontología', route: 'salud' },
      { id: 22, name: 'Nutrición', route: 'salud' },
      { id: 23, name: 'Fisioterapia y rehabilitación', route: 'salud' },
      { id: 24, name: 'Farmacia y químico farmacéutico', route: 'salud' },
      { id: 25, name: 'Medicina veterinaria y zootecnia', route: 'salud' },
    ],
  },
  {
    name: 'Ingeniería, manufactura y construcción',
    professions: [
      { id: 26, name: 'Ingeniería civil y construcción', route: 'ingenieria-construccion' },
      { id: 27, name: 'Arquitectura', route: 'ingenieria-construccion' },
      { id: 28, name: 'Ingeniería industrial', route: 'ingenieria-construccion' },
      { id: 29, name: 'Ingeniería mecánica', route: 'ingenieria-construccion' },
      { id: 30, name: 'Ingeniería eléctrica', route: 'ingenieria-construccion' },
      { id: 31, name: 'Ingeniería electrónica y mecatrónica', route: 'ingenieria-construccion' },
      { id: 32, name: 'Ingeniería química', route: 'ingenieria-construccion' },
      { id: 33, name: 'Minería y metalurgia', route: 'ingenieria-construccion' },
      { id: 34, name: 'Ingeniería automotriz y aeronáutica', route: 'ingenieria-construccion' },
      { id: 35, name: 'Ingeniería ambiental', route: 'ingenieria-construccion' },
      { id: 36, name: 'Ingeniería en energía y petróleo', route: 'ingenieria-construccion' },
      { id: 37, name: 'Industria alimentaria', route: 'ingenieria-construccion' },
    ],
  },
  {
    name: 'Tecnologías de la información',
    professions: [
      { id: 38, name: 'Ingeniería en sistemas y computación', route: 'tecnologia' },
      { id: 39, name: 'Tecnologías de la información y desarrollo de software', route: 'tecnologia' },
      { id: 40, name: 'Matemáticas, actuaría y ciencia de datos', route: 'tecnologia' },
    ],
  },
  {
    name: 'Artes y humanidades',
    professions: [
      { id: 41, name: 'Diseño gráfico', route: 'arte-comunicacion' },
      { id: 42, name: 'Diseño industrial, de interiores y de modas', route: 'arte-comunicacion' },
      { id: 43, name: 'Artes (música, artes plásticas, artes escénicas)', route: 'arte-comunicacion' },
      { id: 44, name: 'Literatura, historia y filosofía', route: 'sociales-humanidades' },
      { id: 45, name: 'Traducción e interpretación', route: 'sociales-humanidades' },
    ],
  },
  {
    name: 'Ciencias naturales y agro',
    professions: [
      { id: 46, name: 'Biología', route: 'ciencias' },
      { id: 47, name: 'Química', route: 'ciencias' },
      { id: 48, name: 'Física', route: 'ciencias' },
      { id: 49, name: 'Agronomía', route: 'ciencias' },
    ],
  },
  {
    name: 'Servicios',
    professions: [{ id: 50, name: 'Gastronomía', route: 'turismo-gastronomia' }],
  },
]

export const PROFESSIONS: Profession[] = PROFESSION_AREAS.flatMap((area) => area.professions)

export const PURPOSE_IDS = [
  'trabajo',
  'estudios',
  'viajes',
  'mudanza',
  'cultura',
  'pasatiempo',
  'conocer-gente',
  'otro',
] as const
export type PurposeId = (typeof PURPOSE_IDS)[number]

/** route: null = la ruta sale de la profesión. */
export const PURPOSES: Record<PurposeId, { name: string; route: RouteId | null }> = {
  trabajo: { name: 'Trabajo', route: null },
  estudios: { name: 'Estudios', route: 'estudios' },
  viajes: { name: 'Viajes', route: 'viajes' },
  mudanza: { name: 'Mudarme a otro país', route: 'viajes' },
  cultura: { name: 'Cultura y entretenimiento', route: 'cultura' },
  pasatiempo: { name: 'Pasatiempo', route: 'general' },
  'conocer-gente': { name: 'Conocer gente', route: 'general' },
  otro: { name: 'Otro', route: 'general' },
}
