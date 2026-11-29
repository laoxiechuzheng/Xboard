import{Cn as e,Dn as t,L as n,Qn as r,R as i,Un as a,Xt as o,Zt as s,ar as c,bn as l,en as u,f as d,fr as f,ht as p,kn as m,nn as h,p as g,sn as _,st as v,ut as y,xn as b,yn as x}from"./light-DR5DowoZ.js";import{Vt as S,gt as C,m as w}from"./discrete-DELtCV3k.js";import{v as T}from"./Tooltip-DZT37E-z.js";var E=o([o(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),s(`spin-container`,`
 position: relative;
 `,[s(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[C()])]),s(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),s(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[u(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),s(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),s(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[u(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...n.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...g,strokeWidth:Number},k=m({name:`Spin`,props:O,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:a}=p(e),o=n(`Spin`,`-spin`,E,w,e,t),s=x(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:r}=o.value,{opacitySpinning:i,color:a,textColor:s}=r;return{"--n-bezier":n,"--n-opacity-spinning":i,"--n-size":typeof t==`number`?S(t):r[h(`size`,t)],"--n-color":a,"--n-text-color":s}}),l=a?i(`spin`,x(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),s,e):void 0,u=T(e,[`spinning`,`show`]),d=c(!1);return r(t=>{let n;if(u.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{d.value=!0},r),t(()=>{clearTimeout(n)});return}}d.value=u.value}),{mergedClsPrefix:t,active:d,mergedStrokeWidth:x(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return D[typeof n==`number`?`medium`:n]}),cssVars:a?void 0:s,themeClass:l?.themeClass,onRender:l?.onRender}},render(){let{$slots:n,mergedClsPrefix:r,description:i}=this,o=n.icon&&this.rotate,s=(i||n.description)&&(a(),e(`div`,{class:v(`${r}-spin-description`)},[y(()=>i||n.description?.())],2)),c=n.icon?(a(),e(`div`,{key:1,class:v([`${r}-spin-body`,this.themeClass])},[l(`div`,{class:v([`${r}-spin`,o&&`${r}-spin--rotate`]),style:f(n.default?``:this.cssVars)},[y(()=>n.icon())],6),y(()=>s)],2)):(a(),e(`div`,{key:2,class:v([`${r}-spin-body`,this.themeClass])},[(a(),b(d,{clsPrefix:r,style:f(n.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:v(`${r}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),y(()=>s)],2));return this.onRender?.(),n.default?(a(),e(`div`,{key:3,class:v([`${r}-spin-container`,this.themeClass]),style:f(this.cssVars)},[l(`div`,{class:v([`${r}-spin-content`,this.active&&`${r}-spin-content--spinning`,this.contentClass]),style:f(this.contentStyle)},[y(()=>n.default?.())],6),t(_,{name:`fade-in-transition`},{default:()=>this.active?c:null},1024)],6)):c}});export{k as t};