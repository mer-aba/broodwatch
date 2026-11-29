'use client'

import { useEffect, useMemo, useState } from 'react'
import { Download, Leaf, RefreshCw } from 'lucide-react'
import { ScreenHeader, Panel, FilterBar } from '../shared/intelligence-ui'
import { createClient } from '@/lib/supabase/client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'

const REPORT_NAMES = [
  'Farm overview',
  'Batch performance',
  'Pen performance',
  'Feed & water',
  'Growth and weight',
  'Mortality and health',
  'Egg production',
  'Vaccination history',
  'Environment',
  'Alert history',
  'Bird movements',
  'MAAIF reference assessment',
  'Data quality',
  'Comprehensive farm report',
  'Broiler performance',
  'Layer performance',
  'Nutritional efficiency',
  'Growth and uniformity',
  'Population performance',
  'Environmental statistics',
  'Comparative performance',
  'Calculation eligibility',
  'Flock risk screening',
  'Growth forecast',
  'Feed and water planning',
  'Batch profitability',
  'Statistical screening',
  'IoT reliability',

]

const SOURCE_SPECS = {
  houses: ['houses'],
  pens: ['pens'],
  batches: ['batches'],
  flocks: ['flocks'],
  placements: ['flock_placements'],
  daily: ['daily_records', 'record_date'],
  ledger: ['feed_water_allocations', 'record_date'],
  weights: ['weight_records', 'weighed_on'],
  events: ['flock_events', 'event_date'],
  health: ['health_observations', 'observed_on'],
  eggs: ['egg_collections', 'collection_date'],
  tasks: ['bw_flock_tasks'],
  devices: ['bw_environment_devices'],
  alerts: ['bw_anomaly_alerts', 'created_at', true],
}

const PERIOD_OPTIONS = [
  ['Last 7 days', 'Last 7 days'],
  ['Last 30 days', 'Last 30 days'],
  ['This month', 'This month'],
  ['Custom range', 'Custom range'],
]

const SOURCE_OPTIONS = [
  ['ledger', 'Feed & water ledger'],
  ['daily', 'Final daily records'],
]

const SENSOR_OPTIONS = [
  ['false', 'Physical only'],
  ['true', 'Simulated only'],
]

const PAGE_SIZE = 500
const MAX_ROWS = 100000
const PREVIEW_ROWS = 200

const REPORT_STYLES = `
.bw-reports .bw-report-nav {display:block; padding:12px; border:1px solid #dce5dd; border-radius:14px; background:#fff;}
.bw-reports .bw-nav-label {display:block; color:#64776b; font-size:10px; text-transform:uppercase; letter-spacing:.12em; font-weight:700; padding:14px 8px 6px;}
.bw-reports .bw-report-nav button {width:100%; text-align:left; display:flex; justify-content:space-between; gap:8px; padding:9px 8px; border-radius:7px; font-size:12px;}
.bw-reports .bw-report-nav button.selected {background:#dceee3;color:#164b33;font-weight:700;}
.bw-reports .bw-plan-controls {display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px;padding:16px;margin:12px 0;background:#f4f8f4;border:1px solid #dce5dd;border-radius:12px;}
.bw-reports .bw-plan-controls label {display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:600;color:#285b46;}
.bw-reports .bw-plan-controls input,.bw-reports .bw-plan-controls select {width:100%;min-width:0;padding:9px;border:1px solid #ccd9cf;border-radius:7px;background:white;color:#173d30;}
.bw-reports .report-brand {background:linear-gradient(110deg,#e8f2e9,#f7faf5);border-radius:12px;padding:16px!important;}
.bw-reports .bw-report-section h3 {border-left:3px solid #438362;padding-left:10px!important;}

.bw-reports .report-layout {grid-template-columns: 225px minmax(0,1fr); align-items:start;}
.bw-reports .report-preview {min-width:0; overflow:hidden;}
.bw-reports .bw-report-actions {display:flex; flex-wrap:wrap; gap:8px; justify-content:flex-end;}
.bw-reports .bw-report-actions button {display:inline-flex; align-items:center; gap:6px; padding:8px 12px; border:1px solid #dce5dd; border-radius:8px; background:#fff; color:#285b46; font-weight:600;}
.bw-reports .bw-report-actions button:disabled {opacity:.45; cursor:not-allowed;}
.bw-reports .report-brand {padding:16px 0; margin-bottom:18px;}
.bw-reports .report-preview h2 {font-size:24px; font-weight:700; color:#173d30; margin:12px 0 6px;}
.bw-reports .report-subtitle {line-height:1.6; margin-bottom:20px;}
.bw-reports .bw-report-section {min-width:0; margin:20px 0 28px;}
.bw-reports .bw-report-section + .bw-report-section {border-top:1px solid #e1e8e1; padding-top:24px;}
.bw-reports .bw-report-section h3 {font-size:17px; font-weight:650; color:#244b39; margin:0 0 14px;}
.bw-reports .report-summary-grid {display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr)); gap:12px; margin:16px 0;}
.bw-reports .report-summary-grid > div {padding:15px; border:1px solid #e1e9e1; border-radius:10px; background:#f5f8f4; min-width:0;}
.bw-reports .report-summary-grid > div span {display:block; font-size:12px; line-height:1.5; color:#607266;}
.bw-reports .report-summary-grid > div strong {display:block; font-size:25px; font-weight:700; color:#214e3b; margin-top:8px; overflow-wrap:anywhere; font-variant-numeric:tabular-nums;}
.bw-reports .report-copy {line-height:1.65; margin:16px 0;}
.bw-reports .bw-report-table-wrap {max-width:100%; overflow-x:auto; border:1px solid #dfe7df; border-radius:10px; margin:16px 0; background:#fff;}
.bw-reports .bw-report-table {width:100%; min-width:620px; border-collapse:separate; border-spacing:0; font-size:13px; color:#243e32; text-align:left;}
.bw-reports .bw-report-table th {background:#eaf1e9; color:#355b46; font-size:11px; font-weight:700; letter-spacing:.025em; text-transform:uppercase; text-align:left; padding:13px 16px; border-bottom:1px solid #dce6dc; white-space:normal; min-width:100px;}
.bw-reports .bw-report-table td {padding:13px 16px; border-bottom:1px solid #e8ede8; vertical-align:top; line-height:1.5; overflow-wrap:anywhere; min-width:100px; max-width:340px;}
.bw-reports .bw-report-table td:first-child {font-weight:600; color:#24513c;}
.bw-reports .bw-report-table tbody tr:nth-child(even) {background:#f7f9f6;}
.bw-reports .bw-report-table tbody tr:hover {background:#edf4ed;}
.bw-reports .bw-report-table tbody tr:last-child td {border-bottom:0;}
.bw-reports .bw-report-table td.bw-number {font-variant-numeric:tabular-nums; text-align:right; white-space:nowrap;}
@media(max-width:800px){.bw-reports .report-layout {display:flex; flex-direction:column;}.bw-reports .report-list,.bw-reports .report-preview {width:100%;}.bw-reports .report-list {display:flex; flex-wrap:wrap; gap:5px;}.bw-reports .report-list > span {width:100%;}}
`

const today = () =>
  new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10)

