const USDT = '0x55d398326f99059fF775485246999027B3197955';
const RPC = process.env.BSC_RPC || 'https://bsc-dataseed.binance.org';
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
let mem = { wallets: (process.env.WALLETS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean), paused:false, lastBlock:null, chats:(process.env.CHAT_ID?[process.env.CHAT_ID]:[]) };
async function redis(cmd){
  const url=process.env.UPSTASH_REDIS_REST_URL, tok=process.env.UPSTASH_REDIS_REST_TOKEN;
  if(!url||!tok) return null;
  const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${tok}`,'Content-Type':'application/json'},body:JSON.stringify(cmd)});
  const j=await r.json(); return j.result;
}
async function getState(){
  const raw=await redis(['GET','usdt-monitor-state']);
  if(raw) return JSON.parse(raw);
  return mem;
}
async function setState(s){ mem=s; await redis(['SET','usdt-monitor-state',JSON.stringify(s)]); }
async function rpc(method,params){
  const r=await fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  const j=await r.json(); if(j.error) throw new Error(j.error.message); return j.result;
}
const padAddr=a=>'0x'+a.toLowerCase().replace('0x','').padStart(64,'0');
const fmt=(n,d=2)=>Number(n).toLocaleString('id-ID',{minimumFractionDigits:0,maximumFractionDigits:d});
const rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
async function kurs(){
  try{ const r=await fetch('https://indodax.com/api/ticker/usdtidr'); const j=await r.json(); return Number(j.ticker.last); }
  catch{ return 0; }
}
async function balance(addr){
  const data='0x70a08231'+addr.replace('0x','').padStart(64,'0');
  const hex=await rpc('eth_call',[{to:USDT,data},'latest']);
  return Number(BigInt(hex))/1e18;
}
async function tg(chatId,text){
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chatId,text,parse_mode:'HTML'})});
}
function box(title,lines,k){
  return `<pre>╔═ ${title} ═╗\n${lines.join('\n')}\n╠══════════════╣\nKurs ${rp(k)}\n╚══════════════╝</pre>`;
}
async function balanceText(state){
  const k=await kurs(); let total=0; const lines=[];
  for(const w of state.wallets){ const b=await balance(w); total+=b; lines.push(`${fmt(b)} USDT  ${rp(b*k)}`); }
  if(!lines.length) lines.push('Belum ada wallet. /add 0x...');
  lines.push('──────────────',`Total ${fmt(total)} USDT`,`${rp(total*k)} · Kurs ${rp(k)}`);
  return box('Balance USDT (BEP20)',lines,k);
}
async function checkTransfers(){
  const state=await getState(); if(state.paused||!state.wallets.length) return {skipped:true};
  const latest=parseInt(await rpc('eth_blockNumber',[]),16);
  const from=state.lastBlock?state.lastBlock+1:Math.max(0,latest-20);
  if(from>latest) return {latest};
  const k=await kurs();
  for(const w of state.wallets){
    for(const dir of ['in','out']){
      const topics=dir==='in'?[TRANSFER_TOPIC,null,padAddr(w)]:[TRANSFER_TOPIC,padAddr(w)];
      const logs=await rpc('eth_getLogs',[{fromBlock:'0x'+from.toString(16),toBlock:'0x'+latest.toString(16),address:USDT,topics}]);
      for(const log of logs){
        const amt=Number(BigInt(log.data))/1e18; if(amt<=0) continue;
        const bal=await balance(w);
        const title=dir==='in'?'USDT Masuk':'USDT Keluar';
        const sign=dir==='in'?'+':'-';
        const text=box(title,[`${sign}${fmt(amt)} USDT`,`Saldo ${fmt(bal)} USDT`,`Nilai ${rp(bal*k)}`],k)+`\n<a href="https://bscscan.com/tx/${log.transactionHash}">Lihat transaksi</a>`;
        for(const c of state.chats) await tg(c,text);
      }
    }
  }
  state.lastBlock=latest; await setState(state);
  return {from,latest};
}
module.exports={getState,setState,balanceText,checkTransfers,tg};
