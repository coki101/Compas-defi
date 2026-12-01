'use strict';
// Render untrusted market data as text, never HTML.
(() => {
 const c=window.COMPAS_CONFIG||{}, $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
 const state={pools:[],page:0,status:'loading'}; const size=12;
 const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
 const money=v=>v===null?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:2}).format(v);
 const pct=v=>v===null?'—':`${v.toFixed(2)}%`;
 const el=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;};
 function https(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
 // Syntax check only; not proof of existence on chain.
 function validMint(v){if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v))return false;let n=0n;for(const ch of v)n=n*58n+BigInt('123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(ch));let bytes=0;while(n>0n){bytes++;n>>=8n;}return bytes+v.match(/^1*/)[0].length===32;}
 const mint=typeof c.mint==='string'?c.mint.trim():'', ready=validMint(mint);
 let timer;function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500);}
 all('[data-mint]').forEach(e=>{e.textContent=ready?mint:'Not announced';e.title=ready?mint:'Contract not announced';});
 all('[data-full-mint]').forEach(e=>e.textContent=ready?mint:'Not announced');
 all('[data-copy]').forEach(e=>{e.disabled=!ready;if(ready)e.title=`Copy ${mint}`;e.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(mint);toast('Contract address copied.');}catch{const t=el('textarea','');t.value=mint;t.style.position='fixed';t.style.opacity='0';(document.querySelector('dialog[open]')||document.body).append(t);t.select();let ok=false;try{ok=document.execCommand('copy');}catch{}t.remove();toast(ok?'Contract address copied.':'Copy failed. Select the full address in the buy window.');}});});
 $('buyMessage').textContent=ready?'Review the official contract address before opening the swap provider.':'The token contract has not been announced. Trading will be enabled after the official mint is configured.';
 if(ready){$('swapLink').href=https(c.buyUrl)||`https://jup.ag/swap/SOL-${encodeURIComponent(mint)}`;$('swapLink').hidden=false;}
 all('[data-buy]').forEach(e=>e.addEventListener('click',()=>$('buyDialog').showModal()));
 all('[data-close]').forEach(e=>e.addEventListener('click',()=>e.closest('dialog').close()));
 all('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
 const socials=[['X',https(c.xUrl)],['Telegram',https(c.telegramUrl)]];
 if(typeof c.contactEmail==='string'&&/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(c.contactEmail))socials.push(['Email',`mailto:${c.contactEmail}`]);
 for(const [label,url] of socials){if(!url)continue;const a=el('a',`${label} ↗`,'textlink');a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer';}$('socials').append(a);}
 if($('socials').children.length)$('socialStatus').textContent='Official project channels.';
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();$('heroQuery').focus();}});
 $('heroForm').addEventListener('submit',e=>{e.preventDefault();$('query').value=$('heroQuery').value;$('category').value='all';state.page=0;render();location.hash='strategies';$('query').focus({preventScroll:true});});
 $('filterForm').addEventListener('submit',e=>e.preventDefault());
 for(const id of ['query','category','sort'])$(id).addEventListener(id==='query'?'input':'change',()=>{state.page=0;render();});
 function normalize(data){return data.filter(p=>p&&typeof p.chain==='string'&&p.chain.toLowerCase()==='solana'&&typeof p.pool==='string'&&typeof p.symbol==='string'&&typeof p.project==='string'&&num(p.tvlUsd)!==null&&p.tvlUsd>=0).map(p=>({id:p.pool,symbol:p.symbol,project:p.project,apy:num(p.apy),mean:num(p.apyMean30d),tvl:p.tvlUsd,stable:p.stablecoin===true,ilRisk:typeof p.ilRisk==='string'?p.ilRisk:'Not supplied'}));}
 function filtered(){const q=$('query').value.trim().toLowerCase(),cat=$('category').value,sort=$('sort').value;return state.pools.filter(p=>{const group=p.stable?'usd':/SOL/i.test(p.symbol)?'sol':'other';return (cat==='all'||group===cat)&&`${p.symbol} ${p.project}`.toLowerCase().includes(q);}).sort((a,b)=>sort==='apy'?(b.apy??-Infinity)-(a.apy??-Infinity):sort==='name'?a.symbol.localeCompare(b.symbol):b.tvl-a.tvl);}
 function detail(p){$('detailName').textContent=`${p.symbol} · ${p.project}`;$('detailBody').replaceChildren();for(const [k,v] of [['Reported APY',pct(p.apy)],['30d mean APY',pct(p.mean)],['TVL',money(p.tvl)],['Impermanent loss flag',p.ilRisk],['Independent risk rating','Not assessed']]){const row=el('div','','detail-row');row.append(el('span',k),el('strong',v));$('detailBody').append(row);}$('detailLink').href=`https://defillama.com/yields/pool/${encodeURIComponent(p.id)}`;$('detailDialog').showModal();}
 function detailButton(p){const b=el('button','Details ↗','btn outline');b.type='button';b.addEventListener('click',()=>detail(p));return b;}
 function render(){const list=filtered(),last=Math.max(0,Math.ceil(list.length/size)-1);state.page=Math.max(0,Math.min(state.page,last));const page=list.slice(state.page*size,(state.page+1)*size);$('rows').replaceChildren();for(const p of page){const tr=el('tr','');for(const v of [p.symbol,p.project,pct(p.apy),pct(p.mean),money(p.tvl)])tr.append(el('td',v));const td=el('td','');td.append(detailButton(p));tr.append(td);$('rows').append(tr);}$('empty').hidden=page.length>0;$('empty').textContent=state.status==='loading'?'Loading strategies…':state.status==='error'?'Market data unavailable. Use Refresh to try again.':'No strategies match the current filters.';$('count').textContent=list.length?`${state.page*size+1}–${Math.min((state.page+1)*size,list.length)} of ${list.length} strategies`:'0 strategies';$('prev').disabled=state.page===0;$('next').disabled=state.page>=last;$('export').disabled=!list.length;}
 $('prev').addEventListener('click',()=>{state.page--;render();});$('next').addEventListener('click',()=>{state.page++;render();});
 function summary(){const cards=$('cards');cards.replaceChildren();const pools=[...state.pools].sort((a,b)=>b.tvl-a.tvl);if(!pools.length){cards.append(el('div',state.status==='loading'?'Waiting for market data…':'No market data available.','empty'));}else for(const p of pools.slice(0,3)){const card=el('article','','pool-card');card.append(el('h3',p.symbol,'pool-symbol'),el('p',p.project,'muted'));const metrics=el('div','','metric-row');for(const [k,v]of [['Reported APY',pct(p.apy)],['TVL',money(p.tvl)]]){const item=el('div','');item.append(el('small',k),el('strong',v));metrics.append(item);}card.append(metrics,detailButton(p));cards.append(card);}const vals={tvl:pools.length?money(pools.reduce((s,p)=>s+p.tvl,0)):'—',pools:pools.length?String(pools.length):'—',protocols:pools.length?String(new Set(pools.map(p=>p.project)).size):'—'};all('[data-stat]').forEach(e=>e.textContent=vals[e.dataset.stat]||'—');}
 async function load(){const controller=new AbortController();state.status='loading';$('refresh').disabled=true;$('feedStatus').textContent='Loading DefiLlama market data…';render();summary();const timeout=setTimeout(()=>controller.abort(),15000);try{const endpoint=https(c.yieldEndpoint);if(!endpoint)throw Error('Invalid endpoint');const r=await fetch(endpoint,{signal:controller.signal,headers:{Accept:'application/json'}});if(!r.ok)throw Error(`HTTP ${r.status}`);const json=await r.json();if(!Array.isArray(json.data))throw Error('Invalid response');state.pools=normalize(json.data);state.status='ready';state.page=0;$('feedStatus').textContent=`DefiLlama · Retrieved ${new Date().toLocaleString()} · Reported pool metrics; totals may overlap.`;}catch{state.status='error';state.pools=[];$('feedStatus').textContent='DefiLlama feed unavailable. No market values are fabricated.';}finally{clearTimeout(timeout);$('refresh').disabled=false;render();summary();}}
 $('refresh').addEventListener('click',load);
 // Prevent CSV formula injection.
 function csvCell(v){let s=String(v??'');if(/^\s*[=+\-@\t\r\n]/.test(s)&&typeof v!=='number')s="'"+s;return `"${s.replaceAll('"','""')}"`;}
 $('export').addEventListener('click',()=>{const data=[['Asset','Protocol','Reported APY (%)','30d mean APY (%)','TVL USD','Pool ID'],...filtered().map(p=>[p.symbol,p.project,p.apy,p.mean,p.tvl,p.id])];const url=URL.createObjectURL(new Blob([data.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=el('a','');a.href=url;a.download='compas-solana-pools.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 load();
})();

// Shared pause control for both decorative animations; honor OS motion preferences.
(() => {
  const button = document.getElementById('motionToggle');
  if (!button || typeof window.matchMedia !== 'function') return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let paused = false;
  function syncMotion() {
    root.classList.toggle('motion-enabled', !preference.matches);
    root.classList.toggle('motion-paused', paused);
    button.hidden = preference.matches;
    button.setAttribute('aria-label', paused ? 'Resume decorative animations' : 'Pause decorative animations');
    button.querySelector('.motion-label').textContent = paused ? 'Resume motion' : 'Pause motion';
    button.querySelector('[aria-hidden]').textContent = paused ? '▶' : 'Ⅱ';
  }
  button.addEventListener('click', () => { paused = !paused; syncMotion(); });
  if (preference.addEventListener) preference.addEventListener('change', syncMotion);
  else if (preference.addListener) preference.addListener(syncMotion);
  syncMotion();
})();
