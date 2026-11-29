import{$t as e,Cn as t,Fn as n,L as r,M as i,Mn as a,N as o,Nn as s,Qn as c,R as l,T as u,Un as d,Wn as f,Xt as p,Zn as m,Zt as h,ar as g,bn as _,cr as v,dn as y,en as b,er as x,fr as S,hn as C,ht as w,kn as T,lt as E,pt as D,sn as O,st as k,ut as A,xn as j,yn as M,yt as N,zn as P}from"./light-DR5DowoZ.js";import{o as F,s as I}from"./_plugin-vue_export-helper-OG_9PC1C.js";import{At as L,D as ee,Ot as te,W as R,Y as z,b as B,ct as V,dt as H,ft as U,gt as W,it as G,jt as K,kt as q,ot as J,pt as Y}from"./discrete-DELtCV3k.js";var X=[`onMouseenter`,`onMouseleave`,`onMousedown`],Z={key:1,role:`none`},Q=T({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=g(!!e.show),n=g(null),r=s(K),i=0,a=``,o=null,l=g(!1),d=g(!1),p=M(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:h,mergedRtlRef:_}=w(e),v=u(`Drawer`,_,h),b=A,x=e=>{d.value=!0,i=p.value?e.clientY:e.clientX,a=document.body.style.cursor,document.body.style.cursor=p.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,k),document.body.addEventListener(`mouseleave`,b),document.body.addEventListener(`mouseup`,A)},S=()=>{o!==null&&(window.clearTimeout(o),o=null),d.value?l.value=!0:o=window.setTimeout(()=>{l.value=!0},300)},C=()=>{o!==null&&(window.clearTimeout(o),o=null),l.value=!1},{doUpdateHeight:T,doUpdateWidth:E}=r,D=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},O=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function k(t){if(d.value){if(p.value){let r=n.value?.offsetHeight||0,a=i-t.clientY;r+=e.placement===`bottom`?a:-a,r=O(r),T(r),i=t.clientY}else{let r=n.value?.offsetWidth||0,a=i-t.clientX;r+=e.placement===`right`?a:-a,r=D(r),E(r),i=t.clientX}}}function A(){d.value&&(i=0,d.value=!1,document.body.style.cursor=a,document.body.removeEventListener(`mousemove`,k),document.body.removeEventListener(`mouseup`,A),document.body.removeEventListener(`mouseleave`,b))}c(()=>{e.show&&(t.value=!0)}),m(()=>e.show,e=>{e||A()}),P(()=>{A()});let j=M(()=>{let{show:t}=e,n=[[y,t]];return e.showMask||n.push([Y,e.onClickoutside,void 0,{capture:!0}]),n});function N(){t.value=!1,e.onAfterLeave?.()}return z(M(()=>e.blockScroll&&t.value)),f(L,n),f(te,null),f(q,null),{bodyRef:n,rtlEnabled:v,mergedClsPrefix:r.mergedClsPrefixRef,isMounted:r.isMountedRef,mergedTheme:r.mergedThemeRef,displayed:t,transitionName:M(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:N,bodyDirectives:j,handleMousedownResizeTrigger:x,handleMouseenterResizeTrigger:S,handleMouseleaveResizeTrigger:C,isDragging:d,isHoverOnResizeTrigger:l}},render(){let{$slots:e,mergedClsPrefix:r}=this;return this.displayDirective===`show`||this.displayed||this.show?x((d(),t(`div`,Z,[(d(),j(V,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(d(),j(O,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>x(a(`div`,n(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${r}-drawer`,this.rtlEnabled&&`${r}-drawer--rtl`,`${r}-drawer--${this.placement}-placement`,this.isDragging&&`${r}-drawer--unselectable`,this.nativeScrollbar&&`${r}-drawer--native-scrollbar`]}),[this.resizable?(d(),t(`div`,{key:2,class:k([`${r}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${r}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,X)):null,this.nativeScrollbar?(d(),t(`div`,{key:3,class:k([`${r}-drawer-content-wrapper`,this.contentClass]),style:S(this.contentStyle),role:`none`},[A(()=>e.default?.())],6)):(d(),j(J,n({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${r}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),E(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[y,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:ne,cubicBezierEaseOut:re}=D;function ie({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[p(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ne}`}),p(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${re}`}),p(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),p(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),p(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),p(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}var{cubicBezierEaseIn:ae,cubicBezierEaseOut:oe}=D;function se({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[p(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ae}`}),p(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${oe}`}),p(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),p(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),p(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),p(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}var{cubicBezierEaseIn:ce,cubicBezierEaseOut:le}=D;function ue({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[p(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ce}`}),p(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${le}`}),p(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),p(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),p(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),p(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}var{cubicBezierEaseIn:de,cubicBezierEaseOut:fe}=D;function pe({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[p(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${de}`}),p(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${fe}`}),p(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),p(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),p(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),p(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}var $=p([h(`drawer`,`
 word-break: break-word;
 line-height: var(--n-line-height);
 position: absolute;
 pointer-events: all;
 box-shadow: var(--n-box-shadow);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 background-color: var(--n-color);
 color: var(--n-text-color);
 box-sizing: border-box;
 `,[ue(),se(),pe(),ie(),b(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),b(`native-scrollbar`,[h(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),e(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[b(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),h(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),h(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[b(`native-scrollbar`,[h(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),h(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),h(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),h(`drawer-header`,`
 font-weight: var(--n-title-font-weight);
 line-height: 1;
 font-size: var(--n-title-font-size);
 color: var(--n-title-text-color);
 padding: var(--n-header-padding);
 transition: border .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-divider-color);
 border-bottom: var(--n-header-border-bottom);
 display: flex;
 justify-content: space-between;
 align-items: center;
 `,[e(`main`,`
 flex: 1;
 `),e(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),h(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),b(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[e(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),b(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[e(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),b(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[e(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),b(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[e(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),p(`body`,[p(`>`,[h(`drawer-container`,`
 position: fixed;
 `)])]),h(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[p(`> *`,`
 pointer-events: all;
 `)]),h(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[b(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),W({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),me=[`onClick`],he={...r.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},ge=T({name:`Drawer`,inheritAttrs:!1,props:he,setup(e){let{mergedClsPrefixRef:t,namespaceRef:n,inlineThemeDisabled:a}=w(e),s=o(),c=r(`Drawer`,`-drawer`,$,B,e,t),u=g(e.defaultWidth),d=g(e.defaultHeight),p=I(v(e,`width`),u),m=I(v(e,`height`),d),h=M(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:F(p.value)}),_=M(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:F(m.value)}),y=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&i(n,t),r&&i(r,t),u.value=t},b=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&i(n,t),r&&i(r,t),d.value=t},x=M(()=>[{width:h.value,height:_.value},e.drawerStyle||``]);function S(t){let{onMaskClick:n,maskClosable:r}=e;r&&D(!1),n&&n(t)}function C(e){S(e)}let T=ee();function E(t){e.onEsc?.(),e.show&&e.closeOnEsc&&R(t)&&(T.value||D(!1))}function D(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":a}=e;r&&i(r,t),a&&i(a,t),n&&!t&&i(n,t)}f(K,{isMountedRef:s,mergedThemeRef:c,mergedClsPrefixRef:t,doUpdateShow:D,doUpdateHeight:b,doUpdateWidth:y});let O=M(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:s,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=c.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":s,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),k=a?l(`drawer`,void 0,O,e):void 0;return{mergedClsPrefix:t,namespace:n,mergedBodyStyle:x,handleOutsideClick:C,handleMaskClick:S,handleEsc:E,mergedTheme:c,cssVars:a?void 0:O,themeClass:k?.themeClass,onRender:k?.onRender,isMounted:s}},render(){let{mergedClsPrefix:e}=this;return d(),j(H,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),x((d(),t(`div`,{class:k([`${e}-drawer-container`,this.namespace,this.themeClass]),style:S(this.cssVars),role:`none`},[this.showMask?(d(),j(O,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(d(),t(`div`,{key:1,"aria-hidden":!0,class:k([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,me)):null},1032,[`appear`])):A(()=>null),(d(),j(Q,n(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),E(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[U,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),_e=T({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=s(K,null);e||N(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;function n(){t(!1)}return{handleCloseClick:n,mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:r,nativeScrollbar:i,mergedTheme:a,bodyClass:o,bodyStyle:s,bodyContentClass:c,bodyContentStyle:l,headerClass:u,headerStyle:f,footerClass:p,footerStyle:m,scrollbarProps:h,closable:g,$slots:v}=this;return d(),t(`div`,{role:`none`,class:k([`${r}-drawer-content`,i&&`${r}-drawer-content--native-scrollbar`])},[v.header||e||g?(d(),t(`div`,{key:0,class:k([`${r}-drawer-header`,u]),style:S(f),role:`none`},[_(`div`,{class:k(`${r}-drawer-header__main`),role:`heading`,"aria-level":`1`},[v.header===void 0?(d(),t(C,{key:1},[A(()=>e)],64)):(d(),t(C,{key:0},[A(()=>v.header())],64))],2),A(()=>g&&(d(),j(G,{onClick:this.handleCloseClick,clsPrefix:r,class:k(`${r}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):A(()=>null),i?(d(),t(`div`,{key:2,class:k([`${r}-drawer-body`,o]),style:S(s),role:`none`},[_(`div`,{class:k([`${r}-drawer-body-content-wrapper`,c]),style:S(l),role:`none`},[A(()=>v.default?.())],6)],6)):(d(),j(J,n({key:3,themeOverrides:a.peerOverrides.Scrollbar,theme:a.peers.Scrollbar},h,{class:`${r}-drawer-body`,contentClass:[`${r}-drawer-body-content-wrapper`,c],contentStyle:l}),E(v),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),v.footer?(d(),t(`div`,{key:4,class:k([`${r}-drawer-footer`,p]),style:S(m),role:`none`},[A(()=>v.footer())],6)):A(()=>null)],2)}});export{ge as n,_e as t};