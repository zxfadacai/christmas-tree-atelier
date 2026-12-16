// Original author's slots, fonts, alignment and wrapping. Hi-res canvas retained.
import {renderSlotImage} from './third_party/christmas-cards/upstream/src/lib/card/textCanvas.ts';
import {SLOTS} from './third_party/christmas-cards/upstream/src/lib/card/slots.ts';
export async function drawCardSlotsOnSheet(canvas, card) {
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const values={greeting:card.recipient?card.recipient+'：':'',body:[card.title,card.message].filter(Boolean).join('\n\n'),signature:card.sender||''};
  const fontMode=['kai','xiao','yozai'].includes(card.letterFont)?card.letterFont:'hand-zh';
  for(const slot of ['greeting','body','signature']){
    if(!values[slot])continue;
    const {canvas:ink}=await renderSlotImage(values[slot],slot,fontMode,'#2b2623',w/h);
    const b=SLOTS[slot].box;ctx.drawImage(ink,b.x0*w,b.y0*h,(b.x1-b.x0)*w,(b.y1-b.y0)*h);
  }
  if(card.date){ctx.textAlign='right';ctx.textBaseline='middle';ctx.font=`${h*.021}px Georgia,serif`;ctx.fillStyle='#6d6661';ctx.fillText(card.date.replaceAll('-','.'),w*.9,h*.96);}
}
