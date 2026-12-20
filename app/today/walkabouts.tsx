'use client'
import {useState} from 'react'
import dynamic from 'next/dynamic'
import catalog from '@/data/walkabout-places.json'
import {reviewWalk,distanceMeters} from '../../lib/walkabout/geo.mjs'
const WalkMap=dynamic(()=>import('./walk-map'),{ssr:false,loading:()=> <p className="p-6">Loading map…</p>})
export default function Walkabouts(){
 const [short,setShort]=useState(false)
 const [position,setPosition]=useState<{latitude:number;longitude:number;accuracy:number}|null>(null)
 const [status,setStatus]=useState('')
 const [selected,setSelected]=useState(catalog.walkabouts[0].id)
 const walk=catalog.walkabouts.find(w=>w.id===selected)??catalog.walkabouts[0], draft=reviewWalk(walk,catalog.stops,short)
 function locate(){
  if(!navigator.geolocation){setStatus('Location is unavailable on this device.');return}
  setStatus('Finding your location…')
  navigator.geolocation.getCurrentPosition(p=>{setPosition({latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy});setStatus('Location stays on this page. Distances are straight-line estimates.')},()=>setStatus('Location unavailable. You can still browse every stop.'),{enableHighAccuracy:false,timeout:10000,maximumAge:0})
 }
 return <section aria-labelledby="walkabouts" className="pb-12">
 <p className="text-xs uppercase tracking-[0.18em] text-[#536b68]">From Danielle’s published discoveries</p>
 <h2 id="walkabouts" className="mt-3 font-serif text-3xl sm:text-4xl">Explore a Walkabout</h2>
 <div className="mt-5 flex flex-wrap gap-2" aria-label="Choose a Walkabout">{catalog.walkabouts.map(w=><button type="button" key={w.id} aria-pressed={selected===w.id} onClick={()=>{setSelected(w.id);setShort(false)}} className={'rounded-full border px-4 py-3 text-sm '+(selected===w.id?'bg-[#192b30] text-white':'border-[#192b30]/20')}>{w.title}</button>)}</div>
 <article className="mt-5 rounded-2xl border border-[#192b30]/15 bg-white p-5 sm:p-7">
 <p className="text-xs uppercase tracking-wider text-[#536b68]">Source-linked draft · not yet a verified walking route</p>
 <h3 className="mt-2 font-serif text-3xl">{walk.title}</h3>
 <p className="mt-2 text-sm leading-relaxed">{walk.note}</p>
 <div className="my-5 flex flex-wrap gap-2">{[true,false].map(s=><button key={String(s)} type="button" aria-pressed={short===s} onClick={()=>setShort(s)} className={'rounded-full border px-4 py-3 text-sm '+(short===s?'bg-[#192b30] text-white':'border-[#192b30]/20')}>{s?'Short selection':walk.stopIds.length+' stops'}</button>)}</div>
 {draft.mapped.length>=2?<WalkMap stops={draft.mapped}/>:<p className="rounded-xl bg-[#f7f4ed] p-4 text-sm">Exact map pins are pending geographic review. Addresses are listed below.</p>}
 <ol className="mt-5 divide-y divide-[#192b30]/10">{draft.stops.map((s:any,i:number)=><li className="py-4" key={s.id}><h4 className="font-serif text-xl">{i+1}. {s.title}</h4><p className="mt-1 text-sm">{s.address}</p><p className="mt-2 text-sm text-[#536b68]">{s.prompt}</p>{position&&Number.isFinite(s.latitude)&&Number.isFinite(s.longitude)&&<p className="mt-2 text-xs">{Math.round((distanceMeters(position,s)??0)/100)*100} m straight-line · GPS accuracy ±{Math.round(position.accuracy)} m</p>}<a className="mt-2 inline-block text-sm underline" href={s.placeSource} target="_blank" rel="noreferrer">Location evidence ↗</a></li>)}</ol>
 <div className="flex flex-wrap gap-3">{draft.directions&&<a href={draft.directions} target="_blank" rel="noreferrer" className="rounded-full bg-[#192b30] px-5 py-3 text-sm text-white">Check walking directions ↗</a>}<button type="button" className="rounded-full border border-[#192b30]/20 px-5 py-3 text-sm" onClick={locate}>Locate me</button></div>
 <p className="mt-2 text-xs text-[#536b68]" role="status">{status}</p>
 <p className="mt-3 text-xs text-[#536b68]">Map markers are approximate public place locations, not Danielle’s GPS track. Address-only candidates are not routed. Follow current pedestrian directions and signs. <a className="underline" href={walk.sourceArticle} target="_blank" rel="noreferrer">Original story ↗</a></p>
 </article>
 </section>
}
