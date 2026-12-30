// ==UserScript==
// @name         MoveCheck | Chess.com post-game comparison
// @namespace    urn:uuid:42b363c5-d7d2-43cd-a100-176bc16f309d
// @version      1.0.0
// @description  Compare both sides of completed games with Stockfish and review move timing. No live evaluations or cheating verdicts.
// @match        https://www.chess.com/*
// @noframes
// @license      GPL-3.0-only
// @require      https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.js#sha256=1a6803b787dc4a6f71aabdd0b010cee7bf0fc70ce032f5ed8d7738684d431bfc
// @resource     engine https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js#sha256=723fda70117bfa8d5053a7bc4ae50cdc96dc9e3fd41b57627e4dfa0a0025957a
// @grant        GM_getResourceText
// @grant        GM_xmlhttpRequest
// @connect      api.chess.com
// ==/UserScript==

(() => {
  'use strict';
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({mode:'closed'});
  root.innerHTML = `
  <style>
  :host{all:initial;position:fixed;z-index:2147483646;right:12px;bottom:max(14px,env(safe-area-inset-bottom));font:14px/1.45 system-ui;color:#f1f6ff}
  *{box-sizing:border-box}section,#launch{border:1px solid #354453;background:#101922;box-shadow:0 8px 32px #0006;border-radius:18px}
  section{width:min(365px,94vw);max-height:85vh;overflow:auto;padding:17px}
  header,article div,form{display:flex;align-items:center;justify-content:space-between;gap:7px}
  button,input,textarea,select{font:inherit;border:0;border-radius:9px;padding:10px;background:#213040;color:inherit;min-width:0}
  button{cursor:pointer;font-weight:650}button:hover{filter:brightness(1.18)}#launch{padding:11px 16px;color:#70e3c3}
  b{font-size:18px}input{flex:1}textarea,select,progress{width:100%}textarea{height:85px}
  summary{cursor:pointer;color:#94c8ff}details,form,article,select{margin-top:12px}
  p,small{color:#b5c6d8;font-size:13px;white-space:pre-line;overflow-wrap:anywhere}
  article{background:#1c2a39;border-radius:12px;padding:12px}strong{overflow-wrap:anywhere}
  em{font:700 24px system-ui;color:#70e3c3}progress{accent-color:#70e3c3;height:9px}
  #go,#paste{background:#70e3c3;color:#092422}#stop{margin-top:9px}
  </style>
  <button id="launch">♞ MoveCheck</button>
  <section hidden>
    <header><b>♞ MoveCheck</b><button id="close" aria-label="Minimize">−</button></header>
    <small>Completed games · Stockfish 10</small>
    <form><input aria-label="Chess.com username" placeholder="Chess.com username" required maxlength="40"><button id="go">Watch</button></form>
    <select hidden aria-label="Finished game"></select>
    <details><summary>Paste a finished game instead</summary>
    <textarea aria-label="Completed PGN" placeholder="Paste one standard Chess.com PGN with a result"></textarea>
    <button id="paste">Analyze PGN</button></details>
    <p id="status" role="status">Watch checks the public archive every 2 minutes while this tab stays open. New results can be delayed.</p>
    <progress hidden></progress><div id="results"></div><p id="history"></p>
    <button hidden id="stop">Stop</button>
    <details><summary>How to read the results</summary><p>Each percentage counts exact first-choice matches at depth 10. We skip the first 8 moves per side and positions with only one legal reply. A clear choice means the engine prefers one move by at least one pawn. Many are easy recaptures.
    
    Timing uses the middle 50% of recorded think times, adjusted for increment. Missing clocks and time scrambles can distort patterns. Short games and familiar lines can give high scores. No percentage here measures the chance of cheating. Use only after play.</p></details>
  </section>`;
  const $ = s => root.querySelector(s);
  $('#launch').onclick = () => { $('section').hidden=false; $('#launch').hidden=true; };
  $('#close').onclick = () => { $('section').hidden=true; $('#launch').hidden=false; };
  $('input').value = location.pathname.match(/^\/member\/([\w-]+)/)?.[1] || '';
  const status = msg => $('#status').textContent=msg;
  let session=0, job=0, timer, worker, games=[], latest='';
  function cancel(){
    job++;
    worker?.terminate();
    worker=null;
    $('progress').hidden=true;
  }
  function stop(){
    session++;
    clearTimeout(timer);
    cancel();
    $('#stop').hidden=true;
    latest='';
  }
  $('#stop').onclick=()=>{stop();status('Stopped.');};

  function parse(pgn){
    if(!pgn || pgn.length>100000) throw Error('Paste one finished game.');
    const tags={};
    let moves=pgn.replace(/^\[(\w+)\s+"(.*)"\]\s*$/gm,(_,key,val)=>{tags[key]=val;return '';});
    const result=moves.trim().split(/\s+/).pop();
    if(!['1-0','0-1','1/2-1/2'].includes(result) || tags.Result!==result)
      throw Error('Use a finished PGN with matching Result header and final result.');
    if(tags.SetUp==='1'||(tags.Variant && tags.Variant!=='Standard')||moves.replace(/\{[^}]*\}/g,'').includes('('))
      throw Error('Use standard chess from the starting position without variations.');
    const game=new Chess(), rows=[], prev={}, tc=tags.TimeControl?.match(/^\d+(?:\+(\d+))?$/);
    let ply=0,last;
    const tokens=moves.replace(/\b\d+\.+(?!\d)/g,' ').replace(/\$\d+/g,'').match(/\{[^}]*\}|\S+/g)||[];
    tokens.pop();
    for(const token of tokens){
      if(token.startsWith('{')){
        const m=token.match(/%clk (\d+):(\d+):([\d.]+)/);
        if(m && last && tc){
          const t=3600*m[1]+60*m[2]+Number(m[3]), c=last.color;
          const dt=prev[c]+Number(tc[1]||0)-t;
          if(dt>=0) last.seconds=dt;
          prev[c]=t;
        }
        continue;
      }
      if(++ply>1000) throw Error('Game too long.');
      const fen=game.fen(), eligible=ply>16 && game.moves().length>1;
      const move=game.move(token);
      if(!move) throw Error('Could not read move '+Math.ceil(ply/2)+'. Use a clean Chess.com export.');
      last={fen,color:move.color,uci:move.from+move.to+(move.promotion||'')};
      if(eligible) rows.push(last);
    }
    return {tags,rows};
  }

  function render(tags,rows,pgn){
    const out=$('#results');
    out.replaceChildren();
    for(const [side,color] of [['White','w'],['Black','b']]){
      const sample=rows.filter(r=>r.color===color);
      const n=sample.length, hits=sample.filter(r=>r.hit).length;
      const clear=sample.filter(r=>r.clear);
      const times=sample.map(r=>r.seconds).filter(Number.isFinite).sort((a,b)=>a-b);
      const q=f=>times[Math.floor(f*(times.length-1))].toFixed(1);
      const card=document.createElement('article');
      card.innerHTML='<div><strong></strong><em></em></div><progress></progress><small></small>';
      card.querySelector('strong').textContent=side+' · '+(tags[side]||'Unknown');
      card.querySelector('em').textContent=n?Math.round(100*hits/n)+'%':'—';
      card.querySelector('progress').value=n?hits/n:0;
      card.querySelector('small').textContent=hits+' / '+n+' first choices'+(n<15?' · Small sample':'')+
        '\nClear choices matched  '+clear.filter(r=>r.hit).length+' / '+clear.length+
        '\n'+(times.length>=8?'Middle 50% of times  '+q(.25)+'–'+q(.75)+' s':'Too few clock readings');
      const button=document.createElement('button');
      button.textContent='⚙ History · '+side;
      button.style.cssText='display:block;margin-top:9px;width:100%';
      button.onclick=()=>historyScan(tags[side]||'',color,tags,pgn);
      card.append(button);
      out.append(card);
    }
  }

  async function historyScan(name,color,tags,current){
    const user=name.toLowerCase();
    if(!/^[a-z0-9_-]{1,40}$/.test(user)) return status('No valid username for this side.');
    cancel();
    const id=job;
    $('#stop').hidden=false;
    const output=$('#history');
    output.textContent='Loading public history for '+name+'…';
    status('Checking profile and results…');
    try{
      const profile=await get(user).catch(()=>null);
      if(id!==job)return;
      const stats=await get(user+'/stats').catch(()=>null);
      if(id!==job)return;
      const {archives}=await get(user+'/games/archives');
      let pool=[];
      for(const path of archives.slice(-2).reverse()){
        if(id!==job)return;
        const month=path.match(/\d{4}\/\d{2}$/)?.[0];
        if(!month) continue;
        const data=await get(user+'/games/'+month);
        pool.push(...data.games.filter(g=>g.rules==='chess' && g.end_time && g.pgn && g.time_class!=='daily'));
        if(pool.filter(g=>g.time_control===tags.TimeControl).length>=21) break;
      }
      if(id!==job)return;
      const side=g=>g.white.username.toLowerCase()===user?'white':'black';
      const selected=pool.find(g=>g.url===tags.Link);
      const recent=pool.filter(g=>g.time_control===tags.TimeControl && g.url!==tags.Link &&
        (!selected||g.end_time<selected.end_time) && g.pgn.trim()!==current.trim())
        .sort((a,b)=>b.end_time-a.end_time).slice(0,20);
      const mode=recent[0]?.time_class;
      const record=stats?.['chess_'+mode];
      const wins=recent.filter(g=>g[side(g)].result==='win').length;
      const losses=recent.filter(g=>['resigned','checkmated','timeout','lose','abandoned','kingofthehill','threecheck','bughousepartnerlose'].includes(g[side(g)].result)).length;
      const summary=[name+(profile?.joined?' · Joined '+new Date(profile.joined*1000).getFullYear():''),
        mode?mode+' · '+tags.TimeControl+' · '+recent.length+' other games':'No other games at this time control in the last two available months.',
        record?'Rating '+record.last?.rating+' · Peak '+(record.best?.rating||'—'):'',
        record?.record?'Lifetime W/D/L  '+[record.record.win,record.record.draw,record.record.loss].join(' / '):'',
        recent.length?'Recent W/D/L  '+wins+' / '+(recent.length-wins-losses)+' / '+losses:''
      ].filter(Boolean).join('\n');
      output.textContent=summary;
      const sets=[];
      function add(pgn,c){
        const {rows,tags:t}=parse(pgn);
        const eligible=rows.filter(r=>r.color===c);
        if(eligible.length<10)return;
        const sample=Array.from({length:10},(_,k)=>eligible[Math.floor((k+.5)*eligible.length/10)]);
        sets.push({sample,label:t.Date||'Game',score:0});
      }
      add(current,color);
      if(!sets.length)throw Error('Need 10 eligible moves in the selected game.');
      for(const g of recent){
        if(sets.length>=9)break;
        try{add(g.pgn,side(g)[0]);}catch{}
      }
      if(sets.length<2)throw Error('Too few comparable games to calculate a baseline.');
      let index=0;
      const url=URL.createObjectURL(new Blob([GM_getResourceText('engine')],{type:'text/javascript'}));
      try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
      const send=s=>worker.postMessage(s);
      worker.onerror=()=>{if(id===job){cancel();status('Could not start history engine.');}};
      function next(){
        if(index===sets.length*10){
          cancel();
          if(!latest)$('#stop').hidden=true;
          return status('History complete · Engine agreement only');
        }
        $('progress').hidden=false;
        $('progress').value=index/(sets.length*10);
        status('Quick scan · '+index+' / '+sets.length*10+' moves');
        if(index%10===0)send('ucinewgame');
        send('position fen '+sets[Math.floor(index/10)].sample[index%10].fen);
        send('go depth 7');
      }
      worker.onmessage=e=>{
        if(job!==id)return;
        const line=String(e.data).trim();
        if(line==='readyok') next();
        if(!line.startsWith('bestmove '))return;
        const group=sets[Math.floor(index/10)];
        if(line.split(' ')[1]===group.sample[index%10].uci)group.score+=10;
        index++;
        if(index%10===0){
          const past=sets.slice(1,index/10);
          const avg=Math.round(past.reduce((a,b)=>a+b.score,0)/past.length);
          const delta=sets[0].score-avg;
          output.textContent=summary+'\n\nQuick scan · 10 moves per game at depth 7\nSelected game  '+sets[0].score+'%'+
            (past.length?'\nOther games  '+avg+'% · '+(delta>0?'+':'')+delta+' percentage points vs. baseline':'')+
            (past.length<5?'\nSmall sample':'')+'\n'+past.map(g=>g.label+'   '+g.score+'%').join('\n')+
            '\nQuick scores can differ from the full scan. Ratings and account age are context only. This cannot establish cheating.';
        }
        next();
      };
      send('uci');send('isready');
    }catch(err){if(id===job){cancel();status(err.message);}}
  }
  function analyze(pgn){
    $('#history').textContent='';
    cancel();
    const id=job;
    $('#results').replaceChildren();
    $('#stop').hidden=false;
    function fail(msg){if(id===job){cancel();status(msg);}}
    try{
      const {tags,rows}=parse(pgn);
      if(!rows.length) return fail('Too short. No eligible positions after move 8.');
      const url=URL.createObjectURL(new Blob([GM_getResourceText('engine')],{type:'text/javascript'}));
      try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
      worker.onerror=()=>fail('Stockfish could not start. Check userscript resource and worker support.');
      const send=s=>worker.postMessage(s);
      let i=0, scores={};
      function next(){
        if(i===rows.length){
          render(tags,rows,pgn);
          cancel();
          if(!latest) $('#stop').hidden=true;
          return status('Engine match rate · '+tags.Result+'\nThis is not a cheating probability.');
        }
        status('Checking position '+(i+1)+' of '+rows.length+'…');
        $('progress').hidden=false;
        $('progress').value=i/rows.length;
        scores={};
        send('position fen '+rows[i].fen);
        send('go depth 10');
      }
      worker.onmessage=e=>{
        if(id!==job) return;
        const line=String(e.data).trim();
        if(line==='uciok'){send('setoption name MultiPV value 2');send('isready');}
        if(line==='readyok') next();
        const m=line.match(/depth 10 .*?multipv ([12]) score (cp|mate) (-?\d+)/);
        if(m) scores[m[1]]=m[2]==='cp'?Number(m[3]):Math.sign(+m[3])*100000;
        if(line.startsWith('bestmove ')){
          rows[i].hit=line.split(' ')[1]===rows[i].uci;
          rows[i].clear=scores[1]-scores[2]>=100;
          i++;
          next();
        }
      };
      send('uci');
    }catch(e){fail(e.message);}
  }
  $('#paste').onclick=()=>{stop();$('select').hidden=true;analyze($('textarea').value.trim());};
  $('select').onchange=()=>analyze(games[$('select').value].pgn);
  function get(path){
    return new Promise((resolve,reject)=>{
      const error=()=>reject(Error('Archive unavailable. Check the username or paste a finished PGN.'));
      GM_xmlhttpRequest({method:'GET',anonymous:true,url:'https://api.chess.com/pub/player/'+path,timeout:20000,
        onerror:error,ontimeout:error,onload:r=>{
          try{if(r.status!==200) return error();resolve(JSON.parse(r.responseText));}catch{error();}
        }});
    });
  }
  $('form').onsubmit=async e=>{
    e.preventDefault();
    stop();
    const name=$('input').value.trim().toLowerCase(), id=session;
    if(!/^[\w-]+$/.test(name)) return status('Enter a Chess.com username.');
    $('select').hidden=true;
    $('#history').textContent='';
    $('#results').replaceChildren();
    $('#stop').hidden=false;
    status('Looking for completed games…');
    async function poll(){
      try{
        const {archives}=await get(name+'/games/archives');
        if(id!==session) return;
        const month=archives.at(-1)?.match(/\d{4}\/\d{2}$/)?.[0];
        if(!month) throw Error('No archived games yet. Try a finished PGN.');
        const data=await get(name+'/games/'+month);
        if(id!==session) return;
        const list=data.games.filter(g=>g.rules==='chess' && g.end_time && g.pgn).sort((a,b)=>b.end_time-a.end_time);
        if(!list.length) throw Error('No standard games in the latest month. Paste a finished PGN.');
        if(latest!==list[0].url){
          latest=list[0].url;
          games=list;
          const menu=$('select');
          menu.replaceChildren();
          games.forEach((g,i)=>menu.add(new Option(new Date(g.end_time*1000).toLocaleString()+' · '+g.white.username+' vs '+g.black.username,i)));
          menu.hidden=false;
          analyze(games[0].pgn);
        }
      }catch(err){if(id===session&&!worker) status(err.message+' Retrying in 2 minutes.');}
      if(id===session) timer=setTimeout(poll,120000);
    }
    poll();
  };
})();
