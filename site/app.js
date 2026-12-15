(function(){
"use strict";
const TEAM=[
  {id:"paula", name:"Paula", dla:"Pauli",  init:"P", color:"var(--p-paula)",  f:true},
  {id:"kamil", name:"Kamil", dla:"Kamila", init:"K", color:"var(--p-kamil)",  f:false},
  {id:"michal",name:"Michał",dla:"Michała",init:"M", color:"var(--p-michal)", f:false},
  {id:"karolina",name:"Karolina",dla:"Karoliny",init:"Ka",color:"var(--p-karolina)",f:true,gold:true,odprawaFactor:1/3}, // Karolina is at every daily odprawa, so a third of the odprawa points
  {id:"malgorzata",name:"Gosia",dla:"Gosi",init:"G", color:"var(--p-malgorzata)",f:true,guest:true},
];
const T=Object.fromEntries(TEAM.map(p=>[p.id,p]));
// guests view the board, add tasks and comment; no points, no odprawa, no closing/moving/deleting
const SCORED=TEAM.filter(p=>!p.guest);
const isGuest=()=>!!(me&&T[me].guest);
const SECTIONS=[
  {k:"pilne",   label:"Pilne",   hint:"Na dziś, po terminie, awarie",     tone:"var(--t-pilne)"},
  {k:"wazne",   label:"Ważne",   hint:"Wpływ na obiekt, ale się nie pali", tone:"var(--t-wazne)"},
  {k:"biezace", label:"Bieżące", hint:"Rutyna i drobne sprawy",            tone:"var(--t-biezace)"},
];
const SEC=Object.fromEntries(SECTIONS.map(s=>[s.k,s]));
// companies a task is for; each tints its card (colors live in CSS as .firm-<id>)
const FIRMS=[{id:"atalian",name:"Atalian"},{id:"amlux",name:"Amlux"},{id:"impel",name:"Impel"},{id:"urw",name:"URW"}];
const F=Object.fromEntries(FIRMS.map(f=>[f.id,f]));
const DEFAULT_FIRM="atalian"; // new entries start assigned to Atalian; changed by hand if needed
const PTS={add:5,done:5,ontime:1,comment:2,odprawa:10,due:1};
// new task 5 pkt and comment 2 pkt count from 15.12.2026; older records keep the old 2 / 1 so nobody's history jumps
const PTS_FROM=new Date(2026,11,15).getTime();
const ptsAdd=at=>at>=PTS_FROM?PTS.add:2, ptsComment=at=>at>=PTS_FROM?PTS.comment:1;
// gaps 20,30,40,50 then from Lv 6 they grow faster: 80,100,130,170,220,280 (each step +20,+30,+40,+50,+60)
const LEVELS=[[0,"Stażysta"],[20,"Technik"],[50,"Starszy technik"],[90,"Brygadzista"],[140,"Kierownik zmiany"],[220,"Inżynier obiektu"],[320,"Kierownik techniczny"],[450,"Dyrektor techniczny"],[620,"Dyrektor obiektu"],[840,"Ekspert URW"],[1120,"Legenda Wroclavii"]];
const BADGES=[
  {name:"Domykacz",     key:"doneWeek", goal:5,  what:"zamkniętych zadań w tym tygodniu"},
  {name:"Na czas",      key:"ontime",   goal:3,  what:"zadań zamkniętych w terminie"},
  {name:"Kronikarz",    key:"notes",    goal:5,  what:"notatek"},
  {name:"Głos odprawy", key:"odprawy",  goal:3,  what:"odbytych odpraw"},
  {name:"W temacie",    key:"comments", goal:10, what:"komentarzy"},
];
// each person's own progress: "Domykacz 2/5" or "✓ Domykacz", tooltip names the person
// earned badges first, then by how close the person is (share of the goal); ties keep the list order
function badgeOrder(x){
  const r=b=>Math.min(1,(x[b.key]||0)/b.goal);
  return BADGES.map((b,i)=>({b,i,r:r(b)})).sort((a,c)=>(c.r-a.r)||(a.i-c.i)).map(o=>o.b);
}
function badgeEl(b,x,p){
  const v=x[b.key]||0, got=v>=b.goal;
  const tip=p.name+": "+Math.min(v,b.goal)+" z "+b.goal+" "+b.what+(got?" · odznaka zdobyta":" · brakuje "+(b.goal-v));
  return h("span",{class:"badge"+(got?" got":""),title:tip,"aria-label":tip},(got?"✓ ":"")+b.name);
}
const ICON={
  check:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chat:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  cal:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  pencil:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5z M14 7l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  up:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trash:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  doc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h8l4 4v13h-12z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.5 3.5v4h4M9 12h6M9 15.5h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  sun:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  moon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  eye:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  plus:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
};

const $=s=>document.querySelector(s);
function h(tag,props,...kids){
  const el=document.createElement(tag);
  if(props) for(const [k,v] of Object.entries(props)){
    if(v==null||v===false) continue;
    if(k==="class") el.className=v;
    else if(k==="html") el.innerHTML=v; // static icon strings only
    else if(k.startsWith("on")) el.addEventListener(k.slice(2),v);
    else if(k==="style") el.style.cssText=v;
    else el.setAttribute(k,v===true?"":v);
  }
  for(const c of kids.flat()){ if(c==null||c===false) continue; el.append(c instanceof Node?c:document.createTextNode(String(c))); }
  return el;
}
function load(k){try{return localStorage.getItem("tablica-odpraw."+k)}catch(e){return null}}
function save(k,v){try{localStorage.setItem("tablica-odpraw."+k,v)}catch(e){}}
const av=(pid,cls)=>h("span",{class:"av"+(cls?" "+cls:""),style:"--c:"+T[pid].color},T[pid].init);
const ic=k=>h("span",{html:ICON[k],style:"display:inline-flex"});

/* dates */
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const todayStr=()=>ymd(new Date());
const tomorrowStr=()=>{const d=new Date();d.setDate(d.getDate()+1);return ymd(d)};
const endOfDay=s=>new Date(s+"T23:59:59").getTime();
const DUE_MIN="2026-01-01", DUE_MAX="2099-12-31";
const dueOk=v=>!v||(v>=DUE_MIN&&v<=DUE_MAX);
function weekStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime();}
const timeLabel=ts=>new Date(ts).toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"});
function shortDay(ts){const d=ymd(new Date(ts));if(d===todayStr())return "dziś "+timeLabel(ts);return new Date(ts).toLocaleDateString("pl-PL",{weekday:"short",day:"numeric",month:"short"});}
function dueShort(due){
  if(due===todayStr()) return "dziś";
  if(due===tomorrowStr()) return "jutro";
  return new Date(due+"T12:00").toLocaleDateString("pl-PL",{day:"numeric",month:"short"});
}

/* state */
const CFG=window.ODPRAWY_CONFIG||{};
let db=null, auth=null, canWrite=true, connected=false, offlineMsg="Łączę z tablicą…";
let unsubs=[];
let resets={};
let fbApi=null;
let tasks=[], comments=[], odprawy=[];
const loaded={tasks:false,comments:false,odprawy:false,points:false};
// with Firebase the person comes from the signed-in account; the picker is only for demo mode
let me=!CFG.firebase&&T[load("who")]?load("who"):null;
let who=load("person"); if(who!=="all"&&!T[who]) who="all";
let showDone=load("showDone")==="1";
let present=load("present")==="1";
let q="";
let kind="task", showDetails=false, confirmOdp=false, odpTimer=null, dragId=null;
const openCards=new Set(), openThreads=new Set(), openDue=new Set(), confirmDel=new Set(), confirmDelC=new Set(), openEdit=new Set(), busy=new Set();
const editDrafts={};
const drafts={};
const startSec=load("sec"); if(SEC[startSec]) $("#c-sec").value=startSec; else $("#c-sec").value="biezace";

const isOpenTask=t=>t.kind==="task"&&!t.done;
const prioOf=t=>SEC[t.prio]?t.prio:(isOpenTask(t)&&t.due&&t.due<=todayStr()?"pilne":"biezace");
const ownerOf=t=>t.by;
function visible(t){
  if(t.kind==="task"&&t.done&&!showDone) return false;
  if(who!=="all"&&ownerOf(t)!==who) return false;
  if(q&&!String(t.text).toLowerCase().includes(q)) return false;
  return true;
}
// manual order: once someone reorders a column its open entries carry "pos" and keep that order;
// entries without pos (new ones, or just moved in from another column) sit above them in the automatic order
const isClosed=t=>t.kind==="task"&&!!t.done;
const hasPos=t=>typeof t.pos==="number";
function cmp(a,b){
  const ac=isClosed(a), bc=isClosed(b);
  if(ac!==bc) return ac?1:-1;
  if(!ac){
    const ap=hasPos(a), bp=hasPos(b);
    if(ap!==bp) return ap?1:-1;
    if(ap&&a.pos!==b.pos) return a.pos-b.pos;
  }
  return cmpAuto(a,b);
}
function cmpAuto(a,b){
  const ra=a.kind==="note"?1:a.done?2:0, rb=b.kind==="note"?1:b.done?2:0;
  if(ra!==rb) return ra-rb;
  const da=a.due||"9999-99-99", dB=b.due||"9999-99-99";
  if(da!==dB) return da<dB?-1:1;
  return a.createdAt-b.createdAt;
}

/* scoring — always derived from the records, never stored.
   meta/points holds per-person reset times: records before a person's reset don't count for them */
// odprawa points for a person, rounded to whole and never below 1 (Karolina: 10→3)
const odprawaPts=w=>{const f=T[w]&&T[w].odprawaFactor!=null?T[w].odprawaFactor:1;return Math.max(1,Math.round(PTS.odprawa*f));};
const myPts=(...parts)=>"+"+parts.reduce((a,p)=>a+p,0)+" pkt";
const counts=(w,at)=>!!T[w]&&!T[w].guest&&!(resets[w]&&at<resets[w]);
function stats(){
  const ws=weekStart(), s={};
  TEAM.forEach(p=>s[p.id]={week:0,total:0,doneWeek:0,ontime:0,notes:0,comments:0,odprawy:0});
  const add=(w,pts,at)=>{if(!counts(w,at))return false;s[w].total+=pts;if(at>=ws)s[w].week+=pts;return true;};
  const ids=new Set(tasks.map(t=>t.id));
  for(const t of tasks){
    if(add(t.by,ptsAdd(t.createdAt),t.createdAt)&&t.kind==="note") s[t.by].notes++;
    // +1 for giving a task a deadline; tasks from before dueBy existed credit their author
    if(t.kind==="task"&&t.due) add(t.dueBy||t.by,PTS.due,t.dueAt||t.createdAt);
    if(t.kind==="task"&&t.done&&add(t.doneBy,PTS.done,t.doneAt)){
      if(t.doneAt>=ws) s[t.doneBy].doneWeek++;
      if(t.due&&t.doneAt<=endOfDay(t.due)){add(t.doneBy,PTS.ontime,t.doneAt);s[t.doneBy].ontime++;}
    }
  }
  for(const c of comments){ if(ids.has(c.taskId)&&add(c.by,ptsComment(c.at),c.at)) s[c.by].comments++; }
  for(const o of odprawy){ if(add(o.who,odprawaPts(o.who),o.at)) s[o.who].odprawy++; }
  return s;
}
function level(total){
  let i=0; while(i+1<LEVELS.length&&total>=LEVELS[i+1][0]) i++;
  const next=LEVELS[i+1];
  return {n:i+1,name:LEVELS[i][1],pct:next?(total-LEVELS[i][0])/(next[0]-LEVELS[i][0]):1,toNext:next?next[0]-total:0,nextName:next?next[1]:null};
}

/* render: header */
function renderMe(){
  const b=$("#me-btn"); b.replaceChildren();
  b.setAttribute("aria-label",auth?"Twoje konto":"Zmień osobę");
  if(me){ b.append(av(me),T[me].name); } else { b.append(auth?"Konto":"Wybierz siebie"); }
}
function renderBoard(){
  const s=stats(), box=$("#scores"); box.replaceChildren();
  const maxW=Math.max(...SCORED.map(p=>s[p.id].week));
  const leaders=SCORED.filter(p=>s[p.id].week===maxW);
  for(const p of SCORED){
    const x=s[p.id], lv=level(x.total);
    box.append(h("button",{class:"score"+(p.id===me?" is-me":""),type:"button","aria-expanded":String(showDetails),title:"Ranking i odznaki",onclick:toggleDetails},
      av(p.id),
      // big number is the running total; the weekly gain (resets every Monday) sits beside the level bar
      h("span",{class:"score-l1"},h("span",null,p.name+(p.id===me?" · ty":"")),h("b",{title:"Punkty łącznie"},String(x.total)),
        (maxW>0&&leaders.length===1&&leaders[0].id===p.id)?h("span",{class:"tag",title:"Najwięcej punktów w tym tygodniu"},"MVP tyg."):null),
      h("span",{class:"score-l2"},"Lv "+lv.n,h("span",{class:"meter",role:"img","aria-label":"Postęp do następnego poziomu: "+Math.round(lv.pct*100)+"%"},h("i",{style:"width:"+Math.round(lv.pct*100)+"%"})),h("span",{title:"Punkty zdobyte w tym tygodniu (od poniedziałku)"},"+"+x.week+" tydz."))
    ));
  }
  const d=$("#details"); d.hidden=!showDetails; d.replaceChildren();
  if(showDetails){
    const ranked=[...SCORED].sort((a,b)=>s[b.id].total-s[a.id].total);
    for(const p of ranked){
      const x=s[p.id], lv=level(x.total);
      d.append(h("div",{class:"rank-row"},
        av(p.id),
        h("div",{class:"nm"},p.name,h("small",null,lv.nextName?("Lv "+lv.n+" "+lv.name+" · "+lv.toNext+" pkt do: "+lv.nextName):("Lv "+lv.n+" "+lv.name+" · max"))),
        h("div",{class:"tot"},x.total+" pkt"),
        h("div",{class:"badges"},badgeOrder(x).map(b=>badgeEl(b,x,p)))
      ));
    }
    d.append(h("p",{class:"legend"},
      h("b",null,"Punkty: "),"odprawa +"+PTS.odprawa+" · zamknięte zadanie +"+PTS.done+" · w terminie +"+PTS.ontime+" bonusu · nowe zadanie +"+PTS.add+" · dodanie terminu +"+PTS.due+" · komentarz +"+PTS.comment+". "+TEAM.filter(p=>p.odprawaFactor!=null).map(p=>p.name+" za odprawę dostaje +"+odprawaPts(p.id)+". ").join(""),
      "Punkty liczą się na bieżąco z tablicy, więc ponowne otwarcie zadania je odejmuje."));
  }
  renderGoal(); checkLevelUp();
}

/* daily goal (Duolingo-style): every working day the odprawa (10 pkt) plus 10 pkt from everything else;
   the streak counts days in a row that hit both parts (weekends neither count against it nor break it) */
const GOAL_ODP=10, GOAL_OTHER=10, GOAL_TOTAL=GOAL_ODP+GOAL_OTHER;
const allLoaded=()=>connected&&loaded.tasks&&loaded.comments&&loaded.odprawy&&loaded.points;
// the same rules as stats(), but as dated events of one person
function pointEvents(pid){
  const ev=[], add=(w,pts,at,k)=>{ if(w===pid&&at&&counts(w,at)) ev.push({pts,at,k}); };
  const ids=new Set(tasks.map(t=>t.id));
  for(const t of tasks){
    add(t.by,ptsAdd(t.createdAt),t.createdAt,"add");
    if(t.kind==="task"&&t.due) add(t.dueBy||t.by,PTS.due,t.dueAt||t.createdAt,"due");
    if(t.kind==="task"&&t.done){ add(t.doneBy,PTS.done,t.doneAt,"done"); if(t.due&&t.doneAt<=endOfDay(t.due)) add(t.doneBy,PTS.ontime,t.doneAt,"ontime"); }
  }
  for(const c of comments) if(ids.has(c.taskId)) add(c.by,ptsComment(c.at),c.at,"comment");
  for(const o of odprawy) add(o.who,odprawaPts(o.who),o.at,"odprawa");
  return ev;
}
function daily(pid){
  const days={};
  for(const e of pointEvents(pid)){ const k=ymd(new Date(e.at)), d=days[k]||(days[k]={odp:false,other:0}); if(e.k==="odprawa") d.odp=true; else d.other+=e.pts; }
  const hit=d=>!!d&&d.odp&&d.other>=GOAL_OTHER;
  const today=todayStr(), td=days[today]||{odp:false,other:0};
  // the streak is counted in the person's own odprawy (people take turns, have leave, swap days):
  // days without their odprawa neither count nor break it; an odprawa day without the 10 pkt breaks it;
  // today's odprawa still short of 10 pkt is pending until the day ends
  const odpDays=Object.keys(days).filter(k=>days[k].odp).sort().reverse();
  let streak=0;
  for(const k of odpDays){ if(hit(days[k])) streak++; else if(k===today) continue; else break; }
  // the person's last 7 odprawy for the dots in the goal sheet
  const week=odpDays.slice(0,7).reverse().map(k=>({k,label:k===today?"dziś":k.slice(8,10)+"."+k.slice(5,7),hit:hit(days[k]),today:k===today,miss:!hit(days[k])&&k!==today}));
  const other=Math.min(GOAL_OTHER,td.other);
  return {odp:td.odp,other,otherRaw:td.other,done:hit(td),streak,week,pts:(td.odp?GOAL_ODP:0)+other};
}
// Polish plural of "odprawa": 1 odprawa, 2–4 odprawy, 5+ odpraw (12–14 odpraw)
const odpraw=n=>n===1?"odprawa":(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?"odprawy":"odpraw";
function renderGoal(){
  const g=$("#goal"); if(!g) return;
  const show=!!me&&!isGuest()&&connected&&loaded.tasks&&odprawaToday(me); // only on the day of the person's own odprawa
  const appearing=show&&g.hidden;
  g.hidden=!show; if(!show) return;
  // shine when the chip shows up (right after clicking "Odprawa odbyta") so it gets noticed
  if(appearing){ g.classList.remove("flash"); void g.offsetWidth; g.classList.add("flash"); clearTimeout(g._ft); g._ft=setTimeout(()=>g.classList.remove("flash"),2300); }
  const d=daily(me);
  g.classList.toggle("done",d.done);
  g.replaceChildren(
    h("span",{class:"goal-l"},d.done?"Cel dnia ✓":"Cel dnia"),
    h("span",{class:"goal-bar","aria-hidden":"true"},
      h("i",{class:"gseg g-odp"+(d.odp?" on":"")}),
      h("i",{class:"gseg g-act"},h("b",{style:"width:"+Math.round(d.other/GOAL_OTHER*100)+"%"}))),
    h("span",{class:"goal-n"},d.pts+"/"+GOAL_TOTAL),
    h("span",{class:"goal-streak"+(d.streak?"":" zero")},"🔥 "+d.streak));
  const lab="Cel dnia: "+d.pts+" z "+GOAL_TOTAL+" pkt. Odprawa "+(d.odp?"zaliczona":"jeszcze nie")+", pozostałe "+d.other+" z "+GOAL_OTHER+" pkt. Seria: "+d.streak+" "+odpraw(d.streak)+" z celem.";
  g.title=lab; g.setAttribute("aria-label",lab);
  if(d.done&&allLoaded()&&load("goalDay."+me)!==todayStr()){ save("goalDay."+me,todayStr()); setTimeout(()=>showGoal(true),700); }
}
function closeOverlay(id){ const o=$("#"+id); if(o) o.hidden=true; }
function showGoal(celebrate){
  if(!me||isGuest()) return;
  const d=daily(me), box=$("#goal-sheet");
  const row=(ok,title,sub,bar)=>h("div",{class:"quest"+(ok?" ok":"")},
    h("span",{class:"quest-ic"},ok?"✓":""),
    h("div",{class:"quest-tx"},h("b",null,title),h("small",null,sub),bar||null));
  box.replaceChildren(
    h("div",{class:"goal-top"+(celebrate?" win":"")},
      h("div",{class:"goal-fire"+(d.streak?"":" zero")},"🔥",h("b",null,String(d.streak))),
      h("h2",{id:"goal-t"},celebrate?"Cel dnia zaliczony!":"Cel dnia"),
      h("p",null,celebrate?(d.streak>1?"Seria: "+d.streak+" "+odpraw(d.streak)+" z rzędu z celem. Tak trzymaj!":"Pierwsza odprawa serii. Na następnej zrób to samo, żeby ją podtrzymać."):
        "Na swojej odprawie kliknij „Odprawa odbyta” i zbierz tego dnia 10 pkt za inne działania. Każda taka odprawa wydłuża serię. Dni bez Twojej odprawy (zmiana, urlop) jej nie przerywają.")),
    d.week.length?h("div",{class:"goal-week"},d.week.map(x=>h("span",{class:"day"+(x.hit?" hit":"")+(x.miss?" miss":"")+(x.today?" today":""),title:x.hit?"Cel zaliczony":x.miss?"Odprawa bez 10 pkt":"Dziś: jeszcze można"},h("i",null,x.hit?"✓":x.miss?"✕":""),x.label))):
      h("div",{class:"goal-week empty"},"Tu pojawią się Twoje ostatnie odprawy."),
    row(d.odp,"Odprawa odbyta","+"+odprawaPts(me)+" pkt · przycisk „Odprawa odbyta” na górze"),
    row(d.other>=GOAL_OTHER,"10 pkt za inne działania",d.otherRaw+" / "+GOAL_OTHER+" pkt · nowe zadanie +"+PTS.add+", termin +"+PTS.due+", komentarz +"+PTS.comment+", zamknięte zadanie +"+PTS.done,
      h("span",{class:"quest-bar"},h("i",{style:"width:"+Math.round(d.other/GOAL_OTHER*100)+"%"}))),
    h("button",{class:"duo-btn",type:"button",onclick:()=>closeOverlay("goal-ov")},celebrate?"Super!":"Do roboty"));
  $("#goal-ov").hidden=false;
  if(celebrate) confetti();
  requestAnimationFrame(()=>{const b=box.querySelector(".duo-btn"); if(b) b.focus();});
}

/* level-up screen: shown once per new level on this browser; the first visit only remembers the level */
let lvlTimer=null;
function checkLevelUp(){
  if(!me||isGuest()||!allLoaded()) return;
  clearTimeout(lvlTimer);
  lvlTimer=setTimeout(()=>{
    if(!me||isGuest()||!allLoaded()) return;
    const s=stats(), lv=level(s[me].total), key="lvl."+me, seen=parseInt(load(key)||"",10);
    if(isNaN(seen)||lv.n<seen){ save(key,String(lv.n)); return; }
    if(lv.n>seen){ save(key,String(lv.n)); showLevelUp(me,s[me]); }
  },800);
}
function showLevelUp(pid,x){
  const lv=level(x.total), p=T[pid], d=daily(pid), box=$("#lvl-card");
  box.replaceChildren(
    h("div",{class:"lvl-kicker"},"AWANS!"),
    h("div",{class:"lvl-badge",style:"--p:"+Math.round(lv.pct*100)},
      h("span",{class:"lvl-rays","aria-hidden":"true"}),
      h("span",{class:"lvl-ring","aria-hidden":"true"}),
      h("span",{class:"lvl-core"},h("small",null,"POZIOM"),h("b",null,String(lv.n)))),
    h("h2",{id:"lvl-t"},lv.name),
    h("p",{class:"lvl-sub"},p.name+", "+(p.f?"weszłaś":"wszedłeś")+" na poziom "+lv.n+"."),
    h("div",{class:"lvl-ladder"},LEVELS.map(([,name],i)=>h("span",{class:i+1<lv.n?"past":i+1===lv.n?"now":"next"},name))),
    h("div",{class:"lvl-stats"},
      h("span",null,h("b",null,String(x.total)),"pkt łącznie"),
      h("span",null,h("b",null,"+"+x.week),"w tym tygodniu"),
      h("span",null,h("b",null,"🔥 "+d.streak),"seria odpraw")),
    h("p",{class:"lvl-next"},lv.nextName?("Następny: "+lv.nextName+" · brakuje "+lv.toNext+" pkt"):"To najwyższy poziom. Szacunek!"),
    h("button",{class:"duo-btn",type:"button",onclick:()=>closeOverlay("lvl-ov")},"Dalej"));
  $("#lvl-ov").hidden=false;
  confetti(); setTimeout(confetti,650);
  requestAnimationFrame(()=>{const b=box.querySelector(".duo-btn"); if(b) b.focus();});
}
for(const id of ["lvl-ov","goal-ov"]){
  const o=$("#"+id);
  o.addEventListener("click",e=>{ if(e.target===o) o.hidden=true; });
  o.addEventListener("keydown",e=>{ if(e.key==="Escape") o.hidden=true; });
}
$("#goal").addEventListener("click",()=>showGoal(false));
// preview for showing the screens: ?podglad=awans or ?podglad=cel
(function(){
  const m=/[?&]podglad=(awans|cel)/.exec(location.search); if(!m) return;
  const go=()=>{ const pid=me&&T[me]&&!T[me].guest?me:"michal";
    if(m[1]==="awans"){ const s=stats(); showLevelUp(pid,s[pid]); } else if(me&&!isGuest()) showGoal(true); };
  setTimeout(go,2200);
})();

function toggleDetails(){showDetails=!showDetails;renderBoard();}

/* odprawa box — always credits the person using this browser, once per day */
// today's odprawy of a person; ones from before their points reset don't count (test clicks)
const odprawyToday=pid=>odprawy.filter(o=>o.who===pid&&counts(pid,o.at)&&ymd(new Date(o.at))===todayStr());
const odprawaToday=pid=>odprawyToday(pid).length>0;
function renderRotation(){
  $(".rot").hidden=isGuest();
  const p=me?T[me]:null;
  $("#rot-who").replaceChildren(...(p?[av(me),p.name]:["Wybierz siebie"]));
  const mine=p?odprawy.filter(o=>o.who===me&&counts(me,o.at)).length:0;
  $("#rot-count").textContent=p?("Twoje odprawy: "+mine):"";
  const last=odprawy.length?odprawy[odprawy.length-1]:null;
  $("#rot-last").textContent=last&&T[last.who]?("Ostatnio: "+T[last.who].name+", "+shortDay(last.at)):"Jeszcze nikt nie zaliczył odprawy.";
  const b=$("#rot-btn"), done=!!p&&odprawaToday(me);
  b.textContent=done?(confirmOdp?"Cofnąć dzisiejszą? Kliknij ponownie":"Zaliczona dziś ✓"):confirmOdp&&p?("Potwierdź: "+(p.f?"byłam":"byłem")):"Odprawa odbyta";
  b.title=done?"Kliknij, żeby cofnąć dzisiejszą odprawę":"";
  b.classList.toggle("confirm",confirmOdp);
  b.disabled=!connected||!canWrite;
}

/* render: filters */
function renderFilters(){
  const box=$("#people"); box.replaceChildren();
  const openCount=pid=>tasks.filter(t=>isOpenTask(t)&&(pid==="all"||ownerOf(t)===pid)).length;
  const chip=(id,label,avEl)=>{
    const n=openCount(id);
    return h("button",{class:"f"+(avEl?"":" plain"),type:"button","aria-pressed":String(who===id),onclick:()=>{who=id;save("person",id);renderFilters();renderCols();}},
      avEl,label,n?h("span",{class:"n"},String(n)):null);
  };
  box.append(chip("all","Wszyscy",null));
  for(const p of TEAM) box.append(chip(p.id,p.name+(p.id===me?" (ty)":""),av(p.id,"sm")));
  const doneN=tasks.filter(t=>t.kind==="task"&&t.done).length;
  const db_=$("#done-btn");
  db_.setAttribute("aria-pressed",String(showDone));
  db_.replaceChildren(showDone?"Ukryj zrobione":"Pokaż zrobione",...(doneN?[h("span",{class:"n"},String(doneN))]:[]));
}

/* render: columns */
function buildCols(){
  const box=$("#cols"); box.replaceChildren();
  for(const s of SECTIONS){
    const list=h("div",{class:"list",id:"list-"+s.k,role:"list","aria-label":s.label});
    list.addEventListener("dragover",e=>{ if(!dragId) return; e.preventDefault(); e.dataTransfer.dropEffect="move"; list.classList.add("drop"); markDrop(list,e.clientY); });
    list.addEventListener("dragleave",e=>{ if(!list.contains(e.relatedTarget)){ list.classList.remove("drop"); clearDropMarks(); } });
    list.addEventListener("drop",e=>{
      e.preventDefault(); list.classList.remove("drop");
      const id=dragId||e.dataTransfer.getData("text/plain"); dragId=null;
      const beforeId=dropBefore(list,e.clientY); clearDropMarks();
      const t=tasks.find(x=>x.id===id); if(!t) return;
      if(isClosed(t)){ if(prioOf(t)!==s.k) setPrio(t,s.k); return; }
      if(beforeId!==t.id) placeTask(t,s.k,beforeId);
    });
    box.append(h("section",{class:"col",id:"col-"+s.k,style:"--tone:"+s.tone,"aria-labelledby":"h-"+s.k},
      h("div",{class:"col-head"},
        h("div",null,h("h2",{id:"h-"+s.k},s.label),h("p",null,s.hint)),
        h("span",{class:"cnt",id:"cnt-"+s.k,title:"Otwarte zadania"},"0"),
        h("button",{class:"add-btn",type:"button","aria-label":"Dodaj do kolumny "+s.label,title:"Dodaj do: "+s.label,html:ICON.plus,onclick:()=>{$("#c-sec").value=s.k;save("sec",s.k);$("#c-text").focus();}})
      ),
      list));
  }
}
function renderCols(){
  const act=document.activeElement, actId=act&&$("#cols").contains(act)?act.id:null;
  let sel=null; try{ if(actId&&act.selectionStart!=null) sel=[act.selectionStart,act.selectionEnd]; }catch(e){}
  const byTask={};
  for(const c of comments)(byTask[c.taskId]=byTask[c.taskId]||[]).push(c);
  const groups={pilne:[],wazne:[],biezace:[]};
  if(connected&&loaded.tasks) for(const t of tasks) if(visible(t)) groups[prioOf(t)].push(t);
  const anyFilter=who!=="all"||!!q;
  for(const s of SECTIONS){
    const list=$("#list-"+s.k), top=list.scrollTop;
    list.replaceChildren();
    const items=groups[s.k].sort(cmp);
    const open=items.filter(isOpenTask).length;
    const cnt=$("#cnt-"+s.k); cnt.textContent=String(open); cnt.classList.toggle("hot",s.k==="pilne"&&open>0);
    if(!connected){ if(s.k==="pilne") list.append(h("div",{class:"list-empty"},offlineMsg)); }
    else if(!loaded.tasks){ list.append(h("div",{class:"list-empty"},"Ładuję wpisy…")); }
    else if(!items.length){
      list.append(h("div",{class:"list-empty"},anyFilter?"Nic tu nie pasuje do filtra.":
        (s.k==="pilne"?"Nic się nie pali. Zadanie z terminem na dziś trafia tu samo, jeśli nie ma kolumny.":"Pusto. Dodaj zadanie przyciskiem + albo przeciągnij je tutaj.")));
    }
    for(const t of items) list.append(card(t,byTask[t.id]||[],s));
    fitPeeks(list);
    list.scrollTop=top;
  }
  renderTabs();
  if(actId){const el=document.getElementById(actId); if(el){el.focus({preventScroll:true}); if(sel) try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}}
}

// titles show in full while the column has room; when it overflows, hide comment previews
// from the bottom card up, and only then cut long titles to two lines, again from the bottom
function fitPeeks(list){
  const peeks=[...list.querySelectorAll(".cmt-peek")], titles=[...list.querySelectorAll(".tx")];
  peeks.forEach(p=>p.hidden=false); titles.forEach(t=>t.classList.add("full"));
  const over=()=>list.scrollHeight>list.clientHeight;
  for(let i=peeks.length-1;i>=0&&over();i--) peeks[i].hidden=true;
  for(let i=titles.length-1;i>=0&&over();i--) titles[i].classList.remove("full");
}
let fitTimer=null;
window.addEventListener("resize",()=>{clearTimeout(fitTimer);fitTimer=setTimeout(()=>document.querySelectorAll(".list").forEach(fitPeeks),150);});
function card(t,cs,sec){
  const isTask=t.kind==="task", today=todayStr(), isOpen=openCards.has(t.id);
  const overdue=isTask&&!t.done&&t.due&&t.due<today, dueToday=isTask&&!t.done&&t.due===today;
  const meta=h("span",{class:"meta"},
    t.due?h("span",{class:"due"+(overdue?" late":dueToday?" today":""),title:overdue?"Po terminie":"Termin"},dueShort(t.due)):null,
    cs.length?h("span",{class:"cc",title:"Komentarze"},ic("chat"),String(cs.length)):null,
    F[t.firm]?h("span",{class:"firm-tag",title:"Dla: "+F[t.firm].name},F[t.firm].name):null
  );
  const row=h("div",{class:"row"},
    isTask?h("button",{class:"tick-box"+(t.done?" on":""),type:"button",disabled:!canWrite||isGuest(),"aria-label":t.done?"Otwórz zadanie ponownie":"Oznacz jako zrobione",onclick:()=>toggleDone(t),html:ICON.check}):h("span",{class:"note-mark"},"Not."),
    h("button",{class:"text-btn",type:"button",id:"tb-"+t.id,"aria-expanded":String(isOpen),onclick:()=>{toggle(openCards,t.id);renderCols();}},h("span",{class:"tx"},t.text)),
    meta);
  const kids=[row];
  // comments are visible without opening the card; the open card shows the full thread instead
  if(!isOpen&&cs.length) kids.push(h("div",{class:"cmt-peek"},cs.map(c=>h("div",{class:"cmt"},
    h("b",{style:"--c:"+(T[c.by]?T[c.by].color:"var(--muted)")},T[c.by]?T[c.by].name:"Ktoś")," ",c.text,h("time",null,shortDay(c.at))))));
  if(isOpen){
    const author=T[t.by];
    const ext=h("div",{class:"ext"});
    ext.append(h("div",{class:"info"},
      (author?(author.f?"Dodała ":"Dodał ")+author.name:"Dodane")+" · "+shortDay(t.createdAt),
      F[t.firm]?" · dla "+F[t.firm].name:"",
      overdue?" · po terminie":"",
      (t.editedAt&&T[t.editedBy])?" · edytowane ("+T[t.editedBy].name+", "+shortDay(t.editedAt)+")":"",
      (isTask&&t.done&&T[t.doneBy])?h("span",{class:"ok"}," · "+(T[t.doneBy].f?"zamknęła ":"zamknął ")+T[t.doneBy].name+" "+shortDay(t.doneAt)):null));
    if(openEdit.has(t.id)&&canWrite&&(!isGuest()||t.by===me)){
      const ta=h("textarea",{id:"ed-"+t.id,class:"edit-ta",maxlength:"600",rows:"3","aria-label":"Treść zadania",
        oninput:e=>{editDrafts[t.id]=e.target.value;},
        onkeydown:e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();setText(t,ta.value);} else if(e.key==="Escape"){e.stopPropagation();openEdit.delete(t.id);delete editDrafts[t.id];renderCols();}}});
      ta.value=editDrafts[t.id]!=null?editDrafts[t.id]:t.text;
      ext.append(h("div",{class:"edit-form"},ta,h("div",{class:"acts"},
        h("button",{class:"act primary",type:"button",onclick:()=>setText(t,ta.value)},"Zapisz"),
        h("button",{class:"act",type:"button",onclick:()=>{openEdit.delete(t.id);delete editDrafts[t.id];renderCols();}},"Anuluj"),
        h("span",{class:"info"},"Ctrl+Enter zapisuje, Esc anuluje"))));
    }
    // edit text: the team can edit any entry, a guest only their own
    const editBtn=()=>h("button",{class:"act",type:"button","aria-expanded":String(openEdit.has(t.id)),onclick:()=>{if(openEdit.has(t.id)){openEdit.delete(t.id);delete editDrafts[t.id];}else openEdit.add(t.id);renderCols();focusLater("ed-"+t.id);}},ic("pencil"),"Edytuj");
    if(canWrite&&isGuest()){
      ext.append(h("div",{class:"acts"},
        h("button",{class:"act",type:"button","aria-expanded":String(openThreads.has(t.id)),onclick:()=>{toggle(openThreads,t.id);renderCols();focusLater("cm-"+t.id);}},ic("chat"),cs.length?"Komentarz · "+cs.length:"Komentarz"),
        t.by===me?editBtn():null));
    } else if(canWrite){
      ext.append(h("div",{class:"move"},"Kolumna",
        h("div",{class:"seg",role:"group","aria-label":"Przenieś do kolumny"},
          SECTIONS.map(s=>h("button",{type:"button","aria-pressed":String(s.k===sec.k),style:"--tone:"+s.tone,onclick:()=>{if(s.k!==sec.k)setPrio(t,s.k);}},s.label)))));
      ext.append(h("div",{class:"move firm-move"},"Dla",
        h("div",{class:"seg",role:"group","aria-label":"Dla firmy"},
          [{id:null,name:"—"},...FIRMS].map(f=>h("button",{type:"button",class:f.id?"firm-"+f.id:null,"aria-pressed":String((F[t.firm]?t.firm:null)===f.id),"aria-label":f.id?f.name:"Bez firmy",onclick:()=>{if((F[t.firm]?t.firm:null)!==f.id)setFirm(t,f.id);}},f.name)))));
      ext.append(h("div",{class:"acts"},
        isTask?h("button",{class:"act"+(t.done?"":" primary"),type:"button",onclick:()=>toggleDone(t)},ic("check"),t.done?"Otwórz":"Zrobione"):null,
        h("button",{class:"act",type:"button","aria-expanded":String(openThreads.has(t.id)),onclick:()=>{toggle(openThreads,t.id);renderCols();focusLater("cm-"+t.id);}},ic("chat"),cs.length?"Komentarz · "+cs.length:"Komentarz"),
        editBtn(),
        !isClosed(t)?h("button",{class:"act icon",type:"button","aria-label":"Przesuń w górę",title:"Przesuń w górę",onclick:()=>moveStep(t,-1),html:ICON.up}):null,
        !isClosed(t)?h("button",{class:"act icon",type:"button","aria-label":"Przesuń w dół",title:"Przesuń w dół",onclick:()=>moveStep(t,1),html:ICON.down}):null,
        h("button",{class:"act",type:"button","aria-expanded":String(openDue.has(t.id)),onclick:()=>{toggle(openDue,t.id);renderCols();focusLater("due-"+t.id);}},ic("cal"),t.due?"Termin":"Dodaj termin"),
        confirmDel.has(t.id)
          ?h("button",{class:"act danger",type:"button",onclick:()=>removeItem(t)},"Na pewno usunąć?")
          :h("button",{class:"act icon",type:"button","aria-label":"Usuń wpis",title:"Usuń",onclick:()=>{confirmDel.add(t.id);renderCols();setTimeout(()=>{if(confirmDel.delete(t.id))renderCols();},4000);},html:ICON.trash})
      ));
      if(openDue.has(t.id)){
        // saved only on Zapisz/Enter: typing a year fires change after its first digit (e.g. 0002)
        const dueIn=h("input",{type:"date",id:"due-"+t.id,value:t.due||"",min:DUE_MIN,max:DUE_MAX,onkeydown:e=>{if(e.key==="Enter"){e.preventDefault();setDue(t,dueIn.value);}}});
        ext.append(h("div",{class:"due-edit"},
          h("label",{for:"due-"+t.id},"Termin"),
          dueIn,
          h("button",{class:"act primary",type:"button",onclick:()=>setDue(t,dueIn.value)},"Zapisz"),
          t.due?h("button",{class:"act",type:"button",onclick:()=>setDue(t,"")},"Bez terminu"):null));
      }
    }
    if(cs.length||openThreads.has(t.id)){
      const th=h("div",{class:"thread"});
      for(const c of cs){
        // only the author can delete a comment; its point goes away with it
        const del=canWrite&&c.by===me?(confirmDelC.has(c.id)
          ?h("button",{class:"cmt-del sure",type:"button",onclick:()=>removeComment(c)},"Usunąć?")
          :h("button",{class:"cmt-del",type:"button","aria-label":"Usuń komentarz",title:"Usuń komentarz",onclick:()=>{confirmDelC.add(c.id);renderCols();setTimeout(()=>{if(confirmDelC.delete(c.id))renderCols();},4000);}},"×")):null;
        th.append(h("div",{class:"cmt"},h("b",{style:"--c:"+(T[c.by]?T[c.by].color:"var(--muted)")},T[c.by]?T[c.by].name:"Ktoś")," ",c.text,h("time",null,shortDay(c.at)),del));
      }
      if(openThreads.has(t.id)&&canWrite){
        const inp=h("input",{id:"cm-"+t.id,type:"text",maxlength:"400",placeholder:"Napisz komentarz…","aria-label":"Komentarz",value:drafts[t.id]||"",oninput:e=>{drafts[t.id]=e.target.value;}});
        th.append(h("form",{class:"c-form",onsubmit:e=>{e.preventDefault();addComment(t,inp.value);}},inp,h("button",{type:"submit"},"Wyślij")));
      }
      ext.append(th);
    }
    kids.push(ext);
  }
  const el=h("article",{class:"card "+t.kind+(t.done?" done":"")+(isOpen?" open":"")+(F[t.firm]?" firm-"+t.firm:"")+(T[t.by]&&T[t.by].gold?" by-gold":""),role:"listitem","data-id":t.id,draggable:canWrite&&connected&&!isGuest()?"true":null},kids);
  el.addEventListener("dragstart",e=>{
    if(e.target.closest&&e.target.closest("input,form")){e.preventDefault();return;}
    dragId=t.id; try{e.dataTransfer.setData("text/plain",t.id);e.dataTransfer.effectAllowed="move";}catch(_){}
    el.classList.add("dragging");
  });
  el.addEventListener("dragend",()=>{dragId=null;el.classList.remove("dragging");clearDropMarks();document.querySelectorAll(".list.drop").forEach(l=>l.classList.remove("drop"));});
  return el;
}
// the open card the dragged one would land in front of (null = end of the column)
function dropBefore(list,y){
  for(const c of list.querySelectorAll(".card:not(.dragging):not(.done)")){const r=c.getBoundingClientRect(); if(y<r.top+r.height/2) return c.dataset.id;}
  return null;
}
function clearDropMarks(){document.querySelectorAll(".drop-before,.drop-end").forEach(c=>c.classList.remove("drop-before","drop-end"));}
function markDrop(list,y){
  clearDropMarks();
  const id=dropBefore(list,y);
  if(id){const c=list.querySelector('.card[data-id="'+CSS.escape(id)+'"]'); if(c) c.classList.add("drop-before");}
  else{const open=list.querySelectorAll(".card:not(.dragging):not(.done)"); if(open.length) open[open.length-1].classList.add("drop-end");}
}
function toggle(set,id){set.has(id)?set.delete(id):set.add(id);}
function focusLater(id){requestAnimationFrame(()=>{const el=document.getElementById(id);if(el){el.focus();el.scrollIntoView({block:"nearest"});}});}

