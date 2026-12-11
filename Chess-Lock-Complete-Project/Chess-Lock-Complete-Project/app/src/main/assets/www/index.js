/* Chess Lock application JavaScript.
   Game engine, player features, and Firebase integration are kept outside index.html.
*/

/* ===== Original script section 1 ===== */
const G={r:'♜',n:'♞',b:'♝',q:'♛',k:'♚',p:'♟'};
const V={p:100,n:320,b:330,r:500,q:900,k:0};
const N=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],D=[[1,1],[1,-1],[-1,1],[-1,-1]],O=[[1,0],[-1,0],[0,1],[0,-1]];
const $=id=>document.getElementById(id);
const isW=p=>p>='A'&&p<='Z';
const mine=(p,w)=>p&&isW(p)===w;
const inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const sq=(r,c)=>'abcdefgh'[c]+(8-r);
const init=()=>({b:["rnbqkbnr","pppppppp","        ","        ","        ","        ","PPPPPPPP","RNBQKBNR"].map(s=>[...s].map(x=>x===' '?'':x)),t:'w',c:'KQkq',ep:null});

/* ---------- rules ---------- */
function atk(b,r,c,by){
  const w=by==='w',pr=r+(w?1:-1);
  for(const dc of[-1,1])if(inb(pr,c+dc)&&b[pr][c+dc]===(w?'P':'p'))return true;
  for(const[a,d]of N){const R=r+a,C=c+d;if(inb(R,C)&&mine(b[R][C],w)&&b[R][C].toLowerCase()==='n')return true}
  for(const[a,d]of D.concat(O)){const R=r+a,C=c+d;if(inb(R,C)&&mine(b[R][C],w)&&b[R][C].toLowerCase()==='k')return true}
  for(const[set,t]of[[D,'b'],[O,'r']])for(const[a,d]of set){
    let R=r+a,C=c+d;
    while(inb(R,C)){const p=b[R][C];if(p){if(mine(p,w)&&(p.toLowerCase()===t||p.toLowerCase()==='q'))return true;break}R+=a;C+=d}
  }
  return false;
}
function chk(s,t){
  const k=t==='w'?'K':'k';
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(s.b[r][c]===k)return atk(s.b,r,c,t==='w'?'b':'w');
  return false;
}
function pseudo(s){
  const{b,t}=s,w=t==='w',o=w?'b':'w',out=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c];if(!mine(p,w))continue;
    const l=p.toLowerCase();
    const add=(R,C,x)=>out.push({fr:r,fc:c,tr:R,tc:C,...x});
    if(l==='p'){
      const d=w?-1:1,st=w?6:1,pr=w?0:7;
      const push=(R,C,x)=>{if(R===pr)for(const q of'qrbn')add(R,C,{...x,promo:q});else add(R,C,x)};
      if(!b[r+d][c]){push(r+d,c,{});if(r===st&&!b[r+2*d][c])add(r+2*d,c,{dbl:1})}
      for(const dc of[-1,1]){
        const C=c+dc;if(!inb(r+d,C))continue;
        const q=b[r+d][C];
        if(q&&!mine(q,w))push(r+d,C,{cap:1});
        else if(!q&&s.ep&&s.ep[0]===r+d&&s.ep[1]===C)add(r+d,C,{ep:1,cap:1});
      }
    }else if(l==='n'||l==='k'){
      for(const[a,e]of l==='n'?N:D.concat(O)){const R=r+a,C=c+e;if(inb(R,C)&&!mine(b[R][C],w))add(R,C,{cap:b[R][C]?1:0})}
      if(l==='k'&&r===(w?7:0)&&c===4&&!atk(b,r,4,o)){
        const rk=w?'R':'r',ks=w?'K':'k',qs=w?'Q':'q';
        if(s.c.includes(ks)&&!b[r][5]&&!b[r][6]&&b[r][7]===rk&&!atk(b,r,5,o)&&!atk(b,r,6,o))add(r,6,{castle:'k'});
        if(s.c.includes(qs)&&!b[r][1]&&!b[r][2]&&!b[r][3]&&b[r][0]===rk&&!atk(b,r,3,o)&&!atk(b,r,2,o))add(r,2,{castle:'q'});
      }
    }else{
      for(const[a,e]of l==='b'?D:l==='r'?O:D.concat(O)){
        let R=r+a,C=c+e;
        while(inb(R,C)){const q=b[R][C];if(q){if(!mine(q,w))add(R,C,{cap:1});break}add(R,C,{cap:0});R+=a;C+=e}
      }
    }
  }
  return out;
}
function apply(s,m){
  const b=s.b.map(r=>r.slice()),p=b[m.fr][m.fc],w=isW(p);let c=s.c;
  b[m.tr][m.tc]=m.promo?(w?m.promo.toUpperCase():m.promo):p;b[m.fr][m.fc]='';
  if(m.ep)b[m.fr][m.tc]='';
  if(m.castle==='k'){b[m.tr][5]=b[m.tr][7];b[m.tr][7]=''}
  if(m.castle==='q'){b[m.tr][3]=b[m.tr][0];b[m.tr][0]=''}
  const rm=x=>{c=c.replace(x,'')};
  if(p==='K'){rm('K');rm('Q')}if(p==='k'){rm('k');rm('q')}
  for(const[r,cc,x]of[[7,0,'Q'],[7,7,'K'],[0,0,'q'],[0,7,'k']])
    if((m.fr===r&&m.fc===cc)||(m.tr===r&&m.tc===cc))rm(x);
  return{b,t:w?'b':'w',c,ep:m.dbl?[(m.fr+m.tr)/2,m.fc]:null};
}
const legal=s=>pseudo(s).filter(m=>!chk(apply(s,m),s.t));
function insuf(){
  const a=[];for(const row of S.b)for(const p of row)if(p&&p.toLowerCase()!=='k')a.push(p.toLowerCase());
  return a.length===0||(a.length===1&&'nb'.includes(a[0]));
}

