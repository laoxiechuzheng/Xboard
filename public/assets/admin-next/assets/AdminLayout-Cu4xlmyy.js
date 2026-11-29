import{$n as e,$t as t,Cn as n,Dn as r,En as i,F as a,Fn as o,Gn as s,I as c,In as l,Jn as u,L as d,M as f,Mn as p,Nn as m,P as h,Qn as g,R as _,Sn as v,Un as y,V as b,Vn as x,Wn as S,Xt as C,Zn as w,Zt as T,ar as E,bn as D,cr as O,en as k,fr as A,hn as j,ht as M,kn as N,lr as P,lt as F,ot as I,pr as L,qn as R,r as z,st as B,tn as V,ur as H,ut as U,v as ee,vt as W,xn as G,yn as K,z as te,zn as ne}from"./light-DR5DowoZ.js";import{n as q,o as re,s as ie,t as ae}from"./_plugin-vue_export-helper-OG_9PC1C.js";import{$ as J,E as oe,Ft as se,It as ce,Ut as le,_ as ue,c as de,lt as fe,nt as pe,ot as me,s as Y,t as he,vt as ge,yt as _e}from"./discrete-DELtCV3k.js";import{S as ve,d as ye,i as be,n as xe,t as Se,v as Ce}from"./Tooltip-DZT37E-z.js";import{t as we}from"./Dropdown-C6RDxD0b.js";import{i as Te,o as Ee}from"./http-CwD6026i.js";import{t as De}from"./Avatar-DgN5RZhE.js";import{t as Oe}from"./ChevronRight-C1rVoGb4.js";import{n as ke,t as Ae}from"./DrawerContent-C0wPrm1O.js";import{c as je,i as Me,n as X,o as Ne,r as Z,s as Pe}from"./index-Dadb2Bjt.js";import{t as Fe}from"./CashOutline-CviN_ftF.js";import{t as Ie}from"./ChevronBackOutline-CTR6RUoK.js";import{t as Le}from"./ChevronForwardOutline-BN4mZ0rX.js";import{n as Re,r as ze,t as Be}from"./SunnyOutline-BLbt9Kv2.js";import{a as Ve,i as He,n as Ue,o as We,t as Ge}from"./plugins-C5pZhlBW.js";import{t as Ke}from"./PeopleOutline-D9zB-gL3.js";import{t as qe}from"./SearchOutline-DKOtL3JG.js";import{t as Je}from"./ServerOutline-DZx1-u2i.js";import{t as Ye}from"./SwapHorizontalOutline-5X_qLGKH.js";function Xe(e){let{baseColor:t,textColor2:n,bodyColor:r,cardColor:i,dividerColor:a,actionColor:o,scrollbarColor:s,scrollbarColorHover:c,invertedColor:l}=e;return{textColor:n,textColorInverted:`#FFF`,color:r,colorEmbedded:o,headerColor:i,headerColorInverted:l,footerColor:o,footerColorInverted:l,headerBorderColor:a,headerBorderColorInverted:l,footerBorderColor:a,footerBorderColorInverted:l,siderBorderColor:a,siderBorderColorInverted:l,siderColor:i,siderColorInverted:l,siderToggleButtonBorder:`1px solid ${a}`,siderToggleButtonColor:t,siderToggleButtonIconColor:n,siderToggleButtonIconColorInverted:n,siderToggleBarColor:b(r,s),siderToggleBarColorHover:b(r,c),__invertScrollbar:`true`}}var Ze=c({name:`Layout`,common:te,peers:{Scrollbar:se},self:Xe}),Qe=W(`n-layout-sider`),$e={type:String,default:`static`},et=T(`layout`,`
 color: var(--n-text-color);
 background-color: var(--n-color);
 box-sizing: border-box;
 position: relative;
 z-index: auto;
 flex: auto;
 overflow: hidden;
 transition:
 box-shadow .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
`,[T(`layout-scroll-container`,`
 overflow-x: hidden;
 box-sizing: border-box;
 height: 100%;
 `),k(`absolute-positioned`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),tt={embedded:Boolean,position:$e,nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,onScroll:Function,contentClass:String,contentStyle:{type:[String,Object],default:``},hasSider:Boolean,siderPlacement:{type:String,default:`left`}},nt=W(`n-layout`);function rt(e){return N({name:e?`LayoutContent`:`Layout`,props:{...d.props,...tt},setup(e){let t=E(null),n=E(null),{mergedClsPrefixRef:r,inlineThemeDisabled:i}=M(e),a=d(`Layout`,`-layout`,et,Ze,e,r);function o(r,i){if(e.nativeScrollbar){let{value:e}=t;e&&(i===void 0?e.scrollTo(r):e.scrollTo(r,i))}else{let{value:e}=n;e&&e.scrollTo(r,i)}}S(nt,e);let s=0,c=0,l=t=>{let n=t.target;s=n.scrollLeft,c=n.scrollTop,e.onScroll?.(t)};ge(()=>{if(e.nativeScrollbar){let e=t.value;e&&(e.scrollTop=c,e.scrollLeft=s)}});let u={display:`flex`,flexWrap:`nowrap`,width:`100%`,flexDirection:`row`},f={scrollTo:o},p=K(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=a.value;return{"--n-bezier":t,"--n-color":e.embedded?n.colorEmbedded:n.color,"--n-text-color":n.textColor}}),m=i?_(`layout`,K(()=>e.embedded?`e`:``),p,e):void 0;return{mergedClsPrefix:r,scrollableElRef:t,scrollbarInstRef:n,hasSiderStyle:u,mergedTheme:a,handleNativeElScroll:l,cssVars:i?void 0:p,themeClass:m?.themeClass,onRender:m?.onRender,...f}},render(){let{mergedClsPrefix:t,hasSider:r}=this;this.onRender?.();let i=r?this.hasSiderStyle:void 0,a=[this.themeClass,e&&`${t}-layout-content`,`${t}-layout`,`${t}-layout--${this.position}-positioned`];return y(),n(`div`,{class:B(a),style:A(this.cssVars)},[this.nativeScrollbar?(y(),n(`div`,{key:0,ref:`scrollableElRef`,class:B([`${t}-layout-scroll-container`,this.contentClass]),style:A([this.contentStyle,i]),onScroll:this.handleNativeElScroll},[U(()=>this.$slots.default?.())],46,[`onScroll`])):(y(),G(me,o({key:1},this.scrollbarProps,{onScroll:this.onScroll,ref:`scrollbarInstRef`,theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar,contentClass:this.contentClass,contentStyle:[this.contentStyle,i]}),F(this.$slots),1040,[`onScroll`,`theme`,`themeOverrides`,`contentClass`,`contentStyle`]))],6)}})}var it=rt(!1),at=rt(!0),ot=T(`layout-header`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 box-sizing: border-box;
 width: 100%;
 background-color: var(--n-color);
 color: var(--n-text-color);
`,[k(`absolute-positioned`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 `),k(`bordered`,`
 border-bottom: solid 1px var(--n-border-color);
 `)]),st={position:$e,inverted:Boolean,bordered:Boolean},ct=N({name:`LayoutHeader`,props:{...d.props,...st},setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=M(e),r=d(`Layout`,`-layout-header`,ot,Ze,e,t),i=K(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=r.value,i={"--n-bezier":t};return e.inverted?(i[`--n-color`]=n.headerColorInverted,i[`--n-text-color`]=n.textColorInverted,i[`--n-border-color`]=n.headerBorderColorInverted):(i[`--n-color`]=n.headerColor,i[`--n-text-color`]=n.textColor,i[`--n-border-color`]=n.headerBorderColor),i}),a=n?_(`layout-header`,K(()=>e.inverted?`a`:`b`),i,e):void 0;return{mergedClsPrefix:t,cssVars:n?void 0:i,themeClass:a?.themeClass,onRender:a?.onRender}},render(){let{mergedClsPrefix:e}=this;return this.onRender?.(),y(),n(`div`,{class:B([`${e}-layout-header`,this.themeClass,this.position&&`${e}-layout-header--${this.position}-positioned`,this.bordered&&`${e}-layout-header--bordered`]),style:A(this.cssVars)},[U(()=>this.$slots.default?.())],6)}}),lt=T(`layout-sider`,`
 flex-shrink: 0;
 box-sizing: border-box;
 position: relative;
 z-index: 1;
 color: var(--n-text-color);
 transition:
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 min-width .3s var(--n-bezier),
 max-width .3s var(--n-bezier),
 transform .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 display: flex;
 justify-content: flex-end;
`,[k(`bordered`,[t(`border`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 width: 1px;
 background-color: var(--n-border-color);
 transition: background-color .3s var(--n-bezier);
 `)]),t(`left-placement`,[k(`bordered`,[t(`border`,`
 right: 0;
 `)])]),k(`right-placement`,`
 justify-content: flex-start;
 `,[k(`bordered`,[t(`border`,`
 left: 0;
 `)]),k(`collapsed`,[T(`layout-toggle-button`,[T(`base-icon`,`
 transform: rotate(180deg);
 `)]),T(`layout-toggle-bar`,[C(`&:hover`,[t(`top`,{transform:`rotate(-12deg) scale(1.15) translateY(-2px)`}),t(`bottom`,{transform:`rotate(12deg) scale(1.15) translateY(2px)`})])])]),T(`layout-toggle-button`,`
 left: 0;
 transform: translateX(-50%) translateY(-50%);
 `,[T(`base-icon`,`
 transform: rotate(0);
 `)]),T(`layout-toggle-bar`,`
 left: -28px;
 transform: rotate(180deg);
 `,[C(`&:hover`,[t(`top`,{transform:`rotate(12deg) scale(1.15) translateY(-2px)`}),t(`bottom`,{transform:`rotate(-12deg) scale(1.15) translateY(2px)`})])])]),k(`collapsed`,[T(`layout-toggle-bar`,[C(`&:hover`,[t(`top`,{transform:`rotate(-12deg) scale(1.15) translateY(-2px)`}),t(`bottom`,{transform:`rotate(12deg) scale(1.15) translateY(2px)`})])]),T(`layout-toggle-button`,[T(`base-icon`,`
 transform: rotate(0);
 `)])]),T(`layout-toggle-button`,`
 transition:
 color .3s var(--n-bezier),
 right .3s var(--n-bezier),
 left .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 cursor: pointer;
 width: 24px;
 height: 24px;
 position: absolute;
 top: 50%;
 right: 0;
 border-radius: 50%;
 display: flex;
 align-items: center;
 justify-content: center;
 font-size: 18px;
 color: var(--n-toggle-button-icon-color);
 border: var(--n-toggle-button-border);
 background-color: var(--n-toggle-button-color);
 box-shadow: 0 2px 4px 0px rgba(0, 0, 0, .06);
 transform: translateX(50%) translateY(-50%);
 z-index: 1;
 `,[T(`base-icon`,`
 transition: transform .3s var(--n-bezier);
 transform: rotate(180deg);
 `)]),T(`layout-toggle-bar`,`
 cursor: pointer;
 height: 72px;
 width: 32px;
 position: absolute;
 top: calc(50% - 36px);
 right: -28px;
 `,[t(`top, bottom`,`
 position: absolute;
 width: 4px;
 border-radius: 2px;
 height: 38px;
 left: 14px;
 transition: 
 background-color .3s var(--n-bezier),
 transform .3s var(--n-bezier);
 `),t(`bottom`,`
 position: absolute;
 top: 34px;
 `),C(`&:hover`,[t(`top`,{transform:`rotate(12deg) scale(1.15) translateY(-2px)`}),t(`bottom`,{transform:`rotate(-12deg) scale(1.15) translateY(2px)`})]),t(`top, bottom`,{backgroundColor:`var(--n-toggle-bar-color)`}),C(`&:hover`,[t(`top, bottom`,{backgroundColor:`var(--n-toggle-bar-color-hover)`})])]),t(`border`,`
 position: absolute;
 top: 0;
 right: 0;
 bottom: 0;
 width: 1px;
 transition: background-color .3s var(--n-bezier);
 `),T(`layout-sider-scroll-container`,`
 flex-grow: 1;
 flex-shrink: 0;
 box-sizing: border-box;
 height: 100%;
 opacity: 0;
 transition: opacity .3s var(--n-bezier);
 max-width: 100%;
 `),k(`show-content`,[T(`layout-sider-scroll-container`,{opacity:1})]),k(`absolute-positioned`,`
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 `)]),ut=[`onClick`],dt=N({props:{clsPrefix:{type:String,required:!0},onClick:Function},render(){let{clsPrefix:e}=this;return y(),n(`div`,{onClick:this.onClick,class:B(`${e}-layout-toggle-bar`)},[D(`div`,{class:B(`${e}-layout-toggle-bar__top`)},null,2),D(`div`,{class:B(`${e}-layout-toggle-bar__bottom`)},null,2)],10,ut)}}),ft=[`onClick`],pt=N({name:`LayoutToggleButton`,props:{clsPrefix:{type:String,required:!0},onClick:Function},render(){let{clsPrefix:e}=this;return y(),n(`div`,{class:B(`${e}-layout-toggle-button`),onClick:this.onClick},[(y(),G(a,{clsPrefix:e},{default:()=>(y(),G(Oe))},1032,[`clsPrefix`]))],10,ft)}}),mt=[`onTransitionend`],ht={position:$e,bordered:Boolean,collapsedWidth:{type:Number,default:48},width:{type:[Number,String],default:272},contentClass:String,contentStyle:{type:[String,Object],default:``},collapseMode:{type:String,default:`transform`},collapsed:{type:Boolean,default:void 0},defaultCollapsed:Boolean,showCollapsedContent:{type:Boolean,default:!0},showTrigger:{type:[Boolean,String],default:!1},nativeScrollbar:{type:Boolean,default:!0},inverted:Boolean,scrollbarProps:Object,triggerClass:String,triggerStyle:[String,Object],collapsedTriggerClass:String,collapsedTriggerStyle:[String,Object],"onUpdate:collapsed":[Function,Array],onUpdateCollapsed:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,onExpand:[Function,Array],onCollapse:[Function,Array],onScroll:Function},gt=N({name:`LayoutSider`,props:{...d.props,...ht},setup(e){let t=m(nt),n=E(null),r=E(null),i=E(e.defaultCollapsed),a=ie(O(e,`collapsed`),i),o=K(()=>re(a.value?e.collapsedWidth:e.width)),s=K(()=>e.collapseMode===`transform`?{minWidth:re(e.width)}:{}),c=K(()=>t?t.siderPlacement:`left`);function l(t,i){if(e.nativeScrollbar){let{value:e}=n;e&&(i===void 0?e.scrollTo(t):e.scrollTo(t,i))}else{let{value:e}=r;e&&e.scrollTo(t,i)}}function u(){let{"onUpdate:collapsed":t,onUpdateCollapsed:n,onExpand:r,onCollapse:o}=e,{value:s}=a;n&&f(n,!s),t&&f(t,!s),i.value=!s,s?r&&f(r):o&&f(o)}let p=0,h=0,g=t=>{let n=t.target;p=n.scrollLeft,h=n.scrollTop,e.onScroll?.(t)};ge(()=>{if(e.nativeScrollbar){let e=n.value;e&&(e.scrollTop=h,e.scrollLeft=p)}}),S(Qe,{collapsedRef:a,collapseModeRef:O(e,`collapseMode`)});let{mergedClsPrefixRef:v,inlineThemeDisabled:y}=M(e),b=d(`Layout`,`-layout-sider`,lt,Ze,e,v);function x(t){t.propertyName===`max-width`&&(a.value?e.onAfterLeave?.():e.onAfterEnter?.())}let C={scrollTo:l},w=K(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=b.value,{siderToggleButtonColor:r,siderToggleButtonBorder:i,siderToggleBarColor:a,siderToggleBarColorHover:o}=n,s={"--n-bezier":t,"--n-toggle-button-color":r,"--n-toggle-button-border":i,"--n-toggle-bar-color":a,"--n-toggle-bar-color-hover":o};return e.inverted?(s[`--n-color`]=n.siderColorInverted,s[`--n-text-color`]=n.textColorInverted,s[`--n-border-color`]=n.siderBorderColorInverted,s[`--n-toggle-button-icon-color`]=n.siderToggleButtonIconColorInverted,s.__invertScrollbar=n.__invertScrollbar):(s[`--n-color`]=n.siderColor,s[`--n-text-color`]=n.textColor,s[`--n-border-color`]=n.siderBorderColor,s[`--n-toggle-button-icon-color`]=n.siderToggleButtonIconColor),s}),T=y?_(`layout-sider`,K(()=>e.inverted?`a`:`b`),w,e):void 0;return{scrollableElRef:n,scrollbarInstRef:r,mergedClsPrefix:v,mergedTheme:b,styleMaxWidth:o,mergedCollapsed:a,scrollContainerStyle:s,siderPlacement:c,handleNativeElScroll:g,handleTransitionend:x,handleTriggerClick:u,inlineThemeDisabled:y,cssVars:w,themeClass:T?.themeClass,onRender:T?.onRender,...C}},render(){let{mergedClsPrefix:e,mergedCollapsed:t,showTrigger:r}=this;return this.onRender?.(),y(),n(`aside`,{class:B([`${e}-layout-sider`,this.themeClass,`${e}-layout-sider--${this.position}-positioned`,`${e}-layout-sider--${this.siderPlacement}-placement`,this.bordered&&`${e}-layout-sider--bordered`,t&&`${e}-layout-sider--collapsed`,(!t||this.showCollapsedContent)&&`${e}-layout-sider--show-content`]),onTransitionend:this.handleTransitionend,style:A([this.inlineThemeDisabled?void 0:this.cssVars,{maxWidth:this.styleMaxWidth,width:re(this.width)}])},[this.nativeScrollbar?(y(),n(`div`,{key:1,class:B([`${e}-layout-sider-scroll-container`,this.contentClass]),onScroll:this.handleNativeElScroll,style:A([this.scrollContainerStyle,{overflow:`auto`},this.contentStyle]),ref:`scrollableElRef`},[U(()=>this.$slots.default?.())],46,[`onScroll`])):(y(),G(me,o({key:0},this.scrollbarProps,{onScroll:this.onScroll,ref:`scrollbarInstRef`,style:this.scrollContainerStyle,contentStyle:this.contentStyle,contentClass:this.contentClass,theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar,builtinThemeOverrides:this.inverted&&this.cssVars.__invertScrollbar===`true`?{colorHover:`rgba(255, 255, 255, .4)`,color:`rgba(255, 255, 255, .3)`}:void 0}),F(this.$slots),1040,[`onScroll`,`style`,`contentStyle`,`contentClass`,`theme`,`themeOverrides`,`builtinThemeOverrides`])),r?(y(),n(j,{key:2},[r===`bar`?(y(),G(dt,{key:0,clsPrefix:e,class:B(t?this.collapsedTriggerClass:this.triggerClass),style:A(t?this.collapsedTriggerStyle:this.triggerStyle),onClick:this.handleTriggerClick},null,8,[`clsPrefix`,`class`,`style`,`onClick`])):(y(),G(pt,{key:1,clsPrefix:e,class:B(t?this.collapsedTriggerClass:this.triggerClass),style:A(t?this.collapsedTriggerStyle:this.triggerStyle),onClick:this.handleTriggerClick},null,8,[`clsPrefix`,`class`,`style`,`onClick`]))],64)):U(()=>null),this.bordered?(y(),n(`div`,{key:4,class:B(`${e}-layout-sider__border`)},null,2)):U(()=>null)],46,mt)}}),Q=W(`n-menu`),_t=W(`n-submenu`),vt=W(`n-menu-item-group`),yt=[C(`&::before`,`background-color: var(--n-item-color-hover);`),t(`arrow`,`
 color: var(--n-arrow-color-hover);
 `),t(`icon`,`
 color: var(--n-item-icon-color-hover);
 `),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-hover);
 `,[C(`a`,`
 color: var(--n-item-text-color-hover);
 `),t(`extra`,`
 color: var(--n-item-text-color-hover);
 `)])],bt=[t(`icon`,`
 color: var(--n-item-icon-color-hover-horizontal);
 `),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-hover-horizontal);
 `,[C(`a`,`
 color: var(--n-item-text-color-hover-horizontal);
 `),t(`extra`,`
 color: var(--n-item-text-color-hover-horizontal);
 `)])],xt=C([T(`menu`,`
 background-color: var(--n-color);
 color: var(--n-item-text-color);
 overflow: hidden;
 transition: background-color .3s var(--n-bezier);
 box-sizing: border-box;
 font-size: var(--n-font-size);
 padding-bottom: 6px;
 `,[k(`horizontal`,`
 max-width: 100%;
 width: 100%;
 display: flex;
 overflow: hidden;
 padding-bottom: 0;
 `,[T(`submenu`,`margin: 0;`),T(`menu-item`,`margin: 0;`),T(`menu-item-content`,`
 padding: 0 20px;
 border-bottom: 2px solid #0000;
 `,[C(`&::before`,`display: none;`),k(`selected`,`border-bottom: 2px solid var(--n-border-color-horizontal)`)]),T(`menu-item-content`,[k(`selected`,[t(`icon`,`color: var(--n-item-icon-color-active-horizontal);`),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-horizontal);
 `,[C(`a`,`color: var(--n-item-text-color-active-horizontal);`),t(`extra`,`color: var(--n-item-text-color-active-horizontal);`)])]),k(`child-active`,`
 border-bottom: 2px solid var(--n-border-color-horizontal);
 `,[T(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `,[C(`a`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `),t(`extra`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `)]),t(`icon`,`
 color: var(--n-item-icon-color-child-active-horizontal);
 `)]),V(`disabled`,[V(`selected, child-active`,[C(`&:focus-within`,bt)]),k(`selected`,[$(null,[t(`icon`,`color: var(--n-item-icon-color-active-hover-horizontal);`),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-hover-horizontal);
 `,[C(`a`,`color: var(--n-item-text-color-active-hover-horizontal);`),t(`extra`,`color: var(--n-item-text-color-active-hover-horizontal);`)])])]),k(`child-active`,[$(null,[t(`icon`,`color: var(--n-item-icon-color-child-active-hover-horizontal);`),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-hover-horizontal);
 `,[C(`a`,`color: var(--n-item-text-color-child-active-hover-horizontal);`),t(`extra`,`color: var(--n-item-text-color-child-active-hover-horizontal);`)])])]),$(`border-bottom: 2px solid var(--n-border-color-horizontal);`,bt)]),T(`menu-item-content-header`,[C(`a`,`color: var(--n-item-text-color-horizontal);`)])])]),V(`responsive`,[T(`menu-item-content-header`,`
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),k(`collapsed`,[T(`menu-item-content`,[k(`selected`,[C(`&::before`,`
 background-color: var(--n-item-color-active-collapsed) !important;
 `)]),T(`menu-item-content-header`,`opacity: 0;`),t(`arrow`,`opacity: 0;`),t(`icon`,`color: var(--n-item-icon-color-collapsed);`)])]),T(`menu-item`,`
 height: var(--n-item-height);
 margin-top: 6px;
 position: relative;
 `),T(`menu-item-content`,`
 box-sizing: border-box;
 line-height: 1.75;
 height: 100%;
 display: grid;
 grid-template-areas: "icon content arrow";
 grid-template-columns: auto 1fr auto;
 align-items: center;
 cursor: pointer;
 position: relative;
 padding-right: 18px;
 transition:
 background-color .3s var(--n-bezier),
 padding-left .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[C(`> *`,`z-index: 1;`),C(`&::before`,`
 z-index: auto;
 content: "";
 background-color: #0000;
 position: absolute;
 left: 8px;
 right: 8px;
 top: 0;
 bottom: 0;
 pointer-events: none;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),k(`disabled`,`
 opacity: .45;
 cursor: not-allowed;
 `),k(`collapsed`,[t(`arrow`,`transform: rotate(0);`)]),k(`selected`,[C(`&::before`,`background-color: var(--n-item-color-active);`),t(`arrow`,`color: var(--n-arrow-color-active);`),t(`icon`,`color: var(--n-item-icon-color-active);`),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-active);
 `,[C(`a`,`color: var(--n-item-text-color-active);`),t(`extra`,`color: var(--n-item-text-color-active);`)])]),k(`child-active`,[T(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active);
 `,[C(`a`,`
 color: var(--n-item-text-color-child-active);
 `),t(`extra`,`
 color: var(--n-item-text-color-child-active);
 `)]),t(`arrow`,`
 color: var(--n-arrow-color-child-active);
 `),t(`icon`,`
 color: var(--n-item-icon-color-child-active);
 `)]),V(`disabled`,[V(`selected, child-active`,[C(`&:focus-within`,yt)]),k(`selected`,[$(null,[t(`arrow`,`color: var(--n-arrow-color-active-hover);`),t(`icon`,`color: var(--n-item-icon-color-active-hover);`),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-hover);
 `,[C(`a`,`color: var(--n-item-text-color-active-hover);`),t(`extra`,`color: var(--n-item-text-color-active-hover);`)])])]),k(`child-active`,[$(null,[t(`arrow`,`color: var(--n-arrow-color-child-active-hover);`),t(`icon`,`color: var(--n-item-icon-color-child-active-hover);`),T(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-hover);
 `,[C(`a`,`color: var(--n-item-text-color-child-active-hover);`),t(`extra`,`color: var(--n-item-text-color-child-active-hover);`)])])]),k(`selected`,[$(null,[C(`&::before`,`background-color: var(--n-item-color-active-hover);`)])]),$(null,yt)]),t(`icon`,`
 grid-area: icon;
 color: var(--n-item-icon-color);
 transition:
 color .3s var(--n-bezier),
 font-size .3s var(--n-bezier),
 margin-right .3s var(--n-bezier);
 box-sizing: content-box;
 display: inline-flex;
 align-items: center;
 justify-content: center;
 `),t(`arrow`,`
 grid-area: arrow;
 font-size: 16px;
 color: var(--n-arrow-color);
 transform: rotate(180deg);
 opacity: 1;
 transition:
 color .3s var(--n-bezier),
 transform 0.2s var(--n-bezier),
 opacity 0.2s var(--n-bezier);
 `),T(`menu-item-content-header`,`
 grid-area: content;
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 opacity: 1;
 white-space: nowrap;
 color: var(--n-item-text-color);
 `,[C(`a`,`
 outline: none;
 text-decoration: none;
 transition: color .3s var(--n-bezier);
 color: var(--n-item-text-color);
 `,[C(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),t(`extra`,`
 font-size: .93em;
 color: var(--n-group-text-color);
 transition: color .3s var(--n-bezier);
 `)])]),T(`submenu`,`
 cursor: pointer;
 position: relative;
 margin-top: 6px;
 `,[T(`menu-item-content`,`
 height: var(--n-item-height);
 `),T(`submenu-children`,`
 overflow: hidden;
 padding: 0;
 `,[pe({duration:`.2s`})])]),T(`menu-item-group`,[T(`menu-item-group-title`,`
 margin-top: 6px;
 color: var(--n-group-text-color);
 cursor: default;
 font-size: .93em;
 height: 36px;
 display: flex;
 align-items: center;
 transition:
 padding-left .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)])]),T(`menu-tooltip`,[C(`a`,`
 color: inherit;
 text-decoration: none;
 `)]),T(`menu-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 6px 18px;
 `)]);function $(e,t){return[k(`hover`,e,t),C(`&:hover`,e,t)]}var St=N({name:`MenuDivider`,setup(){let{mergedClsPrefixRef:e,isHorizontalRef:t}=m(Q);return()=>t.value?null:(y(),n(`div`,{key:1,class:B(`${e.value}-menu-divider`)},null,2))}}),Ct=N({name:`ChevronDownFilled`,render(){return(()=>{let e=I(`f3af82a2aab086a5`);return e[0]||=D(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[D(`path`,{d:`M3.20041 5.73966C3.48226 5.43613 3.95681 5.41856 4.26034 5.70041L8 9.22652L11.7397 5.70041C12.0432 5.41856 12.5177 5.43613 12.7996 5.73966C13.0815 6.0432 13.0639 6.51775 12.7603 6.7996L8.51034 10.7996C8.22258 11.0668 7.77743 11.0668 7.48967 10.7996L3.23966 6.7996C2.93613 6.51775 2.91856 6.0432 3.20041 5.73966Z`,fill:`currentColor`})],-1)})()}}),wt=[`onClick`],Tt=N({name:`MenuOptionContent`,props:{collapsed:Boolean,disabled:Boolean,title:[String,Function],icon:Function,extra:[String,Function],showArrow:Boolean,childActive:Boolean,hover:Boolean,paddingLeft:Number,selected:Boolean,maxIconSize:{type:Number,required:!0},activeIconSize:{type:Number,required:!0},iconMarginRight:{type:Number,required:!0},clsPrefix:{type:String,required:!0},onClick:Function,tmNode:{type:Object,required:!0},isEllipsisPlaceholder:Boolean},setup(e){let{props:t}=m(Q);return{menuProps:t,style:K(()=>{let{paddingLeft:t}=e;return{paddingLeft:t&&`${t}px`}}),iconStyle:K(()=>{let{maxIconSize:t,activeIconSize:n,iconMarginRight:r}=e;return{width:`${t}px`,height:`${t}px`,fontSize:`${n}px`,marginRight:`${r}px`}})}},render(){let{clsPrefix:e,tmNode:t,menuProps:{renderIcon:r,renderLabel:i,renderExtra:o,expandIcon:s}}=this,c=r?r(t.rawNode):J(this.icon);return(()=>{let r=I(`7bb10afc6caf8fa4`);return y(),n(`div`,{onClick:e=>{this.onClick?.(e)},role:`none`,class:B([`${e}-menu-item-content`,{[`${e}-menu-item-content--selected`]:this.selected,[`${e}-menu-item-content--collapsed`]:this.collapsed,[`${e}-menu-item-content--child-active`]:this.childActive,[`${e}-menu-item-content--disabled`]:this.disabled,[`${e}-menu-item-content--hover`]:this.hover}]),style:A(this.style)},[U(()=>c&&(y(),n(`div`,{class:B(`${e}-menu-item-content__icon`),style:A(this.iconStyle),role:`none`},[U(()=>[c])],6))),D(`div`,{class:B(`${e}-menu-item-content-header`),role:`none`},[this.isEllipsisPlaceholder?(y(),n(j,{key:0},[U(()=>this.title)],64)):(y(),n(j,{key:1},[i?(y(),n(j,{key:0},[U(()=>i(t.rawNode))],64)):(y(),n(j,{key:1},[U(()=>J(this.title))],64))],64)),this.extra||o?(y(),n(`span`,{key:2,class:B(`${e}-menu-item-content-header__extra`)},[r[0]||=U(` `,-1),o?(y(),n(j,{key:0},[U(()=>o(t.rawNode))],64)):(y(),n(j,{key:1},[U(()=>J(this.extra))],64))],2)):U(()=>null)],2),this.showArrow?(y(),G(a,{key:0,ariaHidden:!0,class:B(`${e}-menu-item-content__arrow`),clsPrefix:e},{default:()=>s?s(t.rawNode):(y(),G(Ct,{key:1}))},1032,[`class`,`clsPrefix`])):U(()=>null)],14,wt)})()}}),Et=8;function Dt(e){let t=m(Q),{props:n,mergedCollapsedRef:r}=t,i=m(_t,null),a=m(vt,null),o=K(()=>n.mode===`horizontal`),s=K(()=>o.value?n.dropdownPlacement:`tmNodes`in e?`right-start`:`right`),c=K(()=>Math.max(n.collapsedIconSize??n.iconSize,n.iconSize));return{dropdownPlacement:s,activeIconSize:K(()=>!o.value&&e.root&&r.value?n.collapsedIconSize??n.iconSize:n.iconSize),maxIconSize:c,paddingLeft:K(()=>{if(o.value)return;let{collapsedWidth:t,indent:s,rootIndent:l}=n,{root:u,isGroup:d}=e,f=l===void 0?s:l;return u?r.value?t/2-c.value/2:f:a&&typeof a.paddingLeftRef.value==`number`?r.value?t/2-c.value/2:s/2+a.paddingLeftRef.value:i&&typeof i.paddingLeftRef.value==`number`?(d?s/2:s)+i.paddingLeftRef.value:0}),iconMarginRight:K(()=>{let{collapsedWidth:t,indent:i,rootIndent:a}=n,{value:s}=c,{root:l}=e;return o.value||!l||!r.value?Et:(a===void 0?i:a)+s+Et-(t+s)/2}),NMenu:t,NSubmenu:i,NMenuOptionGroup:a}}var Ot={internalKey:{type:[String,Number],required:!0},root:Boolean,isGroup:Boolean,level:{type:Number,required:!0},title:[String,Function],extra:[String,Function]},kt={...Ot,tmNode:{type:Object,required:!0},disabled:Boolean,icon:Function,onClick:Function},At=le(kt),jt=N({name:`MenuOption`,props:kt,setup(e){let t=Dt(e),{NSubmenu:n,NMenu:r,NMenuOptionGroup:i}=t,{props:a,mergedClsPrefixRef:o,mergedCollapsedRef:s}=r,c=n?n.mergedDisabledRef:i?i.mergedDisabledRef:{value:!1},l=K(()=>c.value||e.disabled);function u(t){let{onClick:n}=e;n&&n(t)}function d(t){l.value||(r.doSelect(e.internalKey,e.tmNode.rawNode),u(t))}return{mergedClsPrefix:o,dropdownPlacement:t.dropdownPlacement,paddingLeft:t.paddingLeft,iconMarginRight:t.iconMarginRight,maxIconSize:t.maxIconSize,activeIconSize:t.activeIconSize,mergedTheme:r.mergedThemeRef,menuProps:a,dropdownEnabled:h(()=>e.root&&s.value&&a.mode!==`horizontal`&&!l.value),selected:h(()=>r.mergedValueRef.value===e.internalKey),mergedDisabled:l,handleClick:d}},render(){let{mergedClsPrefix:e,mergedTheme:t,tmNode:r,menuProps:{renderLabel:i,nodeProps:a}}=this,s=a?.(r.rawNode);return y(),n(`div`,o(s,{role:`menuitem`,class:[`${e}-menu-item`,s?.class]}),[(y(),G(Se,{theme:t.peers.Tooltip,themeOverrides:t.peerOverrides.Tooltip,trigger:`hover`,placement:this.dropdownPlacement,disabled:!this.dropdownEnabled||this.title===void 0,internalExtraClass:[`menu-tooltip`]},{default:()=>i?i(r.rawNode):J(this.title),trigger:()=>(y(),G(Tt,{tmNode:r,clsPrefix:e,paddingLeft:this.paddingLeft,iconMarginRight:this.iconMarginRight,maxIconSize:this.maxIconSize,activeIconSize:this.activeIconSize,selected:this.selected,title:this.title,extra:this.extra,disabled:this.mergedDisabled,icon:this.icon,onClick:this.handleClick},null,8,[`tmNode`,`clsPrefix`,`paddingLeft`,`iconMarginRight`,`maxIconSize`,`activeIconSize`,`selected`,`title`,`extra`,`disabled`,`icon`,`onClick`]))},1032,[`theme`,`themeOverrides`,`placement`,`disabled`]))],16)}}),Mt={...Ot,tmNode:{type:Object,required:!0},tmNodes:{type:Array,required:!0}},Nt=le(Mt),Pt=N({name:`MenuOptionGroup`,props:Mt,setup(e){let t=Dt(e),{NSubmenu:r}=t,i=K(()=>r?.mergedDisabledRef.value?!0:e.tmNode.disabled);S(vt,{paddingLeftRef:t.paddingLeft,mergedDisabledRef:i});let{mergedClsPrefixRef:a,props:s}=m(Q);return function(){let{value:r}=a,i=t.paddingLeft.value,{nodeProps:c}=s,l=c?.(e.tmNode.rawNode);return(()=>{let t=I(`45eca6a63be5028b`);return y(),n(`div`,{class:B(`${r}-menu-item-group`),role:`group`},[D(`div`,o(l,{class:[`${r}-menu-item-group-title`,l?.class],style:[l?.style||``,i===void 0?``:`padding-left: ${i}px;`]}),[U(()=>J(e.title)),e.extra?(y(),n(j,{key:0},[t[0]||=U(` `,-1),U(()=>J(e.extra))],64)):U(()=>null)],16),D(`div`,null,[U(()=>e.tmNodes.map(e=>Ht(e,s)))])],2)})()}}}),Ft=[`aria-expanded`,`id`],It=[`aria-expanded`,`id`],Lt={...Ot,rawNodes:{type:Array,default:()=>[]},tmNodes:{type:Array,default:()=>[]},tmNode:{type:Object,required:!0},disabled:Boolean,icon:Function,onClick:Function,domId:String,virtualChildActive:{type:Boolean,default:void 0},isEllipsisPlaceholder:Boolean},Rt=le(Lt),zt=N({name:`Submenu`,props:Lt,setup(e){let t=Dt(e),{NMenu:n,NSubmenu:r}=t,{props:i,mergedCollapsedRef:a,mergedThemeRef:o}=n,s=K(()=>{let{disabled:t}=e;return r?.mergedDisabledRef.value||i.disabled?!0:t}),c=E(!1);S(_t,{paddingLeftRef:t.paddingLeft,mergedDisabledRef:s}),S(vt,null);function l(){let{onClick:t}=e;t&&t()}function u(){s.value||(a.value||n.toggleExpand(e.internalKey),l())}function d(e){c.value=e}return{menuProps:i,mergedTheme:o,doSelect:n.doSelect,inverted:n.invertedRef,isHorizontal:n.isHorizontalRef,mergedClsPrefix:n.mergedClsPrefixRef,maxIconSize:t.maxIconSize,activeIconSize:t.activeIconSize,iconMarginRight:t.iconMarginRight,dropdownPlacement:t.dropdownPlacement,dropdownShow:c,paddingLeft:t.paddingLeft,mergedDisabled:s,mergedValue:n.mergedValueRef,childActive:h(()=>e.virtualChildActive??n.activePathRef.value.includes(e.internalKey)),collapsed:K(()=>i.mode===`horizontal`?!1:a.value?!0:!n.mergedExpandedKeysRef.value.includes(e.internalKey)),dropdownEnabled:K(()=>!s.value&&(i.mode===`horizontal`||a.value)),handlePopoverShowChange:d,handleClick:u}},render(){let{mergedClsPrefix:e,menuProps:{renderIcon:t,renderLabel:r}}=this,i=()=>{let{isHorizontal:e,paddingLeft:t,collapsed:r,mergedDisabled:i,maxIconSize:a,activeIconSize:s,title:c,childActive:l,icon:u,handleClick:d,menuProps:{nodeProps:f},dropdownShow:p,iconMarginRight:m,tmNode:h,mergedClsPrefix:g,isEllipsisPlaceholder:_,extra:v}=this,b=f?.(h.rawNode);return y(),n(`div`,o(b,{class:[`${g}-menu-item`,b?.class],role:`menuitem`}),[(y(),G(Tt,{tmNode:h,paddingLeft:t,collapsed:r,disabled:i,iconMarginRight:m,maxIconSize:a,activeIconSize:s,title:c,extra:v,showArrow:!e,childActive:l,clsPrefix:g,icon:u,hover:p,onClick:d,isEllipsisPlaceholder:_},null,8,[`tmNode`,`paddingLeft`,`collapsed`,`disabled`,`iconMarginRight`,`maxIconSize`,`activeIconSize`,`title`,`extra`,`showArrow`,`childActive`,`clsPrefix`,`icon`,`hover`,`onClick`,`isEllipsisPlaceholder`]))],16)},a=()=>(y(),G(ee,null,{default:()=>{let{tmNodes:t,collapsed:r}=this;return r?null:(y(),n(`div`,{key:1,class:B(`${e}-submenu-children`),role:`menu`},[U(()=>t.map(e=>Ht(e,this.menuProps)))],2))}},1024));return this.root?(y(),G(we,o({key:2,size:`large`,trigger:`hover`},this.menuProps?.dropdownProps,{themeOverrides:this.mergedTheme.peerOverrides.Dropdown,theme:this.mergedTheme.peers.Dropdown,builtinThemeOverrides:{fontSizeLarge:`14px`,optionIconSizeLarge:`18px`},value:this.mergedValue,disabled:!this.dropdownEnabled,placement:this.dropdownPlacement,keyField:this.menuProps.keyField,labelField:this.menuProps.labelField,childrenField:this.menuProps.childrenField,onUpdateShow:this.handlePopoverShowChange,options:this.rawNodes,onSelect:this.doSelect,inverted:this.inverted,renderIcon:t,renderLabel:r}),{default:()=>(y(),n(`div`,{class:B(`${e}-submenu`),role:`menu`,"aria-expanded":!this.collapsed,id:this.domId},[U(()=>i()),this.isHorizontal?U(()=>null):(y(),n(j,{key:1},[U(()=>a())],64))],10,Ft))},1040,[`themeOverrides`,`theme`,`value`,`disabled`,`placement`,`keyField`,`labelField`,`childrenField`,`onUpdateShow`,`options`,`onSelect`,`inverted`,`renderIcon`,`renderLabel`])):(y(),n(`div`,{key:3,class:B(`${e}-submenu`),role:`menu`,"aria-expanded":!this.collapsed,id:this.domId},[U(()=>i()),U(()=>a())],10,It))}});function Bt(e){return e.type===`divider`||e.type===`render`}function Vt(e){return e.type===`divider`}function Ht(e,t){let{rawNode:n}=e,{show:r}=n;if(r===!1)return null;if(Bt(n))return Vt(n)?(y(),G(St,o({key:e.key},n.props),null,16)):null;let{labelField:i}=t,{key:a,level:s,isGroup:c}=e,l={...n,title:n.title||n[i],extra:n.titleExtra||n.extra,key:a,internalKey:a,level:s,root:s===0,isGroup:c};return e.children?e.isGroup?p(Pt,_e(l,Nt,{tmNode:e,tmNodes:e.children,key:a})):p(zt,_e(l,Rt,{key:a,rawNodes:n[t.childrenField],tmNodes:e.children,tmNode:e})):p(jt,_e(l,At,{key:a,tmNode:e}))}var Ut={...d.props,options:{type:Array,default:()=>[]},collapsed:{type:Boolean,default:void 0},collapsedWidth:{type:Number,default:48},iconSize:{type:Number,default:20},collapsedIconSize:{type:Number,default:24},rootIndent:Number,indent:{type:Number,default:32},labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},disabledField:{type:String,default:`disabled`},defaultExpandAll:Boolean,defaultExpandedKeys:Array,expandedKeys:Array,value:[String,Number],defaultValue:{type:[String,Number],default:null},mode:{type:String,default:`vertical`},watchProps:{type:Array,default:void 0},disabled:Boolean,show:{type:Boolean,default:!0},inverted:Boolean,"onUpdate:expandedKeys":[Function,Array],onUpdateExpandedKeys:[Function,Array],onUpdateValue:[Function,Array],"onUpdate:value":[Function,Array],expandIcon:Function,renderIcon:Function,renderLabel:Function,renderExtra:Function,dropdownProps:Object,accordion:Boolean,nodeProps:Function,dropdownPlacement:{type:String,default:`bottom`},responsive:Boolean,items:Array,onOpenNamesChange:[Function,Array],onSelect:[Function,Array],onExpandedNamesChange:[Function,Array],expandedNames:Array,defaultExpandedNames:Array},Wt=N({name:`Menu`,inheritAttrs:!1,props:Ut,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=M(e),r=d(`Menu`,`-menu`,xt,ue,e,t),i=m(Qe,null),a=K(()=>{let{collapsed:t}=e;if(t!==void 0)return t;if(i){let{collapseModeRef:e,collapsedRef:t}=i;if(e.value===`width`)return t.value??!1}return!1}),o=K(()=>{let{keyField:t,childrenField:n,disabledField:r}=e;return xe(e.items||e.options,{getIgnored(e){return Bt(e)},getChildren(e){return e[n]},getDisabled(e){return e[r]},getKey(e){return e[t]??e.name}})}),s=K(()=>new Set(o.value.treeNodes.map(e=>e.key))),{watchProps:c}=e,l=E(null);c?.includes(`defaultValue`)?g(()=>{l.value=e.defaultValue}):l.value=e.defaultValue;let u=O(e,`value`),p=ie(u,l),h=E([]),v=()=>{h.value=e.defaultExpandAll?o.value.getNonLeafKeys():e.defaultExpandedNames||e.defaultExpandedKeys||o.value.getPath(p.value,{includeSelf:!1}).keyPath};c?.includes(`defaultExpandedKeys`)?g(v):v();let b=Ce(e,[`expandedNames`,`expandedKeys`]),x=ie(b,h),C=K(()=>o.value.treeNodes),w=K(()=>o.value.getPath(p.value).keyPath);S(Q,{props:e,mergedCollapsedRef:a,mergedThemeRef:r,mergedValueRef:p,mergedExpandedKeysRef:x,activePathRef:w,mergedClsPrefixRef:t,isHorizontalRef:K(()=>e.mode===`horizontal`),invertedRef:O(e,`inverted`),doSelect:T,toggleExpand:k});function T(t,n){let{"onUpdate:value":r,onUpdateValue:i,onSelect:a}=e;i&&f(i,t,n),r&&f(r,t,n),a&&f(a,t,n),l.value=t}function D(t){let{"onUpdate:expandedKeys":n,onUpdateExpandedKeys:r,onExpandedNamesChange:i,onOpenNamesChange:a}=e;n&&f(n,t),r&&f(r,t),i&&f(i,t),a&&f(a,t),h.value=t}function k(t){let n=Array.from(x.value),r=n.findIndex(e=>e===t);if(~r)n.splice(r,1);else{if(e.accordion&&s.value.has(t)){let e=n.findIndex(e=>s.value.has(e));e>-1&&n.splice(e,1)}n.push(t)}D(n)}let A=t=>{let n=o.value.getPath(t??p.value,{includeSelf:!1}).keyPath;if(!n.length)return;let r=Array.from(x.value),i=new Set([...r,...n]);e.accordion&&s.value.forEach(e=>{i.has(e)&&!n.includes(e)&&i.delete(e)}),D(Array.from(i))},j=K(()=>{let{inverted:t}=e,{common:{cubicBezierEaseInOut:n},self:i}=r.value,{borderRadius:a,borderColorHorizontal:o,fontSize:s,itemHeight:c,dividerColor:l}=i,u={"--n-divider-color":l,"--n-bezier":n,"--n-font-size":s,"--n-border-color-horizontal":o,"--n-border-radius":a,"--n-item-height":c};return t?(u[`--n-group-text-color`]=i.groupTextColorInverted,u[`--n-color`]=i.colorInverted,u[`--n-item-text-color`]=i.itemTextColorInverted,u[`--n-item-text-color-hover`]=i.itemTextColorHoverInverted,u[`--n-item-text-color-active`]=i.itemTextColorActiveInverted,u[`--n-item-text-color-child-active`]=i.itemTextColorChildActiveInverted,u[`--n-item-text-color-child-active-hover`]=i.itemTextColorChildActiveInverted,u[`--n-item-text-color-active-hover`]=i.itemTextColorActiveHoverInverted,u[`--n-item-icon-color`]=i.itemIconColorInverted,u[`--n-item-icon-color-hover`]=i.itemIconColorHoverInverted,u[`--n-item-icon-color-active`]=i.itemIconColorActiveInverted,u[`--n-item-icon-color-active-hover`]=i.itemIconColorActiveHoverInverted,u[`--n-item-icon-color-child-active`]=i.itemIconColorChildActiveInverted,u[`--n-item-icon-color-child-active-hover`]=i.itemIconColorChildActiveHoverInverted,u[`--n-item-icon-color-collapsed`]=i.itemIconColorCollapsedInverted,u[`--n-item-text-color-horizontal`]=i.itemTextColorHorizontalInverted,u[`--n-item-text-color-hover-horizontal`]=i.itemTextColorHoverHorizontalInverted,u[`--n-item-text-color-active-horizontal`]=i.itemTextColorActiveHorizontalInverted,u[`--n-item-text-color-child-active-horizontal`]=i.itemTextColorChildActiveHorizontalInverted,u[`--n-item-text-color-child-active-hover-horizontal`]=i.itemTextColorChildActiveHoverHorizontalInverted,u[`--n-item-text-color-active-hover-horizontal`]=i.itemTextColorActiveHoverHorizontalInverted,u[`--n-item-icon-color-horizontal`]=i.itemIconColorHorizontalInverted,u[`--n-item-icon-color-hover-horizontal`]=i.itemIconColorHoverHorizontalInverted,u[`--n-item-icon-color-active-horizontal`]=i.itemIconColorActiveHorizontalInverted,u[`--n-item-icon-color-active-hover-horizontal`]=i.itemIconColorActiveHoverHorizontalInverted,u[`--n-item-icon-color-child-active-horizontal`]=i.itemIconColorChildActiveHorizontalInverted,u[`--n-item-icon-color-child-active-hover-horizontal`]=i.itemIconColorChildActiveHoverHorizontalInverted,u[`--n-arrow-color`]=i.arrowColorInverted,u[`--n-arrow-color-hover`]=i.arrowColorHoverInverted,u[`--n-arrow-color-active`]=i.arrowColorActiveInverted,u[`--n-arrow-color-active-hover`]=i.arrowColorActiveHoverInverted,u[`--n-arrow-color-child-active`]=i.arrowColorChildActiveInverted,u[`--n-arrow-color-child-active-hover`]=i.arrowColorChildActiveHoverInverted,u[`--n-item-color-hover`]=i.itemColorHoverInverted,u[`--n-item-color-active`]=i.itemColorActiveInverted,u[`--n-item-color-active-hover`]=i.itemColorActiveHoverInverted,u[`--n-item-color-active-collapsed`]=i.itemColorActiveCollapsedInverted):(u[`--n-group-text-color`]=i.groupTextColor,u[`--n-color`]=i.color,u[`--n-item-text-color`]=i.itemTextColor,u[`--n-item-text-color-hover`]=i.itemTextColorHover,u[`--n-item-text-color-active`]=i.itemTextColorActive,u[`--n-item-text-color-child-active`]=i.itemTextColorChildActive,u[`--n-item-text-color-child-active-hover`]=i.itemTextColorChildActiveHover,u[`--n-item-text-color-active-hover`]=i.itemTextColorActiveHover,u[`--n-item-icon-color`]=i.itemIconColor,u[`--n-item-icon-color-hover`]=i.itemIconColorHover,u[`--n-item-icon-color-active`]=i.itemIconColorActive,u[`--n-item-icon-color-active-hover`]=i.itemIconColorActiveHover,u[`--n-item-icon-color-child-active`]=i.itemIconColorChildActive,u[`--n-item-icon-color-child-active-hover`]=i.itemIconColorChildActiveHover,u[`--n-item-icon-color-collapsed`]=i.itemIconColorCollapsed,u[`--n-item-text-color-horizontal`]=i.itemTextColorHorizontal,u[`--n-item-text-color-hover-horizontal`]=i.itemTextColorHoverHorizontal,u[`--n-item-text-color-active-horizontal`]=i.itemTextColorActiveHorizontal,u[`--n-item-text-color-child-active-horizontal`]=i.itemTextColorChildActiveHorizontal,u[`--n-item-text-color-child-active-hover-horizontal`]=i.itemTextColorChildActiveHoverHorizontal,u[`--n-item-text-color-active-hover-horizontal`]=i.itemTextColorActiveHoverHorizontal,u[`--n-item-icon-color-horizontal`]=i.itemIconColorHorizontal,u[`--n-item-icon-color-hover-horizontal`]=i.itemIconColorHoverHorizontal,u[`--n-item-icon-color-active-horizontal`]=i.itemIconColorActiveHorizontal,u[`--n-item-icon-color-active-hover-horizontal`]=i.itemIconColorActiveHoverHorizontal,u[`--n-item-icon-color-child-active-horizontal`]=i.itemIconColorChildActiveHorizontal,u[`--n-item-icon-color-child-active-hover-horizontal`]=i.itemIconColorChildActiveHoverHorizontal,u[`--n-arrow-color`]=i.arrowColor,u[`--n-arrow-color-hover`]=i.arrowColorHover,u[`--n-arrow-color-active`]=i.arrowColorActive,u[`--n-arrow-color-active-hover`]=i.arrowColorActiveHover,u[`--n-arrow-color-child-active`]=i.arrowColorChildActive,u[`--n-arrow-color-child-active-hover`]=i.arrowColorChildActiveHover,u[`--n-item-color-hover`]=i.itemColorHover,u[`--n-item-color-active`]=i.itemColorActive,u[`--n-item-color-active-hover`]=i.itemColorActiveHover,u[`--n-item-color-active-collapsed`]=i.itemColorActiveCollapsed),u}),N=n?_(`menu`,K(()=>e.inverted?`a`:`b`),j,e):void 0,P=ce(),F=E(null),I=E(null),L=!0,R=()=>{L?L=!1:F.value?.sync({showAllItemsBeforeCalculate:!0})};function z(){return document.getElementById(P)}let B=E(-1);function V(t){B.value=e.options.length-t}function H(e){e||(B.value=-1)}let U=K(()=>{let t=B.value;return{children:t===-1?[]:e.options.slice(t)}}),ee=K(()=>{let{childrenField:t,disabledField:n,keyField:r}=e;return xe([U.value],{getIgnored(e){return Bt(e)},getChildren(e){return e[t]},getDisabled(e){return e[n]},getKey(e){return e[r]??e.name}})}),W=K(()=>xe([{}]).treeNodes[0]);function te(){if(B.value===-1)return y(),G(zt,{root:!0,level:0,key:`__ellpisisGroupPlaceholder__`,internalKey:`__ellpisisGroupPlaceholder__`,title:`···`,tmNode:W.value,domId:P,isEllipsisPlaceholder:!0},null,8,[`tmNode`,`domId`]);let e=ee.value.treeNodes[0],t=w.value,n=!!e.children?.some(e=>t.includes(e.key));return y(),G(zt,{level:0,root:!0,key:`__ellpisisGroup__`,internalKey:`__ellpisisGroup__`,title:`···`,virtualChildActive:n,tmNode:e,domId:P,rawNodes:e.rawNode.children||[],tmNodes:e.children||[],isEllipsisPlaceholder:!0},null,8,[`virtualChildActive`,`tmNode`,`domId`,`rawNodes`,`tmNodes`])}return{mergedClsPrefix:t,controlledExpandedKeys:b,uncontrolledExpanededKeys:h,mergedExpandedKeys:x,uncontrolledValue:l,mergedValue:p,activePath:w,tmNodes:C,mergedTheme:r,mergedCollapsed:a,cssVars:n?void 0:j,themeClass:N?.themeClass,overflowRef:F,counterRef:I,updateCounter:()=>{},onResize:R,onUpdateOverflow:H,onUpdateCount:V,renderCounter:te,getCounter:z,onRender:N?.onRender,showOption:A,deriveResponsiveState:R}},render(){let{mergedClsPrefix:e,mode:t,themeClass:n,onRender:r}=this;r?.();let i=()=>this.tmNodes.map(e=>Ht(e,this.$props)),a=t===`horizontal`&&this.responsive,s=()=>p(`div`,o(this.$attrs,{role:t===`horizontal`?`menubar`:`menu`,class:[`${e}-menu`,n,`${e}-menu--${t}`,a&&`${e}-menu--responsive`,this.mergedCollapsed&&`${e}-menu--collapsed`],style:this.cssVars}),a?(y(),G(ye,{key:2,ref:`overflowRef`,onUpdateOverflow:this.onUpdateOverflow,getCounter:this.getCounter,onUpdateCount:this.onUpdateCount,updateCounter:this.updateCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:i,counter:this.renderCounter},1032,[`onUpdateOverflow`,`getCounter`,`onUpdateCount`,`updateCounter`])):i());return a?(y(),G(fe,{key:3,onResize:this.onResize},{default:s},1032,[`onResize`])):s()}}),Gt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},Kt=N({name:`LogOutOutline`,render:function(e,t){return y(),n(`svg`,Gt,t[0]||=[D(`path`,{d:`M304 336v40a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V136a40 40 0 0 1 40-40h152c22.09 0 48 17.91 48 40v40`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),D(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M368 336l80-80l-80-80`},null,-1),D(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 256h256`},null,-1)])}}),qt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},Jt=N({name:`MenuOutline`,render:function(e,t){return y(),n(`svg`,qt,t[0]||=[D(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 160h352`},null,-1),D(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 256h352`},null,-1),D(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 352h352`},null,-1)])}}),Yt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},Xt=N({name:`ReturnDownBackOutline`,render:function(e,t){return y(),n(`svg`,Yt,t[0]||=[D(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M112 352l-64-64l64-64`},null,-1),D(`path`,{d:`M64 288h294c58.76 0 106-49.33 106-108v-20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),Zt=[{key:`dashboard`,title:`仪表盘`,icon:Ve,path:`/dashboard`},{key:`system-management`,title:`系统管理`,icon:We,children:[{path:`/config/system`,title:`系统配置`},{path:`/config/plugin`,title:`插件管理`},{path:`/config/theme`,title:`主题配置`},{path:`/config/notice`,title:`公告管理`},{path:`/config/payment`,title:`支付配置`},{path:`/config/knowledge`,title:`知识库管理`},{path:`/config/system-status`,title:`系统状态`},{path:`/config/audit-log`,title:`审计日志`}]},{key:`node-management`,title:`节点管理`,icon:Je,children:[{path:`/server/machine`,title:`服务器管理`},{path:`/server/manage`,title:`节点管理`},{path:`/server/group`,title:`权限组管理`},{path:`/server/route`,title:`路由管理`}]},{key:`subscription-management`,title:`订阅管理`,icon:Fe,children:[{path:`/finance/plan`,title:`套餐管理`},{path:`/finance/order`,title:`订单管理`},{path:`/finance/affiliate`,title:`邀请与佣金`},{path:`/finance/coupon`,title:`优惠券管理`},{path:`/finance/gift-card`,title:`礼品卡管理`}]},{key:`user-management`,title:`用户管理`,icon:Ke,children:[{path:`/user/manage`,title:`用户管理`},{path:`/user/ticket`,title:`工单管理`},{path:`/user/traffic-reset-logs`,title:`流量周期与重置`},{path:`/user/login-log`,title:`登录记录`}]}];function Qt(e,t){let n;for(let r of t)(e===r||e.startsWith(r+`/`))&&(!n||r.length>n.length)&&(n=r);return n}var $t={class:`palette`,role:`dialog`,"aria-label":`搜索菜单`},en={key:0,class:`palette-list`},tn=[`onMouseenter`,`onClick`],nn={class:`palette-title`},rn={key:0,class:`palette-parent`},an=ae(N({__name:`CommandPalette`,props:{show:{type:Boolean},items:{}},emits:[`update:show`],setup(t,{emit:i}){let a=t,o=i,c=je(),u=E(``),d=E(0),f=E(null),p=K(()=>{let e=u.value.trim().toLowerCase();if(!e)return a.items;let t=e.split(/\s+/);return a.items.filter(e=>{let n=`${e.parent??``} ${e.title} ${e.path}`.toLowerCase();return t.every(e=>n.includes(e))})});w(()=>a.show,async e=>{e&&(u.value=``,d.value=0,await l(),f.value?.focus())}),w(u,()=>d.value=0);function m(e){e&&(o(`update:show`,!1),c.push(e.path))}function h(e){e.key===`ArrowDown`?(e.preventDefault(),d.value=Math.min(d.value+1,p.value.length-1)):e.key===`ArrowUp`?(e.preventDefault(),d.value=Math.max(d.value-1,0)):e.key===`Enter`&&(e.preventDefault(),m(p.value[d.value]))}return(i,a)=>(y(),G(P(oe),{show:t.show,"auto-focus":!1,"transform-origin":`center`,"onUpdate:show":a[1]||=e=>o(`update:show`,e)},{default:e(()=>[D(`div`,$t,[r(P(Ee),{ref_key:`inputRef`,ref:f,value:u.value,"onUpdate:value":a[0]||=e=>u.value=e,placeholder:`搜索菜单和功能...`,size:`large`,clearable:``,onKeydown:h},{prefix:e(()=>[r(P(q),null,{default:e(()=>[r(P(qe))]),_:1})]),_:1},8,[`value`]),a[2]||=D(`div`,{class:`palette-group`},`菜单导航`,-1),p.value.length?(y(),n(`ul`,en,[(y(!0),n(j,null,s(p.value,(t,i)=>(y(),n(`li`,{key:t.path,class:H([`palette-item`,{active:i===d.value}]),onMouseenter:e=>d.value=i,onClick:e=>m(t)},[D(`span`,nn,L(t.title),1),t.parent?(y(),n(`span`,rn,L(t.parent),1)):v(``,!0),i===d.value?(y(),G(P(q),{key:1,class:`palette-enter`},{default:e(()=>[r(P(Xt))]),_:1})):v(``,!0)],42,tn))),128))])):(y(),G(P(ve),{key:1,description:`未找到结果`,style:{padding:`24px 0`}}))])]),_:1},8,[`show`]))}}),[[`__scopeId`,`data-v-70690d50`]]),on=[`src`],sn={key:1,class:`brand-mark`},cn={key:2,class:`brand-title`},ln={key:0,class:`sider-version`},un={class:`brand`},dn=[`src`],fn={key:1,class:`brand-mark`},pn={class:`brand-title`},mn={class:`header-left`},hn={class:`crumbs`,"aria-label":`breadcrumb`},gn={key:0,class:`crumb-sep`},_n={class:`header-right`},vn={class:`user-chip`,type:`button`},yn={key:2,class:`user-email`},bn=ae(N({__name:`AdminLayout`,setup(t){let a=Pe(),o=je(),c=E(!1),l=E(!1),d=e=>()=>p(q,null,{default:()=>p(e)}),f=(e,t,n)=>()=>p(Ne,{to:e},{default:()=>n?[t,p(be,{size:`tiny`,bordered:!1,style:`margin-left:6px`},{default:()=>n})]:t}),m=K(()=>Ge(He.list)),h=K(()=>[...Zt.map(e=>e.path?{key:e.path,label:f(e.path,e.title),icon:d(e.icon)}:{key:e.key,label:e.title,icon:d(e.icon),children:(e.children||[]).map(e=>({key:e.path,label:f(e.path,e.title)}))}),...m.value.map(e=>({key:e.key,label:()=>[e.title,p(be,{size:`tiny`,bordered:!1,style:`margin-left:6px`},{default:()=>e.badge})],icon:d(e.icon),children:e.items.map(e=>({key:e.key,label:f(e.href,e.title,e.label),icon:d(e.icon)}))}))]),g=K(()=>{let e=[];for(let t of Zt){t.path&&e.push({key:t.path,path:t.path,title:t.title});for(let n of t.children||[])e.push({key:n.path,path:n.path,title:n.title,parent:t.title})}for(let t of m.value)for(let n of t.items)e.push({key:n.key,path:n.href,title:n.title,parent:t.title});return e}),_=K(()=>g.value),b=K(()=>a.meta.reuse?a.matched[a.matched.length-1]?.path??a.path:a.path),S=K(()=>{let e=Qt(a.path,g.value.map(e=>e.path));return e?g.value.find(t=>t.path===e):void 0}),C=K(()=>S.value?.key??a.path),T=E(Zt.filter(e=>!e.path).map(e=>e.key));w(m,e=>{for(let t of e)T.value.includes(t.key)||T.value.push(t.key)});let O=K(()=>{let e=S.value,t=a.meta.title||``;if(!e)return[t];let n=e.parent?[e.parent,e.title]:[e.title];return t&&t!==e.title&&a.path!==e.path&&n.push(t),n}),k=K(()=>Y.themeMode===`light`?Be:Y.themeMode===`dark`?Re:ze),A=K(()=>Y.themeMode===`light`?`浅色模式`:Y.themeMode===`dark`?`深色模式`:`跟随系统`),M=K(()=>[{key:`header`,type:`render`,render:()=>p(`div`,{class:`user-menu-head`},[p(`div`,{class:`user-menu-name`},(Z.user?.email||`管理员`).split(`@`)[0]),p(`div`,{class:`user-menu-mail`},Z.user?.email||``)])},{type:`divider`,key:`d0`},{key:`settings`,label:`系统配置`,icon:d(We)},{key:`legacy`,label:`切换到旧版后台`,icon:d(Ye)},{type:`divider`,key:`d1`},{key:`logout`,label:`退出登录`,icon:d(Kt)}]);async function N(e){if(e===`settings`)o.push(`/config/system`);else if(e===`legacy`)window.location.href=X.legacyAdminUrl;else if(e===`logout`){if(!await he({title:`退出登录`,content:`确定要退出当前管理员账号吗？`,type:`info`}))return;Me(),o.replace(`/login`)}}function F(e){e.defaultPrevented||(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()===`k`&&(e.preventDefault(),l.value=!l.value)}w(()=>a.path,()=>c.value=!1),x(async()=>{if(window.addEventListener(`keydown`,F),Ue().catch(()=>void 0),!Z.user)try{Z.user=await Te.get(`/api/v2/user/info`,void 0,{silent:!0})}catch{}}),ne(()=>window.removeEventListener(`keydown`,F));let I=E(!1),B=K(()=>(Z.user?.email||`AD`).slice(0,2).toUpperCase()),V=/Mac|iPhone|iPad/.test(navigator.platform);return(t,a)=>{let o=R(`router-view`);return y(),G(P(it),{"has-sider":``,class:`admin-root`},{default:e(()=>[P(Y).isMobile?(y(),G(P(ke),{key:1,show:c.value,"onUpdate:show":a[2]||=e=>c.value=e,placement:`left`,width:270},{default:e(()=>[r(P(Ae),{"body-content-style":{padding:0}},{default:e(()=>[D(`div`,un,[P(X).logo?(y(),n(`img`,{key:0,src:P(X).logo,class:`brand-logo`,alt:``},null,8,dn)):(y(),n(`div`,fn,L(P(X).title.slice(0,1)),1)),D(`span`,pn,L(P(X).title),1)]),r(P(Wt),{"expanded-keys":T.value,"onUpdate:expandedKeys":a[1]||=e=>T.value=e,value:C.value,options:h.value,indent:18},null,8,[`expanded-keys`,`value`,`options`])]),_:1})]),_:1},8,[`show`])):(y(),G(P(gt),{key:0,bordered:``,"collapse-mode":`width`,collapsed:P(Y).siderCollapsed,"collapsed-width":64,width:236,"native-scrollbar":!1,class:`admin-sider`},{default:e(()=>[D(`div`,{class:H([`brand`,{collapsed:P(Y).siderCollapsed}])},[P(X).logo?(y(),n(`img`,{key:0,src:P(X).logo,class:`brand-logo`,alt:``},null,8,on)):(y(),n(`div`,sn,L(P(X).title.slice(0,1)),1)),P(Y).siderCollapsed?v(``,!0):(y(),n(`span`,cn,L(P(X).title),1))],2),r(P(Wt),{"expanded-keys":T.value,"onUpdate:expandedKeys":a[0]||=e=>T.value=e,value:C.value,options:h.value,collapsed:P(Y).siderCollapsed,"collapsed-width":64,"collapsed-icon-size":20,indent:18},null,8,[`expanded-keys`,`value`,`options`,`collapsed`]),P(Y).siderCollapsed?v(``,!0):(y(),n(`div`,ln,[a[9]||=D(`span`,{class:`dot`},null,-1),i(`v`+L(P(X).version),1)]))]),_:1},8,[`collapsed`])),r(P(it),{class:`admin-main`,"native-scrollbar":!0},{default:e(()=>[r(P(ct),{bordered:``,class:`admin-header`},{default:e(()=>[D(`div`,mn,[P(Y).isMobile?(y(),G(P(z),{key:0,quaternary:``,circle:``,"aria-label":`切换导航`,onClick:a[3]||=e=>c.value=!0},{icon:e(()=>[r(P(q),null,{default:e(()=>[r(P(Jt))]),_:1})]),_:1})):(y(),G(P(z),{key:1,quaternary:``,circle:``,"aria-label":P(Y).siderCollapsed?`展开侧栏`:`收起侧栏`,onClick:a[4]||=e=>P(Y).siderCollapsed=!P(Y).siderCollapsed},{icon:e(()=>[r(P(q),null,{default:e(()=>[P(Y).siderCollapsed?(y(),G(P(Le),{key:0})):(y(),G(P(Ie),{key:1}))]),_:1})]),_:1},8,[`aria-label`])),D(`nav`,hn,[(y(!0),n(j,null,s(O.value,(e,t)=>(y(),n(j,{key:t},[t>0?(y(),n(`span`,gn,`/`)):v(``,!0),D(`span`,{class:H({"crumb-current":t===O.value.length-1})},L(e),3)],64))),128))])]),D(`div`,_n,[P(Y).isMobile?(y(),G(P(z),{key:1,quaternary:``,circle:``,"aria-label":`搜索`,onClick:a[6]||=e=>l.value=!0},{icon:e(()=>[r(P(q),null,{default:e(()=>[r(P(qe))]),_:1})]),_:1})):(y(),n(`button`,{key:0,type:`button`,class:`search-trigger`,onClick:a[5]||=e=>l.value=!0},[r(P(q),null,{default:e(()=>[r(P(qe))]),_:1}),a[10]||=D(`span`,null,`搜索菜单和功能...`,-1),D(`kbd`,null,L(P(V)?`⌘`:`Ctrl`)+` K`,1)])),r(P(Se),null,{trigger:e(()=>[r(P(z),{quaternary:``,circle:``,"aria-label":A.value,onClick:P(de)},{icon:e(()=>[r(P(q),null,{default:e(()=>[(y(),G(u(k.value)))]),_:1})]),_:1},8,[`aria-label`,`onClick`])]),default:e(()=>[i(` `+L(A.value)+`（点击切换） `,1)]),_:1}),r(P(we),{trigger:`click`,placement:`bottom-end`,options:M.value,onSelect:N},{default:e(()=>[D(`button`,vn,[P(Z).user?.avatar_url&&!I.value?(y(),G(P(De),{key:0,round:``,size:28,src:P(Z).user.avatar_url,"img-props":{referrerpolicy:`no-referrer`},onError:a[7]||=e=>I.value=!0},null,8,[`src`])):(y(),G(P(De),{key:1,round:``,size:28,class:`user-avatar`},{default:e(()=>[i(L(B.value),1)]),_:1})),P(Y).isMobile?v(``,!0):(y(),n(`span`,yn,L(P(Z).user?.email||`管理员`),1))])]),_:1},8,[`options`])])]),_:1}),r(P(at),{class:`admin-content`,"content-class":`admin-content-inner`},{default:e(()=>[r(o,null,{default:e(({Component:e})=>[(y(),G(u(e),{key:b.value}))]),_:1})]),_:1})]),_:1}),r(an,{show:l.value,"onUpdate:show":a[8]||=e=>l.value=e,items:_.value},null,8,[`show`,`items`])]),_:1})}}}),[[`__scopeId`,`data-v-12298087`]]);export{bn as default};