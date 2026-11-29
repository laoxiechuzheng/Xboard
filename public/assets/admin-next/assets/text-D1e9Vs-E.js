import{Cn as e,L as t,Mn as n,R as r,Un as i,Zt as a,en as o,fr as s,hn as c,ht as l,kn as u,nn as d,st as f,ut as p,yn as m}from"./light-DR5DowoZ.js";import{d as h}from"./discrete-DELtCV3k.js";import{v as g}from"./Tooltip-DZT37E-z.js";var _=a(`text`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[o(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),o(`italic`,{fontStyle:`italic`}),o(`underline`,{textDecoration:`underline`}),o(`code`,`
 line-height: 1.4;
 display: inline-block;
 font-family: var(--n-font-famliy-mono);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 box-sizing: border-box;
 padding: .05em .35em 0 .35em;
 border-radius: var(--n-code-border-radius);
 font-size: .9em;
 color: var(--n-code-text-color);
 background-color: var(--n-code-color);
 border: var(--n-code-border);
 `)]),v={...t.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},y=u({name:`Text`,props:v,setup(e){let{mergedClsPrefixRef:n,inlineThemeDisabled:i}=l(e),a=t(`Typography`,`-text`,_,h,e,n),o=m(()=>{let{depth:t,type:n}=e,r=n==="default"?t===void 0?`textColor`:`textColor${t}Depth`:d(`textColor`,n),{common:{fontWeightStrong:i,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:u,codeBorder:f,[r]:p}}=a.value;return{"--n-bezier":s,"--n-text-color":p,"--n-font-weight-strong":i,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":u,"--n-code-border":f}}),s=i?r(`text`,m(()=>`${e.type[0]}${e.depth||``}`),o,e):void 0;return{mergedClsPrefix:n,compitableTag:g(e,[`as`,`tag`]),cssVars:i?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{mergedClsPrefix:t}=this;this.onRender?.();let r=[`${t}-text`,this.themeClass,{[`${t}-text--code`]:this.code,[`${t}-text--delete`]:this.delete,[`${t}-text--strong`]:this.strong,[`${t}-text--italic`]:this.italic,[`${t}-text--underline`]:this.underline}],a=this.$slots.default?.();return this.code?(i(),e(`code`,{key:1,class:f(r),style:s(this.cssVars)},[this.delete?(i(),e(`del`,{key:0},[p(()=>a)])):(i(),e(c,{key:1},[p(()=>a)],64))],6)):this.delete?(i(),e(`del`,{key:2,class:f(r),style:s(this.cssVars)},[p(()=>a)],6)):n(this.compitableTag||`span`,{class:r,style:this.cssVars},a)}});export{y as t};