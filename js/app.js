{
const $=s=>document.querySelector(s);
const prevG=$('#prevG'),svg=$('#scene'),dyn=$('#dyn'),tapeG=$('#tapeG'),coinG=$('#coinG'),readG=$('#readG'),magG=$('#magG');
const L=30,START=28,TOL=1,S=10,BX=330,Y0=292,G=980,SLOW=1.8,MUS=0.26,MUB=0.22,LOSS=0.85;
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
  if(!st.busy)o+=`<circle class="coinHit" cx="${top.x}" cy="${top.y}" r="28" fill="transparent"/>`;
  coinG.innerHTML=o;
}
function drawScene(){
  const a=th(),s=Math.sin(a),c=Math.cos(a),T=slopePt(L),Tx=T.x,Ty=T.y;
  let o='';
  const bh=300-(Ty+6),n=Math.max(1,Math.round(bh/26)),cols=['#e06d5b','#4c8fd6','#f2b134','#5bb47a','#8a6bd1'];
  for(let i=0;i<n;i++){const y=300-(i+1)*bh/n;o+=`<rect x="${Tx-40}" y="${y}" width="${50-(i%2)*6}" height="${bh/n-1}" rx="3" fill="${cols[i%5]}" stroke="#0003"/>`}
  o+=`<polygon points="${BX},${Y0} ${Tx},${Ty} ${Tx},${Ty+6} ${BX},${Y0+6}" fill="#cfc8bb" stroke="#958d80"/>`;
  // scale on the board: big tick every 10 cm, small tick every 5 cm
  for(let i=0;i<=L/5;i++){const big=i%2===0,p=slopePt(i*5),len=big?12:7,x2=p.x-s*len,y2=p.y+c*len;
    o+=`<line x1="${p.x+s*1}" y1="${p.y-c*1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="${big?1.8:1.2}"/>`;
    if(big){const lx=i?p.x-s*26:BX-26,ly=i?p.y+c*26:Y0+1;o+=`<rect x="${lx-14}" y="${ly-10}" width="28" height="19" rx="5" fill="#fff" stroke="#958d80"/><text x="${lx}" y="${ly+5}" text-anchor="middle" font-size="13" font-weight="700" fill="#333">${i*5}</text>`}}
  const mid=slopePt(12);
  o+=`<text x="${mid.x+s*16}" y="${mid.y-c*16}" transform="rotate(${a*180/Math.PI} ${mid.x+s*16} ${mid.y-c*16})" text-anchor="middle" font-size="15" fill="#d84b4b" font-weight="700">硬紙板（cm）</text>`;
  // start line
  const sp=slopePt(START),z1=slopePt(START-TOL),z2=slopePt(START+TOL);
  o+=`<polygon points="${z1.x},${z1.y} ${z2.x},${z2.y} ${z2.x+s*24},${z2.y-c*24} ${z1.x+s*24},${z1.y-c*24}" fill="#1b9e55" opacity=".22"/>`;
  o+=`<line x1="${sp.x}" y1="${sp.y}" x2="${sp.x+s*30}" y2="${sp.y-c*30}" stroke="#1b9e55" stroke-width="2.5" stroke-dasharray="5 3"/><rect x="${sp.x+s*30-26}" y="${sp.y-c*30-26}" width="52" height="22" rx="11" fill="#1b9e55"/><text x="${sp.x+s*30}" y="${sp.y-c*30-10}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">起點線</text>`;
  if(st.mat){const m=MATS[st.mat];o+=`<rect x="${BX}" y="${Y0}" width="${60*S}" height="8" fill="${m.fill}" stroke="#0004" stroke-width=".8"/><rect x="${BX+190}" y="${Y0-56}" width="${m.n.length*16+22}" height="26" rx="13" fill="#fff" stroke="#22a9b8" stroke-width="2"/><text x="${BX+201}" y="${Y0-38}" font-size="15" font-weight="700" fill="#127c88">${m.n}</text>`}
  else o+=`<rect x="${BX}" y="${Y0-40}" width="${60*S}" height="48" rx="8" fill="#22a9b81a" stroke="#22a9b8" stroke-width="2" stroke-dasharray="6 4"/><text x="${BX+30*S}" y="${Y0-10}" text-anchor="middle" font-size="16" fill="#127c88">把材質拖到這裡</text>`;
  dyn.innerHTML=o;
  if(st.tape){let t=`<rect x="${BX-8}" y="303" width="${60*S+16}" height="18" fill="#ffd23f" stroke="#c9a000"/><rect x="${BX+60*S+8}" y="300" width="34" height="26" rx="6" fill="#d33d3d"/><text x="${BX+60*S+25}" y="318" font-size="9" fill="#fff" text-anchor="middle">60cm</text>`;
    for(let i=0;i<=60;i++){const x=BX+i*S,l=i%10?i%5?3.5:6:9;t+=`<line x1="${x}" y1="303" x2="${x}" y2="${303+l}" stroke="#222" stroke-width=".7"/>`;if(i%5===0)t+=`<text x="${x}" y="319" font-size="${i%10?6:8}" text-anchor="middle" fill="#222">${i}</text>`}
    tapeG.innerHTML=t}
  else tapeG.innerHTML=`<rect x="${BX}" y="306" width="${60*S}" height="24" rx="6" fill="#ffd23f33" stroke="#c9a000" stroke-width="2" stroke-dasharray="6 4"/><text x="${BX+30*S}" y="323" text-anchor="middle" font-size="14" fill="#8a6d00">捲尺固定在這裡（0 對準斜坡底端）</text>`;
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
  $('#cond').innerHTML=[`斜坡高度 ${st.h.toFixed(1)} cm`,'斜坡長 30 cm（固定）',`硬幣 ${coinName()}`,`材質 ${st.mat?MATS[st.mat].n:'未鋪設'}`].map(t=>`<span>${t}</span>`).join('');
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
  else{st.loc='wrong';st.u=Math.max(.5,Math.min(L+.5,u));st.pos={u:st.u};
    msg(u>START?`放錯位置！硬幣超出起點線，快掉出斜坡頂端了。每次都要放在同一個位置——綠色的「起點線」。`:`放錯位置！硬幣放在斜坡約 ${st.u.toFixed(1)} cm 處，不在起點線（${START} cm，前後 1 cm 內會自動對齊）。每次都要放在同一個位置，請把硬幣拖到綠色的起點線。`,true)}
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
    if(drag.moved&&b.dataset.kind==='coin'){const on=preview(b.dataset.v,e);if(drag.g)drag.g.style.opacity=on?.15:.9}
  });
  b.addEventListener('pointerup',e=>{
    if(!drag||drag.b!==b)return;
    const {moved,g}=drag;drag=null;if(g)g.remove();prevG.innerHTML='';
    const k=b.dataset.kind,v=b.dataset.v;
    if(!moved){place(k,v);return}
    const r=svg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){msg('請把它拖到實驗台上。',true);return}
    const p=toSvg(e);
    if(k==='coin'){const q=proj(p);if(q.u>=-1&&q.u<=L+3&&q.h>-12&&q.h<70)dropCoin(v,q.u);else msg('硬幣要放在斜坡（硬紙板）上，對準綠色的起點線。',true)}
    else if(p.x>BX-30&&p.y>200)place(k,v);
    else msg(k==='mat'?'材質要鋪在斜坡底端右邊的桌面上。':'捲尺要固定在斜坡底端右邊的桌面上。',true);
  });
  b.addEventListener('pointercancel',()=>{if(drag?.g)drag.g.remove();drag=null;prevG.innerHTML=''});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();place(b.dataset.kind,b.dataset.v)}});
});
// live preview of where a dragged coin will land
function preview(v,e){
  const q=proj(toSvg(e));
  if(!(q.u>=-1&&q.u<=L+3&&q.h>-12&&q.h<70)){prevG.innerHTML='';return false}
  const ok=Math.abs(q.u-START)<=TOL,u=ok?START:Math.max(0,Math.min(L+.5,q.u)),a=th(),s=Math.sin(a),c=Math.cos(a),p=slopePt(u),r=COINS[v].r*S;
  const x=p.x+s*3.6,y=p.y-c*3.6,col=ok?'#1b9e55':'#e2453c',t=ok?'放開就對齊起點線':`${q.u.toFixed(1)} cm，不在起點線`;
  prevG.innerHTML=`<g transform="translate(${x} ${y}) rotate(${a*180/Math.PI})"><ellipse rx="${r}" ry="3.6" fill="${col}" opacity=".55" stroke="${col}" stroke-width="1.5"/></g><rect x="${x-78}" y="${y-60}" width="156" height="26" rx="13" fill="${col}"/><text x="${x}" y="${y-42}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${t}</text>`;
  return true;
}
// drag the coin that is already in the scene
let cd=null;
svg.addEventListener('pointerdown',e=>{
  if(st.busy||!e.target.closest('.coinHit'))return;
  cd={from:st.loc};st.loc='drag';clearRead();svg.setPointerCapture(e.pointerId);checks();
});
svg.addEventListener('pointermove',e=>{
  if(!cd)return;const q=proj(toSvg(e)),ok=Math.abs(q.u-START)<=TOL;st.pos={u:ok?START:Math.max(0,Math.min(L+1,q.u))};drawCoin();preview(st.coin,e);
});
const endCd=e=>{if(!cd)return;cd=null;prevG.innerHTML='';const q=proj(toSvg(e));setAt(Math.max(0,Math.min(L+1,q.u)));refresh()};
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

