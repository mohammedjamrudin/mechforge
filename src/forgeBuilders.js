const { escapeHtml, safeJsonForScript } = require('./security');

function extractTitle(prompt) {
  const cleaned = String(prompt || 'MechForge App')
    .replace(/^(build|create|make|design|generate|for me|a|an|the)\s+/gi, '')
    .trim();
  const short = (cleaned || String(prompt || 'MechForge App')).slice(0, 60);
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function detectDarkTheme(prompt) {
  return /\b(dark|night|cyber|neon|noir|midnight|black|obsidian)\b/i.test(prompt);
}

function detectWebsiteAppType(prompt) {
  const p = String(prompt || '').toLowerCase();
  if (/\b(calc|calculator|math|convert|converter|bmi|loan|mortgage|tip)\b/.test(p)) return 'calculator';
  if (/\b(todo|to-do|task|kanban|checklist|planner|habit)\b/.test(p)) return 'todo';
  if (/\b(timer|pomodoro|stopwatch|clock|countdown|focus)\b/.test(p)) return 'timer';
  if (/\b(dashboard|finance|budget|expense|tracker|analytics|revenue|sales|pnl)\b/.test(p)) return 'dashboard';
  if (/\b(store|shop|ecommerce|e-commerce|cart|marketplace|product)\b/.test(p)) return 'store';
  if (/\b(note|notes|journal|wiki|diary|memo)\b/.test(p)) return 'notes';
  if (/\b(quiz|trivia|flashcard|test|exam)\b/.test(p)) return 'quiz';
  return 'landing';
}

function detectGameType(prompt) {
  const p = String(prompt || '').toLowerCase();
  if (/\b(snake|worm)\b/.test(p)) return 'snake';
  if (/\b(tic|tac|toe|xo|nought)\b/.test(p)) return 'tictactoe';
  if (/\b(memory|match|pairs|cards)\b/.test(p)) return 'memory';
  return 'paddle';
}

function themeVars(dark) {
  return dark
    ? `--bg:#0f172a;--card:#1e293b;--border:#334155;--text:#f8fafc;--muted:#94a3b8;--accent:#10b981;--accent-text:#052e16;--soft:#0b1220;`
    : `--bg:#faf9f6;--card:#ffffff;--border:#e7e5e4;--text:#18181b;--muted:#71717a;--accent:#2f5d50;--accent-text:#ffffff;--soft:#f4f4f5;`;
}

function pageShell(title, dark, extraCss, bodyHtml, scriptJs) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  :root { ${themeVars(dark)} font-family: system-ui, -apple-system, sans-serif; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); min-height: 100vh; padding: 20px; line-height: 1.5; }
  .wrap { max-width: 900px; margin: 0 auto; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 20px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
  .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .between { justify-content: space-between; }
  .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: var(--soft); border: 1px solid var(--border); color: var(--accent); }
  h1 { margin: 8px 0 4px; font-size: 26px; letter-spacing: -0.02em; }
  .muted { color: var(--muted); font-size: 13.5px; margin: 0; }
  button { font-family: inherit; cursor: pointer; border-radius: 10px; border: 1px solid var(--border); padding: 9px 14px; font-size: 13.5px; font-weight: 600; background: var(--card); color: var(--text); }
  button.primary { background: var(--accent); color: var(--accent-text); border-color: transparent; }
  button:hover { opacity: 0.92; }
  input, select, textarea { font-family: inherit; border: 1px solid var(--border); border-radius: 10px; padding: 9px 12px; background: var(--soft); color: var(--text); font-size: 14px; }
  ${extraCss}
</style>
</head>
<body>
  <div class="wrap">${bodyHtml}</div>
  <script>${scriptJs}</script>