function renderComposer(){
  const off=!connected||!canWrite;
  ["#c-text","#c-to","#c-due","#c-sec","#c-send"].forEach(s=>$(s).disabled=off);
  $("#fab").hidden=off;
  document.querySelectorAll(".composer .seg button").forEach(b=>{b.disabled=off;b.setAttribute("aria-pressed",String(b.dataset.kind===kind));});
  $("#c-text").placeholder=off?(connected?"Masz podgląd bez prawa edycji":"Łączę z tablicą…"):(kind==="task"?"Nowe zadanie z odprawy…":"Notatka z odprawy…");
}
function renderAll(){renderView();renderMe();renderBoard();renderRotation();renderFilters();renderCols();renderComposer();}

/* feedback */
let toastTimer=null;
function toast(msg,pts){
  const el=$("#toast"); el.replaceChildren(...(pts&&!present&&!isGuest()?[h("span",{class:"pts"},pts+" ")]:[]),msg);
  el.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2600);
}
function banner(msg,info){const b=$("#banner");b.textContent=msg||"";b.hidden=!msg;b.classList.toggle("info",!!info);}
function confetti(){
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv=$("#confetti"), ctx=cv.getContext("2d"); if(!ctx) return;
  const dpr=window.devicePixelRatio||1; cv.width=innerWidth*dpr; cv.height=innerHeight*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
  const cs=getComputedStyle(document.documentElement);
  const cols=["--hivis","--p-paula","--p-kamil","--p-michal","--ok"].map(v=>cs.getPropertyValue(v).trim()||"#f0a21e");
  const W=innerWidth,H=innerHeight;
  const ps=Array.from({length:80},()=>({x:W/2+(Math.random()-.5)*80,y:H*.62,vx:(Math.random()-.5)*9,vy:-Math.random()*11-5,r:Math.random()*Math.PI,vr:(Math.random()-.5)*.4,w:5+Math.random()*5,h:8+Math.random()*6,c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0=performance.now();
  (function frame(t){
    const el=t-t0; ctx.clearRect(0,0,W,H);
    for(const p of ps){p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.globalAlpha=Math.max(0,1-el/1500);ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore();}
    if(el<1500) requestAnimationFrame(frame); else ctx.clearRect(0,0,W,H);
  })(t0);
}

/* writes — error codes are Firestore's */
async function write(fn){
  if(!db){toast("Brak połączenia z tablicą.");return false;}
  if(!canWrite){toast("Masz podgląd bez prawa edycji.");return false;}
  try{await fn();return true;}
  catch(e){
    const c=e&&e.code;
    if(c==="unavailable"||c==="deadline-exceeded"){
      await new Promise(r=>setTimeout(r,500+Math.random()*700));
      try{await fn();return true;}catch(e2){toast("Nie udało się zapisać. Spróbuj za chwilę.");return false;}
    }
    if(c==="permission-denied"||c==="unauthenticated"){
      canWrite=false; banner("Twoje konto nie ma prawa zapisu. Poproś Michała o dopisanie do zespołu."); renderAll(); return false;
    }
    if(c==="resource-exhausted"){toast("Limit zapisów wyczerpany. Spróbuj później.");return false;}
    toast("Nie udało się zapisać.");return false;
  }
}
function needMe(){ if(!me){ if(auth) toast("Twoje konto nie jest przypisane do nikogo z zespołu."); else openWho(); return true; } return false; }

async function addItem(){
  if(needMe()) return;
  const ta=$("#c-text"), text=ta.value.trim(); if(!text) return;
  if(!dueOk($("#c-due").value)){toast("Sprawdź termin: rok "+DUE_MIN.slice(0,4)+"–"+DUE_MAX.slice(0,4));$("#c-due").focus();return;}
  const prio=SEC[$("#c-sec").value]?$("#c-sec").value:"biezace";
  const now=Date.now(), due=$("#c-due").value||null, dueCounts=kind==="task"&&!!due;
  const doc={kind,text:text.slice(0,600),by:me,firm:F[$("#c-to").value]?$("#c-to").value:null,due,dueBy:due?me:null,dueAt:due?now:null,prio,done:false,doneBy:null,doneAt:null,createdAt:now};
  const ref=db.collection("tasks").doc();
  ta.value=""; $("#c-due").value=""; $("#c-to").value=DEFAULT_FIRM;
  if(!visible({...doc,id:ref.id})){who="all";save("person","all");q="";$("#q").value="";renderFilters();}
  const ok=await write(()=>ref.set(doc));
  if(ok){closeCompose();mobTab=prio;renderTabs();}
  if(ok) toast(T[me].name+" · "+(kind==="task"?"dodane do: ":"notatka w: ")+SEC[prio].label,myPts(PTS.add,dueCounts?PTS.due:0));
  else ta.value=text;
}
async function setText(t,val){
  if(needMe()||busy.has(t.id)) return;
  if(isGuest()&&t.by!==me) return;
  const text=(val||"").trim().slice(0,600);
  if(!text){toast("Treść nie może być pusta.");return;}
  if(text===t.text){openEdit.delete(t.id);delete editDrafts[t.id];renderCols();return;}
  busy.add(t.id);
  const ok=await write(()=>db.doc("tasks/"+t.id).update({text,editedBy:me,editedAt:Date.now()}));
  busy.delete(t.id);
  if(ok){openEdit.delete(t.id);delete editDrafts[t.id];renderCols();toast("Zapisano zmianę treści");}
}
async function setFirm(t,f){
  if(isGuest()) return;
  if(needMe()||busy.has(t.id)) return;
  busy.add(t.id);
  const ok=await write(()=>db.doc("tasks/"+t.id).update({firm:f||null}));
  busy.delete(t.id);
  if(ok) toast(f?"Dla: "+F[f].name:"Bez firmy");
}
async function setPrio(t,p){
  if(isGuest()) return;
  if(needMe()||busy.has(t.id)||!SEC[p]) return;
  busy.add(t.id);
  const ok=await write(()=>db.doc("tasks/"+t.id).update({prio:p,pos:null}));
  busy.delete(t.id);
  if(ok) toast("Przeniesione do: "+SEC[p].label);
}
// put t into column sk right before the entry beforeId (null = at the end); renumbers that column's open entries
async function placeTask(t,sk,beforeId){
  if(isGuest()||needMe()||busy.has(t.id)||!SEC[sk]) return false;
  if(isClosed(t)&&prioOf(t)===sk) return false;
  const list=tasks.filter(x=>x.id!==t.id&&!isClosed(x)&&prioOf(x)===sk).sort(cmp);
  let i=beforeId?list.findIndex(x=>x.id===beforeId):-1; if(i<0) i=list.length;
  list.splice(i,0,t);
  const moving=prioOf(t)!==sk, patches=[];
  list.forEach((x,k)=>{const pos=(k+1)*10; if(x.id===t.id&&moving) patches.push([x,{prio:sk,pos}]); else if(x.pos!==pos) patches.push([x,{pos}]);});
  if(!patches.length) return true;
  busy.add(t.id);
  const ok=await write(()=>Promise.all(patches.map(([x,patch])=>db.doc("tasks/"+x.id).update(patch))));
  busy.delete(t.id);
  if(ok&&moving) toast("Przeniesione do: "+SEC[sk].label);
  return ok;
}
// one step up/down among the entries currently shown in the column (respects the person/search filter)
function moveStep(t,dir){
  const sk=prioOf(t);
  const shown=tasks.filter(x=>!isClosed(x)&&prioOf(x)===sk&&visible(x)).sort(cmp);
  const i=shown.findIndex(x=>x.id===t.id), n=shown[i+dir];
  if(i<0||!n){toast(dir<0?"To już pierwszy wpis w kolumnie":"To już ostatni wpis w kolumnie");return;}
  if(dir<0) return placeTask(t,sk,n.id);
  const full=tasks.filter(x=>x.id!==t.id&&!isClosed(x)&&prioOf(x)===sk).sort(cmp);
  const j=full.findIndex(x=>x.id===n.id);
  return placeTask(t,sk,full[j+1]?full[j+1].id:null);
}
async function toggleDone(t){
  if(isGuest()) return;
  if(needMe()||busy.has(t.id)) return;
  busy.add(t.id);
  const nowDone=!t.done;
  const patch=nowDone?{done:true,doneBy:me,doneAt:Date.now()}:{done:false,doneBy:null,doneAt:null};
  const ok=await write(()=>db.doc("tasks/"+t.id).update(patch));
  busy.delete(t.id);
  if(!ok) return;
  if(nowDone){
    const bonus=t.due&&patch.doneAt<=endOfDay(t.due);
    toast(T[me].name+(bonus?" · zamknięte w terminie":" · zadanie zamknięte"),myPts(PTS.done,bonus?PTS.ontime:0));
    confetti();
  } else toast("Zadanie znów otwarte");
}
async function setDue(t,val){
  if(isGuest()) return;
  if(needMe()||busy.has(t.id)) return;
  if(!dueOk(val)){toast("Sprawdź datę: rok "+DUE_MIN.slice(0,4)+"–"+DUE_MAX.slice(0,4));focusLater("due-"+t.id);return;}
  busy.add(t.id);
  // the deadline point stays with whoever first set it; changing the date doesn't move it
  const first=!!val&&!t.due;
  const patch=!val?{due:null,dueBy:null,dueAt:null}:first?{due:val,dueBy:me,dueAt:Date.now()}:{due:val};
  const ok=await write(()=>db.doc("tasks/"+t.id).update(patch));
  busy.delete(t.id);
  if(ok){openDue.delete(t.id);renderCols();toast(val?("Termin: "+dueShort(val)):"Usunięto termin",first&&t.kind==="task"?myPts(PTS.due):null);}
}
async function addComment(t,val){
  if(needMe()) return;
  const text=(val||"").trim(); if(!text) return;
  const ref=db.collection("comments").doc();
  drafts[t.id]="";
  const ok=await write(()=>ref.set({taskId:t.id,text:text.slice(0,400),by:me,at:Date.now()}));
  if(ok){toast(T[me].name+" · komentarz",myPts(PTS.comment));focusLater("cm-"+t.id);} else drafts[t.id]=text;
}
async function removeComment(c){
  confirmDelC.delete(c.id);
  if(c.by!==me) return;
  const ok=await write(()=>db.doc("comments/"+c.id).delete());
  if(ok) toast(T[me].name+" · komentarz usunięty",isGuest()?null:myPts(PTS.comment).replace("+","−"));
}
async function removeItem(t){
  if(isGuest()) return;
  confirmDel.delete(t.id);
  const ok=await write(()=>db.doc("tasks/"+t.id).delete());
  if(!ok) return;
  openCards.delete(t.id);
  for(const c of comments.filter(c=>c.taskId===t.id)){ try{await db.doc("comments/"+c.id).delete();}catch(e){} }
  toast("Wpis usunięty");
}
async function logOdprawa(){
  if(isGuest()) return;
  if(needMe()) return;
  if(!confirmOdp){confirmOdp=true;renderRotation();clearTimeout(odpTimer);odpTimer=setTimeout(()=>{confirmOdp=false;renderRotation();},5000);return;}
  confirmOdp=false; clearTimeout(odpTimer);
  if(odprawaToday(me)){ // second click on "Zaliczona dziś" undoes today's odprawa
    const ids=odprawyToday(me).map(o=>o.id);
    const ok=await write(()=>Promise.all(ids.map(id=>db.doc("odprawy/"+id).delete())));
    renderRotation(); if(ok) toast(T[me].name+" · dzisiejsza odprawa cofnięta");
    return;
  }
  const ref=db.collection("odprawy").doc();
  const ok=await write(()=>ref.set({who:me,by:me,at:Date.now()}));
  if(!ok){renderRotation();return;}
  toast(T[me].name+" · odprawa zaliczona",myPts(odprawaPts(me)));
  confetti();
}

/* who overlay */
function openWho(){
  const box=$("#who-btns"); box.replaceChildren();
  const user=auth&&auth.currentUser;
  if(user){
    $("#who-t").textContent="Twoje konto";
    $("#who-p").textContent=me?("Zalogowano jako "+T[me].name+". Wpisy, zamknięte zadania i punkty są podpisane tym kontem.")
      :"To konto nie jest przypisane do nikogo z zespołu, więc masz tylko podgląd. Poproś Michała o dopisanie.";
    if(me) box.append(h("div",{class:"acct-who"},av(me,"lg"),T[me].name));
  } else {
    $("#who-t").textContent="Kim jesteś?";
    $("#who-p").textContent="Twoje wpisy, zamknięte zadania i punkty będą podpisane tym imieniem. Ta przeglądarka zapamięta wybór.";
    for(const p of TEAM) box.append(h("button",{type:"button","aria-pressed":String(me===p.id),onclick:()=>{me=p.id;save("who",p.id);$("#who").hidden=true;renderAll();}},av(p.id,"lg"),p.name));
  }
  box.classList.toggle("acct",!!user);
  $("#who-foot").hidden=!user;
  confirmReset=false; renderResetBtn();
  closePwForm(); $("#pw-btn").hidden=!user;
  $("#who-acct").textContent=user?user.email:"";
  $("#who").hidden=false;
  requestAnimationFrame(()=>{const b=$("#who .sheet").querySelector("button");if(b)b.focus();});
}
const canCloseWho=()=>!!(me||auth);
$("#who").addEventListener("keydown",e=>{if(e.key==="Escape"&&canCloseWho())$("#who").hidden=true;});
$("#who").addEventListener("click",e=>{if(e.target.id==="who"&&canCloseWho())$("#who").hidden=true;});
$("#me-btn").addEventListener("click",openWho);
$("#rot-btn").addEventListener("click",logOdprawa);
$("#logout-btn").addEventListener("click",()=>{$("#who").hidden=true;if(auth)auth.signOut();});
let confirmReset=false, resetTimer=null;
function closePwForm(){
  $("#pw-form").hidden=true; $("#pw-form").reset(); $("#pw-err").textContent="";
  $("#pw-btn").setAttribute("aria-expanded","false");
}
$("#pw-btn").addEventListener("click",()=>{
  if(!$("#pw-form").hidden){closePwForm();return;}
  $("#pw-form").hidden=false; $("#pw-btn").setAttribute("aria-expanded","true");
  $("#pw-user").value=auth&&auth.currentUser?auth.currentUser.email:"";
  $("#pw-cur").focus();
});
$("#pw-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const cur=$("#pw-cur").value, nw=$("#pw-new").value, err=$("#pw-err");
  if(nw!==$("#pw-new2").value){err.textContent="Nowe hasła się różnią.";return;}
  if(nw===cur){err.textContent="Nowe hasło musi być inne niż obecne.";return;}
  const btn=$("#pw-send"); btn.disabled=true; err.textContent="";
  try{
    await fbApi.changePassword(cur,nw);
    closePwForm(); $("#who").hidden=true; toast("Hasło zmienione");
  }catch(x){
    const c=x&&x.code||"";
    err.textContent=(c==="auth/wrong-password"||c==="auth/invalid-credential"||c==="auth/invalid-login-credentials")?"Obecne hasło jest nieprawidłowe."
      :c==="auth/weak-password"?"Nowe hasło jest za słabe."
      :c==="auth/too-many-requests"?"Za dużo prób. Odczekaj chwilę."
      :c==="auth/network-request-failed"?"Brak internetu."
      :"Nie udało się zmienić hasła.";
  }
  btn.disabled=false;
});
function renderResetBtn(){
  const b=$("#reset-btn"); b.hidden=!me||!connected||!canWrite||isGuest();
  b.textContent=confirmReset?"Na pewno? Kliknij jeszcze raz":"Wyzeruj moje punkty";
}
$("#reset-btn").addEventListener("click",async()=>{
  if(!me) return;
  if(!confirmReset){confirmReset=true;renderResetBtn();clearTimeout(resetTimer);resetTimer=setTimeout(()=>{confirmReset=false;renderResetBtn();},4000);return;}
  confirmReset=false; clearTimeout(resetTimer); renderResetBtn();
  const ok=await write(()=>db.doc("meta/points").set({[me]:Date.now()},{merge:true}));
  if(ok){$("#who").hidden=true;toast(T[me].name+" · punkty wyzerowane");}
});

/* weekly report — only for REPORT_FOR; inline styles so it pastes cleanly into Outlook */
const REPORT_FOR=["michal"];
const canReport=()=>!!me&&REPORT_FOR.includes(me);
const R_FIRM={atalian:["#b45309","#fff3e6"],amlux:["#2563a8","#eaf2fc"],impel:["#23784a","#e8f6ed"],urw:["#c8102e","#fdeaec"]};
let reportWeek="prev";
function reportRange(which){
  const start=new Date(weekStart());
  if(which==="prev"){const from=new Date(start);from.setDate(from.getDate()-7);return [from.getTime(),start.getTime()];}
  return [start.getTime(),Date.now()];
}
const dmy=ts=>new Date(ts).toLocaleDateString("pl-PL",{day:"2-digit",month:"2-digit",year:"numeric"});
const pname=id=>T[id]?T[id].name:"—";
// Outlook drops text colors and sizes on paste, so meaning is carried by cell backgrounds,
// bold and HTML width attributes (which it keeps), at a fixed e-mail width
const R_BAND="#e4ebe7", R_TINT={pilne:"#fbe3df",wazne:"#fdf0d5",biezace:"#e1f0f5"}, RW=760;
function buildReport(which){
  const [from,to]=reportRange(which), today=todayStr();
  const open=tasks.filter(isOpenTask).sort(cmp);
  const closed=tasks.filter(t=>t.kind==="task"&&t.done&&t.doneAt>=from&&t.doneAt<to).sort((a,b)=>a.doneAt-b.doneAt);
  const odp=odprawy.filter(o=>o.at>=from&&o.at<to&&T[o.who]);
  const late=open.filter(t=>t.due&&t.due<today).length;
  const ontime=closed.filter(t=>t.due&&t.doneAt<=endOfDay(t.due)).length;
  const firmOf=t=>F[t.firm]?t.firm:null;
  const tbl=rows=>h("table",{width:String(RW),cellpadding:"6",cellspacing:"0",border:"0",
    style:`width:${RW}px;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#1b2624`},h("tbody",null,rows));
  const cell=(content,o={})=>h(o.th?"th":"td",{
    width:o.w?String(Math.round(RW*o.w/100)):null,bgcolor:o.bg||null,align:o.right?"right":"left",valign:"top",colspan:o.span?String(o.span):null,
    style:"padding:6px 8px;border-bottom:1px solid #dfe5e2;vertical-align:top;text-align:"+(o.right?"right":"left")+";"
      +(o.bg?"background:"+o.bg+";":"")+(o.bold||o.th?"font-weight:bold;":"")+(o.color?"color:"+o.color+";":"")
      +(o.th?"font-size:12px;color:#5f6f6b;":"")+(o.size?"font-size:"+o.size+";":"")},content);
  const head=cols=>h("tr",null,cols.map(([x,w,n])=>cell(x,{th:1,w,right:n,bg:"#f1f4f2"})));
  const band=(text,bg,span,size)=>h("tr",null,cell(text,{bg,bold:1,span,size}));
  const gap=()=>h("p",{style:"margin:0;font-size:10px;line-height:10px"}," ");
  const muted=x=>cell(x,{color:"#5f6f6b"});
  const firmTd=f=>f?cell(F[f].name,{bg:R_FIRM[f][1],color:R_FIRM[f][0],bold:1}):muted("—");
  const dueTd=t=>!t.due?muted("—")
    :t.due<today?cell(dmy(t.due+"T12:00")+" · po terminie",{bg:"#fbe3df",color:"#c3412f",bold:1})
    :t.due===today?cell("dziś",{bg:"#fdecc8",bold:1}):cell(dmy(t.due+"T12:00"));
  const box=h("div",{style:"font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#1b2624"});
  box.append(tbl([
    band("Tablica odpraw — raport tygodniowy",R_BAND,1,"18px"),
    h("tr",null,muted((which==="prev"?"Poprzedni tydzień: ":"Ten tydzień: ")+dmy(from)+" – "+dmy(to-1)+" · wygenerowano "+dmy(Date.now()))),
  ]),gap());
  const sumRow=(label,val,bg)=>h("tr",null,cell(label,{w:70}),cell(val,{w:30,right:1,bold:1,bg}));
  box.append(tbl([
    band("Podsumowanie",R_BAND,2),
    sumRow("Otwarte zadania",String(open.length)),
    sumRow("…w tym po terminie",String(late),late?"#fbe3df":null),
    sumRow("Zamknięte w tym okresie",String(closed.length)),
    sumRow("…w tym w terminie",String(ontime)),
    sumRow("Odprawy",String(odp.length)+(odp.length?"  ("+SCORED.map(p=>p.name+" "+odp.filter(o=>o.who===p.id).length).join(", ")+")":"")),
  ]),gap());
  const firms=[...FIRMS.map(f=>f.id),null].filter(f=>open.concat(closed).some(t=>firmOf(t)===f));
  if(firms.length) box.append(tbl([
    band("Według firm",R_BAND,4),
    head([["Firma",40],["Otwarte",20,1],["Po terminie",20,1],["Zamknięte",20,1]]),
    ...firms.map(f=>{
      const o=open.filter(t=>firmOf(t)===f), c=closed.filter(t=>firmOf(t)===f), l=o.filter(t=>t.due&&t.due<today).length;
      return h("tr",null,f?firmTd(f):cell("Bez firmy"),cell(String(o.length),{right:1,bold:1}),cell(String(l),{right:1,bold:1,bg:l?"#fbe3df":null}),cell(String(c.length),{right:1,bold:1}));
    }),
  ]),gap());
  // open tasks: one table for all columns, so the widths line up between Pilne/Ważne/Bieżące
  const openRows=[band("Otwarte zadania ("+open.length+")",R_BAND,4)];
  if(!open.length) openRows.push(h("tr",null,muted("Brak otwartych zadań.")));
  for(const sct of SECTIONS){
    const list=open.filter(t=>prioOf(t)===sct.k); if(!list.length) continue;
    openRows.push(band(sct.label+" ("+list.length+")",R_TINT[sct.k],4),
      head([["Zadanie",52],["Firma",13],["Termin",22],["Dodał(a)",13]]),
      ...list.map(t=>h("tr",null,cell(t.text),firmTd(firmOf(t)),dueTd(t),cell(pname(t.by)))));
  }
  box.append(tbl(openRows),gap());
  const closedRows=[band("Zamknięte "+(which==="prev"?"w poprzednim tygodniu":"w tym tygodniu")+" ("+closed.length+")",R_BAND,5)];
  if(!closed.length) closedRows.push(h("tr",null,muted("Nic nie zostało zamknięte w tym okresie.")));
  else closedRows.push(head([["Zadanie",40],["Firma",13],["Zamknął(a)",13],["Kiedy",13],["Termin",21]]),
    ...closed.map(t=>h("tr",null,cell(t.text),firmTd(firmOf(t)),cell(pname(t.doneBy)),cell(dmy(t.doneAt)),
      !t.due?muted("—"):t.doneAt<=endOfDay(t.due)?cell("w terminie",{bg:"#e3f3e8",color:"#2c8a4f",bold:1})
        :cell("po terminie ("+dmy(t.due+"T12:00")+")",{bg:"#fbe3df",color:"#c3412f",bold:1}))));
  box.append(tbl(closedRows),gap());
  const url="https://tinyurl.com/tablica-odpraw"; // short link Michał set up for sharing
  box.append(h("p",{style:"margin:0;color:#5f6f6b"},"Tablica: ",h("a",{href:url,style:"color:#1f7a5a"},url)));
  return box;
}
function openReport(){
  if(!canReport()) return;
  $("#report-body").replaceChildren(buildReport(reportWeek));
  document.querySelectorAll("#report .seg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.w===reportWeek)));
  $("#report").hidden=false; $("#report-copy").focus();
}
async function copyReport(){
  const el=$("#report-body"), done=()=>toast("Skopiowano — wklej w mailu (Ctrl+V)");
  try{
    const html='<html><head><meta charset="utf-8"></head><body>'+el.innerHTML+'</body></html>';
    await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html"}),"text/plain":new Blob([el.innerText],{type:"text/plain"})})]);
    done();
  }catch(e){ // older browsers: copy the rendered selection instead
    const r=document.createRange(); r.selectNodeContents(el); const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r);
    const ok=document.execCommand("copy"); sel.removeAllRanges();
    ok?done():toast("Nie udało się skopiować. Zaznacz raport i skopiuj ręcznie.");
  }
}
$("#report-btn").addEventListener("click",openReport);
$("#report-close").addEventListener("click",()=>{$("#report").hidden=true;});
$("#report").addEventListener("keydown",e=>{if(e.key==="Escape")$("#report").hidden=true;});
$("#report").addEventListener("click",e=>{if(e.target.id==="report")$("#report").hidden=true;});
$("#report-copy").addEventListener("click",copyReport);
$("#report-print").addEventListener("click",()=>window.print());
document.querySelectorAll("#report .seg button").forEach(b=>b.addEventListener("click",()=>{reportWeek=b.dataset.w;openReport();}));

/* view mode */
/* phone: column tabs and the add-form sheet (both hidden by CSS on wider screens) */
let mobTab="pilne", autoTab=false;
function renderTabs(){
  // on opening, start at the first tab with open tasks: Pilne, else Ważne, else Bieżące
  if(!autoTab&&connected&&loaded.tasks){
    autoTab=true;
    mobTab=SECTIONS.map(s=>s.k).find(k=>$("#cnt-"+k)&&$("#cnt-"+k).textContent!=="0")||"pilne";
  }
  const box=$("#col-tabs"); box.replaceChildren();
  for(const s of SECTIONS){
    const n=$("#cnt-"+s.k)?$("#cnt-"+s.k).textContent:"0";
    box.append(h("button",{class:"col-tab"+(s.k==="pilne"&&n!=="0"?" hot":""),type:"button",role:"tab","aria-selected":String(s.k===mobTab),style:"--tone:"+s.tone,
      onclick:()=>{mobTab=s.k;renderTabs();}},s.label,h("b",null,n)));
    const col=$("#col-"+s.k); if(col) col.classList.toggle("active",s.k===mobTab);
  }
}
function openCompose(){
  if(needMe()) return;
  $("#c-sec").value=mobTab;
  document.body.classList.add("compose-open");
  setTimeout(()=>$("#c-text").focus(),60);
}
function closeCompose(){document.body.classList.remove("compose-open");}
$("#fab").addEventListener("click",openCompose);
$("#compose-bg").addEventListener("click",closeCompose);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("compose-open"))closeCompose();});

