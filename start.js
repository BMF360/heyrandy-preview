{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],press=(l,b)=>l.forEach(x=>x.setAttribute('aria-pressed',x===b));
// Trial end: seven days from sign-up
const end=new Date();end.setDate(end.getDate()+7);$$('[data-end]').forEach(e=>e.textContent=end.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));
const S={n:1,alt:'',ch:{},wait:false,rc:'quote'},alts=$('#alts');
// The plan comes from the button on the pricing section (?plan=basic) and can be changed here
const plan=b=>{press($$('[data-pl]'),b);$$('[data-pn]').forEach(e=>e.textContent=b.dataset.n);$$('[data-pp]').forEach(e=>e.textContent=b.dataset.p);const t=$('#pnote');t.textContent=b.dataset.note;t.hidden=!b.dataset.note};
$$('[data-pl]').forEach(b=>b.onclick=()=>plan(b));
const ask=new URLSearchParams(location.search).get('plan');plan($$('[data-pl]').find(b=>b.dataset.pl===ask)||$('[data-pl=premium]'));
// Every screen follows from the choices made before it
const draw=()=>{const wa=!!S.ch.wa,mail=!!S.ch.mail,q=S.rc==='quote',go=i=>$(`[data-step="${i}"] .go`);
 $$('[data-ch]').forEach(e=>{const on=!!S.ch[e.dataset.ch];$('button',e).hidden=on;$('.ok',e).hidden=!on});
 $('#need').hidden=wa||mail;go(2).disabled=!(wa||mail);go(3).disabled=S.alt==='No eligible leads';
 $$('[data-seq]').forEach(e=>e.hidden=e.dataset.seq!==S.rc);$$('[data-need]').forEach(e=>e.hidden=!S.ch[e.dataset.need]);
 $('#who5').textContent=$('[data-who][aria-pressed=true]').textContent;
 const m=!wa?(q?'WhatsApp is not connected, so this recipe starts with the email.':'This recipe needs WhatsApp. Go back and connect it, or choose another recipe.'):S.wait?'WhatsApp is still reviewing your templates. You can launch now, and the messages go out once they are approved.':'';$('#note5').textContent=m;$('#note5').hidden=!m;go(5).disabled=!wa&&!q;
 $('#wk').hidden=!!S.alt;$('#nx').textContent=!q?'If someone stays quiet, the next message goes out on day 4.':wa&&mail?'If someone stays quiet, the email goes out on day 2.':'If someone stays quiet, a call task opens on day 3.';
 $$('[data-in]').forEach(e=>{e.dataset.o??=e.textContent;e.dataset.c??=e.className;const on=e.dataset.in.split('|').includes(S.alt);e.textContent=on?e.dataset.v:e.dataset.o;e.className=on&&e.dataset.c==='ok'?'nope':e.dataset.c})};
const setAlt=k=>{S.alt=k;$$('[data-alt]').forEach(a=>a.hidden=a.dataset.alt!==k);$$('button',alts).forEach(b=>b.setAttribute('aria-pressed',b.textContent===k));$('#who').hidden=true;press($$('.nums button'));draw()};
const show=(i,move)=>{S.n=i;$('.pr').hidden=$('.pv').hidden=i<2;$$('[data-step]').forEach(s=>s.hidden=+s.dataset.step!==i);$$('.pr li').forEach((l,k)=>l.classList.toggle('on',k<i));const cur=$(`[data-step="${i}"]`);alts.innerHTML='';
 $$('[data-alt]',cur).forEach(a=>{const k=a.dataset.alt,b=document.createElement('button');b.type='button';b.textContent=k;b.onclick=()=>{const on=S.alt!==k;if(i===2){S.wait=on&&k==='Waiting for approval';S.ch.wa=S.wait||(on?false:true)}setAlt(on?k:'')};alts.append(b)});
 setAlt(i===2&&S.wait?'Waiting for approval':i===6&&S.wait&&S.ch.wa?'Not sent yet':'');if(move){scrollTo(0,0);$('h1',cur).focus({preventScroll:true})}};
// Sign-up: saves the request, then offers the sample walk-through
let saved=false;const su=$('#su'),err=$('#err'),sb=$('#send');
su.onsubmit=async e=>{e.preventDefault();if(sb.disabled)return;sb.disabled=true;sb.textContent='Sending...';err.hidden=true;const d=new FormData(su);let r;
 try{r=await(await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'trial',name:d.get('name'),email:d.get('email'),plan:$('[data-pl][aria-pressed=true]').dataset.pl,company:d.get('company'),consent:d.has('consent')})})).json()}catch{}
 sb.disabled=false;sb.textContent='Request my free trial';if(!r?.ok){err.textContent=r?.error||'We could not send your request. Please try again, or write to dani@thelevel7.ai.';err.hidden=false;return}
 saved=true;$('#hi').textContent=', '+d.get('name').trim();$('#em').textContent=d.get('email').trim();show(0,true)};
$('#tour').onclick=()=>show(2,true);
$$('.go').forEach(b=>b.onclick=()=>show(S.n===6?3:S.n+1,true));$$('.back').forEach(b=>b.onclick=()=>show(S.n===2&&saved?0:S.n-1,true));
$$('[data-ch] button').forEach(b=>b.onclick=()=>{S.ch[b.parentNode.dataset.ch]=true;S.alt==='Channel disconnected'&&b.parentNode.dataset.ch==='wa'?setAlt(''):draw()});
$$('[data-rc]').forEach(b=>b.onclick=()=>{press($$('[data-rc]'),b);S.rc=b.dataset.rc;draw()});
$$('[data-who]').forEach(b=>b.onclick=()=>{press($$('[data-who]'),b);draw()});
const c=$('[data-step="6"] .lk');c.onclick=()=>c.replaceWith('In the app, this is where you cancel.');
$$('.nums button').forEach(b=>b.onclick=()=>{press($$('.nums button'),b);const w=$('#who'),t=+$('b',b).textContent,k=Math.min(t,LEADS.length);w.hidden=false;w.innerHTML=t?LEADS.slice(0,k).map(x=>`<li>${x}</li>`).join('')+(t>k?`<li>and ${t-k} more</li>`:''):'<li>No leads here yet.</li>'});
show(1);
}
