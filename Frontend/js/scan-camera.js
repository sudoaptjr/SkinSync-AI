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
  const toast=m=>{if(!toastEl)return;toastEl.textContent=m;toastEl.hidden=false;clearTimeout(tTimer);tTimer=setTimeout(()=>toastEl.hidden=true,2800);};
  const stop=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}};
  const applyZoom=v=>{
    zVal=Math.round(Math.max(zMin,Math.min(zMax,Number(v)||1))*10)/10;
    if(zSlider)zSlider.value=String(zVal);
    if(zReset)zReset.textContent=zVal.toFixed(1)+'x';
    const tr=stream?.getVideoTracks()[0];
    if(hwZoom&&tr){tr.applyConstraints({advanced:[{zoom:zVal}]}).catch(()=>{});videoEl.style.transform=facing==='user'?'scaleX(-1)':'none';}
    else{videoEl.style.transform=(facing==='user'?'scaleX(-1) ':'')+'scale('+zVal+')';}
  };
  const goResult=u=>{sessionStorage.removeItem('skinsync_last_scan');sessionStorage.setItem('skinsync_pending_capture',u);sessionStorage.setItem('skinsync_last_capture',u);stop();window.location.href='scan-result.html';};
  const renderImg=(img,maxD,q)=>{
    const sc=Math.min(1,maxD/Math.max(img.width,img.height));
    canvasEl.width=Math.max(1,Math.round(img.width*sc));canvasEl.height=Math.max(1,Math.round(img.height*sc));
    canvasEl.getContext('2d').drawImage(img,0,0,canvasEl.width,canvasEl.height);
    return canvasEl.toDataURL('image/jpeg',q);
  };
  const loadGallery=file=>{
    toast('Memproses foto dari galeri...');
    const u=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{URL.revokeObjectURL(u);try{goResult(renderImg(img,1024,0.84));}catch{try{goResult(renderImg(img,720,0.72));}catch{toast('Foto terlalu besar, pilih foto lain.');}}};
    img.onerror=()=>{URL.revokeObjectURL(u);toast('Gagal membaca foto. Gunakan JPG/PNG/WEBP.');};
    img.src=u;
  };
  const toggleDet=()=>{
    detected=!detected;pill?.classList.toggle('is-detected',detected);box?.classList.toggle('is-detected',detected);
    if(icon)icon.textContent=detected?'check_circle':'center_focus_weak';
    if(text)text.textContent=detected?'Wajah Terdeteksi':'Mencari wajah...';
    if(guide)guide.textContent=detected?'Posisi wajah pas ? Ketuk kamera untuk scan':'Posisikan wajah di kotak ? Pastikan cahaya cukup';
  };
  pill?.addEventListener('click',toggleDet);box?.addEventListener('click',toggleDet);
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
    if(!stream||!videoEl.videoWidth){toast('Kamera belum aktif. Pilih foto dari galeri.');galleryInput?.click();return;}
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
