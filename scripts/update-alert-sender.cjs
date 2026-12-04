'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {publish}=require('./publish-update-alert.cjs');
const release={tag_name:'v1.1.1',draft:false,prerelease:false,body:'Official update',assets:[{name:'Tadabbur-1.1.1.apk',state:'uploaded',size:4000000,browser_download_url:'https://github.com/emransm877/tadabbur-android/releases/download/v1.1.1/Tadabbur-1.1.1.apk',digest:'sha256:'+'a'.repeat(64)}]};
(async()=>{
 const pair=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
 const account={type:'service_account',client_email:'sender@tadabbur-test.iam.gserviceaccount.com',project_id:'tadabbur-test',private_key:pair.privateKey.export({type:'pkcs8',format:'pem'})};
 for(const scenario of ['valid','dry-run','old-release','untrusted-apk','no-push-credential','push-failure','refresh-only','withdrawn','refresh-unready','refresh-invalid','refresh-network-error']){
  const events=[];
  const fetcher=async(url,options={})=>{
   if(url.endsWith('/releases/latest')){events.push('latest');return scenario==='withdrawn'?new Response(null,{status:404}):scenario==='refresh-network-error'?new Response(null,{status:503}):Response.json(scenario==='untrusted-apk'?{...release,assets:[{...release.assets[0],browser_download_url:'https://evil.invalid/app.apk'}]}:scenario==='refresh-unready'?{...release,assets:[]}:scenario==='refresh-invalid'?{...release,tag_name:'unstable'}:release)}
   if(url.includes('/contents/')){
    assert.equal(options.headers.Authorization,'Bearer fixture-github-token');
    if(options.method==='DELETE'){events.push('feed-delete');assert.equal(JSON.parse(options.body).sha,'old-feed');return Response.json({commit:{sha:'withdrawal'}})}
    if(options.method!=='PUT'){events.push('feed-read');return ['withdrawn','refresh-unready','refresh-invalid'].includes(scenario)?Response.json({sha:'old-feed'}):new Response(null,{status:404})}
    events.push('feed-write');const payload=JSON.parse(options.body);assert.equal(payload.branch,'main');const feed=JSON.parse(Buffer.from(payload.content,'base64'));assert.equal(feed.tag_name,'v1.1.1');assert.equal(feed.assets[0].digest,release.assets[0].digest);assert.equal(options.body.includes(account.private_key),false);return Response.json({content:{sha:'new-feed'}});
   }
   if(url==='https://oauth2.googleapis.com/token'){
    events.push('token');assert.ok(events.indexOf('feed-write')>=0,'Only announce after updating the verified fallback feed');
    const jwt=options.body.get('assertion'),parts=jwt.split('.');assert.equal(crypto.verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),pair.publicKey,Buffer.from(parts[2],'base64url')),true);
    const claims=JSON.parse(Buffer.from(parts[1],'base64url'));assert.equal(claims.scope,'https://www.googleapis.com/auth/firebase.messaging');assert.equal(claims.exp-claims.iat,3600);return Response.json({access_token:'fixture-short-lived-token'});
   }
   if(url==='https://fcm.googleapis.com/v1/projects/tadabbur-test/messages:send'){
    events.push('push');assert.equal(options.headers.Authorization,'Bearer fixture-short-lived-token');const {message}=JSON.parse(options.body);assert.match(message.condition,/!\('tadabbur-installed-1-1-1' in topics\)/);assert.equal(message.notification,undefined);assert.equal(message.android.notification,undefined);assert.equal(message.android.priority,'HIGH');assert.equal(message.data.type,'app_update');assert.equal(message.data.version,'1.1.1');return scenario==='push-failure'?new Response('Do not print credential-bearing service responses',{status:403}):Response.json({name:'projects/tadabbur-test/messages/fixture'});
   }
   throw Error('Unexpected network destination '+url);
  };
  const job=()=>publish({tag:['old-release','refresh-only'].includes(scenario)?'v1.0.2':'v1.1.1',githubToken:'fixture-github-token',account:scenario==='no-push-credential'?null:account,dryRun:scenario==='dry-run',refreshOnly:scenario.startsWith('refresh-')||scenario==='withdrawn',fetcher});
  if(['old-release','untrusted-apk'].includes(scenario)){await assert.rejects(job);assert.deepEqual(events,['latest'])}
  else if(scenario==='push-failure')await assert.rejects(job,/Update push failed \(HTTP 403\)/);
  else if(scenario==='refresh-network-error'){await assert.rejects(job,/HTTP 503/);assert.deepEqual(events,['latest'])}
  else{await job();if(scenario==='dry-run')assert.deepEqual(events,['latest']);else if(['withdrawn','refresh-unready','refresh-invalid'].includes(scenario))assert.deepEqual(events,['latest','feed-read','feed-delete']);else if(['no-push-credential','refresh-only'].includes(scenario))assert.deepEqual(events,['latest','feed-read','feed-write']);else assert.deepEqual(events,['latest','feed-read','feed-write','token','push'])}
  console.log('PASS: update sender '+scenario);
 }
})().catch(error=>{console.error(error);process.exitCode=1});