/* ---------- computer player ---------- */
function ev(s){
  let v=0;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=s.b[r][c];if(!p)continue;
    const l=p.toLowerCase(),w=isW(p),cd=Math.abs(3.5-r)+Math.abs(3.5-c);
    let x=V[l];
    if(l==='n'||l==='b')x+=(7-cd)*6;
    else if(l==='q')x+=(7-cd)*2;
    else if(l==='p')x+=(w?6-r:r-1)*6+(7-cd)*2;
    v+=w?x:-x;
  }
  return v;
}
function nm(s,d,a,be){
  if(d===0)return(s.t==='w'?1:-1)*ev(s);
  const ms=legal(s);
  if(!ms.length)return chk(s,s.t)?-99999-d:0;
  ms.sort((x,y)=>((y.cap?10:0)+(y.promo?9:0))-((x.cap?10:0)+(x.promo?9:0)));
  for(const m of ms){
    const v=-nm(apply(s,m),d-1,-be,-a);
    if(v>=be)return v;
    if(v>a)a=v;
  }
  return a;
}
function pick(s,lvl){
  const ms=legal(s);let bv=-Infinity,bm=ms[0];
  for(const m of ms){
    const v=-nm(apply(s,m),lvl-1,-1e9,1e9)+Math.random()*(lvl===1?200:8);
    if(v>bv){bv=v;bm=m}
  }
  return bm;
}

/* ---------- game state & UI ---------- */
let S,LM,hist,last,sel,targets,over,busy,flip,mode,me,gid=0, resultRecorded=false;

