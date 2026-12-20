'use client'
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet'
import type { LatLngTuple } from 'leaflet'
type Stop={id:string;title:string;latitude:number;longitude:number}
export default function WalkMap({stops}:{stops:Stop[]}){
 const points:LatLngTuple[]=stops.map(s=>[s.latitude,s.longitude])
 return <MapContainer key={stops.map(s=>s.id).join('-')} bounds={points} boundsOptions={{padding:[24,24]}} scrollWheelZoom={false} style={{height:300,width:'100%'}} className="z-0 rounded-xl">
 <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'/>
 {stops.map((s,i)=><CircleMarker key={s.id} center={[s.latitude,s.longitude]} radius={10} pathOptions={{color:'#fff',weight:2,fillColor:'#243c46',fillOpacity:1}}><Tooltip permanent direction="top" offset={[0,-8]}>{i+1}. {s.title}</Tooltip></CircleMarker>)}
 </MapContainer>
}
