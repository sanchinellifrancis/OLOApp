export type Point = { latitude:number; longitude:number };
export type RouteData = { distance:number; duration:number; coordinates:Point[] };
export type DemoRoute = { id?:string; zoneId?:string|null;clubId?:string;clubName?:string; coordinates?:Point[]; usageCount?:number; area:string; name:string; meta:string; distanceKm:number; minutes:number; terrain?:string; crownTime?:string; bestTime?:string; requiredPace?:string };
export type ChallengeStage = 'detail'|'distance'|'race';
