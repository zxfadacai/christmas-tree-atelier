function toBlob(canvas,type){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('图片生成失败，请重试')),type));}
export class FileSave {
  constructor(){this.last=null;const label=document.querySelector('#png-btn span');if(label)label.textContent='PNG';}
  imageLabel(){return 'PNG';}
  download(blob,name){
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=name;document.body.append(anchor);
    try{anchor.click();}finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
    this.last={kind:'file',channel:'browser-download',confirmed:false,bytes:blob.size};
    return {message:'已发起文件下载'};
  }
  async image(canvas,name){
    this.last={kind:'image',stage:'preparing'};
    const result=this.download(await toBlob(canvas,'image/png'),name);
    this.last={...this.last,kind:'image',format:'png',stage:'requested',width:canvas.width,height:canvas.height};
    return {message:result.message.replace('文件','图片')};
  }
  errorMessage(error){if(error?.name==='AbortError')return '已取消保存';return error?.message||'保存失败，请重试';}
  getStats(){return this.last?{...this.last}:null;}
}
