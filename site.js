{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,wait=ms=>new Promise(r=>setTimeout(r,ms));
$$('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());
const menu=$('.hm');$$('a',menu).forEach(a=>a.addEventListener('click',()=>menu.open=false));
// Chats: play at most twice, then stay fully open. A chat never resets while it is playing.
const plays=new WeakMap,busy=new WeakSet,items=c=>$$('[data-m]',c),reset=x=>{x.classList.add('hide');x.classList.remove('show')};
const finish=c=>{items(c).forEach(x=>x.classList.remove('hide'));$$('.tk',c).forEach(x=>x.classList.add('read'));$('.typing',c).classList.remove('on')};
async function say(c,x,gap){if(x.classList.contains('in')){const t=$('.typing',c);await wait(350);t.classList.add('on');await wait(1200);t.classList.remove('on')}else await wait(x.classList.contains('chip')?400:gap);
 x.classList.remove('hide');x.classList.add('show');const t=$('.tk',x);if(t)setTimeout(()=>t.classList.add('read'),800);await wait(550)}
async function play(c){const k=plays.get(c)||0;if(still||k>=2)return finish(c);if(busy.has(c))return;busy.add(c);plays.set(c,k+1);
 items(c).forEach(reset);$$('.tk',c).forEach(x=>x.classList.remove('read'));await wait(250);for(const x of items(c))await say(c,x,900);busy.delete(c);finish(c)}
const seen=(els,fn,threshold)=>{const o=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&fn(e.target,o)),{threshold});els.forEach(e=>o.observe(e))};
seen($$('.rv'),(e,o)=>{e.classList.add('in');o.unobserve(e)},.12);
seen($$('.jobs .chat'),play,.45);
// Hero: the visitor wakes the old lead, or it starts on its own after 4 seconds.
const hc=$('[data-phone] .chat'),hm=items(hc),wk=$('#wake'),S=JSON.parse($('#herocard').dataset.states),hs=i=>{$('#hc1').textContent=S[i][0];$('#hc2').textContent=S[i][1];$('#hc2').classList.toggle('ok',i>1);if(S[i][2])wk.textContent=S[i][2]};
if(still){finish(hc);wk.hidden=true}else{hm.slice(4).forEach(reset);hs(0);let on=false;
 const wake=async()=>{if(on)return;on=true;hs(0);hm.slice(4).forEach(reset);for(const x of hm.slice(4)){await say(hc,x,700);if(x===hm[4])hs(1);if(x===hm[5])hs(2)}hs(3);on=false};
 const auto=setTimeout(wake,4000);wk.onclick=()=>{clearTimeout(auto);wake()}}
if(still)$$('.chat').forEach(finish);
// Recipe demo
const pick=b=>{const[s]=JSON.parse(b.dataset.s);$('#rs').textContent=s[0];$('#rs').classList.toggle('ok',!!b.closest('[data-steps=yes]')&&b!==$('[data-steps=yes] button'));$('#re').textContent=s[1];$('#rn').textContent=s[2];$$('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
$$('[data-s]').forEach(b=>b.onclick=()=>pick(b));
$$('[data-path]').forEach(b=>b.onclick=()=>{$$('[data-path]').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('[data-steps]').forEach(o=>o.hidden=o.dataset.steps!==b.dataset.path);pick($(`[data-steps=${b.dataset.path}] button`))});
pick($('[data-s]'));
// The cookie question lives in consent.js; this page only needs to know when it is open.
const ck=$('#ck');addEventListener('hr-cookies',()=>bar());
// Phone button: on after the hero, off at the end of the page and while the cookie question is open
const vis={},mc=$('#mcta'),bar=()=>mc.classList.toggle('on',vis.hero===false&&!vis.last&&!vis.demo&&!vis.foot&&ck.hidden);
const o=new IntersectionObserver(es=>{es.forEach(e=>vis[e.target.id||'foot']=e.isIntersecting);bar()});['#hero','#last','#demo','.ft'].forEach(s=>o.observe($(s)));
// Demo form
const f=$('.cf'),fn=$('.cf-note',f),fb=$('[type=submit]',f);
f.addEventListener('submit',async e=>{e.preventDefault();if(fb.disabled)return;fb.disabled=true;fn.textContent='Sending...';const d=new FormData(f);let r;
 try{r=await(await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'demo',name:d.get('name'),email:d.get('email'),phone:d.get('phone'),message:d.get('message'),company:d.get('company'),consent:d.has('consent')})})).json()}catch{}
 fb.disabled=false;if(r?.ok){f.reset();fn.textContent='Thank you. We have your request and will get back to you soon.'}else fn.textContent=r?.error||'We could not send your request. Please try again, or write to dani@thelevel7.ai.'});
const t=$('.totop'),up=()=>t.hidden=scrollY<innerHeight;addEventListener('scroll',up,{passive:true});up();
}
