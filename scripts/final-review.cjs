/* Browser/source checks only. This runner never compiles, syncs, installs or publishes Android. */
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const dir='docs/reviews';fs.mkdirSync(dir,{recursive:true});
const checks=['source-integrity','content-cache','fast-content','online-content','dua-references','dua-reader','dua-deck','privacy-policy','reading-features','reminders','quran-pronunciation','pronunciation-languages','hadith-languages','mushaf-opening','search-core','search-ui','smoke','intro-scroll','page-turn','app-updates','design-settings','update-designs'];
const report={reviewDate:'2026-12-04',timezone:'Asia/Dhaka',scope:'Archived-source integrity, persistent device-cache and in-place recovery checks, deterministic API transport/outage checks and explicit fixture browser API responses only; live provider integration must run separately. Source and browser only; Android compilation, installation and app publication prohibited. Privacy-only hosting is recorded separately.',checks:[],externalLimits:[]};
let all='';
for(const name of checks){
 const start=Date.now(),result=spawnSync(process.execPath,[`scripts/${name}.cjs`],{encoding:'utf8',timeout:180000,env:{...process.env,RUN_LIVE_INTEGRATION:'0',CHROME_PATH:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'}});
 const output=(result.stdout||'')+(result.stderr||'');all+=`\n${name}\n${output}`;
 const passed=result.status===0&&!result.error;report.checks.push({name,passed,seconds:Math.round((Date.now()-start)/100)/10});
 report.externalLimits.push(...output.split(/\r?\n/).filter(line=>line.startsWith('EXTERNAL LIMIT:')));
 fs.writeFileSync(path.join(dir,'final-browser-checks.log'),all);fs.writeFileSync(path.join(dir,'final-browser-results.json'),JSON.stringify(report,null,2)+'\n');
 console.log(`${passed?'PASS':'FAIL'}: ${name}`);
 if(!passed){console.error(output.slice(-5000));process.exitCode=1;break}
}
if(!process.exitCode)console.log(`PASS: ${report.checks.length} archived-source/fixture browser suites. Run scripts/online-content.cjs separately for live-provider evidence.`);
