// Palabras trampa: errores típicos de hispanohablantes que convierten una palabra en otra que el modelo conoce.
// Esta lista se escribe y se congela ANTES de medir, y no se ajusta mirando las grabaciones del grupo C.
// Si después se quitan trampas por falsas alarmas, eso es otra lista (v2): se reporta aparte y esta no se reemplaza.
// Todo va en minúsculas, como lo escribe Vosk.

export const LIST_VERSION = 'v1'

/**
 * Dónde es típico el error. «general»: de casi cualquier hispanohablante. Las regiones son aproximadas: la idea es que
 * la app active solo los contrastes de cada persona, según su región o sus errores repetidos.
 */
export const REGIONS = {
  general: 'general',
  norteMexicoChile: 'norte de México, Chile',
  rioDeLaPlata: 'Río de la Plata',
  caribe: 'Caribe',
  seseo: 'América Latina y Canarias (seseo)',
  sAspirada: 'Caribe, costas, Chile, Río de la Plata y Andalucía (aspiran o pierden la s final)',
  nVelar: 'Caribe, Centroamérica y Andes (n final velar)',
  andes: 'Andes (Perú, Bolivia, Ecuador)',
} as const

export type Region = (typeof REGIONS)[keyof typeof REGIONS]

/** Cambia una parte de la palabra. `pattern` es una expresión regular (sin banderas) y `replace` usa $1, $2… */
export interface SpellingRule {
  pattern: string
  replace: string
}

export interface Contrast {
  id: string
  language: 'en' | 'de'
  /** Nombre corto para las tablas. */
  name: string
  region: Region
  /** Qué hace un hispanohablante. */
  error: string
  /** Contraste de vocales: en las voces nativas del sur de EE. UU., una falsa alarma puede venir del acento. */
  vowel: boolean
  /**
   * Reglas de escritura: se aplican a cada palabra de las frases correctas, una vez por cada lugar donde coincidan.
   * Solo cuentan si el resultado existe en el vocabulario del modelo.
   */
  rules: SpellingRule[]
  /**
   * Con `firstFound`, de las reglas solo vale la primera cuyo resultado exista en el modelo
   * (para quitar terminaciones: «used» → «use», y no también «us»).
   */
  firstFound?: boolean
  /** Pares mínimos: [palabra correcta, cómo suena dicha con este error]. En inglés se agregan sus formas -s, -ed, -ing. */
  pairs: [string, string][]
  /** Los pares valen en las dos direcciones (el español no distingue los dos sonidos). */
  bothWays?: boolean
  /**
   * Solo vale si la letra que cambia va después de vocal y cierra sílaba (antes de consonante o al final; en inglés,
   * también antes de una «e» final muda: «fire»). Así se quitan pares y formas como «firing», donde la «r» abre sílaba.
   */
  codaOnly?: boolean
}

const S_FINAL_EN: SpellingRule[] = [
  { pattern: '(ch|sh|ss|x)es$', replace: '$1' },
  { pattern: '^(.{2,}[^siu\'])s$', replace: '$1' },
]