const shift = (start, days) => {
  const d = new Date(start + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const stamp = day => `${day}T00:00:00+03:00`

const fmt = v =>
  v == null || v === '' ? '—' : typeof v === 'number' ? v.toLocaleString('en-UG', { maximumFractionDigits: 3 }) : String(v)

const num = v => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null)

const sum = (rows, key) => {
  const values = rows.map(r => num(r[key])).filter(v => v !== null)
  return values.length ? values.reduce((acc, v) => acc + v, 0) : null
}

const avg = (rows, key) => {
  const values = rows.map(r => num(r[key])).filter(v => v !== null)
  return values.length ? values.reduce((acc, v) => acc + v, 0) / values.length : null
}

const ratio = (a, b, mult = 1) => (a != null && b > 0 ? (a / b) * mult : null)

const unit = (v, suffix) => (v == null ? '—' : `${fmt(v)} ${suffix}`)

const makeSection = (title, headings, rows, metrics = [], note = '', chart = null) => ({
  title, headings, rows, metrics, note, chart,
})

async function fetchAllPages(makeQuery) {
  const out = []
  for (let offset = 0; offset < MAX_ROWS; offset += PAGE_SIZE) {
    const r = await makeQuery().order('id').range(offset, offset + PAGE_SIZE - 1)
    if (r.error) throw Error(r.error.message)
    out.push(...r.data)
    if (r.data.length < PAGE_SIZE) return out
  }
  throw Error('Report exceeds 100,000 rows; choose a shorter period.')
}

function csvCell(v) {
  let s = fmt(v)
  if (/^[\s]*[=+@-]/.test(s) && typeof v !== 'number') s = "'" + s
  return '"' + s.replaceAll('"', '""') + '"'
}

function exportCsv(sections, meta) {
  const text = [
    ['BroodWatch', meta],
    ...sections.flatMap(s => [[s.title], ...s.metrics, [s.note], s.headings, ...s.rows, []]),
  ].map(row => row.map(csvCell).join(',')).join('\r\n')

  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'broodwatch-report.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function loadSources(db, farmId, start, end, includeSensors, sim) {
  const data = {}
  const errors = {}

  await Promise.all(
    Object.entries(SOURCE_SPECS).map(async ([key, [table, col, isTimestamp]]) => {
      try {
        data[key] = await fetchAllPages(() => {
          let q = db.from(table).select('*').eq('farm_id', farmId)
          if (col) {
            q = isTimestamp
              ? q.gte(col, stamp(start)).lt(col, stamp(shift(end, 1)))
              : q.gte(col, start).lte(col, end)
          }
          return q
        })
      } catch (e) {
        errors[key] = e.message
        data[key] = []
      }
    })
  )

  try {
    data.readings = []
    if (includeSensors) await Promise.all(data.devices.map(async dev => {
      const rows = await fetchAllPages(() =>
        db
          .from('bw_environment_readings')
          .select('id,device_id,received_at,temperature,humidity,simulated')
          .eq('device_id', dev.id)
          .eq('simulated', sim)
          .gte('received_at', stamp(start))
          .lt('received_at', stamp(shift(end, 1)))
      )
      data.readings.push(...rows)
    }))
  } catch (e) {
    errors.readings = e.message
    data.readings = []
  }

  return { data, errors }
}

function useReportsData(id, start, end, valid, revision, includeSensors, sim) {
  const [loaded, setLoaded] = useState(null)
  const [error, setError] = useState('')

  const key = [id, start, end, revision, includeSensors, includeSensors && sim].join(':')

  useEffect(() => {
    if (!id || !valid) return
    let live = true
    const db = createClient()
    setError('')

    loadSources(db, id, start, end, includeSensors, sim)
      .then(result => { if (live) setLoaded({ key, ...result }) })
      .catch(e => { if (live) setError(e.message) })

    return () => { live = false }
  }, [id, start, end, valid, key])

  return { loaded: loaded?.key === key ? loaded : null, error, setError }
}

function buildTrend(rows, dateKey, valueKey) {
  return Array.from(new Set(rows.map(r => r[dateKey])))
    .sort()
    .map(day => ({ day, value: sum(rows.filter(r => r[dateKey] === day), valueKey) }))
}


// Report-only calculations. No writes, schema changes or external services.
function regression(points) {
  if(points.length<3) return null
  const x0=Date.parse(points[0].day), xs=points.map(p=>(Date.parse(p.day)-x0)/86400000), ys=points.map(p=>p.value)
  const mean=a=>a.reduce((t,v)=>t+v,0)/a.length
  const x=mean(xs), y=mean(ys), xx=xs.reduce((t,v)=>t+(v-x)**2,0), yy=ys.reduce((t,v)=>t+(v-y)**2,0)
  if(!xx||!yy) return null
  const slope=xs.reduce((t,v,i)=>t+(v-x)*(ys[i]-y),0)/xx, intercept=y-slope*x
  return {slope,r2:Math.max(0,1-ys.reduce((t,v,i)=>t+(v-intercept-slope*xs[i])**2,0)/yy), fitted:intercept+slope*xs.at(-1)}
}
function zscore(history,value) {
  if(history.length<5 || !Number.isFinite(value)) return null
  const mean=history.reduce((a,b)=>a+b,0)/history.length
  const sd=Math.sqrt(history.reduce((a,b)=>a+(b-mean)**2,0)/(history.length-1))
  return sd>0?(value-mean)/sd:null
}
const PLAN_FEED={layer:[11,17,25,32,37,42,46,50,54,58,61,64,67,70,73,76,80,87,90,95],pellet:[23,54,80,127,135],mash:[20,42.9,81.4,125.7,160,174.2],dual:[15,29,47,78,104,122,144,150,162,178]}
const PLAN_REF={layer:'Table 26',pellet:'Table 32',mash:'Table 33',dual:'Table 34'}
function profitPlan(input) {
  const values=['sold','price','chicks','feed','other'].map(k=>num(input[k]))
  if(values.some(v=>v===null||v<0)||!Number.isInteger(values[0])) return null
  const [sold,price,chicks,feed,other]=values, cost=chicks+feed+other,revenue=sold*price
  return {cost,revenue,profit:revenue-cost,breakEven:ratio(cost,sold),roi:ratio(revenue-cost,cost,100)}
}

function buildSections({ report, loaded, filters }) {
  if (!loaded) return []
  const { data: d, errors } = loaded
  const { flock, house, pen, source, sim, start, end, target, programme, waterRatio, finance } = filters

  const list = k => d[k] || []
  const lookup = (k, x, field = 'name') => list(k).find(r => r.id === x)?.[field] || '—'
  const fl = x => lookup('flocks', x)
  const pn = x => lookup('pens', x)
  const batch = f => list('batches').find(b => b.id === f.batch_id)

  const pens = list('pens').filter(p => !house || p.house_id === house)
  const location = id =>
    (!house && !pen) ||
    Boolean(id && pens.some(x => x.id === id) && (!pen || id === pen))

  const scope = r => (!flock || r.flock_id === flock) && location(r.pen_id)
  const farmWide = !flock && !house && !pen
  const dateIn = x => x && x >= start && x <= end

  const daily = list('daily').filter(r => scope(r) && r.status === 'final')
  const cons = source === 'daily' ? daily : list('ledger').filter(scope)
  const weights = list('weights').filter(scope)
  const eggs = list('eggs').filter(scope)
  const health = list('health').filter(scope)
  const events = list('events').filter(
    r => (!flock || r.flock_id === flock) && (!house && !pen || [r.source_pen_id, r.destination_pen_id].some(p => p && location(p)))
  )
  const deaths = events.filter(r => r.event_type === 'mortality')
  const placements = list('placements').filter(scope)
  const flocks = list('flocks').filter(
    f => (!flock || f.id === flock) && (!house && !pen || placements.some(p => p.flock_id === f.id))
  )
  const active = flocks.filter(f => !f.archived_at)
  const tasks = list('tasks').filter(
    r => r.kind === 'vaccination' && (!flock || r.flock_id === flock) && !house && !pen && (dateIn(r.planned_on) || dateIn(r.completed_on))
  )
  const devices = list('devices').filter(
    r => !flock && (!house && !pen || (r.pen_id && location(r.pen_id)) || (!pen && house && r.house_id === house))
  )
  const readings = list('readings').filter(r => devices.some(x => x.id === r.device_id) && r.simulated === sim)
  const alerts = farmWide ? list('alerts') : []

  const m = (label, value) => [label, value]
  const s = {}
  const dailyCount = new Set(daily.map(r => r.flock_id + ':' + r.record_date)).size
  const live = house || pen ? sum(placements, 'bird_count') : sum(active, 'current_count')
  const feed = sum(cons, 'feed_consumed_kg')
  const water = sum(cons, 'water_consumed_l')
  const mean = ratio(sum(weights, 'net_weight_kg'), sum(weights, 'sample_size'))
  const dead = sum(deaths, 'bird_count')
  const egg = sum(eggs, 'eggs_collected')
  const damaged = sum(eggs, 'damaged_eggs')

  s[REPORT_NAMES[0]] = makeSection(
    REPORT_NAMES[0],
    ['Flock', 'Batch', 'Category', 'Current live (whole flock)', 'Final recorded days'],
    flocks.map(f => [
      f.name,
      batch(f)?.batch_number,
      batch(f)?.category,
      f.current_count,
      new Set(daily.filter(r => r.flock_id === f.id).map(r => r.record_date)).size,
    ]),
    [
      m('Active flocks (current)', active.length),
      m('Live birds (current scope)', live),
      m('Final recorded flock-days', dailyCount),
      m('Recorded deaths', dead),
      m('Feed consumed', unit(feed, 'kg')),
      m('Eggs collected', egg),
    ],
    'Current population and facilities are snapshots, not period-end historical values. Recorded flock-days are not a completeness percentage.'
  )

  s[REPORT_NAMES[1]] = makeSection(
    REPORT_NAMES[1],
    ['Batch', 'Category', 'Breed', 'Hatch date', 'Initial birds (whole batch)', 'Current scoped birds', 'Recorded deaths', 'Feed kg', 'Mean sample kg'],
    list('batches')
      .filter(b => flocks.some(f => f.batch_id === b.id))
      .map(b => {
        const fs = flocks.filter(f => f.batch_id === b.id)
        const has = r => fs.some(f => f.id === r.flock_id)
        const w = weights.filter(has)
        return [
          b.batch_number,
          b.category,
          b.breed,
          b.hatch_date,
          b.initial_count,
          house || pen ? sum(placements.filter(has), 'bird_count') : sum(fs.filter(f => !f.archived_at), 'current_count'),
          sum(deaths.filter(has), 'bird_count'),
          sum(cons.filter(has), 'feed_consumed_kg'),
          ratio(sum(w, 'net_weight_kg'), sum(w, 'sample_size')),
        ]
      }),
    [],
    'Initial counts are whole-batch values. Current counts are not historical denominators.'
  )

  s[REPORT_NAMES[2]] = makeSection(
    REPORT_NAMES[2],
    ['House', 'Pen', 'Capacity', 'Current scoped birds', 'Occupancy % (all flocks)', 'Feed kg', 'Water L'],
    pens
      .filter(p => !pen || p.id === pen)
      .map(p => {
        const all = list('placements').filter(r => r.pen_id === p.id)
        const n = all.reduce((acc, r) => acc + Number(r.bird_count), 0)
        return [
          lookup('houses', p.house_id),
          p.name,
          p.capacity,
          placements.filter(r => r.pen_id === p.id).reduce((acc, r) => acc + Number(r.bird_count), 0),
          ratio(n, p.capacity, 100),
          sum(cons.filter(r => r.pen_id === p.id), 'feed_consumed_kg'),
          sum(cons.filter(r => r.pen_id === p.id), 'water_consumed_l'),
        ]
      }),
    [],
    'Occupancy is current; capacity utilisation includes all flocks in the pen.'
  )

  s[REPORT_NAMES[3]] = makeSection(
    REPORT_NAMES[3],
    ['Date', 'Flock', 'Pen', 'Feed supplied kg', 'Feed remaining kg', 'Feed consumed kg', 'Water supplied L', 'Water remaining L', 'Water consumed L'],
    cons.map(r => [
      r.record_date,
      fl(r.flock_id),
      pn(r.pen_id),
      r.feed_supplied_kg,
      r.feed_remaining_kg,
      r.feed_consumed_kg,
      r.water_supplied_l,
      r.water_remaining_l,
      r.water_consumed_l,
    ]),
    [
      m('Feed consumed', unit(feed, 'kg')),
      m('Water consumed', unit(water, 'L')),
      m('Observations', cons.length),
      m('Water/feed ratio', unit(ratio(water, feed), 'L/kg')),
    ],
    `Source: ${source === 'daily' ? 'final daily records' : 'feed & water ledger'}. Sources are never added together.`,
    { label: 'Recorded feed (kg)', data: buildTrend(cons, 'record_date', 'feed_consumed_kg') }
  )

  s[REPORT_NAMES[4]] = makeSection(
    REPORT_NAMES[4],
    ['Date', 'Flock', 'Pen', 'Method', 'Sample size', 'Net kg', 'Mean kg', 'Target kg', 'Deviation %'],
    weights.map(r => [
      r.weighed_on,
      fl(r.flock_id),
      pn(r.pen_id),
      r.method,
      r.sample_size,
      r.net_weight_kg,
      ratio(num(r.net_weight_kg), num(r.sample_size)),
      r.weight_assessment?.target_weight_kg,
      r.weight_assessment?.deviation_pct,
    ]),
    [
      m('Weight observations', weights.length),
      m('Bird measurements', sum(weights, 'sample_size')),
      m('Sample-weighted mean', unit(mean, 'kg')),
    ],
    'Repeated measurements may include the same birds; the mean is not a whole-flock estimate.'
  )

  s[REPORT_NAMES[5]] = makeSection(
    REPORT_NAMES[5],
    ['Date', 'Flock', 'Pen', 'Record type', 'Count', 'Details', 'Follow-up'],
    [
      ...deaths.map(r => [r.event_date, fl(r.flock_id), pn(r.source_pen_id), 'Mortality event', r.bird_count, r.notes, '—']),
      ...health.map(r => [r.observed_on, fl(r.flock_id), pn(r.pen_id), 'Health observation', r.affected_count, r.symptoms, r.follow_up_status]),
    ],
    [
      m('Recorded deaths', dead),
      m('Health observations', health.length),
      m('Open follow-ups', health.filter(r => r.follow_up_status === 'open').length),
    ],
    'Deaths are counted from flock events only; health observations may describe the same deaths. No historical mortality rate is inferred.',
    { label: 'Recorded deaths', data: buildTrend(deaths, 'event_date', 'bird_count') }
  )

  s[REPORT_NAMES[6]] = makeSection(
    REPORT_NAMES[6],
    ['Date', 'Flock', 'Pen', 'Eggs', 'Damaged', 'Birds observed', 'Eggs per 100 observed birds'],
    eggs.map(r => [
      r.collection_date,
      fl(r.flock_id),
      pn(r.pen_id),
      r.eggs_collected,
      r.damaged_eggs,
      r.birds_observed,
      ratio(num(r.eggs_collected), num(r.birds_observed), 100),
    ]),
    [
      m('Eggs collected', egg),
      m('Damaged eggs', damaged),
      m('Damage percentage', unit(ratio(damaged, egg, 100), '%')),
      m('Eggs per 100 observed bird-days', ratio(egg, sum(eggs, 'birds_observed'), 100)),
    ],
    'Uses egg register only. Observed birds are not necessarily confirmed laying hens.',
    { label: 'Eggs collected', data: buildTrend(eggs, 'collection_date', 'eggs_collected') }
  )

  s[REPORT_NAMES[7]] = makeSection(
    REPORT_NAMES[7],
    ['Flock', 'Activity', 'Planned', 'Completed', 'Status', 'Product', 'Administrator', 'Source'],
    tasks.map(r => [fl(r.flock_id), r.activity, r.planned_on, r.completed_on, r.status, r.product, r.administrator, r.source]),
    [
      m('Completed in period', tasks.filter(r => r.status === 'completed' && dateIn(r.completed_on)).length),
      m('Planned in period', tasks.filter(r => r.status === 'planned' && dateIn(r.planned_on)).length),
      m('Currently overdue (selected period)', tasks.filter(r => r.status === 'planned' && r.planned_on < today()).length),
    ],
    'Includes tasks planned or completed within period. Status is current. Pen/house filters exclude flock-level vaccination records.'
  )

  s[REPORT_NAMES[8]] = makeSection(
    REPORT_NAMES[8],
    ['Received at (UTC)', 'Device', 'House', 'Pen', 'Temperature °C', 'Humidity %', 'Type'],
    readings.map(r => {
      const dev = devices.find(x => x.id === r.device_id)
      return [
        r.received_at,
        dev?.name,
        lookup('houses', dev?.house_id || list('pens').find(p => p.id === dev?.pen_id)?.house_id),
        pn(dev?.pen_id),
        r.temperature,
        r.humidity,
        r.simulated ? 'Simulated' : 'Physical',
      ]
    }),
    [
      m('Devices in scope', devices.length),
      m('Readings', readings.length),
      m('Mean temperature', unit(avg(readings, 'temperature'), '°C')),
      m('Mean humidity', unit(avg(readings, 'humidity'), '%')),
    ],
    `${sim ? 'Simulated test data only' : 'Physical readings only'}. Device location is current; no historical device relocation or flock exposure is inferred. Flock filter excludes unassigned sensor readings.`
  )

  s[REPORT_NAMES[9]] = makeSection(
    REPORT_NAMES[9],
    ['Created', 'Title', 'Area', 'Severity', 'Metric', 'Observed', 'Baseline', 'Current status', 'Resolution note'],
    alerts.map(r => [r.created_at, r.title, r.area, r.severity, r.metric, r.observed, r.baseline, r.status, r.resolution_note]),
    [
      m('Alerts created in period', alerts.length),
      m('Currently open', alerts.filter(r => r.status === 'Open').length),
      m('Currently resolved', alerts.filter(r => r.status === 'Resolved').length),
    ],
    'Farm-wide only: alerts lack structured flock and pen identifiers. Status is current, not an event history.'
  )

  s[REPORT_NAMES[10]] = makeSection(
    REPORT_NAMES[10],
    ['Date', 'Flock', 'Event', 'Source pen', 'Destination pen', 'Birds', 'Notes'],
    events.map(r => [r.event_date, fl(r.flock_id), r.event_type, pn(r.source_pen_id), pn(r.destination_pen_id), r.bird_count, r.notes]),
    [
      m('Events', events.length),
      m('Transfer events', events.filter(r => r.event_type === 'movement').length),
    ],
    'Transfers are not additions to farm population. Event counts are not net population change.'
  )

  s[REPORT_NAMES[11]] = makeSection(
    REPORT_NAMES[11],
    ['Date', 'Flock', 'Observed kg', 'Target kg', 'Deviation %', 'Status', 'Reference table'],
    weights
      .filter(r => r.weight_assessment)
      .map(r => {
        const a = r.weight_assessment
        return [r.weighed_on, fl(r.flock_id), a.observed_mean_kg, a.target_weight_kg, a.deviation_pct, a.status, a.reference_table]
      }),
    [m('Stored assessments', weights.filter(r => r.weight_assessment).length)],
    'Stored weight assessments only; confirm feeding programme and manual applicability. Not regulatory certification.'
  )

  s[REPORT_NAMES[12]] = makeSection(
    REPORT_NAMES[12],
    ['Source', 'Rows loaded', 'Availability'],
    Object.keys({ ...SOURCE_SPECS, readings: [] }).map(k => [k, errors[k] ? '—' : list(k).length, errors[k] || 'Loaded']),
    [
      m('Final scoped records', daily.length),
      m('Draft scoped records', list('daily').filter(r => scope(r) && r.status === 'draft').length),
      m('Recorded flock-days', dailyCount),
    ],
    'Source counts are farm-wide, except period-limited queries. Expected historical pen-days are not reconstructed; missing data is not zero.'
  )


  // Performance calculations are report-local and never combine consumption sources.
  const whole = !house && !pen
  const daysBetween = (a,b) => (Date.parse(b)-Date.parse(a))/86400000
  const strictSum = (rs,k) => rs.length && rs.every(r => num(r[k]) !== null && num(r[k]) >= 0) ? sum(rs,k) : null
  const unique = (rs,k) => new Set(rs.map(k)).size === rs.length
    const perf = flocks.map(f => {
    const b = batch(f), ws = weights.filter(r=>r.flock_id===f.id), cs = cons.filter(r=>r.flock_id===f.id)
    const es = eggs.filter(r=>r.flock_id===f.id), ev = events.filter(r=>r.flock_id===f.id)
    const ps = placements.filter(r=>r.flock_id===f.id && Number(r.bird_count)>0)
    const n = num(f.current_count), category = String(b?.category || '').toLowerCase()
    const broiler = /broiler|meat/.test(category), layer = /layer/.test(category)
    const reasons = []
    // Current population is only a valid historical denominator for a closed, reconciled flock.
    const siblings = list('flocks').filter(x=>x.batch_id===f.batch_id)
    const closed = end === today() && whole && !f.archived_at && !errors.events && !errors.placements && !errors.batches && !errors.flocks && siblings.length===1 && n>0 && n===num(b?.initial_count) && sum(ps,'bird_count')===n && b?.arrival_date && b.arrival_date<=start && ev.length===0
    const coverage = (rs,a,z,dateKey,ledger=false) => {
      const duration=daysBetween(a,z)+1
      return Boolean(closed && ps.length && duration>0 && unique(rs,r=>`${r.pen_id}:${r[dateKey]}`) && rs.length===duration*ps.length && rs.every(r=>ps.some(p=>p.pen_id===r.pen_id) && r[dateKey]>=a && r[dateKey]<=z && (!ledger || (num(r.observation_hours)===24 && num(r.population_observed)===num(ps.find(p=>p.pen_id===r.pen_id)?.bird_count)))))
    }
    const dated = [...new Set(ws.map(r=>r.weighed_on))].sort()
    const weightAt = date => {
      const rs=ws.filter(r=>r.weighed_on===date)
      if(rs.length!==1 || !rs.every(r=>num(r.sample_size)>0 && num(r.net_weight_kg)>0)) return null
      const r=rs[0]
      // A single pen can represent the flock only if all birds occupy that pen.
      if(!whole || (r.pen_id && !(ps.length===1 && ps[0].pen_id===r.pen_id))) return null
      return {mean:ratio(num(r.net_weight_kg),num(r.sample_size)), sample:num(r.sample_size), full:r.method==='Full-flock total' && num(r.sample_size)===n}
    }
    const a=dated[0], z=dated.at(-1), w0=weightAt(a), w1=weightAt(z), elapsed=daysBetween(a,z)
    const interval=cs.filter(r=>r.record_date>a && r.record_date<=z)
    const gain=w0 && w1 && elapsed>0 ? w1.mean-w0.mean : null
    const adg=gain!==null ? gain*1000/elapsed : null
    const complete=coverage(interval, a ? shift(a,1):start,z||end,'record_date',source==='ledger') && !errors[source]
    const intervalFeed=strictSum(interval,'feed_consumed_kg')
    const fcr=closed && complete && gain>0 && intervalFeed>0 && w0.sample<=n && w1.sample<=n ? intervalFeed/(gain*n):null
    if(!closed) reasons.push('Closed flock population not established')
    if(!w0 || !w1 || !(elapsed>0)) reasons.push('Need two comparable whole-flock or single-pen weights')
    if(!complete) reasons.push('Incomplete or overlapping daily consumption coverage')
    if(gain!==null && gain<=0) reasons.push('Non-positive weight gain')
    const totalFeed=strictSum(cs,'feed_consumed_kg'), totalWater=strictSum(cs,'water_consumed_l')
    const fullCons=coverage(cs,start,end,'record_date',source==='ledger') && !errors[source]
    const eggTotal=strictSum(es,'eggs_collected'), damage=strictSum(es,'damaged_eggs')
    const eggCoverage=coverage(es,start,end,'collection_date') && !errors.eggs && es.every(r=>num(r.birds_observed)===num(ps.find(p=>p.pen_id===r.pen_id)?.bird_count))
    const birdDays=closed ? n*(daysBetween(start,end)+1):null
    const observedDays=unique(es,r=>`${r.pen_id}:${r.collection_date}`) ? strictSum(es,'birds_observed'):null
    const observedRate=ratio(eggTotal,observedDays,100)
    const deadCount=errors.events?null:ev.filter(r=>r.event_type==='mortality').reduce((t,r)=>t+Number(r.bird_count),0)
    const removals=errors.events?null:ev.filter(r=>['sale','culling','removal'].includes(r.event_type)).reduce((t,r)=>t+Number(r.bird_count),0)
    return {f,b,broiler,layer,n,closed,a,z,w0,w1,gain,adg,fcr,intervalFeed,elapsed,totalFeed,totalWater,fullCons,birdDays,eggTotal,damage,eggCoverage,observedRate,deadCount,removals,reasons}
  })
  const psection=(name,heads,rows,note,metrics=[])=>{s[name]=makeSection(name,heads,rows,metrics,note)}
  psection('Broiler performance',['Flock','Weight interval','Start kg/bird','End kg/bird','Gain kg/bird','ADG g/day','Interval feed kg','Estimated FCR','EPEF'],perf.filter(p=>p.broiler).map(p=>[p.f.name,p.a&&p.z?`${p.a} to ${p.z}`:null,p.w0?.mean,p.w1?.mean,p.gain,p.adg,p.intervalFeed,p.fcr,null]),'FCR = interval feed / estimated biomass gain. Feed dates exclude starting weigh day and include ending weigh day; assumes end-of-day weights. Sample-based estimates only. EPEF withheld: requires validated cumulative cycle FCR, age and livability. Select whole flock scope.')
  psection('Layer performance',['Flock','Eggs','Damaged %','Eggs per 100 observed bird-days','Feed kg/dozen','Hen-day %','Hen-housed %'],perf.filter(p=>p.layer).map(p=>[p.f.name,p.eggTotal,ratio(p.damage,p.eggTotal,100),p.observedRate,p.fullCons&&p.eggCoverage?ratio(p.totalFeed,p.eggTotal,12):null,null,null]),'Egg register only. Observed birds are not confirmed laying hens; hen-day and hen-housed rates are withheld until hen-specific denominators are available. Feed per dozen requires matching complete coverage.')
  psection('Nutritional efficiency',['Flock','Feed kg','Water L','Recorded water/feed L/kg','Feed g/bird/day','Water ml/bird/day'],perf.map(p=>[p.f.name,p.totalFeed,p.totalWater,ratio(p.totalWater,p.totalFeed),p.fullCons?ratio(p.totalFeed,p.birdDays,1000):null,p.fullCons?ratio(p.totalWater,p.birdDays,1000):null]),'One selected consumption source only. Per-bird daily rates require complete coverage and a reconciled closed flock. Recorded ratios are not proof of full-period intake.')
  psection('Growth and uniformity',['Date','Flock','Sample mean kg','Individual count','Uniformity ±10%','CV %','Stored target kg','Deviation %'],weights.map(r=>{const xs=Array.isArray(r.individual_weights_kg)?r.individual_weights_kg.map(num):[];const ok=xs.length>=2&&xs.length===num(r.sample_size)&&xs.every(x=>x>0);const mu=ok?xs.reduce((a,b)=>a+b,0)/xs.length:null;return [r.weighed_on,fl(r.flock_id),ratio(num(r.net_weight_kg),num(r.sample_size)),ok?xs.length:null,ok?100*xs.filter(x=>Math.abs(x-mu)<=mu*.1+1e-10).length/xs.length:null,ok?100*Math.sqrt(xs.reduce((t,x)=>t+(x-mu)**2,0)/(xs.length-1))/mu:null,r.weight_assessment?.target_weight_kg,r.weight_assessment?.deviation_pct]}),'Uniformity is the percentage within ±10% of sample mean; CV uses sample standard deviation. Individual weights required. MAAIF values are stored assessments, not newly inferred targets.')
  psection('Population performance',['Flock','Current whole-flock birds','Period deaths','Period removals','Closed flock verified','Period mortality %','Livability %'],perf.map(p=>[p.f.name,p.n,p.deadCount,p.removals,p.closed?'Yes':'Not established',p.closed?0:null,p.closed?100:null]),'Only closed flocks with unchanged reconciled population qualify for rates here. Historical opening/closing counts and movement-adjusted mortality are withheld where not established. Current counts are snapshots.')
  psection('Environmental statistics',['Device','Readings','Min °C','Mean °C','Max °C','Min RH %','Mean RH %','Max RH %'],devices.map(dev=>{const rs=readings.filter(r=>r.device_id===dev.id);const stats=k=>{const xs=rs.map(r=>num(r[k])).filter(x=>x!==null);return xs.length?[xs.reduce((a,b)=>Math.min(a,b)),xs.reduce((a,b)=>a+b,0)/xs.length,xs.reduce((a,b)=>Math.max(a,b))]:[null,null,null]};return [dev.name,rs.length,...stats('temperature'),...stats('humidity')]}),`${sim?'Simulated':'Physical'} readings only. Sample means are not time-weighted. Age-specific excursions require validated exposure and thresholds.`)
  psection('Comparative performance',['Flock','Category','Estimated FCR','ADG g/day','Eggs per 100 observed bird-days','Water/feed L/kg'],perf.map(p=>[p.f.name,p.b?.category,p.broiler?p.fcr:null,p.adg,p.layer?p.observedRate:null,ratio(p.totalWater,p.totalFeed)]),'Compare only like categories, ages, measurement intervals and coverage. No automatic ranking.')
  psection('Calculation eligibility',['Flock','FCR eligibility','Consumption coverage','Egg coverage','Notes'],perf.map(p=>[p.f.name,p.broiler?(p.fcr===null?'Unavailable':'Estimated'):'Not applicable',p.fullCons?'Complete under closed-flock assumptions':'Not established',p.eggCoverage?'Complete under closed-flock assumptions':'Not established',p.reasons.join('; ')||'Check measurement timing and sample representativeness']),'A dash means unavailable, not zero. No values are invented. Source errors disable export as before.')

  const statistical=[]
  for(const p of perf) {
    if(!p.closed || errors[source]) continue
    const rs=cons.filter(r=>r.flock_id===p.f.id)
    for(const pid of new Set(rs.map(r=>r.pen_id))) {
      const records=rs.filter(r=>r.pen_id===pid).sort((a,b)=>a.record_date.localeCompare(b.record_date))
      if(records.length<6 || !unique(records,r=>r.record_date)) continue
      const tail=records.slice(-8)
      if(!tail.every((r,i)=>!i||daysBetween(tail[i-1].record_date,r.record_date)===1)) continue
      if(source==='ledger' && !tail.every(r=>num(r.observation_hours)===24 && num(r.population_observed)===num(placements.find(x=>x.flock_id===p.f.id&&x.pen_id===pid)?.bird_count))) continue
      for(const [key,label] of [['feed_consumed_kg','Feed kg'],['water_consumed_l','Water L']]) {
        const xs=tail.map(r=>num(r[key])); if(xs.some(v=>v===null||v<0)) continue
        const history=xs.slice(0,-1), latest=xs.at(-1), z=zscore(history,latest)
        statistical.push({id:p.f.id,row:[p.f.name,pn(pid),tail.at(-1).record_date,label,history.length,latest,z,z===null?'No variation in baseline':Math.abs(z)>=2?'Review':'Within screening band']})
      }
    }
  }
  psection('Statistical screening',['Flock','Pen','Date','Metric','Baseline days','Latest','Z-score','Screening'],statistical.map(x=>x.row),'Latest observation versus 5–7 preceding consecutive days, sample standard deviation. |Z| ≥ 2 is an exploratory BroodWatch rule, not a validated disease threshold. Closed flock and comparable daily observations required.')
  const riskRows=perf.map(p=>{
    const checks=statistical.filter(x=>x.id===p.f.id), signal=label=>{const a=checks.filter(x=>x.row[3]===label&&x.row[6]!==null);return a.length?a.some(x=>Math.abs(x.row[6])>=2):null}
    const death= p.deadCount>0?true:p.closed&&p.deadCount===0?false:null
    const latest=weights.filter(r=>r.flock_id===p.f.id).sort((a,b)=>b.weighed_on.localeCompare(a.weighed_on))[0]
    const dev=num(latest?.weight_assessment?.deviation_pct)
    const growth=errors.weights||dev===null?null:dev < -10
    const flags=[[signal('Feed kg'),25],[signal('Water L'),25],[death,20],[growth,10],[null,20]]
    const covered=flags.reduce((t,[v,w])=>t+(v===null?0:w),0), points=flags.reduce((t,[v,w])=>t+(v===true?w:0),0)
    const score=covered?Math.round(points/covered*100):null
    return [p.f.name,score,covered+'%',flags[0][0]===null?'Unknown':flags[0][0]?'Review':'No flag',flags[1][0]===null?'Unknown':flags[1][0]?'Review':'No flag',death===null?'Unknown':death?'Recorded deaths':'No flag',growth===null?'Unknown':growth?'Below target':'No flag','Unknown',covered<60?'Insufficient coverage':score>=50?'Priority review':score>0?'Review':'No flags in assessed factors']
  })
  psection('Flock risk screening',['Flock','Screening score /100','Evidence coverage','Feed','Water','Mortality','Growth','Environment','Action'],riskRows,'Experimental weighted screening: feed 25, water 25, mortality 20, growth 10, environment 20. Score normalised over known factors only; coverage shown separately. Environment withheld because historical flock exposure is not established. Not a probability of disease or mortality. Inspect birds and consult a veterinarian for illness or unusual deaths.')
  const forecastRows=perf.map(p=>{
    const rs=weights.filter(r=>r.flock_id===p.f.id), dates=[...new Set(rs.map(r=>r.weighed_on))].sort()
    const points=dates.map(day=>{const a=rs.filter(r=>r.weighed_on===day);const r=a[0];return {day,value:a.length===1&&num(r.sample_size)>0&&num(r.sample_size)<=p.n&&(!r.pen_id||placements.filter(x=>x.flock_id===p.f.id&&num(x.bird_count)>0).length===1&&placements.some(x=>x.flock_id===p.f.id&&x.pen_id===r.pen_id&&num(x.bird_count)>0))?ratio(num(r.net_weight_kg),num(r.sample_size)):null}})
    const fit=p.broiler&&p.closed&&!errors.weights&&points.every(x=>x.value>0)?regression(points):null
    const last=points.at(-1), t=num(target), horizon=fit&&fit.slope>0&&fit.r2>=0.7&&t>0?Math.max(0,Math.ceil((t-fit.fitted)/fit.slope)):null
    return [p.f.name,points.length,last?.day,last?.value,fit?fit.slope*1000:null,fit?.r2,t,horizon!==null&&horizon<=14?horizon:null,horizon!==null&&horizon<=14?shift(last.day,horizon):null,horizon!==null&&horizon<=14?'Short-term estimate':'Unavailable / beyond 14-day horizon']
  })
  psection('Growth forecast',['Flock','Dates','Last weighing','Latest kg','Trend g/day','R²','Target kg','Days from last weighing','Projected date','Status'],forecastRows,'Ordinary least squares on at least three comparable dated weights in a closed meat flock. Positive slope, R² ≥ 0.70 and maximum 14-day projection required. Target is user-entered, not a market guarantee. R² is fit quality, not forecast accuracy.')
  const planRows=perf.map(p=>{
    const b=p.b, age=b?.hatch_date?daysBetween(b.hatch_date,today()):null, week=age!==null&&age>=0?Math.floor(age/7)+1:null
    const compatible=flock===p.f.id&&(p.layer?programme==='layer':p.broiler&&['pellet','mash','dual'].includes(programme))
    const schedule=!errors.batches&&!errors.flocks&&compatible&&whole&&!p.f.archived_at&&p.n>0?PLAN_FEED[programme]:null
    const dailyTarget=week&&schedule?schedule[week-1]:null
    const dailyKg=dailyTarget!=null?dailyTarget*p.n/1000:null
    const weekKg=schedule&&week&&Array.from({length:7},(_,i)=>schedule[Math.floor((age+i)/7)]).every(v=>v!=null)?Array.from({length:7},(_,i)=>schedule[Math.floor((age+i)/7)]).reduce((a,b)=>a+b,0)*p.n/1000:null
    return [p.f.name,p.n,week,schedule?PLAN_REF[programme]:null,dailyTarget,dailyKg,weekKg,dailyKg!==null&&num(waterRatio)>0?dailyKg*num(waterRatio):null]
  })
  psection('Feed and water planning',['Flock','Current birds','Age week today','Reference','g/bird/day','Feed kg today','Next 7 days kg','Scenario water L/day'],planRows,'Current-date planning, independent of report period. Select one flock and confirm programme manually; schedules from existing MAAIF recommendations (2019, Tables 26, 32–34). No extrapolation beyond schedule. Assumes constant current population. Water uses user-entered L/kg ratio, not a MAAIF water target. Whole flock only.')
  const fp=profitPlan(finance||{})
  psection('Batch profitability',['Scenario','Birds sold','Price UGX','Chicks UGX','Feed UGX','Other UGX'],fp?[['Manual scenario',num(finance.sold),num(finance.price),num(finance.chicks),num(finance.feed),num(finance.other)]]:[],'Manual planning scenario only; not stored financial transactions. Includes only entered costs. Independent of farm/date filters.',fp?[m('Revenue UGX',fp.revenue),m('Costs UGX',fp.cost),m('Profit UGX',fp.profit),m('Break-even UGX/bird',fp.breakEven),m('ROI %',fp.roi)]:[])
  psection('IoT reliability',['Device','Readings in period','Last in period (UTC)','Gap count > 3 min','Invalid readings','Age at report end (min)'],devices.map(dev=>{const rs=readings.filter(r=>r.device_id===dev.id).sort((a,b)=>a.received_at.localeCompare(b.received_at));const last=rs.at(-1)?.received_at;const cutoff=end===today()?Date.now():Date.parse(stamp(shift(end,1)));return [dev.name,rs.length,last,rs.filter((r,i)=>i&&Date.parse(r.received_at)-Date.parse(rs[i-1].received_at)>180000).length,rs.filter(r=>num(r.temperature)===null||num(r.humidity)===null||num(r.temperature)<-40||num(r.temperature)>80||num(r.humidity)<0||num(r.humidity)>100).length,last?Math.max(0,(cutoff-Date.parse(last))/60000):null]}),`${sim?'Simulated':'Physical'} readings only. Gaps are observed intervals, not proven outages; DHT22 nominal range checks are not calibration. No historical flock exposure inferred.`)

  // Include an alert summary without inferring resolution time from mutable updated_at.
  s['Alert history'].metrics.push(m('Acknowledged',alerts.filter(r=>r.status==='Acknowledged').length))

  if (report === REPORT_NAMES[13]) {
    return REPORT_NAMES.filter(n => n !== 'Comprehensive farm report').map(n => s[n])
  }
  return [s[report]]
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label>
      {label}
      <select className="range-select" value={value} onChange={e => onChange(e.target.value)}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  )
}

