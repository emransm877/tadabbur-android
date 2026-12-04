'use strict';
const crypto=require('node:crypto');
const repo='emransm877/tadabbur-android',api='https://api.github.com/repos/'+repo;
const feedPath='www/data/latest-release.json';
function verifiedRelease(release){
 if(!release||release.draft!==false||release.prerelease!==false||!/^v?\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(release.tag_name||''))throw Error('A stable official release is required.');
 const assets=(Array.isArray(release.assets)?release.assets:[]).filter(asset=>{
  if(asset.state!=='uploaded'||!Number.isSafeInteger(asset.size)||asset.size<=0||asset.size>500*1024*1024||!/^[a-z0-9][a-z0-9._-]*\.apk$/i.test(asset.name||''))return false;
  return asset.browser_download_url==='https://github.com/'+repo+'/releases/download/'+release.tag_name+'/'+asset.name;
 });
 const selected=assets.find(asset=>asset.name==='Tadabbur-'+release.tag_name.replace(/^v/,'')+'.apk')||assets[0];
 if(!selected)throw Error('The official uploaded APK is required before announcing a release.');
 return {tag_name:release.tag_name,draft:false,prerelease:false,body:String(release.body||'').slice(0,20000),assets:[{name:selected.name,state:'uploaded',size:selected.size,browser_download_url:selected.browser_download_url,...(/^sha256:[a-f0-9]{64}$/i.test(selected.digest||'')?{digest:selected.digest}:{})}]};
}
function pushMessage(release){
 const version=release.tag_name.replace(/^v/,''),topic='tadabbur-installed-'+version.replaceAll('.','-');
 return {condition:"'tadabbur-updates' in topics && !('"+topic+"' in topics)",data:{type:'app_update',version},android:{priority:'HIGH',ttl:'86400s',collapse_key:'tadabbur-app-update'}};
}
async function responseJson(response,label){if(!response.ok)throw Error(label+' failed (HTTP '+response.status+').');return response.json()}
async function accessToken(account,fetcher=fetch){
 if(account?.type!=='service_account'||!account.client_email||!account.private_key||!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(account.project_id||''))throw Error('A Firebase service-account credential is required.');
 const now=Math.floor(Date.now()/1000),encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const unsigned=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:account.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const assertion=unsigned+'.'+crypto.sign('RSA-SHA256',Buffer.from(unsigned),account.private_key).toString('base64url');
 const token=await responseJson(await fetcher('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(20000)}),'Firebase authorization');
 if(!token.access_token)throw Error('Firebase authorization returned no access token.');return token.access_token;
}
async function publish({tag,githubToken,account,dryRun=false,refreshOnly=false,fetcher=fetch}){
 if(!githubToken)throw Error('GitHub release access is required.');
 const headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+githubToken,'X-GitHub-Api-Version':'2022-11-28'};
 const gh=async(suffix,options={})=>fetcher(api+suffix,{...options,headers:{...headers,...options.headers},signal:AbortSignal.timeout(20000)});
 const withdraw=async()=>{
  const existingResponse=await gh('/contents/'+feedPath+'?ref=main');
  if(existingResponse.status!==404){const existing=await responseJson(existingResponse,'Release feed lookup');if(!dryRun)await responseJson(await gh('/contents/'+feedPath,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Withdraw official release feed: no stable release is published',branch:'main',sha:existing.sha})}),'Release feed withdrawal')}
  console.log(dryRun?'Validated feed withdrawal; no changes made.':'Withdrew backup feed because no stable APK-ready release is published.');return null;
 };
 const latestResponse=await gh('/releases/latest');
 if(refreshOnly&&latestResponse.status===404)return withdraw();
 const raw=await responseJson(latestResponse,'Latest release lookup');let latest;
 try{latest=verifiedRelease(raw)}catch(error){if(refreshOnly)return withdraw();throw error}
 if(!refreshOnly&&latest.tag_name!==tag)throw Error('Only the latest stable APK-ready release can be announced.');
 if(dryRun){console.log('Validated official release '+latest.tag_name+'; no feed changed and no alert sent.');return latest}
 const existingResponse=await gh('/contents/'+feedPath+'?ref=main');let existing=null;
 if(existingResponse.status!==404)existing=await responseJson(existingResponse,'Release feed lookup');
 const bytes=Buffer.from(JSON.stringify(latest,null,2)+'\n');
 if(!existing||Buffer.from(existing.content||'','base64').compare(bytes)!==0){
  await responseJson(await gh('/contents/'+feedPath,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Update official release feed for '+latest.tag_name,branch:'main',content:bytes.toString('base64'),...(existing?{sha:existing.sha}:{})})}),'Release feed publication');
 }
 console.log('Official backup feed now points to '+latest.tag_name+'.');
 if(refreshOnly)return latest;
 if(!account){console.log('Push credential is not configured; GitHub-based update discovery remains active.');return latest}
 const token=await accessToken(account,fetcher);
 const result=await responseJson(await fetcher('https://fcm.googleapis.com/v1/projects/'+account.project_id+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message:pushMessage(latest)}),signal:AbortSignal.timeout(20000)}),'Update push');
 if(!result.name)throw Error('Firebase did not confirm the update alert.');
 console.log('Firebase accepted the update alert for older opted-in installations.');return latest;
}
module.exports={verifiedRelease,pushMessage,accessToken,publish};
if(require.main===module){
 let account;try{if(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)}catch{console.error('Firebase credential JSON is invalid.');process.exit(1)}
 publish({tag:process.env.RELEASE_TAG,githubToken:process.env.GH_TOKEN,account,dryRun:process.env.DRY_RUN==='true',refreshOnly:process.env.REFRESH_ONLY==='true'}).catch(error=>{console.error(error.message);process.exitCode=1});
}
