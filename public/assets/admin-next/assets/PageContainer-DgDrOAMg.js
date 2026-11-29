import{$t as e,A as t,Bn as n,Cn as r,Dn as i,F as a,Fn as o,In as s,Kn as c,L as l,Ln as u,M as d,Mn as f,N as p,Nn as m,O as h,P as g,Qn as _,R as v,Sn as y,T as b,Un as x,Vn as S,Wn as C,Xt as w,Zn as T,Zt as E,_ as D,ar as O,bn as k,cr as A,ct as j,dn as M,en as N,er as P,f as F,fr as I,ft as ee,hn as L,ht as te,kn as R,nn as z,ot as B,pr as V,sn as H,st as U,tn as W,ut as G,xn as K,yn as q,zn as J}from"./light-DR5DowoZ.js";import{c as Y,r as ne,s as re,t as ie}from"./_plugin-vue_export-helper-OG_9PC1C.js";import{$ as X,Bt as Z,G as ae,Ht as oe,K as se,Nt as Q,Q as ce,R as le,Rt as $,Vt as ue,Z as de,_t as fe,lt as pe,ot as me,pt as he,ut as ge}from"./discrete-DELtCV3k.js";import{C as _e,S as ve,_ as ye,b as be,c as xe,d as Se,f as Ce,g as we,h as Te,i as Ee,m as De,n as Oe,p as ke,r as Ae,v as je,w as Me,x as Ne}from"./Tooltip-DZT37E-z.js";function Pe(e){return e&-e}var Fe=class{constructor(e,t){this.l=e,this.min=t;let n=Array(e+1);for(let t=0;t<e+1;++t)n[t]=0;this.ft=n}add(e,t){if(t===0)return;let{l:n,ft:r}=this;for(e+=1;e<=n;)r[e]+=t,e+=Pe(e)}get(e){return this.sum(e+1)-this.sum(e)}sum(e){if(e===void 0&&(e=this.l),e<=0)return 0;let{ft:t,min:n,l:r}=this;if(e>r)throw Error("[FinweckTree.sum]: `i` is larger than length.");let i=e*n;for(;e>0;)i+=t[e],e-=Pe(e);return i}getBound(e){let t=0,n=this.l;for(;n>t;){let r=Math.floor((t+n)/2),i=this.sum(r);if(i>e)n=r;else if(i<e){if(t===r)return this.sum(t+1)<=e?t+1:r;t=r}else return r}return t}},Ie;function Le(){return typeof document>`u`?!1:(Ie===void 0&&(Ie=`matchMedia`in window&&window.matchMedia(`(pointer:coarse)`).matches),Ie)}var Re;function ze(){return typeof document>`u`?1:(Re===void 0&&(Re=`chrome`in window?window.devicePixelRatio:1),Re)}var Be=`VVirtualListXScroll`;function Ve({columnsRef:e,renderColRef:t,renderItemWithColsRef:n}){let r=O(0),i=O(0),a=q(()=>{let t=e.value;if(t.length===0)return null;let n=new Fe(t.length,0);return t.forEach((e,t)=>{n.add(t,e.width)}),n}),o=g(()=>{let e=a.value;return e===null?0:Math.max(e.getBound(i.value)-1,0)}),s=e=>{let t=a.value;return t===null?0:t.sum(e)},c=g(()=>{let t=a.value;return t===null?0:Math.min(t.getBound(i.value+r.value)+1,e.value.length-1)});return C(Be,{startIndexRef:o,endIndexRef:c,columnsRef:e,renderColRef:t,renderItemWithColsRef:n,getLeft:s}),{listWidthRef:r,scrollLeftRef:i}}var He=R({name:`VirtualListRow`,props:{index:{type:Number,required:!0},item:{type:Object,required:!0}},setup(){let{startIndexRef:e,endIndexRef:t,columnsRef:n,getLeft:r,renderColRef:i,renderItemWithColsRef:a}=m(Be);return{startIndex:e,endIndex:t,columns:n,renderCol:i,renderItemWithCols:a,getLeft:r}},render(){let{startIndex:e,endIndex:t,columns:n,renderCol:r,renderItemWithCols:i,getLeft:a,item:o}=this;if(i!=null)return i({itemIndex:this.index,startColIndex:e,endColIndex:t,allColumns:n,item:o,getLeft:a});if(r!=null){let i=[];for(let s=e;s<=t;++s){let e=n[s];i.push(r({column:e,left:a(s),item:o}))}return i}return null}}),Ue=ke(`.v-vl`,{maxHeight:`inherit`,height:`100%`,overflow:`auto`,minWidth:`1px`},[ke(`&:not(.v-vl--show-scrollbar)`,{scrollbarWidth:`none`},[ke(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,{width:0,height:0,display:`none`})])]),We=R({name:`VirtualList`,inheritAttrs:!1,props:{showScrollbar:{type:Boolean,default:!0},columns:{type:Array,default:()=>[]},renderCol:Function,renderItemWithCols:Function,items:{type:Array,default:()=>[]},itemSize:{type:Number,required:!0},itemResizable:Boolean,itemsStyle:[String,Object],visibleItemsTag:{type:[String,Object],default:`div`},visibleItemsProps:Object,ignoreItemResize:Boolean,onScroll:Function,onWheel:Function,onResize:Function,defaultScrollKey:[Number,String],defaultScrollIndex:Number,keyField:{type:String,default:`key`},paddingTop:{type:[Number,String],default:0},paddingBottom:{type:[Number,String],default:0}},setup(e){let t=ee();Ue.mount({id:`vueuc/virtual-list`,head:!0,anchorMetaName:De,ssr:t}),S(()=>{let{defaultScrollIndex:t,defaultScrollKey:n}=e;t==null?n!=null&&y({key:n}):y({index:t})});let r=!1,i=!1;u(()=>{r=!1,i?y({top:h.value,left:s.value}):i=!0}),n(()=>{r=!0,i||=!0});let a=g(()=>{if(e.renderCol==null&&e.renderItemWithCols==null||e.columns.length===0)return;let t=0;return e.columns.forEach(e=>{t+=e.width}),t}),o=q(()=>{let t=new Map,{keyField:n}=e;return e.items.forEach((e,r)=>{t.set(e[n],r)}),t}),{scrollLeftRef:s,listWidthRef:c}=Ve({columnsRef:A(e,`columns`),renderColRef:A(e,`renderCol`),renderItemWithColsRef:A(e,`renderItemWithCols`)}),l=O(null),d=O(void 0),f=new Map,p=q(()=>{let{items:t,itemSize:n,keyField:r}=e,i=new Fe(t.length,n);return t.forEach((e,t)=>{let n=e[r],a=f.get(n);a!==void 0&&i.add(t,a)}),i}),m=O(0),h=O(0),_=g(()=>Math.max(p.value.getBound(h.value-$(e.paddingTop))-1,0)),v=q(()=>{let{value:t}=d;if(t===void 0)return[];let{items:n,itemSize:r}=e,i=_.value,a=Math.min(i+Math.ceil(t/r+1),n.length-1),o=[];for(let e=i;e<=a;++e)o.push(n[e]);return o}),y=(e,t)=>{if(typeof e==`number`){w(e,t,`auto`);return}let{left:n,top:r,index:i,key:a,position:s,behavior:c,debounce:l=!0}=e;if(n!==void 0||r!==void 0)w(n,r,c);else if(i!==void 0)C(i,c,l);else if(a!==void 0){let e=o.value.get(a);e!==void 0&&C(e,c,l)}else s===`bottom`?w(0,2**53-1,c):s===`top`&&w(0,0,c)},b,x=null;function C(t,n,r){let i=l.value;if(i==null)return;let{value:a}=p,o=a.sum(t)+$(e.paddingTop);if(!r)i.scrollTo({left:0,top:o,behavior:n});else{b=t,x!==null&&window.clearTimeout(x),x=window.setTimeout(()=>{b=void 0,x=null},16);let{scrollTop:e,offsetHeight:r}=i;if(o>e){let s=a.get(t);o+s<=e+r||i.scrollTo({left:0,top:o+s-r,behavior:n})}else i.scrollTo({left:0,top:o,behavior:n})}}function w(e,t,n){l.value?.scrollTo({left:e,top:t,behavior:n})}function T(t,n){if(r||e.ignoreItemResize||P(n.target))return;let{value:i}=p,a=o.value.get(t),s=i.get(a),c=n.borderBoxSize?.[0]?.blockSize??n.contentRect.height;if(c===s)return;c-e.itemSize===0?f.delete(t):f.set(t,c-e.itemSize);let u=c-s;if(u===0)return;i.add(a,u);let d=l.value;if(d!=null){if(b===void 0){let e=i.sum(a);d.scrollTop>e&&d.scrollBy(0,u)}else(a<b||a===b&&c+i.sum(a)>d.scrollTop+d.offsetHeight)&&d.scrollBy(0,u);N()}m.value++}let E=!Le(),D=!1;function k(t){var n;(n=e.onScroll)==null||n.call(e,t),E&&D||N()}function j(t){var n;if((n=e.onWheel)==null||n.call(e,t),E){let e=l.value;if(e!=null){if(t.deltaX===0&&(e.scrollTop===0&&t.deltaY<=0||e.scrollTop+e.offsetHeight>=e.scrollHeight&&t.deltaY>=0))return;t.preventDefault(),e.scrollTop+=t.deltaY/ze(),e.scrollLeft+=t.deltaX/ze(),N(),D=!0,Me(()=>{D=!1})}}}function M(t){if(r||P(t.target))return;if(e.renderCol==null&&e.renderItemWithCols==null){if(t.contentRect.height===d.value)return}else if(t.contentRect.height===d.value&&t.contentRect.width===c.value)return;d.value=t.contentRect.height,c.value=t.contentRect.width;let{onResize:n}=e;n!==void 0&&n(t)}function N(){let{value:e}=l;e!=null&&(h.value=e.scrollTop,s.value=e.scrollLeft)}function P(e){let t=e;for(;t!==null;){if(t.style.display===`none`)return!0;t=t.parentElement}return!1}return{listHeight:d,listStyle:{overflow:`auto`},keyToIndex:o,itemsStyle:q(()=>{let{itemResizable:t}=e,n=ue(p.value.sum());return m.value,[e.itemsStyle,{boxSizing:`content-box`,width:ue(a.value),height:t?``:n,minHeight:t?n:``,paddingTop:ue(e.paddingTop),paddingBottom:ue(e.paddingBottom)}]}),visibleItemsStyle:q(()=>(m.value,{transform:`translateY(${ue(p.value.sum(_.value))})`})),viewportItems:v,listElRef:l,itemsElRef:O(null),scrollTo:y,handleListResize:M,handleListScroll:k,handleListWheel:j,handleItemResize:T}},render(){let{itemResizable:e,keyField:t,keyToIndex:n,visibleItemsTag:r}=this;return f(pe,{onResize:this.handleListResize},{default:()=>{var i;return f(`div`,o(this.$attrs,{class:[`v-vl`,this.showScrollbar&&`v-vl--show-scrollbar`],onScroll:this.handleListScroll,onWheel:this.handleListWheel,ref:`listElRef`}),[this.items.length===0?(i=this.$slots).empty?.call(i):f(`div`,{ref:`itemsElRef`,class:`v-vl-items`,style:this.itemsStyle},[f(r,Object.assign({class:`v-vl-visible-items`,style:this.visibleItemsStyle},this.visibleItemsProps),{default:()=>{let{renderCol:r,renderItemWithCols:i}=this;return this.viewportItems.map(a=>{let o=a[t],s=n.get(o),c=r==null?void 0:f(He,{index:s,item:a}),l=i==null?void 0:f(He,{index:s,item:a}),u=this.$slots.default({item:a,renderedCols:c,renderedItemWithCols:l,index:s})[0];return e?f(pe,{key:o,onResize:e=>this.handleItemResize(o,e)},{default:()=>u}):(u.key=o,u)})}})])])}})}});function Ge(e){switch(typeof e){case`string`:return e||void 0;case`number`:return String(e);default:return}}function Ke(e,t){t&&(S(()=>{let{value:n}=e;n&&ge.registerHandler(n,t)}),T(e,(e,t)=>{t&&ge.unregisterHandler(t)},{deep:!1}),J(()=>{let{value:t}=e;t&&ge.unregisterHandler(t)}))}var qe=R({props:{onFocus:Function,onBlur:Function},setup(e){return()=>(()=>{let t=B(`d16ead82505dc285`);return x(),r(`div`,{style:`width: 0; height: 0`,tabindex:0,onFocus:t[0]||=t=>e.onFocus?.(t),onBlur:t[1]||=t=>e.onBlur?.(t)},null,32)})()}}),Je=R({name:`NBaseSelectGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{renderLabelRef:e,renderOptionRef:t,labelFieldRef:n,nodePropsRef:r}=m(Ne);return{labelField:n,nodeProps:r,renderLabel:e,renderOption:t}},render(){let{clsPrefix:e,renderLabel:t,renderOption:n,nodeProps:i,tmNode:{rawNode:a}}=this,s=i?.(a),c=t?t(a,!1):X(a[this.labelField],a,!1),l=(x(),r(`div`,o(s,{class:[`${e}-base-select-group-header`,s?.class]}),[G(()=>c)],16));return a.render?a.render({node:l,option:a}):n?n({node:l,option:a,selected:!1}):l}}),Ye=R({name:`Checkmark`,render(){return(()=>{let e=B(`3c84eac8ae4e1f96`);return e[0]||=k(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 16 16`},[k(`g`,{fill:`none`},[k(`path`,{d:`M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032z`,fill:`currentColor`})])],-1)})()}}),Xe=[`onClick`,`onMouseenter`,`onMousemove`];function Ze(e,t){return x(),K(H,{name:`fade-in-scale-up-transition`},{default:()=>e?(x(),K(a,{key:1,clsPrefix:t,class:U(`${t}-base-select-option__check`)},{default:()=>f(Ye)},1032,[`clsPrefix`,`class`])):null},1024)}var Qe=R({name:`NBaseSelectOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(e){let{valueRef:t,pendingTmNodeRef:n,multipleRef:r,valueSetRef:i,renderLabelRef:a,renderOptionRef:o,labelFieldRef:s,valueFieldRef:c,showCheckmarkRef:l,nodePropsRef:u,handleOptionClick:d,handleOptionMouseEnter:f}=m(Ne),p=g(()=>{let{value:t}=n;return t?e.tmNode.key===t.key:!1});function h(t){let{tmNode:n}=e;n.disabled||d(t,n)}function _(t){let{tmNode:n}=e;n.disabled||f(t,n)}function v(t){let{tmNode:n}=e,{value:r}=p;n.disabled||r||f(t,n)}return{multiple:r,isGrouped:g(()=>{let{tmNode:t}=e,{parent:n}=t;return n&&n.rawNode.type===`group`}),showCheckmark:l,nodeProps:u,isPending:p,isSelected:g(()=>{let{value:n}=t,{value:a}=r;if(n===null)return!1;let o=e.tmNode.rawNode[c.value];if(a){let{value:e}=i;return e.has(o)}return n===o}),labelField:s,renderLabel:a,renderOption:o,handleMouseMove:v,handleMouseEnter:_,handleClick:h}},render(){let{clsPrefix:e,tmNode:{rawNode:t},isSelected:n,isPending:i,isGrouped:a,showCheckmark:s,nodeProps:c,renderOption:l,renderLabel:u,handleClick:d,handleMouseEnter:f,handleMouseMove:p}=this,m=Ze(n,e),h=u?[u(t,n),s&&m]:[X(t[this.labelField],t,n),s&&m],g=c?.(t),_=(x(),r(`div`,o(g,{class:[`${e}-base-select-option`,t.class,g?.class,{[`${e}-base-select-option--disabled`]:t.disabled,[`${e}-base-select-option--selected`]:n,[`${e}-base-select-option--grouped`]:a,[`${e}-base-select-option--pending`]:i,[`${e}-base-select-option--show-checkmark`]:s}],style:[g?.style||``,t.style||``],onClick:ce([d,g?.onClick]),onMouseenter:ce([f,g?.onMouseenter]),onMousemove:ce([p,g?.onMousemove])}),[k(`div`,{class:U(`${e}-base-select-option__content`)},[G(()=>h)],2)],16,Xe));return t.render?t.render({node:_,option:t,selected:n}):l?l({node:_,option:t,selected:n}):_}}),$e=E(`base-select-menu`,`
 line-height: 1.5;
 outline: none;
 z-index: 0;
 position: relative;
 border-radius: var(--n-border-radius);
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-color);
`,[E(`scrollbar`,`
 max-height: var(--n-height);
 `),E(`virtual-list`,`
 max-height: var(--n-height);
 `),E(`base-select-option`,`
 min-height: var(--n-option-height);
 font-size: var(--n-option-font-size);
 display: flex;
 align-items: center;
 `,[e(`content`,`
 z-index: 1;
 white-space: nowrap;
 text-overflow: ellipsis;
 overflow: hidden;
 `)]),E(`base-select-group-header`,`
 min-height: var(--n-option-height);
 font-size: .93em;
 display: flex;
 align-items: center;
 `),E(`base-select-menu-option-wrapper`,`
 position: relative;
 width: 100%;
 `),e(`loading, empty`,`
 display: flex;
 padding: 12px 32px;
 flex: 1;
 justify-content: center;
 `),e(`loading`,`
 color: var(--n-loading-color);
 font-size: var(--n-loading-size);
 `),e(`header`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),e(`action`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-top: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),E(`base-select-group-header`,`
 position: relative;
 cursor: default;
 padding: var(--n-option-padding);
 color: var(--n-group-header-text-color);
 `),E(`base-select-option`,`
 cursor: pointer;
 position: relative;
 padding: var(--n-option-padding);
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 box-sizing: border-box;
 color: var(--n-option-text-color);
 opacity: 1;
 `,[N(`show-checkmark`,`
 padding-right: calc(var(--n-option-padding-right) + 20px);
 `),w(`&::before`,`
 content: "";
 position: absolute;
 left: 4px;
 right: 4px;
 top: 0;
 bottom: 0;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),w(`&:active`,`
 color: var(--n-option-text-color-pressed);
 `),N(`grouped`,`
 padding-left: calc(var(--n-option-padding-left) * 1.5);
 `),N(`pending`,[w(`&::before`,`
 background-color: var(--n-option-color-pending);
 `)]),N(`selected`,`
 color: var(--n-option-text-color-active);
 `,[w(`&::before`,`
 background-color: var(--n-option-color-active);
 `),N(`pending`,[w(`&::before`,`
 background-color: var(--n-option-color-active-pending);
 `)])]),N(`disabled`,`
 cursor: not-allowed;
 `,[W(`selected`,`
 color: var(--n-option-text-color-disabled);
 `),N(`selected`,`
 opacity: var(--n-option-opacity-disabled);
 `)]),e(`check`,`
 font-size: 16px;
 position: absolute;
 right: calc(var(--n-option-padding-right) - 4px);
 top: calc(50% - 7px);
 color: var(--n-option-check-color);
 transition: color .3s var(--n-bezier);
 `,[de({enterScale:`0.5`})])])]),et=[`tabindex`,`onFocusin`,`onFocusout`,`onKeyup`,`onKeydown`,`onMousedown`,`onMouseenter`,`onMouseleave`],tt=R({name:`InternalSelectMenu`,props:{...l.props,clsPrefix:{type:String,required:!0},scrollable:{type:Boolean,default:!0},treeMate:{type:Object,required:!0},multiple:Boolean,size:{type:String,default:`medium`},value:{type:[String,Number,Array],default:null},autoPending:Boolean,virtualScroll:{type:Boolean,default:!0},show:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},loading:Boolean,focusable:Boolean,renderLabel:Function,renderOption:Function,nodeProps:Function,showCheckmark:{type:Boolean,default:!0},onMousedown:Function,onScroll:Function,onFocus:Function,onBlur:Function,onKeyup:Function,onKeydown:Function,onTabOut:Function,onMouseenter:Function,onMouseleave:Function,onResize:Function,resetMenuOnOptionsChange:{type:Boolean,default:!0},inlineThemeDisabled:Boolean,scrollbarProps:Object,onToggle:Function},setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:n,mergedComponentPropsRef:r}=te(e),i=b(`InternalSelectMenu`,n,t),a=l(`InternalSelectMenu`,`-internal-select-menu`,$e,Q,e,A(e,`clsPrefix`)),o=O(null),c=O(null),u=O(null),d=q(()=>e.treeMate.getFlattenedNodes()),f=q(()=>Ae(d.value)),p=O(null);function m(){let{treeMate:t}=e,n=null,{value:r}=e;r===null?n=t.getFirstAvailableNode():(n=e.multiple?t.getNode((r||[])[(r||[]).length-1]):t.getNode(r),(!n||n.disabled)&&(n=t.getFirstAvailableNode())),V(n||null)}function h(){let{value:t}=p;t&&!e.treeMate.getNode(t.key)&&(p.value=null)}let g;T(()=>e.show,t=>{t?g=T(()=>e.treeMate,()=>{e.resetMenuOnOptionsChange?(e.autoPending?m():h(),s(H)):h()},{immediate:!0}):g?.()},{immediate:!0}),J(()=>{g?.()});let _=q(()=>$(a.value.self[z(`optionHeight`,e.size)])),y=q(()=>Z(a.value.self[z(`padding`,e.size)])),x=q(()=>e.multiple&&Array.isArray(e.value)?new Set(e.value):new Set),w=q(()=>{let e=d.value;return e&&e.length===0}),E=q(()=>r?.value?.Select?.renderEmpty);function D(t){let{onToggle:n}=e;n&&n(t)}function k(t){let{onScroll:n}=e;n&&n(t)}function j(e){u.value?.sync(),k(e)}function M(){u.value?.sync()}function N(){let{value:e}=p;return e||null}function P(e,t){t.disabled||V(t,!1)}function F(e,t){t.disabled||D(t)}function I(t){_e(t,`action`)||e.onKeyup?.(t)}function ee(t){_e(t,`action`)||e.onKeydown?.(t)}function L(t){e.onMousedown?.(t),!e.focusable&&t.preventDefault()}function R(){let{value:e}=p;e&&V(e.getNext({loop:!0}),!0)}function B(){let{value:e}=p;e&&V(e.getPrev({loop:!0}),!0)}function V(e,t=!1){p.value=e,t&&H()}function H(){let t=p.value;if(!t)return;let n=f.value(t.key);n!==null&&(e.virtualScroll?c.value?.scrollTo({index:n}):u.value?.scrollTo({index:n,elSize:_.value}))}function U(t){o.value?.contains(t.target)&&e.onFocus?.(t)}function W(t){o.value?.contains(t.relatedTarget)||e.onBlur?.(t)}C(Ne,{handleOptionMouseEnter:P,handleOptionClick:F,valueSetRef:x,pendingTmNodeRef:p,nodePropsRef:A(e,`nodeProps`),showCheckmarkRef:A(e,`showCheckmark`),multipleRef:A(e,`multiple`),valueRef:A(e,`value`),renderLabelRef:A(e,`renderLabel`),renderOptionRef:A(e,`renderOption`),labelFieldRef:A(e,`labelField`),valueFieldRef:A(e,`valueField`)}),C(be,o),S(()=>{let{value:e}=u;e&&e.sync()});let G=q(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{height:r,borderRadius:i,color:o,groupHeaderTextColor:s,actionDividerColor:c,optionTextColorPressed:l,optionTextColor:u,optionTextColorDisabled:d,optionTextColorActive:f,optionOpacityDisabled:p,optionCheckColor:m,actionTextColor:h,optionColorPending:g,optionColorActive:_,loadingColor:v,loadingSize:y,optionColorActivePending:b,[z(`optionFontSize`,t)]:x,[z(`optionHeight`,t)]:S,[z(`optionPadding`,t)]:C}}=a.value;return{"--n-height":r,"--n-action-divider-color":c,"--n-action-text-color":h,"--n-bezier":n,"--n-border-radius":i,"--n-color":o,"--n-option-font-size":x,"--n-group-header-text-color":s,"--n-option-check-color":m,"--n-option-color-pending":g,"--n-option-color-active":_,"--n-option-color-active-pending":b,"--n-option-height":S,"--n-option-opacity-disabled":p,"--n-option-text-color":u,"--n-option-text-color-active":f,"--n-option-text-color-disabled":d,"--n-option-text-color-pressed":l,"--n-option-padding":C,"--n-option-padding-left":Z(C,`left`),"--n-option-padding-right":Z(C,`right`),"--n-loading-color":v,"--n-loading-size":y}}),{inlineThemeDisabled:K}=e,Y=K?v(`internal-select-menu`,q(()=>e.size[0]),G,e):void 0,ne={selfRef:o,next:R,prev:B,getPendingTmNode:N};return Ke(o,e.onResize),{mergedTheme:a,mergedClsPrefix:t,rtlEnabled:i,virtualListRef:c,scrollbarRef:u,itemSize:_,padding:y,flattenedNodes:d,empty:w,mergedRenderEmpty:E,virtualListContainer(){let{value:e}=c;return e?.listElRef},virtualListContent(){let{value:e}=c;return e?.itemsElRef},doScroll:k,handleFocusin:U,handleFocusout:W,handleKeyUp:I,handleKeyDown:ee,handleMouseDown:L,handleVirtualListResize:M,handleVirtualListScroll:j,cssVars:K?void 0:G,themeClass:Y?.themeClass,onRender:Y?.onRender,...ne}},render(){let{$slots:e,virtualScroll:n,clsPrefix:i,mergedTheme:a,themeClass:s,onRender:c}=this;return c?.(),x(),r(`div`,{ref:`selfRef`,tabindex:this.focusable?0:-1,class:U([`${i}-base-select-menu`,`${i}-base-select-menu--${this.size}-size`,this.rtlEnabled&&`${i}-base-select-menu--rtl`,s,this.multiple&&`${i}-base-select-menu--multiple`]),style:I(this.cssVars),onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onKeyup:this.handleKeyUp,onKeydown:this.handleKeyDown,onMousedown:this.handleMouseDown,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},[G(()=>t(e.header,e=>e&&(x(),r(`div`,{class:U(`${i}-base-select-menu__header`),"data-header":!0,key:`header`},[G(()=>e)],2)))),this.loading?(x(),r(`div`,{key:0,class:U(`${i}-base-select-menu__loading`)},[(x(),K(F,{clsPrefix:i,strokeWidth:20},null,8,[`clsPrefix`]))],2)):(x(),r(L,{key:1},[this.empty?(x(),r(`div`,{key:1,class:U(`${i}-base-select-menu__empty`),"data-empty":!0},[G(()=>h(e.empty,()=>[this.mergedRenderEmpty?.()||(x(),K(ve,{theme:a.peers.Empty,themeOverrides:a.peerOverrides.Empty,size:this.size},null,8,[`theme`,`themeOverrides`,`size`]))]))],2)):(x(),K(me,o({key:0,ref:`scrollbarRef`,theme:a.peers.Scrollbar,themeOverrides:a.peerOverrides.Scrollbar,scrollable:this.scrollable,container:n?this.virtualListContainer:void 0,content:n?this.virtualListContent:void 0,onScroll:n?void 0:this.doScroll},this.scrollbarProps),{default:()=>n?(x(),K(We,{key:1,ref:`virtualListRef`,class:U(`${i}-virtual-list`),items:this.flattenedNodes,itemSize:this.itemSize,showScrollbar:!1,paddingTop:this.padding.top,paddingBottom:this.padding.bottom,onResize:this.handleVirtualListResize,onScroll:this.handleVirtualListScroll,itemResizable:!0},{default:({item:e})=>e.isGroup?(x(),K(Je,{key:e.key,clsPrefix:i,tmNode:e},null,8,[`clsPrefix`,`tmNode`])):e.ignored?null:(x(),K(Qe,{clsPrefix:i,key:e.key,tmNode:e},null,8,[`clsPrefix`,`tmNode`]))},1032,[`class`,`items`,`itemSize`,`paddingTop`,`paddingBottom`,`onResize`,`onScroll`])):(x(),r(`div`,{key:4,class:U(`${i}-base-select-menu-option-wrapper`),style:I({paddingTop:this.padding.top,paddingBottom:this.padding.bottom})},[G(()=>this.flattenedNodes.map(e=>e.isGroup?(x(),K(Je,{key:e.key,clsPrefix:i,tmNode:e},null,8,[`clsPrefix`,`tmNode`])):(x(),K(Qe,{clsPrefix:i,key:e.key,tmNode:e},null,8,[`clsPrefix`,`tmNode`]))))],6))},1040,[`theme`,`themeOverrides`,`scrollable`,`container`,`content`,`onScroll`]))],64)),G(()=>t(e.action,e=>e&&[(x(),r(`div`,{class:U(`${i}-base-select-menu__action`),"data-action":!0,key:`action`},[G(()=>e)],2)),(x(),K(qe,{onFocus:this.onTabOut,key:`focus-detector`},null,8,[`onFocus`]))]))],46,et)}});function nt(e){return e.type===`group`}function rt(e){return e.type===`ignored`}function it(e,t){try{return!!(1+t.toString().toLowerCase().indexOf(e.trim().toLowerCase()))}catch{return!1}}function at(e,t){return{getIsGroup:nt,getIgnored:rt,getKey(t){return nt(t)?t.name||t.key||`key-required`:t[e]},getChildren(e){return e[t]}}}function ot(e,t,n,r){if(!t)return e;function i(e){if(!Array.isArray(e))return[];let a=[];for(let o of e)if(nt(o)){let e=i(o[r]);e.length&&a.push(Object.assign({},o,{[r]:e}))}else if(rt(o))continue;else t(n,o)&&a.push(o);return a}return i(e)}function st(e,t,n){let r=new Map;return e.forEach(e=>{nt(e)?e[n].forEach(e=>{r.set(e[t],e)}):r.set(e[t],e)}),r}var ct=w([E(`base-selection`,`
 --n-padding-single: var(--n-padding-single-top) var(--n-padding-single-right) var(--n-padding-single-bottom) var(--n-padding-single-left);
 --n-padding-multiple: var(--n-padding-multiple-top) var(--n-padding-multiple-right) var(--n-padding-multiple-bottom) var(--n-padding-multiple-left);
 position: relative;
 z-index: auto;
 box-shadow: none;
 width: 100%;
 max-width: 100%;
 display: inline-block;
 vertical-align: bottom;
 border-radius: var(--n-border-radius);
 min-height: var(--n-height);
 line-height: 1.5;
 font-size: var(--n-font-size);
 `,[E(`base-loading`,`
 color: var(--n-loading-color);
 `),E(`base-selection-tags`,`min-height: var(--n-height);`),e(`border, state-border`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 border: var(--n-border);
 border-radius: inherit;
 transition:
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `),e(`state-border`,`
 z-index: 1;
 border-color: #0000;
 `),E(`base-suffix`,`
 cursor: pointer;
 position: absolute;
 top: 50%;
 transform: translateY(-50%);
 right: 10px;
 `,[e(`arrow`,`
 font-size: var(--n-arrow-size);
 color: var(--n-arrow-color);
 transition: color .3s var(--n-bezier);
 `)]),E(`base-selection-overlay`,`
 display: flex;
 align-items: center;
 white-space: nowrap;
 pointer-events: none;
 position: absolute;
 top: 0;
 right: 0;
 bottom: 0;
 left: 0;
 padding: var(--n-padding-single);
 transition: color .3s var(--n-bezier);
 `,[e(`wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),E(`base-selection-placeholder`,`
 color: var(--n-placeholder-color);
 `,[e(`inner`,`
 max-width: 100%;
 overflow: hidden;
 `)]),E(`base-selection-tags`,`
 cursor: pointer;
 outline: none;
 box-sizing: border-box;
 position: relative;
 z-index: auto;
 display: flex;
 padding: var(--n-padding-multiple);
 flex-wrap: wrap;
 align-items: center;
 width: 100%;
 vertical-align: bottom;
 background-color: var(--n-color);
 border-radius: inherit;
 transition:
 color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),E(`base-selection-label`,`
 height: var(--n-height);
 display: inline-flex;
 width: 100%;
 vertical-align: bottom;
 cursor: pointer;
 outline: none;
 z-index: auto;
 box-sizing: border-box;
 position: relative;
 transition:
 color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 border-radius: inherit;
 background-color: var(--n-color);
 align-items: center;
 `,[E(`base-selection-input`,`
 font-size: inherit;
 line-height: inherit;
 outline: none;
 cursor: pointer;
 box-sizing: border-box;
 border:none;
 width: 100%;
 padding: var(--n-padding-single);
 background-color: #0000;
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 caret-color: var(--n-caret-color);
 `,[e(`content`,`
 text-overflow: ellipsis;
 overflow: hidden;
 white-space: nowrap; 
 `)]),e(`render-label`,`
 color: var(--n-text-color);
 `)]),W(`disabled`,[w(`&:hover`,[e(`state-border`,`
 box-shadow: var(--n-box-shadow-hover);
 border: var(--n-border-hover);
 `)]),N(`focus`,[e(`state-border`,`
 box-shadow: var(--n-box-shadow-focus);
 border: var(--n-border-focus);
 `)]),N(`active`,[e(`state-border`,`
 box-shadow: var(--n-box-shadow-active);
 border: var(--n-border-active);
 `),E(`base-selection-label`,`background-color: var(--n-color-active);`),E(`base-selection-tags`,`background-color: var(--n-color-active);`)])]),N(`disabled`,`cursor: not-allowed;`,[e(`arrow`,`
 color: var(--n-arrow-color-disabled);
 `),E(`base-selection-label`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[E(`base-selection-input`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 `),e(`render-label`,`
 color: var(--n-text-color-disabled);
 `)]),E(`base-selection-tags`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `),E(`base-selection-placeholder`,`
 cursor: not-allowed;
 color: var(--n-placeholder-color-disabled);
 `)]),E(`base-selection-input-tag`,`
 height: calc(var(--n-height) - 6px);
 line-height: calc(var(--n-height) - 6px);
 outline: none;
 display: none;
 position: relative;
 margin-bottom: 3px;
 max-width: 100%;
 vertical-align: bottom;
 `,[e(`input`,`
 font-size: inherit;
 font-family: inherit;
 min-width: 1px;
 padding: 0;
 background-color: #0000;
 outline: none;
 border: none;
 max-width: 100%;
 overflow: hidden;
 width: 1em;
 line-height: inherit;
 cursor: pointer;
 color: var(--n-text-color);
 caret-color: var(--n-caret-color);
 `),e(`mirror`,`
 position: absolute;
 left: 0;
 top: 0;
 white-space: pre;
 visibility: hidden;
 user-select: none;
 -webkit-user-select: none;
 opacity: 0;
 `)]),[`warning`,`error`].map(t=>N(`${t}-status`,[e(`state-border`,`border: var(--n-border-${t});`),W(`disabled`,[w(`&:hover`,[e(`state-border`,`
 box-shadow: var(--n-box-shadow-hover-${t});
 border: var(--n-border-hover-${t});
 `)]),N(`active`,[e(`state-border`,`
 box-shadow: var(--n-box-shadow-active-${t});
 border: var(--n-border-active-${t});
 `),E(`base-selection-label`,`background-color: var(--n-color-active-${t});`),E(`base-selection-tags`,`background-color: var(--n-color-active-${t});`)]),N(`focus`,[e(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${t});
 border: var(--n-border-focus-${t});
 `)])])]))]),E(`base-selection-popover`,`
 margin-bottom: -3px;
 display: flex;
 flex-wrap: wrap;
 margin-right: -8px;
 `),E(`base-selection-tag-wrapper`,`
 max-width: 100%;
 display: inline-flex;
 padding: 0 7px 3px 0;
 `,[w(`&:last-child`,`padding-right: 0;`),E(`tag`,`
 font-size: 14px;
 max-width: 100%;
 `,[e(`content`,`
 line-height: 1.25;
 text-overflow: ellipsis;
 overflow: hidden;
 `)])])]),lt=[`disabled`,`value`,`autofocus`,`onBlur`,`onFocus`,`onKeydown`,`onInput`,`onCompositionstart`,`onCompositionend`],ut=[`tabindex`],dt=[`title`],ft=[`value`,`readonly`,`disabled`,`autofocus`,`onFocus`,`onBlur`,`onInput`,`onCompositionstart`,`onCompositionend`],pt=[`tabindex`],mt=[`onClick`,`onMouseenter`,`onMouseleave`,`onKeydown`,`onFocusin`,`onFocusout`,`onMousedown`],ht=R({name:`InternalSelection`,props:{...l.props,clsPrefix:{type:String,required:!0},bordered:{type:Boolean,default:void 0},active:Boolean,pattern:{type:String,default:``},placeholder:String,selectedOption:{type:Object,default:null},selectedOptions:{type:Array,default:null},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},multiple:Boolean,filterable:Boolean,clearable:Boolean,disabled:Boolean,size:{type:String,default:`medium`},loading:Boolean,autofocus:Boolean,showArrow:{type:Boolean,default:!0},inputProps:Object,focused:Boolean,renderTag:Function,onKeydown:Function,onClick:Function,onBlur:Function,onFocus:Function,onDeleteOption:Function,maxTagCount:[String,Number],ellipsisTagPopoverProps:Object,onClear:Function,onPatternInput:Function,onPatternFocus:Function,onPatternBlur:Function,renderLabel:Function,status:String,inlineThemeDisabled:Boolean,ignoreComposition:{type:Boolean,default:!0},onResize:Function},setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:n}=te(e),r=b(`InternalSelection`,n,t),i=O(null),a=O(null),o=O(null),c=O(null),u=O(null),d=O(null),f=O(null),p=O(null),m=O(null),h=O(null),g=O(!1),y=O(!1),x=O(!1),C=l(`InternalSelection`,`-internal-selection`,ct,se,e,A(e,`clsPrefix`)),w=q(()=>e.clearable&&!e.disabled&&(x.value||e.active)),E=q(()=>e.selectedOption?e.renderTag?e.renderTag({option:e.selectedOption,handleClose:()=>{}}):e.renderLabel?e.renderLabel(e.selectedOption,!0):X(e.selectedOption[e.labelField],e.selectedOption,!0):e.placeholder),D=q(()=>{let t=e.selectedOption;if(t)return t[e.labelField]}),k=q(()=>e.multiple?!!(Array.isArray(e.selectedOptions)&&e.selectedOptions.length):e.selectedOption!==null);function j(){let{value:t}=i;if(t){let{value:n}=a;n&&(n.style.width=`${t.offsetWidth}px`,e.maxTagCount!==`responsive`&&m.value?.sync({showAllItemsBeforeCalculate:!1}))}}function M(){let{value:e}=h;e&&(e.style.display=`none`)}function N(){let{value:e}=h;e&&(e.style.display=`inline-block`)}T(A(e,`active`),e=>{e||M()}),T(A(e,`pattern`),()=>{e.multiple&&s(j)});function P(t){let{onFocus:n}=e;n&&n(t)}function F(t){let{onBlur:n}=e;n&&n(t)}function I(t){let{onDeleteOption:n}=e;n&&n(t)}function ee(t){let{onClear:n}=e;n&&n(t)}function L(t){let{onPatternInput:n}=e;n&&n(t)}function R(e){e.relatedTarget&&o.value?.contains(e.relatedTarget)||P(e)}function B(e){o.value?.contains(e.relatedTarget)||F(e)}function V(e){ee(e)}function H(){x.value=!0}function U(){x.value=!1}function W(t){e.active&&e.filterable&&t.target!==a.value&&t.preventDefault()}function G(e){I(e)}let K=O(!1);function J(t){if(t.key===`Backspace`&&!K.value&&!e.pattern.length){let{selectedOptions:t}=e;t?.length&&G(t[t.length-1])}}let Y=null;function ne(t){let{value:n}=i;n&&(n.textContent=t.target.value,j()),e.ignoreComposition&&K.value?Y=t:L(t)}function re(){K.value=!0}function ie(){K.value=!1,e.ignoreComposition&&L(Y),Y=null}function ae(t){y.value=!0,e.onPatternFocus?.(t)}function oe(t){y.value=!1,e.onPatternBlur?.(t)}function Q(){if(e.filterable)y.value=!1,d.value?.blur(),a.value?.blur();else if(e.multiple){let{value:e}=c;e?.blur()}else{let{value:e}=u;e?.blur()}}function ce(){e.filterable?(y.value=!1,d.value?.focus()):e.multiple?c.value?.focus():u.value?.focus()}function le(){let{value:e}=a;e&&(N(),e.focus())}function $(){let{value:e}=a;e&&e.blur()}function ue(e){let{value:t}=f;t&&t.setTextContent(`+${e}`)}function de(){let{value:e}=p;return e}function fe(){return a.value}let pe=null;function me(){pe!==null&&window.clearTimeout(pe)}function he(){e.active||(me(),pe=window.setTimeout(()=>{k.value&&(g.value=!0)},100))}function ge(){me()}function _e(e){e||(me(),g.value=!1)}T(k,e=>{e||(g.value=!1)}),S(()=>{_(()=>{let t=d.value;t&&(e.disabled?t.removeAttribute(`tabindex`):t.tabIndex=y.value?-1:0)})}),Ke(o,e.onResize);let{inlineThemeDisabled:ve}=e,ye=q(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{fontWeight:r,borderRadius:i,color:a,placeholderColor:o,textColor:s,paddingSingle:c,paddingMultiple:l,caretColor:u,colorDisabled:d,textColorDisabled:f,placeholderColorDisabled:p,colorActive:m,boxShadowFocus:h,boxShadowActive:g,boxShadowHover:_,border:v,borderFocus:y,borderHover:b,borderActive:x,arrowColor:S,arrowColorDisabled:w,loadingColor:T,colorActiveWarning:E,boxShadowFocusWarning:D,boxShadowActiveWarning:O,boxShadowHoverWarning:k,borderWarning:A,borderFocusWarning:j,borderHoverWarning:M,borderActiveWarning:N,colorActiveError:P,boxShadowFocusError:F,boxShadowActiveError:I,boxShadowHoverError:ee,borderError:L,borderFocusError:te,borderHoverError:R,borderActiveError:B,clearColor:V,clearColorHover:H,clearColorPressed:U,clearSize:W,arrowSize:G,[z(`height`,t)]:K,[z(`fontSize`,t)]:q}}=C.value,J=Z(c),Y=Z(l);return{"--n-bezier":n,"--n-border":v,"--n-border-active":x,"--n-border-focus":y,"--n-border-hover":b,"--n-border-radius":i,"--n-box-shadow-active":g,"--n-box-shadow-focus":h,"--n-box-shadow-hover":_,"--n-caret-color":u,"--n-color":a,"--n-color-active":m,"--n-color-disabled":d,"--n-font-size":q,"--n-height":K,"--n-padding-single-top":J.top,"--n-padding-multiple-top":Y.top,"--n-padding-single-right":J.right,"--n-padding-multiple-right":Y.right,"--n-padding-single-left":J.left,"--n-padding-multiple-left":Y.left,"--n-padding-single-bottom":J.bottom,"--n-padding-multiple-bottom":Y.bottom,"--n-placeholder-color":o,"--n-placeholder-color-disabled":p,"--n-text-color":s,"--n-text-color-disabled":f,"--n-arrow-color":S,"--n-arrow-color-disabled":w,"--n-loading-color":T,"--n-color-active-warning":E,"--n-box-shadow-focus-warning":D,"--n-box-shadow-active-warning":O,"--n-box-shadow-hover-warning":k,"--n-border-warning":A,"--n-border-focus-warning":j,"--n-border-hover-warning":M,"--n-border-active-warning":N,"--n-color-active-error":P,"--n-box-shadow-focus-error":F,"--n-box-shadow-active-error":I,"--n-box-shadow-hover-error":ee,"--n-border-error":L,"--n-border-focus-error":te,"--n-border-hover-error":R,"--n-border-active-error":B,"--n-clear-size":W,"--n-clear-color":V,"--n-clear-color-hover":H,"--n-clear-color-pressed":U,"--n-arrow-size":G,"--n-font-weight":r}}),be=ve?v(`internal-selection`,q(()=>e.size[0]),ye,e):void 0;return{mergedTheme:C,mergedClearable:w,mergedClsPrefix:t,rtlEnabled:r,patternInputFocused:y,filterablePlaceholder:E,label:D,selected:k,showTagsPanel:g,isComposing:K,counterRef:f,counterWrapperRef:p,patternInputMirrorRef:i,patternInputRef:a,selfRef:o,multipleElRef:c,singleElRef:u,patternInputWrapperRef:d,overflowRef:m,inputTagElRef:h,handleMouseDown:W,handleFocusin:R,handleClear:V,handleMouseEnter:H,handleMouseLeave:U,handleDeleteOption:G,handlePatternKeyDown:J,handlePatternInputInput:ne,handlePatternInputBlur:oe,handlePatternInputFocus:ae,handleMouseEnterCounter:he,handleMouseLeaveCounter:ge,handleFocusout:B,handleCompositionEnd:ie,handleCompositionStart:re,onPopoverUpdateShow:_e,focus:ce,focusInput:le,blur:Q,blurInput:$,updateCounter:ue,getCounter:de,getTail:fe,renderLabel:e.renderLabel,cssVars:ve?void 0:ye,themeClass:be?.themeClass,onRender:be?.onRender}},render(){let{status:e,multiple:t,size:n,disabled:i,filterable:a,maxTagCount:s,bordered:c,clsPrefix:l,ellipsisTagPopoverProps:u,onRender:d,renderTag:f,renderLabel:p}=this;d?.();let m=s===`responsive`,h=typeof s==`number`,g=m||h,_=(x(),K(fe,null,{default:()=>(x(),K(ne,{clsPrefix:l,loading:this.loading,showArrow:this.showArrow,showClear:this.mergedClearable&&this.selected,onClear:this.handleClear},{default:()=>this.$slots.arrow?.()},1032,[`clsPrefix`,`loading`,`showArrow`,`showClear`,`onClear`]))},1024)),v;if(t){let{labelField:e}=this,t=t=>(x(),r(`div`,{class:U(`${l}-base-selection-tag-wrapper`),key:t.value},[f?(x(),r(L,{key:0},[G(()=>f({option:t,handleClose:()=>{this.handleDeleteOption(t)}}))],64)):(x(),K(Ee,{key:1,size:n,closable:!t.disabled,disabled:i,onClose:()=>{this.handleDeleteOption(t)},internalCloseIsButtonTag:!1,internalCloseFocusable:!1},{default:()=>p?p(t,!0):X(t[e],t,!0)},1032,[`size`,`closable`,`disabled`,`onClose`]))],2)),c=()=>(h?this.selectedOptions.slice(0,s):this.selectedOptions).map(t),d=a?(x(),r(`div`,{class:U(`${l}-base-selection-input-tag`),ref:`inputTagElRef`,key:`__input-tag__`},[k(`input`,o(this.inputProps,{ref:`patternInputRef`,tabindex:-1,disabled:i,value:this.pattern,autofocus:this.autofocus,class:`${l}-base-selection-input-tag__input`,onBlur:this.handlePatternInputBlur,onFocus:this.handlePatternInputFocus,onKeydown:this.handlePatternKeyDown,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd}),null,16,lt),k(`span`,{ref:`patternInputMirrorRef`,class:U(`${l}-base-selection-input-tag__mirror`)},[G(()=>this.pattern)],2)],2)):null,y=m?()=>(x(),r(`div`,{class:U(`${l}-base-selection-tag-wrapper`),ref:`counterWrapperRef`},[(x(),K(Ee,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,onMouseleave:this.handleMouseLeaveCounter,disabled:i},null,8,[`size`,`onMouseenter`,`onMouseleave`,`disabled`]))],2)):void 0,b;if(h){let e=this.selectedOptions.length-s;e>0&&(b=(t=>(x(),r(`div`,{class:U(`${l}-base-selection-tag-wrapper`),key:`__counter__`},[(x(),K(Ee,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,disabled:i},{default:()=>`+${e}`},1032,[`size`,`onMouseenter`,`disabled`]))],2)))(b))}let S=m?a?(x(),K(Se,{key:3,ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,getTail:this.getTail,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:c,counter:y,tail:()=>d},1032,[`updateCounter`,`getCounter`,`getTail`])):(x(),K(Se,{key:4,ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:c,counter:y},1032,[`updateCounter`,`getCounter`])):h&&b?c().concat(b):c(),C=g?()=>(x(),r(`div`,{class:U(`${l}-base-selection-popover`)},[m?(x(),r(L,{key:0},[G(()=>c())],64)):(x(),r(L,{key:1},[G(()=>this.selectedOptions.map(t))],64))],2)):void 0,w=g?{show:this.showTagsPanel,trigger:`hover`,overlap:!0,placement:`top`,width:`trigger`,onUpdateShow:this.onPopoverUpdateShow,theme:this.mergedTheme.peers.Popover,themeOverrides:this.mergedTheme.peerOverrides.Popover,...u}:null,T=!this.selected&&(!this.active||!this.pattern&&!this.isComposing)?(x(),r(`div`,{key:5,class:U(`${l}-base-selection-placeholder ${l}-base-selection-overlay`)},[k(`div`,{class:U(`${l}-base-selection-placeholder__inner`)},[G(()=>this.placeholder)],2)],2)):null,E=a?(x(),r(`div`,{key:6,ref:`patternInputWrapperRef`,class:U(`${l}-base-selection-tags`)},[G(()=>S),m?G(()=>null):(x(),r(L,{key:1},[G(()=>d)],64)),G(()=>_)],2)):(x(),r(`div`,{key:7,ref:`multipleElRef`,class:U(`${l}-base-selection-tags`),tabindex:i?void 0:0},[G(()=>S),G(()=>_)],10,ut));v=(e=>(x(),r(L,{key:8},[g?(x(),K(xe,o({key:0},w,{scrollable:!0,style:`max-height: calc(var(--v-target-height) * 6.6);`}),{trigger:()=>E,default:C},1040)):(x(),r(L,{key:1},[G(()=>E)],64)),G(()=>T)],64)))(v)}else if(a){let e=this.pattern||this.isComposing,t=this.active?!e:!this.selected,n=!this.active&&this.selected;v=(e=>(x(),r(`div`,{key:9,ref:`patternInputWrapperRef`,class:U(`${l}-base-selection-label`),title:this.patternInputFocused?void 0:Ge(this.label)},[k(`input`,o(this.inputProps,{ref:`patternInputRef`,class:`${l}-base-selection-input`,value:this.active?this.pattern:``,placeholder:``,readonly:i,disabled:i,tabindex:-1,autofocus:this.autofocus,onFocus:this.handlePatternInputFocus,onBlur:this.handlePatternInputBlur,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd}),null,16,ft),n?(x(),r(`div`,{class:U(`${l}-base-selection-label__render-label ${l}-base-selection-overlay`),key:`input`},[k(`div`,{class:U(`${l}-base-selection-overlay__wrapper`)},[f?(x(),r(L,{key:0},[G(()=>f({option:this.selectedOption,handleClose:()=>{}}))],64)):(x(),r(L,{key:1},[p?(x(),r(L,{key:0},[G(()=>p(this.selectedOption,!0))],64)):(x(),r(L,{key:1},[G(()=>X(this.label,this.selectedOption,!0))],64))],64))],2)],2)):G(()=>null),t?(x(),r(`div`,{class:U(`${l}-base-selection-placeholder ${l}-base-selection-overlay`),key:`placeholder`},[k(`div`,{class:U(`${l}-base-selection-overlay__wrapper`)},[G(()=>this.filterablePlaceholder)],2)],2)):G(()=>null),G(()=>_)],10,dt)))(v)}else v=(e=>(x(),r(`div`,{key:10,ref:`singleElRef`,class:U(`${l}-base-selection-label`),tabindex:this.disabled?void 0:0},[this.label===void 0?(x(),r(`div`,{class:U(`${l}-base-selection-placeholder ${l}-base-selection-overlay`),key:`placeholder`},[k(`div`,{class:U(`${l}-base-selection-placeholder__inner`)},[G(()=>this.placeholder)],2)],2)):(x(),r(`div`,{class:U(`${l}-base-selection-input`),title:Ge(this.label),key:`input`},[k(`div`,{class:U(`${l}-base-selection-input__content`)},[f?(x(),r(L,{key:0},[G(()=>f({option:this.selectedOption,handleClose:()=>{}}))],64)):(x(),r(L,{key:1},[p?(x(),r(L,{key:0},[G(()=>p(this.selectedOption,!0))],64)):(x(),r(L,{key:1},[G(()=>X(this.label,this.selectedOption,!0))],64))],64))],2)],10,[`title`])),G(()=>_)],10,pt)))(v);return x(),r(`div`,{ref:`selfRef`,class:U([`${l}-base-selection`,this.rtlEnabled&&`${l}-base-selection--rtl`,this.themeClass,e&&`${l}-base-selection--${e}-status`,{[`${l}-base-selection--active`]:this.active,[`${l}-base-selection--selected`]:this.selected||this.active&&this.pattern,[`${l}-base-selection--disabled`]:this.disabled,[`${l}-base-selection--multiple`]:this.multiple,[`${l}-base-selection--focus`]:this.focused}]),style:I(this.cssVars),onClick:this.onClick,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onKeydown:this.onKeydown,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onMousedown:this.handleMouseDown},[G(()=>v),c?(x(),r(`div`,{key:0,class:U(`${l}-base-selection__border`)},null,2)):G(()=>null),c?(x(),r(`div`,{key:2,class:U(`${l}-base-selection__state-border`)},null,2)):G(()=>null)],46,mt)}}),gt=w([E(`select`,`
 z-index: auto;
 outline: none;
 width: 100%;
 position: relative;
 font-weight: var(--n-font-weight);
 `),E(`select-menu`,`
 margin: 4px 0;
 box-shadow: var(--n-menu-box-shadow);
 `,[de({originalTransition:`background-color .3s var(--n-bezier), box-shadow .3s var(--n-bezier)`})])]),_t={...l.props,to:ye.propTo,bordered:{type:Boolean,default:void 0},clearable:Boolean,clearCreatedOptionsOnClear:{type:Boolean,default:!0},clearFilterAfterSelect:{type:Boolean,default:!0},options:{type:Array,default:()=>[]},defaultValue:{type:[String,Number,Array],default:null},keyboard:{type:Boolean,default:!0},value:[String,Number,Array],placeholder:String,menuProps:Object,multiple:Boolean,size:String,menuSize:{type:String},filterable:Boolean,disabled:{type:Boolean,default:void 0},remote:Boolean,loading:Boolean,filter:Function,placement:{type:String,default:`bottom-start`},widthMode:{type:String,default:`trigger`},tag:Boolean,onCreate:Function,fallbackOption:{type:[Function,Boolean],default:void 0},show:{type:Boolean,default:void 0},showArrow:{type:Boolean,default:!0},maxTagCount:[Number,String],ellipsisTagPopoverProps:Object,consistentMenuWidth:{type:Boolean,default:!0},virtualScroll:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},childrenField:{type:String,default:`children`},renderLabel:Function,renderOption:Function,renderTag:Function,"onUpdate:value":[Function,Array],inputProps:Object,nodeProps:Function,ignoreComposition:{type:Boolean,default:!0},showOnFocus:Boolean,onUpdateValue:[Function,Array],onBlur:[Function,Array],onClear:[Function,Array],onFocus:[Function,Array],onScroll:[Function,Array],onSearch:[Function,Array],onUpdateShow:[Function,Array],"onUpdate:show":[Function,Array],displayDirective:{type:String,default:`show`},resetMenuOnOptionsChange:{type:Boolean,default:!0},status:String,showCheckmark:{type:Boolean,default:!0},scrollbarProps:Object,onChange:[Function,Array],items:Array},vt=R({name:`Select`,props:_t,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:n,namespaceRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:a}=te(e),o=l(`Select`,`-select`,gt,le,e,t),s=O(e.defaultValue),c=A(e,`value`),u=re(c,s),f=O(!1),m=O(``),h=je(e,[`items`,`options`]),g=O([]),_=O([]),y=q(()=>_.value.concat(g.value).concat(h.value)),b=q(()=>{let{filter:t}=e;if(t)return t;let{labelField:n,valueField:r}=e;return(e,t)=>{if(!t)return!1;let i=t[n];if(typeof i==`string`)return it(e,i);let a=t[r];return typeof a==`string`?it(e,a):typeof a==`number`&&it(e,String(a))}}),x=q(()=>{if(e.remote)return h.value;{let{value:t}=y,{value:n}=m;return!n.length||!e.filterable?t:ot(t,b.value,n,e.childrenField)}}),S=q(()=>{let{valueField:t,childrenField:n}=e,r=at(t,n);return Oe(x.value,r)}),C=q(()=>st(y.value,e.valueField,e.childrenField)),w=O(!1),E=re(A(e,`show`),w),k=O(null),j=O(null),M=O(null),{localeRef:N}=Y(`Select`),P=q(()=>e.placeholder??N.value.placeholder),F=[],I=O(new Map),ee=q(()=>{let{fallbackOption:t}=e;if(t===void 0){let{labelField:t,valueField:n}=e;return e=>({[t]:String(e),[n]:e})}return t===!1?!1:e=>Object.assign(t(e),{value:e})});function L(t){let n=e.remote,{value:r}=I,{value:i}=C,{value:a}=ee,o=[];return t.forEach(e=>{if(i.has(e))o.push(i.get(e));else if(n&&r.has(e))o.push(r.get(e));else if(a){let t=a(e);t&&o.push(t)}}),o}let R=q(()=>{if(e.multiple){let{value:e}=u;return Array.isArray(e)?L(e):[]}return null}),z=q(()=>{let{value:t}=u;return!e.multiple&&!Array.isArray(t)?t===null?null:L([t])[0]||null:null}),B=D(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:a?.value?.Select?.size||`medium`}}),{mergedSizeRef:V,mergedDisabledRef:H,mergedStatusRef:U}=B;function W(t,n){let{onChange:r,"onUpdate:value":i,onUpdateValue:a}=e,{nTriggerFormChange:o,nTriggerFormInput:c}=B;r&&d(r,t,n),a&&d(a,t,n),i&&d(i,t,n),s.value=t,o(),c()}function G(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=B;n&&d(n,t),r()}function K(){let{onClear:t}=e;t&&d(t)}function J(t){let{onFocus:n,showOnFocus:r}=e,{nTriggerFormFocus:i}=B;n&&d(n,t),i(),r&&se()}function ne(t){let{onSearch:n}=e;n&&d(n,t)}function ie(t){let{onScroll:n}=e;n&&d(n,t)}function X(){let{remote:t,multiple:n}=e;if(t){let{value:t}=I;if(n){let{valueField:n}=e;R.value?.forEach(e=>{t.set(e[n],e)})}else{let n=z.value;n&&t.set(n[e.valueField],n)}}}function Z(t){let{onUpdateShow:n,"onUpdate:show":r}=e;n&&d(n,t),r&&d(r,t),w.value=t}function se(){H.value||(Z(!0),w.value=!0,e.filterable&&Ne())}function Q(){Z(!1)}function ce(){m.value=``,_.value=F}let $=O(!1);function ue(){e.filterable&&($.value=!0)}function de(){e.filterable&&($.value=!1,E.value||ce())}function fe(){H.value||(E.value?e.filterable?Ne():Q():se())}function pe(e){M.value?.selfRef?.contains(e.relatedTarget)||(f.value=!1,G(e),Q())}function me(e){J(e),f.value=!0}function he(){f.value=!0}function ge(e){k.value?.$el.contains(e.relatedTarget)||(f.value=!1,G(e),Q())}function ve(){k.value?.focus(),Q()}function be(e){E.value&&(k.value?.$el.contains(oe(e))||Q())}function xe(t){if(!Array.isArray(t))return[];if(ee.value)return Array.from(t);{let{remote:n}=e,{value:r}=C;if(n){let{value:e}=I;return t.filter(t=>r.has(t)||e.has(t))}return t.filter(e=>r.has(e))}}function Se(e){Ce(e.rawNode)}function Ce(t){if(H.value)return;let{tag:n,remote:r,clearFilterAfterSelect:i,valueField:a}=e;if(n&&!r){let{value:e}=_,t=e[0]||null;if(t){let e=g.value;e.length?e.push(t):g.value=[t],_.value=F}}if(r&&I.value.set(t[a],t),e.multiple){let e=xe(u.value),o=e.findIndex(e=>e===t[a]);if(~o){if(e.splice(o,1),n&&!r){let e=we(t[a]);~e&&(g.value.splice(e,1),i&&(m.value=``))}}else e.push(t[a]),i&&(m.value=``);W(e,L(e))}else{if(n&&!r){let e=we(t[a]);~e?g.value=[g.value[e]]:g.value=F}Me(),Q(),W(t[a],t)}}function we(t){return g.value.findIndex(n=>n[e.valueField]===t)}function Te(t){E.value||se();let{value:n}=t.target;m.value=n;let{tag:r,remote:i}=e;if(ne(n),r&&!i){if(!n){_.value=F;return}let{onCreate:t}=e,r=t?t(n):{[e.labelField]:n,[e.valueField]:n},{valueField:i,labelField:a}=e;h.value.some(e=>e[i]===r[i]||e[a]===r[a])||g.value.some(e=>e[i]===r[i]||e[a]===r[a])?_.value=F:_.value=[r]}}function Ee(t){t.stopPropagation();let{multiple:n,tag:r,remote:i,clearCreatedOptionsOnClear:a}=e;!n&&e.filterable&&Q(),r&&!i&&a&&(g.value=F),K(),n?W([],[]):W(null,null)}function De(e){_e(e,`action`)||_e(e,`empty`)||_e(e,`header`)||e.preventDefault()}function ke(e){ie(e)}function Ae(t){if(!e.keyboard)t.preventDefault();else switch(t.key){case` `:if(e.filterable)break;t.preventDefault();case`Enter`:if(!k.value?.isComposing){if(E.value){let t=M.value?.getPendingTmNode();t?Se(t):e.filterable||(Q(),Me())}else if(se(),e.tag&&$.value){let t=_.value[0];if(t){let n=t[e.valueField],{value:r}=u;e.multiple&&Array.isArray(r)&&r.includes(n)||Ce(t)}}}t.preventDefault();break;case`ArrowUp`:if(t.preventDefault(),e.loading)return;E.value&&M.value?.prev();break;case`ArrowDown`:if(t.preventDefault(),e.loading)return;E.value?M.value?.next():se();break;case`Escape`:E.value&&(ae(t),Q()),k.value?.focus()}}function Me(){k.value?.focus()}function Ne(){k.value?.focusInput()}function Pe(){E.value&&j.value?.syncPosition()}X(),T(A(e,`options`),X);let Fe={focus:()=>{k.value?.focus()},focusInput:()=>{k.value?.focusInput()},blur:()=>{k.value?.blur()},blurInput:()=>{k.value?.blurInput()}},Ie=q(()=>{let{self:{menuBoxShadow:e}}=o.value;return{"--n-menu-box-shadow":e}}),Le=i?v(`select`,void 0,Ie,e):void 0;return{...Fe,mergedStatus:U,mergedClsPrefix:t,mergedBordered:n,namespace:r,treeMate:S,isMounted:p(),triggerRef:k,menuRef:M,pattern:m,uncontrolledShow:w,mergedShow:E,adjustedTo:ye(e),uncontrolledValue:s,mergedValue:u,followerRef:j,localizedPlaceholder:P,selectedOption:z,selectedOptions:R,mergedSize:V,mergedDisabled:H,focused:f,activeWithoutMenuOpen:$,inlineThemeDisabled:i,onTriggerInputFocus:ue,onTriggerInputBlur:de,handleTriggerOrMenuResize:Pe,handleMenuFocus:he,handleMenuBlur:ge,handleMenuTabOut:ve,handleTriggerClick:fe,handleToggle:Se,handleDeleteOption:Ce,handlePatternInput:Te,handleClear:Ee,handleTriggerBlur:pe,handleTriggerFocus:me,handleKeydown:Ae,handleMenuAfterLeave:ce,handleMenuClickOutside:be,handleMenuScroll:ke,handleMenuKeydown:Ae,handleMenuMousedown:De,mergedTheme:o,cssVars:i?void 0:Ie,themeClass:Le?.themeClass,onRender:Le?.onRender}},render(){return x(),r(`div`,{class:U(`${this.mergedClsPrefix}-select`)},[i(we,null,{_:1,default:j(()=>[(x(),K(Te,null,{_:1,default:j(()=>(x(),K(ht,{ref:`triggerRef`,inlineThemeDisabled:this.inlineThemeDisabled,status:this.mergedStatus,inputProps:this.inputProps,clsPrefix:this.mergedClsPrefix,showArrow:this.showArrow,maxTagCount:this.maxTagCount,ellipsisTagPopoverProps:this.ellipsisTagPopoverProps,bordered:this.mergedBordered,active:this.activeWithoutMenuOpen||this.mergedShow,pattern:this.pattern,placeholder:this.localizedPlaceholder,selectedOption:this.selectedOption,selectedOptions:this.selectedOptions,multiple:this.multiple,renderTag:this.renderTag,renderLabel:this.renderLabel,filterable:this.filterable,clearable:this.clearable,disabled:this.mergedDisabled,size:this.mergedSize,theme:this.mergedTheme.peers.InternalSelection,labelField:this.labelField,valueField:this.valueField,themeOverrides:this.mergedTheme.peerOverrides.InternalSelection,loading:this.loading,focused:this.focused,onClick:this.handleTriggerClick,onDeleteOption:this.handleDeleteOption,onPatternInput:this.handlePatternInput,onClear:this.handleClear,onBlur:this.handleTriggerBlur,onFocus:this.handleTriggerFocus,onKeydown:this.handleKeydown,onPatternBlur:this.onTriggerInputBlur,onPatternFocus:this.onTriggerInputFocus,onResize:this.handleTriggerOrMenuResize,ignoreComposition:this.ignoreComposition},{_:1,arrow:j(()=>[this.$slots.arrow?.()])},8,`inlineThemeDisabled.status.inputProps.clsPrefix.showArrow.maxTagCount.ellipsisTagPopoverProps.bordered.active.pattern.placeholder.selectedOption.selectedOptions.multiple.renderTag.renderLabel.filterable.clearable.disabled.size.theme.labelField.valueField.themeOverrides.loading.focused.onClick.onDeleteOption.onPatternInput.onClear.onBlur.onFocus.onKeydown.onPatternBlur.onPatternFocus.onResize.ignoreComposition`.split(`.`))))})),(x(),K(Ce,{ref:`followerRef`,show:this.mergedShow,to:this.adjustedTo,teleportDisabled:this.adjustedTo===ye.tdkey,containerClass:this.namespace,width:this.consistentMenuWidth?`target`:void 0,minWidth:`target`,placement:this.placement},{_:1,default:j(()=>(x(),K(H,{name:`fade-in-scale-up-transition`,appear:this.isMounted,onAfterLeave:this.handleMenuAfterLeave},{_:1,default:j(()=>this.mergedShow||this.displayDirective===`show`?(this.onRender?.(),P((x(),K(tt,o(this.menuProps,{ref:`menuRef`,onResize:this.handleTriggerOrMenuResize,inlineThemeDisabled:this.inlineThemeDisabled,virtualScroll:this.consistentMenuWidth&&this.virtualScroll,class:[`${this.mergedClsPrefix}-select-menu`,this.themeClass,this.menuProps?.class],clsPrefix:this.mergedClsPrefix,focusable:!0,labelField:this.labelField,valueField:this.valueField,autoPending:!0,nodeProps:this.nodeProps,theme:this.mergedTheme.peers.InternalSelectMenu,themeOverrides:this.mergedTheme.peerOverrides.InternalSelectMenu,treeMate:this.treeMate,multiple:this.multiple,size:this.menuSize,renderOption:this.renderOption,renderLabel:this.renderLabel,value:this.mergedValue,style:[this.menuProps?.style,this.cssVars],onToggle:this.handleToggle,onScroll:this.handleMenuScroll,onFocus:this.handleMenuFocus,onBlur:this.handleMenuBlur,onKeydown:this.handleMenuKeydown,onTabOut:this.handleMenuTabOut,onMousedown:this.handleMenuMousedown,show:this.mergedShow,showCheckmark:this.showCheckmark,resetMenuOnOptionsChange:this.resetMenuOnOptionsChange,scrollbarProps:this.scrollbarProps}),{_:1,empty:j(()=>[this.$slots.empty?.()]),header:j(()=>[this.$slots.header?.()]),action:j(()=>[this.$slots.action?.()])},16,`onResize.inlineThemeDisabled.virtualScroll.class.clsPrefix.labelField.valueField.nodeProps.theme.themeOverrides.treeMate.multiple.size.renderOption.renderLabel.value.style.onToggle.onScroll.onFocus.onBlur.onKeydown.onTabOut.onMousedown.show.showCheckmark.resetMenuOnOptionsChange.scrollbarProps`.split(`.`))),this.displayDirective===`show`?[[M,this.mergedShow],[he,this.handleMenuClickOutside,void 0,{capture:!0}]]:[[he,this.handleMenuClickOutside,void 0,{capture:!0}]])):null)},8,[`appear`,`onAfterLeave`])))},8,[`show`,`to`,`teleportDisabled`,`containerClass`,`width`,`placement`]))])})],2)}}),yt={class:`page`},bt={class:`page-header`},xt={class:`page-heading`},St={class:`page-title`},Ct={key:0,class:`page-desc`},wt={key:0,class:`page-extra`},Tt={class:`page-body`},Et=ie(R({__name:`PageContainer`,props:{title:{},description:{}},setup(e){return(t,n)=>(x(),r(`div`,yt,[k(`header`,bt,[k(`div`,xt,[k(`h1`,St,V(e.title),1),e.description?(x(),r(`p`,Ct,V(e.description),1)):y(``,!0)]),t.$slots.extra?(x(),r(`div`,wt,[c(t.$slots,`extra`,{},void 0,!0)])):y(``,!0)]),k(`div`,Tt,[c(t.$slots,`default`,{},void 0,!0)])]))}}),[[`__scopeId`,`data-v-109f9ccb`]]);export{qe as a,tt as i,vt as n,Ge as o,at as r,We as s,Et as t};