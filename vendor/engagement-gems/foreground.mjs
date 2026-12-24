// Portable foreground adapter. No background tracking, auto-start, or location transmission.
import {idleMotion,stepMotion} from "./motion.mjs";
export function createForegroundMotion({geo,document,clock=Date.now,context,targets,onPrompt,onStatus=()=>{}}){
  if(!geo||typeof geo.watchPosition!=="function"||typeof geo.clearWatch!=="function"||!document||
     typeof document.addEventListener!=="function"||typeof context!=="function"||typeof targets!=="function"||typeof onPrompt!=="function")throw new TypeError("motion adapter");
  let watch=null,epoch=0,disposed=false,started=false,state=idleMotion();
  const current=()=>({...context(),now:clock(),foreground:document.visibilityState==="visible"});
  const allowed=c=>c.locationConsent===true&&c.foreground===true&&c.safeToInteract===true&&c.activeWarning===false;
  function stop(reason="stopped",reset=false){
    epoch++;started=false;
    if(watch!==null){geo.clearWatch(watch);watch=null;}
    state=reset?idleMotion():{...state,entries:state.entries.filter(e=>e.shown).map(e=>({...e,firstSeen:null}))};
    onStatus(reason);
  }
  function visibility(){if(document.visibilityState!=="visible")stop("hidden");}
  document.addEventListener("visibilitychange",visibility);
  return {
    start({userGesture=false}={}){
      if(disposed||!userGesture||started||!allowed(current()))return false;
      const token=++epoch;started=true;
      try{
        const w=geo.watchPosition(p=>{
          if(disposed||!started||token!==epoch)return;
          const c=current();
          if(!allowed(c)){stop("unavailable",c.locationConsent!==true);return;}
          const sample={lat:p?.coords?.latitude,lon:p?.coords?.longitude,accuracyM:p?.coords?.accuracy,observedAt:p?.timestamp};
          const result=stepMotion(state,targets(),sample,c);state=result.state;
          if(result.prompt)onPrompt(result.prompt);
        },e=>{if(token!==epoch||!started)return;stop(e?.code===1?"denied":"unavailable",e?.code===1);},
        {enableHighAccuracy:false,maximumAge:10000,timeout:20000});
        // A synchronous failure in an injected adapter must not leave an orphaned watch.
        if(token!==epoch||!started){geo.clearWatch(w);return false;}
        watch=w;onStatus("active");return true;
      }catch{stop("unavailable");return false;}
    },
    stop(){stop();},
    reconcile(){if(!disposed&&started&&!allowed(current()))stop("unavailable",current().locationConsent!==true);},
    dispose(){if(disposed)return;disposed=true;document.removeEventListener("visibilitychange",visibility);stop("disposed",true);}
  };
}
