"use strict";(()=>{(function(){let t=document.currentScript,l=t?.getAttribute("data-base-url"),r=t?.src?new URL(t.src).origin:"",d=l||r;if(!d){console.error("[chat-widget] Could not determine the app origin. Add data-base-url to the <script> tag.");return}let n=60,p=360,s=520,i=!1,o=null;function b(){let e=document.createElement("style");e.textContent=`
      .cb-widget-bubble {
        position: fixed; bottom: 20px; right: 20px; width: ${n}px; height: ${n}px;
        border-radius: 50%; background: #2563eb; color: #fff; border: none; cursor: pointer;
        box-shadow: 0 4px 14px rgba(0,0,0,0.25); z-index: 999999; font-size: 26px; line-height: 1;
        display: flex; align-items: center; justify-content: center; padding: 0;
      }
      .cb-widget-bubble:hover { background: #1d4ed8; }
      .cb-widget-panel {
        position: fixed; bottom: ${n+30}px; right: 20px;
        width: ${p}px; height: ${s}px; max-height: calc(100vh - 120px);
        border-radius: 16px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.3);
        z-index: 999999; background: #fff; display: none;
      }
      .cb-widget-panel.cb-open { display: block; }
      .cb-widget-panel iframe { width: 100%; height: 100%; border: none; display: block; }
      @media (max-width: 480px) {
        .cb-widget-panel { width: calc(100vw - 24px); right: 12px; left: 12px; height: calc(100vh - 120px); }
      }
    `,document.head.appendChild(e)}function u(){let e=document.createElement("div");e.className="cb-widget-panel";let c=document.createElement("iframe");return c.src=`${d}/widget-frame`,c.title="Chat",e.appendChild(c),document.body.appendChild(e),e}function g(){i=!i,o||(o=u()),o.classList.toggle("cb-open",i)}function h(){let e=document.createElement("button");e.className="cb-widget-bubble",e.setAttribute("aria-label","Open chat"),e.textContent="\u{1F4AC}",e.addEventListener("click",g),document.body.appendChild(e)}function a(){b(),h()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",a):a()})();})();
