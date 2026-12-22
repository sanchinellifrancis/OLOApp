export function formatDuration(total:number){const m=Math.floor(total/60);const sec=Math.max(0,total%60);return `${m}:${String(sec).padStart(2,'0')}`;}
