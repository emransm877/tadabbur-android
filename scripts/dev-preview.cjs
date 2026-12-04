'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../www'),preview=path.resolve(__dirname,'../preview/index.html');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');let file;
  if(url.pathname==='/__preview/'||url.pathname==='/__preview')file=preview;
  else{const relative=decodeURIComponent(url.pathname).replace(/^\/+/,''),candidate=path.resolve(root,relative||'index.html');if(candidate!==root&&!candidate.startsWith(root+path.sep)){res.writeHead(403).end();return}file=fs.existsSync(candidate)&&fs.statSync(candidate).isDirectory()?path.join(candidate,'index.html'):candidate}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end('Not found');return}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});if(req.method==='HEAD'){res.end();return}fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(400).end('Invalid request')}
}).listen(Number(process.env.PORT||8767),'0.0.0.0',()=>console.log('Mobile preview: http://localhost:'+(process.env.PORT||8767)+'/__preview/'));
