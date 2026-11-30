{
const $=s=>document.querySelector(s);
const svg=$('#scene'),dyn=$('#dyn'),tapeG=$('#tapeG'),coinG=$('#coinG'),readG=$('#readG'),magG=$('#magG');
const L=40,START=38,TOL=1.5,S=8,BX=360,Y0=292,G=980,SLOW=1.8,MUS=0.26,MUB=0.22,LOSS=0.85;
const MATS={sand:{n:'砂紙',mu:0.80,fill:'url(#pSand)'},wood:{n:'木頭',mu:0.42,fill:'url(#pWood)'},acr:{n:'壓克力板',mu:0.20,fill:'url(#gAcr)'},paper:{n:'A4影印紙',mu:0.32,fill:'#fdfdf9'}};
const ORDER=['sand','wood','acr','paper'];
const COINS={'10':{n:'10 元',r:1.3},'5':{n:'5 元',r:1.1}};
// loc: none | start | wrong | bottom | drag
const st={h:15,coin:null,n:1,loc:'none',u:START,mat:null,tape:false,busy:false,pos:null};
const blank=()=>Object.fromEntries(ORDER.map(k=>[k,[null,null,null]]));
let data=blank(),hist=[],fresh=null;
const rn=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const th=()=>Math.asin(st.h/L);
const msg=(t,warn)=>{const m=$('#msg');m.textContent=t;m.classList.toggle('warn',!!warn)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const onSlope=()=>st.loc==='start'||st.loc==='wrong';
const coinName=()=>st.coin?`${COINS[st.coin].n} × ${st.n} 枚`:'未選';

function slopePt(u){const a=th();return{x:BX-u*Math.cos(a)*S,y:Y0-u*Math.sin(a)*S}}
function coinPos(p,k=0){
  const r=COINS[st.coin].r*S,a=th(),s=Math.sin(a),c=Math.cos(a),off=3.6+k*3.4;
  if(p.u!=null){const q=slopePt(p.u);return{x:q.x+s*off,y:q.y-c*off,rot:a*180/Math.PI,r}}
  return{x:BX+p.x*S,y:Y0-off,rot:0,r};
}
function drawCoin(){
  if(!st.coin||!st.pos||st.loc==='none'){coinG.innerHTML='';return}
  let o='';
  for(let k=0;k<st.n;k++){const p=coinPos(st.pos,k);o+=`<g transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.rot.toFixed(2)})"><ellipse rx="${p.r}" ry="3.6" fill="url(#gCoin)" stroke="#6d7278" stroke-width=".8"/><ellipse cy="-1.2" rx="${p.r*.8}" ry="1.6" fill="#fff" opacity=".55"/></g>`}
  const top=coinPos(st.pos,st.n-1);
  if(st.loc==='wrong')o+=`<circle cx="${top.x}" cy="${top.y}" r="${top.r+8}" fill="none" stroke="#e2453c" stroke-width="2.5" stroke-dasharray="4 3"/><text x="${top.x}" y="${top.y-top.r-14}" text-anchor="middle" font-size="14" font-weight="700" fill="#e2453c">位置錯誤！</text>`;
  if(!st.busy)o+=`<circle class="coinHit" cx="${top.x}" cy="${top.y}" r="18" fill="transparent"/>`;
  coinG.innerHTML=o;
}
function drawScene(){
  const a=th(),s=Math.sin(a),c=Math.cos(a),T=slopePt(L),Tx=T.x,Ty=T.y;
  let o='';
  const bh=300-(Ty+6),n=Math.max(1,Math.round(bh/26)),cols=['#e06d5b','#4c8fd6','#f2b134','#5bb47a','#8a6bd1'];
  for(let i=0;i<n;i++){const y=300-(i+1)*bh/n;o+=`<rect x="${Tx-40}" y="${y}" width="${50-(i%2)*6}" height="${bh/n-1}" rx="3" fill="${cols[i%5]}" stroke="#0003"/>`}
  o+=`<polygon points="${BX},${Y0} ${Tx},${Ty} ${Tx},${Ty+6} ${BX},${Y0+6}" fill="#cfc8bb" stroke="#958d80"/>`;
  // 10 cm scale on the board
  for(let i=0;i<=4;i++){const p=slopePt(i*10),x2=p.x-s*11,y2=p.y+c*11,lx=i?p.x-s*24:BX-24,ly=i?p.y+c*24:Y0+1;
    o+=`<line x1="${p.x+s*1}" y1="${p.y-c*1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="1.6"/><rect x="${lx-13}" y="${ly-9}" width="26" height="17" rx="5" fill="#fff" stroke="#958d80"/><text x="${lx}" y="${ly+4}" text-anchor="middle" font-size="12" font-weight="700" fill="#333">${i*10}</text>`}
  const mid=slopePt(16);
  o+=`<text x="${mid.x+s*16}" y="${mid.y-c*16}" transform="rotate(${a*180/Math.PI} ${mid.x+s*16} ${mid.y-c*16})" text-anchor="middle" font-size="15" fill="#d84b4b" font-weight="700">硬紙板（cm）</text>`;
  // start line
  const sp=slopePt(START);
  o+=`<line x1="${sp.x}" y1="${sp.y}" x2="${sp.x+s*30}" y2="${sp.y-c*30}" stroke="#1b9e55" stroke-width="2.5" stroke-dasharray="5 3"/><rect x="${sp.x+s*30-26}" y="${sp.y-c*30-26}" width="52" height="22" rx="11" fill="#1b9e55"/><text x="${sp.x+s*30}" y="${sp.y-c*30-10}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">起點線</text>`;
  if(st.mat){const m=MATS[st.mat];o+=`<rect x="${BX}" y="${Y0}" width="480" height="8" fill="${m.fill}" stroke="#0004" stroke-width=".8"/><rect x="${BX+190}" y="${Y0-56}" width="${m.n.length*16+22}" height="26" rx="13" fill="#fff" stroke="#22a9b8" stroke-width="2"/><text x="${BX+201}" y="${Y0-38}" font-size="15" font-weight="700" fill="#127c88">${m.n}</text>`}
  else o+=`<rect x="${BX}" y="${Y0-40}" width="480" height="48" rx="8" fill="#22a9b81a" stroke="#22a9b8" stroke-width="2" stroke-dasharray="6 4"/><text x="${BX+240}" y="${Y0-10}" text-anchor="middle" font-size="16" fill="#127c88">把材質拖到這裡</text>`;
  dyn.innerHTML=o;
  if(st.tape){let t=`<rect x="352" y="303" width="496" height="18" fill="#ffd23f" stroke="#c9a000"/><rect x="848" y="300" width="34" height="26" rx="6" fill="#d33d3d"/><text x="865" y="318" font-size="9" fill="#fff" text-anchor="middle">60cm</text>`;
    for(let i=0;i<=60;i++){const x=BX+i*S,l=i%10?i%5?3.5:6:9;t+=`<line x1="${x}" y1="303" x2="${x}" y2="${303+l}" stroke="#222" stroke-width=".7"/>`;if(i%5===0)t+=`<text x="${x}" y="319" font-size="${i%10?5:7}" text-anchor="middle" fill="#222">${i}</text>`}
    tapeG.innerHTML=t}
  else tapeG.innerHTML=`<rect x="${BX}" y="306" width="480" height="24" rx="6" fill="#ffd23f33" stroke="#c9a000" stroke-width="2" stroke-dasharray="6 4"/><text x="${BX+240}" y="323" text-anchor="middle" font-size="14" fill="#8a6d00">捲尺固定在這裡（0 對準斜坡底端）</text>`;
  drawCoin();
}
function checks(){
  const slide=Math.tan(th())>MUS;
  const c1={none:[0,'把硬幣放到斜坡的起點線'],start:[1,`硬幣在起點線（${coinName()}）`],wrong:[-1,`硬幣位置不對（在 ${st.u.toFixed(1)} cm 處），要放在起點線`],bottom:[0,'把硬幣放回斜坡起點線，每次都放同一個位置'],drag:[0,'移動硬幣中…']}[st.loc];
  const c=[c1,[st.mat?1:0,'已鋪設接觸面材質'],[st.tape?1:0,'捲尺已固定，0 對準斜坡底端'],[slide?1:-1,slide?'斜坡夠陡，硬幣能滑動':'斜坡太低，硬幣可能滑不下來']];
  $('#checks').innerHTML=c.map(([ok,t])=>`<li class="${ok>0?'ok':ok<0?'bad':''}">${t}</li>`).join('');
  const can=!st.busy&&st.coin&&st.mat&&st.tape&&st.loc!=='none';
  $('#one').disabled=$('#auto').disabled=!can;
  document.querySelectorAll('.drag,#h,.seg button,#off').forEach(e=>e.disabled=st.busy);
  document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',+b.dataset.n===st.n));
  return c.every(x=>x[0]>0);
}
function cond(){
  $('#hv').textContent=st.h.toFixed(1)+' cm';
  $('#ang').textContent='斜坡角度約 '+(th()*180/Math.PI).toFixed(1)+'°';
  $('#cond').innerHTML=[`斜坡高度 ${st.h.toFixed(1)} cm`,'斜坡長 40 cm（固定）',`硬幣 ${coinName()}`,`材質 ${st.mat?MATS[st.mat].n:'未鋪設'}`].map(t=>`<span>${t}</span>`).join('');
  document.querySelectorAll('.drag').forEach(b=>b.classList.toggle('on',(b.dataset.kind==='coin'&&b.dataset.v===st.coin)||(b.dataset.kind==='mat'&&b.dataset.v===st.mat)||(b.dataset.kind==='tape'&&st.tape)));
}
const fmt=v=>v==null?'':v>60?'＞60':v.toFixed(1);
const avgOf=a=>a.some(v=>v==null)?null:a.some(v=>v>60)?61:a.reduce((s,v)=>s+v,0)/3;
const avg=k=>avgOf(data[k]);
function tableHTML(d,mark){
  const av=ORDER.map(k=>avgOf(d[k]));
  const vals=av.filter(v=>v!=null),mx=vals.length>1?Math.max(...vals):null;
  let h=`<thead><tr><th>次數＼材質</th>${ORDER.map(k=>`<th>${MATS[k].n}</th>`).join('')}</tr></thead><tbody>`;
  ['第一次','第二次','第三次'].forEach((r,i)=>{h+=`<tr><th>${r}</th>${ORDER.map(k=>`<td class="${mark&&fresh===k+i?'new':''}">${fmt(d[k][i])}</td>`).join('')}</tr>`});
  h+=`<tr class="avg"><th>平均</th>${av.map(v=>`<td>${v==null?'':v>60?'＞60':v.toFixed(1)}</td>`).join('')}</tr>`;
  h+=`<tr><th>較遠</th>${av.map(v=>`<td class="chk">${mx!=null&&v===mx?'✓':''}</td>`).join('')}</tr></tbody>`;
  return h;
}
function render(){
  $('#tbl').innerHTML=tableHTML(data,true);fresh=null;
  const av=ORDER.map(k=>[k,avg(k)]);
  $('#bars').innerHTML=av.map(([k,v])=>`<div class="bar"><span>${MATS[k].n}</span><span style="background:var(--soft);border-radius:6px"><i style="width:${v==null?0:Math.min(v,60)/60*100}%"></i></span><b>${v==null?'—':v>60?'＞60':v.toFixed(1)+' cm'}</b></div>`).join('');
  const got=av.filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
  $('#rank').textContent=got.length>1?'滑行距離由遠到近：'+got.map(x=>MATS[x[0]].n).join(' ＞ '):'完成兩種以上材質的三次滑行後，會在這裡比較遠近。';
  $('#hist').hidden=!hist.length;
  $('#histBody').innerHTML=hist.map(x=>`<p class="note">斜坡高度 ${x.h.toFixed(1)} cm、${x.coin?COINS[x.coin].n+' × '+x.n+' 枚':'未選硬幣'}</p><div class="scroll"><table>${tableHTML(x.d,false)}</table></div>`).join('');
}
const hasData=()=>ORDER.some(k=>data[k].some(v=>v!=null));
function archive(){if(hasData()){hist.unshift({h:st.h,coin:st.coin,n:st.n,d:data});data=blank();render();return true}return false}
const ARCH='（條件改變，之前的紀錄已另存到「之前的紀錄」，表格重新開始。）';
function clearRead(){readG.innerHTML='';magG.innerHTML=''}
function placeStart(){st.loc='start';st.u=START;st.pos={u:START};clearRead();drawCoin()}
function refresh(){drawScene();cond();checks()}

// put the coin stack at position u (cm from bottom along the slope)
function setAt(u){
  clearRead();
  if(Math.abs(u-START)<=TOL){placeStart();msg(`${coinName()}已放在起點線上。`)}
  else{st.loc='wrong';st.u=Math.max(.5,Math.min(40.5,u));st.pos={u:st.u};
    msg(u>START?`放錯位置！硬幣超出起點線，快掉出斜坡頂端了。每次都要放在同一個位置——綠色的「起點線」。`:`放錯位置！硬幣放在斜坡約 ${st.u.toFixed(1)} cm 處，不在起點線（約 ${START} cm）。每次都要放在同一個位置，請把硬幣拖到綠色的起點線。`,true)}
}
function dropCoin(v,u){
  if(st.busy)return;
  if(st.coin&&v!==st.coin&&onSlope()){msg(`斜坡上已經有${COINS[st.coin].n}硬幣。疊放要用同一種硬幣；要換成${COINS[v].n}，請先按「取下硬幣」。`,true);return}
  let extra='';
  if(st.coin!==v){if(st.coin&&archive())extra=ARCH;st.coin=v;setAt(u)}
  else if(onSlope()&&Math.abs(u-st.u)<3){
    if(st.n>=3){msg('最多只能疊三枚硬幣。',true);return}
    if(archive())extra=ARCH;st.n++;
    if(st.loc==='wrong')setAt(st.u);else msg(`疊上第 ${st.n} 枚，共 ${st.n} 枚${COINS[v].n}硬幣。`);
  }
  else setAt(u);
  if(extra)msg($('#msg').textContent+extra,$('#msg').classList.contains('warn'));
  refresh();
}
function place(kind,v){
  if(st.busy)return;
  if(kind==='coin'){dropCoin(v,START);return}
  if(kind==='mat'){st.mat=v;if(st.loc==='bottom'){st.loc='none';clearRead()}msg(`已在斜坡下方鋪上${MATS[v].n}。${st.loc==='none'&&st.coin?'請把硬幣放回起點線。':''}`)}
  if(kind==='tape'){st.tape=true;msg('捲尺已固定，0 cm 對準斜坡底端。')}
  refresh();
}

function trial(){
  return new Promise(res=>{
    const a=th(),s=Math.sin(a),c=Math.cos(a),mb=MUB*(1+rn()*.03);
    if(Math.tan(a)<=MUS*(1+rn()*.02)){
      const t0=performance.now();
      const wig=now=>{const t=(now-t0)/1000;st.pos={u:START-Math.min(.25,t*.4)};drawCoin();if(t<.8)requestAnimationFrame(wig);else res(null)};
      requestAnimationFrame(wig);return;
    }
    const a1=G*(s-mb*c),t1=Math.sqrt(2*START/a1),v1=Math.sqrt(LOSS)*a1*t1;
    const mk=MATS[st.mat].mu*(1+rn()*.04/Math.sqrt(st.n)),a2=mk*G,d=v1*v1/(2*a2),t2=v1/a2;
    const stopAt=Math.min(d,66),tEnd=d>66?(v1-Math.sqrt(v1*v1-2*a2*66))/a2:t2;
    const t0=performance.now();
    const step=now=>{
      const t=(now-t0)/1000/SLOW;
      if(t<t1)st.pos={u:START-.5*a1*t*t};
      else{const q=t-t1;st.pos={x:q>=tEnd?stopAt:v1*q-.5*a2*q*q}}
      drawCoin();
      if(t<t1+tEnd)requestAnimationFrame(step);else{st.pos={x:stopAt};drawCoin();showRead(stopAt,d);res(d)}
    };
    requestAnimationFrame(step);
  });
}
function showRead(x,d){
  const p=coinPos({x},st.n-1),over=d>60,lab=over?'超過 60 cm':d.toFixed(1)+' cm',px=p.x;
  readG.innerHTML=`<line x1="${px}" y1="${p.y}" x2="${px}" y2="322" stroke="#e2453c" stroke-width="1.4" stroke-dasharray="3 2"/><rect x="${px-40}" y="${p.y-42}" width="80" height="26" rx="13" fill="#e2453c"/><text x="${px}" y="${p.y-24}" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${lab}</text>`;
  if(over){magG.innerHTML='';return}
  magG.innerHTML=`<circle cx="885" cy="92" r="72" fill="#fff"/><g clip-path="url(#magClip)"><g transform="translate(885 92) scale(3.2) translate(${-px} -306)"><use href="#dyn"/><use href="#tapeG"/><use href="#coinG"/><line x1="${px}" y1="${p.y}" x2="${px}" y2="322" stroke="#e2453c" stroke-width=".4"/></g></g><circle cx="885" cy="92" r="72" fill="none" stroke="#22a9b8" stroke-width="5"/><text x="885" y="182" text-anchor="middle" font-size="13" fill="#127c88">放大讀數</text>`;
}
function record(i,d){data[st.mat][i]=Math.round(d*10)/10;fresh=st.mat+i;render()}
function blocked(){
  if(st.loc==='wrong'){msg(`硬幣放錯位置了（在 ${st.u.toFixed(1)} cm 處）！請把硬幣拖到綠色的起點線再放手，每次都要放在同一個位置，比較才公平。`,true);drawCoin();return true}
  if(st.loc==='bottom'){msg('硬幣還在斜坡下面。請把硬幣放回斜坡的起點線，每次都放同一個位置。',true);return true}
  if(st.loc!=='start'){msg('請先把硬幣放到斜坡的起點線。',true);return true}
  return false;
}
async function runOne(){
  if(blocked())return;
  st.busy=true;checks();drawCoin();msg('放手！硬幣滑下來了……');
  const d=await trial();
  st.busy=false;
  if(d==null){placeStart();msg('硬幣沒有滑下來：斜坡太低，硬紙板對硬幣的摩擦力讓它停在原地。把斜坡墊高一點再試試。',true)}
  else{st.loc='bottom';let i=data[st.mat].indexOf(null);if(i<0){data[st.mat]=[null,null,null];i=0}record(i,d);msg(`${MATS[st.mat].n}：第${'一二三'[i]}次滑行距離 ${fmt(Math.round(d*10)/10)} cm。${d>60?'超過捲尺範圍，可以把斜坡降低再試。':'下一次請把硬幣放回同一條起點線。'}`)}
  drawCoin();checks();
}
async function runAuto(){
  if(blocked())return;
  if(!checks()){msg('斜坡太低，硬幣滑不下來，請先把斜坡墊高再自動滑行。',true);return}
  st.busy=true;data[st.mat]=[null,null,null];render();
  for(let i=0;i<3;i++){
    placeStart();checks();msg(`裝置穩定，硬幣自動放回起點線，滑行第${'一二三'[i]}次……`);await sleep(500);
    const d=await trial();record(i,d);await sleep(1000);
  }
  const v=avg(st.mat);st.busy=false;st.loc='bottom';drawCoin();
  msg(`${MATS[st.mat].n}三次完成，平均滑行距離 ${v>60?'超過 60':v.toFixed(1)} cm。換另一種材質，再把硬幣放回起點線繼續比較！`);
  checks();
}

// tray drag & drop
let drag=null;
function toSvg(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
function proj(p){const a=th(),s=Math.sin(a),c=Math.cos(a),dx=p.x-BX,dy=p.y-Y0;return{u:(-dx*c-dy*s)/S,h:dx*s-dy*c}}
document.querySelectorAll('.drag').forEach(b=>{
  b.addEventListener('pointerdown',e=>{if(st.busy)return;drag={b,x:e.clientX,y:e.clientY,moved:false,g:null};b.setPointerCapture(e.pointerId)});
  b.addEventListener('pointermove',e=>{
    if(!drag||drag.b!==b)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){drag.moved=true;drag.g=b.firstElementChild.cloneNode(true);drag.g.classList.add('ghost');document.body.append(drag.g)}
    if(drag.g){drag.g.style.left=e.clientX+'px';drag.g.style.top=e.clientY+'px'}
  });
  b.addEventListener('pointerup',e=>{
    if(!drag||drag.b!==b)return;
    const {moved,g}=drag;drag=null;if(g)g.remove();
    const k=b.dataset.kind,v=b.dataset.v;
    if(!moved){place(k,v);return}
    const r=svg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){msg('請把它拖到實驗台上。',true);return}
    const p=toSvg(e);
    if(k==='coin'){const q=proj(p);if(q.u>=-1&&q.u<=43&&q.h>-12&&q.h<70)dropCoin(v,q.u);else msg('硬幣要放在斜坡（硬紙板）上，對準綠色的起點線。',true)}
    else if(p.x>BX-30&&p.y>200)place(k,v);
    else msg(k==='mat'?'材質要鋪在斜坡底端右邊的桌面上。':'捲尺要固定在斜坡底端右邊的桌面上。',true);
  });
  b.addEventListener('pointercancel',()=>{if(drag?.g)drag.g.remove();drag=null});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();place(b.dataset.kind,b.dataset.v)}});
});
// drag the coin that is already in the scene
let cd=null;
svg.addEventListener('pointerdown',e=>{
  if(st.busy||!e.target.closest('.coinHit'))return;
  cd={from:st.loc};st.loc='drag';clearRead();svg.setPointerCapture(e.pointerId);checks();
});
svg.addEventListener('pointermove',e=>{
  if(!cd)return;const q=proj(toSvg(e));st.pos={u:Math.max(0,Math.min(41,q.u))};drawCoin();
});
const endCd=e=>{if(!cd)return;cd=null;const q=proj(toSvg(e));setAt(Math.max(0,Math.min(41,q.u)));refresh()};
svg.addEventListener('pointerup',endCd);svg.addEventListener('pointercancel',endCd);

