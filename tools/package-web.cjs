const fs=require('node:fs'),path=require('node:path'),{deflateRawSync}=require('node:zlib');
const root=path.resolve(__dirname,'..'),site=path.join(root,'dist'),release=path.join(root,'release');
const files=['index.html','tree.html','LICENSE','THIRD_PARTY_NOTICES.txt'];
const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(bytes){let n=0xffffffff;for(const b of bytes)n=table[(n^b)&255]^(n>>>8);return(n^0xffffffff)>>>0;}
const locals=[],central=[];let offset=0;
for(const file of files){
  const input=path.join(site,file);if(!fs.existsSync(input))throw Error('Run npm run build before packaging.');
  const name=Buffer.from(file),data=fs.readFileSync(input),compressed=deflateRawSync(data,{level:9}),crc=crc32(data);
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);local.writeUInt16LE(33,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(name.length,26);
  locals.push(local,name,compressed);
  const entry=Buffer.alloc(46);entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);entry.writeUInt16LE(20,6);entry.writeUInt16LE(0x800,8);entry.writeUInt16LE(8,10);entry.writeUInt16LE(33,14);entry.writeUInt32LE(crc,16);entry.writeUInt32LE(compressed.length,20);entry.writeUInt32LE(data.length,24);entry.writeUInt16LE(name.length,28);entry.writeUInt32LE(offset,42);central.push(entry,name);
  offset+=local.length+name.length+compressed.length;
}
const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
fs.mkdirSync(release,{recursive:true});const output=path.join(release,'DearYou-website.zip');fs.writeFileSync(output,Buffer.concat([...locals,directory,end]));const downloads=path.join(root,'downloads');fs.mkdirSync(downloads,{recursive:true});fs.copyFileSync(output,path.join(downloads,'DearYou-website.zip'));console.log(JSON.stringify({output,bytes:fs.statSync(output).size,files}));
