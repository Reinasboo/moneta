const {randomBytes}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const secret=randomBytes(32).toString('hex');
const result=spawnSync('vercel.cmd',['env','add','CRON_SECRET','--environment','production','--project','moneta','--force','--sensitive','--yes'],{shell:true,input:secret,encoding:'utf8',windowsHide:true});
if(result.status!==0){console.error('Scheduler secret could not be configured. CLI output withheld.');process.exit(1);}
console.log('Production scheduler secret configured. Its value was not logged or saved locally.');
