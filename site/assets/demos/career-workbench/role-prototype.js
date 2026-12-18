"use strict";

const rolePrototype=(()=>{
  const dimensions=[
    ["resources","资源","0","100"],["interest","喜欢程度","低","高"],
    ["confidence","信心","低","高"],["coherence","一致性","0","100"]
  ];
  const boardDrafts=new WeakMap();
  const fontSizes=[9,10,11,12,13,14,15,16,18];
  const defaultDividers=[20,40,60,80];
  const minColumn=8;

  function readDividers(saved){
    if(!Array.isArray(saved)||saved.length!==4) return defaultDividers.slice();
    const edges=[0,...saved,100];
    return saved.every(Number.isFinite)&&edges.every((edge,i)=>i===0||edge-edges[i-1]>=minColumn-.001)
      ? saved.slice() : defaultDividers.slice();
  }

  function read(saved){
    return {
      identity:saved?.identity||"", title:saved?.title||"", questions:saved?.questions||"",
      years:Array.from({length:5},(_,index)=>saved?.years?.[index]||""),
      strokes:Array.isArray(saved?.strokes)?saved.strokes:[],
      scores:saved?.scores||{},
      fontSize:fontSizes.includes(saved?.fontSize)?saved.fontSize:11,
      dividers:readDividers(saved?.dividers)
    };
  }

  function dialPoint(radius,value){
    const angle=Math.PI*(1-value/100);
    return [56+Math.cos(angle)*radius,58-Math.sin(angle)*radius];
  }

  const ticks=Array.from({length:21},(_,i)=>{
    const [x1,y1]=dialPoint(i%5===0?42:45,i*5);
    const [x2,y2]=dialPoint(48,i*5);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }).join("");

  function gauge(key,label,low,high){
    return `<div class="prototype-gauge">
      <div class="prototype-dial" data-score="${key}" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <svg viewBox="0 0 112 72" aria-hidden="true">
          <path class="dial-arc" d="M5 58 A51 51 0 0 1 107 58 M5 58 H107"/>
          <path class="dial-fill"/>
          <g class="dial-ticks">${ticks}</g>
          <line class="dial-needle" x1="56" y1="58" x2="56" y2="58"/>
          <circle class="dial-pin" cx="56" cy="58" r="2.5"/>
          <text x="9" y="69">${low}</text><text x="103" y="69" text-anchor="end">${high}</text>
        </svg>
      </div>
      <div class="prototype-gauge-label"><span>${label}</span><output>—</output></div>
    </div>`;
  }

  function markup(plan,index,esc){
    return `<div class="prototype-sheet prototype-tone full" data-tone="${index}">
      <label class="prototype-identity">原型身份 <input name="identity" aria-label="原型身份" maxlength="100" value="${esc(plan.identity)}"></label>
      <div class="prototype-board-heading">
        <h3>五年画板</h3>
        <div class="prototype-tools">
          <button type="button" class="button" data-year-format="**">加粗</button>
          <button type="button" class="button" data-year-format="==">高亮</button>
          <label class="prototype-font">字号 <select name="board-font" aria-label="画板字号">${fontSizes.map(size=>`<option value="${size}"${size===plan.fontSize?" selected":""}>${size}</option>`).join("")}</select></label>
          <button type="button" class="button" data-mode="text" aria-pressed="true">写字</button>
          <button type="button" class="button" data-mode="preview" aria-pressed="false">预览</button>
          <button type="button" class="button" data-mode="ink" aria-pressed="false">画笔</button>
          <button type="button" class="button" data-undo-ink>撤销笔画</button>
        </div>
      </div>
      <div class="prototype-board-scroll" role="region" aria-label="五年画板" tabindex="0">
        <div class="prototype-board" data-board-mode="text">
          <div class="prototype-years" aria-hidden="true">${Array.from({length:6},(_,year)=>`<span>${year}</span>`).join("")}</div>
          <div class="prototype-board-body">
            ${plan.years.map((value,year)=>`<div class="prototype-year">
              <textarea name="year-${year}" aria-label="第 ${year+1} 年" rows="1" maxlength="4000" spellcheck="false">\n${esc(value)}</textarea>
              <div class="prototype-year-measure" aria-hidden="true"></div>
              <div class="prototype-year-preview" aria-label="第 ${year+1} 年预览"></div>
            </div>`).join("")}
            <canvas class="prototype-ink" aria-hidden="true"></canvas>
            ${plan.dividers.map((_,i)=>`<div class="prototype-divider" data-divider="${i}" role="separator" aria-orientation="vertical" aria-label="调整第 ${i+1} 年和第 ${i+2} 年的栏宽" tabindex="0"></div>`).join("")}
          </div>
        </div>
      </div>
      <div class="prototype-below">
        <div class="prototype-gauges" aria-label="原型评估">${dimensions.map(args=>gauge(...args)).join("")}</div>
        <div class="prototype-notes">
          <label>生活主题<input name="title" aria-label="生活主题" maxlength="120" value="${esc(plan.title)}"></label>
          <label>提出核心质疑<textarea name="questions" aria-label="提出核心质疑" maxlength="4000" rows="3">${esc(plan.questions)}</textarea></label>
        </div>
      </div>
    </div>`;
  }

  function bindGauge(dial,start){
    const svg=dial.querySelector("svg");
    const fill=dial.querySelector(".dial-fill");
    const needle=dial.querySelector(".dial-needle");
    const output=dial.parentElement.querySelector("output");
    let value=null;
    let dragId=null;
    const update=next=>{
      value=Number.isFinite(next)?Math.max(0,Math.min(100,Math.round(next))):null;
      dial.dataset.value=value??"";
      dial.setAttribute("aria-valuenow",value??0);
      dial.setAttribute("aria-valuetext",value===null?"未评估":value+" / 100");
      output.value=value??"—";
      if(value>0){
        const [edgeX,edgeY]=dialPoint(50,value);
        fill.setAttribute("d",`M56 58 L6 58 A50 50 0 0 1 ${edgeX.toFixed(3)} ${edgeY.toFixed(3)} Z`);
      }else fill.removeAttribute("d");
      const [x,y]=dialPoint(37,value??0);
      needle.setAttribute("x2",x);
      needle.setAttribute("y2",y);
      needle.classList.toggle("unset",value===null);
    };
    const move=event=>{
      const rect=svg.getBoundingClientRect();
      const scale=Math.min(rect.width/112,rect.height/72);
      const x=(event.clientX-rect.left-rect.width/2)/scale;
      const y=58-(event.clientY-rect.top-(rect.height-72*scale)/2)/scale;
      if(Math.hypot(x,y)<4) return;
      update(100*(1-Math.atan2(Math.max(0,y),x)/Math.PI));
    };
    dial.addEventListener("pointerdown",event=>{
      if(dragId!==null||event.button!==0) return;
      dial.focus();
      dragId=event.pointerId;
      dial.setPointerCapture(dragId);
      move(event);
    });
    dial.addEventListener("pointermove",event=>{if(event.pointerId===dragId) move(event);});
    dial.addEventListener("lostpointercapture",()=>{dragId=null;});
    dial.addEventListener("keydown",event=>{
      const next={ArrowLeft:(value??0)-1,ArrowDown:(value??0)-1,ArrowRight:(value??0)+1,
        ArrowUp:(value??0)+1,PageDown:(value??0)-10,PageUp:(value??0)+10,Home:0,End:100,Delete:null};
      if(!Object.hasOwn(next,event.key)) return;
      event.preventDefault();
      update(next[event.key]);
    });
    update(start);
  }

  function bindDividers(board,dividers){
    const body=board.querySelector(".prototype-board-body");
    const handles=[...body.querySelectorAll("[data-divider]")];
    const bounds=index=>[(dividers[index-1]??0)+minColumn,(dividers[index+1]??100)-minColumn];
    function layout(){
      const edges=[0,...dividers,100];
      board.style.setProperty("--board-cols",edges.slice(1).map((end,index)=>`minmax(0,${end-edges[index]}fr)`).join(" "));
      handles.forEach((handle,index)=>{
        const [min,max]=bounds(index);
        handle.style.left=`${dividers[index]}%`;
        handle.setAttribute("aria-valuemin",min);
        handle.setAttribute("aria-valuemax",max);
        handle.setAttribute("aria-valuenow",dividers[index]);
      });
    }
    handles.forEach((handle,index)=>{
      let pointer=null;
      let offset=0;
      const adjust=position=>{
        const [min,max]=bounds(index);
        dividers[index]=Math.max(min,Math.min(max,Math.round(position*10)/10));
        layout();
      };
      handle.addEventListener("pointerdown",event=>{
        if(pointer!==null||event.button!==0) return;
        event.preventDefault();
        handle.focus();
        const rect=body.getBoundingClientRect();
        offset=event.clientX-(rect.left+rect.width*dividers[index]/100);
        pointer=event.pointerId;
        handle.setPointerCapture(pointer);
      });
      handle.addEventListener("pointermove",event=>{
        if(event.pointerId!==pointer) return;
        const rect=body.getBoundingClientRect();
        adjust(100*(event.clientX-rect.left-offset)/rect.width);
      });
      handle.addEventListener("lostpointercapture",()=>{pointer=null;});
      handle.addEventListener("keydown",event=>{
        const [min,max]=bounds(index);
        const step=event.shiftKey?5:1;
        const next={ArrowLeft:dividers[index]-step,ArrowRight:dividers[index]+step,Home:min,End:max};
        if(!Object.hasOwn(next,event.key)) return;
        event.preventDefault();
        adjust(next[event.key]);
      });
    });
    layout();
    return handles;
  }

  function bindBoard(form,initial,renderMarkdown){
    const board=form.querySelector(".prototype-board");
    const canvas=board.querySelector("canvas");
    const ctx=canvas.getContext("2d");
    const undo=form.querySelector("[data-undo-ink]");
    const strokes=initial.strokes.slice();
    const dividers=initial.dividers.slice();
    boardDrafts.set(form,{strokes,dividers});
    const handles=bindDividers(board,dividers);
    let active=null;
    let pointerId=null;
    let width=0;
    let height=0;
    let pendingFrame=0;

    function paint(){
      if(!ctx||!width||!height) return;
      ctx.clearRect(0,0,width,height);
      ctx.strokeStyle="#343a40";
      ctx.fillStyle=ctx.strokeStyle;
      ctx.lineCap="round";
      ctx.lineJoin="round";
      ctx.lineWidth=1.8;
      for(const stroke of strokes){
        if(!stroke.length) continue;
        ctx.beginPath();
        const [x,y]=stroke[0];
        if(stroke.length===1){
          ctx.arc(x*width/10000,y*height/10000,.9,0,2*Math.PI);
          ctx.fill();
          continue;
        }
        ctx.moveTo(x*width/10000,y*height/10000);
        for(const [px,py] of stroke.slice(1)) ctx.lineTo(px*width/10000,py*height/10000);
        ctx.stroke();
      }
      undo.disabled=!strokes.length;
    }
    function resize(){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height||!ctx) return;
      width=rect.width;
      height=rect.height;
      const ratio=Math.min(window.devicePixelRatio||1,8192/Math.max(width,height),Math.sqrt(12000000/(width*height)));
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      paint();
    }
    function point(event){
      const rect=canvas.getBoundingClientRect();
      const position=(value,start,span)=>Math.round(10000*Math.min(1,Math.max(0,(value-start)/span)));
      return [position(event.clientX,rect.left,rect.width),position(event.clientY,rect.top,rect.height)];
    }
    canvas.addEventListener("pointerdown",event=>{
      if(event.button!==0||active||strokes.length>=250) return;
      pointerId=event.pointerId;
      active=[point(event)];
      strokes.push(active);
      canvas.setPointerCapture(pointerId);
      paint();
    });
    canvas.addEventListener("pointermove",event=>{
      if(event.pointerId!==pointerId||!active||active.length>=800) return;
      active.push(point(event));
      if(!pendingFrame) pendingFrame=requestAnimationFrame(()=>{
        pendingFrame=0;
        paint();
      });
    });
    canvas.addEventListener("lostpointercapture",()=>{active=null;pointerId=null;});
    undo.addEventListener("click",()=>{strokes.pop();paint();});
    const modes=form.querySelectorAll("[data-mode]");
    const formatButtons=form.querySelectorAll("[data-year-format]");
    const font=form.elements.namedItem("board-font");
    const sources=[...board.querySelectorAll("textarea")];
    let currentSource=sources[0];
    function measure(source){
      source.nextElementSibling.textContent=source.value+"\n ";
    }
    function format(marker){
      const source=currentSource;
      const {value,selectionStart:start,selectionEnd:end}=source;
      const size=marker.length;
      const hasMarkers=start>=size&&value.slice(start-size,start)===marker&&value.slice(end,end+size)===marker;
      const selected=value.slice(start,end);
      const matches=end-start>=2*size&&selected.startsWith(marker)&&selected.endsWith(marker);
      if(!hasMarkers&&!matches&&value.length+2*size>source.maxLength) return;
      source.focus();
      if(hasMarkers){
        source.setRangeText(selected,start-size,end+size,"select");
      }else if(matches){
        source.setRangeText(selected.slice(size,-size),start,end,"select");
      }else{
        source.setRangeText(marker+selected+marker,start,end,"select");
        source.setSelectionRange(start+size,end+size);
      }
      measure(source);
    }
    for(const source of sources){
      source.addEventListener("focus",()=>{currentSource=source;});
      source.addEventListener("input",()=>measure(source));
      source.addEventListener("keydown",event=>{
        if(!source.readOnly&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="b"){
          event.preventDefault();
          format("**");
        }
      });
      measure(source);
    }
    for(const button of formatButtons) button.addEventListener("click",()=>format(button.dataset.yearFormat));
    const updateFont=()=>board.style.setProperty("--board-font",`${font.value}px`);
    font.addEventListener("change",updateFont);
    updateFont();
    for(const button of modes) button.addEventListener("click",()=>{
      const next=button.dataset.mode;
      board.dataset.boardMode=next;
      for(const mode of modes) mode.setAttribute("aria-pressed",String(mode===button));
      for(const handle of handles) handle.tabIndex=next==="ink"?-1:0;
      for(const source of sources) source.readOnly=next==="ink";
      for(const control of formatButtons) control.disabled=next!=="text";
      if(next==="preview"){
        for(const source of sources) source.parentElement.querySelector(".prototype-year-preview").innerHTML=renderMarkdown(source.value);
      }
    });

    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    form.closest("dialog").addEventListener("close",()=>{
      observer.disconnect();
      cancelAnimationFrame(pendingFrame);
    },{once:true});
    resize();
  }

  function bind(form,initial,renderMarkdown){
    for(const dial of form.querySelectorAll("[data-score]")) bindGauge(dial,initial.scores[dial.dataset.score]);
    bindBoard(form,initial,renderMarkdown);
  }

  function collect(form,data){
    const scores=Object.fromEntries(Array.from(form.querySelectorAll("[data-score]"))
      .filter(dial=>dial.dataset.value!=="").map(dial=>[dial.dataset.score,Number(dial.dataset.value)]));
    return {
      identity:data.identity, title:data.title, questions:data.questions,
      years:Array.from({length:5},(_,index)=>form.elements.namedItem("year-"+index).value),
      ...boardDrafts.get(form), scores, fontSize:Number(data["board-font"])
    };
  }

  return {read,markup,bind,collect};
})();