</body>
</html>`;
}

function buildCalculatorApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.calc{max-width:340px;margin:20px auto;}
     .display{background:var(--soft);border:1px solid var(--border);border-radius:12px;padding:16px;text-align:right;margin-bottom:14px;}
     .expr{font-size:12px;color:var(--muted);min-height:18px;}
     .val{font-size:32px;font-weight:700;overflow:hidden;text-overflow:ellipsis;}
     .keys{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;}
     .keys button{padding:14px;font-size:16px;}
     .keys .span2{grid-column:span 2;}
     .hist{margin-top:16px;border-top:1px solid var(--border);padding-top:10px;font-size:12.5px;color:var(--muted);max-height:120px;overflow:auto;}`,
    `<div class="card calc">
      <div class="row between"><span class="badge">${escapeHtml(option || 'Fast')} · Calculator</span><button id="themeBtn" type="button">Theme</button></div>
      <h1 style="font-size:20px;">${escapeHtml(title)}</h1>
      <div class="display"><div class="expr" id="expr"></div><div class="val" id="val">0</div></div>
      <div class="keys" id="keys"></div>
      <div class="hist" id="hist"><strong>History</strong><div id="histList">No calculations yet.</div></div>
    </div>`,
    `const keys=[['C','op'],['⌫','op'],['%','op'],['÷','op'],['7','n'],['8','n'],['9','n'],['×','op'],['4','n'],['5','n'],['6','n'],['-','op'],['1','n'],['2','n'],['3','n'],['+','op'],['0','n span2'],['.','n'],['=','primary']];
    let cur='0',prev=null,op=null,fresh=false,hist=[];
    const valEl=document.getElementById('val'),exprEl=document.getElementById('expr'),hl=document.getElementById('histList');
    function draw(){valEl.textContent=cur;exprEl.textContent=prev!==null&&op?prev+' '+op:'';}
    function addHist(s){hist.unshift(s);hist=hist.slice(0,8);hl.textContent='';hist.forEach(x=>{const d=document.createElement('div');d.textContent=x;hl.appendChild(d);});}
    function calc(a,b,o){if(o==='+')return a+b;if(o==='-')return a-b;if(o==='×')return a*b;if(o==='÷')return b===0?NaN:a/b;return b;}
    function press(k){
      if(k==='C'){cur='0';prev=null;op=null;fresh=false;}
      else if(k==='⌫'){cur=cur.length>1?cur.slice(0,-1):'0';}
      else if(k==='%'){cur=String(Number(cur)/100);}
      else if(['+','-','×','÷'].includes(k)){
        if(prev!==null&&op&&!fresh){const r=calc(Number(prev),Number(cur),op);cur=Number.isFinite(r)?String(+r.toFixed(8)):'Error';}
        prev=cur;op=k;fresh=true;
      } else if(k==='='){
        if(prev!==null&&op){const r=calc(Number(prev),Number(cur),op);const out=Number.isFinite(r)?String(+r.toFixed(8)):'Error';addHist(prev+' '+op+' '+cur+' = '+out);cur=out;prev=null;op=null;fresh=true;}
      } else {
        if(fresh||cur==='0'||cur==='Error'){cur=k==='.'?'0.':k;fresh=false;}
        else if(k!=='.'||!cur.includes('.')){cur+=k;}
      }
      draw();
    }
    const kw=document.getElementById('keys');
    keys.forEach(([label,cls])=>{const b=document.createElement('button');b.textContent=label;if(cls.includes('primary'))b.className='primary';if(cls.includes('span2'))b.className='span2';b.addEventListener('click',()=>press(label));kw.appendChild(b);});
    document.getElementById('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('alt');document.documentElement.style.setProperty('--bg',document.body.classList.contains('alt')?'#0f172a':'#faf9f6');document.documentElement.style.setProperty('--card',document.body.classList.contains('alt')?'#1e293b':'#ffffff');document.documentElement.style.setProperty('--text',document.body.classList.contains('alt')?'#f8fafc':'#18181b');document.documentElement.style.setProperty('--soft',document.body.classList.contains('alt')?'#0b1220':'#f4f4f5');});
    addEventListener('keydown',e=>{const m={'*':'×','/':'÷','Enter':'=','Backspace':'⌫','Escape':'C'};const k=m[e.key]||e.key;if('0123456789.+-×÷=%C⌫'.includes(k))press(k);});`
  );
}

function buildTodoApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.item{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:12px;margin-top:8px;background:var(--soft);}
     .item.done span{text-decoration:line-through;color:var(--muted);}
     .item span{flex:1;}
     .filters button.active{background:var(--accent);color:var(--accent-text);border-color:transparent;}`,
    `<div class="card">
      <div class="row between"><span class="badge">${escapeHtml(option || 'Fast')} · Task Manager</span><span class="muted" id="stats">0 tasks</span></div>
      <h1>${escapeHtml(title)}</h1>
      <p class="muted" style="margin-bottom:14px;">${escapeHtml(prompt)}</p>
      <form id="f" class="row"><input id="inp" style="flex:1;min-width:180px;" placeholder="Add a new task..." required /><button class="primary" type="submit">Add Task</button></form>
      <div class="row filters" style="margin-top:14px;">
        <button type="button" data-flt="all" class="active">All</button>
        <button type="button" data-flt="active">Active</button>
        <button type="button" data-flt="done">Done</button>
        <button type="button" id="clearDone" style="margin-left:auto;">Clear Completed</button>
      </div>
      <div id="list" style="margin-top:10px;"></div>
    </div>`,
    `let items=[{id:1,text:'Define core project goals',done:true},{id:2,text:'Review first MechForge prototype',done:false},{id:3,text:'Ship and share with team',done:false}];
    let flt='all',nextId=4;
    const listEl=document.getElementById('list'),stats=document.getElementById('stats');
    function render(){
      const shown=items.filter(i=>flt==='all'||(flt==='active'&&!i.done)||(flt==='done'&&i.done));
      listEl.textContent='';
      if(!shown.length){const p=document.createElement('p');p.className='muted';p.textContent='No tasks in this view.';listEl.appendChild(p);}
      shown.forEach(it=>{
        const row=document.createElement('div');row.className='item'+(it.done?' done':'');
        const cb=document.createElement('input');cb.type='checkbox';cb.checked=it.done;cb.addEventListener('change',()=>{it.done=cb.checked;render();});
        const sp=document.createElement('span');sp.textContent=it.text;
        const del=document.createElement('button');del.type='button';del.textContent='Delete';del.addEventListener('click',()=>{items=items.filter(x=>x.id!==it.id);render();});
        row.append(cb,sp,del);listEl.appendChild(row);
      });
      const rem=items.filter(i=>!i.done).length;
      stats.textContent=rem+' active / '+items.length+' total';
    }
    document.getElementById('f').addEventListener('submit',e=>{e.preventDefault();const v=document.getElementById('inp').value.trim();if(!v)return;items.unshift({id:nextId++,text:v,done:false});document.getElementById('inp').value='';render();});
    document.querySelectorAll('[data-flt]').forEach(b=>b.addEventListener('click',()=>{flt=b.dataset.flt;document.querySelectorAll('[data-flt]').forEach(x=>x.classList.remove('active'));b.classList.add('active');render();}));
    document.getElementById('clearDone').addEventListener('click',()=>{items=items.filter(i=>!i.done);render();});
    render();`
  );
}

function buildTimerApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.timer-box{max-width:420px;margin:20px auto;text-align:center;}
     .clock{font-size:64px;font-weight:700;letter-spacing:0.04em;margin:16px 0;}
     .bar{height:8px;background:var(--soft);border-radius:999px;overflow:hidden;margin:14px 0;}
     .fill{height:100%;background:var(--accent);width:100%;transition:width 0.3s;}`,
    `<div class="card timer-box">
      <span class="badge">${escapeHtml(option || 'Fast')} · Focus Timer</span>
      <h1>${escapeHtml(title)}</h1>
      <div class="row" style="justify-content:center;margin-top:10px;">
        <button type="button" data-min="25" class="primary">Focus 25m</button>
        <button type="button" data-min="5">Break 5m</button>
        <button type="button" data-min="1">Quick 1m</button>
      </div>
      <div class="clock" id="clock">25:00</div>
      <div class="bar"><div class="fill" id="fill"></div></div>
      <div class="row" style="justify-content:center;">
        <button type="button" class="primary" id="startBtn">Start</button>
        <button type="button" id="resetBtn">Reset</button>
      </div>
      <p class="muted" style="margin-top:14px;">Completed sessions: <strong id="sessions">0</strong></p>
    </div>`,
    `let total=25*60,left=total,iv=null,sessions=0;
    const cl=document.getElementById('clock'),fl=document.getElementById('fill'),sb=document.getElementById('startBtn'),ss=document.getElementById('sessions');
    function draw(){const m=String(Math.floor(left/60)).padStart(2,'0'),s=String(left%60).padStart(2,'0');cl.textContent=m+':'+s;fl.style.width=(left/total*100)+'%';}
    sb.addEventListener('click',()=>{
      if(iv){clearInterval(iv);iv=null;sb.textContent='Start';return;}
      sb.textContent='Pause';
      iv=setInterval(()=>{if(left>0){left--;draw();}else{clearInterval(iv);iv=null;sb.textContent='Start';sessions++;ss.textContent=String(sessions);}},1000);
    });
    document.getElementById('resetBtn').addEventListener('click',()=>{clearInterval(iv);iv=null;sb.textContent='Start';left=total;draw();});
    document.querySelectorAll('[data-min]').forEach(b=>b.addEventListener('click',()=>{clearInterval(iv);iv=null;sb.textContent='Start';total=Number(b.dataset.min)*60;left=total;draw();}));
    draw();`
  );
}

function buildDashboardApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:16px 0;}
     .kpi{background:var(--soft);border:1px solid var(--border);border-radius:12px;padding:14px;}
     .kpi .num{font-size:24px;font-weight:700;margin-top:4px;}
     table{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:12px;}
     th,td{padding:10px;border-bottom:1px solid var(--border);text-align:left;}
     .bars{display:flex;align-items:flex-end;gap:10px;height:120px;margin:16px 0;padding:10px;background:var(--soft);border-radius:12px;}
     .bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;}
     .bar-rect{width:100%;max-width:44px;background:var(--accent);border-radius:6px 6px 0 0;}`,
    `<div class="card">
      <div class="row between"><span class="badge">${escapeHtml(option || 'Pro')} · Interactive Dashboard</span><span class="muted">Live state</span></div>
      <h1>${escapeHtml(title)}</h1>
      <p class="muted">${escapeHtml(prompt)}</p>
      <div class="kpis">
        <div class="kpi"><div class="muted">Total Income</div><div class="num" id="kIn">$0</div></div>
        <div class="kpi"><div class="muted">Total Expenses</div><div class="num" id="kOut">$0</div></div>
        <div class="kpi"><div class="muted">Net Balance</div><div class="num" id="kNet">$0</div></div>
      </div>
      <div class="bars" id="bars"></div>
      <form id="f" class="row">
        <input id="label" placeholder="Description" required style="flex:1;min-width:140px;" />
        <input id="amt" type="number" step="0.01" placeholder="Amount" required style="width:110px;" />
        <select id="kind"><option value="income">Income</option><option value="expense">Expense</option></select>
        <button class="primary" type="submit">Add Entry</button>
      </form>
      <table><thead><tr><th>Item</th><th>Type</th><th>Amount</th><th></th></tr></thead><tbody id="tb"></tbody></table>
    </div>`,
    `let entries=[{id:1,label:'Project Retainer',kind:'income',amt:3200},{id:2,label:'Cloud Hosting',kind:'expense',amt:240},{id:3,label:'Software Tools',kind:'expense',amt:180},{id:4,label:'Design Sprint',kind:'income',amt:1450}];
    let nid=5;
    function render(){
      const inc=entries.filter(e=>e.kind==='income').reduce((a,b)=>a+b.amt,0);
      const exp=entries.filter(e=>e.kind==='expense').reduce((a,b)=>a+b.amt,0);
      document.getElementById('kIn').textContent='$'+inc.toFixed(0);
      document.getElementById('kOut').textContent='$'+exp.toFixed(0);
      document.getElementById('kNet').textContent='$'+(inc-exp).toFixed(0);
      const max=Math.max(1,...entries.map(e=>e.amt));
      const bw=document.getElementById('bars');bw.textContent='';
      entries.slice(0,6).forEach(e=>{const col=document.createElement('div');col.className='bar-col';const r=document.createElement('div');r.className='bar-rect';r.style.height=Math.max(8,Math.round(e.amt/max*84))+'px';r.style.opacity=e.kind==='income'?'1':'0.45';const l=document.createElement('small');l.textContent=e.label.slice(0,8);col.append(r,l);bw.appendChild(col);});
      const tb=document.getElementById('tb');tb.textContent='';
      entries.forEach(e=>{const tr=document.createElement('tr');[e.label,e.kind,'$'+e.amt.toFixed(2)].forEach(t=>{const td=document.createElement('td');td.textContent=t;tr.appendChild(td);});const td=document.createElement('td');const b=document.createElement('button');b.type='button';b.textContent='Remove';b.addEventListener('click',()=>{entries=entries.filter(x=>x.id!==e.id);render();});td.appendChild(b);tr.appendChild(td);tb.appendChild(tr);});
    }
    document.getElementById('f').addEventListener('submit',e=>{e.preventDefault();const label=document.getElementById('label').value.trim();const amt=Math.abs(Number(document.getElementById('amt').value));const kind=document.getElementById('kind').value;if(!label||!Number.isFinite(amt))return;entries.unshift({id:nid++,label,kind,amt});e.target.reset();render();});
    render();`
  );
}

function buildStoreApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:16px;}
     .prod{border:1px solid var(--border);border-radius:14px;padding:14px;background:var(--soft);display:flex;flex-direction:column;gap:8px;}
     .cart{margin-top:18px;border-top:1px solid var(--border);padding-top:14px;}`,
    `<div class="card">
      <div class="row between"><span class="badge">${escapeHtml(option || 'Pro')} · Storefront</span><strong id="cartBadge">Cart: 0 ($0)</strong></div>
      <h1>${escapeHtml(title)}</h1>
      <p class="muted">${escapeHtml(prompt)}</p>
      <div class="grid" id="grid"></div>
      <div class="cart">
        <div class="row between"><strong>Your Cart</strong><button class="primary" id="checkoutBtn" type="button">Checkout</button></div>
        <div id="cartList" class="muted" style="margin-top:8px;">Cart is empty.</div>
      </div>
    </div>`,
    `const prods=[{id:1,name:'Core Starter Kit',price:49},{id:2,name:'Pro Studio Pack',price:99},{id:3,name:'Enterprise Module',price:189},{id:4,name:'Creator Add-on',price:29}];
    let cart=[];
    const grid=document.getElementById('grid'),cl=document.getElementById('cartList'),cb=document.getElementById('cartBadge');
    function render(){
      const tot=cart.reduce((a,b)=>a+b.price,0);
      cb.textContent='Cart: '+cart.length+' ($'+tot+')';
      cl.textContent='';
      if(!cart.length){cl.textContent='Cart is empty.';return;}
      cart.forEach((p,i)=>{const d=document.createElement('div');d.className='row between';d.style.marginTop='6px';const s=document.createElement('span');s.textContent=p.name+' — $'+p.price;const b=document.createElement('button');b.type='button';b.textContent='Remove';b.addEventListener('click',()=>{cart.splice(i,1);render();});d.append(s,b);cl.appendChild(d);});
    }
    prods.forEach(p=>{const c=document.createElement('div');c.className='prod';const h=document.createElement('strong');h.textContent=p.name;const pr=document.createElement('div');pr.className='muted';pr.textContent='$'+p.price;const b=document.createElement('button');b.className='primary';b.textContent='Add to Cart';b.addEventListener('click',()=>{cart.push(p);render();});c.append(h,pr,b);grid.appendChild(c);});
    document.getElementById('checkoutBtn').addEventListener('click',()=>{if(!cart.length)return;const tot=cart.reduce((a,b)=>a+b.price,0);cart=[];render();cl.textContent='Order placed for $'+tot+'!';});
    render();`
  );
}

function buildNotesApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.layout{display:grid;grid-template-columns:220px 1fr;gap:14px;margin-top:14px;}
     @media(max-width:600px){.layout{grid-template-columns:1fr;}}
     .note-item{width:100%;text-align:left;margin-bottom:6px;}
     .note-item.active{background:var(--accent);color:var(--accent-text);border-color:transparent;}`,
    `<div class="card">
      <div class="row between"><span class="badge">${escapeHtml(option || 'Fast')} · Notes Workspace</span><button class="primary" id="addNote" type="button">+ New Note</button></div>
      <h1>${escapeHtml(title)}</h1>
      <div class="layout">
        <div><input id="q" placeholder="Search notes..." style="width:100%;margin-bottom:8px;" /><div id="side"></div></div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <input id="nt" placeholder="Note title" />
          <textarea id="nb" rows="9" placeholder="Write your note..."></textarea>
          <div class="row"><button class="primary" id="save" type="button">Save Note</button><button id="del" type="button">Delete</button><span class="muted" id="msg"></span></div>
        </div>
      </div>
    </div>`,
    `let notes=[{id:1,title:'Welcome Note',body:${safeJsonForScript(prompt)}},{id:2,title:'Quick Ideas',body:'• Add dark mode toggle\\n• Export to PDF\\n• Share prototype'}];
    let curId=1,nid=3;
    const side=document.getElementById('side'),nt=document.getElementById('nt'),nb=document.getElementById('nb'),q=document.getElementById('q'),msg=document.getElementById('msg');
    function load(id){curId=id;const n=notes.find(x=>x.id===id);nt.value=n?n.title:'';nb.value=n?n.body:'';render();}
    function render(){const f=q.value.trim().toLowerCase();side.textContent='';notes.filter(n=>!f||n.title.toLowerCase().includes(f)||n.body.toLowerCase().includes(f)).forEach(n=>{const b=document.createElement('button');b.type='button';b.className='note-item'+(n.id===curId?' active':'');b.textContent=n.title||'Untitled';b.addEventListener('click',()=>load(n.id));side.appendChild(b);});}
    document.getElementById('addNote').addEventListener('click',()=>{const n={id:nid++,title:'Untitled '+nid,body:''};notes.unshift(n);load(n.id);});
    document.getElementById('save').addEventListener('click',()=>{const n=notes.find(x=>x.id===curId);if(n){n.title=nt.value||'Untitled';n.body=nb.value;msg.textContent='Saved!';setTimeout(()=>msg.textContent='',1500);render();}});
    document.getElementById('del').addEventListener('click',()=>{notes=notes.filter(x=>x.id!==curId);load(notes[0]?.id||0);});
    q.addEventListener('input',render);load(1);`
  );
}

function buildQuizApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.opt{width:100%;text-align:left;margin-top:8px;padding:12px 14px;}`,
    `<div class="card" style="max-width:560px;margin:16px auto;">
      <div class="row between"><span class="badge">${escapeHtml(option || 'Fast')} · Interactive Quiz</span><span class="muted" id="prog">1 / 3</span></div>
      <h1>${escapeHtml(title)}</h1>
      <p class="muted" style="margin-bottom:14px;">${escapeHtml(prompt)}</p>
      <div id="stage"></div>
    </div>`,
    `const qs=[{q:'What is the safest way to render user text in HTML?',a:['Use textContent','Use innerHTML directly','Use eval()'],c:0},{q:'Which header prevents clickjacking?',a:['X-Frame-Options: DENY','Content-Type','Accept'],c:0},{q:'Which flag keeps session cookies hidden from JavaScript?',a:['HttpOnly','Public','Max-Age'],c:0}];
    let idx=0,score=0;
    const st=document.getElementById('stage'),pr=document.getElementById('prog');
    function draw(){
      st.textContent='';
      if(idx>=qs.length){pr.textContent='Done';const h=document.createElement('h2');h.textContent='Score: '+score+' / '+qs.length;const b=document.createElement('button');b.className='primary';b.textContent='Play Again';b.addEventListener('click',()=>{idx=0;score=0;draw();});st.append(h,b);return;}
      pr.textContent=(idx+1)+' / '+qs.length;
      const cur=qs[idx];const h=document.createElement('h3');h.textContent=cur.q;st.appendChild(h);
      cur.a.forEach((opt,i)=>{const b=document.createElement('button');b.className='opt';b.textContent=opt;b.addEventListener('click',()=>{if(i===cur.c)score++;idx++;draw();});st.appendChild(b);});
    }
    draw();`
  );
}