function renderView(){
  document.body.classList.toggle("present",present);
  const rb=$("#report-btn"); rb.hidden=!canReport(); rb.replaceChildren(ic("doc"),"Raport"); rb.title="Raport"; rb.setAttribute("aria-label","Raport");
  const b=$("#view-btn"); b.setAttribute("aria-pressed",String(present));
  b.replaceChildren(ic("eye"),present?"Pokaż punkty":"Tylko zadania");
  b.title=present?"Wróć do pełnego widoku z punktami":"Schowaj punkty i odprawy, np. żeby pokazać zadania komuś spoza zespołu";
}
/* light/dark toggle: follows the system until clicked, then remembered in this browser */
function isDark(){const t=document.documentElement.getAttribute("data-theme");if(t)return t==="dark";return !!(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches);}
function renderTheme(){
  const b=$("#theme-btn"), dark=isDark(), label=dark?"Włącz tryb jasny":"Włącz tryb ciemny";
  b.replaceChildren(ic(dark?"sun":"moon")); b.title=label; b.setAttribute("aria-label",label);
}
$("#theme-btn").addEventListener("click",()=>{const t=isDark()?"light":"dark";document.documentElement.setAttribute("data-theme",t);save("theme",t);renderTheme();});
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",renderTheme);}catch(e){}
renderTheme();
$("#view-btn").addEventListener("click",()=>{present=!present;save("present",present?"1":"0");if(present){showDetails=false;renderBoard();}renderView();});

