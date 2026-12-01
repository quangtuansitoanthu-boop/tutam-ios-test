import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'.artifacts/store-native-build/assets/public');
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf'};
http.createServer(async(req,res)=>{try{
 if(req.method!=='GET'){res.writeHead(405);return res.end();}
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(pathname.startsWith('/api/')){res.writeHead(503,{'content-type':'application/json'});return res.end('{"error":"Capture preview: no backend"}');}
 let target=path.resolve(root,'.'+pathname);
 if(!target.startsWith(root+path.sep)&&target!==root){res.writeHead(403);return res.end();}
 try {if(!(await fs.stat(target)).isFile())target=path.join(root,'index.html');}catch{target=path.join(root,'index.html');}
 const body=await fs.readFile(target);res.writeHead(200,{'content-type':types[path.extname(target)]||'application/octet-stream'});res.end(body);
}catch{res.writeHead(500);res.end();}}).listen(4197,'127.0.0.1',()=>console.log('Read-only frozen mobile capture at http://127.0.0.1:4197; no backend proxy.'));