function newGame(){
  gid++;S=init();hist=[];last=null;sel=null;targets=[];busy=false;resultRecorded=false;
  if (window.ChessLockApp) window.ChessLockApp.matchStarted();
  mode=$('mode').value;me=$('side').value;flip=mode==='ai'&&me==='b';
  document.body.classList.toggle('pvp',mode==='pvp');
  $('promo').hidden=true;LM=legal(S);render();
  if(mode==='ai'&&S.t!==me)thinkAI();
}
function status(){
  const c=chk(S,S.t),n=S.t==='w'?'White':'Black';
  if(!LM.length){
    over=true;
    const result = c ? `Checkmate! ${S.t==='w'?'Black':'White'} wins` : 'Stalemate: draw';
    if (!resultRecorded && window.ChessLockApp) {
      resultRecorded=true;
      window.ChessLockApp.matchEnded(result, S.t, c);
    }
    return result;
  }
  if(insuf()){over=true;return'Draw: not enough pieces to checkmate'}
  over=false;
  return busy?'Computer is thinking…':`${n}’s turn`+(c?' – check!':'');
}
function caps(){
  const cnt={};for(const row of S.b)for(const p of row)if(p)cnt[p]=(cnt[p]||0)+1;
  const full={p:8,n:2,b:2,r:2,q:1};let w='',k='';
  for(const q of'qrbnp'){
    w+=G[q].repeat(Math.max(0,full[q]-(cnt[q]||0)));
    k+=G[q].repeat(Math.max(0,full[q]-(cnt[q.toUpperCase()]||0)));
  }
  return[w,k];
}
function render(){
  const B=$('board');B.innerHTML='';
  const ic=chk(S,S.t),kp=S.t==='w'?'K':'k';
  for(let i=0;i<64;i++){
    const r=flip?7-(i>>3):i>>3,c=flip?7-(i&7):i&7;
    const d=document.createElement('div');d.className='sq '+((r+c)%2?'dk':'lt');
    const p=S.b[r][c];
    if(last&&((last.fr===r&&last.fc===c)||(last.tr===r&&last.tc===c)))d.classList.add('last');
    if(sel&&sel[0]===r&&sel[1]===c)d.classList.add('sel');
    const t=targets.find(m=>m.tr===r&&m.tc===c);if(t)d.classList.add(t.cap?'cap':'mv');
    if(p){
      const sp=document.createElement('span');sp.className='pc '+(isW(p)?'w':'b');
      sp.textContent=G[p.toLowerCase()]+'\uFE0E';d.appendChild(sp);
      if(ic&&p===kp)d.classList.add('chk');
    }
    if((i&7)===0)d.insertAdjacentHTML('beforeend',`<i class="rk">${8-r}</i>`);
    if((i>>3)===7)d.insertAdjacentHTML('beforeend',`<i class="fl">${'abcdefgh'[c]}</i>`);
    d.onclick=()=>click(r,c);B.appendChild(d);
  }
  $('status').textContent=status();
  const[w,k]=caps();
  $('capW').innerHTML=`<span class="pc b">${w}</span>`;
  $('capB').innerHTML=`<span class="pc w">${k}</span>`;
  let h='';
  for(let i=0;i<hist.length;i+=2)h+=`<div><b>${i/2+1}.</b><span>${hist[i].txt}</span><span>${hist[i+1]?hist[i+1].txt:''}</span></div>`;
  $('moves').innerHTML=h;$('moves').scrollTop=1e6;
}
function click(r,c){
  if(over||busy||!$('promo').hidden)return;
  if(mode==='ai'&&S.t!==me)return;
  const m=targets.filter(x=>x.tr===r&&x.tc===c);
  if(sel&&m.length){m[0].promo?askPromo(m):play(m[0]);return}
  if(mine(S.b[r][c],S.t==='w')){sel=[r,c];targets=LM.filter(x=>x.fr===r&&x.fc===c)}
  else{sel=null;targets=[]}
  render();
}
function askPromo(ms){
  const d=$('promo'),w=S.t==='w';
  d.innerHTML='<div>Promote pawn to:</div>';
  for(const q of'qrbn'){
    const b=document.createElement('button');
    b.innerHTML=`<span class="pc ${w?'w':'b'}">${G[q]}\uFE0E</span>`;
    b.onclick=()=>{d.hidden=true;play(ms.find(x=>x.promo===q))};
    d.appendChild(b);
  }
  d.hidden=false;
}
function play(m){
  const p=S.b[m.fr][m.fc];
  let txt=m.castle?(m.castle==='k'?'O-O':'O-O-O'):(p.toLowerCase()==='p'?'':p.toUpperCase())+sq(m.fr,m.fc)+(m.cap?'x':'-')+sq(m.tr,m.tc)+(m.promo?'='+m.promo.toUpperCase():'');
  const e={s:S,last,txt};hist.push(e);
  S=apply(S,m);last=m;sel=null;targets=[];LM=legal(S);
  const c=chk(S,S.t);e.txt+=LM.length?(c?'+':''):(c?'#':'');
  if(mode==='pvp'&&$('auto').checked)flip=S.t==='b';
  render();
  if(!over&&mode==='ai'&&S.t!==me)thinkAI();
}
function thinkAI(){
  busy=true;render();const g=gid;
  setTimeout(()=>{
    if(g!==gid)return;
    const m=pick(S,+$('lvl').value);busy=false;
    if(m)play(m);else render();
  },80);
}
function undo(){
  if(busy||!hist.length)return;
  do{const h=hist.pop();S=h.s;last=h.last}while(mode==='ai'&&S.t!==me&&hist.length);
  sel=null;targets=[];$('promo').hidden=true;LM=legal(S);render();
  if(mode==='ai'&&S.t!==me&&!over)thinkAI();
}
$('nw').onclick=newGame;$('un').onclick=undo;
$('fl').onclick=()=>{flip=!flip;render()};
$('mode').onchange=newGame;$('side').onchange=newGame;
// The first board is created when the player taps Play Chess.

