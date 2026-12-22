const {checkTransfers}=require('../lib/core');
module.exports=async(req,res)=>{
  if(process.env.CRON_SECRET && req.headers.authorization!==`Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ok:false});
  try{ res.status(200).json({ok:true,...await checkTransfers()}); }
  catch(e){ res.status(500).json({ok:false,error:String(e.message||e)}); }
};