// ===== report export =====
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const QS=[['t0','假設'],['t1','討論 1：硬幣在不同材質表面的移動情形有什麼不同？'],['t2','討論 2：物體移動遠近和接觸面產生的阻力有什麼關係？'],['t4','討論 3：為什麼每次都要讓硬幣從相同高度滑下？換成 5 元硬幣結果會一樣嗎？'],['t3','結論']];
const WHO=[['sClass','班級'],['sNo','座號'],['sName','姓名']];
WHO.forEach(([id])=>{const t=$('#'+id);try{t.value=localStorage.getItem('fric-'+id)||''}catch(_){}t.addEventListener('input',()=>{try{localStorage.setItem('fric-'+id,t.value)}catch(_){}t.classList.remove('miss')})});
QS.forEach(([id])=>$('#'+id).addEventListener('input',e=>e.target.classList.remove('miss')));
let rep=null;
function validate(){
  const miss=[];let first=null;
  [...WHO,...QS].forEach(([id,n])=>{const el=$('#'+id);if(el.value.trim().length<2&&!(id==='sNo'&&el.value.trim())){miss.push(`「${n.split('：')[0]}」還沒填寫`);el.classList.add('miss');first=first||el}});
  ORDER.forEach(k=>{const c=data[k].filter(v=>v!=null).length;if(c<3)miss.push(`「${MATS[k].n}」的實驗紀錄還沒完成（已做 ${c} / 3 次）`)});
  return {miss,first};
}
function chartCanvas(){
  const W=1200,H=640,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const F='"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  g.fillStyle='#173338';g.font=`700 34px ${F}`;g.fillText('不同材質的平均滑行距離（cm）',60,58);
  g.font=`22px ${F}`;g.fillStyle='#5b7378';g.fillText(`斜坡高度 ${st.h.toFixed(1)} cm、斜坡長 30 cm、${coinName()}`,60,96);
  const x0=150,x1=W-50,y0=H-80,y1=130,av=ORDER.map(avg),mx=Math.max(...av);
  g.strokeStyle='#dfe8ea';g.lineWidth=1;g.textAlign='right';g.font=`20px ${F}`;g.fillStyle='#5b7378';
  for(let v=0;v<=60;v+=10){const y=y0-(y0-y1)*v/60;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();g.fillText(v,x0-12,y+7)}
  const bw=(x1-x0)/ORDER.length;
  ORDER.forEach((k,i)=>{const v=av[i],vv=Math.min(v,60),h=(y0-y1)*vv/60,x=x0+i*bw+bw*.2,w=bw*.6;
    g.fillStyle=v===mx?'#f5a000':'#22a9b8';g.fillRect(x,y0-h,w,h);
    g.textAlign='center';g.fillStyle='#173338';g.font=`700 26px ${F}`;g.fillText(v>60?'＞60':v.toFixed(1),x+w/2,y0-h-12);
    g.font=`24px ${F}`;g.fillText(MATS[k].n,x+w/2,y0+36)});
  g.strokeStyle='#173338';g.lineWidth=2;g.beginPath();g.moveTo(x0,y1-10);g.lineTo(x0,y0);g.lineTo(x1,y0);g.stroke();
  return cv;
}
function buildReport(){
  const who=Object.fromEntries(WHO.map(([id,n])=>[n,$('#'+id).value.trim()]));
  const ans=Object.fromEntries(QS.map(([id])=>[id,$('#'+id).value.trim()]));
  const av=ORDER.map(avg),mx=Math.max(...av);
  const rows=[['次數＼材質',...ORDER.map(k=>MATS[k].n)],...['第一次','第二次','第三次'].map((r,i)=>[r,...ORDER.map(k=>fmt(data[k][i]))]),['平均',...av.map(v=>v>60?'＞60':v.toFixed(1))],['較遠',...av.map(v=>v===mx?'✓':'')]];
  const rank=ORDER.map((k,i)=>[k,av[i]]).sort((a,b)=>b[1]-a[1]).map(x=>MATS[x[0]].n).join(' ＞ ');
  const cv=chartCanvas();
  return {who,ans,rows,rank,png:cv.toDataURL('image/png'),date:new Date().toLocaleDateString('zh-TW'),
    cond:[`斜坡長度：30 cm（固定）`,`斜坡高度：${st.h.toFixed(1)} cm（角度約 ${(th()*180/Math.PI).toFixed(1)}°）`,`硬幣：${coinName()}，每次都放在斜坡 ${START} cm 的起點線`,`接觸面材質：砂紙、木頭、壓克力板、A4影印紙`,`測量工具：60 cm 捲尺（0 對準斜坡底端）`],
    steps:[`用書本把硬紙板一端墊高 ${st.h.toFixed(1)} cm，設成長 30 cm 的斜坡，在斜坡下方鋪設材質，並固定 60 cm 捲尺。`,`把${coinName()}硬幣放在斜坡起點線，放手讓硬幣滑落。`,`硬幣停止後，讀出硬幣中心對準捲尺的刻度（滑行距離）。`,`每種材質各做三次並求平均，再比較哪一種材質滑得比較遠。`]};
}
function reportHTML(r){
  const P=t=>`<p>${esc(t).replace(/\n/g,'<br>')}</p>`,H=t=>`<h2 style="color:#127c88;font-size:18pt;margin:18px 0 6px">${esc(t)}</h2>`;
  const tb=`<table style="border-collapse:collapse;width:100%">${r.rows.map((row,i)=>`<tr>${row.map((c,j)=>i===0||j===0?`<th style="border:1px solid #888;padding:6px;background:${i===0?'#22a9b8':'#e6f5f7'};color:${i===0?'#fff':'#127c88'}">${esc(c)}</th>`:`<td style="border:1px solid #888;padding:6px;text-align:center${c==='✓'?';color:#e2453c;font-weight:bold':''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  return `<div style="font-family:'Noto Sans TC','Microsoft JhengHei',sans-serif;font-size:12pt;line-height:1.6">
<h1 style="font-size:22pt;color:#173338;margin:0 0 6px">自然科實驗報告：接觸面材質與摩擦力</h1>
<p>班級：${esc(r.who['班級'])}　座號：${esc(r.who['座號'])}　姓名：${esc(r.who['姓名'])}　日期：${esc(r.date)}</p>
${H('一、研究問題')}${P('硬幣在不同材質的接觸面上，滑行的距離會一樣嗎？')}
${H('二、假設')}${P(r.ans.t0)}
${H('三、實驗設計')}<ul>${r.cond.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
${H('四、實驗步驟')}<ol>${r.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
${H('五、實驗紀錄（滑行距離，單位：cm）')}${tb}
<p>滑行距離由遠到近：${esc(r.rank)}</p>
${H('六、實驗結果圖表')}<p><img src="${r.png}" width="600" alt="平均滑行距離長條圖"></p>
${H('七、討論')}${QS.slice(1,4).map(([id,n])=>`<p><b>${esc(n.replace(/^討論 (\d)：/,'$1. '))}</b></p>${P(r.ans[id])}`).join('')}
${H('八、結論')}${P(r.ans.t3)}
</div>`;
}
// ---- minimal .docx writer (stored zip, no library) ----
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zip(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  files.forEach(([name,data])=>{
    const nb=enc.encode(name),db=typeof data==='string'?enc.encode(data):data,crc=crc32(db),h=new DataView(new ArrayBuffer(30));
    [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,0,2],[12,0x21,2],[14,crc,4],[18,db.length,4],[22,db.length,4],[26,nb.length,2],[28,0,2]].forEach(([o,v,s])=>s===4?h.setUint32(o,v,true):h.setUint16(o,v,true));
    const c=new DataView(new ArrayBuffer(46));
    [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,0,2],[14,0x21,2],[16,crc,4],[20,db.length,4],[24,db.length,4],[28,nb.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,v,s])=>s===4?c.setUint32(o,v,true):c.setUint16(o,v,true));
    parts.push(new Uint8Array(h.buffer),nb,db);cen.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+db.length;
  });
  const csize=cen.reduce((s,p)=>s+p.length,0),e=new DataView(new ArrayBuffer(22));
  [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,files.length,2],[10,files.length,2],[12,csize,4],[16,off,4],[20,0,2]].forEach(([o,v,s])=>s===4?e.setUint32(o,v,true):e.setUint16(o,v,true));
  return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function docx(r){
  const x=t=>esc(t);
  const run=(t,o={})=>`<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Microsoft JhengHei"/>${o.b?'<w:b/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}<w:sz w:val="${o.sz||24}"/></w:rPr>${String(t).split('\n').map(x).map(s=>`<w:t xml:space="preserve">${s}</w:t>`).join('<w:br/>')}</w:r>`;
  const P=(t,o={})=>`<w:p><w:pPr><w:spacing w:before="${o.before||0}" w:after="120"/>${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>${run(t,o)}</w:p>`;
  const H=t=>P(t,{b:1,sz:30,color:'127C88',before:240});
  const cell=(t,i,j)=>{const head=i===0,side=j===0&&i>0;return `<w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/>${head?'<w:shd w:val="clear" w:color="auto" w:fill="22A9B8"/>':side?'<w:shd w:val="clear" w:color="auto" w:fill="E6F5F7"/>':''}</w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr>${run(t,{b:head||side||t==='✓',color:head?'FFFFFF':side?'127C88':t==='✓'?'E2453C':null})}</w:p></w:tc>`};
  const B='<w:top w:val="single" w:sz="6" w:color="888888"/><w:left w:val="single" w:sz="6" w:color="888888"/><w:bottom w:val="single" w:sz="6" w:color="888888"/><w:right w:val="single" w:sz="6" w:color="888888"/><w:insideH w:val="single" w:sz="6" w:color="888888"/><w:insideV w:val="single" w:sz="6" w:color="888888"/>';
  const tbl=`<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/><w:tblBorders>${B}</w:tblBorders></w:tblPr><w:tblGrid>${'<w:gridCol w:w="1800"/>'.repeat(5)}</w:tblGrid>${r.rows.map((row,i)=>`<w:tr>${row.map((c,j)=>cell(c,i,j)).join('')}</w:tr>`).join('')}</w:tbl>`;
  const cx=5715000,cy=Math.round(cx*640/1200);
  const img=`<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="chart"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="chart.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  const body=[P('自然科實驗報告：接觸面材質與摩擦力',{b:1,sz:40}),
    P(`班級：${r.who['班級']}　座號：${r.who['座號']}　姓名：${r.who['姓名']}　日期：${r.date}`),
    H('一、研究問題'),P('硬幣在不同材質的接觸面上，滑行的距離會一樣嗎？'),
    H('二、假設'),P(r.ans.t0),
    H('三、實驗設計'),...r.cond.map(t=>P('• '+t)),
    H('四、實驗步驟'),...r.steps.map((t,i)=>P(`${i+1}. ${t}`)),
    H('五、實驗紀錄（滑行距離，單位：cm）'),tbl,P(`滑行距離由遠到近：${r.rank}`,{before:120}),
    H('六、實驗結果圖表'),img,
    H('七、討論'),...QS.slice(1,4).flatMap(([id,n])=>[P(n.replace(/^討論 (\d)：/,'$1. '),{b:1}),P(r.ans[id])]),
    H('八、結論'),P(r.ans.t3)].join('');
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const pngB=Uint8Array.from(atob(r.png.split(',')[1]),c=>c.charCodeAt(0));
  return zip([
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdImg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/chart.png"/></Relationships>'],
    ['word/document.xml',doc],['word/media/chart.png',pngB]]);
}
function showTodo(html,ok){$('#todo').innerHTML=`<div class="box${ok?' ok':''}">${html}</div>`}
$('#mk').onclick=()=>{
  document.querySelectorAll('.miss').forEach(e=>e.classList.remove('miss'));
  const {miss,first}=validate();
  if(miss.length){rep=null;$('#out').hidden=true;
    showTodo(`<b>還不能輸出報告，請先完成下面 ${miss.length} 項：</b><ul>${miss.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`);
    if(first){first.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>first.focus({preventScroll:true}),400)}
    return}
  rep=buildReport();
  $('#pv').innerHTML=reportHTML(rep);$('#out').hidden=false;
  showTodo('<b>全部完成了！</b>請看下面的報告預覽，再選一種方式輸出成 Google 文件。',true);
};
$('#dl').onclick=()=>{
  if(!rep)return;
  const b=docx(rep),a=document.createElement('a'),w=rep.who;
  a.href=URL.createObjectURL(b);a.download=`摩擦力實驗報告_${w['班級']}_${w['座號']}號_${w['姓名']}.docx`.replace(/[\\/:*?"<>|\s]/g,'');
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  showTodo('報告檔已下載。上傳到 Google 雲端硬碟 → 在檔案上按右鍵 →「選擇開啟工具」→「Google 文件」。',true);
};
$('#cp').onclick=async()=>{
  if(!rep)return;
  const html=reportHTML(rep),txt=$('#pv').innerText;
  try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([txt],{type:'text/plain'})})]);showTodo('報告已複製！現在按「② 開啟新的 Google 文件」，在文件裡按 Ctrl+V（平板長按 → 貼上）。',true)}
  catch(_){const s=getSelection(),r=document.createRange();r.selectNodeContents($('#pv'));s.removeAllRanges();s.addRange(r);
    try{document.execCommand('copy');s.removeAllRanges();showTodo('報告已複製！現在按「② 開啟新的 Google 文件」，在文件裡貼上。',true)}catch(__){showTodo('這個瀏覽器不允許自動複製：報告預覽已經選取，請按 Ctrl+C（或長按 → 拷貝）後貼到 Google 文件。')}}
};

refresh();render();
msg('步驟：調整斜坡高度 → 把硬幣拖到斜坡的綠色起點線 → 把材質拖到斜坡下方 → 固定捲尺。');
}