function ReportList({ report, onSelect }) {
  const groups=[['Overview', ['Farm overview','Comprehensive farm report']],['Production',REPORT_NAMES.slice(1,8)],['Monitoring',REPORT_NAMES.slice(8,13)],['Performance',REPORT_NAMES.slice(14,22)],['Decision support',REPORT_NAMES.slice(22)]]
  return <aside className="report-list bw-report-nav">{groups.map(([title,names])=><div key={title}><span className="bw-nav-label">{title}</span>{names.map(n=><button key={n} className={report===n?'selected':''} aria-current={report===n?'page':undefined} onClick={()=>onSelect(n)}>{n}<span>→</span></button>)}</div>)}</aside>
}

function ReportSection({ section }) {
  return (
    <section className="bw-report-section">
      <h3>{section.title}</h3>
      <div className="report-summary-grid">
        {section.metrics.map(([k, v]) => (
          <div key={k}><span>{k}</span><strong>{fmt(v)}</strong></div>
        ))}
      </div>
      <p className="report-copy">{section.note}</p>

      {section.chart?.data.length > 0 && (
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={section.chart.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" name={section.chart.label} fill="#286e56" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {section.rows.length ? (
        <>
          <div className="bw-report-table-wrap" tabIndex={0} role="region" aria-label={`${section.title} records`}>
            <table className="bw-report-table">
              <thead>
                <tr>{section.headings.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr>
              </thead>
              <tbody>
                {section.rows.slice(0, PREVIEW_ROWS).map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j} className={typeof v === 'number' ? 'bw-number' : ''}>{fmt(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {section.rows.length > PREVIEW_ROWS && (
            <p>Preview: first {PREVIEW_ROWS} of {section.rows.length} rows. Export includes all rows.</p>
          )}
        </>
      ) : (
        <p>No matching records.</p>
      )}
    </section>
  )
}

function ReportPreview({ report, meta, sections, ready, partial, onExport, onPrint }) {
  const canExport = ready && !partial

  return (
    <Panel
      title={report}
      className="report-preview"
      action={
        <div className="bw-report-actions">
          <button className="quiet-action" disabled={!canExport} onClick={onExport}><Download size={14} /> CSV</button>
          <button className="quiet-action" disabled={!canExport} onClick={onPrint}><Download size={14} /> Print / PDF</button>
        </div>
      }
    >
      <div className="report-brand">
        <span className="brand-mark"><Leaf size={18} /></span>
        <div>
          <strong>BroodWatch</strong>
          <small>FARM REPORT · {partial ? 'INCOMPLETE' : 'RECORDED DATA'}</small>
        </div>
        <span className="report-date">{today()}</span>
      </div>

      <h2>{report}</h2>
      <p className="report-subtitle">{meta}</p>

      {ready && sections.map(s => <ReportSection key={s.title} section={s} />)}
    </Panel>
  )
}

export function Reports({ farmId, farm, farms = [], onFarmChange } = {}) {
  const [available, setAvailable] = useState([])
  const [farmError, setFarmError] = useState('')
  const [local, setLocal] = useState('')
  const [report, setReport] = useState(REPORT_NAMES[0])
  const [period, setPeriod] = useState('Last 30 days')
  const [from, setFrom] = useState(() => shift(today(), -29))
  const [to, setTo] = useState(today)
  const [flock, setFlock] = useState('')
  const [house, setHouse] = useState('')
  const [pen, setPen] = useState('')
  const [source, setSource] = useState('ledger')
  const [sim, setSim] = useState(false)
  const [revision, setRevision] = useState(0)
  const [target,setTarget]=useState('2.5')
  const [programme,setProgramme]=useState('')
  useEffect(()=>setProgramme(''),[flock])
  const [waterRatio,setWaterRatio]=useState('')
  const [finance,setFinance]=useState({sold:'',price:'',chicks:'',feed:'',other:''})

  const end = period === 'Custom range' ? to : today()
  const start =
    period === 'Custom range' ? from
    : period === 'This month' ? end.slice(0, 8) + '01'
    : shift(end, period === 'Last 7 days' ? -6 : -29)

  const valid = Boolean(start && end && start <= end && end <= today() && start >= shift(end, -365))
  const requestedId = local || farmId || farm?.id
  const id = available.length ? (available.some(f=>f.id===requestedId) ? requestedId : available[0].id) : requestedId || farms[0]?.id || ''
  const includeSensors = ['Environment','Environmental statistics','IoT reliability','Comprehensive farm report','Data quality'].includes(report)

  const { loaded, error, setError } = useReportsData(id, start, end, valid, revision, includeSensors, sim)

  useEffect(() => { setLocal('') }, [farmId, farm?.id])
  useEffect(() => { setFlock(''); setHouse(''); setPen(''); setProgramme(''); setFinance({sold:'',price:'',chicks:'',feed:'',other:''}) }, [id])

  useEffect(() => {
    let live = true
    createClient()
      .from('farms')
      .select('id,name,district')
      .order('name')
      .then(r => { if (!live) return; if(r.error) setFarmError(r.error.message); else {setAvailable(r.data || []); setFarmError('')} })
      .catch(e=>{if(live)setFarmError(e.message)})
    return () => { live = false }
  }, [])

  const ready = Boolean(loaded && valid && id)
  const d = loaded?.data || {}
  const errors = loaded?.errors || {}
  const list = k => d[k] || []
  const partial = Object.keys(errors).length > 0

  const filters = { flock, house, pen, source, sim, start, end, target, programme, waterRatio, finance }

  const sections = useMemo(
    () => valid ? buildSections({ report, loaded, filters }) : [],
    [report, loaded, flock, house, pen, source, sim, start, end, target, programme, waterRatio, finance, valid]
  )

  const farmName = available.find(f => f.id === id) || farms.find(f => f.id === id) || farm
  const flockName = list('flocks').find(f => f.id === flock)?.name || 'All flocks'
  const houseName = list('houses').find(h => h.id === house)?.name || 'All houses'
  const penName = list('pens').find(p => p.id === pen)?.name || 'All pens'
  const meta = `${farmName?.name || 'Farm'} · ${start} to ${end} · ${flockName} · ${houseName} · ${penName}`

  function print() {
    if (!ready || partial) return
    const w = window.open('', '_blank')
    if (!w) { setError('Allow popups to print the report.'); return }

    const doc = w.document
    doc.title = 'BroodWatch — ' + report

    const style = doc.createElement('style')
    style.textContent =
      '@page{size:A4 landscape;margin:14mm}body{font:11px Arial;color:#183b30}h1{font-size:24px}h2{margin-top:24px}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #ccc;padding:6px;text-align:left;overflow-wrap:anywhere}thead{display:table-header-group}th{background:#eaf1e9;color:#285b46}tbody tr:nth-child(even){background:#f5f8f4}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}p{white-space:pre-wrap}'
    doc.head.append(style)

    const add = (tag, text, parent = doc.body) => {
      const el = doc.createElement(tag)
      el.textContent = text
      parent.append(el)
      return el
    }

    add('h1', 'BroodWatch | ' + report)
    add('p', meta)
    add('p', 'Generated ' + new Date().toISOString())

    for (const s of sections) {
      add('h2', s.title)
      for (const [k, v] of s.metrics) add('p', k + ': ' + fmt(v))
      add('p', s.note)

      const t = add('table', '')
      const h = add('thead', '', t)
      const tr = add('tr', '', h)
      s.headings.forEach(x => add('th', x, tr))
      const b = add('tbody', '', t)
      s.rows.forEach(r => {
        const row = add('tr', '', b)
        r.forEach(x => add('td', fmt(x), row))
      })
    }

    w.focus()
    w.print()
  }

  const pens = list('pens').filter(p => !house || p.house_id === house)

  return (
    <div className="intelligence-page bw-reports">
      <style>{REPORT_STYLES}</style>

      <ScreenHeader
        kicker="REPORTING"
        title="Reports"
        description="Production performance, statistical screening and farm planning — all in one reporting workspace."
        action={{ label: 'Refresh', icon: RefreshCw, onClick: () => setRevision(x => x + 1) }}
      />

      <FilterBar>
        <SelectField label="Farm" value={id} onChange={v => { setLocal(v); onFarmChange?.(v) }} options={(available.length ? available : farms.length ? farms : farm ? [farm] : []).map(f => [f.id, f.name])} />
        <SelectField label="Period" value={period} onChange={setPeriod} options={PERIOD_OPTIONS} />
        {period === 'Custom range' && (
          <>
            <label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
            <label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
          </>
        )}
        <SelectField label="Flock" value={flock} onChange={setFlock} options={[['', 'All flocks'], ...list('flocks').map(f => [f.id, f.name])]} />
        <SelectField label="House" value={house} onChange={v => { setHouse(v); setPen('') }} options={[['', 'All houses'], ...list('houses').map(h => [h.id, h.name])]} />
        <SelectField label="Pen" value={pen} onChange={setPen} options={[['', 'All pens'], ...pens.map(p => [p.id, p.name])]} />
        <SelectField label="Consumption source" value={source} onChange={setSource} options={SOURCE_OPTIONS} />
        <SelectField label="Sensor data" value={String(sim)} onChange={v => setSim(v === 'true')} options={SENSOR_OPTIONS} />
      </FilterBar>

      {['Growth forecast','Feed and water planning','Batch profitability','Comprehensive farm report'].includes(report) && <div className="bw-plan-controls">
        {(report==='Growth forecast'||report==='Comprehensive farm report')&&<label>Target market weight (kg)<input type="number" min="0.01" step="0.1" value={target} onChange={e=>setTarget(e.target.value)}/></label>}
        {(report==='Feed and water planning'||report==='Comprehensive farm report')&&<><SelectField label="Confirm feeding programme" value={programme} onChange={setProgramme} options={ [['','Not confirmed'],['layer','Commercial layer mash'],['pellet','Commercial broiler pellets'],['mash','Commercial broiler mash'],['dual','Improved meat birds']] }/><label>Scenario water ratio (L/kg)<input type="number" min="0" step="0.1" value={waterRatio} onChange={e=>setWaterRatio(e.target.value)}/></label></>}
        {(report==='Batch profitability'||report==='Comprehensive farm report')&&Object.entries({sold:'Birds sold',price:'Price per bird (UGX)',chicks:'Chick costs (UGX)',feed:'Feed costs (UGX)',other:'Other costs (UGX)'}).map(([k,label])=><label key={k}>{label}<input type="number" min="0" step={k==='sold'?1:'any'} value={finance[k]} onChange={e=>setFinance(v=>({...v,[k]:e.target.value}))}/></label>)}
      </div>}
      {farmError && <p role="alert">Farm lookup: {farmError}</p>}
      {error && <p role="alert">{error}</p>}
      {ready && !list('flocks').length && <p role="alert">No flocks returned for the selected farm. Check farm selection and account membership, then open Data quality.</p>}
      {!valid && <p role="alert">Choose a valid period of at most 366 days, ending today or earlier.</p>}
      {!id && <p>No accessible farm selected.</p>}
      {id && valid && !ready && !error && <p>Loading report sources…</p>}

      {partial && (
        <div role="alert">
          <strong>Incomplete report — export disabled</strong>
          {Object.entries(errors).map(([k, v]) => <p key={k}>{k}: {v}</p>)}
        </div>
      )}

      <div className="report-layout">
        <ReportList report={report} onSelect={setReport} />
        <ReportPreview
          report={report}
          meta={meta}
          sections={sections}
          ready={ready}
          partial={partial}
          onExport={() => exportCsv(sections, meta)}
          onPrint={print}
        />
      </div>
    </div>
  )
}