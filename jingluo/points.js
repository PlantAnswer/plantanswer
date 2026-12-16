(()=>{
const $=s=>document.querySelector(s);
const REGIONS=['頭面頸','胸腹脅','背腰','上肢','下肢'];
const state={q:'',region:'',channel:''};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const total=POINTS.reduce((n,a)=>n+a.pts.length,0);

// 讀取網址條件，例如 points.html?channel=ST 或 ?q=井穴
const params=new URLSearchParams(location.search);
state.q=params.get('q')||'';
state.region=REGIONS.includes(params.get('region'))?params.get('region'):'';
state.channel=POINTS.some(a=>a.id===(params.get('channel')||'').toUpperCase())?params.get('channel').toUpperCase():'';
$('#q').value=state.q;

function chip(label,value,key,extra=''){
 return `<button type="button" data-key="${key}" data-value="${esc(value)}" aria-pressed="${state[key]===value}"${extra}>${label}</button>`;
}
$('#regions').innerHTML=chip('全部','','region')+REGIONS.map(r=>chip(r,r,'region')).join('');
$('#channels').innerHTML=chip('全部','','channel')+POINTS.map(a=>chip(`<i style="background:${a.ink}"></i>${a.name.replace(/^[手足][太少][陰陽]|^[手足]陽明|^[手足]厥陰/,'')}<small>${a.id}</small>`,a.id,'channel',` title="${a.name}"`)).join('');

document.querySelectorAll('.chips').forEach(box=>box.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 state[b.dataset.key]=b.dataset.value;render();
}));

const norm=s=>s.toUpperCase().replace(/\s+/g,'');
function match(a,p){
 if(state.region&&p.region!==state.region)return false;
 if(state.channel&&a.id!==state.channel)return false;
 const q=norm(state.q);if(!q)return true;
 const hay=norm([p.code,p.title,p.where,p.region,p.tags.join(' '),a.name,a.id,a.en].join(' '));
 return q.split(/[,，、]/).filter(Boolean).every(t=>hay.includes(t));
}

function card(a,p){
 const n=p.code.slice(a.id.length);
 return `<li><a class="point" href="index.html#${p.code}" style="--ink:${a.ink}" aria-label="${esc(p.title)}，${a.name}第${n}穴，${esc(p.where)}。在立體人體上查看">
  <div class="code"><span>${a.id}</span>${n}</div>
  <h3>${esc(p.title)}</h3>
  <p class="where">${esc(p.where)}</p>
  <div class="meta"><span class="region">${p.region}</span>${p.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>
  <span class="go">在人體上看<svg viewBox="0 0 20 20"><path d="M3 10h13m-5-5 5 5-5 5"/></svg></span>
 </a></li>`;
}

function render(){
 document.querySelectorAll('.chips button').forEach(b=>b.setAttribute('aria-pressed',state[b.dataset.key]===b.dataset.value));
 let shown=0,html='';
 for(const a of POINTS){
  const list=a.pts.filter(p=>match(a,p));if(!list.length)continue;shown+=list.length;
  html+=`<section class="channel" style="--ink:${a.ink}">
   <div class="channel-head">
    <div class="name"><h2>${a.name}</h2><span class="eng">${a.id} · ${a.en.toUpperCase()}</span></div>
    <p class="way">${a.way.join('<i>→</i>')}</p>
    <p class="count">本經 ${a.count} 穴，收錄 ${a.pts.length} 個代表穴</p>
    <a class="trace" href="index.html#${a.id}">看整條循行</a>
   </div>
   <ul class="grid">${list.map(p=>card(a,p)).join('')}</ul>
  </section>`;
 }
 $('#results').innerHTML=html;
 $('#empty').hidden=shown>0;
 const filtered=state.q||state.region||state.channel;
 $('#tally').textContent=filtered?`找到 ${shown} 個穴位（共 ${total} 穴）`:`共 ${total} 個代表穴`;
 $('#reset').hidden=!filtered;
 $('#clear').hidden=!state.q;
 // 把條件寫回網址，方便上課時直接分享某個篩選結果
 const u=new URLSearchParams();
 if(state.q)u.set('q',state.q);if(state.region)u.set('region',state.region);if(state.channel)u.set('channel',state.channel);
 history.replaceState(null,'',location.pathname+(u.toString()?'?'+u:''));
}

let timer;
$('#q').addEventListener('input',e=>{clearTimeout(timer);timer=setTimeout(()=>{state.q=e.target.value.trim();render()},120)});
$('#clear').addEventListener('click',()=>{$('#q').value='';state.q='';render();$('#q').focus()});
$('#reset').addEventListener('click',()=>{$('#q').value='';Object.assign(state,{q:'',region:'',channel:''});render()});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&document.activeElement!==$('#q')){e.preventDefault();$('#q').focus()}
 if(e.key==='Escape'&&document.activeElement===$('#q')){$('#clear').click()}
});
render();
})();
