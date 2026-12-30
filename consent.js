// Cookie choice, shown on every page. Nothing optional loads until the visitor says yes.
{
const VERSION='2026-12-30',COOKIE='hr_consent';
// Fill these in to turn measurement on. Each one still waits for the matching consent.
const GA_ID='',META_PIXEL_ID='';
const read=()=>{const raw=document.cookie.split('; ').find(c=>c.startsWith(COOKIE+'='));if(!raw)return null;try{const p=JSON.parse(decodeURIComponent(raw.slice(COOKIE.length+1)));return p.v===VERSION?p:null}catch{return null}};
const tag=src=>{const s=document.createElement('script');s.async=true;s.src=src;document.head.append(s)};
let ga=false,px=false;
const load=c=>{
 if(c?.analytics&&GA_ID&&!ga){ga=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',GA_ID,{anonymize_ip:true});tag('https://www.googletagmanager.com/gtag/js?id='+GA_ID)}
 if(c?.marketing&&META_PIXEL_ID&&!px){px=true;const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];fbq('init',META_PIXEL_ID);fbq('track','PageView');tag('https://connect.facebook.net/en_US/fbevents.js')}};
const write=(analytics,marketing)=>{const c={necessary:true,analytics,marketing,v:VERSION,ts:new Date().toISOString()};document.cookie=`${COOKIE}=${encodeURIComponent(JSON.stringify(c))}; path=/; max-age=31536000; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;load(c)};
const row=(k,t,d,fixed)=>`<div class="ckr"><div><b id="ck-${k}">${t}</b><p>${d}</p></div><button type="button" role="switch" aria-labelledby="ck-${k}" aria-checked="${!!fixed}" data-sw="${k}"${fixed?' disabled':''}><i></i></button></div>`;
const box=document.createElement('div');box.className='pg ck';box.id='ck';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','false');box.setAttribute('aria-label','Cookie consent');
box.innerHTML=`<div data-view="ask"><h2 tabindex="-1">We value your privacy</h2><p>We use a strictly-necessary cookie to run this site. With your consent, we’d also use analytics to understand how it’s used. Nothing non-essential loads until you choose. See our <a href="/privacy.html#cookies">Cookie Policy</a>.</p><div class="cka"><button type="button" class="y1" data-do="all">Accept all</button><button type="button" data-do="none">Reject all</button><button type="button" data-do="prefs">Customise</button></div></div>
<div data-view="prefs" hidden><h2 tabindex="-1">Cookie preferences</h2><p>Choose which cookies we may use. You can change this anytime via “Cookie settings” in the footer.</p>${row('necessary','Strictly necessary','Required for the site to work and to remember your choice. Always on.',true)}${row('analytics','Analytics','Helps us understand usage so we can improve the site.')}${row('marketing','Marketing','Used to measure campaigns. Off unless you enable it.')}<div class="cka two2"><button type="button" class="y1" data-do="save">Save choices</button><button type="button" data-do="all">Accept all</button></div></div>`;
document.body.append(box);
const $=s=>box.querySelector(s),sw=k=>$(`[data-sw=${k}]`),on=k=>sw(k).getAttribute('aria-checked')==='true';
let from=null;
const told=()=>dispatchEvent(new Event('hr-cookies'));
const view=(v,focus)=>{box.querySelectorAll('[data-view]').forEach(e=>e.hidden=e.dataset.view!==v);if(focus)$(`[data-view=${v}] h2`).focus({preventScroll:true})};
const close=()=>{box.hidden=true;told();from?.focus({preventScroll:true});from=null};
const act={all:()=>{write(true,true);close()},none:()=>{write(false,false);close()},save:()=>{write(on('analytics'),on('marketing'));close()},prefs:()=>view('prefs',true)};
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.sw)b.setAttribute('aria-checked',!on(b.dataset.sw));else act[b.dataset.do]()});
document.querySelectorAll('[data-cookie-settings]').forEach(b=>b.addEventListener('click',()=>{const c=read();from=b;for(const k of['analytics','marketing'])sw(k).setAttribute('aria-checked',!!c?.[k]);box.hidden=false;view('prefs',true);told()}));
load(read());
if(!read())setTimeout(()=>{if(box.hidden){box.hidden=false;told()}},600);
}
