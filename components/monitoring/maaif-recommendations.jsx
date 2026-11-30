'use client'

import { useEffect, useMemo, useState } from 'react'
import { Activity, BookOpen, CheckCircle2, CircleAlert, Clock3, ExternalLink, Info, ShieldCheck } from 'lucide-react'
import { ScreenHeader, StatePill, Metric, FilterBar } from '../shared/intelligence-ui'
import { createClient } from '@/lib/supabase/client'

const MANUAL_PATH = '/references/maaif-poultry-manual.pdf'
const PAGE_SIZE = 500

const REFERENCE_TABLES = {
  layer: [11, 17, 25, 32, 37, 42, 46, 50, 54, 58, 61, 64, 67, 70, 73, 76, 80, 87, 90, 95],
  pellet: [23, 54, 80, 127, 135],
  mash: [20, 42.9, 81.4, 125.7, 160, 174.2],
  dual: [15, 29, 47, 78, 104, 122, 144, 150, 162, 178],
}

const REFERENCE_SOURCES = {
  layer: 'Table 26, p. 62',
  pellet: 'Table 32, p. 69',
  mash: 'Table 33, p. 69',
  dual: 'Table 34, p. 71',
}

const PROGRAMME_OPTIONS = {
  Layer: [['layer', 'Commercial layer mash programme']],
  Broiler: [['pellet', 'Commercial broiler pellet'], ['mash', 'Commercial broiler mash'], ['dual', 'Improved dual-purpose meat programme']],
}

const FILTERS = ['All recommendations', 'MAAIF reference', 'Calculated comparison']

const SUMMARY_STATES = [
  ['Within reference range', CheckCircle2, 'sage'],
  ['Needs attention', CircleAlert, 'gold'],
  ['Insufficient data', Info, 'slate'],
  ['Not applicable', Activity, 'slate'],
]

const FEED_SCREENING_BAND = 10
const WEIGHT_REVIEW_STATUSES = ['underweight', 'above_target']
const WEIGHT_OK_STATUSES = ['within_range', 'within_target', 'on_target']
const VALID_WEIGHT_STATUSES = [...WEIGHT_REVIEW_STATUSES, ...WEIGHT_OK_STATUSES]

const today = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

const fmt = n => Number(n).toFixed(1)
const daysBetween = (a, b) => (Date.parse(a) - Date.parse(b)) / 86400000

async function fetchPaged(db, table, farmId) {
  const rows = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const r = await db.from(table).select('*').eq('farm_id', farmId).order('id').range(offset, offset + PAGE_SIZE - 1)
    if (r.error) throw new Error(`${table}: ${r.error.message}`)
    rows.push(...r.data)
    if (r.data.length < PAGE_SIZE) return rows
  }
}

async function fetchMaaifData(farmId) {
  const db = createClient()
  const [flocks, batches, ledger, weights, pens] = await Promise.all([
    fetchPaged(db, 'flocks', farmId),
    fetchPaged(db, 'batches', farmId),
    fetchPaged(db, 'feed_water_allocations', farmId),
    fetchPaged(db, 'weight_records', farmId),
    fetchPaged(db, 'pens', farmId),
  ])
  return { id: farmId, flocks, batches, ledger, weights, pens, at: new Date() }
}

function useMaaifData(farmId) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!farmId) return
    let active = true
    setData(null)
    setError('')

    fetchMaaifData(farmId)
      .then(result => { if (active) setData(result) })
      .catch(e => { if (active) setError(e.message) })

    return () => { active = false }
  }, [farmId, revision])

  return { data: data?.id === farmId ? data : null, error, refresh: () => setRevision(x => x + 1) }
}

function toneFor(state) {
  if (state === 'Needs attention') return 'gold'
  if (state === 'Within reference range') return 'sage'
  return 'slate'
}

