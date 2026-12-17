let items=[],cat='All',rating=5;
const $=id=>document.getElementById(id);
fetch('data.json').then(r=>r.json()).then(d=>{items=d.items;$('count').textContent=items.length+' free things · last updated '+d.updated;chips();render();});
function chips(){const cats=['All',...new Set(items.map(i=>i.cat))];$('chips').innerHTML=cats.map(c=>`<button class="chip${c===cat?' on':''}" data-c="${c}">${c}</button>`).join('');
document.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{cat=b.dataset.c;chips();render();});}
function render(){const q=$('q').value.toLowerCase();let list=items.filter(i=>(cat==='All'||i.cat===cat)&&((i.name+' '+i.gives+' '+i.tags+' '+i.cat).toLowerCase().includes(q)));
if($('sort').value==='name')list.sort((a,b)=>a.name.localeCompare(b.name));else list.sort((a,b)=>b.added.localeCompare(a.added));
$('empty').hidden=list.length>0;
$('grid').innerHTML=list.map(i=>`<article class="card"><span class="cat">${i.cat}</span><h3>${i.name}</h3><p class="gives">${i.gives}</p><p class="limit">Free limit: ${i.limit}</p><p class="meta">${i.card} · Link: ${i.status} · Added ${i.added}</p><a class="open" href="${i.url}" target="_blank" rel="noopener">Open free →</a></article>`).join('');}
$('q').oninput=render;$('sort').onchange=render;
// reviews: positive (4-5 star) shown publicly; lower ratings saved privately, not displayed
const KEY='aft-reviews';
function loadReviews(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
function showReviews(){const pos=loadReviews().filter(r=>r.rating>=4);
$('reviews').innerHTML=pos.length?pos.map(r=>`<div class="review"><strong>${'★'.repeat(r.rating)}</strong> ${r.text.replace(/</g,'&lt;')}<br><span class="meta">— ${r.name.replace(/</g,'&lt;')}</span></div>`).join(''):'<p>No reviews yet — be the first.</p>';}
function drawStars(){$('stars').innerHTML=[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" class="${n<=rating?'on':''}" aria-label="${n} stars">★</button>`).join('');
document.querySelectorAll('#stars button').forEach(b=>b.onclick=()=>{rating=+b.dataset.n;drawStars();});}
drawStars();showReviews();
$('rform').onsubmit=e=>{e.preventDefault();const r={name:$('rname').value.trim(),text:$('rtext').value.trim(),rating,at:new Date().toISOString()};
const all=loadReviews();all.unshift(r);localStorage.setItem(KEY,JSON.stringify(all.slice(0,100)));
fetch('https://formsubmit.co/ajax/hjkg67773@gmail.com',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:'All Free Things review '+rating+' stars',name:r.name,review:r.text})}).catch(()=>{});
$('rmsg').textContent=rating>=4?'Thank you! Your review is live above.':'Thank you! Your feedback reached us privately.';
e.target.reset();rating=5;drawStars();showReviews();};
