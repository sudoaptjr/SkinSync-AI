document.addEventListener('DOMContentLoaded',()=>{
  if(window.SkinSyncAPI&&!window.SkinSyncAPI.requireAuth())return;
  const $=id=>document.getElementById(id);
  const videoEl=$('camera-feed'),canvasEl=$('capture-canvas'),galleryInput=$('gallery-input'),
    pill=$('detection-status-pill'),icon=$('detection-status-icon'),text=$('detection-status-text'),
    guide=$('detection-guide-text'),box=$('detection-box'),flashBtn=$('flash-toggle-btn'),
    flashIcon=$('flash-icon'),galleryBtn=$('gallery-btn'),shutterBtn=$('shutter-btn'),
    flipBtn=$('flip-camera-btn'),toastEl=$('toast'),
    zSlider=$('zoom-slider'),zReset=$('zoom-reset-btn'),zIn=$('zoom-in-btn'),zOut=$('zoom-out-btn');
  let stream=null,facing='user',flash=false,detected=false,tTimer=null,hwZoom=false,zMin=1,zMax=3,zVal=1;
  let mpDet=null,natDet=null,detReady=false,detLoop=null,detBusy=false,lastSeen=0,faceCount=0;
  const detCv=document.createElement('canvas'),detCtx=detCv.getContext('2d',{willReadFrequently:true});
  const toast=m=>{if(!toastEl)return;toastEl.textContent=m;toastEl.hidden=false;clearTimeout(tTimer);tTimer=setTimeout(()=>toastEl.hidden=true,2800);};
  const setDetUI=(ok,pMsg,gMsg,warn=false)=>{
    detected=Boolean(ok);
    pill?.classList.toggle('is-detected',detected);
    pill?.classList.toggle('is-warning',Boolean(warn));
    box?.classList.toggle('is-detected',detected);
    box?.classList.toggle('is-warning',Boolean(warn));
    shutterBtn?.classList.toggle('is-locked',!detected);
    shutterBtn?.classList.toggle('is-ready',detected);
    shutterBtn?.setAttribute('aria-disabled',String(!detected));
    if(icon)icon.textContent=detected?'check_circle':(warn?'warning':'center_focus_weak');
    if(text)text.textContent=pMsg||(detected?'1 Wajah Terdeteksi':'Mencari wajah...');
    if(guide)guide.textContent=gMsg||(detected?'Wajah pas ? Ketuk tombol kamera untuk scan':'Posisikan 1 wajah di dalam kotak hingga berwarna hijau');
  };
  const initDetector=async()=>{
    setDetUI(false,'Memuat detektor AI...','Menyiapkan pendeteksi wajah otomatis...');
    const urls=[
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm'
    ];
    let mod=null;
    for(const u of urls){try{mod=await import(u);if(mod?.FilesetResolver&&mod?.FaceDetector)break;}catch{}}
    if(mod?.FilesetResolver&&mod?.FaceDetector){
      try{
        const vision=await mod.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
        const model='https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
        try{mpDet=await mod.FaceDetector.createFromOptions(vision,{baseOptions:{modelAssetPath:model,delegate:'GPU'},runningMode:'IMAGE',minDetectionConfidence:0.55});}
        catch{mpDet=await mod.FaceDetector.createFromOptions(vision,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'IMAGE',minDetectionConfidence:0.55});}
        detReady=true;setDetUI(false,'Mencari wajah...','Arahkan wajah ke dalam kotak hingga berwarna hijau');return;
      }catch{}
    }
    if('FaceDetector' in window){
      try{natDet=new window.FaceDetector({fastMode:true,maxDetectedFaces:3});detReady=true;setDetUI(false,'Mencari wajah...','Arahkan wajah ke dalam kotak hingga berwarna hijau');return;}catch{}
    }
    setDetUI(false,'Detektor gagal dimuat','Pastikan koneksi internet aktif lalu muat ulang');
    toast('Gagal memuat detektor wajah. Cek koneksi internet.');
  };
  const detPromise=initDetector();
  const detectFaces=async(cv)=>{
    if(mpDet){const r=mpDet.detect(cv);return (r?.detections||[]).map(d=>({x:d.boundingBox.originX,y:d.boundingBox.originY,w:d.boundingBox.width,h:d.boundingBox.height,s:d.categories?.[0]?.score??1}));}
    if(natDet){const r=await natDet.detect(cv);return (r||[]).map(d=>({x:d.boundingBox.x,y:d.boundingBox.y,w:d.boundingBox.width,h:d.boundingBox.height,s:1}));}
    return [];
  };
  const stop=()=>{if(detLoop){clearInterval(detLoop);detLoop=null;}if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}detected=false;faceCount=0;};
  const applyZoom=v=>{
    zVal=Math.round(Math.max(zMin,Math.min(zMax,Number(v)||1))*10)/10;
    if(zSlider)zSlider.value=String(zVal);
    if(zReset)zReset.textContent=zVal.toFixed(1)+'x';
    const tr=stream?.getVideoTracks()[0];
    if(hwZoom&&tr){tr.applyConstraints({advanced:[{zoom:zVal}]}).catch(()=>{});videoEl.style.transform=facing==='user'?'scaleX(-1)':'none';}
    else{videoEl.style.transform=(facing==='user'?'scaleX(-1) ':'')+'scale('+zVal+')';}
  };
  const goResult=u=>{sessionStorage.removeItem('skinsync_last_scan');sessionStorage.setItem('skinsync_pending_capture',u);sessionStorage.setItem('skinsync_last_capture',u);stop();window.location.href='scan-result.html';};
  const checkLive=async()=>{
    if(detBusy||!detReady||!stream||!videoEl.videoWidth||videoEl.readyState<2)return;
    detBusy=true;
    try{
      const vw=videoEl.videoWidth,vh=videoEl.videoHeight,dz=(!hwZoom&&zVal>1)?zVal:1;
      const sw=vw/dz,sh=vh/dz,sx=(vw-sw)/2,sy=(vh-sh)/2,sc=Math.min(1,320/Math.max(sw,sh));
      detCv.width=Math.max(1,Math.round(sw*sc));detCv.height=Math.max(1,Math.round(sh*sc));
      detCtx.drawImage(videoEl,sx,sy,sw,sh,0,0,detCv.width,detCv.height);
      const faces=(await detectFaces(detCv)).filter(f=>f.s>=0.48&&(f.w/detCv.width)>=0.08).sort((a,b)=>b.w*b.h-a.w*a.h);
      faceCount=faces.length;
      if(faceCount>1){
        lastSeen=0;
        setDetUI(false,'Terdeteksi '+faceCount+' wajah','Scan hanya untuk 1 wajah ? Pastikan hanya wajah Anda di kamera',true);
        return;
      }
      const f=faces[0];
      if(!f||f.s<0.55){if(Date.now()-lastSeen>450)setDetUI(false,'Wajah tidak terdeteksi','Arahkan 1 wajah ke dalam kotak hingga berwarna hijau',false);return;}
      const wr=f.w/detCv.width,cx=(f.x+f.w/2)/detCv.width,cy=(f.y+f.h/2)/detCv.height;
      if(wr<0.16){setDetUI(false,'Wajah terlalu jauh','Dekatkan wajah ke dalam kotak kamera',false);return;}
      if(wr>0.94){setDetUI(false,'Wajah terlalu dekat','Sedikit jauhkan wajah dari kamera',false);return;}
      if(cx<0.2||cx>0.8||cy<0.15||cy>0.85){setDetUI(false,'Posisi belum pas','Posisikan wajah di tengah kotak kamera',false);return;}
      lastSeen=Date.now();
      setDetUI(true,'1 Wajah Terdeteksi','Wajah pas ? Ketuk tombol kamera untuk scan',false);
    }catch{}finally{detBusy=false;}
  };
  const renderImg=(img,maxD,q)=>{
    const sc=Math.min(1,maxD/Math.max(img.width,img.height));
    canvasEl.width=Math.max(1,Math.round(img.width*sc));canvasEl.height=Math.max(1,Math.round(img.height*sc));
    canvasEl.getContext('2d').drawImage(img,0,0,canvasEl.width,canvasEl.height);
    return canvasEl.toDataURL('image/jpeg',q);
  };
  const loadGallery=file=>{
    toast('Memeriksa wajah pada foto galeri...');
    const u=URL.createObjectURL(file),img=new Image();
    img.onload=async()=>{
      URL.revokeObjectURL(u);
      try{
        let dataUrl;
        try{dataUrl=renderImg(img,1024,0.84);}catch{dataUrl=renderImg(img,720,0.72);}
        await detPromise;
        if(!detReady){toast('Detektor wajah belum siap. Cek internet lalu coba lagi.');return;}
        const faces=(await detectFaces(canvasEl)).filter(f=>f.s>=0.48&&(f.w/canvasEl.width)>=0.08);
        if(!faces.length){toast('Wajah tidak terdeteksi! Pilih foto 1 wajah yang jelas.');return;}
        if(faces.length>1){toast('Terdeteksi '+faces.length+' wajah! Foto galeri hanya boleh memuat 1 wajah.');return;}
        toast('1 wajah terdeteksi! Mengirim untuk analisis...');
        goResult(dataUrl);
      }catch{
        toast('Gagal memproses foto galeri. Coba pilih foto lain.');
      }
    };
    img.onerror=()=>{URL.revokeObjectURL(u);toast('Gagal membaca foto. Gunakan JPG/PNG/WEBP.');};
    img.src=u;
  };
  const startCamera=async()=>{
    if(!navigator.mediaDevices?.getUserMedia){toast('Kamera tidak didukung. Pilih foto dari galeri.');return;}
    stop();
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}},audio:false});
      videoEl.srcObject=stream;await videoEl.play().catch(()=>{});
      const caps=stream.getVideoTracks()[0]?.getCapabilities?.();
      if(caps?.zoom&&caps.zoom.max>caps.zoom.min){hwZoom=true;zMin=Number(caps.zoom.min);zMax=Math.min(Number(caps.zoom.max),4);}
      else{hwZoom=false;zMin=1;zMax=3;}
      if(zSlider){zSlider.min=String(zMin);zSlider.max=String(zMax);zSlider.step='0.1';}
      applyZoom(Math.max(zMin,Math.min(1,zMax)));
      if(detReady)setDetUI(false,'Mencari wajah...','Arahkan wajah ke dalam kotak hingga berwarna hijau');
      detLoop=setInterval(checkLive,200);
    }catch{toast('Izin kamera belum aktif. Pilih foto dari galeri.');}
  };
  zSlider?.addEventListener('input',e=>applyZoom(e.target.value));
  zIn?.addEventListener('click',()=>applyZoom(zVal+0.3));
  zOut?.addEventListener('click',()=>applyZoom(zVal-0.3));
  zReset?.addEventListener('click',()=>applyZoom(Math.max(zMin,Math.min(1,zMax))));
  flashBtn?.addEventListener('click',async()=>{
    flash=!flash;flashBtn.setAttribute('aria-pressed',String(flash));if(flashIcon)flashIcon.textContent=flash?'flash_off':'flash_on';
    const tr=stream?.getVideoTracks()[0];
    if(tr?.getCapabilities?.()?.torch){try{await tr.applyConstraints({advanced:[{torch:flash}]});}catch{toast('Flash tidak didukung mode ini.');}}
  });
  flipBtn?.addEventListener('click',()=>{facing=facing==='user'?'environment':'user';flash=false;if(flashIcon)flashIcon.textContent='flash_on';startCamera();});
  shutterBtn?.addEventListener('click',()=>{
    if(!stream||!videoEl.videoWidth){toast('Kamera belum aktif. Pilih foto dari galeri.');return;}
    if(!detReady){toast('Detektor wajah masih dimuat, tunggu sebentar...');return;}
    if(faceCount>1){toast('Terdeteksi '+faceCount+' wajah! Scan hanya untuk 1 wajah.');return;}
    if(!detected){toast('Wajah belum terdeteksi! Arahkan 1 wajah ke kotak hingga berwarna hijau.');return;}
    const vw=videoEl.videoWidth,vh=videoEl.videoHeight,dz=(!hwZoom&&zVal>1)?zVal:1;
    const sw=vw/dz,sh=vh/dz,sx=(vw-sw)/2,sy=(vh-sh)/2,sc=Math.min(1,1024/Math.max(sw,sh));
    canvasEl.width=Math.max(1,Math.round(sw*sc));canvasEl.height=Math.max(1,Math.round(sh*sc));
    const ctx=canvasEl.getContext('2d');ctx.save();
    if(facing==='user'){ctx.translate(canvasEl.width,0);ctx.scale(-1,1);}
    ctx.drawImage(videoEl,sx,sy,sw,sh,0,0,canvasEl.width,canvasEl.height);ctx.restore();
    try{goResult(canvasEl.toDataURL('image/jpeg',0.84));}catch{toast('Gagal menyimpan foto.');}
  });
  galleryBtn?.addEventListener('click',()=>{if(galleryInput){galleryInput.value='';galleryInput.click();}});
  galleryInput?.addEventListener('change',e=>{const f=e.target.files?.[0];if(f)loadGallery(f);});
  window.addEventListener('beforeunload',stop);
  startCamera();
});
