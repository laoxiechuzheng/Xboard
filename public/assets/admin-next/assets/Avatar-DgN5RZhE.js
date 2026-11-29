import{$t as e,A as t,Cn as n,L as r,Mn as i,Nn as a,O as o,Qn as s,R as c,Un as l,Vn as u,Xt as d,Zn as f,Zt as p,ar as m,d as h,fr as g,ht as _,in as v,kn as y,nn as b,rn as x,st as S,ut as C,vt as w,w as T,xn as E,yn as D,zn as O}from"./light-DR5DowoZ.js";import{X as k,lt as A}from"./discrete-DELtCV3k.js";import{a as j}from"./Tooltip-DZT37E-z.js";var M=h&&`loading`in document.createElement(`img`);function N(e={}){let{root:t=null}=e;return{hash:`${e.rootMargin||`0px 0px 0px 0px`}-${Array.isArray(e.threshold)?e.threshold.join(`,`):e.threshold??`0`}`,options:{...e,root:(typeof t==`string`?document.querySelector(t):t)||document.documentElement}}}var P=new WeakMap,F=new WeakMap,I=new WeakMap,L=(e,t,n)=>{if(!e)return()=>{};let r=N(t),{root:i}=r.options,a,o=P.get(i);o?a=o:(a=new Map,P.set(i,a));let s,c;a.has(r.hash)?(c=a.get(r.hash),c[1].has(e)||(s=c[0],c[1].add(e),s.observe(e))):(s=new IntersectionObserver(e=>{e.forEach(e=>{if(e.isIntersecting){let t=F.get(e.target),n=I.get(e.target);t&&t(),n&&(n.value=!0)}})},r.options),s.observe(e),c=[s,new Set([e])],a.set(r.hash,c));let l=!1,u=()=>{l||(F.delete(e),I.delete(e),l=!0,c[1].has(e)&&(c[0].unobserve(e),c[1].delete(e)),c[1].size<=0&&a.delete(r.hash),a.size||P.delete(i))};return F.set(e,u),I.set(e,n),u},R=w(`n-avatar-group`),z=p(`avatar`,`
 width: var(--n-merged-size);
 height: var(--n-merged-size);
 color: #FFF;
 font-size: var(--n-font-size);
 display: inline-flex;
 position: relative;
 overflow: hidden;
 text-align: center;
 border: var(--n-border);
 border-radius: var(--n-border-radius);
 --n-merged-color: var(--n-color);
 background-color: var(--n-merged-color);
 transition:
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
`,[x(d(`&`,`--n-merged-color: var(--n-color-modal);`)),v(d(`&`,`--n-merged-color: var(--n-color-popover);`)),d(`img`,`
 width: 100%;
 height: 100%;
 `),e(`text`,`
 white-space: nowrap;
 display: inline-block;
 position: absolute;
 left: 50%;
 top: 50%;
 `),p(`icon`,`
 vertical-align: bottom;
 font-size: calc(var(--n-merged-size) - 6px);
 `),e(`text`,`line-height: 1.25`)]),B=[`src`],V={...r.props,size:[String,Number],src:String,circle:{type:Boolean,default:void 0},objectFit:String,round:{type:Boolean,default:void 0},bordered:{type:Boolean,default:void 0},onError:Function,fallbackSrc:String,intersectionObserverOptions:Object,lazy:Boolean,onLoad:Function,renderPlaceholder:Function,renderFallback:Function,imgProps:Object,color:String},H=y({name:`Avatar`,props:V,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=_(e),i=m(!1),o=null,l=m(null),d=m(null),p=()=>{let{value:e}=l;if(e&&(o===null||o!==e.innerHTML)){o=e.innerHTML;let{value:t}=d;if(t){let{offsetWidth:n,offsetHeight:r}=t,{offsetWidth:i,offsetHeight:a}=e,o=.9,s=Math.min(n/i*o,r/a*o,1);e.style.transform=`translateX(-50%) translateY(-50%) scale(${s})`}}},h=a(R,null),g=D(()=>{let{size:t}=e;if(t)return t;let{size:n}=h||{};return n||`medium`}),v=r(`Avatar`,`-avatar`,z,k,e,t),y=a(j,null),x=D(()=>{if(h)return!0;let{round:t,circle:n}=e;return t!==void 0||n!==void 0?t||n:y?y.roundRef.value:!1}),S=D(()=>h?!0:e.bordered||!1),C=D(()=>{let t=g.value,n=x.value,r=S.value,{color:i}=e,{self:{borderRadius:a,fontSize:o,color:s,border:c,colorModal:l,colorPopover:u},common:{cubicBezierEaseInOut:d}}=v.value,f;return f=typeof t==`number`?`${t}px`:v.value.self[b(`height`,t)],{"--n-font-size":o,"--n-border":r?c:`none`,"--n-border-radius":n?`50%`:a,"--n-color":i||s,"--n-color-modal":i||l,"--n-color-popover":i||u,"--n-bezier":d,"--n-merged-size":`var(--n-avatar-size-override, ${f})`}}),w=n?c(`avatar`,D(()=>{let t=g.value,n=x.value,r=S.value,{color:i}=e,a=``;return t&&(a+=typeof t==`number`?`a${t}`:t[0]),n&&(a+=`b`),r&&(a+=`c`),i&&(a+=T(i)),a}),C,e):void 0,E=m(!e.lazy);u(()=>{if(e.lazy&&e.intersectionObserverOptions){let t,n=s(()=>{t?.(),t=void 0,e.lazy&&(t=L(d.value,e.intersectionObserverOptions,E))});O(()=>{n(),t?.()})}}),f(()=>e.src||e.imgProps?.src,()=>{i.value=!1});let A=m(!e.lazy);return{textRef:l,selfRef:d,mergedRoundRef:x,mergedClsPrefix:t,fitTextTransform:p,cssVars:n?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender,hasLoadError:i,shouldStartLoading:E,loaded:A,mergedOnError:t=>{if(!E.value)return;i.value=!0;let{onError:n,imgProps:{onError:r}={}}=e;n?.(t),r?.(t)},mergedOnLoad:t=>{let{onLoad:n,imgProps:{onLoad:r}={}}=e;n?.(t),r?.(t),A.value=!0}}},render(){let{$slots:e,src:r,mergedClsPrefix:a,lazy:s,onRender:c,loaded:u,hasLoadError:d,imgProps:f={}}=this;c?.();let p,m=!u&&!d&&(this.renderPlaceholder?this.renderPlaceholder():this.$slots.placeholder?.());return p=this.hasLoadError?this.renderFallback?this.renderFallback():o(e.fallback,()=>[(l(),n(`img`,{src:this.fallbackSrc,style:g({objectFit:this.objectFit})},null,12,B))]):t(e.default,e=>{if(e)return l(),E(A,{key:1,onResize:this.fitTextTransform},{default:()=>(l(),n(`span`,{ref:`textRef`,class:S(`${a}-avatar__text`)},[C(()=>e)],2))},1032,[`onResize`]);if(r||f.src){let e=this.src||f.src;return i(`img`,{...f,loading:M&&!this.intersectionObserverOptions&&s?`lazy`:`eager`,src:s&&this.intersectionObserverOptions?this.shouldStartLoading?e:void 0:e,"data-image-src":e,onLoad:this.mergedOnLoad,onError:this.mergedOnError,style:[f.style||``,{objectFit:this.objectFit},m?{height:`0`,width:`0`,visibility:`hidden`,position:`absolute`}:``]})}}),l(),n(`span`,{ref:`selfRef`,class:S([`${a}-avatar`,this.themeClass]),style:g(this.cssVars)},[C(()=>p),C(()=>s&&m)],6)}});export{H as t};