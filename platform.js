/* Storage and downloads on this device: no account and no server. Data lives in IndexedDB. */
{const COLS=['vehicles','maintenance','parts'],subs=[],mem={};
const open=new Promise((ok,no)=>{const r=indexedDB.open('afaq-maintenance',1);r.onupgradeneeded=()=>COLS.forEach(c=>r.result.createObjectStore(c));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const load=async c=>{const d=await open;return new Promise((ok,no)=>{const o={},r=d.transaction(c).objectStore(c).openCursor();r.onsuccess=()=>{const k=r.result;if(k){o[k.key]=k.value;k.continue()}else{mem[c]=o;ok()}};r.onerror=()=>no(r.error)})};
const fire=c=>subs.filter(s=>s[0]==c).forEach(s=>s[1]({docs:Object.entries(mem[c]).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}}));
const bc=self.BroadcastChannel&&new BroadcastChannel('afaq');if(bc)bc.onmessage=async e=>{await load(e.data);fire(e.data)};
const write=async(c,id,v)=>{const d=await open;await new Promise((ok,no)=>{const t=d.transaction(c,'readwrite'),s=t.objectStore(c);v?s.put(v,id):s.delete(id);t.oncomplete=ok;t.onerror=t.onabort=()=>no({code:t.error?.name=='QuotaExceededError'?'quota_exceeded':'unavailable'})});if(v)mem[c][id]=v;else delete mem[c][id];fire(c);bc?.postMessage(c)};
const db={doc(p){const[c,id]=p.split('/');return{set:v=>write(c,id,structuredClone(v)),delete:()=>write(c,id,null)}},collection:c=>({onSnapshot(f,err){subs.push([c,f]);load(c).then(()=>fire(c),err)}})};
const downloads={async save({filename,data}){const f=new File([data],filename,{type:{pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',json:'application/json',csv:'text/csv'}[filename.split('.').pop()]||''});
 const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 if(app&&matchMedia('(pointer: coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name=='AbortError')throw{code:'declined'}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
self.claude={use:async n=>n=='db'?(await open,db):n=='downloads'?downloads:null};
navigator.storage?.persist?.().catch(()=>{});
/* When an update arrives, show it at once unless a form is open. */
if(navigator.serviceWorker?.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!document.querySelector('dialog[open]'))location.reload()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e))}