function buildLandingApp(title, dark, prompt, option) {
  return pageShell(
    title,
    dark,
    `.hero{padding:28px 0;text-align:center;}
     .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:18px 0;}
     .feature{background:var(--soft);border:1px solid var(--border);border-radius:14px;padding:16px;}
     .tabs button.active{background:var(--accent);color:var(--accent-text);border-color:transparent;}
     .faq-item{border-top:1px solid var(--border);padding:10px 0;}`,
    `<div class="card">
      <div class="row between"><strong>${escapeHtml(title)}</strong><div class="row"><button type="button" id="themeBtn">Toggle Theme</button><span class="badge">${escapeHtml(option || 'Fast')}</span></div></div>
      <div class="hero">
        <span class="badge">Built by MechForge</span>
        <h1 style="font-size:34px;">${escapeHtml(title)}</h1>
        <p class="muted" style="max-width:560px;margin:8px auto 16px;">${escapeHtml(prompt)}</p>
        <div class="row" style="justify-content:center;"><button type="button" class="primary" id="ctaBtn">Get Started</button><button type="button" id="demoBtn">Interactive Counter (0)</button></div>
      </div>
      <div class="row tabs" id="tabs"><button type="button" data-t="overview" class="active">Overview</button><button type="button" data-t="pricing">Pricing</button><button type="button" data-t="contact">Contact</button></div>
      <div id="tabBody" style="margin-top:14px;"></div>
    </div>`,
    `let clicks=0,yearly=false,isDark=${dark ? 'true' : 'false'};
    const tb=document.getElementById('tabBody');
    document.getElementById('demoBtn').addEventListener('click',e=>{clicks++;e.target.textContent='Interactive Counter ('+clicks+')';});
    document.getElementById('themeBtn').addEventListener('click',()=>{isDark=!isDark;const r=document.documentElement.style;r.setProperty('--bg',isDark?'#0f172a':'#faf9f6');r.setProperty('--card',isDark?'#1e293b':'#ffffff');r.setProperty('--border',isDark?'#334155':'#e7e5e4');r.setProperty('--text',isDark?'#f8fafc':'#18181b');r.setProperty('--soft',isDark?'#0b1220':'#f4f4f5');});
    function renderTab(t){
      document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('active',b.dataset.t===t));
      tb.textContent='';
      if(t==='overview'){
        const g=document.createElement('div');g.className='grid';
        [['Fast Setup','Ready to run locally with zero external dependencies.'],['Interactive UI','Every button, tab, and form works immediately.'],['Safe & Sandboxed','Runs isolated with strict CSP and XSS escaping.']].forEach(([h,d])=>{const f=document.createElement('div');f.className='feature';const st=document.createElement('strong');st.textContent=h;const p=document.createElement('p');p.className='muted';p.textContent=d;f.append(st,p);g.appendChild(f);});
        tb.appendChild(g);
      } else if(t==='pricing'){
        const tg=document.createElement('button');tg.textContent=yearly?'Showing Yearly (Save 20%) — Switch to Monthly':'Showing Monthly — Switch to Yearly';tg.addEventListener('click',()=>{yearly=!yearly;renderTab('pricing');});
        const g=document.createElement('div');g.className='grid';
        [['Starter',yearly?'$0':'$0'],['Pro',yearly?'$15/mo':'$19/mo'],['Team',yearly?'$39/mo':'$49/mo']].forEach(([n,p])=>{const f=document.createElement('div');f.className='feature';const st=document.createElement('strong');st.textContent=n;const pr=document.createElement('div');pr.style.fontSize='24px';pr.style.fontWeight='700';pr.textContent=p;f.append(st,pr);g.appendChild(f);});
        tb.append(tg,g);
      } else {
        const f=document.createElement('form');f.className='row';
        const i1=document.createElement('input');i1.type='email';i1.required=true;i1.placeholder='you@example.com';i1.style.flex='1';
        const i2=document.createElement('input');i2.required=true;i2.placeholder='Your message';i2.style.flex='2';
        const b=document.createElement('button');b.className='primary';b.type='submit';b.textContent='Send Message';
        const msg=document.createElement('span');msg.className='muted';
        f.append(i1,i2,b,msg);
        f.addEventListener('submit',e=>{e.preventDefault();msg.textContent='Thanks! Message captured locally.';f.reset();});
        tb.appendChild(f);
      }
    }
    document.querySelectorAll('[data-t]').forEach(b=>b.addEventListener('click',()=>renderTab(b.dataset.t)));
    document.getElementById('ctaBtn').addEventListener('click',()=>renderTab('contact'));
    renderTab('overview');`
  );
}