/* ===== Original script section 2 ===== */
(function(){
 const KEY='chessLockPlayerData';
 const defaults={name:'Chess Player',coins:0,totalEarned:0,played:0,wins:0,draws:0,losses:0,points:0,createdAt:Date.now(),lastDaily:'',unlocked:[],level:'2',mode:'ai',side:'w',sound:false,achievements:[]};
 let data;
 try{data={...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){data={...defaults}}
 const $=id=>document.getElementById(id);
 const save=()=>{localStorage.setItem(KEY,JSON.stringify(data));refresh();if(window.ChessLockCloud&&window.ChessLockCloud.save)window.ChessLockCloud.save(data)};
 const toast=msg=>{const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)};
 const achievements=[
  {id:'first',name:'First Steps',desc:'Play your first chess game.',goal:1,type:'played',reward:10},
  {id:'winner',name:'First Victory',desc:'Win your first game.',goal:1,type:'wins',reward:20},
  {id:'five',name:'Regular Player',desc:'Play 5 games.',goal:5,type:'played',reward:25},
  {id:'threewins',name:'Rising Champion',desc:'Win 3 games.',goal:3,type:'wins',reward:35},
  {id:'tenwins',name:'Chess Champion',desc:'Win 10 games.',goal:10,type:'wins',reward:60},
  {id:'collector',name:'Coin Collector',desc:'Earn 100 coins in total.',goal:100,type:'totalEarned',reward:30}
 ];
 const items=[
  {id:'classic',name:'Classic Gold Theme',desc:'A premium gold-accented profile badge.',cost:40,icon:'👑'},
  {id:'royal',name:'Royal Knight Badge',desc:'A special knight badge for your profile.',cost:75,icon:'♞'},
  {id:'master',name:'Master Title',desc:'Display the Chess Master title.',cost:120,icon:'🏅'}
 ];
 function refresh(){
  $('coinCount').textContent=data.coins;
  document.querySelectorAll('.coinsInline').forEach(x=>x.textContent=data.coins);
  $('profileName').textContent=data.name;$('profileSince').textContent='Member since '+new Date(data.createdAt).toLocaleDateString();
  $('nameInput').value=data.name;$('statPlayed').textContent=data.played;$('statWins').textContent=data.wins;$('statDraws').textContent=data.draws;$('statCoins').textContent=data.totalEarned;
  $('dailyBtn').disabled=data.lastDaily===new Date().toISOString().slice(0,10);
  $('dailyBtn').textContent=$('dailyBtn').disabled?'Collected today ✓':'Claim +10 🪙';
  $('achievementCount').textContent=data.achievements.length+' / '+achievements.length;
  $('achievementList').innerHTML=achievements.map(a=>{const done=data.achievements.includes(a.id),v=Math.min(data[a.type]||0,a.goal);return `<div class="list-item ${done?'':'locked'}"><div><b>${a.name}</b><div class="muted">${a.desc}</div><div class="progress"><span style="width:${v/a.goal*100}%"></span></div><small class="muted">${v}/${a.goal} · Reward ${a.reward} coins</small></div><span class="badge">${done?'✓ Done':'Locked'}</span></div>`}).join('');
  $('shopItems').innerHTML=items.map(i=>{const own=data.unlocked.includes(i.id);return `<div class="list-item"><div><b>${i.icon} ${i.name}</b><div class="muted">${i.desc}</div></div><button ${own?'disabled':''} onclick="ChessLockApp.buy('${i.id}')">${own?'Owned':'🪙 '+i.cost}</button></div>`}).join('');
  const rows=[{name:data.name,points:data.points,wins:data.wins,me:true}].sort((a,b)=>b.points-a.points);
  $('leaderboardList').innerHTML=rows.map((r,i)=>`<div class="list-item"><b>#${i+1} ${r.name} ${r.me?'(You)':''}</b><span class="badge">${r.points} pts</span></div>`).join('');
  $('savedLevel').value=data.level;$('savedMode').value=data.mode;$('savedSide').value=data.side;
 }
 function checkAchievements(){
  achievements.forEach(a=>{if(!data.achievements.includes(a.id)&&(data[a.type]||0)>=a.goal){data.achievements.push(a.id);data.coins+=a.reward;data.totalEarned+=a.reward;toast('Achievement unlocked: '+a.name+' +'+a.reward+' coins')}})
 }
 window.ChessLockApp={
  enter(){ $('welcome').classList.add('hidden');$('homeScreen').classList.remove('hidden');$('bottomNav').classList.remove('hidden');refresh()},
  show(page){
   ['home','profile','shop','achievements','leaderboard','settings','game'].forEach(p=>{const el=$(p+'Screen');if(el)el.classList.toggle('hidden',p!==page)});
   $('bottomNav').classList.toggle('hidden',page==='game');
   document.querySelectorAll('.bottomnav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
   refresh();
  },
  openGame(){
   this.show('game');
   $('mode').value=data.mode;$('side').value=data.side;$('lvl').value=data.level;
   newGame();
  },
  matchStarted(){data.played++;save();},
  matchEnded(result,sideInCheck,check){
   if(result.startsWith('Checkmate')){const winner=sideInCheck==='w'?'Black':'White';const playerWon=(mode==='pvp'?false:(winner.toLowerCase()===(me==='w'?'white':'black')));if(mode==='ai'){if(playerWon){data.wins++;data.points+=10;data.coins+=5;data.totalEarned+=5;toast('Victory! +5 coins')}else{data.losses++;data.points+=1}}else{data.draws++;}}
   else {data.draws++;data.points+=2;toast('Draw recorded. +2 points')}
   checkAchievements();save();
  },
  claimDaily(){const today=new Date().toISOString().slice(0,10);if(data.lastDaily===today)return;data.lastDaily=today;data.coins+=10;data.totalEarned+=10;checkAchievements();save();toast('Daily reward: +10 coins')},
  buy(id){const i=items.find(x=>x.id===id);if(!i||data.unlocked.includes(id))return;if(data.coins<i.cost){toast('Not enough coins yet');return}data.coins-=i.cost;data.unlocked.push(id);save();toast(i.name+' unlocked!')},
  saveName(){const n=$('nameInput').value.trim().slice(0,20);if(n){data.name=n;save();toast('Profile updated')}else toast('Enter a player name')},
  saveSettings(){data.level=$('savedLevel').value;data.mode=$('savedMode').value;data.side=$('savedSide').value;save();toast('Settings saved')},
  getCloudData(){return {...data,unlocked:[...data.unlocked],achievements:[...data.achievements]}},
  applyCloudData(cloud){const allowed=['name','coins','totalEarned','played','wins','draws','losses','points','createdAt','lastDaily','unlocked','level','mode','side','sound','achievements'];const clean={};allowed.forEach(k=>{if(cloud[k]!==undefined)clean[k]=cloud[k]});data={...defaults,...clean};localStorage.setItem(KEY,JSON.stringify(data));refresh()},
  renderLeaderboard(rows){$('leaderboardList').innerHTML=rows.length?rows.map((r,i)=>`<div class="list-item"><b>#${i+1} ${String(r.name||'Chess Player').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))} ${r.me?'(You)':''}</b><span class="badge">${Number(r.points)||0} pts</span></div>`).join(''):'<div class="muted">No players have appeared on the leaderboard yet. Be the first!</div>'}
 };
 // Splash sequence: first brand, then game identity, then the welcome screen.
 setTimeout(()=>{$('splash1').classList.add('hidden');$('splash2').classList.remove('hidden')},1500);
 setTimeout(()=>{$('splash2').classList.add('hidden');$('welcome').classList.remove('hidden')},3000);
 refresh();
})();

/* ===== Original script section 3 ===== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
  import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
  import { getFirestore, doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

  const firebaseConfig = {
    apiKey: "AIzaSyCr9iIXVABq11AZzX0fHrcFTPQ-MpQ-Xjo",
    authDomain: "chess-lock.firebaseapp.com",
    projectId: "chess-lock",
    storageBucket: "chess-lock.firebasestorage.app",
    messagingSenderId: "591005301262",
    appId: "1:591005301262:web:892df925289cfb59e39a5f"
  };

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const statusText = document.getElementById("firebaseStatus");
  const badge = document.getElementById("firebaseBadge");
  let applyingCloud = false;
  let saveTimer = null;

  function setConnection(label, state) {
    if (statusText) statusText.textContent = label;
    if (badge) badge.textContent = state;
  }

  async function refreshLeaderboard() {
    try {
      const q = query(collection(db, "players"), orderBy("points", "desc"), limit(10));
      const result = await getDocs(q);
      const currentUid = auth.currentUser ? auth.currentUser.uid : "";
      const rows = result.docs.map(d => ({ id: d.id, ...d.data(), me: d.id === currentUid }));
      if (window.ChessLockApp) window.ChessLockApp.renderLeaderboard(rows);
    } catch (error) {
      console.error("Chess Lock leaderboard:", error);
      setConnection("Connected, but leaderboard could not load. Check Firestore rules.", "CHECK RULES");
    }
  }

  window.ChessLockCloud = {
    save(playerData) {
      if (!auth.currentUser || applyingCloud) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        try {
          const payload = {
            name: String(playerData.name || "Chess Player").slice(0, 20),
            coins: Number(playerData.coins) || 0,
            totalEarned: Number(playerData.totalEarned) || 0,
            played: Number(playerData.played) || 0,
            wins: Number(playerData.wins) || 0,
            draws: Number(playerData.draws) || 0,
            losses: Number(playerData.losses) || 0,
            points: Number(playerData.points) || 0,
            createdAt: Number(playerData.createdAt) || Date.now(),
            lastDaily: String(playerData.lastDaily || ""),
            unlocked: Array.isArray(playerData.unlocked) ? playerData.unlocked : [],
            level: String(playerData.level || "2"),
            mode: String(playerData.mode || "ai"),
            side: String(playerData.side || "w"),
            sound: !!playerData.sound,
            achievements: Array.isArray(playerData.achievements) ? playerData.achievements : [],
            updatedAt: serverTimestamp()
          };
          await setDoc(doc(db, "players", auth.currentUser.uid), payload, { merge: true });
          setConnection("Your player profile is synced to the cloud.", "ONLINE");
          await refreshLeaderboard();
        } catch (error) {
          console.error("Chess Lock cloud save:", error);
          setConnection("Cloud save failed. Check your internet and Firestore rules.", "SYNC ERROR");
        }
      }, 500);
    }
  };

  onAuthStateChanged(auth, async user => {
    if (!user) {
      setConnection("Signing in securely...", "CONNECTING");
      try { await signInAnonymously(auth); }
      catch (error) {
        console.error("Chess Lock anonymous sign-in:", error);
        setConnection("Sign-in failed. Check Anonymous Authentication and internet.", "SIGN-IN ERROR");
      }
      return;
    }
    try {
      setConnection("Loading your Chess Lock profile...", "SYNCING");
      const playerRef = doc(db, "players", user.uid);
      const snapshot = await getDoc(playerRef);
      if (snapshot.exists()) {
        applyingCloud = true;
        window.ChessLockApp.applyCloudData(snapshot.data());
        applyingCloud = false;
      } else {
        const initial = window.ChessLockApp.getCloudData();
        await setDoc(playerRef, {
          ...initial,
          updatedAt: serverTimestamp()
        });
      }
      setConnection("Your player profile is synced to the cloud.", "ONLINE");
      await refreshLeaderboard();
    } catch (error) {
      applyingCloud = false;
      console.error("Chess Lock Firebase setup:", error);
      setConnection("Firebase connected, but profile sync failed. Check Firestore rules.", "SYNC ERROR");
    }
  });