document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.n;if(n===st.n||st.busy)return;
  const ar=archive();st.n=n;
  msg(`疊放 ${n} 枚硬幣。${st.coin?'':'請選一種硬幣放到起點線。'}${ar?ARCH:''}`);refresh();
});
$('#off').onclick=()=>{if(st.busy)return;st.loc='none';clearRead();msg('已取下硬幣，可以換另一種硬幣。');refresh()};

let archivedThisMove=false;
$('#h').addEventListener('input',e=>{
  if(!archivedThisMove&&archive()){archivedThisMove=true;msg('改變斜坡高度'+ARCH)}
  st.h=+e.target.value;
  if(st.loc==='bottom'){st.loc='none';clearRead()}
  if(onSlope())st.pos={u:st.u};
  refresh();
});
$('#h').addEventListener('change',()=>archivedThisMove=false);
$('#one').onclick=runOne;$('#auto').onclick=runAuto;
$('#clr').onclick=()=>{data=blank();render();msg('本組紀錄已清除。')};
$('#copy').onclick=async()=>{
  const rows=[['次數',...ORDER.map(k=>MATS[k].n)],...['第一次','第二次','第三次'].map((r,i)=>[r,...ORDER.map(k=>fmt(data[k][i]))]),['平均',...ORDER.map(k=>{const v=avg(k);return v==null?'':v>60?'＞60':v.toFixed(1)})]];
  const txt=`斜坡高度 ${st.h} cm，硬幣 ${coinName()}\n`+rows.map(r=>r.join('\t')).join('\n');
  try{await navigator.clipboard.writeText(txt);msg('表格已複製，可以貼到試算表或文件。')}catch(_){msg('這個瀏覽器不允許複製，請直接框選表格複製。',true)}
};
['t0','t1','t2','t3','t4'].forEach(id=>{const t=$('#'+id);try{t.value=localStorage.getItem('fric-'+id)||''}catch(_){}t.addEventListener('input',()=>{try{localStorage.setItem('fric-'+id,t.value)}catch(_){}})});

