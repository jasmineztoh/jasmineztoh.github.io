"use strict";

function openInspirationPad({sharedMode,request,today,markdownHtml}){
  const byId=id=>document.getElementById(id);
  const dialog=byId("inspiration-dialog");
  const source=byId("inspiration-source");
  const preview=byId("inspiration-preview");
  const toggle=byId("inspiration-preview-toggle");
  const dateInput=byId("inspiration-date");
  const history=byId("inspiration-history");
  const feedback=byId("inspiration-feedback");
  const discard=byId("discard-inspiration");
  const localKey="career-workbench-public-inspiration";
  const route="/api/inspiration";
  const pictureLimit=2*1024*1024;
  const picturesLimit=12*1024*1024;
  const picturePattern=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  let date="";
  let revision=0;
  let pictures={};
  let timer;
  let dirty=false;
  let pasting=false;

  function localNotes(){
    return JSON.parse(localStorage.getItem(localKey)||"{}");
  }

  function refreshHistory(){
    const dates=sharedMode?request("GET",null,route):Object.keys(localNotes());
    history.replaceChildren(new Option("历史记录",""));
    for(const previous of dates.sort().reverse()) history.add(new Option(previous,previous));
    history.value=dates.includes(date)?date:"";
  }

  function showPreview(visible){
    preview.hidden=!visible;
    toggle.setAttribute("aria-pressed",String(visible));
    updatePreview();
  }

  function updatePreview(){
    if(preview.hidden) return;
    preview.innerHTML=markdownHtml(source.value,id=>{
      const picture=pictures[id];
      return typeof picture==="string"&&picturePattern.test(picture)?picture:"";
    });
  }

  function load(next){
    const blank={text:"",images:{}};
    const snapshot=sharedMode?request("GET",null,route+"?date="+encodeURIComponent(next)):
      {revision:0,note:localNotes()[next]||blank};
    date=next;
    revision=snapshot.revision;
    source.value=snapshot.note.text;
    source.disabled=false;
    pictures=snapshot.note.images;
    dateInput.value=date;
    dirty=false;
    discard.hidden=true;
    feedback.textContent="";
    refreshHistory();
    updatePreview();
  }

  function draft(){
    const ids=new Set(Array.from(source.value.matchAll(/\(attachment:([a-f0-9-]{36})\)/g),match=>match[1]));
    const images=Object.fromEntries(Object.entries(pictures).filter(([id])=>ids.has(id)));
    return {text:source.value,images};
  }

  function save(){
    clearTimeout(timer);
    if(pasting) return false;
    if(!dirty) return true;
    const note=draft();
    try {
      if(sharedMode) revision=request("PUT",{revision,note},route+"?date="+encodeURIComponent(date)).revision;
      else {
        const notes=localNotes();
        if(note.text.trim()) notes[date]=note;
        else delete notes[date];
        localStorage.setItem(localKey,JSON.stringify(notes));
      }
    } catch(error){
      feedback.textContent=error.message;
      discard.hidden=false;
      return false;
    }
    pictures=note.images;
    dirty=false;
    discard.hidden=true;
    feedback.textContent="已保存";
    try { refreshHistory(); } catch { /* The note is saved. History can refresh on reopen. */ }
    return true;
  }

  function edited(){
    dirty=true;
    discard.hidden=true;
    feedback.textContent="";
    updatePreview();
    clearTimeout(timer);
    timer=setTimeout(save,650);
  }

  function changeDate(next){
    if(!next||!save()){
      dateInput.value=date;
      history.value=Array.from(history.options).some(option=>option.value===date)?date:"";
      return;
    }
    try {load(next);}
    catch(error){
      dateInput.value=date;
      feedback.textContent=error.message;
    }
  }

  async function makePicture(file){
    let bitmap;
    try { bitmap=await createImageBitmap(file); }
    catch { throw new Error("无法读取剪贴板中的图片。"); }
    try {
      const canvas=document.createElement("canvas");
      const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL("image/webp",.88);
      if(data.length>pictureLimit||!picturePattern.test(data)) throw new Error("这张图片太大，试试缩小后再粘贴。");
      return data;
    } finally {bitmap.close();}
  }

  source.addEventListener("paste",async event=>{
    const files=Array.from(event.clipboardData?.items||[])
      .filter(item=>item.kind==="file"&&item.type.startsWith("image/"))
      .map(item=>item.getAsFile()).filter(Boolean);
    if(!files.length) return;
    event.preventDefault();
    if(pasting) return;
    pasting=true;
    feedback.textContent="正在读取图片…";
    const position=source.selectionStart;
    const tokens=[];
    let error="";
    let total=Object.values(draft().images).reduce((sum,data)=>sum+data.length,0);
    try {
      for(const file of files){
        try {
          const data=await makePicture(file);
          if(total+data.length>picturesLimit) throw new Error("当天的图片总大小已超过 12 MB。");
          const id=crypto.randomUUID();
          total+=data.length;
          pictures[id]=data;
          tokens.push(`![图片](attachment:${id})`);
        } catch(cause){error=cause.message||"无法读取剪贴板中的图片。";}
      }
      if(tokens.length){
        const at=Math.min(position,source.value.length);
        const text="\n"+tokens.join("\n")+"\n";
        if(source.value.length+text.length>source.maxLength) throw new Error("当天草稿的文字长度已达上限。");
        source.setRangeText(text,at,at,"end");
        showPreview(true);
        edited();
      }
    } catch(cause){error=cause.message;}
    finally {
      pasting=false;
      if(dirty) save();
      if(error) feedback.textContent=error;
    }
  });

  byId("open-inspiration").addEventListener("click",()=>{
    try {
      showPreview(false);
      load(today());
      dialog.showModal();
      source.focus();
    } catch(error){
      dialog.showModal();
      source.disabled=true;
      feedback.textContent=error.message;
    }
  });
  toggle.addEventListener("click",()=>showPreview(preview.hidden));
  source.addEventListener("input",edited);
  dateInput.addEventListener("change",()=>changeDate(dateInput.value));
  history.addEventListener("change",()=>changeDate(history.value));
  byId("save-inspiration").addEventListener("click",save);
  byId("close-inspiration").addEventListener("click",()=>{if(save()) dialog.close();});
  discard.addEventListener("click",()=>{
    dirty=false;
    clearTimeout(timer);
    dialog.close();
  });
  dialog.addEventListener("cancel",event=>{if(!save()) event.preventDefault();});
  dialog.addEventListener("keydown",event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s"){
      event.preventDefault();
      save();
    }
  });
  window.addEventListener("beforeunload",event=>{
    if(dirty||pasting){event.preventDefault();event.returnValue="";}
  });

  return {
    exportNotes:()=>sharedMode?request("GET",null,route+"?backup=1"):
      Object.entries(localNotes()).map(([date,note])=>({date,note}))
  };
}