export const CONTRASTS: Contrast[] = [
  // ——— Inglés: consonantes ———
  {
    id: 'en-v-b',
    language: 'en',
    name: 'v → b',
    region: REGIONS.general,
    error: 'El español no distingue b y v: «very» suena «berry».',
    vowel: false,
    rules: [{ pattern: 'v', replace: 'b' }],
    pairs: [['very', 'berry'], ['vote', 'boat'], ['vest', 'best'], ['van', 'ban'], ['vet', 'bet'], ['vowel', 'bowel'],
      ['vat', 'bat'], ['vile', 'bile'], ['curve', 'curb'], ['marvel', 'marble'], ['vent', 'bent'], ['vow', 'bow'],
      ['vase', 'base']],
  },
  {
    id: 'en-th-t',
    language: 'en',
    name: 'th → t',
    region: REGIONS.general,
    error: 'La «th» se dice como «t»: «thank» suena «tank».',
    vowel: false,
    rules: [{ pattern: 'th', replace: 't' }],
    pairs: [['thank', 'tank'], ['three', 'tree'], ['thin', 'tin'], ['thought', 'taught'], ['both', 'boat'],
      ['path', 'pat'], ['with', 'wit'], ['faith', 'fate'], ['thick', 'tick']],
  },
  {
    id: 'en-th-d',
    language: 'en',
    name: 'th → d',
    region: REGIONS.general,
    error: 'La «th» suave (ð) se dice como «d»: «they» suena «day». Sin regla de escritura: la escritura no dice si la «th» es suave.',
    vowel: false,
    rules: [],
    pairs: [['this', 'dis'], ['they', 'day'], ['then', 'den'], ['though', 'dough'], ['there', 'dare'],
      ['those', 'doze'], ['breathe', 'breed'], ['other', 'udder']],
  },
  {
    id: 'en-th-s',
    language: 'en',
    name: 'th → s',
    region: REGIONS.seseo,
    error: 'La «th» fuerte (θ) se dice como «s»: «think» suena «sink». Quien distingue «casa» y «caza» suele decirla bien.',
    vowel: false,
    rules: [],
    pairs: [['think', 'sink'], ['thank', 'sank'], ['thing', 'sing'], ['math', 'mass'], ['mouth', 'mouse'],
      ['path', 'pass'], ['faith', 'face'], ['thick', 'sick'], ['theme', 'seem'], ['thought', 'sought']],
  },
  {
    id: 'en-sh-ch',
    language: 'en',
    name: 'sh → ch',
    region: REGIONS.general,
    error: 'La «sh» se dice como «ch»: «ship» suena «chip».',
    vowel: false,
    rules: [{ pattern: 'sh', replace: 'ch' }],
    pairs: [['ship', 'chip'], ['shop', 'chop'], ['share', 'chair'], ['sheep', 'cheap'], ['wash', 'watch'],
      ['cash', 'catch'], ['shoes', 'choose'], ['sheet', 'cheat'], ['mash', 'match'], ['wish', 'witch']],
  },
  {
    id: 'en-ch-sh',
    language: 'en',
    name: 'ch → sh',
    region: REGIONS.norteMexicoChile,
    error: 'La «ch» se suaviza hasta «sh», como en el español de esas zonas: «chair» suena «share».',
    vowel: false,
    rules: [{ pattern: 'ch', replace: 'sh' }],
    pairs: [['chair', 'share'], ['cheap', 'sheep'], ['chip', 'ship'], ['watch', 'wash'], ['catch', 'cash'],
      ['choose', 'shoes'], ['cheat', 'sheet'], ['match', 'mash'], ['witch', 'wish'], ['chop', 'shop']],
  },
  {
    id: 'en-j-y',
    language: 'en',
    name: 'j ↔ y',
    region: REGIONS.general,
    error: 'Se confunden la «j» inglesa (dʒ) y la «y»: «just» suena «yust» y «yet» suena «jet».',
    vowel: false,
    rules: [{ pattern: '^j', replace: 'y' }, { pattern: '^y', replace: 'j' }],
    pairs: [['jet', 'yet'], ['yet', 'jet'], ['jam', 'yam'], ['yes', 'jess'], ['joke', 'yolk'], ['year', 'jeer'],
      ['jello', 'yellow'], ['yellow', 'jello'], ['major', 'mayor'], ['jail', 'yale']],
  },
  {
    id: 'en-y-sh',
    language: 'en',
    name: 'y → sh',
    region: REGIONS.rioDeLaPlata,
    error: 'La «y» se dice como la «y/ll» rioplatense (sh): «you» suena «shoe».',
    vowel: false,
    rules: [{ pattern: '^y', replace: 'sh' }],
    pairs: [['you', 'shoe'], ['yell', 'shell'], ['year', 'sheer'], ['yard', 'shard'], ['yield', 'shield']],
  },
  {
    id: 'en-l-r',
    language: 'en',
    name: 'l ↔ r',
    region: REGIONS.caribe,
    error: 'Se cruzan «l» y «r» al final de sílaba, después de vocal (como «puerta» → «puelta»): «fire» suena «file». Al inicio de sílaba no se confunden. Sin regla de escritura: daría demasiadas.',
    vowel: false,
    bothWays: true,
    codaOnly: true,
    rules: [],
    pairs: [['fire', 'file'], ['tire', 'tile'], ['wire', 'wile'], ['more', 'mole'], ['pore', 'pole'], ['sore', 'sole'],
      ['bore', 'bole'], ['fair', 'fail'], ['pair', 'pail'], ['hair', 'hail'], ['air', 'ail'], ['mare', 'male'],
      ['cord', 'cold'], ['herd', 'held'], ['fork', 'folk'], ['order', 'older'], ['border', 'bolder'], ['serf', 'self'],
      ['firm', 'film'], ['bark', 'balk'], ['stark', 'stalk'], ['art', 'alt'], ['word', 'wold']],
  },
  {
    id: 'en-s-es',
    language: 'en',
    name: 's inicial → es',
    region: REGIONS.general,
    error: 'Se agrega una «e» antes de «s» + consonante: «state» suena «estate».',
    vowel: false,
    rules: [{ pattern: '^s([ptkcmnlwq])', replace: 'es$1' }],
    pairs: [['state', 'estate'], ['steam', 'esteem'], ['scape', 'escape'], ['spy', 'espy'], ['squire', 'esquire']],
  },
  {
    id: 'en-ed',
    language: 'en',
    name: 'pierde -ed',
    region: REGIONS.general,
    error: 'Se pierde la «-ed» final: «worked» suena «work». No se toca tras t o d («needed»), porque ahí es una sílaba.',
    vowel: false,
    firstFound: true,
    rules: [
      { pattern: '([b-df-hj-np-tv-z])\\1ed$', replace: '$1' },
      { pattern: '([^td])ed$', replace: '$1e' },
      { pattern: '([^td])ed$', replace: '$1' },
    ],
    pairs: [],
  },
  {
    id: 'en-s-final',
    language: 'en',
    name: 'pierde -s',
    region: REGIONS.sAspirada,
    error: 'Se pierde la «-s» final: «works» suena «work». También pasa en otras zonas con grupos de consonantes.',
    vowel: false,
    firstFound: true,
    rules: S_FINAL_EN,
    pairs: [],
  },
  {
    id: 'en-z-s',
    language: 'en',
    name: 'z → s',
    region: REGIONS.general,
    error: 'La «z» sonora se dice como «s»: «prize» suena «price».',
    vowel: false,
    rules: [],
    pairs: [['zip', 'sip'], ['zoo', 'sue'], ['prize', 'price'], ['rise', 'rice'], ['eyes', 'ice'], ['lose', 'loose'],
      ['peas', 'peace'], ['raise', 'race'], ['buzz', 'bus']],
  },
  {
    id: 'en-m-n',
    language: 'en',
    name: 'm final → n',
    region: REGIONS.general,
    error: 'El español no termina palabras en «m» («álbum» suena «álbun»): «team» suena «teen».',
    vowel: false,
    rules: [{ pattern: 'm$', replace: 'n' }],
    pairs: [['some', 'son'], ['them', 'then'], ['team', 'teen'], ['seem', 'seen'], ['came', 'cane'], ['dime', 'dine'],
      ['time', 'tine'], ['gum', 'gun'], ['sum', 'sun'], ['ram', 'ran']],
  },
  {
    id: 'en-n-ng',
    language: 'en',
    name: 'n final → ng',
    region: REGIONS.nVelar,
    error: 'La «n» final se dice velar, como «ng»: «thin» suena «thing».',
    vowel: false,
    rules: [{ pattern: 'n$', replace: 'ng' }],
    pairs: [['sin', 'sing'], ['thin', 'thing'], ['ran', 'rang'], ['win', 'wing'], ['sun', 'sung'], ['kin', 'king'],
      ['ban', 'bang'], ['fan', 'fang'], ['run', 'rung']],
  },

  // ——— Inglés: vocales (sin reglas de escritura: la escritura de las vocales inglesas es demasiado irregular) ———
  {
    id: 'en-i-ii',
    language: 'en',
    name: 'i corta ↔ i larga',
    region: REGIONS.general,
    error: 'El español tiene una sola «i»: «ship» y «sheep» suenan igual.',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['ship', 'sheep'], ['live', 'leave'], ['fit', 'feet'], ['bit', 'beat'], ['sit', 'seat'], ['fill', 'feel'],
      ['hit', 'heat'], ['still', 'steal'], ['it', 'eat'], ['rich', 'reach'], ['chip', 'cheap'], ['list', 'least'],
      ['slip', 'sleep'], ['hill', 'heal']],
  },
  {
    id: 'en-er',
    language: 'en',
    name: 'er (ɜː) → o / a',
    region: REGIONS.general,
    error: 'La vocal de «work» o «bird» se dice como «o» o «a»: «work» suena «walk».',
    vowel: true,
    rules: [],
    pairs: [['work', 'walk'], ['word', 'ward'], ['worm', 'warm'], ['firm', 'farm'], ['burn', 'born'], ['turn', 'torn'],
      ['fur', 'far'], ['heard', 'hard'], ['shirt', 'short'], ['bird', 'bored'], ['hurt', 'heart']],
  },
  {
    id: 'en-a',
    language: 'en',
    name: 'a (æ, ʌ, ɑ)',
    region: REGIONS.general,
    error: 'El español tiene una sola «a»: «hat», «hut» y «hot» se confunden.',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['hat', 'hut'], ['hat', 'hot'], ['hut', 'hot'], ['cap', 'cup'], ['cap', 'cop'], ['cup', 'cop'],
      ['bag', 'bug'], ['cat', 'cut'], ['cat', 'cot'], ['match', 'much'], ['ran', 'run'], ['fan', 'fun'],
      ['bat', 'but'], ['lack', 'luck'], ['luck', 'lock'], ['map', 'mop'], ['sang', 'sung'], ['ankle', 'uncle']],
  },
  {
    id: 'en-u-uu',
    language: 'en',
    name: 'u corta ↔ u larga',
    region: REGIONS.general,
    error: 'El español tiene una sola «u»: «full» y «fool» suenan igual.',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['full', 'fool'], ['pull', 'pool'], ['soot', 'suit'], ['look', 'luke']],
  },
  {
    id: 'en-e-i',
    language: 'en',
    name: 'e ↔ i',
    region: REGIONS.andes,
    error: 'Se cruzan «e» e «i», como en el español en contacto con el quechua o el aimara: «pen» suena «pin».',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['pen', 'pin'], ['set', 'sit'], ['bet', 'bit'], ['ten', 'tin'], ['bed', 'bid'], ['fell', 'fill'],
      ['dead', 'did'], ['mess', 'miss'], ['check', 'chick'], ['left', 'lift'], ['well', 'will']],
  },
  {
    id: 'en-o-u',
    language: 'en',
    name: 'o ↔ u',
    region: REGIONS.andes,
    error: 'Se cruzan «o» y «u», por la misma razón: «boat» suena «boot».',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['boat', 'boot'], ['road', 'rude'], ['pole', 'pool'], ['coat', 'coot'], ['tone', 'tune'],
      ['soap', 'soup'], ['low', 'loo']],
  },

  // ——— Alemán ———
  {
    id: 'de-w-b',
    language: 'de',
    name: 'w / v → b',
    region: REGIONS.general,
    error: 'La «w» (y la «v» de palabras como «vier») se dice como «b»: «Wein» suena «Bein».',
    vowel: false,
    rules: [{ pattern: '^w', replace: 'b' }, { pattern: '^v', replace: 'b' }],
    pairs: [['wein', 'bein'], ['wir', 'bier'], ['wald', 'bald'], ['wand', 'band'], ['wart', 'bart'],
      ['wellen', 'bellen'], ['vier', 'bier'], ['wann', 'bann']],
  },
  {
    id: 'de-z-s',
    language: 'de',
    name: 'z → s',
    region: REGIONS.general,
    error: 'La «z» (ts) se dice como «s»: «Zeit» suena «seit».',
    vowel: false,
    rules: [{ pattern: '^z', replace: 's' }],
    pairs: [['zeit', 'seit'], ['zoll', 'soll'], ['zog', 'sog'], ['zehe', 'sehe'], ['zieh', 'sieh']],
  },
  {
    id: 'de-sch-s',
    language: 'de',
    name: 'sch → s',
    region: REGIONS.general,
    error: 'La «sch» se dice como «s»: «Tasche» suena «Tasse».',
    vowel: false,
    rules: [{ pattern: 'sch', replace: 's' }, { pattern: 'sch', replace: 'ss' }],
    pairs: [['tasche', 'tasse'], ['masche', 'masse'], ['schein', 'sein']],
  },
  {
    id: 'de-ich',
    language: 'de',
    name: 'ch (ç) → sch / k',
    region: REGIONS.general,
    error: 'La «ch» suave (después de i, e, ä, ö, ü, l, n, r) se dice como «sch» o «k»: «dich» suena «disch» o «dick».',
    vowel: false,
    rules: [
      { pattern: '([iäöüelnr])ch', replace: '$1sch' },
      { pattern: '([iäöüelnr])ch', replace: '$1ck' },
      { pattern: '([iäöüelnr])ch', replace: '$1k' },
    ],
    pairs: [['kirche', 'kirsche'], ['dich', 'dick'], ['becher', 'becker'], ['löcher', 'löscher'],
      ['wichen', 'wischen'], ['fichte', 'fischte'], ['mich', 'misch']],
  },
  {
    id: 'de-j-sch',
    language: 'de',
    name: 'j → sch',
    region: REGIONS.rioDeLaPlata,
    error: 'La «j» alemana (como «y») se dice como la «y/ll» rioplatense (sch): «jein» suena «Schein».',
    vowel: false,
    rules: [{ pattern: '^j', replace: 'sch' }],
    pairs: [['jein', 'schein']],
  },
  {
    id: 'de-l-r',
    language: 'de',
    name: 'l ↔ r',
    region: REGIONS.caribe,
    error: 'Se cruzan «l» y «r» al final de sílaba, después de vocal: «Wert» suena «Welt» y «viel» suena «vier».',
    vowel: false,
    bothWays: true,
    codaOnly: true,
    rules: [],
    pairs: [['wert', 'welt'], ['hart', 'halt'], ['werk', 'welk'], ['wurst', 'wulst'], ['karte', 'kalte'], ['arm', 'alm'],
      ['warten', 'walten'], ['karten', 'kalten'], ['art', 'alt'], ['kart', 'kalt'], ['ziel', 'zier'], ['viel', 'vier'],
      ['saal', 'saar'], ['mehl', 'mehr']],
  },
  {
    id: 'de-m-n',
    language: 'de',
    name: 'm final → n',
    region: REGIONS.general,
    error: 'El español no termina palabras en «m»: «dem» suena «den» e «im» suena «in».',
    vowel: false,
    rules: [{ pattern: 'm$', replace: 'n' }],
    pairs: [['im', 'in'], ['dem', 'den'], ['ihm', 'ihn']],
  },
  {
    id: 'de-n-ng',
    language: 'de',
    name: 'n final → ng',
    region: REGIONS.nVelar,
    error: 'La «n» final se dice velar, como «ng»: «Sinn» suena «sing».',
    vowel: false,
    rules: [{ pattern: 'n$', replace: 'ng' }],
    pairs: [['ran', 'rang'], ['sinn', 'sing'], ['schwan', 'schwang']],
  },
  {
    id: 'de-s-final',
    language: 'de',
    name: 'pierde -s',
    region: REGIONS.sAspirada,
    error: 'Se pierde la «-s» final: «das» suena «da».',
    vowel: false,
    rules: [{ pattern: '^(.{2,}[^s])s$', replace: '$1' }],
    pairs: [],
  },
  {
    id: 'de-ue-u',
    language: 'de',
    name: 'ü → u',
    region: REGIONS.general,
    error: 'La «ü» se dice como «u»: «würde» suena «wurde».',
    vowel: true,
    rules: [{ pattern: 'ü', replace: 'u' }],
    pairs: [['würde', 'wurde'], ['drücken', 'drucken'], ['mütter', 'mutter'], ['brüder', 'bruder']],
  },
  {
    id: 'de-ue-i',
    language: 'de',
    name: 'ü → i',
    region: REGIONS.general,
    error: 'La «ü» se dice como «i»: «Tür» suena «Tier».',
    vowel: true,
    rules: [{ pattern: 'ü', replace: 'i' }, { pattern: 'ü', replace: 'ie' }],
    pairs: [['tür', 'tier'], ['küste', 'kiste'], ['fühlen', 'fielen'], ['spülen', 'spielen'], ['lügen', 'liegen']],
  },
  {
    id: 'de-oe-o',
    language: 'de',
    name: 'ö → o',
    region: REGIONS.general,
    error: 'La «ö» se dice como «o»: «möchte» suena «mochte».',
    vowel: true,
    rules: [{ pattern: 'ö', replace: 'o' }],
    pairs: [['schön', 'schon'], ['möchte', 'mochte'], ['töchter', 'tochter']],
  },
  {
    id: 'de-oe-e',
    language: 'de',
    name: 'ö → e',
    region: REGIONS.general,
    error: 'La «ö» se dice como «e»: «können» suena «kennen».',
    vowel: true,
    rules: [{ pattern: 'ö', replace: 'e' }],
    pairs: [['lösen', 'lesen'], ['hölle', 'helle'], ['söhne', 'sehne'], ['können', 'kennen']],
  },
  {
    id: 'de-larga-corta',
    language: 'de',
    name: 'vocal larga ↔ corta',
    region: REGIONS.general,
    error: 'El español no distingue vocales largas y cortas: «Staat» y «Stadt» suenan igual.',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['staat', 'stadt'], ['miete', 'mitte'], ['bieten', 'bitten'], ['ofen', 'offen'], ['höhle', 'hölle'],
      ['beet', 'bett'], ['saat', 'satt'], ['kahn', 'kann'], ['wahl', 'wall'], ['ihn', 'in'], ['fühlen', 'füllen'],
      ['hüte', 'hütte'], ['schal', 'schall'], ['wen', 'wenn'], ['den', 'denn'], ['stiel', 'still'], ['ihm', 'im']],
  },
  {
    id: 'de-ei-ie',
    language: 'de',
    name: 'ei ↔ ie',
    region: REGIONS.general,
    error: 'Error de lectura: «ei» se lee «ie» o al revés: «sie» suena «sei».',
    vowel: true,
    rules: [{ pattern: 'ei', replace: 'ie' }, { pattern: 'ie', replace: 'ei' }],
    pairs: [['sie', 'sei'], ['wien', 'wein'], ['liebe', 'leibe']],
  },
  {
    id: 'de-e-i',
    language: 'de',
    name: 'e ↔ i',
    region: REGIONS.andes,
    error: 'Se cruzan «e» e «i»: «Fisch» suena «fesch».',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['fisch', 'fesch'], ['sitzen', 'setzen'], ['bitten', 'betten'], ['sticken', 'stecken']],
  },
  {
    id: 'de-o-u',
    language: 'de',
    name: 'o ↔ u',
    region: REGIONS.andes,
    error: 'Se cruzan «o» y «u»: «Ton» suena «tun».',
    vowel: true,
    bothWays: true,
    rules: [],
    pairs: [['ton', 'tun'], ['moos', 'mus'], ['sohle', 'suhle'], ['boden', 'buden']],
  },
]

