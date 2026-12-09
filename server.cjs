const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'dist'),files=new Set(['index.html','tree.html','LICENSE','THIRD_PARTY_NOTICES.txt']);
http.createServer((req,res)=>{
  let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,'')||'index.html';}catch{res.writeHead(400);res.end('Bad request');return;}
  if(!files.has(name)){res.writeHead(404);res.end('Not found');return;}
  const file=path.join(root,name);if(!fs.existsSync(file)){res.writeHead(503);res.end('Run npm run build first.');return;}
  res.setHeader('Content-Type',name.endsWith('.html')?'text/html;charset=utf-8':'text/plain;charset=utf-8');res.end(fs.readFileSync(file));
}).listen(8793,'127.0.0.1',()=>console.log('Local preview: http://127.0.0.1:8793/'));
