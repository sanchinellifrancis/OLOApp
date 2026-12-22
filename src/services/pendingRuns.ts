import {NativeModules} from 'react-native';
import {addRunPoints,finishRun,GpsSample} from './oloApi';

export type PendingRun={id:string;owner:string;distance:number;elapsed:number;points:GpsSample[];savedAt:string};
const native=NativeModules.OloRunQueue as {read:()=>Promise<string>;write:(value:string)=>Promise<boolean>};
let operation:Promise<unknown>=Promise.resolve();
const locked=<T>(fn:()=>Promise<T>):Promise<T>=>{
 const result=operation.then(fn,fn);operation=result.then(()=>undefined,()=>undefined);return result;
};
async function read():Promise<PendingRun[]>{const raw=await native.read();return JSON.parse(raw||'[]') as PendingRun[];}
async function write(items:PendingRun[]){await native.write(JSON.stringify(items));}
export const enqueueRun=(run:PendingRun)=>locked(async()=>{const all=await read();if(!all.some(r=>r.id===run.id))all.push(run);await write(all);});
export const countPendingRuns=(owner:string)=>locked(async()=>(await read()).filter(r=>r.owner===owner).length);
let syncing=false;
export async function syncPendingRuns(owner:string):Promise<{sent:number;remaining:number}>{
 if(syncing)return {sent:0,remaining:await countPendingRuns(owner)};
 syncing=true;
 try{return await locked(async()=>{
  const all=await read();let sent=0;
  for(const run of [...all]){
   if(run.owner!==owner)continue;
   try{
    if(run.points.length)await addRunPoints(run.id,run.points);
    await finishRun(run.id,run.distance,Math.max(1000,run.elapsed*1000),run.savedAt);
    const i=all.findIndex(r=>r.id===run.id);if(i>=0){all.splice(i,1);await write(all);}sent++;
   }catch{ /* No descartar datos ante fallas de red o servidor. */ }
  }
  return {sent,remaining:all.filter(r=>r.owner===owner).length};
 });}finally{syncing=false;}
}