function buildSmartWebsite(prompt, option) {
  const title = extractTitle(prompt);
  const dark = detectDarkTheme(prompt);
  const kind = detectWebsiteAppType(prompt);
  switch (kind) {
    case 'calculator': return buildCalculatorApp(title, dark, prompt, option);
    case 'todo': return buildTodoApp(title, dark, prompt, option);
    case 'timer': return buildTimerApp(title, dark, prompt, option);
    case 'dashboard': return buildDashboardApp(title, dark, prompt, option);
    case 'store': return buildStoreApp(title, dark, prompt, option);
    case 'notes': return buildNotesApp(title, dark, prompt, option);
    case 'quiz': return buildQuizApp(title, dark, prompt, option);
    default: return buildLandingApp(title, dark, prompt, option);
  }
}

function buildSmartGame(prompt) {
  const title = extractTitle(prompt);
  const type = detectGameType(prompt);
  if (type === 'snake') {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>body{margin:0;background:#0f172a;color:#f8fafc;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;gap:10px;}canvas{border:2px solid #10b981;border-radius:12px;background:#020617;}button{padding:7px 14px;border-radius:8px;border:0;background:#10b981;color:#052e16;font-weight:700;cursor:pointer;}</style></head><body><div><strong>${escapeHtml(title)}</strong> · Score: <span id="sc">0</span> · <button id="rs">Restart</button></div><canvas id="c" width="320" height="320"></canvas><small>Use Arrow Keys or WASD</small><script>const c=document.getElementById('c'),ctx=c.getContext('2d'),sc=document.getElementById('sc');const S=16,G=20;let snake,dir,food,score,iv;function spawn(){food={x:Math.floor(Math.random()*G),y:Math.floor(Math.random()*G)};}function reset(){snake=[{x:10,y:10}];dir={x:1,y:0};score=0;sc.textContent='0';spawn();clearInterval(iv);iv=setInterval(step,120);}function step(){const h={x:(snake[0].x+dir.x+G)%G,y:(snake[0].y+dir.y+G)%G};if(snake.some(s=>s.x===h.x&&s.y===h.y)){reset();return;}snake.unshift(h);if(h.x===food.x&&h.y===food.y){score++;sc.textContent=String(score);spawn();}else snake.pop();ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#f43f5e';ctx.fillRect(food.x*S,food.y*S,S-2,S-2);ctx.fillStyle='#10b981';snake.forEach(s=>ctx.fillRect(s.x*S,s.y*S,S-2,S-2));}addEventListener('keydown',e=>{const m={ArrowUp:{x:0,y:-1},w:{x:0,y:-1},ArrowDown:{x:0,y:1},s:{x:0,y:1},ArrowLeft:{x:-1,y:0},a:{x:-1,y:0},ArrowRight:{x:1,y:0},d:{x:1,y:0}};if(m[e.key]){dir=m[e.key];e.preventDefault();}});document.getElementById('rs').addEventListener('click',reset);reset();</script></body></html>`;
  }
  if (type === 'tictactoe') {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>body{margin:0;background:#faf9f6;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;gap:12px;}.board{display:grid;grid-template-columns:repeat(3,86px);gap:8px;}.cell{width:86px;height:86px;font-size:34px;font-weight:700;border-radius:14px;border:1px solid #d6d3d1;background:#fff;cursor:pointer;}button.rst{padding:8px 16px;border-radius:10px;border:0;background:#2f5d50;color:#fff;font-weight:600;cursor:pointer;}</style></head><body><strong>${escapeHtml(title)}</strong><div id="st">Turn: X</div><div class="board" id="b"></div><button class="rst" id="r">Restart</button><script>let cells=Array(9).fill(''),turn='X',done=false;const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];const b=document.getElementById('b'),st=document.getElementById('st');function check(){for(const[a,c,d]of wins)if(cells[a]&&cells[a]===cells[c]&&cells[a]===cells[d])return cells[a];return cells.every(Boolean)?'Draw':null;}function draw(){b.textContent='';cells.forEach((v,i)=>{const bt=document.createElement('button');bt.className='cell';bt.textContent=v;bt.addEventListener('click',()=>{if(done||cells[i])return;cells[i]=turn;const w=check();if(w){done=true;st.textContent=w==='Draw'?'Draw!':'Winner: '+w;}else{turn=turn==='X'?'O':'X';st.textContent='Turn: '+turn;}draw();});b.appendChild(bt);});}document.getElementById('r').addEventListener('click',()=>{cells=Array(9).fill('');turn='X';done=false;st.textContent='Turn: X';draw();});draw();</script></body></html>`;
  }
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>body{margin:0;background:#111827;color:#f9fafb;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;gap:8px;}canvas{border:2px solid #4f46e5;border-radius:12px;background:#030712;}button{padding:6px 12px;border-radius:8px;border:0;background:#4f46e5;color:#fff;font-weight:600;cursor:pointer;}</style></head><body><div><strong>${escapeHtml(title)}</strong> · Score: <span id="sc">0</span> · Best: <span id="hi">0</span> · <button id="rs">Restart</button></div><canvas id="g" width="460" height="280"></canvas><script>const c=document.getElementById('g'),ctx=c.getContext('2d'),sc=document.getElementById('sc'),hi=document.getElementById('hi');let px=190,bx=230,by=140,vx=3.2,vy=-3.2,score=0,best=0;c.addEventListener('mousemove',e=>{const r=c.getBoundingClientRect();px=Math.max(0,Math.min(c.width-80,e.clientX-r.left-40));});document.getElementById('rs').addEventListener('click',()=>{bx=230;by=140;vx=3.2;vy=-3.2;score=0;sc.textContent='0';});function loop(){ctx.clearRect(0,0,c.width,c.height);bx+=vx;by+=vy;if(bx<8||bx>c.width-8)vx*=-1;if(by<8)vy*=-1;if(by>c.height-24&&bx>px&&bx<px+80){vy=-Math.abs(vy)*1.02;score++;if(score>best)best=score;sc.textContent=String(score);hi.textContent=String(best);}else if(by>c.height){bx=230;by=120;vx=3.2;vy=-3.2;score=0;sc.textContent='0';}ctx.fillStyle='#818cf8';ctx.fillRect(px,c.height-16,80,10);ctx.beginPath();ctx.arc(bx,by,7,0,Math.PI*2);ctx.fillStyle='#34d399';ctx.fill();requestAnimationFrame(loop);}loop();</script></body></html>`;
}

module.exports = {
  extractTitle,
  detectDarkTheme,
  buildSmartWebsite,
  buildSmartGame,
};