/* composer + filters */
$("#composer").addEventListener("submit",e=>{e.preventDefault();addItem();});
$("#c-sec").addEventListener("change",e=>save("sec",e.target.value));
document.querySelectorAll(".composer .seg button").forEach(b=>b.addEventListener("click",()=>{kind=b.dataset.kind;renderComposer();$("#c-text").focus();}));
$("#done-btn").addEventListener("click",()=>{showDone=!showDone;save("showDone",showDone?"1":"0");renderFilters();renderCols();});
let qTimer=null;
$("#q").addEventListener("input",e=>{clearTimeout(qTimer);qTimer=setTimeout(()=>{q=e.target.value.trim().toLowerCase();renderCols();},120);});

/* connection */
function start(store){
  stop();
  db=store; connected=true; canWrite=true;
  renderAll();
  const onErr=e=>{
    if(e&&e.code==="permission-denied"){connected=false;offlineMsg="Twoje konto nie ma dostępu do tablicy.";banner("Brak dostępu. Poproś Michała o dopisanie Twojego e-maila do zespołu.");}
    else toast("Połączenie z tablicą przerwane. Odśwież stronę.");
    renderAll();
  };
  unsubs=[
    db.collection("tasks").orderBy("createdAt").onSnapshot(s=>{tasks=s.docs.map(d=>Object.assign({id:d.id},d.data()));loaded.tasks=true;renderBoard();renderFilters();renderCols();},onErr),
    db.collection("comments").orderBy("at").onSnapshot(s=>{comments=s.docs.map(d=>Object.assign({id:d.id},d.data()));loaded.comments=true;renderBoard();renderCols();},onErr),
    db.collection("odprawy").orderBy("at").onSnapshot(s=>{odprawy=s.docs.map(d=>Object.assign({id:d.id},d.data()));loaded.odprawy=true;renderBoard();renderRotation();},onErr),
    db.doc("meta/points").onSnapshot(s=>{resets=(s.exists&&s.data())||{};loaded.points=true;renderBoard();renderRotation();},onErr),
  ];
}
function stop(){
  unsubs.forEach(u=>{try{u()}catch(e){}}); unsubs=[];
  db=null; connected=false;
  tasks=[]; comments=[]; odprawy=[]; resets={}; loaded.tasks=loaded.comments=loaded.odprawy=loaded.points=false;
}

