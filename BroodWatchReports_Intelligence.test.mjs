import assert from 'node:assert/strict'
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


assert.equal(regression([{day:'2026-01-01',value:1},{day:'2026-01-02',value:2},{day:'2026-01-03',value:3}]).slope,1)
assert.equal(regression([{day:'2026-01-01',value:1}]),null)
assert.equal(zscore([1,1,1,1,1],2),null)
assert.equal(zscore([1,2,3,4,5],3),0)
assert.equal(profitPlan({sold:'190',price:'18000',chicks:'600000',feed:'1500000',other:'400000'}).profit,920000)
assert.equal(profitPlan({sold:'',price:'1',chicks:'0',feed:'0',other:'0'}),null)
assert.equal(PLAN_FEED.dual[3]*200/1000,15.6)
console.log('7 assertions passed')