refresh();render();
msg('步驟：調整斜坡高度 → 把硬幣拖到斜坡的綠色起點線 → 把材質拖到斜坡下方 → 固定捲尺。');
}
{
const $=s=>document.querySelector(s);
const svg=$('#scene'),dyn=$('#dyn'),tapeG=$('#tapeG'),coinG=$('#coinG'),readG=$('#readG'),magG=$('#magG');
const L=40,START=38,TOL=1.5,S=8,BX=360,Y0=292,G=980,SLOW=1.8,MUS=0.26,MUB=0.22,LOSS=0.85;
const MATS={sand:{n:'砂紙',mu:0.80,fill:'url(#pSand)'},wood:{n:'木頭',mu:0.42,fill:'url(#pWood)'},acr:{n:'壓克力板',mu:0.20,fill:'url(#gAcr)'},paper:{n:'A4影印紙',mu:0.32,fill:'#fdfdf9'}};
const ORDER=['sand','wood','acr','paper'];
const COINS={'10':{n:'10 元',r:1.3},'5':{n:'5 元',r:1.1}};
// loc: none | start | wrong | bottom | drag
const st={h:15,coin:null,n:1,loc:'none',u:START,mat:null,tape:false,busy:false,pos:null};
const blank=()=>Object.fromEntries(ORDER.map(k=>[k,[null,null,null]]));
let data=blank(),hist=[],fresh=null;
const rn=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const th=()=>Math.asin(st.h/L);
const msg=(t,warn)=>{const m=$('#msg');m.textContent=t;m.classList.toggle('warn',!!warn)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const onSlope=()=>st.loc==='start'||st.loc==='wrong';
const coinName=()=>st.coin?`${COINS[st.coin].n} × ${st.n} 枚`:'未選';

function slopePt(u){const a=th();return{x:BX-u*Math.cos(a)*S,y:Y0-u*Math.sin(a)*S}}
function coinPos(p,k=0){
  const r=COINS[st.coin].r*S,a=th(),s=Math.sin(a),c=Math.cos(a),off=3.6+k*3.4;
  if(p.u!=null){const q=slopePt(p.u);return{x:q.x+s*off,y:q.y-c*off,rot:a*180/Math.PI,r}}
  return{x:BX+p.x*S,y:Y0-off,rot:0,r};
}
function drawCoin(){
  if(!st.coin||!st.pos||st.loc==='none'){coinG.innerHTML='';return}
  let o='';
  for(let k=0;k<st.n;k++){const p=coinPos(st.pos,k);o+=`<g transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.rot.toFixed(2)})"><ellipse rx="${p.r}" ry="3.6" fill="url(#gCoin)" stroke="#6d7278" stroke-width=".8"/><ellipse cy="-1.2" rx="${p.r*.8}" ry="1.6" fill="#fff" opacity=".55"/></g>`}
  const top=coinPos(st.pos,st.n-1);
  if(st.loc==='wrong')o+=`<circle cx="${top.x}" cy="${top.y}" r="${top.r+8}" fill="none" stroke="#e2453c" stroke-width="2.5" stroke-dasharray="4 3"/><text x="${top.x}" y="${top.y-top.r-14}" text-anchor="middle" font-size="14" font-weight="700" fill="#e2453c">位置錯誤！</text>`;
  if(!st.busy)o+=`<circle class="coinHit" cx="${top.x}" cy="${top.y}" r="18" fill="transparent"/>`;
  coinG.innerHTML=o;
}
function drawScene(){
  const a=th(),s=Math.sin(a),c=Math.cos(a),T=slopePt(L),Tx=T.x,Ty=T.y;
  let o='';
  const bh=300-(Ty+6),n=Math.max(1,Math.round(bh/26)),cols=['#e06d5b','#4c8fd6','#f2b134','#5bb47a','#8a6bd1'];
  for(let i=0;i<n;i++){const y=300-(i+1)*bh/n;o+=`<rect x="${Tx-40}" y="${y}" width="${50-(i%2)*6}" height="${bh/n-1}" rx="3" fill="${cols[i%5]}" stroke="#0003"/>`}
  o+=`<polygon points="${BX},${Y0} ${Tx},${Ty} ${Tx},${Ty+6} ${BX},${Y0+6}" fill="#cfc8bb" stroke="#958d80"/>`;
  // 10 cm scale on the board
  for(let i=0;i<=4;i++){const p=slopePt(i*10),x2=p.x-s*11,y2=p.y+c*11,lx=i?p.x-s*24:BX-24,ly=i?p.y+c*24:Y0+1;
    o+=`<line x1="${p.x+s*1}" y1="${p.y-c*1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="1.6"/><rect x="${lx-13}" y="${ly-9}" width="26" height="17" rx="5" fill="#fff" stroke="#958d80"/><text x="${lx}" y="${ly+4}" text-anchor="middle" font-size="12" font-weight="700" fill="#333">${i*10}</text>`}
  const mid=slopePt(16);
  o+=`<text x="${mid.x+s*16}" y="${mid.y-c*16}" transform="rotate(${a*180/Math.PI} ${mid.x+s*16} ${mid.y-c*16})" text-anchor="middle" font-size="15" fill="#d84b4b" font-weight="700">硬紙板（cm）</text>`;
  // start line
  const sp=slopePt(START);
  o+=`<line x1="${sp.x}" y1="${sp.y}" x2="${sp.x+s*30}" y2="${sp.y-c*30}" stroke="#1b9e55" stroke-width="2.5" stroke-dasharray="5 3"/><rect x="${sp.x+s*30-26}" y="${sp.y-c*30-26}" width="52" height="22" rx="11" fill="#1b9e55"/><text x="${sp.x+s*30}" y="${sp.y-c*30-10}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">起點線</text>`;
  if(st.mat){const m=MATS[st.mat];o+=`<rect x="${BX}" y="${Y0}" width="480" height="8" fill="${m.fill}" stroke="#0004" stroke-width=".8"/><rect x="${BX+190}" y="${Y0-56}" width="${m.n.length*16+22}" height="26" rx="13" fill="#fff" stroke="#22a9b8" stroke-width="2"/><text x="${BX+201}" y="${Y0-38}" font-size="15" font-weight="700" fill="#127c88">${m.n}</text>`}
  else o+=`<rect x="${BX}" y="${Y0-40}" width="480" height="48" rx="8" fill="#22a9b81a" stroke="#22a9b8" stroke-width="2" stroke-dasharray="6 4"/><text x="${BX+240}" y="${Y0-10}" text-anchor="middle" font-size="16" fill="#127c88">把材質拖到這裡</text>`;
  dyn.innerHTML=o;
  if(st.tape){let t=`<rect x="352" y="303" width="496" height="18" fill="#ffd23f" stroke="#c9a000"/><rect x="848" y="300" width="34" height="26" rx="6" fill="#d33d3d"/><text x="865" y="318" font-size="9" fill="#fff" text-anchor="middle">60cm</text>`;
    for(let i=0;i<=60;i++){const x=BX+i*S,l=i%10?i%5?3.5:6:9;t+=`<line x1="${x}" y1="303" x2="${x}" y2="${303+l}" stroke="#222" stroke-width=".7"/>`;if(i%5===0)t+=`<text x="${x}" y="319" font-size="${i%10?5:7}" text-anchor="middle" fill="#222">${i}</text>`}
    tapeG.innerHTML=t}
  else tapeG.innerHTML=`<rect x="${BX}" y="306" width="480" height="24" rx="6" fill="#ffd23f33" stroke="#c9a000" stroke-width="2" stroke-dasharray="6 4"/><text x="${BX+240}" y="323" text-anchor="middle" font-size="14" fill="#8a6d00">捲尺固定在這裡（0 對準斜坡底端）</text>`;
  drawCoin();
}
function checks(){
  const slide=Math.tan(th())>MUS;
  const c1={none:[0,'把硬幣放到斜坡的起點線'],start:[1,`硬幣在起點線（${coinName()}）`],wrong:[-1,`硬幣位置不對（在 ${st.u.toFixed(1)} cm 處），要放在起點線`],bottom:[0,'把硬幣放回斜坡起點線，每次都放同一個位置'],drag:[0,'移動硬幣中…']}[st.loc];
  const c=[c1,[st.mat?1:0,'已鋪設接觸面材質'],[st.tape?1:0,'捲尺已固定，0 對準斜坡底端'],[slide?1:-1,slide?'斜坡夠陡，硬幣能滑動':'斜坡太低，硬幣可能滑不下來']];
  $('#checks').innerHTML=c.map(([ok,t])=>`<li class="${ok>0?'ok':ok<0?'bad':''}">${t}</li>`).join('');
  const can=!st.busy&&st.coin&&st.mat&&st.tape&&st.loc!=='none';
  $('#one').disabled=$('#auto').disabled=!can;
  document.querySelectorAll('.drag,#h,.seg button,#off').forEach(e=>e.disabled=st.busy);
  document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',+b.dataset.n===st.n));
  return c.every(x=>x[0]>0);
}
function cond(){
  $('#hv').textContent=st.h.toFixed(1)+' cm';
  $('#ang').textContent='斜坡角度約 '+(th()*180/Math.PI).toFixed(1)+'°';
  $('#cond').innerHTML=[`斜坡高度 ${st.h.toFixed(1)} cm`,'斜坡長 40 cm（固定）',`硬幣 ${coinName()}`,`材質 ${st.mat?MATS[st.mat].n:'未鋪設'}`].map(t=>`<span>${t}</span>`).join('');
  document.querySelectorAll('.drag').forEach(b=>b.classList.toggle('on',(b.dataset.kind==='coin'&&b.dataset.v===st.coin)||(b.dataset.kind==='mat'&&b.dataset.v===st.mat)||(b.dataset.kind==='tape'&&st.tape)));
}
const fmt=v=>v==null?'':v>60?'＞60':v.toFixed(1);
const avgOf=a=>a.some(v=>v==null)?null:a.some(v=>v>60)?61:a.reduce((s,v)=>s+v,0)/3;
const avg=k=>avgOf(data[k]);
function tableHTML(d,mark){
  const av=ORDER.map(k=>avgOf(d[k]));
  const vals=av.filter(v=>v!=null),mx=vals.length>1?Math.max(...vals):null;
  let h=`<thead><tr><th>次數＼材質</th>${ORDER.map(k=>`<th>${MATS[k].n}</th>`).join('')}</tr></thead><tbody>`;
  ['第一次','第二次','第三次'].forEach((r,i)=>{h+=`<tr><th>${r}</th>${ORDER.map(k=>`<td class="${mark&&fresh===k+i?'new':''}">${fmt(d[k][i])}</td>`).join('')}</tr>`});
  h+=`<tr class="avg"><th>平均</th>${av.map(v=>`<td>${v==null?'':v>60?'＞60':v.toFixed(1)}</td>`).join('')}</tr>`;
  h+=`<tr><th>較遠</th>${av.map(v=>`<td class="chk">${mx!=null&&v===mx?'✓':''}</td>`).join('')}</tr></tbody>`;
  return h;
}
function render(){
  $('#tbl').innerHTML=tableHTML(data,true);fresh=null;
  const av=ORDER.map(k=>[k,avg(k)]);
  $('#bars').innerHTML=av.map(([k,v])=>`<div class="bar"><span>${MATS[k].n}</span><span style="background:var(--soft);border-radius:6px"><i style="width:${v==null?0:Math.min(v,60)/60*100}%"></i></span><b>${v==null?'—':v>60?'＞60':v.toFixed(1)+' cm'}</b></div>`).join('');
  const got=av.filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
  $('#rank').textContent=got.length>1?'滑行距離由遠到近：'+got.map(x=>MATS[x[0]].n).join(' ＞ '):'完成兩種以上材質的三次滑行後，會在這裡比較遠近。';
  $('#hist').hidden=!hist.length;
  $('#histBody').innerHTML=hist.map(x=>`<p class="note">斜坡高度 ${x.h.toFixed(1)} cm、${x.coin?COINS[x.coin].n+' × '+x.n+' 枚':'未選硬幣'}</p><div class="scroll"><table>${tableHTML(x.d,false)}</table></div>`).join('');
}
const hasData=()=>ORDER.some(k=>data[k].some(v=>v!=null));
function archive(){if(hasData()){hist.unshift({h:st.h,coin:st.coin,n:st.n,d:data});data=blank();render();return true}return false}
const ARCH='（條件改變，之前的紀錄已另存到「之前的紀錄」，表格重新開始。）';
function clearRead(){readG.innerHTML='';magG.innerHTML=''}
function placeStart(){st.loc='start';st.u=START;st.pos={u:START};clearRead();drawCoin()}
function refresh(){drawScene();cond();checks()}

// put the coin stack at position u (cm from bottom along the slope)
function setAt(u){
  clearRead();
  if(Math.abs(u-START)<=TOL){placeStart();msg(`${coinName()}已放在起點線上。`)}
  else{st.loc='wrong';st.u=Math.max(.5,Math.min(40.5,u));st.pos={u:st.u};
    msg(u>START?`放錯位置！硬幣超出起點線，快掉出斜坡頂端了。每次都要放在同一個位置——綠色的「起點線」。`:`放錯位置！硬幣放在斜坡約 ${st.u.toFixed(1)} cm 處，不在起點線（約 ${START} cm）。每次都要放在同一個位置，請把硬幣拖到綠色的起點線。`,true)}
}
function dropCoin(v,u){
  if(st.busy)return;
  if(st.coin&&v!==st.coin&&onSlope()){msg(`斜坡上已經有${COINS[st.coin].n}硬幣。疊放要用同一種硬幣；要換成${COINS[v].n}，請先按「取下硬幣」。`,true);return}
  let extra='';
  if(st.coin!==v){if(st.coin&&archive())extra=ARCH;st.coin=v;setAt(u)}
  else if(onSlope()&&Math.abs(u-st.u)<3){
    if(st.n>=3){msg('最多只能疊三枚硬幣。',true);return}
    if(archive())extra=ARCH;st.n++;
    if(st.loc==='wrong')setAt(st.u);else msg(`疊上第 ${st.n} 枚，共 ${st.n} 枚${COINS[v].n}硬幣。`);
  }
  else setAt(u);
  if(extra)msg($('#msg').textContent+extra,$('#msg').classList.contains('warn'));
  refresh();
}
function place(kind,v){
  if(st.busy)return;
  if(kind==='coin'){dropCoin(v,START);return}
  if(kind==='mat'){st.mat=v;if(st.loc==='bottom'){st.loc='none';clearRead()}msg(`已在斜坡下方鋪上${MATS[v].n}。${st.loc==='none'&&st.coin?'請把硬幣放回起點線。':''}`)}
  if(kind==='tape'){st.tape=true;msg('捲尺已固定，0 cm 對準斜坡底端。')}
  refresh();
}

function trial(){
  return new Promise(res=>{
    const a=th(),s=Math.sin(a),c=Math.cos(a),mb=MUB*(1+rn()*.03);
    if(Math.tan(a)<=MUS*(1+rn()*.02)){
      const t0=performance.now();
      const wig=now=>{const t=(now-t0)/1000;st.pos={u:START-Math.min(.25,t*.4)};drawCoin();if(t<.8)requestAnimationFrame(wig);else res(null)};
      requestAnimationFrame(wig);return;
    }
    const a1=G*(s-mb*c),t1=Math.sqrt(2*START/a1),v1=Math.sqrt(LOSS)*a1*t1;
    const mk=MATS[st.mat].mu*(1+rn()*.04/Math.sqrt(st.n)),a2=mk*G,d=v1*v1/(2*a2),t2=v1/a2;
    const stopAt=Math.min(d,66),tEnd=d>66?(v1-Math.sqrt(v1*v1-2*a2*66))/a2:t2;
    const t0=performance.now();
    const step=now=>{
      const t=(now-t0)/1000/SLOW;
      if(t<t1)st.pos={u:START-.5*a1*t*t};
      else{const q=t-t1;st.pos={x:q>=tEnd?stopAt:v1*q-.5*a2*q*q}}
      drawCoin();
      if(t<t1+tEnd)requestAnimationFrame(step);else{st.pos={x:stopAt};drawCoin();showRead(stopAt,d);res(d)}
    };
    requestAnimationFrame(step);
  });
}
function showRead(x,d){
  const p=coinPos({x},st.n-1),over=d>60,lab=over?'超過 60 cm':d.toFixed(1)+' cm',px=p.x;
  readG.innerHTML=`<line x1="${px}" y1="${p.y}" x2="${px}" y2="322" stroke="#e2453c" stroke-width="1.4" stroke-dasharray="3 2"/><rect x="${px-40}" y="${p.y-42}" width="80" height="26" rx="13" fill="#e2453c"/><text x="${px}" y="${p.y-24}" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${lab}</text>`;
  if(over){magG.innerHTML='';return}
  magG.innerHTML=`<circle cx="885" cy="92" r="72" fill="#fff"/><g clip-path="url(#magClip)"><g transform="translate(885 92) scale(3.2) translate(${-px} -306)"><use href="#dyn"/><use href="#tapeG"/><use href="#coinG"/><line x1="${px}" y1="${p.y}" x2="${px}" y2="322" stroke="#e2453c" stroke-width=".4"/></g></g><circle cx="885" cy="92" r="72" fill="none" stroke="#22a9b8" stroke-width="5"/><text x="885" y="182" text-anchor="middle" font-size="13" fill="#127c88">放大讀數</text>`;
}
function record(i,d){data[st.mat][i]=Math.round(d*10)/10;fresh=st.mat+i;render()}
function blocked(){
  if(st.loc==='wrong'){msg(`硬幣放錯位置了（在 ${st.u.toFixed(1)} cm 處）！請把硬幣拖到綠色的起點線再放手，每次都要放在同一個位置，比較才公平。`,true);drawCoin();return true}
  if(st.loc==='bottom'){msg('硬幣還在斜坡下面。請把硬幣放回斜坡的起點線，每次都放同一個位置。',true);return true}
  if(st.loc!=='start'){msg('請先把硬幣放到斜坡的起點線。',true);return true}
  return false;
}
async function runOne(){
  if(blocked())return;
  st.busy=true;checks();drawCoin();msg('放手！硬幣滑下來了……');
  const d=await trial();
  st.busy=false;
  if(d==null){placeStart();msg('硬幣沒有滑下來：斜坡太低，硬紙板對硬幣的摩擦力讓它停在原地。把斜坡墊高一點再試試。',true)}
  else{st.loc='bottom';let i=data[st.mat].indexOf(null);if(i<0){data[st.mat]=[null,null,null];i=0}record(i,d);msg(`${MATS[st.mat].n}：第${'一二三'[i]}次滑行距離 ${fmt(Math.round(d*10)/10)} cm。${d>60?'超過捲尺範圍，可以把斜坡降低再試。':'下一次請把硬幣放回同一條起點線。'}`)}
  drawCoin();checks();
}
async function runAuto(){
  if(blocked())return;
  if(!checks()){msg('斜坡太低，硬幣滑不下來，請先把斜坡墊高再自動滑行。',true);return}
  st.busy=true;data[st.mat]=[null,null,null];render();
  for(let i=0;i<3;i++){
    placeStart();checks();msg(`裝置穩定，硬幣自動放回起點線，滑行第${'一二三'[i]}次……`);await sleep(500);
    const d=await trial();record(i,d);await sleep(1000);
  }
  const v=avg(st.mat);st.busy=false;st.loc='bottom';drawCoin();
  msg(`${MATS[st.mat].n}三次完成，平均滑行距離 ${v>60?'超過 60':v.toFixed(1)} cm。換另一種材質，再把硬幣放回起點線繼續比較！`);
  checks();
}

// tray drag & drop
let drag=null;
function toSvg(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
function proj(p){const a=th(),s=Math.sin(a),c=Math.cos(a),dx=p.x-BX,dy=p.y-Y0;return{u:(-dx*c-dy*s)/S,h:dx*s-dy*c}}
document.querySelectorAll('.drag').forEach(b=>{
  b.addEventListener('pointerdown',e=>{if(st.busy)return;drag={b,x:e.clientX,y:e.clientY,moved:false,g:null};b.setPointerCapture(e.pointerId)});
  b.addEventListener('pointermove',e=>{
    if(!drag||drag.b!==b)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){drag.moved=true;drag.g=b.firstElementChild.cloneNode(true);drag.g.classList.add('ghost');document.body.append(drag.g)}
    if(drag.g){drag.g.style.left=e.clientX+'px';drag.g.style.top=e.clientY+'px'}
  });
  b.addEventListener('pointerup',e=>{
    if(!drag||drag.b!==b)return;
    const {moved,g}=drag;drag=null;if(g)g.remove();
    const k=b.dataset.kind,v=b.dataset.v;
    if(!moved){place(k,v);return}
    const r=svg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){msg('請把它拖到實驗台上。',true);return}
    const p=toSvg(e);
    if(k==='coin'){const q=proj(p);if(q.u>=-1&&q.u<=43&&q.h>-12&&q.h<70)dropCoin(v,q.u);else msg('硬幣要放在斜坡（硬紙板）上，對準綠色的起點線。',true)}
    else if(p.x>BX-30&&p.y>200)place(k,v);
    else msg(k==='mat'?'材質要鋪在斜坡底端右邊的桌面上。':'捲尺要固定在斜坡底端右邊的桌面上。',true);
  });
  b.addEventListener('pointercancel',()=>{if(drag?.g)drag.g.remove();drag=null});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();place(b.dataset.kind,b.dataset.v)}});
});
// drag the coin that is already in the scene
let cd=null;
svg.addEventListener('pointerdown',e=>{
  if(st.busy||!e.target.closest('.coinHit'))return;
  cd={from:st.loc};st.loc='drag';clearRead();svg.setPointerCapture(e.pointerId);checks();
});
svg.addEventListener('pointermove',e=>{
  if(!cd)return;const q=proj(toSvg(e));st.pos={u:Math.max(0,Math.min(41,q.u))};drawCoin();
});
const endCd=e=>{if(!cd)return;cd=null;const q=proj(toSvg(e));setAt(Math.max(0,Math.min(41,q.u)));refresh()};
svg.addEventListener('pointerup',endCd);svg.addEventListener('pointercancel',endCd);