async function sha256(text){
  const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function showLogin(){
  $("#login").hidden=false; $("#l-err").textContent="";
  requestAnimationFrame(()=>$("#l-email").focus());
}
$("#login-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const btn=$("#l-send"); btn.disabled=true; $("#l-err").textContent="";
  try{ await auth.signInWithEmailAndPassword($("#l-email").value.trim(),$("#l-pass").value); $("#l-pass").value=""; }
  catch(err){
    const c=err&&err.code||"";
    $("#l-err").textContent=c==="auth/too-many-requests"?"Za dużo prób. Odczekaj chwilę."
      :c==="auth/network-request-failed"?"Brak internetu."
      :"Zły e-mail lub hasło.";
  }
  btn.disabled=false;
});

/* boot */
buildCols();
renderAll();

(async()=>{
  const booted=()=>document.body.classList.remove("booting");
  setTimeout(booted,10000); // never leave someone stuck on the loading screen
  if(!CFG.firebase){
    booted();
    banner("Tryb demo: dane zapisują się tylko w tej przeglądarce. Wspólna tablica dla zespołu — patrz README.",true);
    start(OdprawyStore.local());
    if(!me) openWho();
    return;
  }
  let fb;
  try{ fb=await OdprawyStore.firebase(CFG.firebase); }
  catch(e){ booted(); offlineMsg="Nie udało się połączyć z serwerem tablicy."; banner("Nie załadowano Firebase. Sprawdź internet i odśwież stronę."); renderCols(); return; }
  auth=fb.auth; fbApi=fb;
  auth.onAuthStateChanged(async user=>{
    booted();
    if(!user){ stop(); me=null; $("#who").hidden=true; offlineMsg="Zaloguj się, żeby zobaczyć tablicę."; banner(""); renderAll(); showLogin(); return; }
    $("#login").hidden=true;
    const email=String(user.email||"").toLowerCase();
    // config.emails keys are SHA-256 of the lowercase e-mail, so the public repo holds no addresses
    const hash=await sha256(email);
    const mapped=Object.entries(CFG.emails||{}).find(([k])=>k.toLowerCase()===hash||k.toLowerCase()===email);
    me=mapped&&T[mapped[1]]?mapped[1]:null;
    start(fb.db);
    if(!me){ canWrite=false; banner("Konto "+email+" nie jest przypisane do nikogo z zespołu — masz tylko podgląd. Poproś Michała o dopisanie."); renderAll(); }
  });
})();
})();
