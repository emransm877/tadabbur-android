'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function prepare(input,output){
 input=path.resolve(input);output=path.resolve(output);
 assert(path.basename(output)==='public','Output must be a generated public asset directory');
 assert(fs.existsSync(path.join(input,'index.html')),'Input web bundle missing');
 assert(output!==input&&!input.startsWith(output+path.sep)&&!output.startsWith(input+path.sep),'Output must be separate from source assets');
 const excluded=new Set(['lib/app-updates.js','lib/native-updates.js','lib/update-designs.js','lib/update-designs.css','data/update-channel.json','data/latest-release.json','privacy-play.html']);
 fs.mkdirSync(output,{recursive:true});
 // Remove only stale distribution-specific files from this generated output; never delete a directory tree.
 for(const file of excluded){const target=path.join(output,file);if(fs.existsSync(target)&&fs.statSync(target).isFile())fs.unlinkSync(target)}
 function copy(relative=''){
  for(const item of fs.readdirSync(path.join(input,relative),{withFileTypes:true})){
   const file=path.posix.join(relative,item.name);if(excluded.has(file))continue;
   assert(!item.isSymbolicLink(),'Web bundle may not contain symlinks');
   if(item.isDirectory()){fs.mkdirSync(path.join(output,file),{recursive:true});copy(file)}
   else if(item.isFile()){fs.mkdirSync(path.dirname(path.join(output,file)),{recursive:true});fs.copyFileSync(path.join(input,file),path.join(output,file))}
  }
 }
 copy();
 const htmlFile=path.join(output,'index.html');let html=fs.readFileSync(htmlFile,'utf8');
 for(const file of ['app-updates.js','native-updates.js','update-designs.js'])html=html.replace(new RegExp('<script src="lib/'+file.replaceAll('.','\\.')+'" defer></script>','g'),'');
 html=html.replace('<link rel="stylesheet" href="lib/update-designs.css">','');
 assert(!html.includes('src="lib/play-updates.js"'),'Play update script already present');
 html=html.replace('</head>','<script src="lib/play-updates.js" defer></script>\n</head>');
 // Do not offer unsupported update design previews in the store edition.
 fs.writeFileSync(htmlFile,html);
 const noticesFile=path.join(output,'data/app-notices.json'),notices=JSON.parse(fs.readFileSync(noticesFile,'utf8'));
 notices.version=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../package.json'),'utf8')).version;notices.distribution='Google Play';
 notices.libraries=notices.libraries.filter(item=>!['AndroidX WorkManager','Firebase Cloud Messaging for Android'].includes(item.name));
 notices.libraries.push({name:'Google Play In-App Updates',version:'2.1.0',license:'Google Play Core SDK Terms of Service',url:'https://developer.android.com/guide/playcore#license',text:'Google Play In-App Updates is distributed under the Google Play Core Software Development Kit Terms of Service. The SDK provides Google Play-managed app updates. See https://developer.android.com/guide/playcore#license for the applicable terms.'});
 notices.contact.privacyUrl='https://emransm877.github.io/tadabbur-android/privacy-play.html';
 fs.writeFileSync(noticesFile,JSON.stringify(notices,null,2)+'\n');
 const policy=path.resolve(__dirname,'../docs/policies/privacy-play.html');assert(fs.existsSync(policy),'Play privacy policy missing');fs.copyFileSync(policy,path.join(output,'privacy.html'));
 console.log('Prepared Google Play web assets without the GitHub APK updater.');
}
module.exports=prepare;
if(require.main===module){try{assert(process.argv.length===4,'Usage: node prepare-play-assets.cjs <input-www> <output-public-dir>');prepare(process.argv[2],process.argv[3])}catch(error){console.error(error.message);process.exitCode=1}}
