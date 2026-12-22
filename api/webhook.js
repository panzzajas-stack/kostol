const {getState,setState,balanceText,tg}=require('../lib/core');
const HELP=`Menu:\n/add 0x... — Tambah wallet\n/addmany 0x.. 0x.. — Tambah banyak wallet\n/list — Daftar wallet\n/balance — Cek saldo\n/remove 0x... — Hapus wallet\n/pause — Jeda notifikasi\n/resume — Lanjut notifikasi\n/help — Bantuan`;
module.exports=async(req,res)=>{
  try{
    const msg=req.body?.message; if(!msg?.text) return res.status(200).json({ok:true});
    const chatId=String(msg.chat.id);
    const state=await getState();
    if(!state.chats.includes(chatId)) state.chats.push(chatId);
    const [cmd,...args]=msg.text.trim().split(/\s+/);
    const addrs=args.join(' ').split(/[\s,]+/).filter(a=>/^0x[a-fA-F0-9]{40}$/.test(a)).map(a=>a.toLowerCase());
    let reply;
    if(cmd==='/start'||cmd==='/help') reply=HELP;
    else if(cmd==='/add'||cmd==='/addmany'){ addrs.forEach(a=>{if(!state.wallets.includes(a))state.wallets.push(a)}); reply=addrs.length?`✅ ${addrs.length} wallet ditambah. Total ${state.wallets.length}.`:'Format: /add 0xAlamatWallet'; }
    else if(cmd==='/list') reply=state.wallets.length?state.wallets.map((w,i)=>`${i+1}. ${w}`).join('\n'):'Belum ada wallet.';
    else if(cmd==='/balance') reply=await balanceText(state);
    else if(cmd==='/remove'){ state.wallets=state.wallets.filter(w=>!addrs.includes(w)); reply='🗑️ Wallet dihapus.'; }
    else if(cmd==='/pause'){ state.paused=true; reply='⏸️ Notifikasi dijeda.'; }
    else if(cmd==='/resume'){ state.paused=false; reply='▶️ Notifikasi dilanjutkan.'; }
    else reply=HELP;
    await setState(state); await tg(chatId,reply);
    res.status(200).json({ok:true});
  }catch(e){ res.status(200).json({ok:false,error:String(e.message||e)}); }
};
