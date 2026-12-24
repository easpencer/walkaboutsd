export interface Sample {lat:number;lon:number;accuracyM:number;observedAt:number}
export interface Target {id:string;revision:string;product:"oasis"|"walkabout";kind:"story"|"invitation"|"waypoint";approved:boolean;sensitive:boolean;lat:number;lon:number;radiusM:number;expiresAt:number;sessionId?:string;next?:boolean}
export interface MotionContext {product:string;now:number;locationConsent:boolean;backgroundConsent?:boolean;safeToInteract:boolean;activeWarning:boolean;foreground?:boolean;sessionId?:string}
export interface MotionState {product:string|null;lastSample:number;entries:{key:string;revision:string;firstSeen:number|null;lastSeen:number;shown:boolean}[];lastPrompt:number|null}
export function idleMotion():MotionState;
export function selectRegions(targets:Target[],sample:Sample,ctx:MotionContext):{id:string;revision:string;lat:number;lon:number;radiusM:number;expiresAt:number}[];
export function stepMotion(state:MotionState,targets:Target[],sample:Sample,ctx:MotionContext):{state:MotionState;prompt:{targetId:string;revision:string;kind:Target["kind"]}|null};
