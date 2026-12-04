'use strict';
const fs=require('node:fs');
const {accessToken,pushMessage}=require('./publish-update-alert.cjs');
(async()=>{
 const account=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
 const token=await accessToken(account);
 const response=await fetch('https://fcm.googleapis.com/v1/projects/'+account.project_id+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({validate_only:true,message:pushMessage({tag_name:'v1.1.1'})}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Firebase validation failed (HTTP '+response.status+'). Confirm the Cloud Messaging v1 API and the service account messaging role.');
 console.log('Firebase accepted the update notification in validation-only mode. No message was delivered.');
})().catch(error=>{console.error(error.message);process.exitCode=1});
