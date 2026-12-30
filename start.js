{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// Trial end: seven days from sign-up
const end=new Date();end.setDate(end.getDate()+7);$$('[data-end]').forEach(e=>e.textContent=end.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));
const alts=$('#alts');let n=1;
const vals=k=>$$('[data-in]').forEach(e=>{e.dataset.o??=e.textContent;const on=e.dataset.in===k;e.textContent=on?e.dataset.v:e.dataset.o;if(e.classList.contains('ok')||e.dataset.bad){e.dataset.bad=1;e.classList.toggle('ok',!on);e.classList.toggle('nope',on)}});
const show=(i,move)=>{n=i;$$('[data-step]').forEach(s=>s.hidden=+s.dataset.step!==i);$$('.pr li').forEach((l,k)=>l.classList.toggle('on',k<i));
 const cur=$(`[data-step="${i}"]`),al=$$('[data-alt]',cur);al.forEach(a=>a.hidden=true);alts.innerHTML='';vals();
 al.forEach(a=>{const b=document.createElement('button');b.type='button';b.textContent=a.dataset.alt;b.setAttribute('aria-pressed',false);b.onclick=()=>{const on=a.hidden;al.forEach(x=>x.hidden=true);a.hidden=!on;vals(on?a.dataset.alt:'');$$('button',alts).forEach(x=>x.setAttribute('aria-pressed',x===b&&on))};alts.append(b)});
 if(move){scrollTo(0,0);$('h1',cur).focus({preventScroll:true})}};
$$('.go').forEach(b=>b.onclick=()=>show(n===6?3:n+1,true));$$('.back').forEach(b=>b.onclick=()=>show(n-1,true));
$$('.o').forEach(b=>b.onclick=()=>$$('.o',b.parentNode).forEach(x=>x.setAttribute('aria-pressed',x===b)));
$$('[data-step="2"] .lk').forEach(b=>b.onclick=()=>{const s=document.createElement('span');s.className='ok';s.textContent='Connected';b.replaceWith(s)});
const c=$('[data-step="6"] .lk');if(c)c.onclick=()=>c.replaceWith('In the app, this is where you cancel.');
$$('.nums button').forEach(b=>b.onclick=()=>{$$('.nums button').forEach(x=>x.setAttribute('aria-pressed',x===b));const w=$('#who'),t=+$('b',b).textContent,k=Math.min(t,LEADS.length);w.hidden=false;w.innerHTML=LEADS.slice(0,k).map(x=>`<li>${x}</li>`).join('')+(t>k?`<li>and ${t-k} more</li>`:'')});
show(1);
}
