let items=[],cat='All',rating=5;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// theme toggle
function themeLabel(){$('themeBtn').textContent=document.documentElement.dataset.theme==='dark'?'☀️ Light':'🌙 Dark';}
themeLabel();
$('themeBtn').onclick=()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';
document.documentElement.dataset.theme=next;try{localStorage.setItem('aft-theme',next)}catch(e){}themeLabel();};
fetch('data.json').then(r=>r.json()).then(d=>{items=d.items;
$('count').textContent=items.length+' free things · last updated '+d.updated;
const counts={};items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
$('catCounts').innerHTML=Object.entries(counts).map(([c,n])=>`<li><span>${esc(c)}</span><span>${n} free</span></li>`).join('');
chips(counts);render();}).catch(()=>{$('count').textContent='Could not load the list. Please refresh.';});
function chips(counts){counts=counts||{};if(!Object.keys(counts).length)items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
const cats=['All',...Object.keys(counts)];
$('chips').innerHTML=cats.map(c=>`<button class="chip${c===cat?' on':''}" data-c="${esc(c)}" aria-pressed="${c===cat}">${esc(c)} <span class="n">${c==='All'?items.length:counts[c]}</span></button>`).join('');
document.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{cat=b.dataset.c;chips();render();});}
function render(){const q=$('q').value.trim().toLowerCase();
let list=items.filter(i=>(cat==='All'||i.cat===cat)&&((i.name+' '+i.gives+' '+i.tags+' '+i.cat).toLowerCase().includes(q)));
list=[...list].sort($('sort').value==='name'?(a,b)=>a.name.localeCompare(b.name):(a,b)=>b.added.localeCompare(a.added)||a.name.localeCompare(b.name));
$('empty').hidden=list.length>0;
$('resultCount').textContent=list.length===items.length?`Showing all ${list.length} free things`:`Showing ${list.length} of ${items.length} free things`;
$('grid').innerHTML=list.map(i=>`<article class="card" data-cat="${esc(i.cat)}">
<div class="cardtop"><span class="mono" aria-hidden="true">${esc(i.name.trim()[0]||'F')}</span><span class="cat">${esc(i.cat)}</span></div>
<h3>${esc(i.name)}</h3><p class="gives">${esc(i.gives)}</p>
<p class="limit">Free limit: ${esc(i.limit)}</p>
<p class="meta"><span>${esc(i.card)}</span><span>Link: ${esc(i.status)}</span><span>Added ${esc(i.added)}</span></p>
<a class="open" href="${esc(i.url)}" target="_blank" rel="noopener" aria-label="Open ${esc(i.name)} free in a new tab">Open free</a></article>`).join('');}
$('q').oninput=render;$('sort').onchange=render;
// reviews: positive (4-5 star) shown publicly; lower ratings saved privately, not displayed
const KEY='aft-reviews';
function loadReviews(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
function showReviews(){const pos=loadReviews().filter(r=>r.rating>=4);
$('reviews').innerHTML=pos.length?pos.map(r=>`<div class="review"><strong>${'★'.repeat(r.rating)}</strong> ${esc(r.text)}<br><span class="meta2">— ${esc(r.name)}</span></div>`).join(''):'<p>No reviews yet — be the first.</p>';}
function drawStars(){$('stars').innerHTML=[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" class="${n<=rating?'on':''}" aria-label="${n} stars" aria-pressed="${n===rating}">★</button>`).join('');
document.querySelectorAll('#stars button').forEach(b=>b.onclick=()=>{rating=+b.dataset.n;drawStars();});}
drawStars();showReviews();
$('rform').onsubmit=e=>{e.preventDefault();const r={name:$('rname').value.trim(),text:$('rtext').value.trim(),rating,at:new Date().toISOString()};
const all=loadReviews();all.unshift(r);localStorage.setItem(KEY,JSON.stringify(all.slice(0,100)));
fetch('https://formsubmit.co/ajax/hjkg67773@gmail.com',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:'All Free Things review '+rating+' stars',name:r.name,review:r.text})}).catch(()=>{});
$('rmsg').textContent=rating>=4?'Thank you! Your review is live above.':'Thank you! Your feedback reached us privately.';
e.target.reset();rating=5;drawStars();showReviews();};
