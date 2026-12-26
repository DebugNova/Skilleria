import { useEffect, useRef, useState } from 'react'
import type { Locale } from '@/i18n'
import { areas, date, money } from '@/domain/catalog'
import { paise, type Terms, type Project, type Bid } from '@/domain/commissions'
import { validateText } from '@/domain/identity'
import type { Data, Client } from '../identity/client'

export type Context = {
  lang: Locale
  l: (k: string) => string
  client: Client
  now: number
  send: (cmd: string, data: Data, done: () => void) => Promise<void>
  fail: (s: string) => void
}
export const projectKey = (j: Project, b?: Bid) => ({
  project: j.id,
  version: j.version,
  ...(b ? { bid: b.id, bidVersion: b.version } : j.winner ? { bid: j.winner } : {}),
})
const dates = ['start', 'end', 'pause', 'resume', 'due', 'deadline', 'expires']
const amounts = [
  'budget',
  'rate',
  'base',
  'visit',
  'materials',
  'amount',
  'total',
  'fee',
  'discount',
  'payoutBasis',
]
const categories = ['cleaning', 'organising']
const root = ['note', 'credential', 'address', 'label', 'amount']
const displayOrder = [
  'kind',
  'title',
  'category',
  'areas',
  'area',
  'scope',
  'exclusions',
  'skills',
  'ownership',
  'confidentiality',
  'portfolio',
  'availability',
  'start',
  'end',
  'pause',
  'resume',
  'buffer',
  'due',
  'limit',
  'deadline',
  'expires',
  'basis',
  ...amounts,
  'note',
]
export async function rpc<T>(client: Client, cmd: string, payload: Data = {}) {
  const { data, error } = await client
    .rpc('commission_v1', { cmd, payload })
    .abortSignal(AbortSignal.timeout(15000))
  if (error) throw Error(error.code === 'P0001' ? error.message : 'NETWORK')
  return data as T
}
export function format(c: Pick<Context, 'lang' | 'l'>, k: string, v: Terms[string]) {
  if (dates.includes(k)) return date(String(v) + '+05:30', c.lang) + ' IST'
  if (amounts.includes(k)) return money(Number(v), c.lang)
  if (k === 'areas') return (v as string[]).map(c.l).join(' · ')
  return ['category', 'area', 'kind'].includes(k) ? c.l(String(v)) : String(v)
}
export function Details({ c, d }: { c: Context; d: Terms }) {
  return (
    <>
      <dl className="jobGrid">
        {Object.entries(d)
          .filter(([k]) => !['payment', 'currency', 'plan', 'buyer'].includes(k))
          .sort(([a], [b]) => displayOrder.indexOf(a) - displayOrder.indexOf(b))
          .map(([k, v]) => (
            <div key={k}>
              <dt>{c.l(k)}</dt>
              <dd>{format(c, k, v)}</dd>
            </div>
          ))}
      </dl>
      {d.plan?.map((m, i) => (
        <Details key={i} c={c} d={m} />
      ))}
      {d.payment && <p>{c.l('disabled')}</p>}
    </>
  )
}
export function Field({
  c,
  k,
  value,
  prefix = '',
  filter = false,
}: {
  c: Context
  k: string
  value?: Terms[string]
  prefix?: string
  filter?: boolean
}) {
  const options = k === 'category' ? categories : k === 'area' ? areas : null
  const price = amounts.includes(k)
  const type = dates.includes(k)
    ? 'datetime-local'
    : price || ['buffer', 'limit'].includes(k)
      ? 'number'
      : 'text'
  const props = {
    name: prefix + k,
    required: !filter && !['pause', 'resume'].includes(k),
    defaultValue: value !== undefined ? (price ? Number(value) / 100 : String(value)) : undefined,
  }
  if (k === 'areas')
    return (
      <fieldset>
        <legend>{c.l(k)}</legend>
        <div className="row">
          {areas.map((a) => (
            <label key={a}>
              <input type="checkbox" name="areas" value={a} />
              {c.l(a)}
            </label>
          ))}
        </div>
      </fieldset>
    )
  return (
    <label>
      {c.l(k)}
      {options ? (
        <select {...props}>
          {filter && <option value="">—</option>}
          {options.map((x) => (
            <option value={x} key={x}>
              {c.l(x)}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          maxLength={500}
          type={type}
          step={price ? '0.01' : undefined}
          min={type === 'number' ? 0 : undefined}
          max={k === 'buffer' ? 180 : k === 'limit' ? 10 : undefined}
        />
      )}
    </label>
  )
}
async function upload(f: File, imageOnly: boolean) {
  if (!imageOnly && f.type === 'text/plain' && f.size <= 65536) return { text: validateText(await f.text()) }
  if (!['image/png', 'image/jpeg'].includes(f.type) || f.size > 4194304) throw Error('INVALID')
  const img = await createImageBitmap(f)
  const scale = Math.min(1, 320 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  const width = (canvas.width = Math.max(1, Math.round(img.width * scale))),
    height = (canvas.height = Math.max(1, Math.round(img.height * scale)))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)
  img.close()
  const bytes = ctx.getImageData(0, 0, width, height).data
  let rgb = ''
  for (let i = 0; i < bytes.length; i += 4) rgb += String.fromCharCode(bytes[i], bytes[i + 1], bytes[i + 2])
  return { width, height, rgb: btoa(rgb) }
}
type Pixels = { width: number; height: number; rgb: string; text?: string }
function Picture({ file, label }: { file: Pixels; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!,
      rgb = atob(file.rgb)
    const image = ctx.createImageData(file.width, file.height)
    for (let i = 0; i < rgb.length; i += 3)
      image.data.set([rgb.charCodeAt(i), rgb.charCodeAt(i + 1), rgb.charCodeAt(i + 2), 255], (i / 3) * 4)
    ctx.putImageData(image, 0, 0)
  }, [file])
  return <canvas ref={canvas} role="img" aria-label={label} width={file.width} height={file.height} />
}
export function Preview({ c, id }: { c: Context; id: string }) {
  const [file, set] = useState<Pixels>()
  const [loading, wait] = useState(false)
  useEffect(() => {
    const hide = () => set(undefined)
    const timer = setTimeout(hide, 15000)
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [file])
  return (
    <div>
      <button
        type="button"
        disabled={loading}
        aria-expanded={!!file}
        onClick={async () => {
          if (file) return set(undefined)
          wait(true)
          try {
            set(await rpc<Pixels>(c.client, 'preview', { file: id }))
          } catch {
            c.fail('DENIED')
          } finally {
            wait(false)
          }
        }}
      >
        {c.l(file ? 'close' : 'previewFile')}
      </button>
      {file && (file.text ? <p>{file.text}</p> : <Picture file={file} label={c.l('previewFile')} />)}
    </div>
  )
}

type ActionProps = {
  c: Context
  cmd: string
  data?: Data
  fields?: string
  initial?: Terms
  label?: string
  plan?: boolean
  consent?: boolean
  done?: () => void
}
export function Action({
  c,
  cmd,
  data = {},
  fields = '',
  initial = {},
  label,
  plan,
  consent,
  done,
}: ActionProps) {
  const [count, setCount] = useState(initial.plan?.length ?? 2)
  const [loading, wait] = useState(false)
  const { l } = c
  const file = ['requestQuotes', 'submitStep', 'post'].includes(cmd)
  const photo = cmd === 'requestQuotes'
  return (
    <form
      data-command={cmd}
      onSubmit={async (e) => {
        e.preventDefault()
        if (loading) return
        const form = e.currentTarget,
          values = new FormData(form)
        const payload: Data = { ...data },
          terms: Data = {}
        const items: Data[] = Array.from({ length: count }, () => ({}))
        wait(true)
        try {
          for (const [name, v] of values) {
            if (v instanceof File) {
              if (v.name) payload.file = await upload(v, photo)
              continue
            }
            if (!v.trim()) continue
            const [k, n] = name.includes('.') ? name.split('.').reverse() : [name]
            if (k === 'consent') {
              payload.consent = true
              continue
            }
            if (k === 'areas') {
              terms.areas = values.getAll(k).map(String)
              continue
            }
            const target = n !== undefined ? items[Number(n)] : root.includes(k) ? payload : terms
            target[k] = amounts.includes(k) ? paise(v) : v.trim()
          }
          if (plan) terms.plan = items
          if (Object.keys(terms).length) payload.terms = terms
          await c.send(cmd, payload, () => {
            form.reset()
            done?.()
          })
        } catch {
          c.fail('INVALID')
        } finally {
          wait(false)
        }
      }}
    >
      {fields && (
        <div className="jobGrid">
          {fields.split(' ').map((k) => (
            <Field key={k} k={k} c={c} value={initial[k]} />
          ))}
        </div>
      )}
      {plan && (
        <>
          <p>{l('orderHint')}</p>
          <label>
            {l('plan')}
            <select value={count} onChange={(e) => setCount(+e.target.value)}>
              {Array.from({ length: 8 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          {Array.from({ length: count }, (_, i) => (
            <fieldset key={i}>
              <legend>
                {l('milestone')} {i + 1}
              </legend>
              <div className="jobGrid">
                {['title', 'rate', 'due', 'limit'].map((k) => (
                  <Field c={c} k={k} key={k} prefix={i + '.'} value={initial.plan?.[i]?.[k]} />
                ))}
              </div>
            </fieldset>
          ))}
        </>
      )}
      {file && (
        <label>
          {l(photo ? 'photo' : 'attachment')}
          <input
            type="file"
            name="file"
            accept={photo ? 'image/png,image/jpeg' : 'text/plain,image/png,image/jpeg'}
            required={cmd === 'submitStep'}
          />
        </label>
      )}
      {consent && (
        <label>
          <input type="checkbox" required name="consent" />
          {l('consent')}
        </label>
      )}
      <button
        className={
          ['cancelProject', 'prohibit', 'block', 'removeBid'].includes(cmd)
            ? 'danger'
            : fields || consent
              ? 'btn'
              : ''
        }
        disabled={loading}
      >
        {l(label ?? cmd)}
      </button>
    </form>
  )
}
