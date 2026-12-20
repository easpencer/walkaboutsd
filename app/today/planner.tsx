'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/Logo'
import events from '@/data/walkabout-events.json'
import stories from '@/data/walkabout-stories.json'
import Walkabouts from './walkabouts'
import { findEvents } from '../../lib/walkabout/events.mjs'

const durations=[30,60,180,480]
const themes=[['any','Surprise me'],['art','Art'],['nature','Nature'],['culture','Culture'],['music','Music'],['local','Local makers']]
const localNow=()=>{const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const get=(type:string)=>parts.find(p=>p.type===type)?.value||'';return {date:get('year')+'-'+get('month')+'-'+get('day'),time:get('hour')+':'+get('minute')}}
const clock=(m:number)=>new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(new Date(Date.UTC(2000,0,1,0,m)))
export default function TodayPlanner(){
  const [date,setDate]=useState('')
  const [start,setStart]=useState('')
  const [duration,setDuration]=useState(180)
  const [theme,setTheme]=useState('any')
  const [budget,setBudget]=useState(0)
  const [error,setError]=useState('')
  const [results,setResults]=useState<ReturnType<typeof findEvents>|null>(null)
  useEffect(()=>{const now=localNow();setDate(now.date);setStart(now.time)},[])
  const reset=()=>{setResults(null);setError('')}
  function submit(e:React.FormEvent){
    e.preventDefault();reset();
    const [h,m]=start.split(':').map(Number), minute=h*60+m, now=localNow();
    if(!date||!start||date<now.date||(date===now.date&&start<now.time)){setError('Choose a time that has not passed in San Diego.');return}
    if(minute+duration>1440){setError('Choose an earlier start or a shorter outing so it fits in one day.');return}
    setResults(findEvents(events,{date,startMinute:minute,durationMinutes:duration,theme,budgetCents:budget*100,asOf:now.date}))
  }
  function tomorrow(){const now=localNow();const d=new Date(now.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);setDate(d.toISOString().slice(0,10));setStart('10:00');reset()}
  return <main className="min-h-screen bg-[#f7f4ed] text-[#192b30]">
    <div className="mx-auto max-w-5xl px-5 sm:px-10">
      <header className="flex items-center justify-between border-b border-[#192b30]/15 py-4">
        <Link href="/" aria-label="Walkabout home"><Logo size="sm" variant="dark" /></Link>
        <a href="https://www.instagram.com/walkaboutsd/" target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">Instagram ↗</a>
      </header>
      <section className="py-12 sm:py-20">
        <p className="text-xs uppercase tracking-[0.25em] text-[#536b68]">Walkabout · San Diego</p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-[1.04] sm:text-7xl">What shall we do today?</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#536b68]">A little curiosity changes everything. Discover a neighborhood, find something happening, or make time for a new adventure.</p>
      </section>
      <Walkabouts />
      <form onSubmit={submit} aria-label="Find an outing" className="rounded-3xl border border-[#192b30]/15 bg-white/70 p-5 sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-3"><h2 className="font-serif text-2xl">Make a plan</h2><button type="button" onClick={tomorrow} className="rounded-full border border-[#192b30]/20 px-4 py-2 text-sm">Tomorrow</button></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium">Day <input className="mt-2 block w-full rounded-xl border border-[#192b30]/20 bg-white p-3" type="date" value={date} required onChange={e=>{setDate(e.target.value);reset()}} /></label>
          <label className="text-sm font-medium">Start time (San Diego) <input className="mt-2 block w-full rounded-xl border border-[#192b30]/20 bg-white p-3" type="time" value={start} required onChange={e=>{setStart(e.target.value);reset()}} /></label>
        </div>
        <fieldset className="mt-6"><legend className="text-sm font-medium">How much time?</legend><div className="mt-3 flex flex-wrap gap-2">{durations.map(d=><button type="button" key={d} aria-pressed={duration===d} onClick={()=>{setDuration(d);reset()}} className={'rounded-full border px-4 py-3 text-sm '+(duration===d?'bg-[#192b30] text-white':'border-[#192b30]/20')}>{d===480?'All day':d<60?d+' min':d/60+' hr'}</button>)}</div></fieldset>
        <fieldset className="mt-6"><legend className="text-sm font-medium">What are you in the mood for?</legend><div className="mt-3 flex flex-wrap gap-2">{themes.map(([id,label])=><button type="button" key={id} aria-pressed={theme===id} onClick={()=>{setTheme(id);reset()}} className={'rounded-full border px-4 py-3 text-sm '+(theme===id?'bg-[#192b30] text-white':'border-[#192b30]/20')}>{label}</button>)}</div></fieldset>
        <label className="mt-6 block text-sm font-medium">Admission budget per person <select value={budget} onChange={e=>{setBudget(Number(e.target.value));reset()}} className="mt-2 block w-full rounded-xl border border-[#192b30]/20 bg-white p-3"><option value={0}>Free</option><option value={25}>Up to $25</option><option value={50}>Up to $50</option><option value={100}>Up to $100</option></select></label>
        {error&&<p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
        <button type="submit" className="mt-7 w-full rounded-full bg-[#192b30] px-6 py-4 text-white sm:w-auto">Find my next adventure →</button>
      </form>
      <section className="py-10" aria-live="polite">
        <p className="text-xs uppercase tracking-[0.18em] text-[#536b68]">Balboa Park · calendar pilot</p>
        {results===null?<p className="mt-3 text-sm text-[#536b68]">Choose a time to explore the current calendar pilot. Listings are dated and expire automatically; this is not yet a live feed.</p>:<><h2 className="mt-3 font-serif text-3xl">{results.length?'A few possibilities':'No matching verified events'}</h2><p className="mt-2 text-sm text-[#536b68]">Individual suggestions, not a connected itinerary. Travel, parking and optional purchases are not included. Recheck the organizer before leaving.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">{results.map((e:any)=><article key={e.id} className="rounded-2xl border border-[#192b30]/15 bg-white p-6"><p className="text-xs uppercase tracking-wider text-[#536b68]">{clock(e.suggestedStart)}–{clock(e.suggestedEnd)} · {e.costCents===0?'Free admission':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(e.costCents/100)}</p><h3 className="mt-3 font-serif text-2xl">{e.title}</h3><p className="mt-2 text-sm">{e.venue}</p><p className="mt-3 text-sm leading-relaxed text-[#536b68]">{e.note}</p><a className="mt-4 inline-block text-sm font-medium underline underline-offset-4" href={e.sourceUrl} target="_blank" rel="noreferrer">Organizer calendar ↗</a><p className="mt-3 text-xs text-[#536b68]">Checked {e.checkedOn}</p></article>)}</div>
        {!results.length&&<a href="https://balboapark.org/events/" className="mt-4 inline-block underline" target="_blank" rel="noreferrer">Browse the organizer's latest calendar ↗</a>}</>}
      </section>
      <section aria-labelledby="from-danielle" className="pb-12">
        <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 id="from-danielle" className="font-serif text-3xl sm:text-4xl">Through Danielle’s eyes</h2><span className="text-xs uppercase tracking-[0.18em] text-[#536b68]">From the archive</span></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">{stories.map((story,i)=><article key={story.id} className="overflow-hidden rounded-2xl border border-[#192b30]/15 bg-white">
          <div aria-hidden="true" className={'flex h-28 items-end p-5 font-serif text-3xl '+(['bg-[#243c46] text-[#f7f4ed]','bg-[#d8c5a9] text-[#192b30]','bg-[#426359] text-white'][i%3])}>{story.neighborhood}</div>
          <div className="p-5"><h3 className="font-serif text-xl">{story.title}</h3><p className="mt-2 text-sm leading-relaxed text-[#536b68]">{story.description}</p><a className="mt-4 inline-block text-sm font-medium underline underline-offset-4" href={story.url} target="_blank" rel="noopener noreferrer">Read Danielle’s story ↗</a><p className="mt-3 text-xs text-[#536b68]">{story.publisher} · original article</p></div>
        </article>)}</div>
        <p className="mt-3 text-xs text-[#536b68]">Published stories, not verified walking routes. Original articles remain with their publisher.</p>
      </section>
      <footer className="border-t border-[#192b30]/15 py-6 text-sm text-[#536b68]">Walkabout San Diego · a preview of the digital experience</footer>
    </div>
  </main>
}