const WATER = {layer:[[20,30],[40,50],[50,60],[60,70],[70,80],[80,100],[100,120],[120,130],[130,140],[150,160],[160,165],[165,170],[170,175],[175,180],[180,190],[190,195],[195,200],[205,210],[210,220],[220,230]], broiler:[[40,50],[60,80],[100,120],[140,160],[180,200],[210,230]]}
const WEIGHTS = {layer:[60,120,190,275,360,450,540,630,720,810,900,1000,1095,1180,1265,1350,1425,1475,1500],pellet:[160,435,760,1290,1750],mash:[150,375,705,1140,1600,2000],dual:[134,238,393,540,1200,1300,1850,2000,2400,2500]}
const num = x => x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x)) ? Number(x) : NaN
const positive = x => Number.isFinite(num(x)) && num(x)>0
const ageAt = (date,batch) => batch.hatch_date ? daysBetween(date,batch.hatch_date) : NaN
const weekAt = (date,batch) => Math.floor(ageAt(date,batch)/7)+1
function programmeFor(batch) {
  const p=String(batch.feeding_programme||'').trim().toLowerCase()
  if(batch.category==='Layer' && ['layer mash','commercial layer mash','commercial layer mash programme'].includes(p)) return 'layer'
  if(batch.category==='Broiler') {
    if(['broiler pellets','broiler pellet','commercial broiler pellet'].includes(p)) return 'pellet'
    if(['broiler mash','commercial broiler mash'].includes(p)) return 'mash'
    if(['improved dual-purpose meat programme','dual-purpose meat','improved meat birds'].includes(p)) return 'dual'
  }
  return ''
}
function reference(programme,week,metric) {
  if(!Number.isInteger(week)||week<1) return null
  if(metric==='weight') return WEIGHTS[programme]?.[week-1] ?? null
  if(programme==='layer' && week>=20 && week<=80) return metric==='water' ? [220,230] : 95
  if(metric==='water') return (programme==='layer'?WATER.layer: ['pellet','mash'].includes(programme)?WATER.broiler:[])?.[week-1] ?? null
  return REFERENCE_TABLES[programme]?.[week-1] ?? null
}
function assessRow(row,batch,programme,metric) {
  const week=weekAt(row.record_date,batch), target=reference(programme,week,metric)
  const amount=num(row[metric==='feed'?'feed_consumed_kg':'water_consumed_l']), n=num(row.population_observed)
  if(num(row.observation_hours)!==24 || !Number.isInteger(n)||n<=0||!Number.isFinite(amount)||amount<0||target===null) return null
  const actual=amount*1000/n
  const deviation=metric==='feed'?(actual-target)/target*100:null
  const status=metric==='feed'?(Math.abs(deviation)>10?'Needs attention':'Within reference range'):(actual<target[0]||actual>target[1]?'Needs attention':'Within reference range')
  return {actual,target,deviation,status,n,amount,week,date:row.record_date,pen:row.pen_id}
}
function buildConsumptionCards(farmId,flock,batch,data,confirmed,metric) {
  const key=`${farmId}:${flock.id}`, programme=confirmed[key] ?? programmeFor(batch)
  const rows=data.ledger.filter(r=>r.flock_id===flock.id&&r.record_date<=today())
  const pens=[...new Set(rows.map(r=>r.pen_id))]
  const scope=pens.length?pens:[null]
  return scope.map((pen,i)=>{
    const history=rows.filter(r=>r.pen_id===pen).sort((a,b)=>b.record_date.localeCompare(a.record_date))
    const latest=history[0], unique=r=>history.filter(x=>x.record_date===r.record_date).length===1
    const result=latest&&unique(latest)?assessRow(latest,batch,programme,metric):null
    const recent=history.filter(r=>daysBetween(today(),r.record_date)<=6&&unique(r)).map(r=>assessRow(r,batch,programme,metric)).filter(Boolean)
    const stale=latest&&daysBetween(today(),latest.record_date)>1
    const state=!result||stale?'Insufficient data':result.status
    const low=result&&(metric==='feed'?result.deviation< -10:result.actual<result.target[0])
    const action=!result?'Confirm programme, hatch date, recorded population and one complete 24-hour ledger entry per pen/day.':stale?'Record a current observation before acting on this historical comparison.':state==='Within reference range'?'Continue monitoring; a reference match does not rule out illness.':low?'Check access to feeders and drinkers, supply interruptions, heat stress and signs of illness. Verify measurements and consult a poultry professional if persistent.':'Check spillage, leaks, measurement accuracy and environmental conditions before changing supply.'
    const unit=metric==='feed'?'g':'mL', totalUnit=metric==='feed'?'kg':'L'
    return {id:`${flock.id}-${metric}-${i}`,flock:flock.name,type:'Calculated comparison',title:metric==='feed'?'Feed consumption assessment':'Water consumption assessment',state,key,programme,category:batch.category,values:[['Pen',data.pens.find(p=>p.id===pen)?.name||pen||'No observation'],['Observation',latest?.record_date||'—'],['Age week',result?.week??'—'],['Observed birds',result?.n??'—'],[`Actual ${unit}/bird/day`,result?fmt(result.actual):'—'],[`Reference ${unit}/bird/day`,result?(Array.isArray(result.target)?result.target.join('–'):result.target):'—'],['Actual total',result?`${fmt(result.amount)} ${totalUnit}`:'—'],['Reference total',result?`${Array.isArray(result.target)?result.target.map(t=>fmt(t*result.n/1000)).join('–'):fmt(result.target*result.n/1000)} ${totalUnit}`:'—'],['Deviation',result?.deviation!=null?fmt(result.deviation)+'%':'—'],['Valid days (last 7)',recent.length],['Days outside band',recent.filter(r=>r.status==='Needs attention').length],['Mean per bird (valid days)',recent.length?fmt(recent.reduce((a,r)=>a+r.actual,0)/recent.length)+' '+unit:'—']],explanation:`Pen-level comparison only. ${stale?'Latest observation is older than yesterday. ':''}${metric==='feed'?'±10% is a BroodWatch screening band, not a MAAIF tolerance.':'Water ranges are general references; temperature and bird condition affect demand.'} Historical days are evaluated at their own age.`,action,source:metric==='water'?(programme==='layer'?'Table 26, p. 62':['pellet','mash'].includes(programme)?'Table 31, p. 69':'No applicable water reference'):REFERENCE_SOURCES[programme]||'Programme not confirmed'}
  })
}
function buildWeightCard(flock,batch,data,programme) {
  const latest=data.weights.filter(w=>w.flock_id===flock.id&&w.weighed_on<=today()).sort((a,b)=>b.weighed_on.localeCompare(a.weighed_on)||String(b.created_at).localeCompare(String(a.created_at)))[0]
  const age=latest?ageAt(latest.weighed_on,batch):NaN, week=Math.floor(age/7), target=reference(programme,week,'weight'), n=num(latest?.sample_size), net=num(latest?.net_weight_kg), pop=num(latest?.population_at_weighing)
  const valid=target!==null&&Number.isInteger(n)&&n>0&&positive(net)&&Number.isInteger(pop)&&pop>=n&&n>=Math.ceil(pop*.1)&&age%7===0
  const actual=valid?net/n:null, deviation=valid?(actual-target/1000)/(target/1000)*100:null
  const state=!valid?'Insufficient data':Math.abs(deviation)>10?'Needs attention':'Within reference range'
  return {id:`${flock.id}-weight`,flock:flock.name,type:'Calculated comparison',title:'Growth assessment',state,values:[['Weighed on',latest?.weighed_on||'—'],['Completed weeks',Number.isFinite(week)?week:'—'],['Sample birds',latest?.sample_size??'—'],['Population at weighing',latest?.population_at_weighing??'—'],['Observed mean kg',positive(net)&&positive(n)?(net/n).toFixed(3):'—'],['Target kg',target===null?'—':(target/1000).toFixed(3)],['Deviation',valid?fmt(deviation)+'%':'—']],explanation:'Recomputed from recorded net weight and sample size. Comparison requires an exact end-of-week observation and a sample of at least 10% of recorded population (BroodWatch screening rule). Latest sample only, not a whole-flock estimate.',action:!valid?'Check programme, age, sample coverage and weigh at the end of a reference week.':state==='Needs attention'?'Repeat representative weighing and investigate feed access, water and health.':'Continue representative weighing.',source:REFERENCE_SOURCES[programme]||'Programme not confirmed'}
}
function buildPlan(farmId,flock,batch,confirmed) {
 const key=`${farmId}:${flock.id}`,programme=confirmed[key]??programmeFor(batch),week=weekAt(today(),batch),n=num(flock.current_count),feed=reference(programme,week,'feed'),water=reference(programme,week,'water')
 const next=Array.from({length:7},(_,i)=>{const d=new Date(Date.parse(today())+i*86400000).toISOString().slice(0,10);return reference(programme,weekAt(d,batch),'feed')})
 return {id:`${flock.id}-plan`,flock:flock.name,type:'MAAIF reference',title:'Daily requirements and seven-day plan',state:'Not applicable',key,programme,category:batch.category,values:[['Live birds',n],['Age week',Number.isFinite(week)?week:'—'],['Feed today',feed&&positive(n)?fmt(feed*n/1000)+' kg':'—'],['Water today',water&&positive(n)?water.map(x=>fmt(x*n/1000)).join('–')+' L':'—'],['Next 7 days feed',next.every(x=>x!==null)&&positive(n)?fmt(next.reduce((a,b)=>a+b,0)*n/1000)+' kg':'—']],explanation:'Planning estimate using current population held constant, with age-specific targets for each future day. No extrapolation outside published reference weeks.',action:'Use as a planning reference, not a prescription. Confirm feed programme and actual flock needs.',source:REFERENCE_SOURCES[programme]||'Programme not confirmed'}
}
const REFERENCE_CARD = {
  id: 'reference',
  flock: 'All flocks',
  type: 'MAAIF reference',
  title: 'Choose the correct feeding programme',
  state: 'Not applicable',
  values: [
    ['Commercial layers', 'Table 26'],
    ['Commercial broilers', 'Tables 32–33'],
    ['Improved meat birds', 'Table 34'],
  ],
  explanation: 'Table 23 concerns female Cobb 500 breeder stock, not ordinary commercial layers. References are programme-specific.',
  action: 'Confirm breed, production purpose and feed form before selecting a comparison.',
  source: 'MAAIF (2019), pp. 57, 62, 69, 71',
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

function ReferenceBanner() {
  return (
    <div className="reference-banner">
      <span><BookOpen size={17} /></span>
      <div>
        <strong>Manual guidance is flock-specific.</strong>
        <p>Saved programmes are recognised automatically when unambiguous. Temporary overrides do not change flock settings.</p>
      </div>
      <StatePill tone="blue">MAAIF 2019 references</StatePill>
    </div>
  )
}

function AdvisoryOverview({ ready, visible }) {
  return (
    <div className="advisory-overview">
      {SUMMARY_STATES.map(([state, Icon, tone]) => (
        <Metric
          key={state}
          label={state}
          value={ready ? visible.filter(c => c.state === state).length : '—'}
          detail="Displayed assessments"
          icon={Icon}
          tone={tone}
        />
      ))}
    </div>
  )
}

function AdvisoryCard({ card, confirmed, onConfirmProgramme }) {
  return (
    <article className="advisory-item">
      <div className="advisory-card-head">
        <span className="advisory-source-label">{card.type}</span>
        <StatePill tone={toneFor(card.state)}>{card.state}</StatePill>
      </div>

      <h2>{card.title}</h2>
      <p className="advisory-flock">{card.flock}</p>

      {card.key && (
        <SelectField
          label="Confirm programme"
          value={card.programme}
          onChange={v => onConfirmProgramme(card.key, v)}
          options={[['', 'Not confirmed'], ...(PROGRAMME_OPTIONS[card.category] || [])]}
        />
      )}

      <div className="advisory-values">
        {card.values.map(([label, value]) => (
          <div key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>

      <div className="advisory-explanation">
        <span>What this means</span>
        <p>{card.explanation}</p>
      </div>

      <div className="advisory-action">
        <span><CheckCircle2 size={15} /></span>
        <p><strong>Suggested check</strong>{card.action}</p>
      </div>

      <div className="advisory-citation">
        <BookOpen size={14} />
        <span>{card.source}</span>
        <a href={MANUAL_PATH} target="_blank" rel="noreferrer" aria-label="Open reference manual">
          <ExternalLink size={13} />
        </a>
      </div>
    </article>
  )
}

export function MAAIFRecommendations({ farmId, farm, farms = [], onFarmChange }) {
  const [available, setAvailable] = useState([])
  const [farmError, setFarmError] = useState('')
  const [farmLoading, setFarmLoading] = useState(true)
  const [local, setLocal] = useState('')
  const [flock, setFlock] = useState('')
  const [filter, setFilter] = useState('All recommendations')
  const [confirmed, setConfirmed] = useState({})

  const id = local || farmId || farm?.id || farms[0]?.id || available[0]?.id || ''
  const { data, error, refresh } = useMaaifData(id)

  useEffect(() => { setLocal('') }, [farmId, farm?.id])
  useEffect(() => { setFlock('') }, [id])

  useEffect(() => {
    let active = true
    createClient()
      .from('farms')
      .select('id,name')
      .order('name')
      .then(r => { if (active) { if(r.error) setFarmError(r.error.message); else setAvailable(r.data || []); setFarmLoading(false) } }, e => { if(active) {setFarmError(e.message);setFarmLoading(false)} })
    return () => { active = false }
  }, [])

  const ready = Boolean(data)
  const activeFlocks = ready ? data.flocks.filter(f => !f.archived_at && f.current_count > 0) : []

  const cards = useMemo(() => {
    if (!ready) return []
    const out = []

    for (const f of activeFlocks.filter(f => !flock || f.id === flock)) {
      const batch = data.batches.find(b => b.id === f.batch_id) || {}
      out.push(buildPlan(id, f, batch, confirmed))
      out.push(...buildConsumptionCards(id, f, batch, data, confirmed, 'feed'))
      out.push(...buildConsumptionCards(id, f, batch, data, confirmed, 'water'))
      out.push(buildWeightCard(f, batch, data, confirmed[`${id}:${f.id}`] ?? programmeFor(batch)))
    }

    out.push(REFERENCE_CARD)
    return out
  }, [ready, data, activeFlocks, flock, confirmed, id])

  const visible = cards.filter(c => filter === 'All recommendations' || c.type === filter)

  function changeFarm(next) {
    setLocal(next)
    onFarmChange?.(next)
  }

  function confirmProgramme(key, programme) {
    setConfirmed(old => ({ ...old, [key]: programme }))
  }

  const farmOptions = available.length ? available : farms.length ? farms : farm ? [farm] : []

  return (
    <div className="intelligence-page">
      <ScreenHeader
        kicker="ADVISORY CENTRE"
        title="MAAIF recommendations"
        description="Programme-specific reference comparisons using recorded farm observations."
      />

      <ReferenceBanner />

      <FilterBar>
        <SelectField
          label="Farm"
          value={id}
          onChange={changeFarm}
          options={farmOptions.map(f => [f.id, f.name])}
        />
        <SelectField
          label="Flock"
          value={flock}
          onChange={setFlock}
          options={[['', 'All active flocks'], ...activeFlocks.map(f => [f.id, f.name])]}
        />
        <SelectField
          label="Category"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map(x => [x, x])}
        />
        <span className="intel-filter-spacer" />
        <button className="quiet-action" onClick={refresh}>Refresh</button>
        <span className="last-evaluated">
          <Clock3 size={13} />{ready ? data.at.toLocaleString('en-GB') : 'Not evaluated'}
        </span>
      </FilterBar>

      {error && <p role="alert">{error}</p>}
      {!ready && id && !error && <p>Loading farm observations…</p>}
      {farmError && <p role="alert">Farm lookup: {farmError}</p>}
      {!id && !farmError && <p>{farmLoading?'Loading farms…':'Select or create a farm.'}</p>}
      {ready && !activeFlocks.length && <p>No active flocks found.</p>}

      <AdvisoryOverview ready={ready} visible={visible} />

      <div className="advisory-list">
        {visible.map(card => (
          <AdvisoryCard
            key={card.id}
            card={card}
            confirmed={confirmed}
            onConfirmProgramme={confirmProgramme}
          />
        ))}
      </div>

      <p className="intel-disclaimer">
        <ShieldCheck size={14} /> Screening only; not veterinary diagnosis. Ledger population and measurement duration must be accurate.
      </p>
    </div>
  )
}