document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.n;if(n===st.n||st.busy)return;
  const ar=archive();st.n=n;
  msg(`疊放 ${n} 枚硬幣。${st.coin?'':'請選一種硬幣放到起點線。'}${ar?ARCH:''}`);refresh();
});
$('#off').onclick=()=>{if(st.busy)return;st.loc='none';clearRead();msg('已取下硬幣，可以換另一種硬幣。');refresh()};

let archivedThisMove=false;
$('#h').addEventListener('input',e=>{
  if(!archivedThisMove&&archive()){archivedThisMove=true;msg('改變斜坡高度'+ARCH)}
  st.h=+e.target.value;
  if(st.loc==='bottom'){st.loc='none';clearRead()}
  if(onSlope())st.pos={u:st.u};
  refresh();
});
$('#h').addEventListener('change',()=>archivedThisMove=false);
$('#one').onclick=runOne;$('#auto').onclick=runAuto;
$('#clr').onclick=()=>{data=blank();render();msg('本組紀錄已清除。')};
$('#copy').onclick=async()=>{
  const rows=[['次數',...ORDER.map(k=>MATS[k].n)],...['第一次','第二次','第三次'].map((r,i)=>[r,...ORDER.map(k=>fmt(data[k][i]))]),['平均',...ORDER.map(k=>{const v=avg(k);return v==null?'':v>60?'＞60':v.toFixed(1)})]];
  const txt=`斜坡高度 ${st.h} cm，硬幣 ${coinName()}\n`+rows.map(r=>r.join('\t')).join('\n');
  try{await navigator.clipboard.writeText(txt);msg('表格已複製，可以貼到試算表或文件。')}catch(_){msg('這個瀏覽器不允許複製，請直接框選表格複製。',true)}
};
['t0','t1','t2','t3','t4'].forEach(id=>{const t=$('#'+id);try{t.value=localStorage.getItem('fric-'+id)||''}catch(_){}t.addEventListener('input',()=>{try{localStorage.setItem('fric-'+id,t.value)}catch(_){}})});

refresh();render();
msg('步驟：調整斜坡高度 → 把硬幣拖到斜坡的綠色起點線 → 把材質拖到斜坡下方 → 固定捲尺。');
}
