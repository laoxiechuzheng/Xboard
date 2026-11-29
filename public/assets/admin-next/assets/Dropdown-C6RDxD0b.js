import{$t as e,Cn as t,Fn as n,L as r,M as i,Mn as a,Nn as o,P as s,R as c,Rn as l,Un as u,Wn as d,Xt as f,Zn as p,Zt as m,ar as h,bn as g,bt as _,cr as v,ct as y,en as b,hn as x,ht as S,ir as C,kn as w,nn as T,rr as E,sn as D,st as O,tn as k,ut as A,vt as j,xn as M,yn as N,zn as P}from"./light-DR5DowoZ.js";import{n as F,s as ee}from"./_plugin-vue_export-helper-OG_9PC1C.js";import{$ as I,At as L,Ct as R,Dt as z,Et as B,I as te,Ot as V,Z as ne,kt as re,st as ie,yt as ae}from"./discrete-DELtCV3k.js";import{C as H,c as oe,f as se,g as ce,h as le,l as U,n as ue,u as de}from"./Tooltip-DZT37E-z.js";import{t as fe}from"./ChevronRight-C1rVoGb4.js";function W(e={},t){let n=E({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:r,keyup:i}=e,a=e=>{switch(e.key){case`Control`:n.ctrl=!0;break;case`Meta`:n.command=!0,n.win=!0;break;case`Shift`:n.shift=!0;break;case`Tab`:n.tab=!0}r!==void 0&&Object.keys(r).forEach(t=>{if(t!==e.key)return;let n=r[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},o=e=>{switch(e.key){case`Control`:n.ctrl=!1;break;case`Meta`:n.command=!1,n.win=!1;break;case`Shift`:n.shift=!1;break;case`Tab`:n.tab=!1}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},s=()=>{(t===void 0||t.value)&&(z(`keydown`,document,a),z(`keyup`,document,o)),t!==void 0&&p(t,e=>{e?(z(`keydown`,document,a),z(`keyup`,document,o)):(B(`keydown`,document,a),B(`keyup`,document,o))})};return R()?(l(s),P(()=>{(t===void 0||t.value)&&(B(`keydown`,document,a),B(`keyup`,document,o))})):s(),C(n)}function G(e){return t=>{e.value=t?t.$el:null}}var K=j(`n-dropdown-menu`),q=j(`n-dropdown`),J=j(`n-dropdown-option`),Y=w({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return u(),t(`div`,{class:O(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function X(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function pe(e){return e.type===`group`}function Z(e){return e.type===`divider`}function me(e){return e.type===`render`}function he(e,t,n){if(!t)return e;let r=h(e.value),i=null;return p(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var Q=w({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let t=o(q),{hoverKeyRef:n,keyboardKeyRef:r,lastToggledSubmenuKeyRef:i,pendingKeyPathRef:a,activeKeyPathRef:c,animatedRef:l,mergedShowRef:u,renderLabelRef:f,renderIconRef:p,labelFieldRef:m,childrenFieldRef:g,renderOptionRef:_,nodePropsRef:v,menuPropsRef:y}=t,b=o(J,null),x=o(K),S=o(V),C=N(()=>e.tmNode.rawNode),w=N(()=>{let{value:t}=g;return X(e.tmNode.rawNode,t)}),T=N(()=>{let{disabled:t}=e.tmNode;return t}),E=he(N(()=>{if(!w.value)return!1;let{key:t,disabled:o}=e.tmNode;if(o)return!1;let{value:s}=n,{value:c}=r,{value:l}=i,{value:u}=a;return s===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,N(()=>r.value===null&&!l.value)),D=N(()=>!!b?.enteringSubmenuRef.value),O=h(!1);d(J,{enteringSubmenuRef:O});function k(){O.value=!0}function A(){O.value=!1}function j(){let{parentKey:t,tmNode:a}=e;a.disabled||u.value&&(i.value=t,r.value=null,n.value=a.key)}function M(){let{tmNode:t}=e;t.disabled||u.value&&n.value!==t.key&&j()}function P(t){if(e.tmNode.disabled||!u.value)return;let{relatedTarget:r}=t;r&&!H({target:r},`dropdownOption`)&&!H({target:r},`scrollbarRail`)&&(n.value=null)}function F(){let{value:n}=w,{tmNode:r}=e;u.value&&!n&&!r.disabled&&(t.doSelect(r.key,r.rawNode),t.doUpdateShow(!1))}return{labelField:m,renderLabel:f,renderIcon:p,siblingHasIcon:x.showIconRef,siblingHasSubmenu:x.hasSubmenuRef,menuProps:y,popoverBody:S,animated:l,mergedShowSubmenu:N(()=>E.value&&!D.value),rawNode:C,hasSubmenu:w,pending:s(()=>{let{value:t}=a,{key:n}=e.tmNode;return t.includes(n)}),childActive:s(()=>{let{value:t}=c,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:s(()=>{let{value:t}=c,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:T,renderOption:_,nodeProps:v,handleClick:F,handleMouseMove:M,handleMouseEnter:j,handleMouseLeave:P,handleSubmenuBeforeEnter:k,handleSubmenuAfterEnter:A}},render(){let{animated:e,rawNode:r,mergedShowSubmenu:i,clsPrefix:o,siblingHasIcon:s,siblingHasSubmenu:c,renderLabel:l,renderIcon:d,renderOption:f,nodeProps:p,props:m,scrollable:h}=this,g=null;if(i){let e=this.menuProps?.(r,r.children);g=(t=>(u(),M($,n({key:1},e,{clsPrefix:o,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`])))(g)}let _={class:[`${o}-dropdown-option-body`,this.pending&&`${o}-dropdown-option-body--pending`,this.active&&`${o}-dropdown-option-body--active`,this.childActive&&`${o}-dropdown-option-body--child-active`,this.mergedDisabled&&`${o}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},v=p?.(r),b=(u(),t(`div`,n({class:[`${o}-dropdown-option`,v?.class],"data-dropdown-option":!0},v),[A(()=>a(`div`,n(_,m),[(u(),t(`div`,{class:O([`${o}-dropdown-option-body__prefix`,s&&`${o}-dropdown-option-body__prefix--show-icon`])},[A(()=>[d?d(r):I(r.icon)])],2)),(u(),t(`div`,{"data-dropdown-option":!0,class:O(`${o}-dropdown-option-body__label`)},[l?(u(),t(x,{key:0},[A(()=>l(r))],64)):(u(),t(x,{key:1},[A(()=>I(r[this.labelField]??r.title))],64))],2)),(u(),t(`div`,{"data-dropdown-option":!0,class:O([`${o}-dropdown-option-body__suffix`,c&&`${o}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(u(),M(F,{key:0},{_:1,default:y(()=>(u(),M(fe)))})):A(()=>null)],2))])),this.hasSubmenu?(u(),M(ce,{key:0},{default:()=>[(u(),M(le,null,{default:()=>(u(),t(`div`,{class:O(`${o}-dropdown-offset-container`)},[(u(),M(se,{show:this.mergedShowSubmenu,placement:this.placement,to:h&&this.popoverBody||void 0,teleportDisabled:!h},{default:()=>(u(),t(`div`,{class:O(`${o}-dropdown-menu-wrapper`)},[e?(u(),M(D,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>g},1032,[`onBeforeEnter`,`onAfterEnter`])):(u(),t(x,{key:1},[A(()=>g)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):A(()=>null)],16));return f?f({node:b,option:r}):b}}),ge=w({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=o(K),{renderLabelRef:n,labelFieldRef:r,nodePropsRef:i,renderOptionRef:a}=o(q);return{labelField:r,showIcon:e,hasSubmenu:t,renderLabel:n,nodeProps:i,renderOption:a}},render(){let{clsPrefix:e,hasSubmenu:r,showIcon:i,nodeProps:a,renderLabel:o,renderOption:s}=this,{rawNode:c}=this.tmNode,l=(u(),t(`div`,n({class:`${e}-dropdown-option`},a?.(c)),[g(`div`,{class:O(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[g(`div`,{"data-dropdown-option":!0,class:O([`${e}-dropdown-option-body__prefix`,i&&`${e}-dropdown-option-body__prefix--show-icon`])},[A(()=>I(c.icon))],2),g(`div`,{class:O(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[o?(u(),t(x,{key:0},[A(()=>o(c))],64)):(u(),t(x,{key:1},[A(()=>I(c.title??c[this.labelField]))],64))],2),g(`div`,{class:O([`${e}-dropdown-option-body__suffix`,r&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return s?s({node:l,option:c}):l}}),_e=w({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:e,parentKey:n,clsPrefix:r}=this,{children:i}=e;return u(),t(x,null,[(u(),M(ge,{clsPrefix:r,tmNode:e,key:e.key},null,8,[`clsPrefix`,`tmNode`])),A(()=>i?.map(e=>{let{rawNode:t}=e;return t.show===!1?null:Z(t)?a(Y,{clsPrefix:r,key:e.key}):e.isGroup?(_(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(u(),M(Q,{clsPrefix:r,tmNode:e,parentKey:n,key:e.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),ve=w({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return a(`div`,t,[e?.()])}}),$=w({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:t,childrenFieldRef:n}=o(q);d(K,{showIconRef:N(()=>{let n=t.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>n?n(e):e.icon);let{rawNode:t}=e;return n?n(t):t.icon})}),hasSubmenuRef:N(()=>{let{value:t}=n;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>X(e,t));let{rawNode:n}=e;return X(n,t)})})});let r=h(null);return d(re,null),d(L,null),d(V,r),{bodyRef:r}},render(){let{parentKey:e,clsPrefix:n,scrollable:r}=this,i=this.tmNodes.map(t=>{let{rawNode:i}=t;return i.show===!1?null:me(i)?(u(),M(ve,{tmNode:t,key:t.key},null,8,[`tmNode`])):Z(i)?(u(),M(Y,{clsPrefix:n,key:t.key},null,8,[`clsPrefix`])):pe(i)?(u(),M(_e,{clsPrefix:n,tmNode:t,parentKey:e,key:t.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(u(),M(Q,{clsPrefix:n,tmNode:t,parentKey:e,key:t.key,props:i.props,scrollable:r},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return u(),t(`div`,{class:O([`${n}-dropdown-menu`,r&&`${n}-dropdown-menu--scrollable`]),ref:`bodyRef`},[r?(u(),M(ie,{key:0,contentClass:`${n}-dropdown-menu__content`},{default:()=>i},1032,[`contentClass`])):(u(),t(x,{key:1},[A(()=>i)],64)),this.showArrow?(u(),t(x,{key:2},[A(()=>de({clsPrefix:n,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):A(()=>null)],2)}}),ye=m(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[ne(),m(`dropdown-option`,`
 position: relative;
 `,[f(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[f(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),m(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[f(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),k(`disabled`,[b(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[e(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),f(`&::before`,`background-color: var(--n-option-color-hover);`)]),b(`active`,`
 color: var(--n-option-text-color-active);
 `,[e(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),f(`&::before`,`background-color: var(--n-option-color-active);`)]),b(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[e(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),b(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),b(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[e(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[b(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),e(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[b(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),m(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),e(`label`,`
 white-space: nowrap;
 flex: 1;
 z-index: 1;
 `),e(`suffix`,`
 box-sizing: border-box;
 flex-grow: 0;
 flex-shrink: 0;
 display: flex;
 justify-content: flex-end;
 align-items: center;
 min-width: var(--n-option-suffix-width);
 padding: 0 8px;
 transition: color .3s var(--n-bezier);
 color: var(--n-suffix-color);
 z-index: 1;
 `,[b(`has-submenu`,`
 width: var(--n-option-icon-suffix-width);
 `),m(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),m(`dropdown-menu`,`pointer-events: all;`)]),m(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),m(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),m(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),f(`>`,[m(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),k(`scrollable`,`
 padding: var(--n-padding);
 `),b(`scrollable`,[e(`content`,`
 padding: var(--n-padding);
 `)])]),be={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},xe=Object.keys(U),Se={...U,...be,...r.props},Ce=w({name:`Dropdown`,inheritAttrs:!1,props:Se,setup(e){let t=h(!1),n=ee(v(e,`show`),t),a=N(()=>{let{keyField:t,childrenField:n}=e;return ue(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),o=N(()=>a.value.treeNodes),l=h(null),u=h(null),f=h(null),m=N(()=>l.value??u.value??f.value??null),g=N(()=>a.value.getPath(m.value).keyPath),_=N(()=>a.value.getPath(e.value).keyPath),y=s(()=>e.keyboard&&n.value);W({keydown:{ArrowUp:{prevent:!0,handler:P},ArrowRight:{prevent:!0,handler:M},ArrowDown:{prevent:!0,handler:F},ArrowLeft:{prevent:!0,handler:j},Enter:{prevent:!0,handler:I},Escape:A}},y);let{mergedClsPrefixRef:b,inlineThemeDisabled:x,mergedComponentPropsRef:C}=S(e),w=N(()=>e.size||C?.value?.Dropdown?.size||`medium`),E=r(`Dropdown`,`-dropdown`,ye,te,e,b);d(q,{labelFieldRef:v(e,`labelField`),childrenFieldRef:v(e,`childrenField`),renderLabelRef:v(e,`renderLabel`),renderIconRef:v(e,`renderIcon`),hoverKeyRef:l,keyboardKeyRef:u,lastToggledSubmenuKeyRef:f,pendingKeyPathRef:g,activeKeyPathRef:_,animatedRef:v(e,`animated`),mergedShowRef:n,nodePropsRef:v(e,`nodeProps`),renderOptionRef:v(e,`renderOption`),menuPropsRef:v(e,`menuProps`),doSelect:D,doUpdateShow:O}),p(n,t=>{!e.animated&&!t&&k()});function D(t,n){let{onSelect:r}=e;r&&i(r,t,n)}function O(n){let{"onUpdate:show":r,onUpdateShow:a}=e;r&&i(r,n),a&&i(a,n),t.value=n}function k(){l.value=null,u.value=null,f.value=null}function A(){O(!1)}function j(){R(`left`)}function M(){R(`right`)}function P(){R(`up`)}function F(){R(`down`)}function I(){let e=L();e?.isLeaf&&n.value&&(D(e.key,e.rawNode),O(!1))}function L(){let{value:e}=a,{value:t}=m;return!e||t===null?null:e.getNode(t)??null}function R(e){let{value:t}=m,{value:{getFirstAvailableNode:n}}=a,r=null;if(t===null){let e=n();e!==null&&(r=e.key)}else{let t=L();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(r=n.key)}}r!==null&&(l.value=null,u.value=r)}let z=N(()=>{let{inverted:t}=e,n=w.value,{common:{cubicBezierEaseInOut:r},self:i}=E.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[T(`optionIconSuffixWidth`,n)]:l,[T(`optionSuffixWidth`,n)]:u,[T(`optionIconPrefixWidth`,n)]:d,[T(`optionPrefixWidth`,n)]:f,[T(`fontSize`,n)]:p,[T(`optionHeight`,n)]:m,[T(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),B=x?c(`dropdown`,N(()=>`${w.value[0]}${e.inverted?`i`:``}`),z,e):void 0;return{mergedClsPrefix:b,mergedTheme:E,mergedSize:w,tmNodes:o,mergedShow:n,handleAfterLeave:()=>{e.animated&&k()},doUpdateShow:O,cssVars:x?void 0:z,themeClass:B?.themeClass,onRender:B?.onRender}},render(){let e=(e,t,r,i,o)=>{let{mergedClsPrefix:s,menuProps:c}=this;this.onRender?.();let l=c?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},u={ref:G(t),class:[e,`${s}-dropdown`,`${s}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:s,tmNodes:this.tmNodes,style:[...r,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:i,onMouseleave:o};return a($,n(this.$attrs,u,l))},{mergedTheme:t}=this,r={show:this.mergedShow,theme:t.peers.Popover,themeOverrides:t.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:e,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return u(),M(oe,ae(this.$props,xe,r),{_:1,trigger:y(()=>this.$slots.default?.())},16)}});export{G as n,W as r,Ce as t};