/** Errores típicos que no pueden tener trampa: la pronunciación equivocada no forma otra palabra. */
export const NOT_POSSIBLE: { language: 'en' | 'de'; region: Region; error: string }[] = [
  { language: 'en', region: REGIONS.general, error: 'p, t, k sin aspiración' },
  { language: 'en', region: REGIONS.general, error: 'Vocales sin reducir (schwa) y acento en la sílaba equivocada' },
  { language: 'en', region: REGIONS.general, error: 'La «r» del español (vibrante) en vez de la inglesa' },
  { language: 'en', region: REGIONS.general, error: 'La «h» dicha como la «j» del español' },
  { language: 'en', region: REGIONS.caribe, error: 'La «r» final que desaparece o se aspira' },
  { language: 'de', region: REGIONS.general, error: '«sp» y «st» al inicio dichas con «s» y no con «sch»' },
  { language: 'de', region: REGIONS.general, error: 'La «r» del español en vez de la uvular' },
  { language: 'de', region: REGIONS.general, error: 'La «ch» suave dicha como la «ch» de «chile» («bisschen» → «bis-chen»)' },
  { language: 'de', region: REGIONS.general, error: 'La «g» o la «j» de palabras francesas dichas como la «j» del español («Ingenieur»)' },
  { language: 'de', region: REGIONS.general, error: '«eu» y «äu» dichas «e-u» en vez de «oi»' },
  { language: 'de', region: REGIONS.general, error: 'Consonante final sin ensordecer («Hund» con «d»)' },
]
