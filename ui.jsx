import React,{createContext,useContext,useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {CarFront,CalendarDays,History,Users,ChartColumn,LogOut,RefreshCw,Plus,ChevronRight,FileDown,LockKeyhole,X,ArrowRight,Gauge,Check} from 'lucide-react'
import {dictionary} from './words'

const languages=['en','ru','kk']
const Locale=createContext(null)
function Interface(){
  const [lang,setLang]=useState(languages.includes(localStorage.lang)?localStorage.lang:'en')
  useEffect(()=>{
    localStorage.lang=lang
    document.documentElement.lang=lang
  },[lang])
  const stamp=value=>new Date(value).toLocaleString(lang==='kk'?'ru-RU':lang,{
    day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',
    hour12:false,timeZone:'Asia/Almaty'
  })
  return <Locale.Provider value={{lang,setLang,t:dictionary(lang),stamp}}><App/></Locale.Provider>
}
const money=n=>n.toLocaleString('ru-RU')+' ₸'
const code=id=>'DP-'+String(id).padStart(4,'0')
const fields=form=>Object.fromEntries(new FormData(form))
const Brand=()=> <div className="brand"><Gauge size={31}/> Drive<span>Pro</span></div>

function Languages(){
  const {lang,setLang}=useContext(Locale)
  return <div className="languages">{languages.map(l=><button type="button" key={l} aria-pressed={l===lang} className={l===lang?'on':''} onClick={()=>setLang(l)}>{l.toUpperCase()}</button>)}</div>
}
function Input({id,type='text',...props}){
  const {t}=useContext(Locale)
  return <label>{t[id]}<input name={id} type={type} required {...props}/></label>
}
function Account({register}){
  return <>{register&&<Input id="name" maxLength={60}/>}<Input id="email" type="email"/><Input id="password" minLength={8} type="password"/></>
}
function Auth({send}){
  const {t}=useContext(Locale)
  const [register,setRegister]=useState(false)
  return <div className="auth">
    <div className="photo"><Brand/><div><div className="eyebrow">DrivePro / Auto Service</div><h1>{t.tagline}</h1></div></div>
    <main><Languages/><section>
      <h2>{register?t.join:t.welcome}</h2>
      <form onSubmit={async e=>{
        e.preventDefault()
        const data=fields(e.target)
        if(register && !await send('signup',data))return
        await send('login',data)
      }}>
        <Account register={register}/>
        <button className="primary">{register?t.signup:t.login}<ArrowRight/></button>
      </form>
      <button className="link" onClick={()=>setRegister(!register)}>{register?t.login:t.signup}</button>
      <div className="demo"><small>{t.demo}</small>
      {['admin','mechanic','customer'].map(role=><button key={role} onClick={()=>send('login',{email:role+'@drive.test',password:'Drive407!'})}>
        {t[role]}<ChevronRight/></button>)}</div>
    </section></main>
  </div>
}
function Customer({state}){
  const {t}=useContext(Locale)
  return state.user.role!=='customer'&&<label>{t.customer}<select name="customer" required defaultValue="">
    <option disabled value="">{t.select}</option>
    {state.people.filter(u=>u.role==='customer').map(u=><option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}
  </select></label>
}
function Vehicle({state}){
  return <><Customer state={state}/><Input id="vehicle" placeholder="Toyota Corolla · DEMO 01" maxLength={80}/><Input id="issue" maxLength={300}/></>
}
function Calendar({state,send,open}){
  const {t,lang,stamp}=useContext(Locale)
  const today=state.now.slice(0,10)
  const [day,setDay]=useState(today)
  const slots=Array.from({length:9},(_,i)=>day+'T'+String(i+9).padStart(2,'0')+':00:00')
  const available=slots.filter(slot=>slot>state.now&&!state.busy.includes(slot))
  async function book(event){
    event.preventDefault()
    const form=event.currentTarget
    if(await send('book',fields(form)))form.reset()
  }
  return <div className="columns">
    <section className="panel"><h3>{t.newVisit}</h3>
      <form onSubmit={book}>
        <Input id="date" type="date" min={today} value={day} onChange={e=>setDay(e.target.value)}/>
        <div className="week">{Array.from({length:7},(_,offset)=>{
          const date=new Date(today+'T00:00Z')
          date.setUTCDate(date.getUTCDate()+offset)
          const key=date.toISOString().slice(0,10)
          const names={en:'Mo Tu We Th Fr Sa Su',ru:'Пн Вт Ср Чт Пт Сб Вс',kk:'Дс Сс Ср Бс Жм Сб Жс'}
          return <button key={key} type="button" aria-pressed={key===day} onClick={()=>setDay(key)}>
            {names[lang].split(' ')[(date.getUTCDay()+6)%7]}<b>{date.getUTCDate()}</b>
          </button>
        })}</div>
        <div><small>{t.time} · UTC+5</small><div className="slots">{slots.map(slot=>
          <label key={slot}><input key={String(available.includes(slot))} name="slot" type="radio" required value={slot} disabled={!available.includes(slot)}/><span>{slot.slice(11,16)}</span></label>)}</div>
          {!available.length&&<p className="notice">{t.fullDay}</p>}</div>
        <Vehicle state={state}/><button disabled={!available.length} className="primary">{t.book}</button>
      </form>
    </section>
    <section className="panel"><h3>{t.visits}</h3>
      {!state.bookings.length&&<p>{t.none}</p>}
      {state.bookings.map(b=><div className="visit" key={b.id}>
        <strong>{stamp(b.slot+'+05:00')} · {b.vehicle}</strong><p>{b.name} · {b.issue}</p>
        {state.user.role!=='customer'&&<button onClick={()=>open('intake/'+b.id,{})}>{t.intake}</button>}
      </div>)}
    </section>
  </div>
}
function Quote({q}){
  const {t,lang,stamp}=useContext(Locale)
  return <div className="estimate"><div className="row"><small>QT-{q.id} · {t[q.expired?'expired':q.result]}</small>
    <a href={'/api/quotes/'+q.id+'.pdf?lang='+lang}><FileDown/>PDF</a></div>
    <strong className="price">{money(q.cost)}</strong><p>{q.description}</p>
    <small>{stamp(q.issued)} · {q.decided? t[q.result]+' '+stamp(q.decided):t.expiry+' '+stamp(q.expiry)}</small>
  </div>
}
function Detail({item,send,staff}){
  const {t,stamp}=useContext(Locale)
  const [revise,setRevise]=useState(false)
  const q=item.quotes[0], stage=item.stage
  const next={received:'diagnosing',approved:'repair',repair:'ready',ready:'closed'}[stage]
  const label={received:'diagnose',approved:'start',repair:'finish',ready:'close'}[stage]
  const stages=['received','diagnosing','waiting','repair','ready']
  const idx={rejected:2,approved:2,closed:4}[stage]??stages.indexOf(stage)
  const update=(action,data={})=>send('cases/'+item.id,{action,quote:q?.id,...data})
  function decide(action){
    if(window.confirm(t.confirm))update(action)
  }
  return <section className="panel detail">
    <div className="row"><small>{code(item.id)}</small><span className={'badge '+stage}>{t[stage]}</span></div>
    <h2>{item.vehicle}</h2><p>{item.name} · {item.issue}</p>
    <small>{t.updated} · {stamp(item.updated)}</small>
    <div className="track">{stages.map((s,i)=><span className={i<=idx?'done':''} key={s}>{i===2&&idx===2?t[stage]:t[s]}</span>)}</div>
    {q&&<Quote q={q}/>}
    {item.quotes.length>1&&<details><summary>{t.previous} ({item.quotes.length-1})</summary>{item.quotes.slice(1).map(old=><Quote key={old.id} q={old}/>)}</details>}
    {['waiting','rejected'].includes(stage)&&<p className="notice"><LockKeyhole/>{t.blocked}</p>}
    {!staff&&stage==='waiting'&&!q.expired&&<div className="buttons">
      <button className="primary" onClick={()=>decide('approved')}><Check/>{t.approve}</button>
      <button onClick={()=>decide('rejected')}>{t.reject}</button></div>}
    {staff&&next&&<button className="primary" onClick={()=>update(next)}>{t[label]}<ArrowRight/></button>}
    {staff&&stage==='waiting'&&!revise&&<button onClick={()=>setRevise(true)}>{t.revise}</button>}
    {staff&&(stage==='diagnosing'||stage==='rejected'||(revise&&stage==='waiting'))&&
      <form onSubmit={async e=>{e.preventDefault();if(await update('quote',fields(e.target)))setRevise(false)}}>
        <Input id="description" maxLength={450} defaultValue={q?.description}/>
        <Input id="cost" type="number" min="1" max="999999999" defaultValue={q?.cost}/>
        <button className="primary">{t.send}</button>
      </form>}
    <div className="activity"><h3>{t.events}</h3>
      {item.events.map(e=><div className="row" key={e.id}><span>{t[e.stage]}</span><small>{e.name} · {stamp(e.at)}</small></div>)}
    </div>
    {staff&&stage!=='closed'&&<button onClick={()=>update('call')}>{t.call} · {item.calls}</button>}
  </section>
}
function Orders({state,history,send,selected,setSelected}){
  const {t}=useContext(Locale)
  const items=state.repairs.filter(r=>(r.stage==='closed')===history)
  const item=items.find(r=>r.id===selected)||items[0]
  useEffect(()=>{
    if(item && item.id!==selected)setSelected(item.id)
  },[item?.id,selected,setSelected])
  if(!item)return <div className="panel blank"><CarFront size={42}/><h3>{history?t.archived:t.empty}</h3></div>
  return <div className="orders"><section className="list">
    {items.map(r=><button key={r.id} className={r===item?'chosen':''} onClick={()=>setSelected(r.id)}>
      <small>{code(r.id)} · {r.name}</small><strong>{r.vehicle}</strong><span className={'badge '+r.stage}>{t[r.stage]}</span>
    </button>)}</section>
    <Detail key={[item.id,item.stage,item.quotes[0]?.id].join('-')} item={item} send={send} staff={state.user.role!=='customer'}/>
  </div>
}
function Team({state,send}){
  const {t}=useContext(Locale)
  return <div className="columns"><section className="panel"><h3>{t.add}</h3>
    <form onSubmit={async e=>{e.preventDefault();const form=e.target;if(await send('staff',fields(form)))form.reset()}}>
      <Account register/><button className="primary">{t.add}</button>
    </form></section><section className="panel">{state.people.filter(p=>p.role!=='customer').map(p=>
      <div className="visit" key={p.id}><strong>{p.name} · {t[p.role]}</strong><p>{p.email}</p></div>)}</section></div>
}
function Analytics({state,send}){
  const {t,lang}=useContext(Locale)
  const quotes=state.repairs.flatMap(r=>r.quotes)
  const decisions=quotes.filter(q=>q.decided)
  const minutes=decisions.reduce((sum,q)=>sum+(Date.parse(q.decided)-Date.parse(q.issued))/60000,0)
  const closed=state.repairs.filter(r=>r.stage==='closed')
  const calls=closed.reduce((sum,r)=>sum+r.calls,0)
  const obs=state.observations
  const duration=value=>value<1?(value*60).toFixed(2)+(lang==='en'?' s':' с'):value.toFixed(2)+' '+t.minutes
  const metrics=[
    [t.average,decisions.length,duration(minutes/decisions.length),'−25%'],
    [t.calls,closed.length,(calls/closed.length).toFixed(2),'−30%'],
    [t.independent,obs.length,Math.round(100*obs.filter(o=>o.independent).length/obs.length)+'%','≥80%']
  ]
  const pending=quotes.filter(q=>q.result==='pending'&&!q.expired).length
  return <><p>{t.all}</p><div className="stats">{metrics.map(([title,n,value,target],i)=>
      <section className="panel" key={title}><small>{title}</small><h2>{n?value:'—'}</h2><small>{t.sample} · {n}</small><p>{i<2?t.target:t.independent} {target}</p></section>)}</div>
    <section className="panel charts">{[
      [t.average,decisions.slice(0,8).map(q=>['QT-'+q.id,(Date.parse(q.decided)-Date.parse(q.issued))/60000])],
      [t.calls,closed.slice(0,8).map(r=>[code(r.id),r.calls])],
      [t.independent,[[t.yes,obs.filter(o=>o.independent).length],[t.no,obs.filter(o=>!o.independent).length]]]
    ].map(([label,rows])=><div key={label}><strong>{label}</strong>
      {!rows.length&&<p>—</p>}
      {rows.map(([key,value])=><div key={key} className="bar"><div className="row"><small>{key}</small><b>{label===t.average?duration(value):value}</b></div>
        <meter min="0" max={Math.max(...rows.map(row=>row[1]))||1} value={value}/></div>)}
    </div>)}</section>
    <div className="columns"><section className="panel"><h3>{t.quote}</h3>
      {[[t.issued,quotes.length],[t.decided,decisions.length],[t.pending,pending],[t.excluded,quotes.length-decisions.length-pending]].map(([label,n])=>
        <div className="bar" key={label}><div className="row">{label}<b>{n}</b></div><meter min="0" max={quotes.length||1} value={n}/></div>)}
    </section><section className="panel"><h3>{t.observations}</h3><p>{t.help}</p>
      <form onSubmit={e=>{e.preventDefault();const d=fields(e.target);send('observe/'+d.customer+'?independent='+d.independent,{})}}>
        <Customer state={state}/><select name="independent" aria-label={t.independent}><option value="true">{t.yes}</option><option value="false">{t.no}</option></select>
        <button className="primary">{t.save}</button>
      </form></section></div></>
}
function App(){
  const {t}=useContext(Locale)
  const latest=useRef(0)
  const dialog=useRef(null)
  const identity=useRef(null)
  const [state,setState]=useState(undefined)
  const [page,show]=useState(location.hash.slice(1)||'cases')
  const [selected,setSelected]=useState(null)
  const [modal,setModal]=useState(false)
  const [notice,notify]=useState('')
  const [busy,setBusy]=useState(false)
  function navigate(key){location.hash=key;show(key);setSelected(null);setModal(false)}
  async function refresh(){
    const sequence=++latest.current
    try{
      const r=await fetch('/api/state')
      const next=r.ok?await r.json():null
      if(sequence!==latest.current)return
      if(!r.ok&&r.status!==401)throw new Error('state')
      if(identity.current!==next?.user.id){
        identity.current=next?.user.id
        setModal(false)
        setSelected(null)
      }
      setState(next)
    }catch{if(sequence===latest.current)notify('failure')}
  }
  useEffect(()=>{
    refresh()
    const hash=()=>{show(location.hash.slice(1));setModal(false)}
    window.addEventListener('hashchange',hash)
    window.addEventListener('focus',refresh)
    return ()=>{window.removeEventListener('focus',refresh);window.removeEventListener('hashchange',hash)}
  },[])
  useEffect(()=>{
    if(modal)dialog.current?.showModal()
  },[modal])
  useEffect(()=>{
    if(!state)return
    const now=Date.parse(state.now+'+05:00')
    const nextHour=(Math.floor(now/3600000)+1)*3600000
    let deadline=nextHour
    for(const order of state.repairs){
      const quote=order.quotes[0]
      if(quote?.result==='pending'&&!quote.expired){
        deadline=Math.min(deadline,Date.parse(quote.expiry))
      }
    }
    const timer=setTimeout(refresh,Math.max(100,deadline-now+50))
    return ()=>clearTimeout(timer)
  },[state])
  useEffect(()=>{const id=setTimeout(()=>notify(''),4000);return ()=>clearTimeout(id)},[notice])
  async function send(path,data){
    if(busy)return false
    setBusy(true)
    try{
      const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-DrivePro':'1'},body:JSON.stringify(data)})
      const body=await r.json().catch(()=>null)
      if(!r.ok){notify(t[body?.detail]?body.detail:'invalid');await refresh();return false}
      if(path==='logout'||path==='login')navigate('cases')
      if(!['login','logout','signup'].includes(path))notify('saved')
      await refresh()
      if(path==='cases'||path.startsWith('intake/')){navigate('cases');setSelected(body)}
      return true
    }catch{notify('failure');return false}
    finally{setBusy(false)}
  }
  const toast=notice&&<aside role="alert">{t[notice]}</aside>
  if(state===undefined)return <><Brand/>{notice&&<button onClick={refresh}>{t.failure} · {t.refresh}</button>}</>
  if(!state)return <>{toast}<Auth send={send}/></>
  const {user}=state
  const staff=user.role!=='customer'
  const pages={cases:CarFront,calendar:CalendarDays,history:History}
  if(user.role==='admin')Object.assign(pages,{analytics:ChartColumn,team:Users})
  const active=Object.hasOwn(pages,page)?page:'cases'
  const title=key=>key==='cases'&&!staff?t.mine:t[key]
  const orders=state.repairs.filter(r=>r.stage!=='closed')
  return <div className="shell" key={user.id}>{!modal&&toast}
    <nav><Brand/><div className="navlinks">{Object.entries(pages).map(([key,Icon])=>
      <button className={key===active?'active':''} key={key} onClick={()=>navigate(key)}><Icon/>{title(key)}</button>)}</div>
      <footer><strong>{user.name}</strong><small>{t[user.role]}</small><button onClick={()=>send('logout')}><LogOut/>{t.logout}</button></footer>
    </nav>
    <main><header className="row"><small>{t.control} / {title(active)}</small><div className="buttons"><button aria-label={t.refresh} onClick={refresh}><RefreshCw/></button><Languages/></div></header>
      <div className="hero"><div className="eyebrow">DrivePro / Auto Service</div><h1>{title(active)}</h1>
      {active==='cases'&&<button className="primary" onClick={()=>staff?setModal(true):navigate('calendar')}><Plus/>{staff?t.new:t.book}</button>}</div>
      {active==='cases'&&<div className="stats">{['active','waiting','ready'].map(s=>
        <button key={s} onClick={()=>setSelected(orders.find(r=>s==='active'||r.stage===s)?.id)}>
          {t[s]}<b>{s==='active'?orders.length:orders.filter(r=>r.stage===s).length}</b></button>)}</div>}
      {['cases','history'].includes(active)&&<Orders {...{state,send,selected,setSelected}} history={active==='history'}/>}
      {active==='calendar'&&<Calendar state={state} send={send} open={send}/>}
      {active==='team'&&<Team state={state} send={send}/>}
      {active==='analytics'&&<Analytics state={state} send={send}/>}
    </main>
    {modal&&staff&&<dialog className="shade" ref={dialog} aria-label={t.new} onCancel={()=>setModal(false)}>{toast}<section className="panel"><div className="row"><h2>{t.new}</h2><button aria-label={t.back} onClick={()=>setModal(false)}><X/></button></div>
      <form onSubmit={e=>{e.preventDefault();send('cases',fields(e.target))}}><Vehicle state={state}/><button className="primary">{t.new}</button></form>
    </section></dialog>}
  </div>
}
createRoot(document.getElementById('root')).render(<Interface/>)
