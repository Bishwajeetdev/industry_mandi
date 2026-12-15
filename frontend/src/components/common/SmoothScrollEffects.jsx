import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLenis } from "lenis/react";

const visible = el => el.getClientRects().length > 0;
const focusable = 'a[href],button:not(:disabled),input:not(:disabled),textarea,select,summary,[tabindex="0"]';
const overlays = '[aria-modal="true"],.db-modal,.fixed.inset-0.z-50.flex:not([role=presentation])';

export default function SmoothScrollEffects() {
  const location = useLocation();
  const lenis = useLenis();
  useLayoutEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    const offset = -(document.querySelector(".im-header")?.offsetHeight || 0);
    if (lenis) lenis.scrollTo(target || 0,{offset:target?offset:0,immediate:!target,force:true});
    else window.scrollTo(0,target ? target.getBoundingClientRect().top + window.scrollY + offset : 0);
  }, [location.key,location.hash,lenis]);

  useEffect(() => {
    let active, previous, overflow;
    function sync(){
      const modal = [...document.querySelectorAll(overlays)].filter(visible).at(-1);
      if (modal === active) return;
      if (active) {
        document.documentElement.style.overflow = overflow;
        lenis?.start();
        previous?.focus?.({preventScroll:true});
      }
      active = modal;
      if (!active) return;
      previous = document.activeElement;
      overflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      active.dataset.lenisPrevent = "";
      lenis?.stop();
      if (!active.contains(previous)) [...active.querySelectorAll(focusable)].find(visible)?.focus({preventScroll:true});
    }
    const observer = new MutationObserver(sync);
    window.addEventListener("resize",sync);
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","aria-modal"]});
    sync();
    function keyboard(e){
      if (!active) return;
      if(e.key==="Escape" && !active.matches('.confirmation-modal')){
        active.querySelector('button[aria-label^="close" i],.db-modal-close')?.click();
      }
      if(e.key!=="Tab") return;
      const nodes=[...active.querySelectorAll(focusable)].filter(visible);
      if(!nodes.length) return;
      if(!active.contains(document.activeElement) || document.activeElement===(e.shiftKey?nodes[0]:nodes.at(-1))){
        e.preventDefault();
        (e.shiftKey?nodes.at(-1):nodes[0]).focus();
      }
    }
    document.addEventListener("keydown",keyboard);
    return ()=>{
      observer.disconnect();
      window.removeEventListener("resize",sync);
      document.removeEventListener("keydown",keyboard);
      if(active){document.documentElement.style.overflow=overflow;lenis?.start()}
    };
  },[lenis]);
  return null;
}
