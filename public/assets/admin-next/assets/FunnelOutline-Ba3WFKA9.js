import{$t as e,Cn as t,D as n,Dn as r,In as i,L as a,O as o,R as s,T as c,Un as l,Vn as u,Xt as d,Zn as f,Zt as p,ar as m,bn as h,c as g,cn as _,cr as v,dt as y,en as b,fr as x,ht as S,kn as C,l as w,nn as T,pt as E,sn as D,st as O,ut as k,v as A,w as j,xn as M,yn as N,z as P}from"./light-DR5DowoZ.js";import{Z as F}from"./discrete-DELtCV3k.js";import{o as I}from"./PageContainer-DgDrOAMg.js";var L=C({name:`SlotMachineNumber`,props:{clsPrefix:{type:String,required:!0},value:{type:[Number,String],required:!0},oldOriginalNumber:{type:Number,default:void 0},newOriginalNumber:{type:Number,default:void 0}},setup(e){let n=m(null),r=m(e.value),a=m(e.value),o=m(`up`),s=m(!1),c=N(()=>s.value?`${e.clsPrefix}-base-slot-machine-current-number--${o.value}-scroll`:null),u=N(()=>s.value?`${e.clsPrefix}-base-slot-machine-old-number--${o.value}-scroll`:null);f(v(e,`value`),(e,t)=>{r.value=t,a.value=e,i(d)});function d(){let t=e.newOriginalNumber,n=e.oldOriginalNumber;n!==void 0&&t!==void 0&&(t>n?p(`up`):n>t&&p(`down`))}function p(e){o.value=e,s.value=!1,i(()=>{n.value?.offsetWidth,s.value=!0})}return()=>{let{clsPrefix:i}=e;return l(),t(`span`,{ref:n,class:O(`${i}-base-slot-machine-number`)},[r.value===null?k(()=>null):(l(),t(`span`,{key:0,class:O([`${i}-base-slot-machine-old-number ${i}-base-slot-machine-old-number--top`,u.value])},[k(()=>r.value)],2)),h(`span`,{class:O([`${i}-base-slot-machine-current-number`,c.value])},[h(`span`,{ref:`numberWrapper`,class:O([`${i}-base-slot-machine-current-number__inner`,typeof e.value!=`number`&&`${i}-base-slot-machine-current-number__inner--not-number`])},[k(()=>a.value)],2)],2),r.value===null?k(()=>null):(l(),t(`span`,{key:2,class:O([`${i}-base-slot-machine-old-number ${i}-base-slot-machine-old-number--bottom`,u.value])},[k(()=>r.value)],2))],2)}}}),{cubicBezierEaseOut:R}=E;function z({duration:e=`.2s`}={}){return[d(`&.fade-up-width-expand-transition-leave-active`,{transition:`
 opacity ${e} ${R},
 max-width ${e} ${R},
 transform ${e} ${R}
 `}),d(`&.fade-up-width-expand-transition-enter-active`,{transition:`
 opacity ${e} ${R},
 max-width ${e} ${R},
 transform ${e} ${R}
 `}),d(`&.fade-up-width-expand-transition-enter-to`,{opacity:1,transform:`translateX(0) translateY(0)`}),d(`&.fade-up-width-expand-transition-enter-from`,{maxWidth:`0 !important`,opacity:0,transform:`translateY(60%)`}),d(`&.fade-up-width-expand-transition-leave-from`,{opacity:1,transform:`translateY(0)`}),d(`&.fade-up-width-expand-transition-leave-to`,{maxWidth:`0 !important`,opacity:0,transform:`translateY(60%)`})]}var B=d([d(`@keyframes n-base-slot-machine-fade-up-in`,`
 from {
 transform: translateY(60%);
 opacity: 0;
 }
 to {
 transform: translateY(0);
 opacity: 1;
 }
 `),d(`@keyframes n-base-slot-machine-fade-down-in`,`
 from {
 transform: translateY(-60%);
 opacity: 0;
 }
 to {
 transform: translateY(0);
 opacity: 1;
 }
 `),d(`@keyframes n-base-slot-machine-fade-up-out`,`
 from {
 transform: translateY(0%);
 opacity: 1;
 }
 to {
 transform: translateY(-60%);
 opacity: 0;
 }
 `),d(`@keyframes n-base-slot-machine-fade-down-out`,`
 from {
 transform: translateY(0%);
 opacity: 1;
 }
 to {
 transform: translateY(60%);
 opacity: 0;
 }
 `),p(`base-slot-machine`,`
 overflow: hidden;
 white-space: nowrap;
 display: inline-block;
 height: 18px;
 line-height: 18px;
 `,[p(`base-slot-machine-number`,`
 display: inline-block;
 position: relative;
 height: 18px;
 width: .6em;
 max-width: .6em;
 `,[z({duration:`.2s`}),w({duration:`.2s`,delay:`0s`}),p(`base-slot-machine-old-number`,`
 display: inline-block;
 opacity: 0;
 position: absolute;
 left: 0;
 right: 0;
 `,[b(`top`,{transform:`translateY(-100%)`}),b(`bottom`,{transform:`translateY(100%)`}),b(`down-scroll`,{animation:`n-base-slot-machine-fade-down-out .2s cubic-bezier(0, 0, .2, 1)`,animationIterationCount:1}),b(`up-scroll`,{animation:`n-base-slot-machine-fade-up-out .2s cubic-bezier(0, 0, .2, 1)`,animationIterationCount:1})]),p(`base-slot-machine-current-number`,`
 display: inline-block;
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 right: 0;
 opacity: 1;
 transform: translateY(0);
 width: .6em;
 `,[b(`down-scroll`,{animation:`n-base-slot-machine-fade-down-in .2s cubic-bezier(0, 0, .2, 1)`,animationIterationCount:1}),b(`up-scroll`,{animation:`n-base-slot-machine-fade-up-in .2s cubic-bezier(0, 0, .2, 1)`,animationIterationCount:1}),e(`inner`,`
 display: inline-block;
 position: absolute;
 right: 0;
 top: 0;
 width: .6em;
 `,[b(`not-number`,`
 right: unset;
 left: 0;
 `)])])])])]),V=C({name:`BaseSlotMachine`,props:{clsPrefix:{type:String,required:!0},value:{type:[Number,String],default:0},max:{type:Number,default:void 0},appeared:{type:Boolean,required:!0}},setup(e){y(`-base-slot-machine`,B,v(e,`clsPrefix`));let n=m(),i=m(),a=N(()=>{if(typeof e.value==`string`)return[];if(e.value<1)return[0];let t=[],n=e.value;for(e.max!==void 0&&(n=Math.min(e.max,n));n>=1;)t.push(n%10),n/=10,n=Math.floor(n);return t.reverse(),t});return f(v(e,`value`),(e,t)=>{typeof e==`string`?(i.value=void 0,n.value=void 0):typeof t==`string`?(i.value=e,n.value=void 0):(i.value=e,n.value=t)}),()=>{let{value:o,clsPrefix:s}=e;return typeof o==`number`?(l(),t(`span`,{key:1,class:O(`${s}-base-slot-machine`)},[r(_,{name:`fade-up-width-expand-transition`,tag:`span`},{default:()=>a.value.map((e,t)=>(l(),M(L,{clsPrefix:s,key:a.value.length-t-1,oldOriginalNumber:n.value,newOriginalNumber:i.value,value:e},null,8,[`clsPrefix`,`oldOriginalNumber`,`newOriginalNumber`,`value`])))},1024),r(A,{key:`+`,width:!0},{default:()=>e.max!==void 0&&e.max<o?(l(),M(L,{key:2,clsPrefix:s,value:`+`},null,8,[`clsPrefix`])):null},1024)],2)):(l(),t(`span`,{key:3,class:O(`${s}-base-slot-machine`)},[k(()=>o)],2))}}});function H(e){let{errorColor:t,infoColor:n,successColor:r,warningColor:i,fontFamily:a}=e;return{color:t,colorInfo:n,colorSuccess:r,colorError:t,colorWarning:i,fontSize:`12px`,fontFamily:a}}var U={name:`Badge`,common:P,self:H},W=d([d(`@keyframes badge-wave-spread`,{from:{boxShadow:`0 0 0.5px 0px var(--n-ripple-color)`,opacity:.6},to:{boxShadow:`0 0 0.5px 4.5px var(--n-ripple-color)`,opacity:0}}),p(`badge`,`
 display: inline-flex;
 position: relative;
 vertical-align: middle;
 font-family: var(--n-font-family);
 `,[b(`as-is`,[p(`badge-sup`,{position:`static`,transform:`translateX(0)`},[F({transformOrigin:`left bottom`,originalTransform:`translateX(0)`})])]),b(`dot`,[p(`badge-sup`,`
 height: 8px;
 width: 8px;
 padding: 0;
 min-width: 8px;
 left: 100%;
 bottom: calc(100% - 4px);
 `,[d(`::before`,`border-radius: 4px;`)])]),p(`badge-sup`,`
 background: var(--n-color);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 color: #FFF;
 position: absolute;
 height: 18px;
 line-height: 18px;
 border-radius: 9px;
 padding: 0 6px;
 text-align: center;
 font-size: var(--n-font-size);
 transform: translateX(-50%);
 left: 100%;
 bottom: calc(100% - 9px);
 font-variant-numeric: tabular-nums;
 z-index: 2;
 display: flex;
 align-items: center;
 `,[F({transformOrigin:`left bottom`,originalTransform:`translateX(-50%)`}),p(`base-wave`,{zIndex:1,animationDuration:`2s`,animationIterationCount:`infinite`,animationDelay:`1s`,animationTimingFunction:`var(--n-ripple-bezier)`,animationName:`badge-wave-spread`}),d(`&::before`,`
 opacity: 0;
 transform: scale(1);
 border-radius: 9px;
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)])])]),G=[`title`],K={...a.props,value:[String,Number],max:Number,dot:Boolean,type:{type:String,default:`default`},show:{type:Boolean,default:!0},showZero:Boolean,processing:Boolean,color:String,offset:Array},q=C({name:`Badge`,props:K,setup(e,{slots:t}){let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedRtlRef:o}=S(e),l=a(`Badge`,`-badge`,W,U,e,r),d=m(!1),f=()=>{d.value=!0},p=()=>{d.value=!1},h=N(()=>e.show&&(e.dot||e.value!==void 0&&!(!e.showZero&&Number(e.value)<=0)||!n(t.value)));u(()=>{h.value&&(d.value=!0)});let g=c(`Badge`,o,r),_=N(()=>{let{type:t,color:n}=e,{common:{cubicBezierEaseInOut:r,cubicBezierEaseOut:i},self:{[T(`color`,t)]:a,fontFamily:o,fontSize:s}}=l.value;return{"--n-font-size":s,"--n-font-family":o,"--n-color":n||a,"--n-ripple-color":n||a,"--n-bezier":r,"--n-ripple-bezier":i}}),v=i?s(`badge`,N(()=>{let t=``,{type:n,color:r}=e;return n&&(t+=n[0]),r&&(t+=j(r)),t}),_,e):void 0,y=N(()=>{let{offset:t}=e;if(!t)return;let[n,r]=t,i=typeof n==`number`?`${n}px`:n,a=typeof r==`number`?`${r}px`:r;return{transform:`translate(calc(${g?.value?`50%`:`-50%`} + ${i}), ${a})`}});return{rtlEnabled:g,mergedClsPrefix:r,appeared:d,showBadge:h,handleAfterEnter:f,handleAfterLeave:p,cssVars:i?void 0:_,themeClass:v?.themeClass,onRender:v?.onRender,offsetStyle:y}},render(){let{mergedClsPrefix:e,onRender:n,themeClass:r,$slots:i}=this;n?.();let a=i.default?.();return l(),t(`div`,{class:O([`${e}-badge`,this.rtlEnabled&&`${e}-badge--rtl`,r,{[`${e}-badge--dot`]:this.dot,[`${e}-badge--as-is`]:!a}]),style:x(this.cssVars)},[k(()=>a),(l(),M(D,{name:`fade-in-scale-up-transition`,onAfterEnter:this.handleAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>this.showBadge?(l(),t(`sup`,{key:1,class:O(`${e}-badge-sup`),title:I(this.value),style:x(this.offsetStyle)},[k(()=>o(i.value,()=>[this.dot?null:(l(),M(V,{key:2,clsPrefix:e,appeared:this.appeared,max:this.max,value:this.value},null,8,[`clsPrefix`,`appeared`,`max`,`value`]))])),this.processing?(l(),M(g,{key:0,clsPrefix:e},null,8,[`clsPrefix`])):k(()=>null)],14,G)):null},1032,[`onAfterEnter`,`onAfterLeave`]))],6)}}),J={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},Y=C({name:`FunnelOutline`,render:function(e,n){return l(),t(`svg`,J,n[0]||=[h(`path`,{d:`M35.4 87.12l168.65 196.44A16.07 16.07 0 0 1 208 294v119.32a7.93 7.93 0 0 0 5.39 7.59l80.15 26.67A7.94 7.94 0 0 0 304 440V294a16.07 16.07 0 0 1 4-10.44L476.6 87.12A14 14 0 0 0 466 64H46.05A14 14 0 0 0 35.4 87.12z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}});export{q as n,Y as t};