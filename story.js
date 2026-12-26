(() => {
  if (location.origin !== 'https://www.instagram.com' || globalThis.storyUploadToolForInstagram?.isConnected) return;
  const host = globalThis.storyUploadToolForInstagram = document.createElement('div');
  document.documentElement.append(host);
  const root = host.attachShadow({mode:'closed'});
  root.innerHTML = `<style>
  :host{all:initial}
  dialog{box-sizing:border-box;background:#141519;color:white;border:1px solid #393b40;border-radius:24px;padding:22px;width:min(390px,94vw);max-height:95dvh;overflow:auto;font:15px/1.4 system-ui;box-shadow:0 16px 70px #0008}
  dialog::backdrop{background:#080910b8;backdrop-filter:blur(6px)}
  header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
  header{font-size:21px;font-weight:650;letter-spacing:-.6px}
  button{font:600 14px system-ui;color:white;background:#303136;border:0;border-radius:13px;cursor:pointer;padding:13px 15px}
  button:hover{filter:brightness(1.15)} button:disabled{opacity:.45;cursor:default}
  #close{border-radius:50%;padding:0;width:32px;height:32px;font-size:20px}
  #share{background:#c2f79a;color:#16200e;flex:1}
  #pick{width:100%;height:32vh;border:1px dashed #76787f;background:#1c1e23;font-size:17px}
  #pick span{display:block;font-size:13px;color:#b8bbc3;margin-top:8px;font-weight:400}
  section{margin:18px 0;background:#090a0c;border-radius:14px;overflow:hidden}
  video{display:block;width:100%;height:min(46vh,490px);object-fit:contain}
  [hidden]{display:none!important}
  p{color:#c7c9d1;font-size:13px;margin:12px 0;overflow-wrap:anywhere}
  #info{color:#c2f79a;font-variant-numeric:tabular-nums}
  </style>
  <dialog aria-label="Story Upload Tool for Instagram">
  <header>Story Upload Tool for Instagram<button id="close" aria-label="Close">×</button></header>
  <input type="file" hidden accept=".mp4,video/mp4">
  <section><button id="pick">Choose a video<span>MP4 · Up to 60 seconds</span></button>
  <video hidden controls playsinline preload="auto"></video></section>
  <p id="info"></p>
  <p role="status">Preview locally. Only Share sends your video to Instagram.</p>
  <footer hidden><button id="change">Replace</button><button id="share">Share to your story</button></footer>
  </dialog>`;
  const el = s => root.querySelector(s);
  const dialog = el('dialog'), input = el('input'), video = el('video'), share = el('#share');
  const status = msg => el('[role=status]').textContent = msg;
  let url, busy = false, account, cover;
  const cookie = key => document.cookie.split(/; */).find(x => x.startsWith(key+'='))?.slice(key.length+1);
  dialog.showModal();
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  dialog.onclose = () => { video.pause(); if(url) URL.revokeObjectURL(url); host.remove(); };
  el('#close').onclick = () => dialog.close();
  el('#pick').onclick = el('#change').onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    video.hidden = el('footer').hidden = true;
    el('#pick').hidden = true;
    el('#info').textContent = '';
    status('Reading video…');
    try {
      if (!/\.mp4$/i.test(file.name)) throw Error('Choose an MP4 file.');
      await new Promise((resolve,reject) => {
        video.onloadeddata = resolve;
        video.onerror = () => reject(Error('Cannot play this file. Choose an H.264 MP4.'));
        video.src = url;
      });
      const {videoWidth:w, videoHeight:h, duration:d} = video;
      if (!(w && h && d > 0 && d <= 60)) throw Error('Choose a playable video up to 60 seconds.');
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(video,0,0);
      cover = await new Promise(done => canvas.toBlob(done,'image/jpeg',.93));
      if (!cover) throw Error('Could not create the cover image.');
      account = cookie('ds_user_id');
      el('#info').textContent = file.name+' · '+w+' × '+h+' · '+d.toFixed(2)+' s';
      video.hidden = el('footer').hidden = false;
      share.disabled = !account || !cookie('csrftoken');
      status(share.disabled ? 'Sign in to Instagram, reload, then reopen Story Upload Tool for Instagram.' :
        'Shares to the current Instagram account’s usual Story audience. Original video, no watermark.');
    } catch(e) {
      status(e.message); input.value = ''; el('#pick').hidden = false;
    }
  };
  function checkAccount() {
    if (!account || cookie('ds_user_id') !== account || !cookie('csrftoken'))
      throw Error('Instagram login changed. Reload and check the account.');
  }
  async function send(path, body, extra = {}) {
    checkAccount();
    const response = await fetch(path, {
      method:'POST', mode:'same-origin', credentials:'same-origin', redirect:'error',
      signal:AbortSignal.timeout(120000), body,
      headers:{'X-CSRFToken':cookie('csrftoken'),'X-IG-App-ID':'936619743392459',
        'X-Requested-With':'XMLHttpRequest','X-ASBD-ID':'129477', ...extra}
    });
    const data = await response.json().catch(()=>null);
    if (response.status === 429) throw Error('Instagram rate limit. Wait before trying again.');
    if (response.status === 401 || response.status === 403) throw Error('Instagram refused access. Check your login and account alerts.');
    return {response,data};
  }
  share.onclick = async event => {
    if(!event.isTrusted || busy || share.disabled) return;
    busy = true;
    video.pause();
    el('#change').disabled = el('#close').disabled = share.disabled = true;
    const id = String(Date.now()), name = 'story_'+id;
    let publishing = false;
    async function upload(kind,file,params) {
      const {response,data} = await send('/rupload_ig'+kind+'/'+name,file,{
        'Content-Type':'application/octet-stream','Offset':'0','X-Entity-Name':name,
        'X-Entity-Length':String(file.size),'X-Entity-Type':kind==='video'?'video/mp4':'image/jpeg',
        'X-Instagram-Rupload-Params':JSON.stringify({media_type:2,upload_id:id,...params})
      });
      if (!response.ok || data?.status==='fail' || (!data?.upload_id && data?.status!=='ok'))
        throw Error('Instagram did not confirm the '+kind+' upload (HTTP '+response.status+').');
    }
    try {
      status('Uploading original video… Keep this tab open.');
      await upload('video',input.files[0],{'client-passthrough':'1',for_album:true,is_sidecar:'0',is_unified_video:'0'});
      status('Uploading the first frame as a cover…');
      await upload('photo',cover,{upload_media_width:video.videoWidth,upload_media_height:video.videoHeight});
      const length = video.duration.toFixed(3);
      const form = new URLSearchParams({upload_id:id,configure_mode:'1',poster_frame_index:'0',length,
        clips:JSON.stringify([{length:Number(length),source_type:'4'}])});
      publishing = true;
      for (let attempt=0; ; attempt++) {
        status('Instagram is processing your story…');
        const {response,data} = await send('/api/v1/media/configure_to_story/?video=1',form);
        if (response.ok && data?.status==='ok') {
          status('Instagram confirmed your story. Close this window to view it.');
          el('footer').hidden = true;
          break;
        }
        if (!/transcode not finished/i.test(data?.message || '') || attempt>=19)
          throw Error('Instagram did not confirm publication (HTTP '+response.status+').');
        await new Promise(done=>setTimeout(done,3000));
      }
    } catch(e) {
      status(e.message+(publishing?' Check your story before retrying to avoid duplicates.':' Nothing was published.'));
      el('footer').hidden = true;
    } finally {
      busy = false; el('#close').disabled = false;
    }
  };
})();
