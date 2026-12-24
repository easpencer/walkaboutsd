export const VERSION: 1;
export type Product = "shield" | "oasis" | "walkabout";
export type Kind = "warning" | "advisory" | "story" | "invitation" | "journey" | "expedition";
export interface Point { lat: number; lon: number }
export interface Target extends Point { radiusM: number }
export interface LocationSample extends Point { accuracyM: number; observedAt: number }
export interface EventIdentity { version: 1; product: Product; issuer: string; id: string; kind: Kind; topic: string; revision: number; validFrom: number; expiresAt: number }
export type Event = EventIdentity & ({ status: "cancelled" } | { status: "active"; visibility: "public"; title: string; body: string; locale: "en"|"es"; path: string; severity?: "severe"|"moderate"|"minor"; placeId?: string; nearby?: Target; sessionId?: string; progress?: { completed: number; total: number } });
export interface Context {
  origin: string; now: number; product: Product; verifiedIssuer: string; locale: "en"|"es"; enabled: boolean; sourceCurrent: boolean; routeApproved: boolean; topics: readonly string[];
  followedPlaces?: readonly string[]; authoritativeAreaMatch?: boolean; foreground?: boolean; locationConsent?: boolean; location?: LocationSample; pushConsent?: boolean; lockScreenApproved?: boolean; ongoingConsent?: boolean; activeSessionId?: string; sessionState?: "active"|"paused"|"ended"; quiet?: boolean; cooldown?: boolean; unsafeToInteract?: boolean; activeWarning?: boolean; lastRevision?: number; cancelled?: boolean;
}
export type Failure = { ok: false; reason: string };
export interface DisplayPayload { version: 1; id: string; revision: number; title: string; body: string; path: string; expiresAt: number }
export type Plan = Failure | { ok: true; surface: "card"|"push"; payload: DisplayPayload & { kind: Kind } } | { ok: true; surface: "ongoing"; snapshot: DisplayPayload & {progress:{completed:number;total:number}} } | {ok:true;surface:"end-activity"};
export interface ActiveActivity { id: string; product: Product; issuer: string; topic: string; sessionId: string; expiresAt: number }
export function validateEvent(event: unknown, origin: string): Failure | {ok:true};
export function applyRevision(previous: Event|undefined|null, event: unknown, origin: string): Failure | {ok:true;event:Event};
export function distanceM(a: unknown,b: unknown): number|null;
export function proximity(location: unknown,target: unknown,now: number): boolean;
export function planEngagement(event: unknown,ctx: Context): Plan;
export function reconcileActivity(active: ActiveActivity,ctx: Context): Failure | {ok:true;surface:"retain"} | {ok:true;surface:"end-activity";id:string};
