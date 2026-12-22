var Ln="assets/ui/shared/icons_1.png";var Xt=`${Ln}?v=5`,va={HOT:{x:153,y:249,w:50,h:45},NEW:{x:213,y:254,w:52,h:36},TOP:{x:275,y:253,w:50,h:39}},Bn=["coin","diamond","potion_gold","potion_hp","lightning","exp","crown","chest","gift","scroll","medal","upgrade_up","shield","trophy","clock","calendar","key","lock","gear","mail","chat","megaphone","heart","potion_blue","coins_stack","clover","ticket_purple","ticket_blue","cart","shop","star_ribbon","candy","book","quill_scroll","money_bag","podium","rank_2","rank_3","rank_4","rank_5","rank_6","rank_star","tag_hot","tag_new","tag_top","arrow_up","arrow_down","crown_sm","info","help","check","cross","refresh"],Rn={coin:{x:32,y:3,w:50,h:48},diamond:{x:96,y:6,w:49,h:43},potion_gold:{x:158,y:2,w:40,h:48},potion_hp:{x:219,y:2,w:37,h:48},lightning:{x:277,y:3,w:41,h:48},exp:{x:330,y:2,w:54,h:51},crown:{x:393,y:5,w:52,h:43},chest:{x:453,y:5,w:52,h:44},gift:{x:32,y:56,w:52,h:47},scroll:{x:92,y:57,w:52,h:46},medal:{x:154,y:54,w:48,h:50},upgrade_up:{x:216,y:55,w:44,h:47},shield:{x:275,y:54,w:48,h:49},trophy:{x:332,y:56,w:52,h:46},clock:{x:393,y:56,w:48,h:46},calendar:{x:453,y:56,w:50,h:45},key:{x:32,y:106,w:49,h:47},lock:{x:98,y:106,w:42,h:46},gear:{x:157,y:107,w:47,h:44},mail:{x:215,y:112,w:47,h:36},chat:{x:275,y:108,w:48,h:43},megaphone:{x:334,y:109,w:53,h:41},heart:{x:393,y:110,w:51,h:41},potion_blue:{x:460,y:106,w:39,h:47},coins_stack:{x:35,y:158,w:46,h:41},clover:{x:95,y:155,w:48,h:46},ticket_purple:{x:153,y:159,w:51,h:40},ticket_blue:{x:213,y:157,w:51,h:42},cart:{x:274,y:159,w:49,h:40},shop:{x:334,y:160,w:53,h:39},star_ribbon:{x:395,y:157,w:48,h:44},candy:{x:452,y:159,w:52,h:42},book:{x:30,y:206,w:53,h:42},quill_scroll:{x:93,y:206,w:50,h:42},money_bag:{x:151,y:205,w:50,h:43},podium:{x:212,y:208,w:51,h:33},rank_2:{x:275,y:207,w:50,h:37},rank_3:{x:334,y:209,w:51,h:37},rank_4:{x:393,y:207,w:51,h:39},rank_5:{x:452,y:207,w:49,h:38},rank_6:{x:29,y:255,w:53,h:36},rank_star:{x:91,y:255,w:53,h:37},tag_hot:{x:153,y:250,w:49,h:43},tag_new:{x:214,y:255,w:50,h:34},tag_top:{x:276,y:254,w:48,h:37},arrow_up:{x:334,y:251,w:46,h:44},arrow_down:{x:396,y:252,w:45,h:44},crown_sm:{x:452,y:254,w:49,h:39},info:{x:33,y:297,w:45,h:42},help:{x:96,y:297,w:44,h:42},check:{x:158,y:297,w:45,h:42},cross:{x:218,y:297,w:46,h:42},refresh:{x:280,y:296,w:45,h:43}},Os=Object.fromEntries(Bn.map((a,e)=>[a,{col:e%8,row:Math.floor(e/8)}]));function xt(a,e=26,{title:t="",className:s="",pad:o=2}={}){let n=Math.max(12,Math.round(e)),i=Math.max(0,Math.round(o)),h=t?` title="${String(t).replace(/"/g,"&quot;")}"`:"",m=s?`cpvm-game-icon-wrap ${s}`:"cpvm-game-icon-wrap";if(a==="ecoin")return`<span class="${m}"${h} style="display:inline-flex;align-items:center;justify-content:center;box-sizing:content-box;width:${n}px;height:${n}px;padding:${i}px;margin:-${i}px 0;flex-shrink:0;vertical-align:middle;line-height:0;"><img src="/assets/ui/shared/coin.png" alt="Ecoin" draggable="false" style="display:block;flex-shrink:0;box-sizing:content-box;width:${n}px;height:${n}px;object-fit:contain;pointer-events:none;user-select:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,0.22));" /></span>`;let p=Rn[a];if(!p)return"";let f=n/Math.max(p.w,p.h),L=(p.w*f).toFixed(2),I=(p.h*f).toFixed(2),$=(512*f).toFixed(2),P=(341*f).toFixed(2),F=(-p.x*f).toFixed(2),T=(-p.y*f).toFixed(2);return`<span class="${m}"${h} style="display:inline-flex;align-items:center;justify-content:center;box-sizing:content-box;width:${n}px;height:${n}px;padding:${i}px;margin:-${i}px 0;flex-shrink:0;vertical-align:middle;line-height:0;"><span class="cpvm-game-icon" style="display:block;flex-shrink:0;box-sizing:content-box;width:${L}px;height:${I}px;background-image:url('/${Xt}');background-repeat:no-repeat;background-size:${$}px ${P}px;background-position:${F}px ${T}px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,0.18));"></span></span>`}var $t="[H\u1EC6 TH\u1ED0NG] CH\xC0O M\u1EEANG \u0110\u1EBEN V\u1EDAI CHAT TH\u1EBE GI\u1EDAI \u2014 C\u1EDC T\u1EF6 PH\xDA ONLINE \u2022 GIAO L\u01AFU V\u0102N MINH & CH\xDAC B\u1EA0N CH\u01A0I VUI!",On=new Set(["HOT","NEW","TOP"]);function st(a){let e=String(a||"HOT").trim().toUpperCase();return On.has(e)?e:"HOT"}function ya(a,e="HOT"){let s=(String(a||"").trim().replace(/^\[\[BADGE:(?:HOT|NEW|TOP)\]\]\s*/i,"")||$t).slice(0,360);return`[[BADGE:${st(e)}]] ${s}`}function _a(a){let e=String(a||"").trim(),t=e.match(/^\[\[BADGE:(HOT|NEW|TOP)\]\]\s*/i),s=t?st(t[1]):"HOT";return{message:(t?e.slice(t[0].length):e.replace(/^🔥\s*/,"").replace(/\s*🔥$/,"").trim())||$t,icon:s}}function wt(){return'<div class="ops-chat-preview"><span class="ops-chat-badge" aria-hidden="true"></span><div class="ops-marquee-window"><span class="ops-marquee-text"></span></div></div>'}function it(a,e,t){let s=a.querySelector(".ops-chat-preview"),o=s.querySelector(".ops-chat-badge"),n=s.querySelector(".ops-marquee-text"),{message:i,icon:h}=_a(ya(e,t)),{x:m,y:p,w:f,h:L}=va[h],I=Math.min(28/f,23/L);Object.assign(o.style,{width:`${f*I}px`,height:`${L*I}px`,backgroundImage:`url("/${Xt}")`,backgroundSize:`${512*I}px ${341*I}px`,backgroundPosition:`${-m*I}px ${-p*I}px`}),n.textContent!==i&&(n.textContent=i);let $=n.parentElement,P=n.offsetWidth;s.classList.toggle("is-scrolling",P>$.clientWidth),s.style.setProperty("--ops-slide-distance",`${-(P+20)}px`),s.style.setProperty("--ops-slide-duration",`${Math.max(6,(P+20)/50)}s`)}var Sa=[{key:"socket_connections",label:"SOCKET.IO",color:"#ff5470",glow:"rgba(255, 84, 112, 0.55)",soft:"rgba(255, 84, 112, 0.16)",core:"#ffd6de",nodeYFrac:.22,portOffsetY:-22},{key:"online_users",label:"ONLINE",color:"#38e8ff",glow:"rgba(56, 232, 255, 0.55)",soft:"rgba(56, 232, 255, 0.16)",core:"#e0fbff",nodeYFrac:.5,portOffsetY:0},{key:"active_matches",label:"B\xC0N C\u1EDC",color:"#ffb74d",glow:"rgba(255, 183, 77, 0.55)",soft:"rgba(255, 183, 77, 0.16)",core:"#fff3d1",nodeYFrac:.78,portOffsetY:22}];function Yt(a,e,t,s,o){let n=1-o,i=o*o,h=n*n,m=h*n,p=i*o;return{x:m*a.x+3*h*o*e.x+3*n*i*t.x+p*s.x,y:m*a.y+3*h*o*e.y+3*n*i*t.y+p*s.y}}function ka(a,e,t,s,o,n){let i=Math.min(n,s/2,o/2);a.beginPath(),a.moveTo(e+i,t),a.lineTo(e+s-i,t),a.arcTo(e+s,t,e+s,t+i,i),a.arcTo(e+s,t+o,e+s-i,t+o,i),a.lineTo(e+i,t+o),a.arcTo(e,t+o,e,t+o-i,i),a.arcTo(e,t,e+i,t,i),a.closePath()}function Ze(a,e){a.beginPath(),e.forEach(([t,s],o)=>o===0?a.moveTo(t,s):a.lineTo(t,s)),a.closePath()}function xa(a){if(!a)return null;let e=document.createElement("canvas");e.className="ops-topology-canvas",a.innerHTML="",a.appendChild(e);let t=e.getContext("2d"),s=560,o=316,n=Math.min(2,window.devicePixelRatio||1),i=0,h=!1,m=performance.now(),p=0,f=null,L="paused",I={socket_connections:0,online_users:0,active_matches:0},$=Sa.map((y,u)=>({...y,comets:[{t:u*.31%1,speed:.24,len:.16,size:2.6,phase:u*2.1},{t:(u*.31+.5)%1,speed:.24,len:.12,size:2,phase:u*2.1+3.1}],impacts:[],spawnAcc:0,nodePulse:u*1.4})),P=Array.from({length:26},(y,u)=>({x:u*73%100/100,y:u*41%100/100,r:.9+u%3*.55,vy:.008+u%5*.003,phase:u*.9})),F=Array.from({length:12},(y,u)=>({angle:u/12*Math.PI*2,rad:44+u%3*18,yOff:u*19%72,speed:14+u%4*5,size:1.3+u%2*.8}));function T(){if(!a.isConnected)return;let y=Math.max(300,Math.round(a.clientWidth||560)),u=Math.max(260,Math.round(a.clientHeight||332));n=Math.min(2,window.devicePixelRatio||1);let S=Math.round(y*n),g=Math.round(u*n);(y!==s||u!==o||e.width!==S||e.height!==g)&&(s=y,o=u,e.width=S,e.height=g)}let M=typeof ResizeObserver<"u"?new ResizeObserver(T):null;M?.observe(a),T();function G(y,u,S,g){let l=t.createRadialGradient(S,g+20,12,S,g+10,Math.max(y,u)*.72);l.addColorStop(0,"rgba(18, 76, 102, 0.52)"),l.addColorStop(.42,"rgba(10, 36, 54, 0.34)"),l.addColorStop(1,"rgba(6, 12, 20, 0)"),t.fillStyle="#060d15",t.fillRect(0,0,y,u),t.fillStyle=l,t.fillRect(0,0,y,u),t.save();let d=u*.36,r=u+10,v=t.createLinearGradient(0,d,0,r);v.addColorStop(0,"rgba(56, 232, 255, 0)"),v.addColorStop(.35,"rgba(56, 232, 255, 0.08)"),v.addColorStop(.85,"rgba(56, 232, 255, 0.14)"),v.addColorStop(1,"rgba(56, 232, 255, 0.02)"),t.strokeStyle=v,t.lineWidth=1;let x=9;for(let w=1;w<=x;w++){let E=Math.pow(w/x,1.55),q=d+(r-d)*E;t.beginPath(),t.moveTo(0,q),t.lineTo(y,q),t.stroke()}let k=14;for(let w=-k/2;w<=k/2;w++){let E=S+w*34,q=S+w*96;t.beginPath(),t.moveTo(E,d),t.lineTo(q,r),t.stroke()}t.restore(),t.save();for(let w of P){let E=.14+.18*(.5+.5*Math.sin(p*1.4+w.phase));t.fillStyle=`rgba(125, 226, 255, ${E.toFixed(3)})`,t.beginPath(),t.arc(w.x*y,w.y*u,w.r,0,Math.PI*2),t.fill()}t.restore()}function H(y,u,S){t.save();let g=.5+.5*Math.sin(p*2.1),l=Math.min(1,S/12),d=t.createRadialGradient(y,u,8,y,u,118);d.addColorStop(0,`rgba(56, 232, 255, ${(.28+l*.18+g*.06).toFixed(3)})`),d.addColorStop(.55,`rgba(14, 165, 233, ${(.12+l*.08).toFixed(3)})`),d.addColorStop(1,"rgba(14, 165, 233, 0)"),t.fillStyle=d,t.beginPath(),t.ellipse(y,u,122,48,0,0,Math.PI*2),t.fill(),t.strokeStyle=`rgba(82, 220, 253, ${(.34+g*.14).toFixed(3)})`,t.lineWidth=1.4,t.beginPath(),t.ellipse(y,u,98,37,0,0,Math.PI*2),t.stroke(),t.save(),t.translate(y,u),t.scale(1,.38),t.rotate(p*(.35+l*.35)),t.strokeStyle=`rgba(125, 240, 255, ${(.45+l*.25).toFixed(3)})`,t.lineWidth=2.2,t.setLineDash([18,12,5,12]),t.beginPath(),t.arc(0,0,82,0,Math.PI*2),t.stroke(),t.restore();let r=66,v=26,x=[[y,u-v],[y+r,u],[y,u+v],[y-r,u]];Ze(t,x);let k=t.createLinearGradient(y-r,u-v,y+r,u+v);k.addColorStop(0,"rgba(38, 185, 230, 0.28)"),k.addColorStop(.5,"rgba(16, 72, 108, 0.42)"),k.addColorStop(1,"rgba(56, 232, 255, 0.22)"),t.fillStyle=k,t.fill(),t.strokeStyle="rgba(116, 228, 255, 0.72)",t.lineWidth=1.2,t.stroke();for(let w of F){let E=w.angle+p*.45,q=y+Math.cos(E)*w.rad,K=u+Math.sin(E)*(w.rad*.36)-w.yOff,X=Math.max(0,1-w.yOff/72)*(.36+l*.28);t.fillStyle=`rgba(126, 242, 255, ${X.toFixed(3)})`,t.beginPath(),t.arc(q,K,w.size,0,Math.PI*2),t.fill()}t.restore()}function c(y,u,S){let g=Math.sin(p*2)*2.6,l=u+g,d=Math.min(1,S/12),r=54,v=23,x=98,k=[y,l-x-v*2],w=[y+r,l-x-v],E=[y,l-x],q=[y-r,l-x-v],K=[y+r,l-v],X=[y,l],te=[y-r,l-v];t.save(),t.fillStyle="rgba(2, 10, 18, 0.56)",t.beginPath(),t.ellipse(y,u+2,56,21,0,0,Math.PI*2),t.fill(),Ze(t,[q,E,X,te]);let le=t.createLinearGradient(q[0],q[1],X[0],X[1]);le.addColorStop(0,"#173c58"),le.addColorStop(.55,"#0d253b"),le.addColorStop(1,"#081728"),t.fillStyle=le,t.fill(),Ze(t,[E,w,K,X]);let D=t.createLinearGradient(E[0],E[1],K[0],K[1]);D.addColorStop(0,"#102f49"),D.addColorStop(.5,"#0a2033"),D.addColorStop(1,"#061220"),t.fillStyle=D,t.fill(),t.save();for(let J=0;J<6;J++){let ie=.16+J*.13,ae=E[0]+10,Q=E[1]+x*ie-4,ee=w[0]-9,se=w[1]+x*ie+4;t.strokeStyle=J%2===0?"rgba(72, 218, 255, 0.24)":"rgba(56, 189, 248, 0.12)",t.lineWidth=2,t.beginPath(),t.moveTo(ae,Q),t.lineTo(ee,se),t.stroke()}t.restore(),Ze(t,[k,w,E,q]);let _=t.createLinearGradient(q[0],k[1],w[0],E[1]);_.addColorStop(0,"#4ce4ff"),_.addColorStop(.35,"#238ab5"),_.addColorStop(1,"#124264"),t.fillStyle=_,t.fill(),t.save();let O=.48+.28*Math.sin(p*2.4);for(let J=-1;J<=1;J++){let ie=y+J*14,ae=l-x-v;t.strokeStyle=`rgba(186, 248, 255, ${O.toFixed(3)})`,t.lineWidth=2.2,t.lineCap="round",t.beginPath(),t.moveTo(ie-9,ae-4),t.lineTo(ie+9,ae+4),t.stroke()}t.restore();let N=["#ff5470","#38e8ff","#ffb74d"],oe=["socket_connections","online_users","active_matches"];for(let J=0;J<3;J++){let ie=.12+J*.285,ae=ie+.21,Q=.1,ee=[q[0]+(E[0]-q[0])*Q,q[1]+(E[1]-q[1])*Q+x*ie],se=[q[0]+(E[0]-q[0])*(1-Q),q[1]+(E[1]-q[1])*(1-Q)+x*ie],re=[se[0],q[1]+(E[1]-q[1])*(1-Q)+x*ae],de=[ee[0],q[1]+(E[1]-q[1])*Q+x*ae];Ze(t,[ee,se,re,de]),t.fillStyle="rgba(5, 16, 28, 0.85)",t.fill();let ge=f===oe[J];t.strokeStyle=ge?N[J]:"rgba(86, 200, 238, 0.45)",t.lineWidth=ge?1.5:.9,t.stroke();let ce=I[oe[J]]||0,me=.55+.45*Math.sin(p*(ce>0?5.5:1.9)+J*1.7),be=ee[0]+(se[0]-ee[0])*.16,_e=(ee[1]+de[1])/2+(se[1]-ee[1])*.16;t.save(),t.shadowColor=N[J],t.shadowBlur=ce>0?10:5,t.fillStyle=N[J],t.globalAlpha=me,t.beginPath(),t.arc(be,_e,2.5,0,Math.PI*2),t.fill(),t.restore();let ke=ee[0]+(se[0]-ee[0])*.3,j=(ee[1]+de[1])/2+(se[1]-ee[1])*.3;t.fillStyle="#5ef2a8",t.beginPath(),t.arc(ke,j,1.8,0,Math.PI*2),t.fill();let R=.44,Y=.46,Z=.25+.2*Math.sin(p*(2.6+J)+J)+Math.min(.55,Math.log10(ce+1)*.45),C=ee[0]+(se[0]-ee[0])*R,z=(ee[1]+de[1])/2+(se[1]-ee[1])*R,U=ee[0]+(se[0]-ee[0])*(R+Y),W=(ee[1]+de[1])/2+(se[1]-ee[1])*(R+Y),ne=C+(U-C)*Math.min(1,Z),he=z+(W-z)*Math.min(1,Z);t.strokeStyle="rgba(125, 195, 224, 0.22)",t.lineWidth=3,t.lineCap="round",t.beginPath(),t.moveTo(C,z),t.lineTo(U,W),t.stroke(),t.strokeStyle=N[J],t.lineWidth=3,t.beginPath(),t.moveTo(C,z),t.lineTo(ne,he),t.stroke()}return t.strokeStyle=`rgba(110, 231, 255, ${(.68+d*.25).toFixed(3)})`,t.lineWidth=1.25,t.lineJoin="round",Ze(t,[k,w,K,X,te,q]),t.stroke(),t.strokeStyle="rgba(165, 243, 255, 0.72)",t.lineWidth=1.1,t.beginPath(),t.moveTo(q[0],q[1]),t.lineTo(E[0],E[1]),t.lineTo(w[0],w[1]),t.moveTo(E[0],E[1]),t.lineTo(X[0],X[1]),t.stroke(),t.restore(),{intakeX:q[0]+2,intakeCenterY:l-x*.5-v*.65,floatY:g}}function V(y,u,S,g,l,d){let r=I[y.key]||0,v=r>0,x=f===y.key,k=v?Math.min(2.4,.55+Math.log10(r+1)*.85):.24;t.save(),t.beginPath(),t.moveTo(u.x,u.y),t.bezierCurveTo(S.x,S.y,g.x,g.y,l.x,l.y),t.strokeStyle=y.soft,t.lineWidth=x?11:v?8:5.5,t.lineCap="round",t.stroke();let w=t.createLinearGradient(u.x,u.y,l.x,l.y);w.addColorStop(0,x?y.color:y.glow),w.addColorStop(.55,v||x?y.color:y.soft),w.addColorStop(1,v||x?y.core:y.glow),t.beginPath(),t.moveTo(u.x,u.y),t.bezierCurveTo(S.x,S.y,g.x,g.y,l.x,l.y),t.strokeStyle=w,t.lineWidth=x?2.4:v?1.8:1.25,t.stroke();let E=v?Math.min(5,2+Math.floor(Math.log10(r+1)*2)):2;for(;y.comets.length<E;)y.comets.push({t:Math.random(),speed:.26+Math.random()*.14,len:.11+Math.random()*.07,size:2+Math.random()*1.1,phase:Math.random()*6.28});y.comets.length>E&&(y.comets.length=E);for(let J of y.comets){J.t+=d*J.speed*k,J.t>=1&&(J.t-=1,y.impacts.push({r:2,alpha:v||x?.85:.35}));let ie=J.t,ae=Math.max(0,ie-(v?J.len*1.25:J.len)),Q=14,ee=v||x?1:.48;for(let de=0;de<Q;de++){let ge=de/Q,ce=(de+1)/Q,me=ae+(ie-ae)*ge,be=ae+(ie-ae)*ce,_e=Yt(u,S,g,l,me),ke=Yt(u,S,g,l,be);t.beginPath(),t.moveTo(_e.x,_e.y),t.lineTo(ke.x,ke.y),t.strokeStyle=y.color,t.globalAlpha=Math.pow(ce,1.7)*.88*ee,t.lineWidth=.7+ce*(J.size+1.6),t.lineCap="round",t.stroke()}let se=Yt(u,S,g,l,ie);t.globalAlpha=ee;let re=t.createRadialGradient(se.x,se.y,.4,se.x,se.y,J.size*4.5);re.addColorStop(0,"#ffffff"),re.addColorStop(.32,y.core),re.addColorStop(.65,y.glow),re.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=re,t.beginPath(),t.arc(se.x,se.y,J.size*4.5,0,Math.PI*2),t.fill()}t.globalAlpha=1;for(let J=y.impacts.length-1;J>=0;J--){let ie=y.impacts[J];if(ie.r+=d*34,ie.alpha-=d*1.15,ie.alpha<=0){y.impacts.splice(J,1);continue}t.strokeStyle=y.color,t.globalAlpha=Math.max(0,ie.alpha),t.lineWidth=1.6,t.beginPath(),t.arc(l.x,l.y,ie.r,0,Math.PI*2),t.stroke()}t.globalAlpha=v||x?.95:.45;let q=t.createRadialGradient(l.x,l.y,.5,l.x,l.y,8);q.addColorStop(0,"#ffffff"),q.addColorStop(.45,y.color),q.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=q,t.beginPath(),t.arc(l.x,l.y,8,0,Math.PI*2),t.fill(),t.globalAlpha=1,y.nodePulse+=d*(v?2.8:1.3);let K=y.nodePulse%1,X=9+K*(v||x?16:11);t.strokeStyle=y.color,t.globalAlpha=(1-K)*(v||x?.55:.25),t.lineWidth=1.3,t.beginPath(),t.arc(u.x,u.y,X,0,Math.PI*2),t.stroke(),t.globalAlpha=1;let te=t.createRadialGradient(u.x,u.y,2,u.x,u.y,17);te.addColorStop(0,y.glow),te.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=te,t.beginPath(),t.arc(u.x,u.y,17,0,Math.PI*2),t.fill(),t.fillStyle="#0b1a2b",t.strokeStyle=y.color,t.lineWidth=x?2.2:1.6,t.beginPath(),t.arc(u.x,u.y,7.5,0,Math.PI*2),t.fill(),t.stroke(),t.fillStyle=v||x?"#ffffff":y.core,t.beginPath(),t.arc(u.x,u.y,2.8,0,Math.PI*2),t.fill();let le=`${y.label} \xB7 ${r.toLocaleString("vi-VN")}`;t.font='700 10.5px "JetBrains Mono", monospace';let _=t.measureText(le).width+16,O=20,N=Math.max(10,u.x-_-14),oe=u.y-O/2;ka(t,N,oe,_,O,4),t.fillStyle=x?"rgba(16, 38, 58, 0.96)":"rgba(8, 20, 34, 0.86)",t.fill(),t.strokeStyle=x?y.color:"rgba(120, 175, 205, 0.28)",t.lineWidth=1,t.stroke(),t.fillStyle=x||v?"#eef8ff":"#9db6c6",t.textAlign="center",t.textBaseline="middle",t.fillText(le,N+_/2,u.y+.5),t.restore()}function A(y,u){t.save();let S=L==="push",l=`M\xC1Y CH\u1EE6 GAME  \xB7  ${S?"LIVE":L==="poll"?"SYNC":"IDLE"}`;t.font='700 11px "JetBrains Mono", monospace';let r=t.measureText(l).width+28,v=23,x=y-r/2,k=u-v/2;ka(t,x,k,r,v,11.5),t.fillStyle="rgba(8, 24, 40, 0.88)",t.fill(),t.strokeStyle=S?"rgba(54, 240, 152, 0.52)":"rgba(82, 220, 253, 0.42)",t.lineWidth=1,t.stroke();let w=S?"#36f098":"#52dcfd";t.fillStyle=w,t.shadowColor=w,t.shadowBlur=6,t.beginPath(),t.arc(x+12,u,3,0,Math.PI*2),t.fill(),t.shadowBlur=0,t.fillStyle="#d9f4ff",t.textAlign="left",t.textBaseline="middle",t.fillText(l,x+20,u+.5),t.restore()}function b(y){if(h)return;if(!a.isConnected){B();return}let u=Math.min(.05,Math.max(.001,(y-m)/1e3));if(m=y,!document.hidden){p+=u;for(let E of P)E.y-=E.vy*u,E.y<-.02&&(E.y=1.02);for(let E of F)E.yOff+=E.speed*u,E.yOff>72&&(E.yOff=0);t.save(),t.scale(n,n);let S=s,g=o,l=Math.round(S*.72),d=Math.round(g*.7),r=(I.socket_connections||0)+(I.online_users||0)+(I.active_matches||0);G(S,g,l,d-40),H(l,d,r);let v=Math.sin(p*2)*2.6,x=l-52,k=d-4+v-64,w=Math.max(126,Math.round(S*.26));$.forEach(E=>{let q={x:w,y:Math.round(g*E.nodeYFrac)},K={x,y:Math.round(k+E.portOffsetY)},X=Math.max(80,K.x-q.x),te={x:q.x+X*.46,y:q.y},le={x:K.x-X*.42,y:K.y};V(E,q,te,le,K,u)}),c(l,d-4,r),A(l,Math.min(g-18,d+46)),t.restore()}i=requestAnimationFrame(b)}i=requestAnimationFrame(b);function B(){h||(h=!0,cancelAnimationFrame(i),M?.disconnect())}return{setMetrics(y){if(y)for(let u of Sa){let S=y[u.key];I[u.key]=S!=null&&Number.isFinite(Number(S))?Math.max(0,Number(S)):0}},setTelemetryState(y){L=y||"paused"},setHighlight(y){f=y||null},destroy:B}}var Wt=Object.freeze([{id:"tapsu",name:"T\u1EADp S\u1EF1",minExp:0,color:"#94a3b8"},{id:"thuonggia",name:"Th\u01B0\u01A1ng Gia",minExp:150,color:"#38bdf8"},{id:"trieuphu",name:"Tri\u1EC7u Ph\xFA",minExp:400,color:"#c084fc"},{id:"typhu",name:"T\u1EF7 Ph\xFA",minExp:900,color:"#ffd700"},{id:"huyenthoai",name:"Huy\u1EC1n Tho\u1EA1i",minExp:1800,color:"#ff667a"}]),Ks=Object.freeze({win:35,draw:18,loss:10});function Jt(a){return Wt.some(e=>e.id===a)?`/assets/ui/rating/ranks/${a}.png`:""}function $a(a,e){let t=e>=2?a?.art_lv2:a?.art_lv1;return/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(t??"")?t:""}function De(a,e,t=!1,s=null){let o=$a(s,e);if(o)return`assets/custom/tarots/${o}/${t?"small":"full"}.png`;let n=Number(a),i=n>=1&&n<=10?"?v=classic-frame-1":n>=11&&n<=16?"?v=centered-art-1":"";return`assets/gameplay/tarot/lv${e>=2?2:1}${t?"/resize":""}/card_${a}.png${i}`}function wa(a,e,t=!0,s=null){let o=$a(s,e);return`tarotL${e>=2?2:1}${t?"s":"l"}_${a}${o?`_${o}`:""}`}var Fn={overview:"T\u1ED5ng quan",matches:"Tr\u1EADn \u0111\u1EA5u",assets:"T\xE0i s\u1EA3n",economy:"Ecoin & VIP",support:"H\u1ED7 tr\u1EE3 & ki\u1EC3m duy\u1EC7t"},ot={all:"T\u1EA5t c\u1EA3",online:"\u0110ang online",playing:"Trong tr\u1EADn",new:"M\u1EDBi trong 7 ng\xE0y",restricted:"B\u1ECB h\u1EA1n ch\u1EBF",inactive:"V\u1EAFng 7 ng\xE0y",top:"Top 20 m\xF9a"},Vn={"":"M\u1ECDi ti\u1EBFn \u0111\u1ED9",character:"\u0110\xE3 ch\u1ECDn nh\xE2n v\u1EADt",match:"\u0110\xE3 ho\xE0n th\xE0nh tr\u1EADn"},qn={solo_2:"Solo 2",solo_3:"Solo 3",solo_4:"Solo 4",team_2v2:"Team 2v2"},Tt={search:"",scope:"all",vip:"",rank:"",sort:"id",day:"",stage:"",page:1};function Ta(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,api:n,setTabHtml:i,openModal:h,closeModal:m,showToast:p}=a,f={...Tt},L=0,I=0,$=null,P="overview",F="cotyphu_player_saved_filters",T=_=>Number(_)||0,M=_=>`/assets/gameplay/avatars/PNG/avatar_${String(T(_)||1).padStart(2,"0")}.png`,G=_=>`<p class="empty-state">${t(_)}</p>`,H=(_,O)=>Object.entries(_).map(([N,oe])=>`<option value="${t(N)}" ${String(O)===N?"selected":""}>${t(oe)}</option>`).join(""),c=_=>s(T(_)),V=_=>qn[_]||_||"B\xE0n c\u1EDD",A=_=>{try{let O=typeof _=="string"?JSON.parse(_):_;return Array.isArray(O)?O:[]}catch{return[]}};async function b(_,O){let N=await n(_,O===void 0?{}:{method:"POST",body:JSON.stringify(O)});if(!N.success)throw new Error(N.message||"Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u.");return N}function B(){try{let _=JSON.parse(localStorage.getItem(F)||"[]");return Array.isArray(_)?_:[]}catch{return[]}}function y(_){Object.assign(f,_,{page:_.page||1}),e("playersFilters").innerHTML=u(),v().catch(O=>p(O.message,"error"))}function u(){let _=B(),O=!!(f.search||f.scope!=="all"||f.vip||f.rank||f.sort!=="id"||f.day||f.stage);return`<div class="players-filter-bar">
      <form class="players-filters" id="playersFilterForm">
        <label class="players-field-search"><span>T\xECm ng\u01B0\u1EDDi ch\u01A1i</span><input id="userSearchInput" name="search" placeholder="UID, t\xEAn ho\u1EB7c username..." value="${t(f.search)}"></label>
        <label><span>Nh\xF3m</span><select id="userStatusSelect" name="scope">${H(ot,f.scope)}</select></label>
        <label><span>VIP</span><select name="vip">${H({"":"M\u1ECDi c\u1EA5p",none:"Ch\u01B0a c\xF3",F:"F",E:"E",D:"D",C:"C",SS:"SS",VIP:"VIP"},f.vip)}</select></label>
        <label><span>H\u1EA1ng m\xF9a</span><select name="rank">${H({"":"M\u1ECDi h\u1EA1ng",...Object.fromEntries(Wt.map(N=>[N.id,N.name]))},f.rank)}</select></label>
        <label><span>S\u1EAFp x\u1EBFp</span><select name="sort">${H({id:"UID t\u0103ng d\u1EA7n",new:"M\u1EDBi nh\u1EA5t",active:"Phi\xEAn g\u1EA7n nh\u1EA5t"},f.sort)}</select></label>
      </form>
      <div class="players-filter-foot">
        <div class="players-filter-btns">
          <button class="btn btn-primary btn-sm" id="userFilterBtn" type="submit" form="playersFilterForm">L\u1ECDc</button>
          <button class="btn btn-ghost btn-sm" type="button" data-player-ui="reset"${O?"":" disabled"}>X\xF3a l\u1ECDc</button>
          ${f.day||f.stage?`<button class="players-chip-clear" type="button" data-player-ui="clear-drill" title="B\u1ECF l\u1ECDc theo bi\u1EC3u \u0111\u1ED3">${t([f.day,f.stage&&Vn[f.stage]].filter(Boolean).join(" \xB7 "))} <span>\xD7</span></button>`:""}
        </div>
        <div class="players-saved">
          <span class="players-saved-lbl">B\u1ED9 l\u1ECDc \u0111\xE3 l\u01B0u</span>
          <select data-player-saved aria-label="B\u1ED9 l\u1ECDc \u0111\xE3 l\u01B0u">${H({"":_.length?"Ch\u1ECDn b\u1ED9 l\u1ECDc\u2026":"Ch\u01B0a c\xF3 b\u1ED9 l\u1ECDc",...Object.fromEntries(_.map((N,oe)=>[String(oe),N.name]))},"")}</select>
          <button class="btn btn-secondary btn-sm" type="button" data-player-ui="save">L\u01B0u b\u1ED9 l\u1ECDc</button>
          ${_.length?'<button class="btn btn-ghost btn-sm" type="button" data-player-ui="manage-saved" title="Qu\u1EA3n l\xFD b\u1ED9 l\u1ECDc \u0111\xE3 l\u01B0u">Qu\u1EA3n l\xFD</button>':""}
        </div>
      </div>
    </div>`}function S(_){if(!_)return"";let O=String(_).toUpperCase();return`<span class="players-vip-pill ${O==="VIP"?"is-vip":O==="SS"?"is-ss":"is-std"}">VIP ${t(_)}</span>`}function g(_){return`<div class="players-badges">${_.room?`<span class="badge badge-admin">Tr\u1EADn #${T(_.room)}</span>`:_.is_online?'<span class="badge badge-online">Online</span>':'<span class="badge badge-offline">Offline</span>'}
      ${_.is_banned_active?'<span class="badge badge-ban">\u0110\xE3 kh\xF3a</span>':""}
      ${_.is_muted_active?'<span class="badge badge-mute">C\u1EA5m chat</span>':""}</div>`}function l(_){let O=T(_.id);return`<details class="players-actions"><summary aria-label="Thao t\xE1c v\u1EDBi ng\u01B0\u1EDDi ch\u01A1i #${O}" title="Thao t\xE1c kh\xE1c">\u22EF</summary><div class="players-actions-menu">
      <button type="button" data-act="edit-user" data-id="${O}">S\u1EEDa h\u1ED3 s\u01A1</button>
      <button type="button" data-player-ui="credit" data-player-id="${O}">B\xF9 Ecoin</button>
      <button type="button" class="${_.is_banned_active?"is-ok":"is-danger"}" data-act="${_.is_banned_active?"unban-user":"ban-user"}" data-id="${O}">${_.is_banned_active?"M\u1EDF kh\xF3a t\xE0i kho\u1EA3n":"Kh\xF3a t\xE0i kho\u1EA3n"}</button>
      <button type="button" class="${_.is_muted_active?"is-ok":"is-warn"}" data-act="${_.is_muted_active?"unmute-user":"mute-user"}" data-id="${O}">${_.is_muted_active?"G\u1EE1 c\u1EA5m chat":"C\u1EA5m chat"}</button>
    </div></details>`}function d(_){let O=T(_.id),N=_.role==="admin"?' <span class="players-role-tag">Admin</span>':"";return`<tr class="${$===O?"players-selected":""}" data-player-row="${O}">
      <td><button class="players-identity" type="button" data-player-ui="profile" data-player-id="${O}">
        <img src="${M(_.active_avatar_id)}" loading="lazy" alt=""><span><strong>${t(_.name||_.username)}${N}</strong>
        <small>#${O} \xB7 @${t(_.username)}</small></span></button></td>
      <td class="players-col-status">${g(_)}<small class="players-subline" title="Phi\xEAn g\u1EA7n nh\u1EA5t">${t(o(_.last_seen))}</small></td>
      <td class="players-col-rank"><span class="players-rank"><img src="${Jt(_.rank.id)}" alt=""><span>${t(_.rank.name)}</span></span><small class="players-subline">${c(_.season_exp)} EXP</small></td>
      <td class="players-col-eco"><strong class="cyan-val">${c(_.ecoin)}</strong>${_.vip_tier?`<div class="players-subline-vip">${S(_.vip_tier)}</div>`:""}</td>
      <td class="players-col-act"><div class="players-row-actions"><button class="btn btn-secondary btn-sm" type="button" data-player-ui="profile" data-player-id="${O}">H\u1ED3 s\u01A1</button>${l(_)}</div></td>
    </tr>`}function r(_,O){_.dataset.rendered!==O&&(_.innerHTML=O,_.dataset.rendered=O)}async function v(){let _=e("playerOps");if(!_){$=null,i(`<div id="playerOps" class="players-workspace">
        <section class="panel players-directory">
          <header class="players-head">
            <div class="players-title-wrap">
              <h2>Qu\u1EA3n l\xFD ng\u01B0\u1EDDi ch\u01A1i</h2>
              <span class="players-head-hint">Tra c\u1EE9u, ki\u1EC3m duy\u1EC7t &amp; c\u1EA5p qu\xE0 theo nh\xF3m</span>
            </div>
            <div class="players-head-btns">
              <button class="btn btn-secondary btn-sm" type="button" data-player-ui="analytics">Ho\u1EA1t \u0111\u1ED9ng</button>
              <button class="btn btn-primary btn-sm" type="button" data-player-ui="rewards">G\u1EEDi qu\xE0 theo nh\xF3m</button>
            </div>
          </header>
          <div class="players-metrics" data-player-metrics></div>
          <div id="playersFilters">${u()}</div>
          <div class="players-list-meta">
            <p class="players-list-status muted" data-player-count role="status"></p>
            <span class="players-table-hint muted">B\u1EA5m v\xE0o m\u1ED9t d\xF2ng \u0111\u1EC3 m\u1EDF h\u1ED3 s\u01A1 nhanh</span>
          </div>
          <div class="table-wrap players-table-wrap"><table>
            <thead><tr><th>Ng\u01B0\u1EDDi ch\u01A1i</th><th>Tr\u1EA1ng th\xE1i</th><th>H\u1EA1ng m\xF9a</th><th>Ecoin / VIP</th><th class="players-th-act">Thao t\xE1c</th></tr></thead>
            <tbody data-player-rows></tbody></table></div>
          <nav class="players-pages" data-player-pages aria-label="Trang ng\u01B0\u1EDDi ch\u01A1i"></nav>
        </section>
        <aside class="panel players-drawer" aria-label="H\u1ED3 s\u01A1 ng\u01B0\u1EDDi ch\u01A1i" hidden></aside>
        </div>`),_=e("playerOps"),_.addEventListener("click",D);let ae=Q=>{if(!_.isConnected){document.removeEventListener("click",ae);return}Q.target.closest(".players-actions")||_.querySelectorAll(".players-actions[open]").forEach(ee=>{ee.open=!1})};document.addEventListener("click",ae),_.addEventListener("submit",Q=>{Q.target.id==="playersFilterForm"&&(Q.preventDefault(),y(Object.fromEntries(new FormData(Q.target))))}),_.addEventListener("change",Q=>{Q.target.matches("[data-player-saved]")?Q.target.value!==""&&y(B()[Number(Q.target.value)]?.query||{}):Q.target.matches("#playersFilterForm select")&&y(Object.fromEntries(new FormData(Q.target.form)))})}let O=++L,N=await b(`/players?${new URLSearchParams(f)}`);if(O!==L||!_.isConnected||a.state.currentTab!=="users")return;a.state.cacheUsers=N.users;let oe=e("playerOps").querySelector("[data-player-count]");oe.textContent=`${c(N.total)} t\xE0i kho\u1EA3n ph\xF9 h\u1EE3p \xB7 ${N.season}`,r(_.querySelector("[data-player-metrics]"),[["all","T\u1ED5ng t\xE0i kho\u1EA3n",N.totals.total,"cyan"],["online","\u0110ang online",N.totals.online_count,"green"],["playing","Trong tr\u1EADn",N.totals.playing_count,"blue"],["new","M\u1EDBi trong 7 ng\xE0y",N.totals.new_count,"violet"],["restricted","\u0110ang b\u1ECB h\u1EA1n ch\u1EBF",N.totals.restricted_count,"amber"]].map(([ae,Q,ee,se])=>`<button class="players-metric ${se}" data-player-ui="scope" data-scope="${ae}" aria-pressed="${f.scope===ae}">
      <strong>${c(ee)}</strong><span>${t(Q)}</span></button>`).join(""));let J=_.querySelector("[data-player-rows]");!J.querySelector("details[open]")&&!J.contains(document.activeElement)&&r(J,N.users.length?N.users.map(d).join(""):`<tr><td colspan="5">${G("Kh\xF4ng c\xF3 t\xE0i kho\u1EA3n ph\xF9 h\u1EE3p.")}</td></tr>`),f.page=N.page;let ie=Math.max(1,Math.ceil(N.total/N.page_size));r(_.querySelector("[data-player-pages]"),`<span class="players-page-info muted">Trang <strong>${N.page}</strong> / ${ie}</span>
      <div class="players-page-btns">
        <button class="btn btn-secondary btn-sm" type="button" data-player-ui="page" data-page="${N.page-1}" ${N.page<=1?"disabled":""}>\u2190 Tr\u01B0\u1EDBc</button>
        <button class="btn btn-secondary btn-sm" type="button" data-player-ui="page" data-page="${N.page+1}" ${N.page>=ie?"disabled":""}>Sau \u2192</button>
      </div>`),$&&P==="overview"&&E(!1)}function x(_,O,N){return _.length?`<div class="players-activity">${_.map(O).join("")}</div>`:G(N)}function k(_,O){return`<div><dt>${t(_)}</dt><dd>${t(O??"\u2014")}</dd></div>`}function w(_){let O=_.user;if(P==="matches")return x(_.matches,N=>{let oe=A(N.winner_team_ids).map(Number);!oe.length&&T(N.winner_id)&&oe.push(T(N.winner_id));let J=oe.includes($),ie=oe.length?J?"Th\u1EAFng":"Thua":"H\xF2a / ch\u01B0a c\xF3 ng\u01B0\u1EDDi th\u1EAFng",ae=N.player_outcome;return`<details class="players-item"><summary><strong>#${T(N.id)} \xB7 ${t(V(N.match_mode))}</strong>
        <span class="badge ${J?"badge-online":"badge-offline"}">${ie}</span><small>${t(o(N.played_at))}</small></summary>
        <dl>${k("Ph\xF2ng",`#${N.room_id}`)}${k("M\u1EE9c c\u01B0\u1EE3c",`${c(N.bet_ecoin)} Ecoin`)}
        ${k("Th\u01B0\u1EDFng ghi theo v\xE1n",`${c(N.win_amount)} Ecoin`)}${k("Ng\u01B0\u1EDDi th\u1EAFng",N.winner_name||"\u2014")}
        ${k("UID tham gia",A(N.all_player_ids).join(", "))}
        ${ae?`${k("EXP nh\u1EADn",ae.exp??"\u2014")}${k("EXP m\xF9a",ae.season_exp??"\u2014")}
          ${k("Ecoin quy\u1EBFt to\xE1n",ae.ecoin==null?"\u2014":`${ae.ecoin>0?"+":""}${c(ae.ecoin)}`)}
          ${ae.surrendered?k("Tr\u1EA1ng th\xE1i","\u0110\xE3 \u0111\u1EA7u h\xE0ng"):""}`:""}</dl></details>`},"Ch\u01B0a c\xF3 tr\u1EADn \u0111\u1EA5u \u0111\u01B0\u1EE3c ghi nh\u1EADn.");if(P==="assets"){let N=_.backgrounds.find(Q=>Q.background_id===_.equipped.bg),oe=Q=>/^(\/)?assets\/[\w./ -]+$/i.test(Q||"")&&!Q.includes("..")?`/${t(Q.replace(/^\//,""))}`:"",J=String(_.active?.characterName||"").replace(/ /g,"_"),ie=T(_.active?.active_skin_number)||1,ae=/^\w+$/.test(J)?`/assets/characters/${J}/${J}_${ie}/PNG/PNG%20Sequences/Idle/0_${J}_Idle_000.png`:"";return`<div class="players-preview">${oe(N?.image_path)?`<img class="players-preview-bg" alt="" src="${oe(N.image_path)}">`:""}
        ${ae?`<img class="players-preview-hero" alt="" src="${ae}">`:""}<strong>${t(_.active?.characterName||"Ch\u01B0a ch\u1ECDn nh\xE2n v\u1EADt")}</strong></div>
        <h3>Tarot \u0111ang d\xF9ng</h3><div class="players-tarots">${_.tarots.map(Q=>{let ee=T(_.levels?.[Q.id])>=2?2:1;return`<figure><img src="/${t(De(T(Q.id),ee,!0,Q))}" alt=""><figcaption>${t(Q.name)} \xB7 LV${ee}</figcaption></figure>`}).join("")||G("Ch\u01B0a trang b\u1ECB Tarot.")}</div>
        <dl>${k("Nh\xE2n v\u1EADt s\u1EDF h\u1EEFu",_.characters.map(Q=>Q.name).join(", ")||"\u2014")}
        ${k("Trang ph\u1EE5c / avatar / c\xE1nh",`${_.skins.length} / ${_.avatars.length} / ${_.wings.length}`)}
        ${k("Ph\xF4ng n\u1EC1n",_.backgrounds.map(Q=>Q.name).join(", ")||"\u2014")}
        ${k("B\xF9a \u0111ang c\xF3",_.buffs.buffs.filter(Q=>Q.charges).map(Q=>`${Q.name||Q.label||Q.key} \xD7${Q.charges}`).join(", ")||"\u2014")}
        ${k("Huy hi\u1EC7u m\xF9a",_.locker.cosmetics.map(Q=>`#${Q.rank_position} ${Q.name} \xB7 ${Q.season_name}`).join(", ")||"\u2014")}</dl>`}return P==="economy"?`<dl>${k("S\u1ED1 d\u01B0",`${c(O.ecoin)} Ecoin`)}${k("C\u1EA5p VIP",O.vip_tier||"Ch\u01B0a c\xF3")}
      ${k("T\xEDch n\u1EA1p",`${c(O.total_topup_vnd)} \u0111`)}</dl><button class="btn btn-primary btn-sm" type="button" data-player-ui="credit" data-player-id="${$}">+ B\xF9 Ecoin c\xF3 nh\u1EADt k\xFD</button>
      <h3>\u0110\u01A1n n\u1EA1p g\u1EA7n \u0111\xE2y</h3>${x(_.payments,N=>`<article class="players-item"><strong>#${t(N.order_code)} \xB7 ${t(N.status)}</strong>
      <span>${c(N.paid_amount_vnd??N.amount_vnd)} \u0111 \xB7 ${c(N.ecoin_amount)} Ecoin</span><small>${t(o(N.paid_at||N.created_at))}${N.exception_reason?` \xB7 ${t(N.exception_reason)}`:""}</small></article>`,"Ch\u01B0a c\xF3 \u0111\u01A1n n\u1EA1p.")}
      <h3>Nh\u1EADt k\xFD qu\xE0 v\xE0 b\xF9 Ecoin</h3>${x(_.ledger,N=>`<article class="players-item"><strong>${t(N.title)} \xB7 +${c(N.amount)}</strong>
      <span>${c(N.balance_before)} \u2192 ${c(N.balance_after)} Ecoin</span><small>Admin #${T(N.admin_id)} \xB7 ${t(o(N.sent_at))}</small></article>`,"Ch\u01B0a c\xF3 b\u1EA3n ghi t\u1EEB c\xF4ng c\u1EE5 n\xE0y.")}`:P==="support"?`<dl>${k("Kh\xF3a t\xE0i kho\u1EA3n",O.is_banned&&(!O.banned_until||new Date(O.banned_until)>new Date)?`${O.ban_reason||"\u0110\xE3 kh\xF3a"} \xB7 ${O.banned_until?o(O.banned_until):"V\u0129nh vi\u1EC5n"}`:"Kh\xF4ng c\xF3 hi\u1EC7u l\u1EF1c")}
      ${k("C\u1EA5m chat",O.muted_until&&new Date(O.muted_until)>new Date?`${O.mute_reason||"\u0110ang b\u1ECB c\u1EA5m"} \xB7 ${o(O.muted_until)}`:"Kh\xF4ng c\xF3 hi\u1EC7u l\u1EF1c")}</dl>
      <h3>Ticket h\u1ED7 tr\u1EE3</h3>${x(_.tickets,N=>`<article class="players-item"><strong>${t(N.ticket_code)} \xB7 ${t(N.subject)}</strong>
        <small>${t(N.status)} \xB7 ${t(o(N.created_at))}</small><button class="btn btn-secondary btn-sm" type="button" data-player-ui="ticket" data-player-id="${T(N.id)}">M\u1EDF ticket</button></article>`,"Ch\u01B0a c\xF3 ticket.")}
      <h3>Nh\u1EADt k\xFD qu\u1EA3n tr\u1ECB</h3>${x(_.audit,N=>`<article class="players-item"><strong>${t(N.action)}</strong><small>${t(N.operator||`Admin #${N.admin_id}`)} \xB7 ${t(o(N.created_at))}</small></article>`,"Ch\u01B0a c\xF3 thao t\xE1c \u0111\u01B0\u1EE3c ghi nh\u1EADn.")}`:`<dl>${k("Ho\u1EA1t \u0111\u1ED9ng",_.room?`Trong tr\u1EADn #${_.room.id}`:_.is_online?"Online":"Offline")}
      ${k("Phi\xEAn g\u1EA7n nh\u1EA5t",o(O.last_seen))}${k("Ng\xE0y tham gia",o(O.created_at))}${k("Email",O.email||"\u2014")}</dl>
      <h3>${t(_.season.season.name)}</h3><div class="players-season"><img src="${Jt(_.season.progress.tier.id)}" alt="">
      <div><strong>${t(_.season.progress.tier.name)} \xB7 ${c(_.season.progress.exp)} EXP</strong>
      <progress max="100" value="${T(_.season.progress.percent)}"></progress><small>${_.season.progress.next?`C\xF2n ${c(_.season.progress.remaining)} EXP l\xEAn ${t(_.season.progress.next.name)}`:"\u0110\xE3 \u0111\u1EA1t c\u1EA5p cao nh\u1EA5t"}</small></div></div>
      ${_.room?`<details class="players-item"><summary>Xem ph\xF2ng #${T(_.room.id)}</summary><p>${t(V(_.room.mode))} \xB7 L\u01B0\u1EE3t ${T(_.room.turn)}</p><p>${_.room.players.map(N=>t(N.name)+(N.bot?" [Bot]":"")).join(" \xB7 ")}</p></details>`:""}`}async function E(_=!0){let O=e("playerOps")?.querySelector(".players-drawer");if(!O||!$)return;let N=++I,oe=O.querySelector("[data-player-detail]");_&&r(oe,G("\u0110ang t\u1EA3i h\u1ED3 s\u01A1\u2026"));try{let J=await b(`/players/${$}?tab=${P}`);N===I&&O.isConnected&&(_||!oe.querySelector("details[open]"))&&r(oe,w(J))}catch(J){N===I&&O.isConnected&&r(oe,G(J.message))}}function q(_){let O=a.state.cacheUsers.find(J=>T(J.id)===_);if(!O)return;$=_,P="overview";let N=e("playerOps");N.querySelectorAll("[data-player-row]").forEach(J=>J.classList.toggle("players-selected",T(J.dataset.playerRow)===_));let oe=N.querySelector(".players-drawer");oe.hidden=!1,oe.innerHTML=`<header class="players-profile-head">
        <img src="${M(O.active_avatar_id)}" alt="">
        <div class="players-profile-id">
          <h2>${t(O.name||O.username)}${O.role==="admin"?' <span class="players-role-tag">Admin</span>':""}</h2>
          <small>#${_} \xB7 @${t(O.username)}</small>
        </div>
        <button class="players-close-btn" type="button" aria-label="\u0110\xF3ng h\u1ED3 s\u01A1" title="\u0110\xF3ng h\u1ED3 s\u01A1" data-player-ui="close">\xD7</button>
      </header>
      <div class="players-quick-actions" aria-label="Thao t\xE1c nhanh">
        <button class="btn btn-secondary btn-sm" type="button" data-act="edit-user" data-id="${_}">S\u1EEDa h\u1ED3 s\u01A1</button>
        <button class="btn btn-success btn-sm" type="button" data-player-ui="credit" data-player-id="${_}">B\xF9 Ecoin</button>
        <button class="btn ${O.is_banned_active?"btn-success":"btn-danger"} btn-sm" type="button" data-act="${O.is_banned_active?"unban-user":"ban-user"}" data-id="${_}">${O.is_banned_active?"M\u1EDF kh\xF3a":"Kh\xF3a"}</button>
        <button class="btn ${O.is_muted_active?"btn-success":"btn-warning"} btn-sm" type="button" data-act="${O.is_muted_active?"unmute-user":"mute-user"}" data-id="${_}">${O.is_muted_active?"G\u1EE1 chat":"C\u1EA5m chat"}</button>
      </div>
      <nav class="players-profile-tabs" aria-label="N\u1ED9i dung h\u1ED3 s\u01A1">${Object.entries(Fn).map(([J,ie])=>`<button class="players-tab-btn" type="button" data-player-ui="tab" data-tab-key="${J}" aria-pressed="${J===P}">${t(ie)}</button>`).join("")}</nav>
      <div class="players-profile-content" data-player-detail></div>`,oe.querySelector('[data-player-ui="close"]').focus({preventScroll:!0}),E()}function K(){let _={...f,...Object.fromEntries(new FormData(e("playersFilterForm"))),page:1};h("L\u01B0u b\u1ED9 l\u1ECDc ng\u01B0\u1EDDi ch\u01A1i",`<form id="savePlayerFilter"><div class="field"><label for="savedFilterName">T\xEAn b\u1ED9 l\u1ECDc</label>
      <input id="savedFilterName" name="name" maxlength="40" required></div><button class="btn btn-primary">L\u01B0u</button></form>`),e("savePlayerFilter").onsubmit=O=>{O.preventDefault();let N=e("savedFilterName").value.trim();if(!N)return;let oe=B().filter(J=>J.name!==N);try{localStorage.setItem(F,JSON.stringify([...oe.slice(-14),{name:N,query:_}]))}catch{p("Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c b\u1ED9 l\u1ECDc tr\xEAn tr\xECnh duy\u1EC7t n\xE0y.","error");return}m(),y(_)}}async function X(){h("Ho\u1EA1t \u0111\u1ED9ng ng\u01B0\u1EDDi ch\u01A1i",G("\u0110ang t\u1ED5ng h\u1EE3p\u2026"),{wide:!0});let _=e("modalBody"),O=_.firstElementChild;try{let N=await b("/players/analytics");if(!O.isConnected)return;let oe=(re,de,ge="")=>{let ce=Math.max(1,...re.map(me=>T(me.total)));return re.length?`<div class="players-chart">${re.map(me=>`<${de?"button type=button":"div"} class="players-bar" ${de?`data-chart-value="${t(me.key)}"`:""}>
          <span>${t(me.label)}</span><progress max="${ge==="%"?100:ce}" value="${T(me.total)}"></progress><b>${c(me.total)}${ge}</b></${de?"button":"div"}>`).join("")}</div>`:G("Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u.")},J=[["","\u0110\u0103ng k\xFD",N.funnel.registered],["character","\u0110\xE3 ch\u1ECDn nh\xE2n v\u1EADt",N.funnel.character_count],["match","\u0110\xE3 ho\xE0n th\xE0nh tr\u1EADn \u0111\u1EA7u",N.funnel.match_count]],ie=Math.max(1,...N.online.map(re=>T(re.total))),ae=T(N.online[0]?.bucket),Q=Math.max(15,T(N.online.at(-1)?.bucket)-ae),ee=N.online.map(re=>({x:14+(T(re.bucket)-ae)*292/Q,y:100-T(re.total)*80/ie,...re})),se=ee.length?`<svg class="players-online-chart" viewBox="0 0 320 112" role="img" aria-label="S\u1ED1 ng\u01B0\u1EDDi online cao nh\u1EA5t trong m\u1ED7i kho\u1EA3ng 15 ph\xFAt">
        <path d="M14 20H306M14 60H306M14 100H306" fill="none" stroke="#2b4551"/>
        ${ee.map((re,de)=>de>0&&T(re.bucket)-T(ee[de-1].bucket)===15?`<line x1="${ee[de-1].x}" y1="${ee[de-1].y}" x2="${re.x}" y2="${re.y}" stroke="#00d8ff" stroke-width="2"/>`:"").join("")}
        ${ee.map(re=>`<circle cx="${re.x}" cy="${re.y}" r="3" fill="#00d8ff"><title>${t(o(T(re.bucket)*6e4))} \xB7 ${c(re.total)} online</title></circle>`).join("")}</svg>
        <small>\u0110\u1EC9nh ${c(Math.max(...N.online.map(re=>T(re.total))))} ng\u01B0\u1EDDi \xB7 m\u1EABu 15 ph\xFAt</small>`:G("Ch\u01B0a c\xF3 m\u1EABu. M\xE1y ch\u1EE7 ghi nh\u1EADn t\u1EEB khi ch\u1EA1y b\u1EA3n m\u1EDBi.");_.innerHTML=`<div class="players-charts"><section><h3>Ng\u01B0\u1EDDi ch\u01A1i online \xB7 24 gi\u1EDD</h3>${se}</section>
        <section><h3>\u0110\u0103ng k\xFD theo ng\xE0y \xB7 14 ng\xE0y</h3><div id="playerSignupChart">${oe(N.registrations.map(re=>({label:re.day,key:re.day,total:re.total})),!0)}</div></section>
        <section><h3>Ti\u1EBFn \u0111\u1ED9 nh\xF3m m\u1EDBi \xB7 7 ng\xE0y</h3><div id="playerFunnel">${oe(J.map(([re,de,ge])=>({key:re,label:de,total:ge})),!0)}</div></section>
        <section><h3>V\xE1n \u0111\xE3 ghi nh\u1EADn \xB7 7 ng\xE0y</h3>${oe(N.modes.map(re=>({label:V(re.match_mode),total:re.total})))}</section>
        <section><h3>V\xE1n c\xF3 ng\u01B0\u1EDDi \u0111\u1EA7u h\xE0ng theo ch\u1EBF \u0111\u1ED9</h3>${N.surrenders.length?oe(N.surrenders.map(re=>({label:`${V(re.match_mode)} (${re.total}/${re.tracked})`,total:Math.round(100*re.total/re.tracked)})),!1,"%"):G("T\xEDnh t\u1EEB c\xE1c v\xE1n c\xF3 d\u1EEF li\u1EC7u sau c\u1EADp nh\u1EADt.")}</section></div>`,e("playerSignupChart").onclick=re=>{let de=re.target.closest("[data-chart-value]");de&&(m(),y({...Tt,day:de.dataset.chartValue}))},e("playerFunnel").onclick=re=>{let de=re.target.closest("[data-chart-value]");de&&(m(),y({...Tt,scope:"new",stage:de.dataset.chartValue}))}}catch(N){O.isConnected&&(_.innerHTML=G(N.message))}}async function te(_=0){let O=a.state.cacheUsers.find(ie=>T(ie.id)===_);h(_?`B\xF9 Ecoin \xB7 #${_} ${O?.name||""}`:"G\u1EEDi qu\xE0 theo nh\xF3m",`<form id="playerRewardForm">
      ${_?"":`<div class="field"><label for="rewardScope">Nh\xF3m ng\u01B0\u1EDDi nh\u1EADn</label><select id="rewardScope" name="scope">${H({new:ot.new,inactive:ot.inactive,top:ot.top},"new")}</select><small class="muted">T\u1ED1i \u0111a 500 t\xE0i kho\u1EA3n ng\u01B0\u1EDDi ch\u01A1i \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n m\u1ED7i \u0111\u1EE3t.</small></div>`}
      <div class="field"><label for="rewardTitle">Ti\xEAu \u0111\u1EC1 th\u01B0</label><input id="rewardTitle" name="title" maxlength="100" required></div>
      <div class="field"><label for="rewardMessage">${_?"L\xFD do b\xF9 Ecoin":"L\u1EDDi nh\u1EAFn"}</label><textarea id="rewardMessage" name="message" maxlength="500" required></textarea></div>
      <div class="field"><label for="rewardAmount">Ecoin m\u1ED7i ng\u01B0\u1EDDi</label><input id="rewardAmount" name="amount" type="number" min="1" max="1000000" required></div>
      <button class="btn btn-primary">Xem tr\u01B0\u1EDBc</button></form><div id="playerRewardPreview" aria-live="polite"></div>
      ${_?"":'<h3>L\u1ECBch s\u1EED g\u1EEDi</h3><div id="playerRewardHistory"></div>'}`,{wide:!0});let N=e("playerRewardForm"),oe=e("playerRewardPreview");N.oninput=()=>{oe.innerHTML=""},N.onsubmit=async ie=>{ie.preventDefault();let ae=Object.fromEntries(new FormData(N));_&&Object.assign(ae,{scope:"single",user_id:_});let Q=N.querySelector("button");Q.disabled=!0,oe.innerHTML=G("\u0110ang ch\u1ED1t danh s\xE1ch xem tr\u01B0\u1EDBc\u2026");try{let ee=await b("/players/rewards/preview",ae);if(!N.isConnected||[...new FormData(N)].some(([se,re])=>ae[se]!==re))return;oe.innerHTML=`<div class="players-reward-preview"><h3>${t(ee.title)}</h3><p>${t(ee.message)}</p>
          <strong>${c(ee.count)} ng\u01B0\u1EDDi \xB7 ${c(ee.amount)} Ecoin/ng\u01B0\u1EDDi \xB7 T\u1ED5ng ${c(ee.total)} Ecoin</strong>
          <p>${ee.sample.map(se=>`#${T(se.id)} ${t(se.name||"")}`).join(" \xB7 ")}${ee.count>ee.sample.length?" \u2026":""}</p>
          ${_?`<p>S\u1ED1 d\u01B0 ${c(ee.sample[0].ecoin)} \u2192 ${c(ee.balance_after)} Ecoin</p>`:""}
          <button type="button" class="btn btn-primary" id="playerRewardSend">X\xE1c nh\u1EADn g\u1EEDi</button></div>`,e("playerRewardSend").onclick=async({currentTarget:se})=>{se.disabled=!0;try{let re=await b(`/players/rewards/${encodeURIComponent(ee.id)}/send`,{});p(`\u0110\xE3 ghi nh\u1EADn qu\xE0 cho ${c(re.count)} ng\u01B0\u1EDDi ch\u01A1i.`),N.isConnected&&m(),a.state.currentTab==="users"&&e("playerOps")&&(v().catch(de=>p(de.message,"error")),$&&P==="economy"&&E())}catch(re){p(re.message,"error"),se.disabled=!1}}}catch(ee){N.isConnected&&(oe.innerHTML=G(ee.message))}finally{Q.disabled=!1}};let J=e("playerRewardHistory");if(J)try{let ie=await b("/players/rewards");J.isConnected&&(J.innerHTML=x(ie.history,ae=>`<details class="players-item" data-reward-batch="${t(ae.id)}">
        <summary><strong>${t(ae.title)}</strong><small>${c(ae.recipients)} ng\u01B0\u1EDDi \xB7 ${c(ae.amount)} Ecoin/ng\u01B0\u1EDDi \xB7 ${t(o(ae.sent_at))} \xB7 Admin #${T(ae.admin_id)}</small></summary><div data-reward-recipients></div></details>`,"Ch\u01B0a c\xF3 \u0111\u1EE3t g\u1EEDi.")),J.querySelectorAll("[data-reward-batch]").forEach(ae=>ae.addEventListener("toggle",async()=>{if(!ae.open||ae.dataset.loaded)return;let Q=ae.querySelector("[data-reward-recipients]");ae.dataset.loaded="pending",Q.innerHTML=G("\u0110ang t\u1EA3i ng\u01B0\u1EDDi nh\u1EADn\u2026");try{let ee=await b(`/players/rewards/${encodeURIComponent(ae.dataset.rewardBatch)}`);Q.innerHTML=x(ee.recipients,se=>`<div class="players-item"><strong>#${T(se.user_id)} ${t(se.name||se.username||"")}</strong>
            <small>${c(se.balance_before)} \u2192 ${c(se.balance_after)} Ecoin \xB7 ${se.read_at?`\u0110\xE3 \u0111\u1ECDc ${t(o(se.read_at))}`:"Ch\u01B0a \u0111\u1ECDc"}</small></div>`,"Kh\xF4ng c\xF3 ng\u01B0\u1EDDi nh\u1EADn."),ae.dataset.loaded="yes"}catch(ee){delete ae.dataset.loaded,Q.innerHTML=G(ee.message)}}))}catch(ie){J.isConnected&&(J.innerHTML=G(ie.message))}}function le(){let _=B();_.length&&(h("Qu\u1EA3n l\xFD b\u1ED9 l\u1ECDc \u0111\xE3 l\u01B0u",`<div class="players-activity" id="savedFiltersList">${_.map((O,N)=>`
      <div class="players-item players-saved-row">
        <div><strong>${t(O.name)}</strong><small>${t([O.query?.search,ot[O.query?.scope]||"T\u1EA5t c\u1EA3",O.query?.vip&&`VIP ${O.query.vip}`,O.query?.rank].filter(Boolean).join(" \xB7 "))}</small></div>
        <button class="btn btn-danger btn-sm" type="button" data-del-filter="${N}">X\xF3a</button>
      </div>`).join("")}</div>`),e("savedFiltersList").onclick=O=>{let N=O.target.closest("[data-del-filter]");if(!N)return;let oe=Number(N.dataset.delFilter),J=B().filter((ie,ae)=>ae!==oe);try{localStorage.setItem(F,JSON.stringify(J))}catch{}m(),e("playersFilters").innerHTML=u(),p("\u0110\xE3 x\xF3a b\u1ED9 l\u1ECDc \u0111\xE3 l\u01B0u.")})}function D(_){let O=_.target.closest("[data-player-ui]");if(!O){if(_.target.closest(".players-actions button")){_.target.closest("details").open=!1;return}if(!_.target.closest(".players-actions")&&!_.target.closest("button, a, summary")){let oe=_.target.closest("[data-player-row]");oe&&q(T(oe.dataset.playerRow))}return}let N=T(O.dataset.playerId);switch(O.dataset.playerUi){case"profile":q(N);break;case"close":$=null,I++,O.closest(".players-drawer").hidden=!0,e("playerOps").querySelector(".players-selected")?.classList.remove("players-selected");break;case"tab":P=O.dataset.tabKey,O.parentElement.querySelectorAll("button").forEach(oe=>oe.setAttribute("aria-pressed",oe===O)),E();break;case"scope":y({scope:O.dataset.scope,day:"",stage:""});break;case"page":y({page:T(O.dataset.page)});break;case"reset":y(Tt);break;case"clear-drill":y({day:"",stage:""});break;case"save":K();break;case"manage-saved":le();break;case"analytics":X();break;case"rewards":te();break;case"credit":O.closest("details")?.removeAttribute("open"),te(N);break;case"ticket":a.openSupportTicketModal(N).catch(oe=>p(oe.message,"error"));break}}return v}function Ca(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,showToast:n,api:i,openModal:h,closeModal:m,setTabHtml:p}=a,f=(...k)=>a.loadTab(...k),L=(...k)=>a.renderAuditTableHtml(...k),I=(...k)=>a.fmtVnd(...k),$=0,P=null,F=null,T=null,M=[{key:"socket_connections",channel:"CH-01 \xB7 SOCKET",unit:"CONN",scaleRef:20,title:"K\u1EBFt n\u1ED1i Socket.IO",desc:"Phi\xEAn WebSocket \u0111ang m\u1EDF",color:"red",svgIcon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/><path d="M2 8.82a15 15 0 0 1 20 0" opacity="0.45"/></svg>'},{key:"online_users",channel:"CH-02 \xB7 PRESENCE",unit:"USERS",scaleRef:16,title:"Ng\u01B0\u1EDDi ch\u01A1i online",desc:"T\xE0i kho\u1EA3n \u0111ang k\u1EBFt n\u1ED1i",color:"cyan",tab:"users",svgIcon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 19.2a6 6 0 0 1 12 0"/><path d="M16.5 6.8a3.2 3.2 0 0 1 0 5.4" opacity="0.7"/><path d="M19.5 18.8a4.6 4.6 0 0 0-2.6-4.2" opacity="0.7"/></svg>'},{key:"active_matches",channel:"CH-03 \xB7 MATCH",unit:"ROOMS",scaleRef:8,title:"V\xE1n b\xE0n c\u1EDD \u0111ang ch\u1EA1y",desc:"B\xE0n c\u1EDD \u0111ang x\u1EED l\xFD th\u1EDDi gian th\u1EF1c",color:"gold",tab:"rooms",svgIcon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 20.5 7.7 12 12.4 3.5 7.7 12 3"/><polyline points="3.5 12.2 12 16.9 20.5 12.2" opacity="0.75"/><polyline points="3.5 16.4 12 21.1 20.5 16.4" opacity="0.45"/></svg>'}],G=18,H=Object.fromEntries(M.map(k=>[k.key,[]])),c=Object.fromEntries(M.map(k=>[k.key,0]));function V(k){let D=Math.max(1,...k),_=k.map((J,ie)=>{let ae=4+(k.length>1?ie/(k.length-1)*172:172),Q=J<=0?19:19-Math.max(.14,J/D)*16;return[Number(ae.toFixed(1)),Number(Q.toFixed(1))]}),O=`M ${_[0][0]} ${_[0][1]}`;for(let J=1;J<_.length;J++){let[ie,ae]=_[J-1],[Q,ee]=_[J],se=Number(((ie+Q)/2).toFixed(1));O+=` C ${se} ${ae}, ${se} ${ee}, ${Q} ${ee}`}let N=_[_.length-1],oe=`${O} L ${N[0]} 19 L ${_[0][0]} 19 Z`;return{lineD:O,areaD:oe,tipX:N[0],tipY:N[1]}}function A(k){let w=q=>s(k[q]);return[["users","","T\xE0i kho\u1EA3n",w("total_users"),`${w("total_admins")} qu\u1EA3n tr\u1ECB vi\xEAn`],["rooms","","V\xE1n \u0111\xE3 l\u01B0u",w("total_matches"),`${w("active_bots")} l\u01B0\u1EE3t bot ti\u1EBFp qu\u1EA3n \u0111ang ch\u1EA1y`],["payments","","Doanh thu n\u1EA1p ti\u1EC1n",I(k.total_revenue_vnd||0),`H\xF4m nay ${I(k.today_revenue_vnd||0)} \xB7 ${w("paid_orders")} \u0111\u01A1n \u0111\xE3 thanh to\xE1n`],["security","","Ki\u1EC3m duy\u1EC7t t\xE0i kho\u1EA3n",`${w("banned_users")} kh\xF3a \xB7 ${w("muted_users")} c\u1EA5m chat`,"Qu\u1EA3n l\xFD ban / mute"],["characters","","Nh\xE2n v\u1EADt v\xE0 trang ph\u1EE5c",`${w("total_characters")} / ${w("total_skins")}`,"Danh m\u1EE5c c\u1EEDa h\xE0ng"],["sprites","maps","B\u1EA3n \u0111\u1ED3 v\xE0 s\u1EA3nh",`${w("total_maps")} / ${w("total_lobbies")}`,`${w("total_scenes")} giao di\u1EC7n BXH v\xE0 Ph\xF2ng nghi\xEAn c\u1EE9u`],["sprites","","Avatar v\xE0 bi\u1EC3u c\u1EA3m",`${w("total_avatars")} / ${w("total_emojis")}`,"Kho h\xECnh \u1EA3nh"],["tarots","","Th\u1EBB b\xE0i v\xE0 c\xE2u h\u1ECFi",`${w("total_tarots")} / ${w("total_questions")}`,"Tarot v\xE0 Quiz"],["sprites","audio","\xC2m thanh v\xE0 NPC",`${s(k.total_audio_tracks??19)} / ${w("total_npcs")}`,`${w("custom_audio_tracks")} \xE2m thanh t\xF9y ch\u1EC9nh`]].map(([q,K,X,te,le])=>`
    <button type="button" class="ops-stat" data-jump-tab="${q}" data-jump-sub="${K}">
      <span>${X}</span><strong>${te}</strong><small>${le}</small>
    </button>
  `).join("")}function b(k,w){for(let E of M){let q=w[E.key],K=q!=null&&Number.isFinite(Number(q)),X=K?Math.max(0,Number(q)):0,te=k.querySelector(`[data-metric="${E.key}"]`);if(!te)continue;let le=H[E.key];if(le.length===0){for(let ce=0;ce<G-1;ce++)le.push(0);le.push(X)}else le.push(X),le.length>G&&le.shift();X>c[E.key]&&(c[E.key]=X);let D=c[E.key];te.classList.toggle("is-active",X>0);let _=te.querySelector(".ops-metric-val"),O=K?s(X):"\u2014";_&&_.textContent!==O&&(_.textContent=O,_.classList.remove("is-bump"),_.offsetWidth,_.classList.add("is-bump"));let N=te.querySelector(".ops-metric-sub");N&&(N.textContent=K?E.desc:"Ch\u1EDD s\u1ED1 li\u1EC7u t\u1EEB m\xE1y ch\u1EE7");let oe=te.querySelector(".ops-metric-pill");oe&&(oe.textContent=X>0?"HO\u1EA0T \u0110\u1ED8NG":"CH\u1EDC T\u1EA2I");let J=te.querySelector(".ops-metric-peak");J&&(J.textContent=D>0?`\u0110\u1EC8NH ${s(D)}`:"STANDBY");let{lineD:ie,areaD:ae,tipX:Q,tipY:ee}=V(le),se=te.querySelector(".ops-spark-line"),re=te.querySelector(".ops-spark-area"),de=te.querySelector(".ops-spark-dot");se&&se.setAttribute("d",ie),re&&re.setAttribute("d",ae),de&&(de.setAttribute("cx",String(Q)),de.setAttribute("cy",String(ee)));let ge=X<=0?0:Math.min(6,Math.max(1,Math.ceil(X/Math.max(E.scaleRef,D||1)*6)));te.querySelectorAll(".ops-metric-bars > i").forEach((ce,me)=>{ce.classList.toggle("is-on",me<ge)})}T?.setMetrics(w)}function B(k,w){!k?.isConnected||k.dataset.telemetry===w||(k.dataset.telemetry=w,k.querySelector("#opsTelemetryStatus").textContent={push:"[ TR\u1EF0C TI\u1EBEP ]",poll:"[ C\u1EACP NH\u1EACT \u0110\u1ECANH K\u1EF2 ]",paused:"[ T\u1EA0M D\u1EEANG ]"}[w],T?.setTelemetryState(w))}function y(){clearTimeout(F),F=null;let k=P;P=null,k?.abort(),B(e("opsOverview"),"paused"),!e("opsOverview")?.isConnected&&T&&(T.destroy(),T=null)}async function u(){if(P||F||!a.canStreamOverview())return;let k=e("opsOverview"),w=localStorage.getItem(a.TOKEN_KEY);if(!k||!w)return;let E=new AbortController,{signal:q}=E;P=E,B(k,"poll");let K=3500;try{let X=await fetch("/api/admin/overview/stream",{headers:{Authorization:`Bearer ${w}`,Accept:"text/event-stream"},signal:q});if(!X.ok||!X.headers.get("content-type")?.includes("text/event-stream")||!X.body){K=15e3,await X.body?.cancel();return}let te=X.body.getReader(),le=new TextDecoder;try{let D="";for(;;){let{value:_,done:O}=await te.read();if(O||q.aborted||!k.isConnected)break;D+=le.decode(_,{stream:!0});let N;for(;(N=D.indexOf(`

`))!==-1;){let oe=D.slice(0,N);D=D.slice(N+2),oe.startsWith("data: ")&&(b(k,JSON.parse(oe.slice(6))),B(k,"push"))}}k.dataset.telemetry==="push"&&(K=350)}finally{await te.cancel().catch(()=>{}),te.releaseLock()}}catch{}finally{P===E&&(P=null,B(k,"poll"),a.canStreamOverview()&&(F=setTimeout(()=>{F=null,u()},K)))}}function S(k,w,E){k.dataset.telemetry!=="push"&&b(k,w);let q=k.querySelector("[data-ops-stats]"),K=A(w);q.dataset.rendered!==K&&(q.innerHTML=K,q.dataset.rendered=K);let X=k.querySelector("[data-ops-audit]"),te=L(E);X.dataset.rendered!==te&&(X.innerHTML=te,X.dataset.rendered=te)}async function g(){let k=++$,w=e("opsOverview"),[E,q]=await Promise.all([i("/overview"),w?null:i("/world-announcement").catch(()=>null)]);if(k!==$||a.state.currentTab!=="overview")return;if(!E?.success)throw new Error(E?.message||"Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c th\u1ED1ng k\xEA t\u1ED5ng quan");if(w?.isConnected){S(w,E.stats||{},E.recent_logs||[]);return}let K=st(q?.icon);p(`
    <div id="opsOverview" class="ops-overview" data-telemetry="paused">
      <section class="ops-panel ops-network-panel hud-box" aria-labelledby="opsNetworkHeading">
        <div class="ops-section-head">
          <h3 id="opsNetworkHeading">[ HO\u1EA0T \u0110\u1ED8NG M\xC1Y CH\u1EE6 ]</h3>
          <div class="ops-section-actions">
            <span id="opsTelemetryStatus" class="ops-telemetry-status">[ T\u1EA0M D\u1EEANG ]</span>
            <button type="button" class="btn btn-ghost btn-sm" data-jump-tab="liveops">\u0110i\u1EC1u ph\u1ED1i m\xE1y ch\u1EE7 \u2192</button>
          </div>
        </div>
        <div class="ops-network-layout">
          <div class="ops-topology" id="opsTopologyStage" aria-label="S\u01A1 \u0111\u1ED3 l\u01B0u l\u01B0\u1EE3ng m\xE1y ch\u1EE7 tr\u1EF1c ti\u1EBFp"></div>
          <div class="ops-metrics">
            ${M.map(({key:O,channel:N,unit:oe,title:J,desc:ie,color:ae,svgIcon:Q,tab:ee})=>`
              <div class="ops-metric ${ae}" data-metric="${O}">
                <div class="ops-metric-top">
                  <span class="ops-metric-ch">${N}</span>
                  <div class="ops-metric-badges">
                    <span class="ops-metric-peak">STANDBY</span>
                    <span class="ops-metric-pill">CH\u1EDC T\u1EA2I</span>
                  </div>
                </div>
                <div class="ops-metric-main">
                  <span class="ops-metric-icon" aria-hidden="true">${Q}</span>
                  <div class="ops-metric-info">
                    <span class="ops-metric-label">${J}</span>
                    ${ee?`<button type="button" class="ops-metric-link" data-jump-tab="${ee}">Xem chi ti\u1EBFt <span aria-hidden="true">\u2192</span></button>`:`<small class="ops-metric-sub">${ie}</small>`}
                  </div>
                  <div class="ops-metric-kpi">
                    <strong class="ops-metric-val">\u2014</strong>
                    <span class="ops-metric-unit">${oe}</span>
                  </div>
                </div>
                <div class="ops-metric-foot">
                  <svg class="ops-spark" viewBox="0 0 180 22" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="opsSparkGrad_${O}" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="currentColor" stop-opacity="0.34"/>
                        <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
                      </linearGradient>
                    </defs>
                    <line class="ops-spark-base" x1="4" y1="19" x2="176" y2="19"/>
                    <path class="ops-spark-area" d="M 4 19 L 176 19 L 176 19 L 4 19 Z" fill="url(#opsSparkGrad_${O})"/>
                    <path class="ops-spark-line" d="M 4 19 L 176 19"/>
                    <circle class="ops-spark-dot" cx="176" cy="19" r="2.6"/>
                  </svg>
                  <div class="ops-metric-bars" aria-hidden="true">
                    <i></i><i></i><i></i><i></i><i></i><i></i>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
        <p class="ops-topology-note">Di chu\u1ED9t v\xE0o t\u1EEBng th\u1EBB b\xEAn ph\u1EA3i \u0111\u1EC3 l\xE0m n\u1ED5i b\u1EADt lu\u1ED3ng d\u1EEF li\u1EC7u t\u01B0\u01A1ng \u1EE9ng. S\u1ED1 k\u1EBFt n\u1ED1i Socket.IO v\xE0 s\u1ED1 t\xE0i kho\u1EA3n online \u0111\u01B0\u1EE3c th\u1ED1ng k\xEA \u0111\u1ED9c l\u1EADp.</p>
      </section>

      <section class="ops-panel ops-announcement hud-box" aria-labelledby="opsAnnouncementHeading">
        <div class="ops-section-head"><div><h3 id="opsAnnouncementHeading">[ TH\xD4NG B\xC1O CHAT TH\u1EBE GI\u1EDAI ]</h3><p>So\u1EA1n v\xE0 xem tr\u01B0\u1EDBc khi ph\xE1t t\u1EDBi ng\u01B0\u1EDDi ch\u01A1i.</p></div></div>
        <div class="ops-ann-layout">
          <div>
            <div class="ops-ann-icons" aria-label="Bi\u1EC3u t\u01B0\u1EE3ng th\xF4ng b\xE1o">
              ${[["HOT","tag_hot"],["NEW","tag_new"],["TOP","tag_top"]].map(([O,N])=>`
                <button type="button" class="btn btn-ghost btn-sm ov-ann-icon" data-ann-icon="${O}">
                  ${xt(N,24,{pad:0})}<span>${O}</span>
                </button>`).join("")}
            </div>
            <label class="ops-field-label" for="ovWorldAnnInput">N\u1ED9i dung th\xF4ng b\xE1o</label>
            <textarea id="ovWorldAnnInput" rows="2" maxlength="360" placeholder="Nh\u1EADp th\xF4ng b\xE1o\u2026">${t(q?.message||"")}</textarea>
          </div>
          <div class="ops-ann-preview">
            <div class="ops-preview-label">Xem tr\u01B0\u1EDBc trong chat</div>
            ${wt()}
            <div class="ops-ann-actions">
              <button type="button" id="ovWorldAnnResetBtn" class="btn btn-ghost btn-sm">D\xF9ng m\u1EABu m\u1EB7c \u0111\u1ECBnh</button>
              <button type="button" id="ovWorldAnnSendBtn" class="btn btn-primary btn-sm">Ph\xE1t th\xF4ng b\xE1o</button>
            </div>
          </div>
        </div>
      </section>

      <details class="ops-panel ops-details hud-box">
        <summary>Ch\u1EC9 s\u1ED1 t\xE0i kho\u1EA3n, t\xE0i nguy\xEAn v\xE0 doanh thu</summary>
        <div class="ops-stat-grid" data-ops-stats></div>
      </details>

      <details class="ops-panel ops-details hud-box" open>
        <summary>Ho\u1EA1t \u0111\u1ED9ng qu\u1EA3n tr\u1ECB g\u1EA7n \u0111\xE2y</summary>
        <div data-ops-audit></div>
      </details>
    </div>
  `);let X=e("opsOverview");T?.destroy(),T=xa(e("opsTopologyStage")),T?.setTelemetryState(X.dataset.telemetry||"paused"),X.querySelectorAll(".ops-metric[data-metric]").forEach(O=>{O.addEventListener("mouseenter",()=>T?.setHighlight(O.dataset.metric)),O.addEventListener("mouseleave",()=>T?.setHighlight(null))}),S(X,E.stats||{},E.recent_logs||[]);let te=e("ovWorldAnnInput"),le=e("ovWorldAnnSendBtn"),D=X.querySelectorAll("[data-ann-icon]"),_=()=>{D.forEach(O=>{let N=O.dataset.annIcon===K;O.classList.toggle("active",N),O.setAttribute("aria-pressed",String(N))}),it(X,te.value,K)};D.forEach(O=>O.onclick=()=>{K=st(O.dataset.annIcon),_()}),te.oninput=_,e("ovWorldAnnResetBtn").onclick=()=>{te.value=$t,K="HOT",_()},le.onclick=async()=>{le.disabled=!0;try{let O=await i("/world-announcement",{method:"PUT",body:JSON.stringify({message:te.value.trim(),icon:K})});n(O?.success?"\u0110\xE3 ph\xE1t th\xF4ng b\xE1o t\u1EDBi Chat Th\u1EBF Gi\u1EDBi":O?.message||"Kh\xF4ng th\u1EC3 ph\xE1t th\xF4ng b\xE1o",O?.success?"success":"error")}catch(O){n(O.message||"Kh\xF4ng th\u1EC3 ph\xE1t th\xF4ng b\xE1o","error")}finally{le.disabled=!1}},X.onclick=O=>{let N=O.target.closest("[data-jump-tab]");if(!N)return;let{jumpTab:oe,jumpSub:J}=N.dataset;oe==="sprites"&&J&&(a.state.studioSubTab=J),f(oe)},_()}let l=Ta(a);function d(k){let w=a.state.cacheUsers.find(E=>Number(E.id)===Number(k));w&&(h(`CH\u1EC8NH S\u1EECA NG\u01AF\u1EDCI CH\u01A0I #${w.id}`,`
    <form id="editUserForm">
      <div class="field"><label>T\xEAn hi\u1EC3n th\u1ECB</label><input name="name" value="${t(w.name||"")}" required /></div>
      <div class="form-grid-2">
        <div class="field"><label>Ecoin</label><input name="ecoin" type="number" min="0" value="${Number(w.ecoin||0)}" required /></div>
        <div class="field">
          <label>Vai tr\xF2</label>
          <select name="role">
            <option value="user" ${w.role!=="admin"?"selected":""}>User</option>
            <option value="admin" ${w.role==="admin"?"selected":""}>Admin</option>
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>T\xEDch n\u1EA1p (VND)</label><input name="total_topup_vnd" type="number" min="0" step="10000" value="${Number(w.total_topup_vnd||0)}" /></div>
        <div class="field">
          <label>C\u1EA5p \u0110\xE1nh Gi\xE1 (VIP)</label>
          <select name="vip_tier">
            <option value="" ${w.vip_tier?"":"selected"}>Ch\u01B0a c\xF3 (t\xEDnh theo VND)</option>
            <option value="F" ${w.vip_tier==="F"?"selected":""}>F (20,000\u0111)</option>
            <option value="E" ${w.vip_tier==="E"?"selected":""}>E (50,000\u0111)</option>
            <option value="D" ${w.vip_tier==="D"?"selected":""}>D (150,000\u0111)</option>
            <option value="C" ${w.vip_tier==="C"?"selected":""}>C (300,000\u0111)</option>
            <option value="SS" ${w.vip_tier==="SS"?"selected":""}>SS (700,000\u0111)</option>
            <option value="VIP" ${w.vip_tier==="VIP"?"selected":""}>VIP (1,500,000\u0111)</option>
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-primary">L\u01B0u thay \u0111\u1ED5i</button>
      </div>
    </form>
  `),e("editUserForm").onsubmit=async E=>{E.preventDefault();let q=new FormData(E.target),K=q.get("vip_tier"),X=Number(q.get("total_topup_vnd")||0),te={name:q.get("name"),role:q.get("role"),total_topup_vnd:X};Number(q.get("ecoin"))!==Number(w.ecoin||0)&&(te.ecoin=Number(q.get("ecoin"))),K!==""&&(te.vip_tier=K);let le=await i(`/users/${w.id}`,{method:"PATCH",body:JSON.stringify(te)});if(!le.success)return n(le.message,"error");n(le.message),m(),a.state.currentTab==="users"&&await l().catch(D=>n(D.message,"error"))})}function r(k){let w=a.state.cacheUsers.find(E=>Number(E.id)===Number(k));w&&(h(`KH\xD3A T\xC0I KHO\u1EA2N: ${w.name||w.username}`,`
    <form id="banUserForm">
      <div class="field">
        <label>Th\u1EDDi h\u1EA1n kh\xF3a</label>
        <select name="duration_minutes">
          <option value="60">1 gi\u1EDD</option>
          <option value="1440" selected>24 gi\u1EDD (1 ng\xE0y)</option>
          <option value="10080">7 ng\xE0y</option>
          <option value="43200">30 ng\xE0y</option>
          <option value="">V\u0129nh vi\u1EC5n</option>
        </select>
      </div>
      <div class="field">
        <label>L\xFD do kh\xF3a</label>
        <input name="reason" value="Vi ph\u1EA1m quy \u0111\u1ECBnh c\u1ED9ng \u0111\u1ED3ng" required />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-danger">X\xE1c nh\u1EADn kh\xF3a &amp; ng\u1EAFt k\u1EBFt n\u1ED1i</button>
      </div>
    </form>
  `),e("banUserForm").onsubmit=async E=>{E.preventDefault();let q=new FormData(E.target),K=q.get("duration_minutes"),X=await i(`/users/${w.id}/ban`,{method:"POST",body:JSON.stringify({duration_minutes:K?Number(K):null,reason:q.get("reason")})});if(!X.success)return n(X.message,"error");n(X.message),m(),a.state.currentTab==="users"&&await l().catch(te=>n(te.message,"error"))})}function v(k){let w=a.state.cacheUsers.find(E=>Number(E.id)===Number(k));w&&(h(`C\u1EA4M CHAT (MUTE): ${w.name||w.username}`,`
    <form id="muteUserForm">
      <div class="field">
        <label>Th\u1EDDi h\u1EA1n c\u1EA5m chat</label>
        <select name="duration_minutes">
          <option value="15">15 ph\xFAt</option>
          <option value="60" selected>1 gi\u1EDD</option>
          <option value="360">6 gi\u1EDD</option>
          <option value="1440">24 gi\u1EDD</option>
          <option value="10080">7 ng\xE0y</option>
        </select>
      </div>
      <div class="field">
        <label>L\xFD do c\u1EA5m chat</label>
        <input name="reason" value="Spam / ng\xF4n t\u1EEB kh\xF4ng ph\xF9 h\u1EE3p" required />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-warning">X\xE1c nh\u1EADn c\u1EA5m chat</button>
      </div>
    </form>
  `),e("muteUserForm").onsubmit=async E=>{E.preventDefault();let q=new FormData(E.target),K=await i(`/users/${w.id}/mute`,{method:"POST",body:JSON.stringify({duration_minutes:Number(q.get("duration_minutes")),reason:q.get("reason")})});if(!K.success)return n(K.message,"error");n(K.message),m(),a.state.currentTab==="users"&&await l().catch(X=>n(X.message,"error"))})}async function x(k="all"){let E=(await i(`/rooms?status=${encodeURIComponent(k)}`)).rooms||[];p(`
    <div class="panel">
      <div class="panel-head">
        <div class="toolbar">
          <select id="roomStatusSelect">
            <option value="all" ${k==="all"?"selected":""}>T\u1EA5t c\u1EA3 tr\u1EA1ng th\xE1i</option>
            <option value="playing" ${k==="playing"?"selected":""}>\u0110ang ch\u01A1i (playing)</option>
            <option value="waiting" ${k==="waiting"?"selected":""}>\u0110ang ch\u1EDD (waiting)</option>
            <option value="finished" ${k==="finished"?"selected":""}>\u0110\xE3 k\u1EBFt th\xFAc (finished)</option>
          </select>
          <button id="roomFilterBtn" class="btn btn-primary btn-sm">L\u1ECCC</button>
        </div>
        <div class="muted">${E.length} rooms</div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>PH\xD2NG</th>
              <th>CH\u1EE6 PH\xD2NG</th>
              <th>CH\u1EBE \u0110\u1ED8 / C\u01AF\u1EE2C</th>
              <th>TR\u1EA0NG TH\xC1I</th>
              <th>TR\u1EF0C TI\u1EBEP (IN-MEMORY)</th>
              <th>H\xC0NH \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody>
            ${E.length===0?'<tr><td colspan="6" class="empty-state">Kh\xF4ng c\xF3 ph\xF2ng n\xE0o</td></tr>':E.map(q=>`
              <tr>
                <td class="cyan-val"><strong>#${q.id}</strong> ${Number(q.is_private)===1?"[LOCK]":""}</td>
                <td>${t(q.host_name)}</td>
                <td>
                  <div>${t(q.match_mode||"solo_4")} (${q.current_players}/${q.max_players})</div>
                  <div class="muted">c\u01B0\u1EE3c: <span class="cyan-val">${s(q.bet_ecoin)}</span></div>
                </td>
                <td><span class="badge badge-${t(q.room_status)}">[${t(q.room_status)}]</span></td>
                <td>
                  ${q.live_in_memory?`<div><span class="badge badge-online">[LIVE \u2022 T${q.live_turn} \u2022 ${t(q.live_phase)}]</span></div>
                       <div class="muted">${(q.live_players||[]).map(K=>`${K.is_bot?"[BOT] ":""}${t(K.name)} (${s(K.cash)})`).join(" | ")}</div>`:'<span class="muted">kh\xF4ng c\xF3 state live</span>'}
                </td>
                <td class="actions-cell">
                  ${q.room_status!=="finished"||q.live_in_memory?`<button class="btn btn-warning btn-sm" data-act="close-room" data-id="${q.id}">Bu\u1ED9c \u0111\xF3ng</button>`:""}
                  <button class="btn btn-danger btn-sm" data-act="delete-room" data-id="${q.id}">X\xF3a</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),e("roomFilterBtn").onclick=()=>x(e("roomStatusSelect").value)}return{renderOverview:g,startOverviewTelemetry:u,stopOverviewTelemetry:y,renderUsers:l,openEditUserModal:d,openBanUserModal:r,openMuteUserModal:v,renderRooms:x}}var zn={Bloody_Alchemist:{passive:{name:"Chi\u1EBFt Xu\u1EA5t",desc:"B\u1EADt n\u1ED9i t\u1EA1i \u0111\u1EC3 nh\u1EADn th\xEAm 10 N\u1ED9 khi \u0111\u1EB7t ho\u1EB7c n\xE2ng c\u1EA5p Tinh C\u1EA7u th\xE0nh c\xF4ng.",type:"distill_rage",value:10,icon:18},active:{name:"Ph\u1EA3n \u1EE8ng Luy\u1EC7n Kim",desc:"N\xE2ng Tinh C\u1EA7u Lv1 c\u1EE7a m\xECnh t\u1EEB xa. V\u1EABn c\u1EA7n m\u1EDF Lv2 v\xE0 tr\u1EA3 \u0111\u1EE7 ti\u1EC1n. L\u1EA7n n\xE2ng c\u1EA5p n\xE0y kh\xF4ng h\u1ED3i N\u1ED9.",type:"remote_upgrade",value:0,icon:37,fx:"fire_ball"}},Seer:{passive:{name:"Gi\u1EA3i M\xE3 \u0110i\u1EC1m B\xE1o",desc:"B\u1EADt n\u1ED9i t\u1EA1i \u0111\u1EC3 nh\u1EADn th\xEAm 15 N\u1ED9 khi tr\u1EA3 l\u1EDDi \u0111\xFAng c\xE2u h\u1ECFi ti\u1EBFp theo.",type:"decode_omen",value:15,icon:8},active:{name:"Ng\xE3 R\u1EBD \u0110\u1ECBnh M\u1EC7nh",desc:"Sau khi tung, c\xF3 5 gi\xE2y ch\u1ECDn \u0111i \u0111\u1EE7 b\u01B0\u1EDBc ho\u1EB7c b\u1EDBt 1 b\u01B0\u1EDBc. H\u1EBFt gi\u1EDD \u0111i \u0111\u1EE7 b\u01B0\u1EDBc.",type:"fate_choice",value:5,icon:25,fx:"water_ball"}},Valkyrie:{passive:{name:"Ki\xEAn \u0110\u1ECBnh",desc:"B\u1EADt n\u1ED9i t\u1EA1i \u0111\u1EC3 gi\u1EA3m 2 \xF4 \u1EDF l\u1EA7n ti\u1EBFp theo b\u1ECB k\u1EF9 n\u0103ng \u0111\u1ED1i th\u1EE7 \u0111\u1EA9y l\xF9i.",type:"stand_ground",value:2,icon:9},active:{name:"Khi\xEAn H\u1ED9 T\u1ED1ng",desc:"G\u1EE1 1 L\u1EDDi Nguy\u1EC1n ho\u1EB7c D\u1EA5u \u1EA4n cho m\xECnh hay \u0111\u1ED3ng \u0111\u1ED9i. N\u1EBFu \u0111ang s\u1EA1ch hi\u1EC7u \u1EE9ng, ch\u1EB7n 1 l\u1EA7n d\xEDnh ch\xFAng ho\u1EB7c B\u1EABy \u0110\u1ED9c \u0111\u1EBFn \u0111\u1EA7u l\u01B0\u1EE3t sau c\u1EE7a m\u1EE5c ti\xEAu.",type:"escort_shield",value:0,icon:13,fx:"water_ball"}}},Na=Object.fromEntries(Object.values(zn).flatMap(({passive:a,active:e})=>[[a.type,a.icon],[e.type,e.icon]]));var Qt={start_bonus_percent:35,build_discount_percent:38,rent_bonus_percent:20,rent_discount_percent:16,touch_tax_percent:48,revive_cash_percent:4,siphon_rent_percent:28,weaken_cell_rent:27,dice_bias:43,rent_shield:19,push_back_enemy:46,curse_enemy:45,soul_mark:49,poison_trap:31,...Na},di=[...new Set(Object.values(Qt))];function Ct(a,e){return Object.hasOwn(Qt,a)?Qt[a]:e==="passive"?35:27}var Ma=[[11,"Phi\u1EBFu X\xE2y D\u1EF1ng","tarot_build_coupon","Gi\u1EA3m 15% chi ph\xED \u0111\u1EB7t ho\u1EB7c n\xE2ng m\u1ED9t Tinh C\u1EA7u trong l\u01B0\u1EE3t n\xE0y. Kh\xF4ng \xE1p d\u1EE5ng khi mua l\u1EA1i c\u1EE7a \u0111\u1ED1i th\u1EE7.",5,3],[12,"Khi\xEAn H\u1ED9 T\u1ED1ng","tarot_safety_ward","Ch\u1EB7n m\u1ED9t B\u1EABy \u0110\u1ED9c ho\u1EB7c m\u1ED9t \u0111\xF2n Qu\xE1i V\u1EADt \u0111\xE1nh v\xE0o Tinh C\u1EA7u c\u1EE7a b\u1EA1n. H\u1EBFt hi\u1EC7u l\u1EF1c \u0111\u1EA7u l\u01B0\u1EE3t k\u1EBF ti\u1EBFp c\u1EE7a b\u1EA1n.",6,4],[13,"Thanh Kho\u1EA3n","tarot_liquidation","B\xE1n ngay m\u1ED9t Tinh C\u1EA7u c\u1EE7a b\u1EA1n v\xE0 thu 60% v\u1ED1n \u0111\xE3 \u0111\u1EA7u t\u01B0. \xD4 \u0111\xF3 tr\u1EDF v\u1EC1 \xF4 tr\u1ED1ng.",5,3],[14,"X\xFAc X\u1EAFc C\xE2n B\u1EB1ng","tarot_balanced_dice","Trong l\u1EA7n tung ti\u1EBFp theo, m\u1ED7i vi\xEAn ch\u1EC9 ra t\u1EEB 2 \u0111\u1EBFn 5. T\u1ED5ng n\u1EB1m trong kho\u1EA3ng 4 \u0111\u1EBFn 10.",5,3],[15,"H\u1ECDc B\u1ED5ng","tarot_scholarship","N\u1EBFu tr\u1EA3 l\u1EDDi \u0111\xFAng t\u1EA1i \xF4 Th\u1EA7y Gi\xE1o trong l\u01B0\u1EE3t n\xE0y, nh\u1EADn th\xEAm ti\u1EC1n trong v\xE1n b\u1EB1ng n\u1EEDa m\u1EE9c c\u01B0\u1EE3c.",4,2],[16,"V\xE9 Qua Tr\u1EA1m","tarot_start_ticket","Khi \u0111i qua Xu\u1EA5t Ph\xE1t trong l\u01B0\u1EE3t n\xE0y, nh\u1EADn th\xEAm 25% th\u01B0\u1EDFng c\u01A1 b\u1EA3n, t\u1ED1i \u0111a b\u1EB1ng m\u1EE9c c\u01B0\u1EE3c.",5,3]].map(([a,e,t,s,o,n])=>({id:a,name:e,effect_type:t,description:s,cooldown_seconds:o,levelTwo:n}));var rt=Object.freeze({auto:{label:"Theo hi\u1EC7u \u1EE9ng c\u1EE7a k\u1EF9 n\u0103ng"},flame:{label:"L\u1EEDa h\u1ED5 ph\xE1ch",color:16753744,burst:"fire"},aqua:{label:"S\xF3ng xanh lam",color:5691647,burst:"water"},arcane:{label:"Ph\xE9p t\xEDm",color:12944895,burst:"water"},jade:{label:"Ng\u1ECDc l\u1EE5c b\u1EA3o",color:6219950,burst:"water"},solar:{label:"\xC1nh kim",color:16766827,burst:"fire"}}),Zt=Object.freeze({auto:"Theo k\u1EF9 n\u0103ng",pulse:"S\xF3ng xung k\xEDch",rune:"V\xF2ng ma ph\xE1p",dome:"V\xF2m pha l\xEA",pillar:"C\u1ED9t \xE1nh s\xE1ng"}),Nt=Object.freeze({scale:{min:75,max:130,initial:100},duration:{min:70,max:130,initial:100},particles:{min:0,max:14,initial:8}});function lt(a,{strict:e=!1}={}){let t=n=>{if(e)throw new RangeError(n);return null};if(a==null)return null;if(typeof a=="string")try{a=JSON.parse(a)}catch{return t("C\u1EA5u h\xECnh VFX kh\xF4ng h\u1EE3p l\u1EC7.")}if(a==null)return null;if(typeof a!="object"||Array.isArray(a))return t("C\u1EA5u h\xECnh VFX kh\xF4ng h\u1EE3p l\u1EC7.");let s={};if(a.color!=null&&a.color!==""){if(typeof a.color!="string"||!/^#[0-9a-f]{6}$/i.test(a.color))return t("M\xE0u VFX ph\u1EA3i c\xF3 d\u1EA1ng #RRGGBB.");s.color=a.color.toLowerCase()}if(a.impact!=null&&a.impact!=="auto"){if(!Object.hasOwn(Zt,a.impact))return t("Ki\u1EC3u t\xE1c \u0111\u1ED9ng VFX kh\xF4ng h\u1EE3p l\u1EC7.");s.impact=a.impact}let o={scale:"K\xEDch th\u01B0\u1EDBc",duration:"Th\u1EDDi l\u01B0\u1EE3ng",particles:"S\u1ED1 tia"};for(let[n,{min:i,max:h,initial:m}]of Object.entries(Nt))if(a[n]!=null){if(typeof a[n]!="number"||!Number.isInteger(a[n])||a[n]<i||a[n]>h)return t(`${o[n]} VFX ph\u1EA3i l\xE0 s\u1ED1 nguy\xEAn t\u1EEB ${i} \u0111\u1EBFn ${h}.`);a[n]!==m&&(s[n]=a[n])}return Object.keys(s).length?s:null}var Te=(a,e,t=100)=>({label:a,initial:e,min:1,max:t}),ye=(a,e,t,s)=>({label:a,target:e,detail:t,parameter:s}),Ia=Object.fromEntries(Object.entries(rt).map(([a,e])=>[a,e.label])),Mt={skip_turn_enemy:ye("Kh\xF3a l\u01B0\u1EE3t","M\u1ED9t \u0111\u1ED1i th\u1EE7","B\u1ECF l\u01B0\u1EE3t k\u1EBF ti\u1EBFp c\u1EE7a ng\u01B0\u1EDDi \u0111\u01B0\u1EE3c ch\u1ECDn."),extra_roll:ye("Tung th\xEAm","B\u1EA3n th\xE2n","Nh\u1EADn th\xEAm m\u1ED9t l\u1EA7n tung trong l\u01B0\u1EE3t."),steal_cash_percent:ye("C\u01B0\u1EDBp ti\u1EC1n","M\u1ED9t \u0111\u1ED1i th\u1EE7","Chuy\u1EC3n m\u1ED9t ph\u1EA7n ti\u1EC1n m\u1EB7t c\u1EE7a \u0111\u1ED1i th\u1EE7 sang cho b\u1EA1n.",Te("Ti\u1EC1n m\u1EB7t b\u1ECB l\u1EA5y (%)",20)),move_forward_range:ye("Nhanh ch\xE2n","B\u1EA3n th\xE2n","Ti\u1EBFn th\xEAm t\u1EEB 1 \u0111\u1EBFn 6 \xF4 sau khi tung, \u01B0u ti\xEAn \xF4 kh\xF4ng c\xF3 Tinh C\u1EA7u \u0111\u1ECBch."),tax_multiplier:ye("T\u0103ng ti\u1EC1n thu\xEA","T\u1ED1i \u0111a hai Tinh C\u1EA7u ng\u1EABu nhi\xEAn c\u1EE7a m\xECnh","Nh\xE2n ti\u1EC1n thu\xEA t\u1EEB 1,5 \u0111\u1EBFn 2 l\u1EA7n."),recover_house_money:ye("Ho\xE0n ti\u1EC1n thu\xEA","B\u1EA3n th\xE2n","Ho\xE0n ti\u1EC1n thu\xEA n\u1EBFu ph\u1EA3i tr\u1EA3 trong l\u01B0\u1EE3t n\xE0y."),destroy_enemy_house:ye("Gi\u1EA3i t\u1ECFa","Tinh C\u1EA7u c\u1EE7a \u0111\u1ECBch","Ph\xE1 c\xF4ng tr\xECnh \u1EDF \xF4 \u0111\xE3 ch\u1ECDn."),swap_planet:ye("Ho\xE1n \u0111\u1ED5i","M\u1ED9t Tinh C\u1EA7u c\u1EE7a m\u1ED7i b\xEAn","\u0110\u1ED5i quy\u1EC1n s\u1EDF h\u1EEFu c\u1EE7a hai \xF4 \u0111\u01B0\u1EE3c ch\u1ECDn."),bonus_starting_cash_percent:ye("Nh\u1EADn ti\u1EC1n th\u01B0\u1EDFng","B\u1EA3n th\xE2n","Nh\u1EADn ti\u1EC1n d\u1EF1a tr\xEAn v\u1ED1n kh\u1EDFi \u0111i\u1EC3m c\u1EE7a v\xE1n.",Te("V\u1ED1n kh\u1EDFi \u0111i\u1EC3m nh\u1EADn th\xEAm (%)",30)),protect_planet_turns:ye("B\u1EA3o v\u1EC7 Tinh C\u1EA7u","Tinh C\u1EA7u c\u1EE7a m\xECnh","B\u1EA3o v\u1EC7 \xF4 \u0111\u01B0\u1EE3c ch\u1ECDn trong 3 l\u01B0\u1EE3t."),...Object.fromEntries(Ma.map(a=>[a.effect_type,ye(a.name,a.effect_type==="tarot_liquidation"?"Tinh C\u1EA7u c\u1EE7a m\xECnh":"B\u1EA3n th\xE2n",a.description)]))},It={none:ye("Kh\xF4ng c\xF3 n\u1ED9i t\u1EA1i","",""),start_bonus_percent:ye("Th\u01B0\u1EDFng khi qua Xu\u1EA5t Ph\xE1t","","",Te("Th\u01B0\u1EDFng th\xEAm (%)",15)),build_discount_percent:ye("Gi\u1EA3m chi ph\xED x\xE2y","","",Te("Chi ph\xED gi\u1EA3m (%)",15,90)),rent_bonus_percent:ye("T\u0103ng ti\u1EC1n thu\xEA thu \u0111\u01B0\u1EE3c","","",Te("Ti\u1EC1n thu\xEA t\u0103ng (%)",10)),rent_discount_percent:ye("Gi\u1EA3m ti\u1EC1n thu\xEA ph\u1EA3i tr\u1EA3","","",Te("Ti\u1EC1n thu\xEA gi\u1EA3m (%)",10)),touch_tax_percent:ye("Thu ti\u1EC1n khi ch\u1EA1m ng\u01B0\u1EDDi kh\xE1c","","",Te("Ti\u1EC1n m\u1EB7t b\u1ECB thu (%)",3)),siphon_rent_percent:ye("H\u01B0\u1EDFng m\u1ED9t ph\u1EA7n ti\u1EC1n thu\xEA","","",Te("Ph\u1EA7n ti\u1EC1n thu\xEA nh\u1EADn (%)",5)),revive_cash_percent:ye("H\u1ED3i ti\u1EC1n khi g\u1EB7p nguy","","",Te("Ng\u01B0\u1EE1ng theo v\u1ED1n kh\u1EDFi \u0111i\u1EC3m (%)",15)),distill_rage:ye("Nh\u1EADn N\u1ED9 khi x\xE2y ho\u1EB7c n\xE2ng c\u1EA5p","","",Te("N\u1ED9 nh\u1EADn th\xEAm",10)),decode_omen:ye("Nh\u1EADn N\u1ED9 khi tr\u1EA3 l\u1EDDi \u0111\xFAng","","",Te("N\u1ED9 nh\u1EADn th\xEAm",15)),stand_ground:ye("Gi\u1EA3m s\u1ED1 \xF4 b\u1ECB \u0111\u1EA9y l\xF9i","","",Te("S\u1ED1 \xF4 \u0111\u01B0\u1EE3c gi\u1EA3m",2,3))},Pt={none:{...ye("Kh\xF4ng c\xF3 chi\xEAu N\u1ED9","",""),mode:"none"},remote_upgrade:{...ye("N\xE2ng Tinh C\u1EA7u t\u1EEB xa","Tinh C\u1EA7u Lv.1 c\u1EE7a m\xECnh","V\u1EABn c\u1EA7n m\u1EDF Lv.2 v\xE0 \u0111\u1EE7 ti\u1EC1n."),mode:"none"},fate_choice:{...ye("R\u1EBD nh\xE1nh v\u1EADn m\u1EC7nh","\xD4 \u0111\u1EBFn sau khi tung","Cho ch\u1ECDn \u0111i\u1EC3m \u0111\u1EBFn; h\u1EBFt gi\u1EDD d\xF9ng k\u1EBFt qu\u1EA3 m\u1EB7c \u0111\u1ECBnh.",Te("Th\u1EDDi gian ch\u1ECDn (gi\xE2y)",5,10)),mode:"none"},escort_shield:{...ye("Khi\xEAn h\u1ED9 t\u1ED1ng","B\u1EA3n th\xE2n ho\u1EB7c \u0111\u1ED3ng \u0111\u1ED9i","G\u1EE1 ho\u1EB7c ch\u1EB7n m\u1ED9t hi\u1EC7u \u1EE9ng b\u1EA5t l\u1EE3i."),mode:"none"},dice_bias:{...ye("Ch\u1ECDn t\u1EA7m x\xFAc x\u1EAFc","B\u1EA3n th\xE2n","Ch\u1ECDn t\u1EA7m th\u1EA5p ho\u1EB7c cao cho l\u1EA7n tung t\u1EDBi."),mode:"none"},weaken_cell_rent:{...ye("Gi\u1EA3m ti\u1EC1n thu\xEA m\u1ED9t \xF4","Tinh C\u1EA7u c\u1EE7a \u0111\u1ECBch","Gi\u1EA3m ti\u1EC1n thu\xEA tr\xEAn \xF4 \u0111\u01B0\u1EE3c ch\u1ECDn.",Te("Ti\u1EC1n thu\xEA gi\u1EA3m (%)",40,90)),mode:"enemy_cell"},rent_shield:{...ye("Khi\xEAn ti\u1EC1n thu\xEA","B\u1EA3n th\xE2n","Gi\u1EA3m m\u1ED9t l\u1EA7n ti\u1EC1n thu\xEA k\u1EBF ti\u1EBFp khi khi\xEAn c\xF2n hi\u1EC7u l\u1EF1c.",Te("Ti\u1EC1n thu\xEA gi\u1EA3m (%)",50,90)),mode:"self"},push_back_enemy:{...ye("\u0110\u1EA9y l\xF9i \u0111\u1ED1i th\u1EE7","M\u1ED9t \u0111\u1ED1i th\u1EE7","\u0110\u1EA9y \u0111\u1ED1i th\u1EE7 l\xF9i ng\u1EABu nhi\xEAn 2 ho\u1EB7c 3 \xF4."),mode:"enemy"},curse_enemy:{...ye("Nguy\u1EC1n r\u1EE7a","M\u1ED9t \u0111\u1ED1i th\u1EE7","T\u0103ng chi ph\xED thu\xEA v\xE0 x\xE2y c\u1EE7a m\u1EE5c ti\xEAu trong 2 l\u01B0\u1EE3t.",Te("Chi ph\xED t\u0103ng (%)",25)),mode:"enemy"},soul_mark:{...ye("\u0110\xE1nh d\u1EA5u \u0111\u1ED1i th\u1EE7","M\u1ED9t \u0111\u1ED1i th\u1EE7","Nh\u1EADn th\xEAm ti\u1EC1n khi m\u1EE5c ti\xEAu ph\u1EA3i tr\u1EA3 ti\u1EC1n thu\xEA trong 2 l\u01B0\u1EE3t.",Te("T\xEDnh theo ti\u1EC1n thu\xEA (%)",25)),mode:"enemy"},poison_trap:{...ye("\u0110\u1EB7t b\u1EABy \u0111\u1ED9c","M\u1ED9t \xF4 \u0111\u01B0\u1EDDng \u0111i","B\u1EABy t\u1ED3n t\u1EA1i 3 l\u01B0\u1EE3t, l\xE0m \u0111\u1ED1i th\u1EE7 m\u1EA5t ti\u1EC1n khi d\u1EABm v\xE0o.",Te("Ti\u1EC1n m\u1EB7t m\u1EA5t (%)",10,50)),mode:"any_cell"}};function Pa(a){let e=Number(a)||3718648;return[e>>16&255,e>>8&255,e&255]}function ea(a,e,t,s,o,n){let i=Math.min(n,s/2,o/2);a.beginPath(),a.moveTo(e+i,t),a.lineTo(e+s-i,t),a.arcTo(e+s,t,e+s,t+i,i),a.arcTo(e+s,t+o,e+s-i,t+o,i),a.lineTo(e+i,t+o),a.arcTo(e,t+o,e,t+o-i,i),a.arcTo(e,t,e+i,t,i),a.closePath()}function At(a,e,t,s,o="#ffffff",n=1){a.save(),a.globalAlpha=n,a.fillStyle=o,a.beginPath(),a.moveTo(e,t-s),a.quadraticCurveTo(e+s*.16,t-s*.16,e+s,t),a.quadraticCurveTo(e+s*.16,t+s*.16,e,t+s),a.quadraticCurveTo(e-s*.16,t+s*.16,e-s,t),a.quadraticCurveTo(e-s*.16,t-s*.16,e,t-s),a.closePath(),a.fill(),a.restore()}function Oe(a){let e="bvfx_star4_v2";if(a.textures.exists(e))return e;let t=64,s=t/2,o=document.createElement("canvas");o.width=t,o.height=t;let n=o.getContext("2d"),i=n.createRadialGradient(s,s,1,s,s,s*.85);return i.addColorStop(0,"rgba(255,255,255,0.95)"),i.addColorStop(.35,"rgba(255,255,255,0.42)"),i.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=i,n.fillRect(0,0,t,t),At(n,s,s,s*.86,"#ffffff",1),a.textures.addCanvas(e,o),e}function Ge(a){let e="bvfx_soft_orb_v2";if(a.textures.exists(e))return e;let t=128,s=t/2,o=document.createElement("canvas");o.width=t,o.height=t;let n=o.getContext("2d"),i=n.createRadialGradient(s,s,2,s,s,s);return i.addColorStop(0,"rgba(255,255,255,0.98)"),i.addColorStop(.28,"rgba(255,255,255,0.62)"),i.addColorStop(.62,"rgba(255,255,255,0.20)"),i.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=i,n.fillRect(0,0,t,t),a.textures.addCanvas(e,o),e}function et(a){let e="bvfx_shock_ring_v2";if(a.textures.exists(e))return e;let t=192,s=t/2,o=document.createElement("canvas");o.width=t,o.height=t;let n=o.getContext("2d"),i=n.createRadialGradient(s,s,s*.48,s,s,s);return i.addColorStop(0,"rgba(255,255,255,0)"),i.addColorStop(.56,"rgba(255,255,255,0.28)"),i.addColorStop(.75,"rgba(255,255,255,0.96)"),i.addColorStop(.87,"rgba(255,255,255,0.42)"),i.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=i,n.fillRect(0,0,t,t),a.textures.addCanvas(e,o),e}function Aa(a,e="white"){let t=`bvfx_pillar_v2_${e}`;if(a.textures.exists(t))return t;let s=180,o=420,n=document.createElement("canvas");n.width=s,n.height=o;let i=n.getContext("2d"),h={gold:{outer:"rgba(245, 158, 11, 0.34)",mid:"rgba(255, 214, 72, 0.72)",core:"rgba(255, 253, 232, 0.98)",base:"rgba(255, 236, 153, 0.85)"},cyan:{outer:"rgba(29, 132, 240, 0.34)",mid:"rgba(56, 200, 255, 0.74)",core:"rgba(242, 253, 255, 0.98)",base:"rgba(165, 240, 255, 0.85)"},white:{outer:"rgba(255, 255, 255, 0.28)",mid:"rgba(255, 255, 255, 0.68)",core:"rgba(255, 255, 255, 0.98)",base:"rgba(255, 255, 255, 0.85)"}}[e]||{outer:"rgba(255, 255, 255, 0.28)",mid:"rgba(255, 255, 255, 0.68)",core:"rgba(255, 255, 255, 0.98)",base:"rgba(255, 255, 255, 0.85)"},m=i.createLinearGradient(0,0,s,0);m.addColorStop(0,"rgba(255,255,255,0)"),m.addColorStop(.18,h.outer),m.addColorStop(.37,h.mid),m.addColorStop(.5,h.core),m.addColorStop(.63,h.mid),m.addColorStop(.82,h.outer),m.addColorStop(1,"rgba(255,255,255,0)"),i.fillStyle=m,i.fillRect(0,0,s,o),i.save(),i.strokeStyle=h.core,i.globalAlpha=.45,i.lineWidth=2.6,i.beginPath(),i.moveTo(s*.43,0),i.bezierCurveTo(s*.36,o*.32,s*.56,o*.66,s*.47,o),i.stroke(),i.beginPath(),i.moveTo(s*.57,0),i.bezierCurveTo(s*.64,o*.36,s*.44,o*.68,s*.53,o),i.stroke(),i.restore();let p=i.createRadialGradient(s*.5,o*.93,4,s*.5,o*.93,s*.46);p.addColorStop(0,h.core),p.addColorStop(.42,h.base),p.addColorStop(1,"rgba(255,255,255,0)"),i.fillStyle=p,i.fillRect(0,o*.62,s,o*.38),i.globalCompositeOperation="destination-in";let f=i.createLinearGradient(0,0,0,o);return f.addColorStop(0,"rgba(255,255,255,0)"),f.addColorStop(.14,"rgba(255,255,255,0.72)"),f.addColorStop(.84,"rgba(255,255,255,1)"),f.addColorStop(.96,"rgba(255,255,255,0.92)"),f.addColorStop(1,"rgba(255,255,255,0)"),i.fillStyle=f,i.fillRect(0,0,s,o),a.textures.addCanvas(t,n),t}function ta(a){let e="bvfx_magic_rune_v2";if(a.textures.exists(e))return e;let t=220,s=t/2,o=document.createElement("canvas");o.width=t,o.height=t;let n=o.getContext("2d"),i=n.createRadialGradient(s,s,8,s,s,s*.96);i.addColorStop(0,"rgba(255,255,255,0.52)"),i.addColorStop(.48,"rgba(255,255,255,0.18)"),i.addColorStop(.82,"rgba(255,255,255,0.28)"),i.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=i,n.fillRect(0,0,t,t),n.strokeStyle="rgba(255,255,255,0.96)",n.lineWidth=3.2,n.beginPath(),n.arc(s,s,s*.84,0,Math.PI*2),n.stroke(),n.save(),n.setLineDash([12,8]),n.strokeStyle="rgba(255,255,255,0.78)",n.lineWidth=2.4,n.beginPath(),n.arc(s,s,s*.72,0,Math.PI*2),n.stroke(),n.restore(),n.strokeStyle="rgba(255,255,255,0.88)",n.lineWidth=2,n.beginPath(),n.arc(s,s,s*.5,0,Math.PI*2),n.stroke();for(let h=0;h<12;h++){let m=h*Math.PI*2/12,p=h%3===0,f=s*(p?.5:.72),L=s*.84;n.strokeStyle=p?"rgba(255,255,255,0.95)":"rgba(255,255,255,0.55)",n.lineWidth=p?2.4:1.5,n.beginPath(),n.moveTo(s+Math.cos(m)*f,s+Math.sin(m)*f),n.lineTo(s+Math.cos(m)*L,s+Math.sin(m)*L),n.stroke(),p&&At(n,s+Math.cos(m)*s*.84,s+Math.sin(m)*s*.84,9.5,"#ffffff",1)}return a.textures.addCanvas(e,o),e}function Ea(a){let e="bvfx_reticle_v2";if(a.textures.exists(e))return e;let t=180,s=t/2,o=document.createElement("canvas");o.width=t,o.height=t;let n=o.getContext("2d"),i=n.createRadialGradient(s,s,s*.35,s,s,s*.92);i.addColorStop(0,"rgba(255,255,255,0)"),i.addColorStop(.68,"rgba(255,255,255,0.28)"),i.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=i,n.fillRect(0,0,t,t),n.strokeStyle="#ffffff",n.lineWidth=4.2,n.lineCap="round";for(let h=0;h<4;h++){let m=h*(Math.PI/2)+Math.PI/4;n.beginPath(),n.arc(s,s,s*.74,m-.36,m+.36),n.stroke();let p=h*(Math.PI/2);n.beginPath(),n.moveTo(s+Math.cos(p)*s*.88,s+Math.sin(p)*s*.88),n.lineTo(s+Math.cos(p)*s*.62,s+Math.sin(p)*s*.62),n.stroke()}return a.textures.addCanvas(e,o),e}function Ha(a){let e="bvfx_crystal_dome_v2";if(a.textures.exists(e))return e;let t=192,s=t/2,o=document.createElement("canvas");o.width=t,o.height=t;let n=o.getContext("2d"),i=n.createRadialGradient(s,s-8,s*.14,s,s,s*.86);i.addColorStop(0,"rgba(255,255,255,0.06)"),i.addColorStop(.58,"rgba(255,255,255,0.18)"),i.addColorStop(.84,"rgba(255,255,255,0.72)"),i.addColorStop(.95,"rgba(255,255,255,0.96)"),i.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=i,n.beginPath(),n.arc(s,s,s*.86,0,Math.PI*2),n.fill(),n.save(),n.beginPath(),n.arc(s,s,s*.8,0,Math.PI*2),n.clip();let h=n.createLinearGradient(s,s-s*.85,s,s);return h.addColorStop(0,"rgba(255,255,255,0.68)"),h.addColorStop(.55,"rgba(255,255,255,0.12)"),h.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=h,n.beginPath(),n.ellipse(s,s-s*.36,s*.62,s*.38,0,0,Math.PI*2),n.fill(),n.strokeStyle="rgba(255,255,255,0.28)",n.lineWidth=1.6,n.beginPath(),n.ellipse(s,s,s*.42,s*.78,0,0,Math.PI*2),n.stroke(),n.beginPath(),n.ellipse(s,s,s*.78,s*.28,0,0,Math.PI*2),n.stroke(),n.restore(),n.strokeStyle="rgba(255,255,255,0.92)",n.lineWidth=2.4,n.beginPath(),n.arc(s,s,s*.82,0,Math.PI*2),n.stroke(),a.textures.addCanvas(e,o),e}function aa(a,e,t,s=16763493){let o=Math.max(220,Math.round(e)),n=Math.max(46,Math.round(t)),i=Number(s||16763493).toString(16).padStart(6,"0"),h=`bvfx_ribbon_v2_${o}x${n}_${i}`;if(a.textures.exists(h))return{key:h,w:o,h:n};let[m,p,f]=Pa(s),L=2,I=document.createElement("canvas");I.width=o*L,I.height=n*L;let $=I.getContext("2d");$.scale(L,L);let P=4,F=n-P*2,T=$.createLinearGradient(0,0,o,0);T.addColorStop(0,"rgba(6, 20, 48, 0)"),T.addColorStop(.14,"rgba(8, 26, 62, 0.74)"),T.addColorStop(.32,"rgba(10, 34, 78, 0.92)"),T.addColorStop(.5,"rgba(14, 44, 96, 0.95)"),T.addColorStop(.68,"rgba(10, 34, 78, 0.92)"),T.addColorStop(.86,"rgba(8, 26, 62, 0.74)"),T.addColorStop(1,"rgba(6, 20, 48, 0)"),$.fillStyle=T,$.fillRect(0,P,o,F);let M=$.createRadialGradient(o*.5,n*.5,4,o*.5,n*.5,o*.42);M.addColorStop(0,`rgba(${m}, ${p}, ${f}, 0.24)`),M.addColorStop(.6,`rgba(${m}, ${p}, ${f}, 0.08)`),M.addColorStop(1,`rgba(${m}, ${p}, ${f}, 0)`),$.fillStyle=M,$.fillRect(0,P,o,F);let G=$.createLinearGradient(0,0,o,0);return G.addColorStop(0,`rgba(${m}, ${p}, ${f}, 0)`),G.addColorStop(.18,`rgba(${m}, ${p}, ${f}, 0.78)`),G.addColorStop(.5,"rgba(255, 252, 230, 0.98)"),G.addColorStop(.82,`rgba(${m}, ${p}, ${f}, 0.78)`),G.addColorStop(1,`rgba(${m}, ${p}, ${f}, 0)`),$.fillStyle=G,$.fillRect(0,P,o,2),$.fillRect(0,n-P-1.6,o,1.6),At($,o*.11,n*.5,4.5,"#ffffff",.78),At($,o*.89,n*.5,4.5,"#ffffff",.78),a.textures.addCanvas(h,I),{key:h,w:o,h:n}}function Da(a,e,t,s=6610431){let o=Math.max(64,Math.round(e)),n=Math.max(28,Math.round(t)),i=Number(s||6610431).toString(16).padStart(6,"0"),h=`bvfx_pill_v2_${o}x${n}_${i}`;if(a.textures.exists(h))return{key:h,w:o,h:n};let[m,p,f]=Pa(s),L=2,I=6,$=o+I*2,P=n+I*2,F=Math.min(12,n*.44),T=document.createElement("canvas");T.width=$*L,T.height=P*L;let M=T.getContext("2d");M.scale(L,L);let G=I,H=I;M.save(),M.shadowColor="rgba(2, 10, 26, 0.65)",M.shadowBlur=8,M.shadowOffsetY=2.5,ea(M,G,H,o,n,F),M.fillStyle="#08172e",M.fill(),M.restore(),M.save(),ea(M,G,H,o,n,F);let c=M.createLinearGradient(G,H,G,H+n);c.addColorStop(0,"rgba(13, 36, 74, 0.96)"),c.addColorStop(1,"rgba(6, 18, 40, 0.96)"),M.fillStyle=c,M.fill(),M.clip();let V=M.createLinearGradient(G,H,G+o*.55,H);return V.addColorStop(0,`rgba(${m}, ${p}, ${f}, 0.34)`),V.addColorStop(1,`rgba(${m}, ${p}, ${f}, 0)`),M.fillStyle=V,M.fillRect(G,H,o,n),M.fillStyle="rgba(255,255,255,0.22)",M.fillRect(G+4,H+1,o-8,1.5),M.fillStyle=`rgb(${m}, ${p}, ${f})`,M.fillRect(G,H,4.2,n),M.restore(),ea(M,G+.5,H+.5,o-1,n-1,F),M.strokeStyle=`rgba(${m}, ${p}, ${f}, 0.92)`,M.lineWidth=1.45,M.stroke(),a.textures.addCanvas(h,T),{key:h,w:$,h:P}}function La(a,e,t,s,o,{S:n=1,spread:i=46,steps:h=5,outerColor:m=1936632,midColor:p=6217983,coreColor:f=16055551,thickness:L=1,branches:I=2,alpha:$=1}={}){let P=(M,G,H,c,V,A)=>{let b=[{x:M,y:G},{x:H,y:c}],B=V;for(let y=0;y<A;y++){let u=[b[0]];for(let S=0;S<b.length-1;S++){let g=b[S],l=b[S+1],d=(g.x+l.x)*.5,r=(g.y+l.y)*.5,v=l.x-g.x,x=l.y-g.y,k=Math.hypot(v,x)||1,w=-x/k,E=v/k,q=(Math.random()-.5)*B;u.push({x:d+w*q,y:r+E*q}),u.push(l)}b=u,B*=.54}return b},F=(M,G,H)=>{let c=(V,A,b)=>{a.lineStyle(V*n*L*G,A,b*$*H),a.beginPath(),a.moveTo(M[0].x,M[0].y);for(let B=1;B<M.length;B++)a.lineTo(M[B].x,M[B].y);a.strokePath()};c(10.5,m,.24),c(4.8,p,.68),c(1.9,f,.96)},T=P(e,t,s,o,i*n,Math.max(2,Math.min(5,h)));if(F(T,1,1),I>0&&T.length>=6)for(let M=0;M<I;M++){let G=Math.floor(T.length*(.28+(M+Math.random()*.65)*(.46/Math.max(1,I)))),H=T[Math.min(T.length-2,Math.max(1,G))],c=T[Math.min(T.length-1,G+1)],A=Math.atan2(c.y-H.y,c.x-H.x)+(Math.random()<.5?-1:1)*(.38+Math.random()*.48),b=Math.hypot(s-e,o-t)*(.2+Math.random()*.18),B=H.x+Math.cos(A)*b,y=H.y+Math.sin(A)*b,u=P(H.x,H.y,B,y,i*.45*n,3);F(u,.55,.78)}}var ct=class{constructor(e){this.fx=e,this.scene=e.scene}get unit(){return this.fx.unit}graphics(e,t=14){return this.fx.keep(this.scene.add.graphics().setPosition(e.x,e.y).setDepth(t))}icon(e,t,s){let o="board_game_icons";if(!this.scene.textures.exists(o)||!this.scene.textures.get(o).has(e))return null;let i=this.fx.keep(this.scene.add.image(t.x,t.y,o,e).setDepth(15));return i.setScale(s*this.unit/Math.max(1,i.width))}animate(e,t){this.scene.tweens.add({...t,targets:e,onComplete:()=>this.fx.remove(e)})}lock(e,t,s,o=null){if(!e)return;let n=this.unit,i=Oe(this.scene);this.fx.reticle(e,t,900),this.scene.time.delayedCall(260,()=>{if(!this.scene?.sys?.isActive?.())return;o&&Math.hypot(e.x-o.x,e.y-o.y)>24*n&&this.fx.lightningArc(o,e,t,320),this.fx.rune(e,t,1.12),this.fx.pillar(e,t,{heightScale:.78,widthScale:.75,duration:640});for(let m of[-1,1]){let p=this.graphics({x:e.x+m*112*n,y:e.y-36*n},15);for(let f=0;f<5;f++){let L=m*(f*14+14)*n;p.lineStyle(4.5*n,863582,.96).strokeRoundedRect(L-9*n,-5*n,18*n,10*n,4*n),p.lineStyle(2*n,f%2?15923711:t.color,1).strokeRoundedRect(L-9*n,-5*n,18*n,10*n,4*n)}this.scene.tweens.add({targets:p,x:e.x,duration:250,ease:"Back.Out",onComplete:()=>this.animate(p,{alpha:0,duration:280,delay:560})})}let h=this.icon("lock",{x:e.x,y:e.y-62*n},46);if(h){let m=h.scaleX,p=h.scaleY;h.setAlpha(0).setScale(m*.45,p*.45),this.scene.tweens.add({targets:h,y:e.y-40*n,scaleX:m,scaleY:p,alpha:1,delay:190,duration:220,ease:"Back.Out",onComplete:()=>{for(let f=0;f<6;f++){let L=f*Math.PI*2/6,I=this.fx.keep(this.scene.add.image(e.x,e.y-40*n,i).setDisplaySize(16*n,16*n).setTint(f%2?16777215:t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(16));this.animate(I,{x:e.x+Math.cos(L)*44*n,y:e.y-40*n+Math.sin(L)*32*n,alpha:0,angle:110,duration:360,ease:"Quad.easeOut"})}this.animate(h,{alpha:0,y:e.y-54*n,duration:280,delay:580})}})}this.fx.badge(e,t,s>1?`Kh\xF3a ${s} l\u01B0\u1EE3t`:"Kh\xF3a l\u01B0\u1EE3t k\u1EBF ti\u1EBFp")})}dice(e,t){if(!e)return;let s=this.unit,o=et(this.scene);this.fx.pillar(e,t,{heightScale:.88,widthScale:.8,duration:640}),this.fx.rune(e,t,1.18);let n=this.fx.keep(this.scene.add.image(e.x,e.y+2*s,o).setDisplaySize(128*s,66*s).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(10.5).setAlpha(.92)),i=n.scaleX,h=n.scaleY;n.setScale(i*.3,h*.3),this.animate(n,{scaleX:i*1.45,scaleY:h*1.45,alpha:0,duration:480,ease:"Cubic.easeOut"});for(let m of[-1,1]){let p=this.graphics({x:e.x,y:e.y-16*s},15).setAngle(-m*120).setScale(.42);p.fillStyle(10244378,1).fillRoundedRect(-16*s,-14*s,32*s,32*s,7*s),p.fillStyle(16774612,1).fillRoundedRect(-16*s,-18*s,32*s,29*s,7*s),p.lineStyle(1.8*s,16762438,1).strokeRoundedRect(-16*s,-18*s,32*s,29*s,7*s),p.fillStyle(9260321,1);for(let f of[-1,1])p.fillCircle(f*6*s,(f*6-3)*s,2.7*s);m>0&&p.fillCircle(0,-3*s,2.7*s),this.scene.tweens.add({targets:p,x:e.x+m*24*s,y:e.y-62*s,scale:1.06,angle:m*14,duration:360,ease:"Back.Out",onComplete:()=>this.animate(p,{y:p.y-20*s,alpha:0,duration:300,delay:540})})}this.fx.badge(e,t,t.label)}transfer(e,t){let s=this.fx.user(e.user_id);if(!s)return;let o=this.unit,n=Ge(this.scene),i=et(this.scene),h=Number(e.total??e.amount??0),m=e.breakdown?.length?e.breakdown:[{from_user_id:e.target_user_id,amount:h}];for(let p of m){let f=this.fx.user(p.from_user_id);if(!f||!(p.amount>0))continue;let L={...t,color:16740434};this.fx.reticle(f,L,580),this.fx.rune(f,L,1.05),this.fx.badge(f,L,`\u2212${this.scene._formatMoney(p.amount)}`);let I={x:f.x,y:f.y-28*o},$={x:s.x,y:s.y-28*o},P=this.fx.keep(this.scene.add.graphics().setDepth(13).setBlendMode(Phaser.BlendModes.ADD)),F=(I.x+$.x)*.5,T=Math.min(I.y,$.y)-86*o,M=[];for(let G=0;G<=16;G++){let H=G/16,c=1-H;M.push({x:c*c*I.x+2*c*H*F+H*H*$.x,y:c*c*I.y+2*c*H*T+H*H*$.y})}P.lineStyle(9*o,16756290,.22).beginPath().moveTo(M[0].x,M[0].y);for(let G=1;G<M.length;G++)P.lineTo(M[G].x,M[G].y);P.strokePath(),P.lineStyle(2.4*o,16774064,.85).beginPath().moveTo(M[0].x,M[0].y);for(let G=1;G<M.length;G++)P.lineTo(M[G].x,M[G].y);P.strokePath(),this.animate(P,{alpha:0,duration:420,delay:460,ease:"Sine.easeOut"});for(let G=0;G<8;G++){let H=this.icon("coin",I,23);if(!H)break;let c=H.scaleX;this.arc(H,I,$,(76+G*8)*o,520,G*44,void 0,V=>{H.setScale(c*(.4+.6*Math.abs(Math.cos(V*Math.PI*2.5))),c)})}}h>0&&this.scene.time.delayedCall(520,()=>{if(!this.scene?.sys?.isActive?.())return;let p=this.fx.keep(this.scene.add.image(s.x,s.y+2*o,i).setDisplaySize(124*o,62*o).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(12.5).setAlpha(.95)),f=p.scaleX,L=p.scaleY;p.setScale(f*.3,L*.3),this.animate(p,{scaleX:f*1.5,scaleY:L*1.5,alpha:0,duration:440,ease:"Cubic.easeOut"});let I=this.fx.keep(this.scene.add.image(s.x,s.y-24*o,n).setDisplaySize(90*o,90*o).setTint(16769126).setBlendMode(Phaser.BlendModes.ADD).setDepth(12.8).setAlpha(.85));this.animate(I,{alpha:0,duration:360,ease:"Quad.easeOut"}),this.fx.badge(s,t,`+${this.scene._formatMoney(h)}`)})}arc(e,t,s,o,n,i=0,h,m){e.setAlpha(0),this.scene.tweens.add({targets:e,alpha:1,ease:"Sine.InOut",duration:n,delay:i,onUpdate:p=>{let f=p.progress;e.setPosition(t.x+(s.x-t.x)*f,t.y+(s.y-t.y)*f-o*Math.sin(f*Math.PI)),m?.(f)},onComplete:()=>{this.fx.remove(e),h?.()}})}dash(e,t,s,o){let n=this.fx.user(e);if(!n||!t||!(s>0))return;let i=this.unit,h=Oe(this.scene);this.fx.rune(n,o,1);let m=this.fx.keep(this.scene.add.graphics().setDepth(9.5).setBlendMode(Phaser.BlendModes.ADD)),p=[],f=n,L=!1,I=0;this.scene.tweens.add({targets:m,alpha:{from:1,to:.78},duration:1200+s*360,onUpdate:()=>{let $=this.fx.user(e);if(!(!$||L)){if(Math.hypot($.x-f.x,$.y-f.y)>5*i&&(p.push(f),p.length>13&&p.shift(),f=$,m.clear(),p.forEach((P,F)=>{let T=p[F+1]||$,M=(F+1)/p.length;m.lineStyle(15*i*M,o.color,.36*M).lineBetween(P.x,P.y,T.x,T.y),m.lineStyle(6*i*M,o.color,.7*M).lineBetween(P.x,P.y,T.x,T.y),m.lineStyle(2.5*i*M,15662335,.96*M).lineBetween(P.x,P.y,T.x,T.y)}),I++,I%3===0)){let P=this.fx.keep(this.scene.add.image($.x,$.y-10*i,h).setDisplaySize(14*i,14*i).setTint(13630206).setBlendMode(Phaser.BlendModes.ADD).setDepth(10));this.animate(P,{y:P.y-18*i,alpha:0,angle:90,duration:280})}p.length&&Math.hypot($.x-t.x,$.y-t.y)<=4*i&&(L=!0,this.fx.hit(t,o,`T\u0103ng t\u1ED1c +${s} \xF4`),this.animate(m,{alpha:0,duration:260}))}},onComplete:()=>this.fx.remove(m)})}tax(e,t,s){e&&(this.fx.reticle(e,t,820),this.scene.time.delayedCall(260,()=>{this.scene?.sys?.isActive?.()&&(this.fx.pillar(e,t,{heightScale:.95,widthScale:.85,duration:760}),this.fx.rune(e,t,1.12),this.fx.badge(e,t,`Ti\u1EC1n thu\xEA \xD7${s}`))}))}refund(e,t,s){if(!e)return;let o=this.unit;this.fx.hit(e,t,s==null?"Khi\xEAn ho\xE0n ti\u1EC1n thu\xEA":`Ho\xE0n +${this.scene._formatMoney(s)}`,{pillar:!0});let n=this.icon("money_bag",{x:e.x,y:e.y-34*o},42);n&&this.animate(n,{y:e.y-84*o,alpha:0,duration:520,delay:260,ease:"Cubic.Out"})}swap(e,t,s){let o=[e,t],n=o.map(m=>this.fx.cell(m));if(!n.every(Boolean))return;let i=this.unit,h=Ge(this.scene);o.forEach((m,p)=>{let f=n[p],L=n[1-p],I={...s,color:p?5691647:s.color},$=this.scene.boardPath[m]?.orb,P=$?.active?{key:$.texture.key,frame:$.frame.name,sx:$.scaleX,sy:$.scaleY}:null,F=$?.visible;this.fx.reticle(f,I,620),this.fx.rune(f,I,1.08);let T=P?this.fx.keep(this.scene.add.image(f.x,f.y-24*i,P.key,P.frame).setScale(P.sx*.94,P.sy*.94).setDepth(15.5)):this.fx.sprite("waterOrb",f.x,f.y-24*i,54*i,15.5)?.setTint(I.color);if(!T){this.fx.hit(L,I,"\u0110\u1ED5i ch\u1EE7 Tinh C\u1EA7u");return}P&&$.setVisible(!1);let M=this.fx.keep(this.scene.add.image(f.x,f.y-24*i,h).setDisplaySize(72*i,72*i).setTint(I.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(15).setAlpha(.82)),G=this.fx.keep(this.scene.add.graphics().setDepth(14.2).setBlendMode(Phaser.BlendModes.ADD)),H=[],c=(p?-52:112)*i;this.arc(T,{x:f.x,y:f.y-25*i},{x:L.x,y:L.y-25*i},c,540,0,()=>{if(this.fx.remove(M),this.fx.remove(G),this.fx.hit(L,I,"\u0110\u1ED5i ch\u1EE7 Tinh C\u1EA7u",{pillar:!0}),!P)return;let V=this.fx.keep(this.scene.add.image(L.x,L.y-25*i,P.key,P.frame).setScale(P.sx,P.sy).setDepth(8));this.scene.tweens.add({targets:V,alpha:0,delay:160,duration:95,onComplete:()=>{this.fx.remove(V),$.active&&$.setVisible(F)}})},V=>{T.setAngle((p?-1:1)*V*36),M.setPosition(T.x,T.y),H.push({x:T.x,y:T.y}),H.length>11&&H.shift(),G.clear();for(let A=1;A<H.length;A++){let b=A/H.length;G.lineStyle(10*i*b,I.color,.34*b).lineBetween(H[A-1].x,H[A-1].y,H[A].x,H[A].y),G.lineStyle(2.5*i*b,16777215,.85*b).lineBetween(H[A-1].x,H[A-1].y,H[A].x,H[A].y)}})})}treasure(e,t,s){if(!e)return;let o=this.unit;this.fx.pillar(e,t,{heightScale:.92,widthScale:.86,duration:720}),this.fx.rune(e,t,1.24);let n=this.icon("chest",{x:e.x,y:e.y-16*o},68);n&&this.animate(n,{y:e.y-78*o,angle:-8,alpha:0,duration:600,delay:300,ease:"Back.In"});for(let i=0;i<10;i++){let h={x:e.x,y:e.y-28*o},m=this.icon("coin",h,22);if(!m)break;this.arc(m,h,{x:e.x+(i-4.5)*13*o,y:e.y-2*o},(56+i%3*20)*o,500,140+i*28)}this.fx.badge(e,t,`+${this.scene._formatMoney(s)}`)}strategy(e,t){let s=this.fx.user(e.user_id),o=this.fx.cell(e.cell_index),i=Number(e.amount)>0?`+${this.scene._formatMoney(e.amount)}`:e.message||t.label;if(i)switch(e.type){case"tarot_build_coupon":this.fx.pillar(o||s,t,{heightScale:.78,widthScale:.72,duration:560}),this.fx.rune(o||s,t,.95),this.fx.badge(o||s,t,i);break;case"tarot_safety_ward":this.protect(o||s,t,null,i);break;case"tarot_liquidation":case"tarot_start_ticket":this.rewardCoin(o,s,t,i);break;case"tarot_balanced_dice":this.fx.pillar(s,t,{heightScale:.76,widthScale:.72,duration:560}),this.fx.rune(s,t,.95),this.fx.badge(s,t,i);break;case"tarot_scholarship":this.rewardCoin(s,s,t,i);break}}rewardCoin(e,t,s,o){let n=e||t,i=t||e;if(!n)return;let h=this.unit;this.fx.rune(n,s,.92);let m=this.icon("coin",n,24),p=()=>this.fx.hit(i,s,o);m?this.arc(m,n,{x:i.x,y:i.y-24*h},36*h,380,0,p):p()}protect(e,t,s,o=s?`B\u1EA3o v\u1EC7 \xB7 ${s} l\u01B0\u1EE3t`:"Khi\xEAn b\u1EA3o v\u1EC7"){e&&(this.fx.reticle(e,t,760),this.scene.time.delayedCall(240,()=>{this.scene?.sys?.isActive?.()&&(this.fx.rune(e,t,1.15),this.fx.crystalDome(e,t,960),this.fx.badge(e,t,o))}))}};var Le=5691647,He=16763480,Ra=6219898,Xe=12944895,Oa=16739159,ve=(a,e,t="",s="water")=>({color:a,glyph:e,label:t,burst:s}),Ke={skip_turn_enemy:ve(9222399,"lock","Kh\xF3a l\u01B0\u1EE3t k\u1EBF ti\u1EBFp"),extra_roll:ve(He,"dice","+1 l\u01B0\u1EE3t tung x\xFAc x\u1EAFc"),steal_cash_percent_done:ve(He,"coin","Thu ti\u1EC1n \u0111\u1ED1i th\u1EE7"),move_forward_range_pending:ve(Le,"speed","T\u0103ng t\u1ED1c ti\u1EBFn \xF4"),move_forward_range:ve(Le,"speed","T\u0103ng t\u1ED1c"),tax_multiplier:ve(Xe,"coin","Nh\xE2n ti\u1EC1n thu\xEA"),recover_house_money:ve(7008420,"shield","Khi\xEAn ho\xE0n ti\u1EC1n thu\xEA"),rent_refunded:ve(7008420,"shield","Ho\xE0n ti\u1EC1n thu\xEA"),destroy_enemy_house:{...ve(Oa,"crack","Gi\u1EA3i t\u1ECFa Tinh C\u1EA7u","fire"),shards:!0},swap_planet:ve(Xe,"swap","\u0110\u1ED5i ch\u1EE7 Tinh C\u1EA7u"),bonus_starting_cash_percent:ve(16767086,"coin","Kho b\xE1u th\u01B0\u1EDFng ti\u1EC1n"),protect_planet_turns:ve(Le,"shield","B\u1EA3o v\u1EC7 Tinh C\u1EA7u"),tarot_build_coupon:ve(4843207,"upgrade","Gi\u1EA3m 15% x\xE2y d\u1EF1ng"),tarot_safety_ward:ve(7657471,"shield","Khi\xEAn H\u1ED9 T\u1ED1ng"),tarot_liquidation:ve(16756577,"coin","Thanh Kho\u1EA3n +60%"),tarot_balanced_dice:ve(13605631,"dice","X\xFAc X\u1EAFc 2\u20135"),tarot_scholarship:ve(16048545,"star","Th\u01B0\u1EDFng H\u1ECDc B\u1ED5ng"),tarot_start_ticket:ve(10025099,"speed","+25% Qua Xu\u1EA5t Ph\xE1t")},Ba={skip_turn_enemy:"Kh\xF3a l\u01B0\u1EE3t k\u1EBF ti\u1EBFp c\u1EE7a \u0111\u1ED1i th\u1EE7",extra_roll:"Nh\u1EADn th\xEAm +1 l\u01B0\u1EE3t tung x\xFAc x\u1EAFc",steal_cash_percent:"Thu tr\u1EF1c ti\u1EBFp % ti\u1EC1n m\u1EB7t c\u1EE7a \u0111\u1ED1i th\u1EE7",steal_cash_percent_done:"Thu tr\u1EF1c ti\u1EBFp % ti\u1EC1n m\u1EB7t c\u1EE7a \u0111\u1ED1i th\u1EE7",move_forward_range:"T\u0103ng t\u1ED1c ti\u1EBFn th\xEAm nhi\u1EC1u \xF4 tr\xEAn b\xE0n c\u1EDD",move_forward_range_pending:"T\u0103ng t\u1ED1c ti\u1EBFn th\xEAm nhi\u1EC1u \xF4 tr\xEAn b\xE0n c\u1EDD",tax_multiplier:"Nh\xE2n h\u1EC7 s\u1ED1 ti\u1EC1n thu\xEA c\xE1c Tinh C\u1EA7u",recover_house_money:"Ho\xE0n tr\u1EA3 ti\u1EC1n thu\xEA \u1EDF l\u1EA7n tr\u1EA3 k\u1EBF ti\u1EBFp",rent_refunded:"Ho\xE0n tr\u1EA3 ti\u1EC1n thu\xEA \u1EDF l\u1EA7n tr\u1EA3 k\u1EBF ti\u1EBFp",destroy_enemy_house:"Ph\xE1 h\u1EE7y ngay 1 Tinh C\u1EA7u c\u1EE7a \u0111\u1ED1i th\u1EE7",swap_planet:"Ho\xE1n \u0111\u1ED5i ch\u1EE7 s\u1EDF h\u1EEFu 2 Tinh C\u1EA7u",bonus_starting_cash_percent:"M\u1EDF r\u01B0\u01A1ng kho b\xE1u nh\u1EADn th\u01B0\u1EDFng ti\u1EC1n m\u1EB7t",protect_planet_turns:"B\u1EADt khi\xEAn b\u1EA3o v\u1EC7 Tinh C\u1EA7u nhi\u1EC1u l\u01B0\u1EE3t",tarot_build_coupon:"Gi\u1EA3m 15% chi ph\xED \u0111\u1EB7t / n\xE2ng Tinh C\u1EA7u l\u01B0\u1EE3t n\xE0y",tarot_safety_ward:"Ch\u1EB7n 1 B\u1EABy \u0110\u1ED9c ho\u1EB7c 1 \u0111\xF2n Qu\xE1i V\u1EADt",tarot_liquidation:"B\xE1n nhanh 1 Tinh C\u1EA7u thu l\u1EA1i 60% v\u1ED1n",tarot_balanced_dice:"M\u1ED7i vi\xEAn x\xFAc x\u1EAFc k\u1EBF ti\u1EBFp ra t\u1EEB 2 \u0111\u1EBFn 5",tarot_scholarship:"Th\u01B0\u1EDFng th\xEAm ti\u1EC1n khi tr\u1EA3 l\u1EDDi \u0111\xFAng \xF4 Th\u1EA7y Gi\xE1o",tarot_start_ticket:"Nh\u1EADn th\xEAm +25% th\u01B0\u1EDFng khi qua Xu\u1EA5t Ph\xE1t"},je={remote_upgrade:ve(He,"upgrade","N\xE2ng Tinh C\u1EA7u Lv2","fire"),fate_choice:ve(Xe,"star","Ch\u1ECDn \xF4 sau khi tung"),dice_bias:ve(Le,"dice","\u0110i\u1EC1u khi\u1EC3n x\xFAc x\u1EAFc"),weaken_cell_rent:ve(Le,"crack","Gi\u1EA3m ti\u1EC1n thu\xEA \xF4"),rent_shield:ve(Le,"shield","Khi\xEAn gi\u1EA3m ti\u1EC1n thu\xEA"),push_back_enemy:ve(Oa,"speed","\u0110\u1EA9y l\xF9i \u0111\u1ED1i th\u1EE7","fire"),curse_enemy:ve(Xe,"crack","Y\u1EC3m L\u1EDDi Nguy\u1EC1n"),soul_mark:ve(Xe,"star","G\u1EAFn D\u1EA5u \u1EA4n Linh H\u1ED3n"),poison_trap:ve(Ra,"poison","\u0110\u1EB7t B\u1EABy \u0110\u1ED9c"),escort_shield:ve(Le,"shield","B\u1EADt Khi\xEAn H\u1ED9 T\u1ED1ng")},Kn={start_bonus_percent:ve(He,"coin"),build_discount_percent:ve(He,"upgrade"),rent_bonus_percent:ve(He,"coin"),rent_discount_percent:ve(Le,"shield"),touch_tax_percent:ve(Xe,"coin"),siphon_rent_percent:ve(Xe,"coin"),revive_cash_percent:ve(Ra,"upgrade"),distill_rage:ve(He,"star","","fire"),decode_omen:ve(Xe,"star"),stand_ground:ve(Le,"shield")},Ga=ve(He,"star");function Ht(a,e,t,s){let o=e==="steal_cash_percent"?"steal_cash_percent_done":e,n=(a==="tarot"?Ke[o]:je[o])||Ga,i=Object.hasOwn(rt,t)?rt[t]:null,h=lt(s);return!i?.color&&!h?n:{...n,color:h?.color?Number.parseInt(h.color.slice(1),16):i?.color??n.color,burst:i?.burst??n.burst,vfx:h,customized:!0}}function na(a){return["remote_upgrade","poison_trap","fate_choice","dice_bias","rent_shield","escort_shield"].includes(a)}var Et=a=>(a.vfx?.scale??100)/100,ze=(a,e)=>Math.round(e*(a.vfx?.duration??100)/100);function Ua(a){for(let e=0;e<16;e++){let t=String(e).padStart(2,"0");a.textures.exists(`fx_water4_${t}`)||a.load.image(`fx_water4_${t}`,`/assets/vfx/water/Water4/Png/water400${t}.png`),a.textures.exists(`fx_flame2_${t}`)||a.load.image(`fx_flame2_${t}`,`/assets/vfx/flame/flame2/png/${t}.png`)}}var jn={water:{prefix:"fx_water4_",start:0,count:16,fps:25,repeat:0},fire:{prefix:"fx_flame2_",start:0,count:16,fps:25,repeat:0},fireArrow:{prefix:"fire_arrow_",start:1,count:8,fps:22,repeat:-1},waterOrb:{prefix:"water_ball_",start:1,count:12,fps:24,repeat:-1}};function tt(a,e,t,s){let o=(n,i=!1)=>{a.beginPath(),n.forEach(([h,m],p)=>p===0?a.moveTo(h*t,m*t):a.lineTo(h*t,m*t)),i&&a.closePath(),a.strokePath()};switch(a.lineStyle(1.9*t,s,1).fillStyle(s,1),e){case"shield":o([[0,-10],[8,-7],[7,2],[4,6],[0,9],[-4,6],[-7,2],[-8,-7]],!0),o([[-3,0],[-1,3],[4,-3]]);break;case"lock":a.beginPath().arc(0,-3*t,5*t,Math.PI,Math.PI*2).strokePath(),a.strokeRoundedRect(-7*t,-3*t,14*t,12*t,3*t).fillCircle(0,3*t,1.6*t);break;case"dice":a.strokeRoundedRect(-8*t,-8*t,16*t,16*t,3*t);for(let n of[-4,0,4])a.fillCircle(n*t,n*t,1.4*t);break;case"speed":for(let n of[-9,-2,5])o([[n,-6],[n+6,0],[n,6]]);break;case"coin":a.strokeCircle(0,0,8.5*t),o([[4,-5],[-3,-5],[-3,5],[4,5]]),o([[-3,0],[2,0]]);break;case"poison":o([[0,-10],[5,-3],[7,1],[6,5],[3,8],[-3,8],[-6,5],[-7,1],[-5,-3]],!0),a.fillCircle(-2.4*t,2*t,1.4*t).fillCircle(2.4*t,2*t,1.4*t);break;case"upgrade":o([[-7,0],[0,-8],[7,0],[3,0],[3,7],[-3,7],[-3,0]],!0);break;case"swap":o([[-9,-4],[9,-4],[5,-8]]),o([[9,4],[-9,4],[-5,8]]);break;case"crack":o([[0,-9],[8,-4],[8,5],[0,9],[-8,5],[-8,-4]],!0),o([[2,-8],[-3,-1],[2,2],[-2,8]]);break;default:o([[0,-10],[3,-3],[9,0],[3,3],[0,10],[-3,3],[-9,0],[-3,-3]],!0)}}var dt=class{constructor(e){this.scene=e,this.live=new Set,this.markers=new Map,this._recentBadges=[],this.tarot=new ct(this),this.updateMarkers=()=>{for(let t of this.markers.values()){let s=t.locate();t.node.setVisible(!!s),s&&t.node.setPosition(s.x,s.y)}},e.events.on("update",this.updateMarkers)}get unit(){return this.scene.minRatio||Math.min(this.scene.scale.width/1920,this.scene.scale.height/1080)}cell(e){let t=e==null?null:this.scene.boardPath?.[Number(e)];return t?{x:t.x*this.scene.scale.width,y:t.y*this.scene.scale.height}:null}user(e){return e==null?null:this.scene._getPlayerPosByUid(e)}playerName(e){if(e==null)return"";let t=Number(e),o=(this.scene.gamePlayers||this.players||[]).find(i=>Number(i?.user_id)===t);return o?.name?o.name:(this.scene.playerPanels||[]).find(i=>Number(i?.userId)===t)?.name||""}keep(e){return this.live.add(e),e}remove(e){if(!(!e||!this.live.delete(e))){try{this.scene.tweens.killTweensOf(e)}catch{}try{e.destroy()}catch{}}}destroy(){this.scene.events.off("update",this.updateMarkers),this._clearActiveTarotShowcase();for(let e of[...this.live])this.remove(e);this.markers.clear(),this._recentBadges=[]}sprite(e,t,s,o,n){let{scene:i}=this,h=jn[e],m=`board_ability_${e}`;if(!i.anims.exists(m)){let L=[];for(let I=h.start;I<h.start+h.count;I++){let $=`${h.prefix}${String(I).padStart(2,"0")}`;i.textures.exists($)&&L.push({key:$})}L.length&&i.anims.create({key:m,frames:L,frameRate:h.fps,repeat:h.repeat})}let p=i.anims.get(m)?.frames?.[0]?.textureKey;if(!p||!i.textures.exists(p))return null;let f=this.keep(i.add.sprite(t,s,p).setDepth(n));return f.setScale(o/Math.max(1,f.width)).play(m)}rune(e,t,s=1){if(!e)return;let{scene:o,unit:n}=this,i=ta(o),h=Ge(o),m=112*s*n*Et(t),p=m*.5,f=this.keep(o.add.image(e.x,e.y+4*n,h).setDisplaySize(m*1.15,p*1.25).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(8.8).setAlpha(.55)),L=f.scaleX,I=f.scaleY;f.setScale(L*.45,I*.45),o.tweens.add({targets:f,scaleX:L*1.35,scaleY:I*1.35,alpha:0,duration:ze(t,680),ease:"Quad.easeOut",onComplete:()=>this.remove(f)});let $=this.keep(o.add.image(e.x,e.y+4*n,i).setDisplaySize(m,p).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(9.2).setAlpha(.95)),P=$.scaleX,F=$.scaleY;$.setScale(P*.42,F*.42),o.tweens.add({targets:$,scaleX:P*1.36,scaleY:F*1.36,alpha:0,duration:ze(t,720),ease:"Quad.easeOut",onComplete:()=>this.remove($)})}reticle(e,t,s=640){if(!e)return;let{scene:o,unit:n}=this,i=Ea(o),h=104*n,m=54*n,p=this.keep(o.add.image(e.x,e.y+2*n,i).setDisplaySize(h,m).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(11.5).setAlpha(0)),f=p.scaleX,L=p.scaleY;p.setScale(f*1.55,L*1.55),o.tweens.add({targets:p,alpha:.96,scaleX:f*.96,scaleY:L*.96,duration:210,ease:"Back.easeOut",onComplete:()=>{p?.active&&o.tweens.add({targets:p,scaleX:f*1.18,scaleY:L*1.18,alpha:0,duration:Math.max(240,s-210),delay:120,ease:"Cubic.easeIn",onComplete:()=>this.remove(p)})}})}pillar(e,t,{heightScale:s=1,widthScale:o=1,duration:n=660}={}){if(!e)return;let{scene:i}=this,h=this.unit*Et(t),m=Aa(i,"white"),p=Oe(i),f=112*o*h,L=240*s*h,I=this.keep(i.add.image(e.x,e.y+12*h,m).setOrigin(.5,1).setDisplaySize(f,L).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(10.5).setAlpha(0)),$=I.scaleX,P=I.scaleY;I.setScale($*.28,P*.88);let F=this.keep(i.add.image(e.x,e.y+10*h,m).setOrigin(.5,1).setDisplaySize(f*.42,L*.96).setTint(16777215).setBlendMode(Phaser.BlendModes.ADD).setDepth(10.8).setAlpha(0)),T=F.scaleX,M=F.scaleY;F.setScale(T*.25,M*.88),i.tweens.add({targets:I,alpha:.9,scaleX:$*1.15,scaleY:P,duration:140,ease:"Cubic.easeOut",onComplete:()=>{I?.active&&i.tweens.add({targets:I,alpha:0,scaleX:$*.48,duration:ze(t,Math.max(260,n-140)),delay:90,ease:"Sine.easeIn",onComplete:()=>this.remove(I)})}}),i.tweens.add({targets:F,alpha:.82,scaleX:T*1.05,scaleY:M,duration:120,ease:"Cubic.easeOut",onComplete:()=>{F?.active&&i.tweens.add({targets:F,alpha:0,scaleX:T*.25,duration:ze(t,Math.max(220,n-180)),delay:70,ease:"Sine.easeIn",onComplete:()=>this.remove(F)})}});for(let G=0;G<6;G++){let H=e.x+Phaser.Math.FloatBetween(-26,26)*o*h,c=e.y+Phaser.Math.FloatBetween(-10,6)*h,V=Phaser.Math.FloatBetween(12,20)*h,A=this.keep(i.add.image(H,c,p).setDisplaySize(V,V).setTint(G%2===0?16777215:t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(12.2).setAlpha(.95));i.tweens.add({targets:A,y:c-Phaser.Math.FloatBetween(90,175)*s*h,x:H+Phaser.Math.FloatBetween(-14,14)*h,angle:110,alpha:0,duration:480+G*55,delay:G*32,ease:"Cubic.easeOut",onComplete:()=>this.remove(A)})}}crystalDome(e,t,s=880){if(!e)return;let{scene:o}=this,n=this.unit*Et(t),i=Ha(o),h=Oe(o),m=104*n,p=e.y-34*n,f=this.keep(o.add.image(e.x,p,i).setDisplaySize(m,m*1.06).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(12.5).setAlpha(0)),L=f.scaleX,I=f.scaleY;f.setScale(L*.35,I*.35);let $=this.keep(o.add.graphics().setPosition(e.x,p).setDepth(13).setAlpha(0).setScale(.6));tt($,"shield",1.55*n,15531775),o.tweens.add({targets:f,alpha:.92,scaleX:L*1.06,scaleY:I*1.06,duration:240,ease:"Back.easeOut",onComplete:()=>{f?.active&&o.tweens.add({targets:f,scaleX:L*1.18,scaleY:I*1.18,alpha:0,duration:ze(t,Math.max(280,s-240)),delay:240,ease:"Sine.easeIn",onComplete:()=>this.remove(f)})}}),o.tweens.add({targets:$,alpha:.95,scaleX:1,scaleY:1,duration:220,ease:"Back.easeOut",onComplete:()=>{$?.active&&o.tweens.add({targets:$,y:p-12*n,alpha:0,duration:320,delay:280,ease:"Sine.easeIn",onComplete:()=>this.remove($)})}});for(let P=0;P<5;P++){let F=P*Math.PI*2/5-Math.PI/2,T=e.x+Math.cos(F)*38*n,M=p+Math.sin(F)*34*n,G=this.keep(o.add.image(T,M,h).setDisplaySize(16*n,16*n).setTint(14744831).setBlendMode(Phaser.BlendModes.ADD).setDepth(13.2).setAlpha(0));o.tweens.add({targets:G,alpha:{from:0,to:.95},y:M-16*n,angle:90,duration:360,delay:80+P*50,yoyo:!0,ease:"Sine.easeInOut",onComplete:()=>this.remove(G)})}}lightningArc(e,t,s,o=340){if(!e||!t)return;let{scene:n,unit:i}=this,h=this.keep(n.add.graphics().setDepth(15).setBlendMode(Phaser.BlendModes.ADD)),m=()=>{h?.active&&(h.clear(),La(h,e.x,e.y-26*i,t.x,t.y-22*i,{S:i,spread:32,steps:4,outerColor:s.color,midColor:s.color,coreColor:16776946,thickness:.9,branches:2}))};m();let p=n.time.addEvent({delay:65,repeat:3,callback:m});n.tweens.add({targets:h,alpha:0,duration:o,ease:"Cubic.easeOut",onComplete:()=>{try{p?.destroy()}catch{}this.remove(h)}})}badge(e,t,s){if(!e||!s)return;let{scene:o,unit:n}=this,i=Date.now();this._recentBadges=this._recentBadges.filter(G=>i-G.t<1250);let h=o.add.text(0,0,String(s),{fontFamily:"Signika, Arial, sans-serif",fontSize:`${Math.max(12.5,Math.round(17.5*n))}px`,fontStyle:"bold",color:"#fffbf0",stroke:"#041024",strokeThickness:Math.max(2.5,3*n),resolution:2}).setOrigin(0,.5),m=32*n,p=14*n,f=Math.round(Math.max(88*n,m+h.width+p)),L=Math.round(Math.max(30*n,h.height+12*n)),I=Math.min(o.scale.width-f/2-8,Math.max(f/2+8,e.x)),$=Math.max(96*n,e.y-114*n);for(let G of this._recentBadges)Math.abs(G.x-I)<110*n&&Math.abs(G.y-$)<34*n&&($=Math.max(84*n,G.y-38*n));this._recentBadges.push({x:I,y:$,t:i});let P=Da(o,f,L,t.color),F=this.keep(o.add.container(I,$+10*n).setDepth(95).setAlpha(0).setScale(.84)),T=o.add.image(0,0,P.key).setDisplaySize(P.w,P.h),M=o.add.graphics().setPosition(-f/2+18*n,0);tt(M,t.glyph,.78*n,t.color),h.setPosition(-f/2+m,0),F.add([T,M,h]),o.tweens.add({targets:F,y:$,alpha:1,scaleX:1,scaleY:1,duration:180,ease:"Back.easeOut",onComplete:()=>{F?.active&&o.tweens.add({targets:F,y:$-16*n,alpha:0,duration:300,delay:1420,ease:"Sine.easeIn",onComplete:()=>this.remove(F)})}})}hit(e,t,s=t.label,o={}){if(!e)return;let{scene:n}=this,i=this.unit*Et(t),h=Oe(n),m=t.vfx?.impact||"auto";if((m==="auto"||m==="rune")&&this.rune(e,t,o.runeSize||1.08),(m==="pillar"||m==="auto"&&o.pillar)&&this.pillar(e,t,{heightScale:.92,widthScale:.88,duration:640}),m==="auto"||m==="pulse"){let I=136*i,$=this.keep(n.add.image(e.x,e.y+2*i,et(n)).setDisplaySize(I,I*.52).setTint(t.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(10.2).setAlpha(.95)),{scaleX:P,scaleY:F}=$;$.setScale(P*.28,F*.28),n.tweens.add({targets:$,scaleX:P*1.48,scaleY:F*1.48,alpha:0,duration:ze(t,460),ease:"Cubic.easeOut",onComplete:()=>this.remove($)})}let p=this.sprite(t.burst,e.x,e.y-18*i,164*i,10.6);if(p&&(t.burst==="water"&&t.color!==Le?p.setTintFill(t.color):p.setTint(t.color),p.setAlpha(.84),p.anims.timeScale=100/(t.vfx?.duration??100),p.once("animationcomplete",()=>this.remove(p))),(m==="dome"||t.glyph==="shield")&&this.crystalDome(e,t,840),["dice","lock","poison","upgrade","swap","star","crack"].includes(t.glyph)){let I=e.y-50*i,$=this.keep(n.add.graphics().setPosition(e.x,I+12*i).setDepth(14).setScale(.45));$.fillStyle(464944,.92).fillCircle(0,0,18*i),$.lineStyle(2*i,t.color,.98).strokeCircle(0,0,18*i),tt($,t.glyph,1.05*i,t.color),n.tweens.add({targets:$,y:I,scale:1.15,duration:210,ease:"Back.Out",onComplete:()=>{$?.active&&n.tweens.add({targets:$,y:I-22*i,alpha:0,duration:360,delay:240,onComplete:()=>this.remove($)})}})}let f=t.shards,L=t.vfx?.particles??8;for(let I=0;I<L;I++){let $=I*Math.PI*2/L+(Math.random()-.5)*.25,P=(54+Math.random()*26)*i,F=I%2===0?16775388:t.color;if(f){let T=this.keep(n.add.triangle(e.x,e.y-18*i,0,0,12*i,-5*i,5*i,11*i,F,.95).setDepth(12.5).setAngle(I*45));n.tweens.add({targets:T,x:e.x+Math.cos($)*P*1.15,y:e.y-18*i+Math.sin($)*P*.72,angle:I*110+180,alpha:0,duration:ze(t,480+I*24),ease:"Cubic.easeOut",onComplete:()=>this.remove(T)})}else{let T=(14+I%3*4)*i,M=this.keep(n.add.image(e.x,e.y-14*i,h).setDisplaySize(T,T).setTint(F).setBlendMode(Phaser.BlendModes.ADD).setDepth(12.5));n.tweens.add({targets:M,x:e.x+Math.cos($)*P,y:e.y-16*i+Math.sin($)*P*.66,angle:135,alpha:0,duration:ze(t,460+I*24),ease:"Cubic.easeOut",onComplete:()=>this.remove(M)})}}s&&this.badge(e,t,s)}travel(e,t,s,o=s.label,n,i={}){if(!t)return;let h=()=>{n?.(),i.lightning&&e&&this.lightningArc(e,t,s,320),this.hit(t,s,o,i)};if(!e||Math.hypot(t.x-e.x,t.y-e.y)<22*this.unit){this.reticle(t,s,420),h();return}let{scene:m,unit:p}=this,f=s.burst==="fire",L=e.x,I=e.y-24*p,$=t.x,P=t.y-18*p;this.rune(e,s,.78),this.reticle(t,s,560);let F=Ge(m),T=Oe(m),M=this.keep(m.add.image(L,I,F).setDisplaySize(54*p,54*p).setTint(s.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(14.2).setAlpha(.92)),G=this.sprite(f?"fireArrow":"waterOrb",L,I,62*p,14.5);G&&G.setTint(s.color).setAlpha(.95);let H=this.keep(m.add.graphics().setDepth(13.5).setBlendMode(Phaser.BlendModes.ADD)),c=[],V=(L+$)*.5,A=Math.min(I,P)-Math.min(130*p,Math.max(58*p,Math.hypot($-L,P-I)*.24)),b={t:0},B=0;m.tweens.add({targets:b,t:1,duration:430,ease:"Sine.easeInOut",onUpdate:()=>{let y=b.t,u=1-y,S=u*u*L+2*u*y*V+y*y*$,g=u*u*I+2*u*y*A+y*y*P;if(M.setPosition(S,g),G?.active){let l=c[c.length-1];G.setPosition(S,g),f&&l&&G.setRotation(Math.atan2(g-l.y,S-l.x)+Math.PI)}c.push({x:S,y:g}),c.length>13&&c.shift(),H.clear();for(let l=1;l<c.length;l++){let d=l/c.length,r=c[l-1],v=c[l];H.lineStyle(12*p*d,s.color,.26*d).lineBetween(r.x,r.y,v.x,v.y),H.lineStyle(5*p*d,s.color,.65*d).lineBetween(r.x,r.y,v.x,v.y),H.lineStyle(2*p*d,16776949,.92*d).lineBetween(r.x,r.y,v.x,v.y)}if(B++,B%3===0){let l=Phaser.Math.FloatBetween(11,17)*p,d=this.keep(m.add.image(S+Phaser.Math.FloatBetween(-6,6)*p,g+Phaser.Math.FloatBetween(-6,6)*p,T).setDisplaySize(l,l).setTint(B%6===0?16777215:s.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(13.8).setAlpha(.85));m.tweens.add({targets:d,y:d.y-16*p,alpha:0,angle:90,duration:280,ease:"Quad.easeOut",onComplete:()=>this.remove(d)})}},onComplete:()=>{this.remove(M),G&&this.remove(G),this.remove(H),h()}})}announce({kind:e,title:t,name:s,detail:o,icon:n,profile:i}){if(!t)return;let{scene:h,unit:m}=this;this.remove(this.banner);let p=Math.round(166*m),f=Math.round(Math.min(590*m,h.scale.width-28)),L=Math.round(o?92*m:78*m),I=aa(h,f,L,i.color),$=this.keep(h.add.container(h.scale.width/2,p-12*m).setDepth(178).setAlpha(0));this.banner=$;let P=h.add.image(0,0,I.key).setDisplaySize(I.w,I.h),F=Ge(h),T=-f*.3,M=h.add.image(T,0,F).setDisplaySize(76*m,76*m).setTint(i.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(.75),G=h.add.graphics().setPosition(T,0);G.fillStyle(464946,.94).fillCircle(0,0,27*m),G.lineStyle(2.4*m,i.color,1).strokeCircle(0,0,27*m),G.lineStyle(1.2*m,16775382,.85).strokeCircle(0,0,24*m);let H;h.textures.exists(n||"")?(H=h.add.image(T,0,n),H.setScale(Math.min(40*m/Math.max(1,H.width),40*m/Math.max(1,H.height)))):(H=h.add.graphics().setPosition(T,0),tt(H,i.glyph,1.45*m,i.color));let c=T+40*m,V=f*.68-46*m,A=(u,S,g,l,d="#041026")=>{let r=h.add.text(c,S*m,String(u||""),{fontFamily:"Signika, Arial, sans-serif",fontSize:`${Math.max(11,Math.round(g*m))}px`,fontStyle:"bold",color:l,stroke:d,strokeThickness:Math.max(2,Math.round(3*m)),resolution:2}).setOrigin(0,.5);return r.width>V&&r.setScale(V/Math.max(1,r.width),1),r},b=`#${(i.color||He).toString(16).padStart(6,"0")}`,B=s?`${e}  \u2022  ${s}`:e,y=[P,M,G,H,A(B,o?-25:-19,13.5,b),A(String(t).toUpperCase(),o?-1:7,23,"#fff8d6","#2b1200")];o&&y.push(A(o,24,14.5,"#bae6fd")),$.add(y),h.tweens.add({targets:$,y:p,alpha:1,duration:210,ease:"Back.easeOut",onComplete:()=>{$?.active&&h.tweens.add({targets:$,alpha:0,y:p-10*m,duration:260,delay:1380,ease:"Sine.easeIn",onComplete:()=>this.remove($)})}})}_ensureTarotShowcaseTextures(){let{scene:e}=this,t="vfx_tarot_showcase_rays_v2";if(!e.textures.exists(t)){let i=e.textures.createCanvas(t,380,380),h=i.getContext(),m=h.createRadialGradient(190,190,14,190,190,380*.48);m.addColorStop(0,"rgba(255, 252, 224, 0.94)"),m.addColorStop(.35,"rgba(255, 212, 92, 0.54)"),m.addColorStop(.7,"rgba(255, 170, 44, 0.16)"),m.addColorStop(1,"rgba(255, 170, 44, 0)"),h.fillStyle=m,h.fillRect(0,0,380,380);let p=14;for(let f=0;f<p;f++){let L=f*Math.PI*2/p,I=.1,$=h.createRadialGradient(190,190,18,190,190,380*.49);$.addColorStop(0,"rgba(255, 252, 226, 0.56)"),$.addColorStop(.6,"rgba(255, 218, 108, 0.18)"),$.addColorStop(1,"rgba(255, 218, 108, 0)"),h.fillStyle=$,h.beginPath(),h.moveTo(190,190),h.arc(190,190,380*.49,L-I,L+I),h.closePath(),h.fill()}i.refresh()}return{raysKey:t,starKey:Oe(e)}}_clearActiveTarotShowcase(){if(this._tarotShowcaseTimer){try{this._tarotShowcaseTimer.remove(!1)}catch{}this._tarotShowcaseTimer=null}this._tarotShowcaseObjs&&(this._tarotShowcaseObjs.forEach(e=>{try{this.scene.tweens.killTweensOf(e),this.remove(e)}catch{}}),this._tarotShowcaseObjs=null)}tarotUsed(e){let{scene:t,unit:s}=this,i=t.playerPanels?.find(M=>Number(M.userId)===Number(e.user_id))?.tarotSlots?.find(M=>Number(M.tarotId)===Number(e.tarot_id))?.icon?.texture?.key,h=Number(e.tarot_id||0),m=Number(e.tarot_level||1),p=m>=2?e.art_lv2:e.art_lv1,f=wa(h,m,!0,e),L=i&&i!=="tarot_slot_empty"&&t.textures.exists(i)?i:t.textures.exists(f)?f:!p&&t.textures.exists(`tarot_${h}`)?`tarot_${h}`:f,I=e.effect_type,$=I==="steal_cash_percent"?"steal_cash_percent_done":I,P=Ht("tarot",$,e.fx_type,e.fx_config);P.customized&&this.hit(this.user(e.user_id),P,"");let F=Ba[I]||Ba[$]||P.label||"",T=M=>{if(!t?.sys?.isActive?.())return;this._clearActiveTarotShowcase();let{width:G,height:H}=t.scale,c=G*.5,V=H*.36,A=242,b=[],B=se=>(b.push(se),this.keep(se));this._tarotShowcaseObjs=b;let{raysKey:y,starKey:u}=this._ensureTarotShowcaseTextures(),S=Ge(t),g=et(t),l=Number(e.user_id)===Number(t._myUserId?.()),d=P.color||He,r=B(t.add.rectangle(c,H*.5,G+8,H+8,264988,.28).setDepth(A).setAlpha(0));t.tweens.add({targets:r,alpha:1,duration:150,ease:"Quad.easeOut"});let v=Math.round(330*s),x=B(t.add.image(c,V,y).setDisplaySize(v,v).setBlendMode(Phaser.BlendModes.ADD).setTint(d).setDepth(A+1).setAlpha(0)),k=x.scaleX,w=x.scaleY;x.setScale(k*.35,w*.35),t.tweens.add({targets:x,alpha:.9,scaleX:k,scaleY:w,duration:240,ease:"Back.easeOut"}),t.tweens.add({targets:x,angle:56,duration:1300,ease:"Linear"});let E=Math.round(216*s),q=Math.round(E*.72),K=B(t.add.container(c,V).setDepth(A+3).setScale(.28).setAlpha(0)),X=t.add.image(0,0,S).setDisplaySize(q*1.65,E*1.48).setTint(d).setBlendMode(Phaser.BlendModes.ADD).setAlpha(.75),te=t.add.graphics();if(te.lineStyle(3.2*s,16773810,.96),te.strokeRoundedRect(-q/2-3*s,-E/2-3*s,q+6*s,E+6*s,14*s),K.add([X,te]),M&&t.textures.exists(M)){let se=t.add.image(0,0,M).setOrigin(.5),re=Math.min(q/Math.max(1,se.width),E/Math.max(1,se.height));se.setScale(re),K.add(se)}else{let se=t.add.graphics();se.fillStyle(794946,.96),se.fillRoundedRect(-q/2,-E/2,q,E,12*s);let re=t.add.text(0,0,String(e.tarot_name||"TH\u1EBA B\xC0I"),{fontFamily:"Signika",fontSize:`${Math.round(20*s)}px`,fontStyle:"bold",color:"#ffe066",align:"center",wordWrap:{width:q-18*s}}).setOrigin(.5);K.add([se,re])}let le=t.add.rectangle(-q*.75,0,28*s,E*1.35,16777215,.45).setAngle(20).setBlendMode(Phaser.BlendModes.ADD);K.add(le),t.tweens.add({targets:le,x:q*.85,alpha:{from:.5,to:0},delay:200,duration:460,ease:"Cubic.easeOut"}),t.tweens.add({targets:K,scaleX:1,scaleY:1,alpha:1,duration:260,ease:"Back.easeOut",onComplete:()=>{K?.active&&t.tweens.add({targets:K,scaleX:1.035,scaleY:1.035,duration:360,yoyo:!0,ease:"Sine.easeInOut"})}});let _=`${e.name||(l?"B\u1EA1n":"\u0110\u1ED1i th\u1EE7")}  \u2022  ${String(e.tarot_name||"TH\u1EBA B\xC0I").toUpperCase()}`,O=Math.round(V+E/2+44*s),N=Math.round(Math.min(G*.82,Math.max(460*s,_.length*13*s+130*s))),oe=Math.round(F?66*s:44*s),J=aa(t,N,oe,l?He:d),ie=B(t.add.image(c,O,J.key).setDisplaySize(J.w,J.h).setDepth(A+4).setAlpha(0)),ae=B(t.add.text(c,F?O-12*s:O,_,{fontFamily:"Signika, Arial, sans-serif",fontSize:`${Math.max(15,Math.round(18*s))}px`,fontStyle:"bold",color:l?"#fff4b8":"#c7f2ff",stroke:"#061124",strokeThickness:Math.max(3,Math.round(3.6*s)),resolution:2}).setOrigin(.5).setDepth(A+5).setAlpha(0)),Q=[ie,ae];if(F){let se=B(t.add.text(c,O+14*s,F,{fontFamily:"Signika, Arial, sans-serif",fontSize:`${Math.max(13,Math.round(14.5*s))}px`,fontStyle:"bold",color:"#e2f6ff",stroke:"#041024",strokeThickness:Math.max(2,Math.round(2.8*s)),resolution:2}).setOrigin(.5).setDepth(A+5).setAlpha(0));Q.push(se)}t.tweens.add({targets:Q,alpha:1,duration:220,delay:80,ease:"Quad.easeOut"}),[[-.56,-.44,1],[.58,-.38,.9],[-.62,.08,.85],[.6,.14,1.05],[-.48,.48,.8],[.5,.46,.95],[.02,-.58,1.1],[-.18,.56,.75]].forEach(([se,re,de],ge)=>{let ce=c+se*q,me=V+re*E,be=B(t.add.image(ce,me,u).setDisplaySize(28*s*de,28*s*de).setBlendMode(Phaser.BlendModes.ADD).setDepth(A+5).setAlpha(0)),_e=be.scaleX,ke=be.scaleY;be.setScale(_e*.2,ke*.2),t.tweens.add({targets:be,alpha:{from:0,to:.96},scaleX:_e,scaleY:ke,angle:90,delay:100+ge*45,duration:320,yoyo:!0,repeat:1,ease:"Sine.easeInOut"})}),this._tarotShowcaseTimer=t.time.delayedCall(840,()=>{if(!t?.sys?.isActive?.())return;let se=B(t.add.image(c,V,g).setDisplaySize(160*s,160*s).setTint(d).setBlendMode(Phaser.BlendModes.ADD).setDepth(A+6).setAlpha(.95)),re=se.scaleX,de=se.scaleY;se.setScale(re*.3,de*.3),t.tweens.add({targets:se,scaleX:re*2.5,scaleY:de*2.5,alpha:0,duration:360,ease:"Cubic.easeOut"});for(let ce=0;ce<12;ce++){let me=ce*Math.PI*2/12+(Math.random()-.5)*.22,be=(115+Math.random()*85)*s,_e=B(t.add.image(c,V,u).setDisplaySize(24*s,24*s).setTint(ce%2===0?16777215:d).setBlendMode(Phaser.BlendModes.ADD).setDepth(A+6)),ke=_e.scaleX,j=_e.scaleY;t.tweens.add({targets:_e,x:c+Math.cos(me)*be,y:V+Math.sin(me)*be,scaleX:ke*.15,scaleY:j*.15,alpha:0,angle:180,duration:380+Math.random()*140,ease:"Cubic.easeOut"})}let ge=this.user(e.user_id);ge&&this.travel({x:c,y:V},ge,P,"",null,{runeSize:.9}),t.tweens.add({targets:K,scaleX:1.22,scaleY:1.22,alpha:0,duration:280,ease:"Quad.easeIn"}),t.tweens.add({targets:[r,x,...Q],alpha:0,duration:300,ease:"Quad.easeIn",onComplete:()=>this._clearActiveTarotShowcase()})})};if(L&&t.textures.exists(L))T(L);else if(h>0&&t.load){let M=f;t.load.image(M,De(h,m,!0,e)),t.load.once(`filecomplete-image-${M}`,()=>T(M)),t.load.once("loaderror",()=>T(null)),t.load.start()}else T(null)}destroyPlanet(e){let t=this.cell(e.index);if(!t)return;let{scene:s,unit:o}=this,n=e.orb,i=n?.active?this.keep(s.add.image(n.x,n.y,n.texture.key,n.frame.name).setScale(n.scaleX,n.scaleY).setDepth(8).setAlpha(n.alpha)):null,h={x:t.x-110*o,y:Math.max(20,t.y-230*o)};this.reticle(t,Ke.destroy_enemy_house,920),s.time.delayedCall(340,()=>{s?.sys?.isActive?.()&&this.travel(h,t,Ke.destroy_enemy_house,"Gi\u1EA3i t\u1ECFa Tinh C\u1EA7u!",()=>{this.pillar(t,Ke.destroy_enemy_house,{heightScale:1.15,widthScale:1.05,duration:680});try{s.cameras?.main?.shake?.(160,.0028)}catch{}i?.active&&(i.setTintFill(16766608),s.tweens.add({targets:i,scaleX:i.scaleX*1.32,scaleY:i.scaleY*1.32,alpha:0,duration:240,onComplete:()=>this.remove(i)}))},{lightning:!0})})}tarotEvent(e){let t=Ke[e.type];if(!t||e.type==="extra_roll"&&e.source!=="tarot")return!1;let s=this.user(e.user_id);switch(e.type){case"skip_turn_enemy":this.rune(s,t,.72),this.tarot.lock(this.user(e.target_user_id),t,e.skip_count,s);break;case"extra_roll":this.tarot.dice(s,t);break;case"move_forward_range_pending":this.pillar(s,t,{heightScale:.78,widthScale:.75,duration:540}),this.rune(s,t,1.05),this.badge(s,t,t.label);break;case"move_forward_range":this.tarot.dash(e.user_id,this.cell(e.dest_index),e.steps,t);break;case"tax_multiplier":for(let o of e.cells||[])this.tarot.tax(this.cell(o.index),t,o.multiplier);break;case"steal_cash_percent_done":case"destroy_enemy_house":break;case"swap_planet":this.tarot.swap(e.my_cell_index,e.enemy_cell_index,t);break;case"protect_planet_turns":this.rune(s,t,.72),this.tarot.protect(this.cell(e.cell_index),t,e.turns);break;case"bonus_starting_cash_percent":this.tarot.treasure(s,t,e.bonus);break;case"recover_house_money":this.tarot.refund(s,t);break;case"rent_refunded":this.tarot.refund(s,t,e.amount);break;case"tarot_build_coupon":case"tarot_safety_ward":case"tarot_balanced_dice":case"tarot_liquidation":case"tarot_scholarship":case"tarot_start_ticket":this.tarot.strategy(e,t);break}return!0}tarotTransfer(e){this.tarot.transfer(e,Ke.steal_cash_percent_done)}active(e){let t=e.active_type,s=Ht("active",t,e.fx_type,e.fx_config),o=`skill_icon_${Ct(t,"active")}`,n=this.user(e.user_id),h=["remote_upgrade","weaken_cell_rent","poison_trap"].includes(t)?this.cell(e.target_cell_index):this.user(e.target_user_id)||n,m=this.playerName(e.target_user_id),p=e.target_cell_index!=null?`\xF4 #${Number(e.target_cell_index)+1}`:"Tinh C\u1EA7u",f=s.label,L="";if(e.visual_outcome==="blocked")f="\u0110\xE3 b\u1ECB ch\u1EB7n!",L=m?`\u2192 ${m} \u0111\xE3 ch\u1EB7n chi\xEAu th\xE0nh c\xF4ng!`:"\u2192 Chi\xEAu \u0111\xE3 b\u1ECB khi\xEAn ch\u1EB7n!";else if(t==="dice_bias")f=e.visual_outcome==="high"?"X\xFAc x\u1EAFc Cao (8\u201312)":e.visual_outcome==="low"?"X\xFAc x\u1EAFc Th\u1EA5p (2\u20136)":"\u0110\u1ED5i t\u1EA7m x\xFAc x\u1EAFc",L=`\u2192 ${f}`;else if(t==="push_back_enemy"){let P=Number(e.visual_steps||2);f=`\u0110\u1EA9y l\xF9i ${P} \xF4`,L=m?`\u2192 \u0110\u1EA9y l\xF9i ${m} ${P} \xF4`:`\u2192 \u0110\u1EA9y l\xF9i \u0111\u1ED1i th\u1EE7 ${P} \xF4`}else t==="curse_enemy"?(f="Y\u1EC3m L\u1EDDi Nguy\u1EC1n (2 l\u01B0\u1EE3t)",L=m?`\u2192 Y\u1EC3m L\u1EDDi Nguy\u1EC1n l\xEAn ${m} (+chi ph\xED)`:"\u2192 Y\u1EC3m L\u1EDDi Nguy\u1EC1n l\xEAn \u0111\u1ED1i th\u1EE7"):t==="soul_mark"?(f="G\u1EAFn D\u1EA5u \u1EA4n (2 l\u01B0\u1EE3t)",L=m?`\u2192 G\u1EAFn D\u1EA5u \u1EA4n l\xEAn ${m} (h\xFAt th\xEAm thu\u1EBF)`:"\u2192 G\u1EAFn D\u1EA5u \u1EA4n l\xEAn \u0111\u1ED1i th\u1EE7"):t==="remote_upgrade"?(f="N\xE2ng Tinh C\u1EA7u Lv2",L=`\u2192 N\xE2ng c\u1EA5p nhanh ${p} l\xEAn C\u1EA5p 2`):t==="weaken_cell_rent"?(f="Gi\u1EA3m ti\u1EC1n thu\xEA (2 l\u01B0\u1EE3t)",L=`\u2192 Gi\u1EA3m m\u1EA1nh ti\u1EC1n thu\xEA ${p} trong 2 l\u01B0\u1EE3t`):t==="poison_trap"?(f="\u0110\u1EB7t B\u1EABy \u0110\u1ED9c (3 l\u01B0\u1EE3t)",L=`\u2192 \u0110\u1EB7t B\u1EABy \u0110\u1ED9c \u1EA9n tr\xEAn ${p}`):t==="rent_shield"?(f="Khi\xEAn gi\u1EA3m thu\xEA (2 l\u01B0\u1EE3t)",L="\u2192 Gi\u1EA3m ti\u1EC1n thu\xEA ph\u1EA3i tr\u1EA3 trong 2 l\u01B0\u1EE3t"):t==="escort_shield"?(f=e.visual_outcome==="cleansed"?"\u0110\xE3 g\u1EE1 hi\u1EC7u \u1EE9ng x\u1EA5u":"B\u1EADt Khi\xEAn H\u1ED9 T\u1ED1ng",L=e.visual_outcome==="cleansed"?"\u2192 G\u1EE1 s\u1EA1ch hi\u1EC7u \u1EE9ng b\u1EA5t l\u1EE3i & t\u1EA1o khi\xEAn":"\u2192 Ch\u1EB7n 1 chi\xEAu b\u1EA5t l\u1EE3i k\u1EBF ti\u1EBFp"):t==="fate_choice"&&(f="Ch\u1ECDn \xF4 sau khi tung",L="\u2192 T\u1EF1 ch\u1ECDn \u0111i\u1EC3m d\u1EEBng sau khi tung x\xFAc x\u1EAFc");if(this.announce({kind:"CHI\xCAU N\u1ED8",title:e.skill_name,name:e.name,detail:L,icon:o,profile:s}),n&&(this.pillar(n,s,{heightScale:.92,widthScale:.86,duration:600}),this.rune(n,s,1.15)),e.visual_outcome==="blocked"){h&&h!==n&&this.travel(n,h,je.escort_shield,"Khi\xEAn \u0111\xE3 ch\u1EB7n chi\xEAu!",()=>{this.crystalDome(h,je.escort_shield,820)});return}let I=["push_back_enemy","curse_enemy","soul_mark","weaken_cell_rent"].includes(t),$=na(t);h&&this.travel(n,h,s,f,()=>{if(t==="push_back_enemy")try{this.scene.cameras?.main?.shake?.(140,.0024)}catch{}},{lightning:I,pillar:$})}passive(e,t){let s=Kn[e.passive_type||t]||Ga,o=this.user(e.user_id);if(e.phase==="armed"){this.pillar(o,s,{heightScale:.72,widthScale:.68,duration:520}),this.rune(o,s,.92),this.badge(o,s,"N\u1ED9i t\u1EA1i \u0111\xE3 b\u1EADt");return}let n=Number(e.amount||0),i=this.scene._formatMoney(n),h={rage:`+${n} N\u1ED9`,steps:`Ch\u1EB7n ${n} \xF4 l\xF9i`,saving:`Ti\u1EBFt ki\u1EC7m ${i}`},m=e.label||(n>0?h[e.unit]||`+${i}`:e.passive_name);this.hit(this.cell(e.target_cell_index)||o,s,m)}rageReady({bx:e,by:t,aSize:s,S:o,D:n}){let i=this.keep(this.scene.add.graphics().setPosition(e,t).setDepth(n+5)),h=s/2+2*o;i.lineStyle(6*o,He,.28).strokeRoundedRect(-h,-h,h*2,h*2,14*o),i.lineStyle(2.2*o,16771496,1).strokeRoundedRect(-h,-h,h*2,h*2,14*o),this.scene.tweens.add({targets:i,scale:1.25,alpha:0,duration:460,ease:"Cubic.Out",repeat:1,onComplete:()=>this.remove(i)})}consequence(e){let t=this.cell(e.cell_index)||this.user(e.target_user_id);e.type==="escort_shield_block"?this.hit(t,je.escort_shield,"Khi\xEAn \u0111\xE3 ch\u1EB7n chi\xEAu!"):e.type==="poison_trap_hit"?this.hit(t,je.poison_trap,e.loss>0?`\u2212${this.scene._formatMoney(e.loss)} do B\u1EABy \u0110\u1ED9c`:"D\u1EABm B\u1EABy \u0110\u1ED9c!",{pillar:!0}):e.type==="rent_shield_block"&&this.hit(t,je.rent_shield,`Gi\u1EA3m ${this.scene._formatMoney(e.saved)} ti\u1EC1n thu\xEA`)}syncMarkers({players:e=this.players,traps:t=this.traps,cells:s=this.cells}={}){this.players=e,this.traps=t,this.cells=s;let o=new Map,n=this.unit;for(let m of e||[]){let p=[m.escort_shield||m.rent_shield_turns>0?"escort_shield":null,m.rent_refund_pending?"recover_house_money":null,m.cursed_turns>0?"curse_enemy":null,m.soul_mark_turns>0?"soul_mark":null].filter(Boolean);p.forEach((f,L)=>{o.set(`p-${m.user_id}-${f}`,{kind:"player",profile:je[f]||Ke[f],locate:()=>{let I=this.user(m.user_id);return I&&{x:I.x+(L-(p.length-1)/2)*30*n,y:I.y+14*n}}})})}Object.keys(t||{}).forEach(m=>{o.set(`trap-${m}`,{kind:"trap",profile:je.poison_trap,locate:()=>this.cell(m)})});for(let[m,p]of Object.entries(s||{}))p?.protected_turns>0&&o.set(`cell-${m}`,{kind:"protect",profile:Ke.protect_planet_turns,locate:()=>this.cell(m)});for(let[m,p]of this.markers)o.has(m)||(this.remove(p.node),this.markers.delete(m));let i=Ge(this.scene),h=ta(this.scene);for(let[m,{kind:p,profile:f,locate:L}]of o){let I=this.markers.get(m);if(I){I.locate=L;continue}let $=this.keep(this.scene.add.container(0,0).setDepth(p==="player"?20:12));if(p==="trap"||p==="protect"){let P=(p==="trap"?68:74)*n,F=this.scene.add.image(0,3*n,h).setDisplaySize(P,P*.5).setTint(f.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(p==="trap"?.85:.72);$.add(F),this.scene.tweens.add({targets:F,alpha:p==="trap"?.42:.34,duration:950,yoyo:!0,repeat:-1,ease:"Sine.easeInOut"});let T=p==="protect"?24*n:0,M=p==="protect"?-2*n:-6*n,G=this.scene.add.graphics().setPosition(T,M);G.fillStyle(464683,.94).fillCircle(0,0,12.5*n),G.lineStyle(1.7*n,f.color,1).strokeCircle(0,0,12.5*n),tt(G,f.glyph,.76*n,f.color),$.add(G)}else{let P=this.scene.add.image(0,0,i).setDisplaySize(38*n,38*n).setTint(f.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(.55),F=this.scene.add.graphics();F.fillStyle(530992,.96).fillCircle(0,0,13.5*n),F.lineStyle(1.9*n,f.color,1).strokeCircle(0,0,13.5*n),tt(F,f.glyph,.82*n,f.color),$.add([P,F]),this.scene.tweens.add({targets:P,alpha:.9,duration:820,yoyo:!0,repeat:-1,ease:"Sine.easeInOut"})}this.markers.set(m,{node:$,locate:L})}this.updateMarkers()}};var Dt;function Xn(){return window.Phaser?Promise.resolve(window.Phaser):(Dt??(Dt=new Promise((a,e)=>{let t=document.createElement("script");t.src="/dist/phaser.min.js",t.onload=()=>{window.Phaser?a(window.Phaser):e(new Error("Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c b\u1ED9 hi\u1EC3n th\u1ECB VFX."))},t.onerror=()=>e(new Error("Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c b\u1ED9 hi\u1EC3n th\u1ECB VFX.")),document.head.append(t)}).catch(a=>{throw Dt=null,a})),Dt)}function Fa(a,e){let t=a.querySelector(".ability-vfx-stage"),s=a.querySelector("[data-vfx-status]"),o=a.querySelector("[data-vfx-preview]"),n=!1,i,h;return o.onclick=async()=>{if(h){h();return}o.disabled=!0,t.hidden=!1,s.textContent="\u0110ang t\u1EA3i hi\u1EC7u \u1EE9ng\u2026";try{let m=await Xn();if(n)return;i=new m.Game({type:m.AUTO,parent:t,width:390,height:210,backgroundColor:"#0b1620",audio:{noAudio:!0},input:{keyboard:!1,mouse:!1,touch:!1},scene:{preload(){Ua(this)},create(){this.minRatio=.59,this.add.ellipse(195,158,172,62,1520963,.8).setStrokeStyle(1,4223106),this.add.ellipse(195,158,121,43).setStrokeStyle(1,3168613);let p;this.events.once("shutdown",()=>p?.destroy()),h=()=>{p?.destroy(),p=new dt(this);let{kind:f,type:L,variant:I,config:$}=e(),P=Ht(f,L,I,$);p.hit({x:195,y:148},P,"",{pillar:f==="active"&&na(L)})},s.textContent="Xem tr\u01B0\u1EDBc \u0111i\u1EC3m t\xE1c \u0111\u1ED9ng",o.disabled=!1,h()}}})}catch(m){if(n)return;s.textContent=m.message,o.disabled=!1}},()=>{n=!0,h=null,i?.destroy(!0)}}function Va(a){let{$:e,esc:t,fmtMoney:s,showToast:o,api:n,openModal:i,closeModal:h,setTabHtml:m}=a,p=(...A)=>a.loadTab(...A),f=(A,b,B)=>A?`<img src="/assets/gameplay/skills/${Ct(b,B)}.png" width="24" height="24" alt="" style="vertical-align:middle;border-radius:4px;margin-right:6px">`:"",L=(A,b,B)=>`<select name="${A}">${Object.entries(b).map(([y,u])=>`<option value="${y}" ${B===y?"selected":""}>${t(u.label)}</option>`).join("")}</select>`;function I(A,b,B,y,u){let S=A.elements[b],g=A.elements[B],l=g.closest(".field"),d=A.querySelector(`[data-effect-preview="${b}"]`),r=(v=!1)=>{let x=y[S.value],k=x.parameter;l.hidden=!k,g.disabled=!k,k&&(l.querySelector("label").textContent=k.label,g.min=k.min,g.max=k.max,g.value=v&&u!=null?u:k.initial),d.textContent=[x.target&&`M\u1EE5c ti\xEAu: ${x.target}`,x.detail].filter(Boolean).join(" \xB7 "),d.hidden=!d.textContent};r(!0),S.addEventListener("change",()=>r())}function $(A={},b=!1){let B=lt(A.fx_config)||{},y=A.fx_type||"auto",u=Object.entries(Ia).filter(([l])=>b||["auto","flame","aqua"].includes(l));["fire_ball","water_ball"].includes(y)&&u.push([y,"Theo k\u1EF9 n\u0103ng (c\u1EA5u h\xECnh c\u0169)"]);let S=`<select name="fx_type" aria-label="M\u1EABu VFX">${u.map(([l,d])=>`<option value="${l}" ${l===y?"selected":""}>${t(d)}</option>`).join("")}</select>`;if(!b)return`<div class="field"><label>M\u1EABu VFX</label>${S}
      <small class="muted">Kh\u1EDFi \u0111\u1ED9ng l\u1EA1i m\xE1y ch\u1EE7 \u0111\u1EC3 d\xF9ng tr\xECnh ch\u1EC9nh v\xE0 xem th\u1EED VFX.</small></div>`;let g=(l,d,r)=>{let{min:v,max:x,initial:k}=Nt[l],w=B[l]??k;return`<label class="ability-vfx-slider">
        <span>${d}</span><output>${w}${r}</output>
        <input data-vfx-number="${l}" type="range" min="${v}" max="${x}" value="${w}" data-suffix="${r}">
      </label>`};return`<section class="ability-vfx-editor field" aria-label="Hi\u1EC7u \u1EE9ng d\xF9ng trong tr\u1EADn">
      <div class="content-form-section">HI\u1EC6U \u1EE8NG TRONG TR\u1EACN</div>
      <div class="form-grid-2">
        <label>M\u1EABu VFX${S}</label>
        <label>D\u1EA1ng t\xE1c \u0111\u1ED9ng<select data-vfx-impact>${Object.entries(Zt).map(([l,d])=>`<option value="${l}" ${l===(B.impact||"auto")?"selected":""}>${t(d)}</option>`).join("")}</select></label>
      </div>
      <div class="ability-vfx-color">
        <label><input data-vfx-custom-color type="checkbox" ${B.color?"checked":""}> D\xF9ng m\xE0u ri\xEAng</label>
        <input data-vfx-color type="color" aria-label="M\xE0u hi\u1EC7u \u1EE9ng" value="${B.color||"#ffca58"}" ${B.color?"":"disabled"}>
      </div>
      <div class="ability-vfx-sliders">
        ${g("scale","K\xEDch th\u01B0\u1EDBc","%")}
        ${g("duration","Th\u1EDDi l\u01B0\u1EE3ng","%")}
        ${g("particles","S\u1ED1 tia","")}
      </div>
      <div class="ability-vfx-stage" hidden></div>
      <p class="muted" data-vfx-status role="status"></p>
      <div class="ability-vfx-buttons">
        <button type="button" class="btn btn-secondary btn-sm" data-vfx-preview>Ch\u1EA1y th\u1EED VFX</button>
        <button type="button" class="btn btn-ghost btn-sm" data-vfx-reset>\u0110\u1EB7t l\u1EA1i</button>
      </div>
    </section>`}function P(A){let b=A.querySelector(".ability-vfx-editor");if(!b)return;let B={impact:b.querySelector("[data-vfx-impact]").value,...Object.fromEntries([...b.querySelectorAll("[data-vfx-number]")].map(y=>[y.dataset.vfxNumber,Number(y.value)]))};return b.querySelector("[data-vfx-custom-color]").checked&&(B.color=b.querySelector("[data-vfx-color]").value),lt(B)}function F(A,b){let B=A.querySelector(".ability-vfx-editor");if(!B)return null;let y=B.querySelector("[data-vfx-custom-color]"),u=B.querySelector("[data-vfx-color]"),S=B.querySelectorAll("[data-vfx-number]"),g=()=>{u.disabled=!y.checked;for(let l of S)l.previousElementSibling.value=l.value+l.dataset.suffix};return B.addEventListener("input",g),B.querySelector("[data-vfx-reset]").onclick=()=>{A.elements.fx_type.value="auto",B.querySelector("[data-vfx-impact]").value="auto",y.checked=!1,u.value="#ffca58";for(let l of S)l.value=Nt[l.dataset.vfxNumber].initial;g()},Fa(B,()=>({kind:b,type:A.elements[b==="tarot"?"effect_type":"active_type"].value,variant:A.elements.fx_type.value,config:P(A)}))}async function T(A=""){let b=await n(`/questions?search=${encodeURIComponent(A)}`);a.state.cacheQuestions=b.questions||[],m(`
    <div class="panel">
      <div class="panel-head">
        <div class="toolbar">
          <input id="qSearchInput" type="text" placeholder="t\xECm n\u1ED9i dung c\xE2u h\u1ECFi..." value="${t(A)}" />
          <button id="qSearchBtn" class="btn btn-secondary btn-sm">T\xCCM</button>
        </div>
        <button id="addQuestionBtn" class="btn btn-primary btn-sm">+ TH\xCAM C\xC2U H\u1ECEI</button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>C\xC2U H\u1ECEI</th>
              <th>C\xC1C \u0110\xC1P \xC1N</th>
              <th>\u0110\xDANG</th>
              <th>H\xC0NH \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody>
            ${a.state.cacheQuestions.length===0?'<tr><td colspan="5" class="empty-state">Ch\u01B0a c\xF3 c\xE2u h\u1ECFi n\xE0o</td></tr>':a.state.cacheQuestions.map(B=>`
              <tr>
                <td class="cyan-val">#${B.id}</td>
                <td style="max-width:300px"><strong>${t(B.question)}</strong></td>
                <td class="muted">
                  A: ${t(B.option_a)} | B: ${t(B.option_b)}<br/>
                  C: ${t(B.option_c)} | D: ${t(B.option_d)}
                </td>
                <td><span class="badge badge-online">[${t(B.correct_answer)}]</span></td>
                <td class="actions-cell">
                  <button class="btn btn-secondary btn-sm" data-act="edit-question" data-id="${B.id}">S\u1EEDa</button>
                  <button class="btn btn-danger btn-sm" data-act="delete-question" data-id="${B.id}">X\xF3a</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),e("qSearchBtn").onclick=()=>T(e("qSearchInput").value),e("qSearchInput").onkeydown=B=>{B.key==="Enter"&&e("qSearchBtn").click()},e("addQuestionBtn").onclick=()=>M(null)}function M(A){let b=A?a.state.cacheQuestions.find(B=>Number(B.id)===Number(A)):null;i(b?`S\u1EECA C\xC2U H\u1ECEI #${b.id}`:"TH\xCAM C\xC2U H\u1ECEI QUIZ M\u1EDAI",`
    <form id="questionForm">
      <div class="field"><label>N\u1ED9i dung c\xE2u h\u1ECFi</label><textarea name="question" required>${t(b?.question||"")}</textarea></div>
      <div class="form-grid-2">
        <div class="field"><label>\u0110\xE1p \xE1n A</label><input name="option_a" value="${t(b?.option_a||"")}" required /></div>
        <div class="field"><label>\u0110\xE1p \xE1n B</label><input name="option_b" value="${t(b?.option_b||"")}" required /></div>
        <div class="field"><label>\u0110\xE1p \xE1n C</label><input name="option_c" value="${t(b?.option_c||"")}" required /></div>
        <div class="field"><label>\u0110\xE1p \xE1n D</label><input name="option_d" value="${t(b?.option_d||"")}" required /></div>
      </div>
      <div class="field">
        <label>\u0110\xE1p \xE1n \u0111\xFAng</label>
        <select name="correct_answer">
          ${["A","B","C","D"].map(B=>`<option value="${B}" ${b?.correct_answer===B?"selected":""}>${B}</option>`).join("")}
        </select>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-primary">${b?"L\u01B0u c\u1EADp nh\u1EADt":"Th\xEAm c\xE2u h\u1ECFi"}</button>
      </div>
    </form>
  `),e("questionForm").onsubmit=async B=>{B.preventDefault();let y=new FormData(B.target),u=Object.fromEntries(y.entries()),S=await n(b?`/questions/${b.id}`:"/questions",{method:b?"PUT":"POST",body:JSON.stringify(u)});if(!S.success)return o(S.message,"error");o(S.message),h(),T(e("qSearchInput")?.value||"")}}async function G(){let A=await n("/tarots");if(!A.success)return o(A.message,"error");if(a.state.tarotStudioReady=A.studio_version===1,a.state.tarotVfxReady=A.ability_vfx_version===1,!a.state.tarotStudioReady){m('<div class="panel"><h3>[ X\u01AF\u1EDENG TH\u1EBA TAROT ]</h3><p class="content-effect-preview">C\u1EA7n kh\u1EDFi \u0111\u1ED9ng l\u1EA1i m\xE1y ch\u1EE7 \u0111\u1EC3 d\xF9ng lu\u1ED3ng b\u1EA3n nh\xE1p Tarot.</p></div>');return}a.state.cacheTarots=A.tarots||[];let b=a.state.cacheTarots.length,B=a.state.cacheTarots.filter(y=>y.draft).length;m(`
    <div class="panel tarot-studio">
      <div class="panel-head">
        <div>
          <h3>[ X\u01AF\u1EDENG TH\u1EBA TAROT ]</h3>
          <div class="muted">${b} th\u1EBB \xB7 ${B} b\u1EA3n nh\xE1p</div>
        </div>
        <button id="addTarotBtn" class="btn btn-primary btn-sm">+ T\u1EA0O TH\u1EBA</button>
      </div>
      <p class="content-effect-preview">L\u01B0u nh\xE1p \u2192 Th\u1EED LV1 ho\u1EB7c LV2 v\u1EDBi bot \u2192 Ph\xE1t h\xE0nh cho c\xE1c v\xE1n m\u1EDBi.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>TH\u1EBA</th><th>T\xC1C \u0110\u1ED8NG</th><th>H\u1ED2I CHI\xCAU</th><th>TR\u1EA0NG TH\xC1I</th><th>H\xC0NH \u0110\u1ED8NG</th></tr></thead>
          <tbody>
            ${a.state.cacheTarots.map(y=>{let u=y.draft||y,S=y.draft?y.is_published?"C\xF3 b\u1EA3n nh\xE1p":"Ch\u01B0a ph\xE1t h\xE0nh":"\u0110ang d\xF9ng",g=y.draft||y.is_published?"/"+De(y.id,1,!0,u):"";return`<tr>
                <td><div class="tarot-studio-card">
                  ${g?`<img src="${g}" alt="" loading="lazy">`:""}
                  <div><strong>${t(u.name)}</strong><div class="muted">#${y.id}</div></div>
                </div></td>
                <td>${t(Mt[u.effect_type]?.label||u.effect_type||"")}</td>
                <td class="amber-val">LV1 ${Number(u.cooldown_lv1)} \xB7 LV2 ${Number(u.cooldown_lv2)}</td>
                <td><span class="badge ${y.draft?"badge-waiting":"badge-online"}">${S}</span></td>
                <td class="actions-cell">
                  <button class="btn btn-secondary btn-sm" data-act="edit-tarot" data-id="${y.id}">${y.draft?"S\u1EEDa nh\xE1p":"Ch\u1EC9nh s\u1EEDa"}</button>
                  ${y.draft?`
                    <button class="btn btn-primary btn-sm" data-tarot-action="publish" data-id="${y.id}">Ph\xE1t h\xE0nh</button>
                    <button class="btn btn-ghost btn-sm" data-tarot-action="discard" data-id="${y.id}">B\u1ECF nh\xE1p</button>`:y.has_previous?`<button class="btn btn-ghost btn-sm" data-tarot-action="rollback" data-id="${y.id}">Kh\xF4i ph\u1EE5c</button>`:""}
                </td>
              </tr>`}).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),e("addTarotBtn").onclick=()=>H(null),document.querySelectorAll("[data-tarot-action]").forEach(y=>{y.onclick=async()=>{let u=a.state.cacheTarots.find(l=>Number(l.id)===Number(y.dataset.id)),S=y.dataset.tarotAction,g={publish:"Ph\xE1t h\xE0nh b\u1EA3n nh\xE1p cho v\xE1n m\u1EDBi",rollback:"Kh\xF4i ph\u1EE5c b\u1EA3n ph\xE1t h\xE0nh tr\u01B0\u1EDBc",discard:"B\u1ECF b\u1EA3n nh\xE1p"}[S];if(!(!u||!window.confirm(`${g} c\u1EE7a th\u1EBB #${u.id}?`))){y.disabled=!0;try{let l=await n(`/tarots/${u.id}${S==="discard"?"":"/"+S}`,{method:S==="discard"?"DELETE":"POST",body:JSON.stringify({editor_revision:u.editor_revision})});o(l.message,l.success?"success":"error"),l.success&&await G()}catch(l){o(l.message,"error")}finally{y.disabled=!1}}}})}function H(A){if(!a.state.tarotStudioReady)return o("C\u1EA7n kh\u1EDFi \u0111\u1ED9ng l\u1EA1i m\xE1y ch\u1EE7 \u0111\u1EC3 ch\u1EC9nh Tarot.","error");let b=A?a.state.cacheTarots.find(v=>Number(v.id)===Number(A)):null,B=b?.draft||b,y,u=v=>!!(b?.is_published||B?.[`art_lv${v}`]),S=v=>`<div class="field tarot-studio-art">
    <label for="tarotArt${v}">\u1EA2nh LV${v}</label>
    <img id="tarotArtPreview${v}" class="content-tarot-art" alt="Xem tr\u01B0\u1EDBc LV${v}" ${u(v)?`src="/${De(b.id,v,!1,B)}"`:"hidden"}>
    <input id="tarotArt${v}" type="file" accept="image/png" ${u(v)?"":"required"}>
    <input aria-label="H\u1ED3i chi\xEAu LV${v} theo s\u1ED1 l\u1EA7n tung" name="cooldown_lv${v}" type="number"
      min="0" max="30" value="${Number(B?.[`cooldown_lv${v}`]??(v===1?5:3))}" required>
    <small class="muted">H\u1ED3i chi\xEAu theo s\u1ED1 l\u1EA7n tung</small>
  </div>`;i(b?`TH\u1EBA TAROT #${b.id}`:"T\u1EA0O B\u1EA2N NH\xC1P TAROT",`
    <form id="tarotForm" class="tarot-studio-form">
      <div class="content-effect-preview">${b?.draft?"\u0110ang ch\u1EC9nh b\u1EA3n nh\xE1p.":"L\u01B0u \u0111\u1EC3 t\u1EA1o b\u1EA3n nh\xE1p."} V\xE1n th\u1EED d\xF9ng t\xE0i kho\u1EA3n Admin \u0111\xE3 c\xF3 nh\xE2n v\u1EADt.</div>
      <div class="tarot-studio-layout">
        <div>
          <div class="field"><label>T\xEAn th\u1EBB<input name="name" value="${t(B?.name||"")}" maxlength="100" required></label></div>
          <div class="form-grid-2">
            <div class="field"><label>T\xE1c \u0111\u1ED9ng trong tr\u1EADn</label>${L("effect_type",Mt,B?.effect_type||"extra_roll")}</div>
            <div class="field"><label>Gi\xE1 tr\u1ECB</label><input name="effect_value" type="number" required></div>
          </div>
          <p class="content-effect-preview" data-effect-preview="effect_type"></p>
          ${$(B||{},a.state.tarotVfxReady)}
          <div class="field"><label>M\xF4 t\u1EA3 trong game<textarea name="description" maxlength="1000">${t(B?.description||"")}</textarea></label></div>
        </div>
        <section class="tarot-studio-levels" aria-label="Hai c\u1EA5p th\u1EBB">
          ${S(1)}${S(2)}
          <p class="muted">PNG g\u1EA7n t\u1EF7 l\u1EC7 2:3 \xB7 t\u1ED1i \u0111a 6 MB m\u1ED7i \u1EA3nh. H\u1EC7 th\u1ED1ng t\u1EF1 xu\u1EA5t \u1EA3nh thu nh\u1ECF.</p>
        </section>
      </div>
      <div class="modal-footer">
        ${b?.draft?[1,2].map(v=>`<a class="btn btn-secondary" href="/?demo=board&amp;tarot_draft=${b.id}&amp;tarot_level=${v}&amp;tarot_revision=${b.editor_revision}" target="_blank" rel="noopener">Th\u1EED v\u1EDBi bot LV${v}</a>`).join(""):""}
        <button type="button" class="btn btn-ghost" id="tarotCloseForm">\u0110\xF3ng</button>
        <button type="submit" class="btn btn-primary">L\u01B0u b\u1EA3n nh\xE1p</button>
      </div>
    </form>
  `,{wide:!0,onClose:()=>y?.()});let g=e("tarotForm");e("tarotCloseForm").onclick=h,I(g,"effect_type","effect_value",Mt,B?.effect_value),y=F(g,"tarot");let l=new Map,d=v=>new Promise((x,k)=>{let w=new FileReader;w.onload=()=>x(String(w.result)),w.onerror=()=>k(new Error("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c \u1EA3nh \u0111\xE3 ch\u1ECDn.")),w.readAsDataURL(v)});for(let v of[1,2]){let x=e("tarotArt"+v),k=e("tarotArtPreview"+v),w=k.getAttribute("src");x.onchange=()=>{let E=x.files[0];if(k.hidden=!w,w?k.src=w:k.removeAttribute("src"),l.delete(v),!E)return;if(E.type!=="image/png"||E.size>6*1024*1024)return x.value="",o("Ch\u1ECDn \u1EA3nh PNG t\u1ED1i \u0111a 6 MB.","error");let q=d(E).then(K=>(g.isConnected&&x.files[0]===E&&(k.src=K,k.hidden=!1),K)).catch(K=>(x.files[0]===E&&(x.value=""),o(K.message,"error"),""));l.set(v,q)}}let r=!1;g.onsubmit=async v=>{if(v.preventDefault(),r)return;r=!0;let x=g.querySelector('button[type="submit"]');x.disabled=!0;let k=Object.fromEntries(new FormData(g).entries());k.fx_config=P(g),b&&(k.editor_revision=b.editor_revision);try{for(let[E,q]of l){let K=await q;if(!K)return;k[`image_lv${E}`]=K}let w=await n(b?`/tarots/${b.id}`:"/tarots",{method:b?"PUT":"POST",body:JSON.stringify(k)});if(!w.success)return o(w.message,"error");if(o(w.message),!g.isConnected)return;h(),a.state.currentTab==="sprites"?await p("tarots"):await G(),H(w.id)}catch(w){o(w.message,"error")}finally{r=!1,x.disabled=!1}}}async function c(){let A=await n("/characters");a.state.characterVfxReady=A.ability_vfx_version===1,a.state.cacheCharacters=A.characters||[],m(`
    <div class="panel">
      <div class="panel-head">
        <div class="muted">${a.state.cacheCharacters.length} nh\xE2n v\u1EADt \xB7 Ch\u1ECDn m\u1EABu k\u1EF9 n\u0103ng, th\xF4ng s\u1ED1 v\xE0 VFX</div>
        <button id="addCharacterBtn" class="btn btn-primary btn-sm">+ \u0110\u0102NG K\xDD NH\xC2N V\u1EACT</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>NH\xC2N V\u1EACT</th>
              <th>GI\xC1 B\xC1N</th>
              <th>N\u1ED8I T\u1EA0I (PASSIVE)</th>
              <th>CHI\xCAU CU\u1ED0I (ACTIVE)</th>
              <th>H\xC0NH \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody>
            ${a.state.cacheCharacters.map(b=>`
              <tr>
                <td class="cyan-val">#${b.id}</td>
                <td><strong>${t(b.name)}</strong></td>
                <td class="cyan-val">${s(b.price)}</td>
                <td>
                  <div>${f(b.passive_name,b.passive_type,"passive")}<strong>${t(b.passive_name||"Ch\u01B0a c\xF3")}</strong></div>
                  <div class="muted">${t(It[b.passive_type]?.label||"Kh\xF4ng c\xF3 n\u1ED9i t\u1EA1i")}</div>
                </td>
                <td>
                  <div>${f(b.active_name,b.active_type,"active")}<strong>${t(b.active_name||"Ch\u01B0a c\xF3")}</strong> <span class="amber-val">[${b.energy_cost??100} N\u1ED9]</span></div>
                  <div class="muted">${t(Pt[b.active_type]?.target||"Kh\xF4ng c\xF3 m\u1EE5c ti\xEAu")}</div>
                </td>
                <td>
                  <button class="btn btn-secondary btn-sm" data-act="edit-char" data-id="${b.id}">C\u1EA5u h\xECnh</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),e("addCharacterBtn").onclick=()=>V(null)}function V(A){let b=A?a.state.cacheCharacters.find(g=>Number(g.id)===Number(A)):null,B=b||{},y;i(b?`C\u1EA4U H\xCCNH NH\xC2N V\u1EACT: ${b.name}`:"\u0110\u0102NG K\xDD NH\xC2N V\u1EACT V\xC0O C\u1EECA H\xC0NG",`
    <form id="charForm">
      <div class="form-grid-2">
        <div class="field"><label>M\xE3 nh\xE2n v\u1EADt theo th\u01B0 m\u1EE5c sprite</label><input name="name" value="${t(B.name||"")}" ${b?"readonly":'pattern="[A-Za-z][A-Za-z0-9_]{1,47}"'} required /></div>
        <div class="field"><label>Gi\xE1 b\xE1n (Ecoin)</label><input name="price" type="number" min="0" max="1000000000" value="${Number(B.price??1e5)}" required /></div>
      </div>
      ${b?"":`<p class="content-effect-preview">Chu\u1EA9n b\u1ECB atlas WebP + JSON trong assets/atlases/characters v\xE0 b\u1ED9 Idle PNG trong th\u01B0 m\u1EE5c nh\xE2n v\u1EADt. M\u1ED7i trang ph\u1EE5c c\xF3 h\u1EADu t\u1ED1 _1, _2 ho\u1EB7c _3.</p>
        <div class="form-grid-2">
          <div class="field"><label>S\u1ED1 trang ph\u1EE5c \u0111\u0103ng k\xFD</label><select name="skin_count"><option value="1">1 \xB7 Nguy\xEAn b\u1EA3n</option><option value="2">2 trang ph\u1EE5c</option><option value="3">3 trang ph\u1EE5c</option></select></div>
          <div class="field"><label>Gi\u1EDBi thi\u1EC7u nh\xE2n v\u1EADt</label><input name="description" maxlength="1000" /></div>
          ${[2,3].map(g=>`<div class="field" hidden><label>Gi\xE1 trang ph\u1EE5c ${g} (Ecoin)</label><input type="number" name="skin_price_${g}" value="100000" min="0" max="1000000000" required disabled /></div>`).join("")}
        </div>`}
      <div class="content-form-section">N\u1ED8I T\u1EA0I</div>
      <div class="form-grid-2">
        <div class="field"><label>M\u1EABu n\u1ED9i t\u1EA1i</label>${L("passive_type",It,B.passive_type||"none")}</div>
        <div class="field"><label>T\xEAn n\u1ED9i t\u1EA1i</label><input name="passive_name" maxlength="100" value="${t(B.passive_name||"")}" /></div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>Gi\xE1 tr\u1ECB</label><input name="passive_value" type="number" required /></div>
        <div class="field"><label>M\xF4 t\u1EA3 n\u1ED9i t\u1EA1i</label><input name="passive_desc" maxlength="1000" value="${t(B.passive_desc||"")}" /></div>
      </div>
      <p class="content-effect-preview" data-effect-preview="passive_type"></p>
      <div class="content-form-section">CHI\xCAU N\u1ED8</div>
      <div class="form-grid-2">
        <div class="field"><label>M\u1EABu chi\xEAu N\u1ED9</label>${L("active_type",Pt,B.active_type||"none")}</div>
        <div class="field"><label>T\xEAn chi\xEAu N\u1ED9</label><input name="active_name" maxlength="100" value="${t(B.active_name||"")}" /></div>
      </div>
      <p class="content-effect-preview" data-effect-preview="active_type"></p>
      <div class="form-grid-2">
        <div class="field"><label>Gi\xE1 tr\u1ECB</label><input name="active_value" type="number" required /></div>
        <div class="field"><label>N\u1ED9 c\u1EA7n \u0111\u1EC3 k\xEDch ho\u1EA1t</label><input name="energy_cost" type="number" min="1" max="200" value="${Number(B.energy_cost??100)}" required /></div>
      </div>
      <div class="form-grid-2">
        ${$(B,a.state.characterVfxReady)}
        <div class="field"><label>M\xF4 t\u1EA3 chi\xEAu N\u1ED9</label><textarea name="active_desc" maxlength="1000">${t(B.active_desc||"")}</textarea></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-primary">L\u01B0u c\u1EA5u h\xECnh</button>
      </div>
    </form>
  `,{wide:a.state.characterVfxReady,onClose:()=>y?.()});let u=e("charForm");I(u,"passive_type","passive_value",It,B.passive_value),I(u,"active_type","active_value",Pt,B.active_value),y=F(u,"active");let S=u.elements.skin_count;S&&(S.onchange=()=>{for(let g of[2,3]){let l=u.elements[`skin_price_${g}`];l.disabled=Number(S.value)<g,l.closest(".field").hidden=l.disabled}}),u.onsubmit=async g=>{g.preventDefault();let l=Object.fromEntries(new FormData(u).entries());l.fx_config=P(u);let d=await n(b?`/characters/${b.id}`:"/characters",{method:b?"PUT":"POST",body:JSON.stringify(l)});if(!d.success)return o(d.message,"error");o(d.message),h(),c()}}return{renderQuestions:T,openQuestionModal:M,renderTarots:G,openTarotModal:H,renderCharacters:c,openCharacterModal:V}}function qa(a){let{TOKEN_KEY:e,$:t,esc:s,fmtMoney:o,fmtDate:n,showToast:i,api:h,openModal:m,closeModal:p,setTabHtml:f}=a,L=(...H)=>a.loadTab(...H);function I(H){return!H||H.length===0?'<div class="empty-state">Ch\u01B0a c\xF3 nh\u1EADt k\xFD qu\u1EA3n tr\u1ECB n\xE0o</div>':`
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>TH\u1EDCI GIAN</th>
            <th>QU\u1EA2N TR\u1ECA VI\xCAN</th>
            <th>H\xC0NH \u0110\u1ED8NG</th>
            <th>\u0110\u1ED0I T\u01AF\u1EE2NG</th>
            <th>CHI TI\u1EBET</th>
          </tr>
        </thead>
        <tbody>
          ${H.map(c=>`
            <tr>
              <td class="muted">${n(c.created_at)}</td>
              <td><strong>${s(c.admin_name)}</strong></td>
              <td><span class="badge badge-playing">[${s(c.action)}]</span></td>
              <td class="cyan-val">${s(c.target_type)} ${c.target_id?`#${s(c.target_id)}`:""}</td>
              <td class="muted" style="max-width:340px;word-break:break-word">${s(c.detail||"\u2014")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `}async function $(){let H=await h("/audit-logs?limit=100");f(`
    <div class="panel">
      <div class="panel-head">
        <h3>[ AUDIT ARCHIVE ]</h3>
        <span class="muted">${(H.logs||[]).length} entries</span>
      </div>
      ${I(H.logs||[])}
    </div>
  `)}async function P(H="all",c="all",V=""){let A=new URLSearchParams({severity:H,event_type:c,search:V,limit:120}).toString(),[b,B]=await Promise.all([h("/security/summary"),h(`/security/events?${A}`)]),y=b.summary||{},u=B.events||[],S=y.top_ips||[],g=y.top_users||[],l=Math.max(1,...S.map(r=>Number(r.total_risk||0))),d=Math.max(1,...g.map(r=>Number(r.total_risk||0)));f(`
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">S\u1EF0 KI\u1EC6N \u2022 24H</div>
        <div class="kpi-value cyan-val">${o(y.total_24h)}</div>
        <div class="kpi-sub">kh\u1EA3 nghi: <span class="amber-val">${o(y.suspicious_24h)}</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">HIGH / CRITICAL \u2022 24H</div>
        <div class="kpi-value red-val">${o(y.high_critical_24h)}</div>
        <div class="kpi-sub">c\u1EA3nh b\xE1o m\u1EE9c cao</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">IP KH\u1EA2 NGHI \u2022 24H</div>
        <div class="kpi-value amber-val">${o(y.suspect_ips_24h)}</div>
        <div class="kpi-sub">c\xF3 ph\xE1t sinh risk score</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">IP \u0110ANG CH\u1EB6N</div>
        <div class="kpi-value red-val">${o(y.active_blacklist)}</div>
        <div class="kpi-sub">fail2ban active rules</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MULTI-ACCOUNT IP</div>
        <div class="kpi-value amber-val">${o(y.multi_account_ip_count)}</div>
        <div class="kpi-sub">c\xF9ng IP \u2265 2 t\xE0i kho\u1EA3n (7d)</div>
      </div>
    </div>

    <div class="split-grid-2">
      <div class="panel">
        <div class="panel-head">
          <h3>[ HALL OF SHAME \u2014 TOP IP KH\u1EA2 NGHI ]</h3>
          <span class="muted">7 ng\xE0y g\u1EA7n nh\u1EA5t</span>
        </div>
        ${S.length===0?'<div class="empty-state">Ch\u01B0a ghi nh\u1EADn IP kh\u1EA3 nghi</div>':S.map((r,v)=>{let x=Math.round(Number(r.total_risk||0)/l*100);return`
            <div class="risk-row">
              <div class="risk-bar-wrap">
                <div>
                  <span class="muted">${String(v+1).padStart(2,"0")}</span>
                  <strong class="cyan-val" style="margin-left:6px">${s(r.ip_address)}</strong>
                  <span class="muted" style="margin-left:8px">${s(r.event_types||"")}</span>
                </div>
                <div class="risk-bar-track"><div class="risk-bar-fill" style="width:${x}%"></div></div>
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div class="red-val"><strong>${Number(r.total_risk||0)} pts</strong></div>
                <div class="muted">${r.event_count} hits</div>
              </div>
              <button class="btn btn-danger btn-sm" data-act="quick-block-ip" data-ip="${s(r.ip_address)}">Ch\u1EB7n IP</button>
            </div>
          `}).join("")}
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>[ T\xC0I KHO\u1EA2N R\u1EE6I RO CAO ]</h3>
          <span class="muted">theo \u0111i\u1EC3m r\u1EE7i ro 7d</span>
        </div>
        ${g.length===0?'<div class="empty-state">Ch\u01B0a ghi nh\u1EADn t\xE0i kho\u1EA3n r\u1EE7i ro</div>':g.map((r,v)=>{let x=Math.round(Number(r.total_risk||0)/d*100);return`
            <div class="risk-row">
              <div class="risk-bar-wrap">
                <div>
                  <span class="muted">${String(v+1).padStart(2,"0")}</span>
                  <strong style="margin-left:6px">${s(r.display_name)}</strong>
                  <span class="muted" style="margin-left:6px">(#${r.user_id} \u2022 ${s(r.last_ip)})</span>
                </div>
                <div class="risk-bar-track"><div class="risk-bar-fill" style="width:${x}%;background:var(--amber)"></div></div>
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div class="amber-val"><strong>${Number(r.total_risk||0)} pts</strong></div>
                <div class="muted">${r.event_count} events</div>
              </div>
              <button class="btn btn-danger btn-sm" data-act="quick-ban-uid" data-id="${r.user_id}">Kh\xF3a TK</button>
            </div>
          `}).join("")}
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ LIVE SECURITY TAIL ]</h3>
        <div class="toolbar">
          <input id="secSearchInput" type="text" placeholder="IP, user, UA, payload..." value="${s(V)}" />
          <select id="secSevSelect">
            ${["all","CRITICAL","HIGH","MEDIUM","LOW","INFO"].map(r=>`<option value="${r}" ${H===r?"selected":""}>${r==="all"?"T\u1EA5t c\u1EA3 m\u1EE9c \u0111\u1ED9":r}</option>`).join("")}
          </select>
          <select id="secTypeSelect">
            <option value="all" ${c==="all"?"selected":""}>T\u1EA5t c\u1EA3 lo\u1EA1i s\u1EF1 ki\u1EC7n</option>
            ${["DEVTOOLS_OPEN","DEVTOOLS_SHORTCUT","FETCH_TAMPER","STORAGE_TAMPER","CHEAT_TURN_SPOOF","SOCKET_FLOOD","LOGIN_FAIL","LOGIN_SUCCESS","ADMIN_AUTH_FAIL","IP_BLOCKED"].map(r=>`<option value="${r}" ${c===r?"selected":""}>${r}</option>`).join("")}
          </select>
          <button id="secFilterBtn" class="btn btn-primary btn-sm">L\u1ECCC</button>
          <button id="secExportCsvBtn" class="btn btn-secondary btn-sm">\u2B07 CSV</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TH\u1EDCI GIAN</th>
              <th>IP / FINGERPRINT</th>
              <th>NG\u01AF\u1EDCI CH\u01A0I</th>
              <th>S\u1EF0 KI\u1EC6N</th>
              <th>M\u1EE8C / RISK</th>
              <th>USER-AGENT</th>
              <th>CHI TI\u1EBET</th>
              <th>H\xC0NH \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody>
            ${u.length===0?'<tr><td colspan="8" class="empty-state">Ch\u01B0a c\xF3 s\u1EF1 ki\u1EC7n n\xE0o ph\xF9 h\u1EE3p b\u1ED9 l\u1ECDc</td></tr>':u.map(r=>`
              <tr>
                <td class="muted">${n(r.created_at)}</td>
                <td>
                  <div class="cyan-val"><strong>${s(r.ip_address)}</strong></div>
                  <div class="muted">${s(r.device_fingerprint||"\u2014")}</div>
                </td>
                <td>${r.user_id?`<strong>${s(r.username||`#${r.user_id}`)}</strong> <span class="muted">#${r.user_id}</span>`:`<span class="muted">${s(r.username||"guest")}</span>`}</td>
                <td>
                  <code>${s(r.event_type)}</code>
                  <div class="muted">${s(r.endpoint||"")}</div>
                </td>
                <td>
                  <span class="badge badge-sev-${s(r.severity)}">[${s(r.severity)}]</span>
                  ${Number(r.risk_score)>0?`<span class="red-val" style="margin-left:4px">+${r.risk_score}</span>`:""}
                </td>
                <td class="ua-cell muted" title="${s(r.user_agent||"")}">${s(r.user_agent||"\u2014")}</td>
                <td class="muted" style="max-width:240px;word-break:break-word">${s(r.payload_summary||"\u2014")}</td>
                <td>
                  <button class="btn btn-danger btn-sm" data-act="quick-block-ip" data-ip="${s(r.ip_address)}">Ch\u1EB7n IP</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),t("secFilterBtn").onclick=()=>P(t("secSevSelect").value,t("secTypeSelect").value,t("secSearchInput").value),t("secSearchInput").onkeydown=r=>{r.key==="Enter"&&t("secFilterBtn").click()},t("secExportCsvBtn").onclick=async()=>{try{let r=localStorage.getItem(e),v=new URLSearchParams({severity:t("secSevSelect").value,event_type:t("secTypeSelect").value,search:t("secSearchInput").value}).toString(),x=await fetch(`/api/admin/security/events/export?${v}`,{headers:{Authorization:`Bearer ${r}`}});if(!x.ok)throw new Error("Kh\xF4ng th\u1EC3 xu\u1EA5t CSV");let k=await x.blob(),w=URL.createObjectURL(k),E=document.createElement("a");E.href=w,E.download=`security_events_${Date.now()}.csv`,E.click(),URL.revokeObjectURL(w),i("\u0110\xE3 t\u1EA3i file CSV nh\u1EADt k\xFD an ninh")}catch(r){i(r.message,"error")}}}function F(H=""){m("CH\u1EB6N \u0110\u1ECAA CH\u1EC8 IP (BLACKLIST)",`
    <form id="blockIpForm">
      <div class="field"><label>\u0110\u1ECBa ch\u1EC9 IP</label><input name="ip_address" value="${s(H)}" placeholder="vd: 192.168.1.55" required /></div>
      <div class="field">
        <label>Th\u1EDDi h\u1EA1n ch\u1EB7n</label>
        <select name="duration_minutes">
          <option value="60">1 gi\u1EDD</option>
          <option value="1440" selected>24 gi\u1EDD</option>
          <option value="10080">7 ng\xE0y</option>
          <option value="">V\u0129nh vi\u1EC5n</option>
        </select>
      </div>
      <div class="field"><label>L\xFD do ch\u1EB7n</label><input name="reason" value="H\xE0nh vi gian l\u1EADn / t\u1EA5n c\xF4ng API" required /></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-danger">X\xE1c nh\u1EADn ch\u1EB7n IP</button>
      </div>
    </form>
  `),t("blockIpForm").onsubmit=async c=>{c.preventDefault();let V=new FormData(c.target),A=V.get("duration_minutes"),b=await h("/security/blacklist",{method:"POST",body:JSON.stringify({ip_address:V.get("ip_address"),reason:V.get("reason"),duration_minutes:A?Number(A):null})});if(!b.success)return i(b.message,"error");i(b.message),p(),a.state.currentTab==="blacklist"?T():P()}}async function T(){let[H,c,V]=await Promise.all([h("/security/blacklist"),h("/security/sessions?limit=80"),h("/security/summary")]),A=H.blacklist||[],b=c.sessions||[],B=V.summary?.multi_account_ips||[];f(`
    <div class="panel">
      <div class="panel-head">
        <h3>[ DANH S\xC1CH IP \u0110ANG B\u1ECA CH\u1EB6N \u2014 FAIL2BAN ]</h3>
        <button id="addBlacklistIpBtn" class="btn btn-danger btn-sm">+ CH\u1EB6N IP M\u1EDAI</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP ADDRESS</th>
              <th>L\xDD DO</th>
              <th>NG\u01AF\u1EDCI CH\u1EB6N</th>
              <th>H\u1EBET H\u1EA0N</th>
              <th>L\u01AF\u1EE2T CH\u1EB6N</th>
              <th>H\xC0NH \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody>
            ${A.length===0?'<tr><td colspan="6" class="empty-state">Ch\u01B0a c\xF3 IP n\xE0o trong danh s\xE1ch ch\u1EB7n</td></tr>':A.map(y=>`
              <tr>
                <td class="red-val"><strong>${s(y.ip_address)}</strong></td>
                <td>${s(y.reason)}</td>
                <td class="muted">${s(y.banned_by_name)}</td>
                <td class="muted">${y.expires_at?n(y.expires_at):'<span class="badge badge-ban">[V\u0128NH VI\u1EC4N]</span>'}</td>
                <td class="amber-val"><strong>${Number(y.hit_count||0)}</strong></td>
                <td><button class="btn btn-success btn-sm" data-act="unblock-ip" data-id="${y.id}">G\u1EE1 ch\u1EB7n</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ PH\xC1T HI\u1EC6N MULTI-ACCOUNT \u2014 C\xD9NG IP \u0110\u0102NG NH\u1EACP NHI\u1EC0U T\xC0I KHO\u1EA2N ]</h3>
        <span class="muted">${B.length} IP \u0111\xE1ng ch\xFA \xFD (7 ng\xE0y)</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP ADDRESS</th>
              <th>S\u1ED0 T\xC0I KHO\u1EA2N</th>
              <th>DANH S\xC1CH T\xC0I KHO\u1EA2N</th>
              <th>HO\u1EA0T \u0110\u1ED8NG CU\u1ED0I</th>
              <th>H\xC0NH \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody>
            ${B.length===0?'<tr><td colspan="5" class="empty-state">Kh\xF4ng ph\xE1t hi\u1EC7n IP n\xE0o d\xF9ng chung nhi\u1EC1u t\xE0i kho\u1EA3n</td></tr>':B.map(y=>`
              <tr>
                <td class="cyan-val"><strong>${s(y.ip_address)}</strong></td>
                <td><span class="badge badge-mute">[${y.account_count} ACCOUNTS]</span></td>
                <td>${s(y.accounts)}</td>
                <td class="muted">${n(y.last_seen)}</td>
                <td><button class="btn btn-danger btn-sm" data-act="quick-block-ip" data-ip="${s(y.ip_address)}">Ch\u1EB7n IP</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ NH\u1EACT K\xDD PHI\xCAN \u0110\u0102NG NH\u1EACP \u2014 IP &amp; USER-AGENT ]</h3>
        <span class="muted">${b.length} phi\xEAn g\u1EA7n nh\u1EA5t</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TH\u1EDCI GIAN</th>
              <th>NG\u01AF\u1EDCI CH\u01A0I</th>
              <th>IP ADDRESS</th>
              <th>USER-AGENT</th>
            </tr>
          </thead>
          <tbody>
            ${b.length===0?'<tr><td colspan="4" class="empty-state">Ch\u01B0a c\xF3 l\u1ECBch s\u1EED phi\xEAn</td></tr>':b.map(y=>`
              <tr>
                <td class="muted">${n(y.last_seen_at||y.login_at)}</td>
                <td><strong>${s(y.display_name||`#${y.user_id}`)}</strong> <span class="muted">#${y.user_id}</span></td>
                <td class="cyan-val">${s(y.ip_address)}</td>
                <td class="ua-cell muted" title="${s(y.user_agent||"")}">${s(y.user_agent||"\u2014")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),t("addBlacklistIpBtn").onclick=()=>F("")}let M=[];async function G(H=a.state.consoleCategory,c=""){a.state.consoleCategory=H||"ALL";let V=new URLSearchParams({category:a.state.consoleCategory,search:c,limit:250}).toString(),A=await h(`/console/logs?${V}`);M=A.logs||[];let b=["ALL","CHAT","GAME","ROOM","SHOP","PAYMENT","AUTH","SECURITY","ADMIN"],B=y=>new Date(y).toLocaleTimeString("en-GB",{hour12:!1});f(`
    <div class="panel">
      <div class="panel-head">
        <h3>[ $ tail -f /var/log/cotyphu-system.log ]</h3>
        <div class="toolbar">
          <span class="muted">buffered: <b class="cyan-val">${A.total_buffered||0}</b> / 1000</span>
          <button id="consoleExportBtn" class="btn btn-secondary btn-sm">\u2B07 Xu\u1EA5t .log</button>
          <button id="consoleClearBtn" class="btn btn-danger btn-sm">X\xF3a \u0111\u1EC7m</button>
        </div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;justify-content:space-between">
        <div class="toolbar">
          ${b.map(y=>`
            <button class="btn ${a.state.consoleCategory===y?"btn-primary":"btn-ghost"} btn-sm" data-act="console-cat" data-cat="${y}">
              ${y}
            </button>
          `).join("")}
        </div>
        <div class="toolbar">
          <input id="consoleSearchInput" type="text" placeholder="l\u1ECDc user, IP, chat, action..." value="${s(c)}" />
          <button id="consoleSearchBtn" class="btn btn-secondary btn-sm">L\u1ECCC</button>
        </div>
      </div>

      <div id="consoleTerminalBox" class="console-terminal">
        ${M.length===0?'<div class="empty-state">&gt; Ch\u01B0a c\xF3 s\u1EF1 ki\u1EC7n n\xE0o trong b\u1ED9 \u0111\u1EC7m. H\xE3y th\u1EED chat, mua \u0111\u1ED3, tung x\xFAc x\u1EAFc ho\u1EB7c \u0111\u0103ng nh\u1EADp \u1EDF trang game...</div>':[...M].reverse().map(y=>`
            <div class="console-line">
              <span class="console-ts">${B(y.ts)}</span>
              <span class="console-cat cat-${s(y.category)}">[${s(y.category)}]</span>
              <span class="cyan-val">${s(y.ip)}</span>
              <span>${y.user_id?`<strong>${s(y.username||`u#${y.user_id}`)}</strong> <span class="muted">#${y.user_id}</span>`:`<span class="muted">${s(y.username||"system")}</span>`}</span>
              <div>
                <span style="color:${y.level==="ERR"?"var(--red)":y.level==="WARN"?"var(--amber)":"var(--text)"}"><strong>${s(y.action)}</strong></span>
                ${y.detail?` <span class="console-detail">\u2192 ${s(y.detail)}</span>`:""}
              </div>
            </div>
          `).join("")}
      </div>
    </div>
  `),t("consoleSearchBtn").onclick=()=>G(a.state.consoleCategory,t("consoleSearchInput").value),t("consoleSearchInput").onkeydown=y=>{y.key==="Enter"&&t("consoleSearchBtn").click()},t("consoleClearBtn").onclick=async()=>{let y=await h("/console/clear",{method:"POST"});i(y.message||"\u0110\xE3 x\xF3a \u0111\u1EC7m Console"),G(a.state.consoleCategory,t("consoleSearchInput")?.value||"")},t("consoleExportBtn").onclick=()=>{let y=M.map(l=>`${new Date(l.ts).toISOString()} [${l.category}] [${l.level}] ip=${l.ip} user=${l.user_id||"-"} ${l.action} ${l.detail?"-> "+l.detail:""}`),u=new Blob([y.join(`
`)],{type:"text/plain;charset=utf-8"}),S=URL.createObjectURL(u),g=document.createElement("a");g.href=S,g.download=`cotyphu_system_${Date.now()}.log`,g.click(),URL.revokeObjectURL(S),i("\u2B07 \u0110\xE3 t\u1EA3i file nh\u1EADt k\xFD .log!")}}return{renderAuditTableHtml:I,renderAuditLogs:$,renderSecurity:P,openBlockIpModal:F,renderBlacklistAndSessions:T,renderSystemConsole:G}}var Me=Object.freeze({min:12,max:96});var za=37,Lt=Object.freeze({start:0,chest:9,teacher:18,monster:28}),Ae=Object.freeze({land:"\xD4 th\u01B0\u1EDDng",start:"Xu\u1EA5t ph\xE1t",chest:"R\u01B0\u01A1ng c\u01A1 h\u1ED9i",teacher:"Th\u1EA7y gi\xE1o",monster:"Qu\xE1i v\u1EADt"}),ht=Object.freeze({move_plus_1:"Ti\u1EBFn th\xEAm 1 \xF4",move_plus_2:"Ti\u1EBFn th\xEAm 2 \xF4",move_plus_3:"Ti\u1EBFn th\xEAm 3 \xF4",teleport_safe_cell:"D\u1ECBch chuy\u1EC3n \u0111\u1EBFn m\u1ED9t \xF4 tr\u1ED1ng",go_to_teacher:"\u0110i t\u1EDBi Th\u1EA7y gi\xE1o",go_to_monster:"\u0110i t\u1EDBi Qu\xE1i v\u1EADt",extra_roll:"Tung x\xFAc x\u1EAFc th\xEAm",bonus_money:"Nh\u1EADn ti\u1EC1n th\u01B0\u1EDFng",buff_random_cell:"N\xE2ng c\u1EA5p ho\u1EB7c t\u0103ng gi\xE1 tr\u1ECB Tinh C\u1EA7u c\u1EE7a m\xECnh",free_rent:"Mi\u1EC5n m\u1ED9t l\u1EA7n ti\u1EC1n thu\xEA",downgrade_enemy_cell:"Gi\u1EA3m c\u1EA5p ho\u1EB7c gi\xE1 tr\u1ECB Tinh C\u1EA7u \u0111\u1ED1i th\u1EE7",send_enemy_back:"\u0110\u1EA9y \u0111\u1ED1i th\u1EE7 l\xF9i 2 \xF4"}),Yn=Object.freeze(Object.fromEntries(Object.keys(ht).map(a=>[a,1])));function Ue(a=Yn){if(!a||typeof a!="object"||Array.isArray(a)||Object.keys(a).some(t=>!Object.hasOwn(ht,t)))throw new Error("Danh s\xE1ch hi\u1EC7u \u1EE9ng R\u01B0\u01A1ng kh\xF4ng h\u1EE3p l\u1EC7.");let e=Object.fromEntries(Object.keys(ht).map(t=>[t,a[t]??0]));if(Object.values(e).some(t=>!Number.isInteger(t)||t<0||t>100)||!Object.values(e).some(t=>t>0))throw new Error("Tr\u1ECDng s\u1ED1 ph\u1EA3i t\u1EEB 0 \u0111\u1EBFn 100 v\xE0 c\u1EA7n \xEDt nh\u1EA5t m\u1ED9t hi\u1EC7u \u1EE9ng \u0111ang b\u1EADt.");return e}function ut(a,e){return a?.role&&Object.hasOwn(Ae,a.role)?a.role:e===za&&Object.keys(Lt).find(t=>Lt[t]===a?.index)||"land"}function Bt(a,{allowUnplaced:e=!1}={}){if(!Array.isArray(a)||a.length<Me.min||a.length>Me.max)throw new Error(`B\u1EA3n \u0111\u1ED3 c\u1EA7n ${Me.min}\u2013${Me.max} \xF4, t\xEDnh c\u1EA3 Xu\u1EA5t ph\xE1t.`);let t=new Set,s=new Set,o=a.map((n,i)=>{let h=ut({...n,index:i},a.length);if(n?.role!=null&&!Object.hasOwn(Ae,n.role))throw new Error(`Lo\u1EA1i \xF4 #${i} kh\xF4ng h\u1EE3p l\u1EC7.`);if(i===0!=(h==="start"))throw new Error("\xD4 #0 ph\u1EA3i l\xE0 Xu\u1EA5t ph\xE1t.");if(h!=="land"&&t.has(h))throw new Error(`Ch\u1EC9 \u0111\u01B0\u1EE3c \u0111\u1EB7t m\u1ED9t \xF4 ${Ae[h]}.`);h!=="land"&&t.add(h);let m=$=>{let P=n?.[$];return typeof P!="number"&&typeof P!="string"||String(P).trim()===""?NaN:Number(Number(P).toFixed(4))},p=m("x"),f=m("y"),L=e&&n?.x===null&&n?.y===null;if(!L){if(![p,f].every(P=>Number.isFinite(P)&&P>=.02&&P<=.98))throw new Error(`Ch\u01B0a \u0111\u1EB7t t\u1ECDa \u0111\u1ED9 h\u1EE3p l\u1EC7 cho \xF4 #${i}.`);let $=`${p},${f}`;if(s.has($))throw new Error(`\xD4 #${i} tr\xF9ng t\u1ECDa \u0111\u1ED9 v\u1EDBi \xF4 kh\xE1c.`);s.add($)}let I=($,P)=>Number($)>=.004&&Number($)<=.12?Number($):P;return{index:i,role:h,type:h==="land"?"land":"skill",x:L?null:p,y:L?null:f,hw:I(n.hw,.022),hh:I(n.hh,.018),name:h==="land"?`Cell ${i}`:Ae[h]}});if(t.size!==4)throw new Error("C\u1EA7n \u0111\u1EE7 b\u1ED1n \xF4 Xu\u1EA5t ph\xE1t, R\u01B0\u01A1ng, Th\u1EA7y gi\xE1o v\xE0 Qu\xE1i v\u1EADt.");return o}var Di={size:za,...Lt,special:new Set(Object.values(Lt))};function Ce(a){return Number.isFinite(a.x)&&Number.isFinite(a.y)}function Ka(a){return Number.isInteger(a)&&a>=Me.min&&a<=Me.max}function ja(a="land"){return{role:a,x:null,y:null}}function Xa(a){let e=new Map([[0,"start"],[Math.floor(a/4),"chest"],[Math.floor(a/2),"teacher"],[Math.floor(a*3/4),"monster"]]);return Array.from({length:a},(t,s)=>ja(e.get(s)))}function Ya(a,e,t){let s=e-a.length;if(s>0)return[...a.slice(0,t+1),...Array.from({length:s},()=>ja()),...a.slice(t+1)];let o=a.filter(h=>h.role==="land").reverse(),n=[...o.filter(h=>!Ce(h)),...o.filter(Ce)],i=new Set(n.slice(0,-s));return a.filter(h=>!i.has(h))}function Wa(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,showToast:n,api:i,openModal:h,closeModal:m,setTabHtml:p}=a,f=(...j)=>a.loadTab(...j),L=(...j)=>a.renderStudioAudio(...j),I=(...j)=>a.renderStudioWeather(...j),$=(...j)=>a.renderStudioDice(...j),P=null,F=[],T=[],M=[],G="cotyphu_map_coords_backup",H="cotyphu_map_coords_manual_backup",c={editingId:null,sourceMapId:null,name:"",imageUrl:"/assets/scenes/bg_board_default.jpg",pickedImageDataUrl:null,boardPath:[],defaultBoardPath:[],selectedCell:0,autoAdvance:!1,maps:[],activeMapId:"default",chestWeights:Ue(),undoStack:[],redoStack:[]};function V(j){return(j||[]).map((R,Y)=>({...R,index:Y,role:ut({...R,index:Y},j.length)}))}function A(){return c.boardPath.map(j=>`<option value="${j.index}">\xD4 #${j.index}${j.role!=="land"?` \xB7 ${Ae[j.role]}`:""}${Ce(j)?"":" \xB7 Ch\u01B0a \u0111\u1EB7t"}</option>`).join("")}function b(j=""){c.boardPath?.length&&(c.undoStack.push({boardPath:V(c.boardPath),chestWeights:{...c.chestWeights},selectedCell:c.selectedCell,reason:j}),c.undoStack.length>60&&c.undoStack.shift(),c.redoStack=[],y())}function B(j=G){try{if(!c.boardPath?.length)return;localStorage.setItem(j,JSON.stringify({saved_at:new Date().toISOString(),name:e("mapNameInput")?.value?.trim()||c.name||"Auto-backup",board_path:V(c.boardPath),selected_cell:c.selectedCell,chest_weights:c.chestWeights}))}catch{}}function y(){e("mapUndoBtn")&&(e("mapUndoBtn").disabled=c.undoStack.length===0,e("mapUndoBtn").textContent=`\u21B6 Ho\xE0n t\xE1c (${c.undoStack.length})`),e("mapRedoBtn")&&(e("mapRedoBtn").disabled=c.redoStack.length===0,e("mapRedoBtn").textContent=`\u21B7 L\xE0m l\u1EA1i (${c.redoStack.length})`)}function u(){if(!c.undoStack.length)return n("Kh\xF4ng c\xF3 b\u01B0\u1EDBc n\xE0o \u0111\u1EC3 ho\xE0n t\xE1c","error");c.redoStack.push({boardPath:V(c.boardPath),chestWeights:{...c.chestWeights},selectedCell:c.selectedCell});let j=c.undoStack.pop();c.boardPath=j.boardPath,c.chestWeights=j.chestWeights||c.chestWeights,c.selectedCell=j.selectedCell,ee(),Q(),B(),y(),n(`\u21B6 \u0110\xE3 ho\xE0n t\xE1c (Ctrl+Z) \u2014 c\xF2n ${c.undoStack.length} b\u01B0\u1EDBc`)}function S(){if(!c.redoStack.length)return;c.undoStack.push({boardPath:V(c.boardPath),chestWeights:{...c.chestWeights},selectedCell:c.selectedCell});let j=c.redoStack.pop();c.boardPath=j.boardPath,c.chestWeights=j.chestWeights||c.chestWeights,c.selectedCell=j.selectedCell,ee(),Q(),B(),y(),n("\u21B7 \u0110\xE3 l\xE0m l\u1EA1i (Ctrl+Y)")}let g={presets:[],activeId:"default",previewId:null,editingId:null,editingName:"",timeMode:"auto",fixedHour:12,simHour:new Date().getHours()+new Date().getMinutes()/60,previewDayUrl:"/assets/ui/lobby/background_light.png",previewNightUrl:"/assets/ui/lobby/background_dark.png",pickedDayDataUrl:null,pickedNightDataUrl:null,islands:[],defaultIslands:[],selectedIslandKey:"play"},l={sceneType:"rating",editingId:null,name:"",imageUrl:"/assets/scenes/bg_rating_default.png",pickedImageDataUrl:null,spots:[],defaultSpots:[],selectedSpotIdx:0,presets:[],activeId:"default"},d={slot:"monster",mode:"idle",idleDataUrls:[],attackDataUrls:[],fps:12,scale:1,frameIdx:0,playing:!0},r={skinId:null,mode:"idle",idleDataUrls:[],runDataUrls:[],hurtDataUrls:[],fps:12,frameIdx:0,playing:!0};function v(){P&&(clearInterval(P),P=null),a.state.weatherPreviewEngine&&(a.state.weatherPreviewEngine.destroy(),a.state.weatherPreviewEngine=null),a.state.dicePreviewEngine&&(a.state.dicePreviewEngine.destroy(),a.state.dicePreviewEngine=null)}function x(j){return[...j].sort((R,Y)=>(R.webkitRelativePath||R.name).localeCompare(Y.webkitRelativePath||Y.name,void 0,{numeric:!0,sensitivity:"base"}))}function k(j){return Promise.all(j.map(R=>new Promise((Y,Z)=>{let C=new FileReader;C.onload=()=>Y(C.result),C.onerror=()=>Z(new Error(`Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file ${R.name}`)),C.readAsDataURL(R)})))}function w(j,R,Y="studioPreviewImg",Z="studioFrameHud",C=!0){v();let z=()=>{let W=e(Y),ne=e(Z);if(!W||!ne)return v();let he=R();if(!he||!he.length){ne.textContent="CH\u01AFA C\xD3 \u1EA2NH";return}let fe=j.frameIdx%he.length;W.src=he[fe],C&&(W.style.transform=`scale(${j.scale||1})`),ne.textContent=`${j.mode.toUpperCase()} \u2022 ${String(fe+1).padStart(2,"0")}/${String(he.length).padStart(2,"0")} \u2022 ${j.fps} FPS`,j.playing&&(j.frameIdx=(fe+1)%he.length)};z();let U=Math.max(33,Math.round(1e3/(j.fps||12)));P=setInterval(z,U)}function E(){return`
    <div class="subtab-bar">
      ${[{key:"npcs",label:"01. NPC & R\u01B0\u01A1ng Kho B\xE1u"},{key:"skins",label:"02. Nh\xE2n v\u1EADt & Trang ph\u1EE5c"},{key:"tarots",label:"03. \u1EA2nh Th\u1EBB b\xE0i Tarot"},{key:"backgrounds",label:"04. Ph\xF4ng n\u1EC1n"},{key:"orbs",label:"05. Tinh C\u1EA7u (Orbs)"},{key:"maps",label:"06. B\u1EA3n \u0111\u1ED3 Game"},{key:"lobby",label:"07. S\u1EA3nh Ch\u1EDD Ng\xE0y/\u0110\xEAm"},{key:"scenes",label:"08. BXH & Nghi\xEAn C\u1EE9u"},{key:"audio",label:"09. \xC2m Thanh & Nh\u1EA1c N\u1EC1n"},{key:"weather",label:"10. Th\u1EDDi Ti\u1EBFt & S\u1EF1 Ki\u1EC7n VN"},{key:"dice",label:"11. X\xFAc X\u1EAFc 3D & N\xFAt Tung"}].map(R=>`
        <button class="btn ${a.state.studioSubTab===R.key?"btn-primary":"btn-secondary"} btn-sm" data-act="studio-subtab" data-sub="${R.key}">
          ${R.label}
        </button>
      `).join("")}
    </div>
  `}async function q(){if(v(),a.state.studioSubTab==="npcs")return K();if(a.state.studioSubTab==="skins")return X();if(a.state.studioSubTab==="tarots")return te();if(a.state.studioSubTab==="backgrounds")return le();if(a.state.studioSubTab==="orbs")return _();if(a.state.studioSubTab==="maps")return se();if(a.state.studioSubTab==="lobby")return me();if(a.state.studioSubTab==="scenes")return ke();if(a.state.studioSubTab==="audio")return L();if(a.state.studioSubTab==="weather")return I();if(a.state.studioSubTab==="dice")return $()}async function K(){let R=(await i("/assets/npcs")).npcs||{},Y=R[d.slot]||R.monster;d.idleDataUrls.length===0&&Y&&(d.fps=Number(Y.fps||12),d.scale=Number(Y.scale||1),d.idleDataUrls=[...Y.preview_idle_frames||[]],d.attackDataUrls=[...Y.preview_attack_frames||[]],d.frameIdx=0);let Z=["monster","teacher","treasure"].map(W=>{let ne=R[W];if(!ne)return"";let he=d.slot===W;return`
      <div class="panel" style="margin-bottom:0;${he?"border-color:var(--green)":""}">
        <div class="panel-head">
          <h3>[ ${t(ne.label)} ]</h3>
          ${ne.is_custom?`<span class="badge badge-online">[CUSTOM \u2022 ${ne.preview_idle_frames.length} IDLE${ne.preview_attack_frames.length?` / ${ne.preview_attack_frames.length} ATK`:""}]</span>`:`<span class="badge badge-offline">[DEFAULT \u2022 ${ne.preview_idle_frames.length} FRAMES]</span>`}
        </div>
        <div style="display:flex;gap:14px;align-items:center">
          <div class="sprite-stage" style="width:92px;height:92px">
            <img src="${t(ne.preview_url)}" alt="${t(ne.name)}" />
          </div>
          <div style="flex:1;min-width:0">
            <div><strong>${t(ne.name)}</strong></div>
            <div class="muted">FPS: ${ne.fps} \u2022 Scale: ${ne.scale}x</div>
            <div class="muted" style="margin-top:4px;word-break:break-all">${ne.is_custom?`${t(ne.disk_folder)}/`:"\u0110ang d\xF9ng asset m\u1EB7c \u0111\u1ECBnh"}</div>
            <div class="actions-cell" style="margin-top:10px">
              <button class="btn ${he?"btn-primary":"btn-secondary"} btn-sm" data-act="select-npc-slot" data-slot="${W}">
                ${he?"\u0110ANG CH\u1EC8NH S\u1EECA":"CH\u1ECCN THAY \u1EA2NH"}
              </button>
              ${ne.is_custom?`<button class="btn btn-danger btn-sm" data-act="reset-npc-slot" data-slot="${W}">Kh\xF4i ph\u1EE5c g\u1ED1c</button>`:""}
            </div>
          </div>
        </div>
      </div>
    `}).join(""),C=Y?.animations?.includes("attack");p(`
    ${E()}
    <div class="sprite-card-grid">${Z}</div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ LIVE DEMO &amp; UPLOAD: ${t(Y?.label||d.slot)} ]</h3>
        <span class="muted">T\u1EF1 nh\u1EADn di\u1EC7n folder Idle / Attack v\xE0 ghi file th\u1EADt v\xE0o \u1ED5 c\u1EE9ng</span>
      </div>

      <div class="studio-layout">
        <div>
          <div class="sprite-stage">
            <img id="studioPreviewImg" src="${t(Y?.preview_url||"")}" alt="Live Demo" />
            <div class="sprite-stage-hud"><span id="studioFrameHud">LOADING...</span></div>
          </div>
          <div class="toolbar" style="margin-top:8px;justify-content:center">
            <button id="studioModeIdleBtn" class="btn ${d.mode==="idle"?"btn-primary":"btn-secondary"} btn-sm">IDLE (${d.idleDataUrls.length})</button>
            ${C?`<button id="studioModeAtkBtn" class="btn ${d.mode==="attack"?"btn-primary":"btn-secondary"} btn-sm">ATTACK (${d.attackDataUrls.length})</button>`:""}
            <button id="studioPlayToggleBtn" class="btn btn-ghost btn-sm">${d.playing?"":"\u25B6"}</button>
          </div>
        </div>

        <div class="studio-controls">
          <div class="drop-zone">
            <div style="font-weight:700;color:var(--green);margin-bottom:6px">C\xC1CH 1: CH\u1ECCN C\u1EA2 TH\u01AF M\u1EE4C NH\xC2N V\u1EACT</div>
            <div class="muted" style="margin-bottom:8px">Ch\u1ECDn th\u01B0 m\u1EE5c ch\u1EE9a <code>Idle</code> / <code>Attacking</code> (ho\u1EB7c ch\u1EE9a to\xE0n \u1EA3nh Idle). T\u1EF1 \u0111\u1ED9ng t\xE1ch v\xE0 s\u1EAFp x\u1EBFp \u0111\xFAng th\u1EE9 t\u1EF1 frame.</div>
            <input id="studioFolderInput" type="file" webkitdirectory directory multiple accept="image/png,image/webp,image/jpeg" />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label>C\xC1CH 2: CH\u1ECCN NHI\u1EC0U \u1EA2NH IDLE (.PNG)</label>
              <input id="studioIdleFilesInput" type="file" multiple accept="image/png,image/webp,image/jpeg" />
            </div>
            ${C?`
              <div class="field">
                <label>CH\u1ECCN NHI\u1EC0U \u1EA2NH ATTACK (.PNG)</label>
                <input id="studioAttackFilesInput" type="file" multiple accept="image/png,image/webp,image/jpeg" />
              </div>
            `:"<div></div>"}
          </div>

          <div class="field">
            <label>T\xCAN HI\u1EC2N TH\u1ECA NPC</label>
            <input id="studioNpcNameInput" value="${t(Y?.name||"")}" />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label>T\u1ED0C \u0110\u1ED8 FPS (<span id="studioFpsVal">${d.fps}</span>)</label>
              <input id="studioFpsRange" type="range" min="6" max="24" step="1" value="${d.fps}" />
            </div>
            <div class="field">
              <label>T\u1EC8 L\u1EC6 SCALE (<span id="studioScaleVal">${d.scale}</span>x)</label>
              <input id="studioScaleRange" type="range" min="0.4" max="2.0" step="0.05" value="${d.scale}" />
            </div>
          </div>

          <div class="toolbar">
            <button id="studioSaveBtn" class="btn btn-primary">L\u01AFU &amp; GHI V\xC0O \u1ED4 C\u1EE8NG D\u1EF0 \xC1N</button>
            <span class="muted">L\u01B0u v\xE0o <code>assets/custom/npcs/${t(d.slot)}/</code></span>
          </div>
        </div>
      </div>
    </div>
  `);let z=()=>d.mode==="attack"&&d.attackDataUrls.length>0?d.attackDataUrls:d.idleDataUrls,U=()=>{e("studioModeIdleBtn")&&(e("studioModeIdleBtn").textContent=`IDLE (${d.idleDataUrls.length})`,e("studioModeIdleBtn").className=`btn ${d.mode==="idle"?"btn-primary":"btn-secondary"} btn-sm`),e("studioModeAtkBtn")&&(e("studioModeAtkBtn").textContent=`ATTACK (${d.attackDataUrls.length})`,e("studioModeAtkBtn").className=`btn ${d.mode==="attack"?"btn-primary":"btn-secondary"} btn-sm`)};e("studioFolderInput").onchange=async W=>{let ne=x([...W.target.files||[]].filter(Re=>/\.(png|webp|jpe?g)$/i.test(Re.name)));if(!ne.length)return n("Kh\xF4ng t\xECm th\u1EA5y \u1EA3nh PNG/WebP/JPG trong th\u01B0 m\u1EE5c!","error");let he=[],fe=[],Ne=[];for(let Re of ne){let kt=(Re.webkitRelativePath||Re.name).toLowerCase();/attack|shoot|slash|cast|throw|greet/i.test(kt)?fe.push(Re):/idle|stand|blink|breath/i.test(kt)?he.push(Re):Ne.push(Re)}let Qe=he.length>0?he.slice(0,60):Ne.slice(0,60),nt=C?fe.slice(0,60):[];d.idleDataUrls=await k(Qe),d.attackDataUrls=nt.length?await k(nt):[],d.frameIdx=0,d.mode="idle",U(),w(d,z),n(`\u0110\xE3 n\u1EA1p Demo: ${d.idleDataUrls.length} Idle${nt.length?` + ${d.attackDataUrls.length} Attack`:""}`)},e("studioIdleFilesInput").onchange=async W=>{let ne=x([...W.target.files||[]]).slice(0,60);ne.length&&(d.idleDataUrls=await k(ne),d.frameIdx=0,d.mode="idle",U(),w(d,z))},e("studioAttackFilesInput")&&(e("studioAttackFilesInput").onchange=async W=>{let ne=x([...W.target.files||[]]).slice(0,60);ne.length&&(d.attackDataUrls=await k(ne),d.frameIdx=0,d.mode="attack",U(),w(d,z))}),e("studioModeIdleBtn").onclick=()=>{d.mode="idle",d.frameIdx=0,U(),w(d,z)},e("studioModeAtkBtn")&&(e("studioModeAtkBtn").onclick=()=>{d.mode="attack",d.frameIdx=0,U(),w(d,z)}),e("studioPlayToggleBtn").onclick=()=>{d.playing=!d.playing,e("studioPlayToggleBtn").textContent=d.playing?"":"\u25B6"},e("studioFpsRange").oninput=W=>{d.fps=Number(W.target.value),e("studioFpsVal").textContent=d.fps,w(d,z)},e("studioScaleRange").oninput=W=>{d.scale=Number(W.target.value),e("studioScaleVal").textContent=d.scale,e("studioPreviewImg")&&(e("studioPreviewImg").style.transform=`scale(${d.scale})`)},e("studioSaveBtn").onclick=async()=>{let W=d.idleDataUrls.filter(fe=>String(fe).startsWith("data:image/")),ne=d.attackDataUrls.filter(fe=>String(fe).startsWith("data:image/"));if(!W.length&&!ne.length)return n("H\xE3y ch\u1ECDn th\u01B0 m\u1EE5c ho\u1EB7c \u1EA3nh PNG m\u1EDBi tr\u01B0\u1EDBc khi b\u1EA5m L\u01B0u!","error");let he=e("studioSaveBtn");he.disabled=!0,he.textContent="\u0110ANG GHI FILE...";try{let fe=await i(`/assets/npcs/${d.slot}/upload`,{method:"POST",body:JSON.stringify({name:e("studioNpcNameInput").value.trim(),fps:d.fps,scale:d.scale,idle_frames:W,attack_frames:ne})});if(!fe.success)return n(fe.message,"error");n(fe.message),d.idleDataUrls=[],d.attackDataUrls=[],K()}finally{he.disabled=!1,he.textContent="L\u01AFU & GHI V\xC0O \u1ED4 C\u1EE8NG D\u1EF0 \xC1N"}},w(d,z)}async function X(){F=(await i("/assets/skins")).skins||[],!r.skinId&&F.length&&(r.skinId=F[0].skin_id);let R=F.find(C=>C.skin_id===Number(r.skinId))||F[0];if(R&&r.idleDataUrls.length===0&&(r.idleDataUrls=[...R.preview_idle_frames||[]],r.runDataUrls=[...R.preview_run_frames||[]],r.hurtDataUrls=[...R.preview_hurt_frames||[]],r.frameIdx=0),p(`
    ${E()}

    ${R?`
      <div class="panel">
        <div class="panel-head">
          <h3>[ LIVE DEMO &amp; THAY TRANG PH\u1EE4C: ${t(R.character_name)} \u2014 SKIN ${R.skin_number} ]</h3>
          <div class="actions-cell">
            ${R.has_backup?`<button class="btn btn-danger btn-sm" data-act="reset-skin-slot" data-id="${R.skin_id}">\u21A9 Kh\xF4i ph\u1EE5c \u1EA3nh g\u1ED1c</button>`:""}
          </div>
        </div>

        <div class="studio-layout">
          <div>
            <div class="sprite-stage">
              <img id="skinPreviewImg" src="${t(R.preview_url)}" alt="${t(R.character_name)}" />
              <div class="sprite-stage-hud"><span id="skinFrameHud">LOADING...</span></div>
            </div>
            <div class="toolbar" style="margin-top:8px;justify-content:center">
              <button id="skinModeIdleBtn" class="btn ${r.mode==="idle"?"btn-primary":"btn-secondary"} btn-sm">IDLE (${r.idleDataUrls.length})</button>
              <button id="skinModeRunBtn" class="btn ${r.mode==="run"?"btn-primary":"btn-secondary"} btn-sm">RUN (${r.runDataUrls.length})</button>
              <button id="skinModeHurtBtn" class="btn ${r.mode==="hurt"?"btn-primary":"btn-secondary"} btn-sm">HURT (${r.hurtDataUrls.length})</button>
              <button id="skinPlayBtn" class="btn btn-ghost btn-sm">${r.playing?"":"\u25B6"}</button>
            </div>
          </div>

          <div class="studio-controls">
            <div class="drop-zone">
              <div style="font-weight:700;color:var(--green);margin-bottom:6px">CH\u1ECCN C\u1EA2 TH\u01AF M\u1EE4C SKIN (T\u1EF0 T\xC1CH IDLE / RUN / HURT)</div>
              <div class="muted" style="margin-bottom:8px">Ch\u1ECDn th\u01B0 m\u1EE5c <code>PNG Sequences</code> c\u1EE7a nh\xE2n v\u1EADt b\u1EA5t k\u1EF3 \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 nh\u1EADn di\u1EC7n <code>Idle</code>, <code>Run Throwing</code>/<code>Running</code>, <code>Hurt</code> v\xE0 t\u1EF1 sao l\u01B0u b\u1EA3n g\u1ED1c tr\u01B0\u1EDBc khi ghi \u0111\xE8!</div>
              <input id="skinFolderInput" type="file" webkitdirectory directory multiple accept="image/png,image/webp,image/jpeg" />
            </div>

            <div class="form-grid-2">
              <div class="field"><label>HO\u1EB6C CH\u1ECCN \u1EA2NH IDLE</label><input id="skinIdleInput" type="file" multiple accept="image/png,image/webp,image/jpeg" /></div>
              <div class="field"><label>HO\u1EB6C CH\u1ECCN \u1EA2NH RUN</label><input id="skinRunInput" type="file" multiple accept="image/png,image/webp,image/jpeg" /></div>
            </div>
            <div class="form-grid-2">
              <div class="field"><label>HO\u1EB6C CH\u1ECCN \u1EA2NH HURT</label><input id="skinHurtInput" type="file" multiple accept="image/png,image/webp,image/jpeg" /></div>
              <div class="field"><label>GI\xC1 B\xC1N SKIN (ECOIN)</label><input id="skinPriceInput" type="number" min="0" value="${R.price}" /></div>
            </div>

            <div class="toolbar">
              <button id="skinSaveBtn" class="btn btn-primary">L\u01AFU TRANG PH\u1EE4C &amp; GI\xC1 V\xC0O GAME</button>
              <span class="muted"><code>${t(R.disk_folder)}</code></span>
            </div>
          </div>
        </div>
      </div>
    `:""}

    <div class="panel">
      <div class="panel-head">
        <h3>[ DANH S\xC1CH T\u1EA4T C\u1EA2 NH\xC2N V\u1EACT &amp; TRANG PH\u1EE4C (${F.length}) ]</h3>
        <span class="muted">B\u1EA5m v\xE0o b\u1EA5t k\u1EF3 trang ph\u1EE5c n\xE0o \u0111\u1EC3 xem ho\u1EA1t \u1EA3nh &amp; thay h\xECnh</span>
      </div>
      <div class="asset-card-grid">
        ${F.map(C=>`
          <div class="asset-item-card ${C.skin_id===R?.skin_id?"selected":""}">
            <div style="display:flex;gap:10px;align-items:center;min-width:0">
              <div class="sprite-stage" style="width:68px;height:68px;flex-shrink:0">
                <img src="${t(C.preview_url)}" alt="${t(C.character_name)}" />
              </div>
              <div style="flex:1;min-width:0;overflow:hidden">
                <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${t(C.character_name)}"><strong>${t(C.character_name)}</strong></div>
                <div class="cyan-val" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Skin #${C.skin_number} ${C.is_default?"(G\u1ED1c)":""}</div>
                <div class="muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Gi\xE1: ${s(C.price)} Ecoin</div>
              </div>
            </div>
            <div class="actions-cell">
              <button class="btn ${C.skin_id===R?.skin_id?"btn-primary":"btn-secondary"} btn-sm" data-act="select-skin-slot" data-id="${C.skin_id}">
                ${C.skin_id===R?.skin_id?"\u0110ANG CH\u1ECCN":"DEMO / THAY \u1EA2NH"}
              </button>
              ${C.has_backup?'<span class="badge badge-online">[EDITED]</span>':""}
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `),!R)return;let Y=()=>r.mode==="run"&&r.runDataUrls.length?r.runDataUrls:r.mode==="hurt"&&r.hurtDataUrls.length?r.hurtDataUrls:r.idleDataUrls,Z=()=>{e("skinModeIdleBtn").textContent=`IDLE (${r.idleDataUrls.length})`,e("skinModeRunBtn").textContent=`RUN (${r.runDataUrls.length})`,e("skinModeHurtBtn").textContent=`HURT (${r.hurtDataUrls.length})`,e("skinModeIdleBtn").className=`btn ${r.mode==="idle"?"btn-primary":"btn-secondary"} btn-sm`,e("skinModeRunBtn").className=`btn ${r.mode==="run"?"btn-primary":"btn-secondary"} btn-sm`,e("skinModeHurtBtn").className=`btn ${r.mode==="hurt"?"btn-primary":"btn-secondary"} btn-sm`};e("skinFolderInput").onchange=async C=>{let z=x([...C.target.files||[]].filter(fe=>/\.(png|webp|jpe?g)$/i.test(fe.name)));if(!z.length)return n("Kh\xF4ng t\xECm th\u1EA5y \u1EA3nh trong th\u01B0 m\u1EE5c!","error");let U=[],W=[],ne=[],he=[];for(let fe of z){let Ne=(fe.webkitRelativePath||fe.name).toLowerCase();/hurt|hit|damage/i.test(Ne)?ne.push(fe):/run|walk/i.test(Ne)?W.push(fe):/idle|stand/i.test(Ne)?U.push(fe):he.push(fe)}(U.length||he.length)&&(r.idleDataUrls=await k((U.length?U:he).slice(0,60))),W.length&&(r.runDataUrls=await k(W.slice(0,60))),ne.length&&(r.hurtDataUrls=await k(ne.slice(0,60))),r.frameIdx=0,r.mode="idle",Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1),n(`\u0110\xE3 n\u1EA1p Demo Skin: Idle=${U.length||he.length}, Run=${W.length}, Hurt=${ne.length}`)},e("skinIdleInput").onchange=async C=>{let z=x([...C.target.files||[]]).slice(0,60);z.length&&(r.idleDataUrls=await k(z),r.mode="idle",r.frameIdx=0,Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1))},e("skinRunInput").onchange=async C=>{let z=x([...C.target.files||[]]).slice(0,60);z.length&&(r.runDataUrls=await k(z),r.mode="run",r.frameIdx=0,Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1))},e("skinHurtInput").onchange=async C=>{let z=x([...C.target.files||[]]).slice(0,60);z.length&&(r.hurtDataUrls=await k(z),r.mode="hurt",r.frameIdx=0,Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1))},e("skinModeIdleBtn").onclick=()=>{r.mode="idle",r.frameIdx=0,Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1)},e("skinModeRunBtn").onclick=()=>{r.mode="run",r.frameIdx=0,Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1)},e("skinModeHurtBtn").onclick=()=>{r.mode="hurt",r.frameIdx=0,Z(),w(r,Y,"skinPreviewImg","skinFrameHud",!1)},e("skinPlayBtn").onclick=()=>{r.playing=!r.playing,e("skinPlayBtn").textContent=r.playing?"":"\u25B6"},e("skinSaveBtn").onclick=async()=>{let C=e("skinSaveBtn");C.disabled=!0,C.textContent="\u0110ANG GHI FILE...";try{let z=await i(`/assets/skins/${R.skin_id}/upload`,{method:"POST",body:JSON.stringify({price:Number(e("skinPriceInput").value||0),idle_frames:r.idleDataUrls.filter(U=>String(U).startsWith("data:image/")),run_frames:r.runDataUrls.filter(U=>String(U).startsWith("data:image/")),hurt_frames:r.hurtDataUrls.filter(U=>String(U).startsWith("data:image/"))})});if(!z.success)return n(z.message,"error");n(z.message),r.idleDataUrls=[],r.runDataUrls=[],r.hurtDataUrls=[],X()}finally{C.disabled=!1,C.textContent="L\u01AFU TRANG PH\u1EE4C & GI\xC1 V\xC0O GAME"}},w(r,Y,"skinPreviewImg","skinFrameHud",!1)}async function te(){let j=await i("/tarots");a.state.tarotStudioReady=j.studio_version===1,a.state.tarotVfxReady=j.ability_vfx_version===1,a.state.cacheTarots=j.tarots||[],p(`
    ${E()}
    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO \u1EA2NH TH\u1EBA B\xC0I TAROT (${a.state.cacheTarots.length}) ]</h3>
        <span class="muted">\u1EA2nh m\u1EDBi \u0111\u01B0\u1EE3c l\u01B0u trong b\u1EA3n nh\xE1p Tarot</span>
      </div>
      <div class="asset-card-grid">
        ${a.state.cacheTarots.map(R=>{let Y=R.draft||R,Z="/"+De(R.id,1,!0,Y),C="/"+De(R.id,2,!0,Y);return`
            <div class="asset-item-card">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                <div style="text-align:center">
                  <img class="tarot-thumb" style="height:120px" src="${Z}" alt="${t(R.name)} Lv1" onerror="this.style.opacity='0.2'" />
                  <div class="muted">LV.1</div>
                </div>
                <div style="text-align:center">
                  <img class="tarot-thumb" style="height:120px" src="${C}" alt="${t(R.name)} Lv2" onerror="this.style.opacity='0.2'" />
                  <div class="amber-val" style="font-size:11px">LV.2</div>
                </div>
              </div>
              <div><strong>#${R.id} ${t(R.name)}</strong></div>
              <div class="muted">CD: ${Number(Y.cooldown_lv1)} / ${Number(Y.cooldown_lv2)} l\u01B0\u1EE3t \u2022 <code>${t(R.effect_type||"")}</code></div>
              <button class="btn btn-primary btn-sm" data-act="edit-tarot" data-id="${R.id}">THAY \u1EA2NH &amp; S\u1EECA</button>
            </div>
          `}).join("")}
      </div>
    </div>
  `)}async function le(){T=(await i("/assets/backgrounds")).backgrounds||[],p(`
    ${E()}
    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO PH\xD4NG N\u1EC0N (BACKGROUNDS \u2014 ${T.length}) ]</h3>
        <button id="addNewBgBtn" class="btn btn-primary btn-sm">+ TH\xCAM PH\xD4NG N\u1EC0N M\u1EDAI</button>
      </div>
      <div class="asset-card-grid">
        ${T.length===0?'<div class="empty-state">Ch\u01B0a c\xF3 ph\xF4ng n\u1EC1n n\xE0o</div>':T.map(R=>`
          <div class="asset-item-card">
            <img class="bg-thumb" src="${t(R.preview_url)}" alt="${t(R.name)}" onerror="this.style.opacity='0.25'" />
            <div><strong>#${R.id} ${t(R.name)}</strong></div>
            <div class="cyan-val">Gi\xE1: ${s(R.price_ecoin)} Ecoin</div>
            <div class="muted" style="word-break:break-all">${t(R.image_path)}</div>
            <button class="btn btn-secondary btn-sm" data-act="edit-bg-asset" data-id="${R.id}">Thay \u1EA3nh &amp; S\u1EEDa</button>
          </div>
        `).join("")}
      </div>
    </div>
  `),e("addNewBgBtn").onclick=()=>D(null)}function D(j){let R=j?T.find(Z=>Number(Z.id)===Number(j)):null,Y=null;h(R?`S\u1EECA PH\xD4NG N\u1EC0N #${R.id}`:"TH\xCAM PH\xD4NG N\u1EC0N M\u1EDAI",`
    <form id="bgAssetForm">
      <div style="margin-bottom:12px">
        <img id="bgModalPreview" class="bg-thumb" src="${t(R?.preview_url||"")}" />
      </div>
      <div class="field"><label>CH\u1ECCN \u1EA2NH PH\xD4NG N\u1EC0N (PNG/WEBP/JPG)</label><input id="bgFileInput" type="file" accept="image/png,image/webp,image/jpeg" ${R?"":"required"} /></div>
      <div class="form-grid-2">
        <div class="field"><label>T\xEAn ph\xF4ng n\u1EC1n</label><input name="name" value="${t(R?.name||"")}" required /></div>
        <div class="field"><label>Gi\xE1 b\xE1n (Ecoin)</label><input name="price_ecoin" type="number" min="0" value="${Number(R?.price_ecoin||1e4)}" /></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-primary">L\u01B0u ph\xF4ng n\u1EC1n</button>
      </div>
    </form>
  `),e("bgFileInput").onchange=async Z=>{let C=Z.target.files?.[0];C&&(Y=(await k([C]))[0],e("bgModalPreview").src=Y)},e("bgAssetForm").onsubmit=async Z=>{Z.preventDefault();let C=new FormData(Z.target),z=await i(R?`/assets/backgrounds/${R.id}/upload`:"/assets/backgrounds",{method:"POST",body:JSON.stringify({name:C.get("name"),price_ecoin:Number(C.get("price_ecoin")||0),image_data_url:Y})});if(!z.success)return n(z.message,"error");n(z.message),m(),le()}}async function _(){M=(await i("/assets/orbs")).orbs||[];let R=[{color:"red",label:"TINH C\u1EA6U \u0110\u1ECE",accent:"#FF4D4F"},{color:"blue",label:"TINH C\u1EA6U XANH D\u01AF\u01A0NG",accent:"#00D8FF"},{color:"purple",label:"TINH C\u1EA6U T\xCDM",accent:"#C084FC"},{color:"orange",label:"TINH C\u1EA6U CAM",accent:"#F59E0B"}],Y=(Z,C)=>Z?`
      <div class="orb-slot-box">
        <div class="sprite-stage" style="width:100%;height:126px">
          <img src="${t(Z.preview_url)}" alt="${t(Z.color_label)} Lv.${Z.level}" style="max-height:96px" />
          <div class="sprite-stage-hud">
            <span>${C}</span>
            <span>${Z.has_backup?"[EDITED]":"[DEFAULT]"}</span>
          </div>
        </div>
        <div class="actions-cell" style="justify-content:center">
          <button class="btn btn-primary btn-sm" data-act="upload-orb-img" data-key="${t(Z.key)}">Thay Lv.${Z.level}</button>
          ${Z.has_backup?`<button class="btn btn-danger btn-sm" data-act="reset-orb-img" data-key="${t(Z.key)}">G\u1ED1c</button>`:""}
        </div>
      </div>
    `:"";p(`
    ${E()}
    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO \u1EA2NH TINH C\u1EA6U \u2014 NH\xD3M C\u1EB6P TI\u1EBEN H\xD3A LV.1 \u2192 LV.2 ]</h3>
        <span class="muted">4 nh\xF3m m\xE0u tinh c\u1EA7u \u2022 m\u1ED7i nh\xF3m li\xEAn k\u1EBFt tr\u1EF1c ti\u1EBFp C\u1EA5p 1 \u2192 C\u1EA5p 2 (C\xF3 C\xE1nh)</span>
      </div>
      <div class="orb-pair-grid">
        ${R.map(Z=>{let C=M.find(U=>U.color===Z.color&&U.level===1),z=M.find(U=>U.color===Z.color&&U.level===2);return`
            <div class="orb-pair-card" style="border-top:2px solid ${Z.accent}">
              <div class="orb-pair-head">
                <strong style="color:${Z.accent}">[ ${Z.label} ]</strong>
                <span class="muted">${Z.color.toUpperCase()} \u2022 LV.1 \u2192 LV.2</span>
              </div>
              <div class="orb-pair-body">
                ${Y(C,"LV.1 C\u01A0 B\u1EA2N")}
                <div class="orb-pair-arrow" title="N\xE2ng c\u1EA5p l\xEAn Lv.2"></div>
                ${Y(z,"LV.2 C\xD3 C\xC1NH")}
              </div>
            </div>
          `}).join("")}
      </div>
    </div>
  `)}function O(j){let R=M.find(Z=>Z.key===j);if(!R)return;let Y=null;h(`THAY \u1EA2NH ${R.color_label.toUpperCase()} (LV.${R.level})`,`
    <form id="orbImgForm">
      <div style="display:flex;justify-content:center;margin-bottom:12px">
        <div class="sprite-stage" style="width:180px;height:180px">
          <img id="orbModalPreview" src="${t(R.preview_url)}" />
        </div>
      </div>
      <div class="field">
        <label>CH\u1ECCN \u1EA2NH TINH C\u1EA6U M\u1EDAI (PNG N\u1EC0N TRONG SU\u1ED0T KHUY\u1EBEN NGH\u1ECA)</label>
        <input id="orbFileInput" type="file" accept="image/png,image/webp,image/jpeg" required />
      </div>
      <div class="muted">\u0110\u01B0\u1EDDng d\u1EABn ghi \u0111\xE8: <code>${t(R.rel_path)}</code> (t\u1EF1 sao l\u01B0u b\u1EA3n g\u1ED1c tr\u01B0\u1EDBc khi ghi).</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">H\u1EE7y</button>
        <button type="submit" class="btn btn-primary">L\u01B0u \u1EA3nh tinh c\u1EA7u</button>
      </div>
    </form>
  `),e("orbFileInput").onchange=async Z=>{let C=Z.target.files?.[0];C&&(Y=(await k([C]))[0],e("orbModalPreview").src=Y)},e("orbImgForm").onsubmit=async Z=>{if(Z.preventDefault(),!Y)return n("Vui l\xF2ng ch\u1ECDn \u1EA3nh tr\u01B0\u1EDBc!","error");let C=await i(`/assets/orbs/${R.key}/upload`,{method:"POST",body:JSON.stringify({image_data_url:Y})});if(!C.success)return n(C.message,"error");n(C.message),m(),_()}}function N(j,R){let Y=R?c.boardPath.map(z=>z===j?R:z):c.boardPath,Z=Y.every(Ce),C=Y.flatMap((z,U)=>{let W=Y[U+1]??(Z?Y[0]:null);if(!W||!Ce(z)||!Ce(W))return[];let ne=z.x*100,he=z.y*100,fe=W.x*100,Ne=W.y*100;return`M${ne},${he} L${(ne+fe)/2},${(he+Ne)/2} L${fe},${Ne}`}).join(" ");e("mapRouteShadow").setAttribute("d",C),e("mapRoute").setAttribute("d",C)}function oe(j,R){let Y=R.getBoundingClientRect(),Z=C=>Number(Math.max(.02,Math.min(.98,C)).toFixed(4));return{x:Z((j.clientX-Y.left-R.clientLeft)/R.clientWidth),y:Z((j.clientY-Y.top-R.clientTop)/R.clientHeight)}}function J(j,R){return c.boardPath.some(Y=>Y!==R&&Y.x===j.x&&Y.y===j.y)}function ie(j){c.selectedCell=j,ee(),e("mapEditorStage").querySelectorAll(".map-pin").forEach(R=>{R.classList.toggle("pin-selected",Number(R.dataset.cellIndex)===j)})}function ae(j,R){j.style.left=`${R.x*100}%`,j.style.top=`${R.y*100}%`}function Q(){let j=e("mapEditorStage");if(!j)return;N(),j.querySelectorAll(".map-pin").forEach(Y=>Y.remove());let R=document.createDocumentFragment();for(let Y of c.boardPath){if(!Ce(Y))continue;let Z=document.createElement("button");Z.type="button",Z.className=`map-pin pin-${Y.role}`,Z.classList.toggle("pin-selected",Y.index===c.selectedCell),Z.textContent=Y.index,Z.title=`#${Y.index} \xB7 ${Ae[Y.role]}`,Z.dataset.cellIndex=Y.index,ae(Z,Y),Z.onclick=C=>{C.stopPropagation(),ie(Y.index)},Z.onpointerdown=C=>{if(!C.isPrimary||C.button!==0)return;ie(Y.index),Z.setPointerCapture(C.pointerId);let{clientX:z,clientY:U,pointerId:W}=C,ne;Z.onpointermove=fe=>{fe.pointerId!==W||!Z.hasPointerCapture(W)||!ne&&Math.hypot(fe.clientX-z,fe.clientY-U)<4||(ne=oe(fe,j),ae(Z,ne),N(Y,ne))};let he=()=>{Z.onpointermove=Z.onpointerup=Z.onpointercancel=Z.onlostpointercapture=null,ae(Z,Y),N()};Z.onpointercancel=Z.onlostpointercapture=he,Z.onpointerup=fe=>{fe.pointerId===W&&(ne&&J(ne,Y)?n("V\u1ECB tr\xED n\xE0y \u0111\xE3 c\xF3 \xF4 kh\xE1c.","error"):ne&&(Y.x!==ne.x||Y.y!==ne.y)&&(b(`drag #${Y.index}`),Object.assign(Y,ne),ee(),B()),he())}},R.append(Z)}j.append(R)}function ee(){c.selectedCell=Math.min(c.selectedCell,c.boardPath.length-1);let j=c.boardPath?.[c.selectedCell];if(!j)return;if(e("mapCellSelect")){let C=A();e("mapCellSelect").dataset.list!==C&&(e("mapCellSelect").innerHTML=C,e("mapCellSelect").dataset.list=C),e("mapCellSelect").value=String(j.index)}let R=c.boardPath,Y=R.filter(C=>!Ce(C)).length,Z=e("mapTotalCells");if(Z&&Number(Z.dataset.count)!==R.length&&(Z.dataset.count=Z.value=R.length),e("mapPlacedProgress")){e("mapPlacedProgress").max=R.length,e("mapPlacedProgress").value=R.length-Y,e("mapPlacedCount").textContent=`${R.length-Y}/${R.length} \xF4 \u0111\xE3 \u0111\u1EB7t`,e("mapPlacementPrompt").textContent=Ce(j)?`\xD4 #${j.index} \xB7 ${Ae[j.role]} \xB7 K\xE9o ghim ho\u1EB7c b\u1EA5m v\xE0o v\u1ECB tr\xED m\u1EDBi.`:`B\u1EA5m v\xE0o t\xE2m \xF4 #${j.index} \xB7 ${Ae[j.role]}`,e("mapEditorStage").classList.toggle("is-placing",Y>0);for(let C of["mapSaveOnlyBtn","mapSaveActivateBtn","mapUpdateExistingBtn"])e(C)&&(e(C).disabled=Y>0);e("mapRoleSummary").querySelectorAll("button").forEach(C=>{let z=R.find(U=>U.role===C.dataset.role);C.textContent=`#${z.index} ${Ae[z.role]}`,C.dataset.placed=Ce(z),C.setAttribute("aria-pressed",String(z.index===j.index))})}if(e("mapCellXInput")&&(e("mapCellXInput").value=j.x??"",e("mapCellXInput").disabled=!Ce(j),e("mapCellYInput").disabled=!Ce(j)),e("mapCellYInput")&&(e("mapCellYInput").value=j.y??""),e("mapCellCount")&&(e("mapCellCount").textContent=`${c.boardPath.length} \xF4 (0\u2013${c.boardPath.length-1})`),e("mapRoleSelect")&&(e("mapRoleSelect").value=j.role,e("mapRoleSelect").disabled=j.index===0),e("mapRemoveCell")&&(e("mapRemoveCell").disabled=j.role!=="land"||c.boardPath.length<=Me.min),e("mapChestTitle")){e("mapChestTitle").textContent=`R\u01B0\u01A1ng c\u01A1 h\u1ED9i \xB7 \xD4 #${c.boardPath.find(z=>z.role==="chest")?.index??"?"}`;let C=Object.values(c.chestWeights).reduce((z,U)=>z+U,0);e("mapChestTitle").closest("details").querySelectorAll("[data-chest-weight]").forEach(z=>{let U=c.chestWeights[z.dataset.chestWeight];z.value=U,z.nextElementSibling.textContent=C?`${(100*U/C).toLocaleString("vi-VN",{maximumFractionDigits:1})}%`:"0%"})}}async function se(){let j=await i("/assets/maps");if(c.maps=j.maps||[],c.activeMapId=j.active_map_id||"default",c.defaultBoardPath=j.default_board_path||[],!c.boardPath.length){let C=c.maps.find(z=>z.id===c.activeMapId)||c.maps[0];C&&(c.editingId=null,c.sourceMapId=C.id,c.name=`B\u1EA3n sao \xB7 ${C.name}`,c.imageUrl=C.image_url+(C.version?`?v=${C.version}`:""),c.boardPath=V(C.board_path||c.defaultBoardPath),c.chestWeights=Ue(C.chest_weights))}p(`
    ${E()}

    <div class="panel">
      <div class="panel-head">
        <h3>[ TR\xCCNH CH\u1EC8NH B\u1EA2N \u0110\u1ED2 ]</h3>
        <span id="mapCellCount" class="badge badge-online"></span>
      </div>

      <div class="form-grid-2" style="margin-bottom:12px">
        <div class="field" style="margin-bottom:0">
          <label>T\xCAN B\u1EA2N \u0110\u1ED2 (VD: GI\xC1NG SINH 2026, T\u1EBET NGUY\xCAN \u0110\xC1N...)</label>
          <input id="mapNameInput" value="${t(c.name)}" placeholder="Nh\u1EADp t\xEAn b\u1EA3n \u0111\u1ED3..." />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>\u1EA2NH B\u1EA2N \u0110\u1ED2 M\u1EDAI (16:9 \xB7 PNG/JPG/WEBP)</label>
          <input id="mapImageFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
          <small class="muted">C\xF3 th\u1EC3 l\u01B0u b\u1EB1ng \u1EA3nh \u0111ang xem n\u1EBFu ch\u1EC9 ch\u1EC9nh \u0111\u01B0\u1EDDng \u0111i ho\u1EB7c R\u01B0\u01A1ng.</small>
        </div>
      </div>

      <section class="map-workflow">
        <div class="map-workflow-setup">
          <h4>1 \xB7 Ch\u1ECDn s\u1ED1 \xF4</h4>
          <div class="map-control-row">
            <label for="mapTotalCells">T\u1ED5ng s\u1ED1 \xF4</label>
            <input id="mapTotalCells" type="number" min="${Me.min}" max="${Me.max}"
              step="1" value="${c.boardPath.length}" aria-describedby="mapCountHelp">
            <button id="mapNewPath" class="btn btn-primary btn-sm" type="button">T\u1EA1o \u0111\u01B0\u1EDDng m\u1EDBi</button>
            <button id="mapResizePath" class="btn btn-secondary btn-sm" type="button">\u0110\u1ED5i s\u1ED1 \xF4 \u0111\u01B0\u1EDDng hi\u1EC7n t\u1EA1i</button>
          </div>
          <p id="mapCountHelp">Nh\u1EADp ${Me.min}\u2013${Me.max} \xF4, t\xEDnh c\u1EA3 Xu\u1EA5t ph\xE1t.
            Khi t\u0103ng, \xF4 m\u1EDBi n\u1EB1m sau \xF4 \u0111ang ch\u1ECDn. Khi gi\u1EA3m, \u01B0u ti\xEAn b\u1ECF \xF4 ch\u01B0a \u0111\u1EB7t, sau \u0111\xF3 b\u1ECF \xF4 th\u01B0\u1EDDng t\u1EEB cu\u1ED1i \u0111\u01B0\u1EDDng.</p>
        </div>
        <div class="map-workflow-status">
          <h4>2 \xB7 Ch\u1EA5m \xF4 theo chi\u1EC1u di chuy\u1EC3n</h4>
          <div class="map-control-row">
            <progress id="mapPlacedProgress" aria-label="Ti\u1EBFn \u0111\u1ED9 \u0111\u1EB7t \xF4"></progress>
            <strong id="mapPlacedCount"></strong>
          </div>
          <p>B\u1EAFt \u0111\u1EA7u t\u1EEB \xF4 #0. \u0110\u01B0\u1EDDng s\u1EBD t\u1EF1 n\u1ED1i v\xE0 kh\xE9p v\xF2ng khi \u0111\u1EE7 \xF4.</p>
        </div>
      </section>

      <section class="map-tools" aria-label="Ch\u1EC9nh t\u1EEBng \xF4">
        <div class="map-control-row">
          <label for="mapCellSelect">\xD4 \u0111ang ch\u1ECDn</label>
          <select id="mapCellSelect">${A()}</select>
          <label for="mapRoleSelect">Lo\u1EA1i \xF4</label>
          <select id="mapRoleSelect">${Object.entries(Ae).map(([C,z])=>`<option value="${C}" ${C==="start"?"disabled":""}>${z}</option>`).join("")}</select>
          <label class="map-check"><input id="mapAutoAdvanceChk" type="checkbox" ${c.autoAdvance?"checked":""}> T\u1EF1 chuy\u1EC3n sang \xF4 ti\u1EBFp theo</label>
          <button id="mapRemoveCell" class="btn btn-ghost btn-sm" type="button">B\u1ECF \xF4 \u0111ang ch\u1ECDn</button>
        </div>
        <div class="map-control-row" id="mapRoleSummary" aria-label="Ch\u1ECDn nhanh \xF4 \u0111\u1EB7c bi\u1EC7t">
          ${Object.keys(Ae).filter(C=>C!=="land").map(C=>`<button type="button" class="map-role" data-role="${C}">${Ae[C]}</button>`).join("")}
        </div>
        <div class="map-control-row map-placement-row">
          <strong id="mapPlacementPrompt" role="status"></strong>
          <button id="mapUndoBtn" class="btn btn-secondary btn-sm" type="button" title="Ctrl+Z">\u21B6 Ho\xE0n t\xE1c</button>
          <button id="mapRedoBtn" class="btn btn-secondary btn-sm" type="button" title="Ctrl+Y">\u21B7 L\xE0m l\u1EA1i</button>
        </div>
      </section>

      <div id="mapEditorStage" class="map-stage-wrap">
        <img id="mapStageImg" class="map-stage-img" src="${t(c.pickedImageDataUrl||c.imageUrl)}" alt="\u1EA2nh b\u1EA3n \u0111\u1ED3 \u0111\u1EC3 \u0111\u1EB7t \xF4">
        <svg class="map-stage-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="mapRouteArrow" viewBox="0 0 8 8" markerWidth="3" markerHeight="3" refX="4" refY="4" orient="auto">
              <path d="M1,1 L7,4 L1,7 Z" fill="#7cecff" stroke="#103246" stroke-width="1"/>
            </marker>
          </defs>
          <path id="mapRouteShadow" fill="none" stroke="#082432" stroke-width="4" vector-effect="non-scaling-stroke" opacity=".77"/>
          <path id="mapRoute" fill="none" stroke="#71e6ff" stroke-width="2" marker-mid="url(#mapRouteArrow)" vector-effect="non-scaling-stroke"/>
        </svg>
      </div>
      <details class="map-chest-editor map-advanced">
        <summary>T\u1ECDa \u0111\u1ED9 v\xE0 sao l\u01B0u</summary>
        <div class="map-control-row">
          <label for="mapCellXInput">X</label>
          <input id="mapCellXInput" type="number" step="0.0001" min="0.02" max="0.98">
          <label for="mapCellYInput">Y</label>
          <input id="mapCellYInput" type="number" step="0.0001" min="0.02" max="0.98">
          <button id="mapSaveBackupBtn" class="btn btn-ghost btn-sm" type="button">L\u01B0u sao l\u01B0u</button>
          <button id="mapRestoreBackupBtn" class="btn btn-secondary btn-sm" type="button">Kh\xF4i ph\u1EE5c sao l\u01B0u</button>
          <button id="mapExportJsonBtn" class="btn btn-ghost btn-sm" type="button">Xu\u1EA5t JSON</button>
          <button id="mapImportJsonBtn" class="btn btn-ghost btn-sm" type="button">Nh\u1EADp JSON</button>
          <input id="mapImportJsonFile" type="file" accept=".json,application/json" class="hidden">
          <button id="mapResetCoordsBtn" class="btn btn-ghost btn-sm" type="button">N\u1EA1p \u0111\u01B0\u1EDDng \u0111i m\u1EB7c \u0111\u1ECBnh</button>
        </div>
      </details>
      <details class="map-chest-editor">
        <summary id="mapChestTitle"></summary>
        <p class="muted">\u0110\u1EB7t 0 \u0111\u1EC3 t\u1EAFt hi\u1EC7u \u1EE9ng. T\u1EF7 l\u1EC7 b\u1EB1ng tr\u1ECDng s\u1ED1 chia cho t\u1ED5ng tr\u1ECDng s\u1ED1 \u0111ang b\u1EADt. C\u1EA5u h\xECnh \u0111\u01B0\u1EE3c l\u01B0u theo b\u1EA3n \u0111\u1ED3.</p>
        <div class="map-chest-grid">${Object.entries(ht).map(([C,z])=>`
          <label>${z}<input type="number" min="0" max="100" step="1" data-chest-weight="${C}" aria-label="Tr\u1ECDng s\u1ED1: ${z}"><output></output></label>`).join("")}
        </div>
        <button id="mapResetChest" class="btn btn-ghost btn-sm" type="button">Kh\xF4i ph\u1EE5c t\u1EF7 l\u1EC7 \u0111\u1EC1u</button>
      </details>

      <div class="toolbar" style="margin-top:12px;justify-content:space-between">
        <div class="muted">&gt; ${c.editingId?`\u0110ang ch\u1EC9nh s\u1EEDa map ID: <b class="cyan-val">${t(c.editingId)}</b>`:'Ch\u1EBF \u0111\u1ED9: <b class="accent-green">TH\xCAM MAP M\u1EDAI</b> (gi\u1EEF nguy\xEAn to\xE0n b\u1ED9 map c\u0169)'}</div>
        <div class="toolbar">
          ${c.editingId?'<button id="mapUpdateExistingBtn" class="btn btn-secondary btn-sm">C\u1EADp nh\u1EADt map n\xE0y</button>':""}
          <button id="mapSaveOnlyBtn" class="btn btn-secondary btn-sm">+ Th\xEAm v\xE0o kho</button>
          <button id="mapSaveActivateBtn" class="btn btn-primary btn-sm">TH\xCAM MAP M\u1EDAI &amp; \xC1P D\u1EE4NG</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO B\u1EA2N \u0110\u1ED2 THEO M\xD9A (${c.maps.length}) ]</h3>
        <span class="muted">\u0110ang \xE1p d\u1EE5ng: <b class="accent-green">${t(c.activeMapId)}</b></span>
      </div>
      <div class="asset-card-grid">
        ${c.maps.map(C=>{let z=C.id===c.activeMapId,U=C.id===c.editingId,W=C.image_url+(C.version?`?v=${C.version}`:"");return`
            <div class="asset-item-card ${z||U?"selected":""}" style="cursor:pointer" data-act="load-map-editor" data-id="${t(C.id)}" title="B\u1EA5m v\xE0o th\u1EBB \u0111\u1EC3 m\u1EDF l\xEAn khung k\xE9o th\u1EA3 t\u1ECDa \u0111\u1ED9">
              <img class="bg-thumb" src="${t(W)}" alt="${t(C.name)}" />
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${t(C.name)}</strong>
                ${z?'<span class="badge badge-online">[\u0110ANG D\xD9NG]</span>':'<span class="badge badge-offline">[S\u1EB4N S\xC0NG]</span>'}
              </div>
              <div class="actions-cell">
                ${z?"":`<button class="btn btn-primary btn-sm" data-act="activate-map" data-id="${t(C.id)}">\xC1p d\u1EE5ng</button>`}
                ${C.is_custom?`<button class="btn btn-danger btn-sm" data-act="delete-map" data-id="${t(C.id)}">X\xF3a</button>`:""}
              </div>
            </div>
          `}).join("")}
      </div>
    </div>
  `),Q();let R=()=>{ee(),Q(),B()};ee();let Y=C=>{let z=Number(e("mapTotalCells").value);if(!Ka(z))return e("mapTotalCells").reportValidity(),n(`Nh\u1EADp s\u1ED1 nguy\xEAn t\u1EEB ${Me.min} \u0111\u1EBFn ${Me.max}.`,"error");let{boardPath:U,selectedCell:W}=c;if(!C&&z===U.length)return;b(C?"new_path":"resize_path");let ne=C?Xa(z):Ya(U,z,W);c.boardPath=V(ne);let he=ne.findIndex(fe=>!Ce(fe));c.selectedCell=he===-1?Math.min(W,z-1):he,he>=0&&(c.autoAdvance=!0,e("mapAutoAdvanceChk").checked=!0),R()};e("mapNewPath").onclick=()=>Y(!0),e("mapResizePath").onclick=()=>Y(!1),e("mapRoleSummary").onclick=C=>{let z=C.target.closest("button")?.dataset.role,U=c.boardPath.find(W=>W.role===z);U&&ie(U.index)},e("mapRemoveCell").onclick=()=>{let C=c.boardPath;C.length<=Me.min||C[c.selectedCell]?.role!=="land"||(b("remove_cell"),C.splice(c.selectedCell,1),c.boardPath=V(C),R())},e("mapRoleSelect").onchange=C=>{let z=c.boardPath[c.selectedCell],U=C.target.value;if(!z?.index||U==="start"||z.role===U)return;if(U==="land"&&z.role!=="land")return ee(),n("\u0110\u1EC3 d\u1EDDi \xF4 \u0111\u1EB7c bi\u1EC7t, ch\u1ECDn \xF4 \u0111\xEDch r\u1ED3i g\xE1n lo\u1EA1i \xF4 v\xE0o \u0111\xF3.","error");b("change_role");let W=U!=="land"&&c.boardPath.find(ne=>ne.role===U);W&&(W.role=z.role,W.type=W.role==="land"?"land":"skill"),z.role=U,z.type=U==="land"?"land":"skill",R()},e("mapChestTitle").closest("details").onchange=C=>{let z=C.target.dataset.chestWeight;if(z)try{let U=Ue({...c.chestWeights,[z]:Number(C.target.value)});b("chest_weight"),c.chestWeights=U,R()}catch(U){n(U.message,"error"),ee()}},e("mapResetChest").onclick=()=>{b("reset_chest"),c.chestWeights=Ue(),R()},e("mapEditorStage").onclick=C=>{if(C.target.closest(".map-pin"))return;let z=c.boardPath,U=z[c.selectedCell];if(!U)return;let W=oe(C,e("mapEditorStage"));if(J(W,U))return n("V\u1ECB tr\xED n\xE0y \u0111\xE3 c\xF3 \xF4 kh\xE1c.","error");let ne=!Ce(U);if(b(`click #${U.index}`),Object.assign(U,W),c.autoAdvance){let fe=[...z.slice(U.index+1),...z.slice(0,U.index)].find(Ne=>!Ce(Ne));fe?c.selectedCell=fe.index:ne||(c.selectedCell=(U.index+1)%z.length)}R()},e("mapUndoBtn").onclick=u,e("mapRedoBtn").onclick=S,y(),e("mapSaveBackupBtn").onclick=()=>{B(H),n("\u0110\xE3 l\u01B0u t\u1ECDa \u0111\u1ED9 v\xE0 c\u1EA5u h\xECnh R\u01B0\u01A1ng.")},e("mapRestoreBackupBtn").onclick=()=>{try{let C=localStorage.getItem(H)||localStorage.getItem(G);if(!C)return n("Ch\u01B0a c\xF3 b\u1EA3n Backup t\u1ECDa \u0111\u1ED9 n\xE0o!","error");let z=JSON.parse(C),U=Bt(z?.board_path,{allowUnplaced:!0}),W=Ue(z?.chest_weights);b("restore_backup"),c.boardPath=U,c.chestWeights=W;let ne=U.find(he=>!Ce(he));c.selectedCell=U[z.selected_cell]?.index??ne?.index??0,ne&&(e("mapAutoAdvanceChk").checked=c.autoAdvance=!0),ee(),Q(),n(`\u21BA \u0110\xE3 kh\xF4i ph\u1EE5c Backup (${o(z.saved_at)})`)}catch{n("L\u1ED7i \u0111\u1ECDc b\u1EA3n Backup t\u1ECDa \u0111\u1ED9","error")}},e("mapExportJsonBtn").onclick=()=>{let C={name:e("mapNameInput")?.value?.trim()||c.name||"map_coords",exported_at:new Date().toISOString(),board_path:V(c.boardPath),chest_weights:c.chestWeights},z=new Blob([JSON.stringify(C,null,2)],{type:"application/json"}),U=URL.createObjectURL(z),W=document.createElement("a");W.href=U,W.download=`map_coords_backup_${Date.now()}.json`,W.click(),URL.revokeObjectURL(U),n("\u0110\xE3 xu\u1EA5t JSON b\u1EA3n \u0111\u1ED3.")},e("mapImportJsonBtn").onclick=()=>e("mapImportJsonFile").click(),e("mapImportJsonFile").onchange=async C=>{let z=C.target.files?.[0];if(z){try{let U=JSON.parse(await z.text()),W=Bt(Array.isArray(U)?U:U?.board_path,{allowUnplaced:!0}),ne=Ue(U?.chest_weights);b("import_json"),c.boardPath=W,c.chestWeights=ne,ee(),Q(),B(),n(`\u0110\xE3 n\u1EA1p ${W.length} \xF4 t\u1EEB ${z.name}.`)}catch(U){n(U.message,"error")}C.target.value=""}},e("mapAutoAdvanceChk").onchange=C=>{c.autoAdvance=C.target.checked},e("mapCellSelect").onchange=C=>{ie(Number(C.target.value))};for(let C of["x","y"]){let z=e(C==="x"?"mapCellXInput":"mapCellYInput");z.onchange=()=>{let U=c.boardPath[c.selectedCell],W=z.valueAsNumber,ne={...U,[C]:Number(W.toFixed(4))};if(!z.value||!z.validity.valid||J(ne,U)){n("T\u1ECDa \u0111\u1ED9 c\u1EA7n n\u1EB1m trong kho\u1EA3ng 0,02 \u0111\u1EBFn 0,98 v\xE0 kh\xF4ng tr\xF9ng \xF4 kh\xE1c.","error"),ee();return}U[C]!==ne[C]&&(b(`edit_${C} #${U.index}`),U[C]=ne[C],R())}}e("mapResetCoordsBtn").onclick=()=>{b("reset_default"),c.boardPath=V(c.defaultBoardPath),ee(),Q(),B(),n(`\u0110\xE3 n\u1EA1p \u0111\u01B0\u1EDDng m\u1EB7c \u0111\u1ECBnh g\u1ED3m ${c.boardPath.length} \xF4.`)},e("mapImageFileInput").onchange=async C=>{let z=C.target.files?.[0];z&&(c.pickedImageDataUrl=(await k([z]))[0],e("mapStageImg").src=c.pickedImageDataUrl,n("\u0110\xE3 n\u1EA1p \u1EA3nh b\u1EA3n \u0111\u1ED3 m\u1EDBi \u2014 b\u1EA5m 'Th\xEAm map m\u1EDBi & \xC1p d\u1EE5ng' \u0111\u1EC3 l\u01B0u m\xE0 kh\xF4ng m\u1EA5t map c\u0169!"))};let Z=async({asNew:C=!0,activate:z=!0})=>{let U=e("mapNameInput").value.trim();if(!U)return n("Vui l\xF2ng nh\u1EADp t\xEAn b\u1EA3n \u0111\u1ED3!","error");let W;try{W=Bt(c.boardPath)}catch(he){return n(he.message,"error")}let ne=await i("/assets/maps/save",{method:"POST",body:JSON.stringify({id:C?null:c.editingId,name:U,source_map_id:c.sourceMapId,image_data_url:c.pickedImageDataUrl,board_path:W,chest_weights:c.chestWeights,activate:z})});if(!ne.success)return n(ne.message,"error");n(ne.message),c.editingId=ne.map.id,c.sourceMapId=ne.map.id,c.name=ne.map.name,c.pickedImageDataUrl=null,c.imageUrl=ne.map?.image_url+(ne.map?.version?`?v=${ne.map.version}`:""),se()};e("mapUpdateExistingBtn")&&(e("mapUpdateExistingBtn").onclick=()=>Z({asNew:!1,activate:c.editingId===c.activeMapId})),e("mapSaveOnlyBtn").onclick=()=>Z({asNew:!0,activate:!1}),e("mapSaveActivateBtn").onclick=()=>Z({asNew:!0,activate:!0})}function re(j){let R=(j%24+24)%24;if(R>=5&&R<7.5){let Y=(R-5)/2.5,Z=Math.sin(Y*Math.PI);return{nightAlpha:.85*(1-Y),tintCss:`rgba(255, 170, 85, ${(.18*Z).toFixed(3)})`,blend:"normal",label:"B\xCCNH MINH (N\u1EAENG S\u1EDAM D\u1ECAU)"}}if(R>=7.5&&R<10.5)return{nightAlpha:0,tintCss:`rgba(255, 243, 204, ${(.08*(1-(R-7.5)/3*.5)).toFixed(3)})`,blend:"screen",label:"BU\u1ED4I S\xC1NG (N\u1EAENG NH\u1EB8)"};if(R>=10.5&&R<15.5){let Y=(R-10.5)/5;return{nightAlpha:0,tintCss:`rgba(255, 255, 255, ${(.03+.07*Math.sin(Y*Math.PI)).toFixed(3)})`,blend:"screen",label:"BU\u1ED4I TR\u01AFA (S\xC1NG R\u1EF0C R\u1EE0)"}}if(R>=15.5&&R<18.5){let Y=(R-15.5)/3,Z=Math.sin(Y*Math.PI);return{nightAlpha:.55*Y,tintCss:`rgba(255, 107, 53, ${(.24*Z).toFixed(3)})`,blend:"normal",label:"HO\xC0NG H\xD4N (CHUY\u1EC2N T\u1ED0I D\u1EA6N)"}}if(R>=18.5&&R<20.5){let Y=(R-18.5)/2;return{nightAlpha:.55+.45*Y,tintCss:`rgba(43, 30, 90, ${(.16*(1-Y*.4)).toFixed(3)})`,blend:"normal",label:"CH\u1EA0NG V\u1EA0NG (T\u1ED0I D\u1EA6N)"}}return{nightAlpha:1,tintCss:"rgba(10, 25, 54, 0.10)",blend:"normal",label:"BAN \u0110\xCAM"}}function de(j){let R=Math.floor(j)%24,Y=Math.round((j-Math.floor(j))*60)%60;return`${String(R).padStart(2,"0")}:${String(Y).padStart(2,"0")}`}function ge(){let j=(g.islands||[]).find(R=>R.key===g.selectedIslandKey)||g.islands?.[0];j&&(e("lobbyIslandSelect")&&(e("lobbyIslandSelect").value=j.key),e("lobbyIslandLabelInput")&&(e("lobbyIslandLabelInput").value=j.label||""),e("lobbyIslandXInput")&&(e("lobbyIslandXInput").value=j.x),e("lobbyIslandYInput")&&(e("lobbyIslandYInput").value=j.y))}function ce(){let j=e("lobbySimStage");j&&(j.querySelectorAll(".lobby-island-pin").forEach(R=>R.remove()),(g.islands||[]).forEach(R=>{let Y=document.createElement("div");Y.className="lobby-island-pin"+(R.key===g.selectedIslandKey?" pin-selected":""),Y.style.left=`${(R.x*100).toFixed(3)}%`,Y.style.top=`${(R.y*100).toFixed(3)}%`,Y.style.whiteSpace="pre-line",Y.style.textAlign="center";let Z=C=>{let z=String(C||"").trim().replace(/\\n/g,`
`).replace(/\s*\|\s*/g,`
`);if(!z||z.includes(`
`))return z;let U=z.split(/\s+/);if(U.length>=4){let W=Math.ceil(U.length/2);return`${U.slice(0,W).join(" ")}
${U.slice(W).join(" ")}`}return z};Y.textContent=Z(R.label),Y.title=`${R.label} (X=${R.x}, Y=${R.y}) \u2014 K\xE9o th\u1EA3 \u0111\u1EC3 di chuy\u1EC3n`,Y.onmousedown=C=>{C.stopPropagation(),g.selectedIslandKey=R.key,ge(),ce();let z=j.getBoundingClientRect(),U=ne=>{R.x=Number(Math.min(.96,Math.max(.04,(ne.clientX-z.left)/z.width)).toFixed(4)),R.y=Number(Math.min(.96,Math.max(.04,(ne.clientY-z.top)/z.height)).toFixed(4)),ge(),ce()},W=()=>{window.removeEventListener("mousemove",U),window.removeEventListener("mouseup",W)};window.addEventListener("mousemove",U),window.addEventListener("mouseup",W)},j.appendChild(Y)}))}async function me(){let j=await i("/assets/lobby");g.presets=j.presets||[],g.activeId=j.active_lobby_id||"default",g.timeMode=j.time_mode||"auto",g.fixedHour=Number(j.fixed_hour??12),g.defaultIslands=j.default_islands||[{key:"play",label:"\u0110\u1EA4U TR\u01AF\u1EDCNG TR\xCD TU\u1EC6",x:.5,y:.5393},{key:"shop",label:"C\u1EECA H\xC0NG",x:.31,y:.23},{key:"rank",label:"X\u1EBEP H\u1EA0NG",x:.12,y:.42},{key:"lab",label:"NGHI\xCAN C\u1EE8U",x:.84,y:.44}];let R=g.previewId||g.activeId,Y=g.presets.find(U=>U.id===R)||g.presets.find(U=>U.id===g.activeId)||g.presets[0];if(Y){if(g.previewId=Y.id,!g.pickedDayDataUrl&&!g.pickedNightDataUrl){let U=Y.version?`?v=${Y.version}`:"";g.previewDayUrl=Y.day_url+U,g.previewNightUrl=Y.night_url+U}g.islands.length||(g.islands=(Y.islands||g.defaultIslands).map(U=>({...U})))}let Z=g.islands.find(U=>U.key===g.selectedIslandKey)||g.islands[0]||{key:"play",label:"\u0110\u1EA4U TR\u01AF\u1EDCNG TR\xCD TU\u1EC6",x:.5,y:.5393};p(`
    ${E()}

    <div class="panel">
      <div class="panel-head">
        <h3>[ M\xD4 PH\u1ECENG S\u1EA2NH 24H &amp; K\xC9O TH\u1EA2 V\u1ECA TR\xCD 4 KHU V\u1EF0C ]</h3>
        <span class="badge ${g.timeMode==="auto"?"badge-online":"badge-mute"}">
          ${g.timeMode==="auto"?"[CH\u1EBE \u0110\u1ED8: T\u1EF0 \u0110\u1ED8NG 24H]":`[C\u1ED0 \u0110\u1ECANH DEMO: ${de(g.fixedHour)}]`}
        </span>
      </div>

      <div class="toolbar" style="margin-bottom:10px;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <div class="toolbar" style="flex-wrap:wrap;gap:6px">
          <select id="lobbyIslandSelect" style="min-width:170px">
            ${g.islands.map(U=>`<option value="${t(U.key)}" ${U.key===Z.key?"selected":""}>${t(U.label)}</option>`).join("")}
          </select>
          <span class="muted">Ch\u1EEF:</span>
          <input id="lobbyIslandLabelInput" type="text" maxlength="48" placeholder="N\u1ED9i dung ch\u1EEF (d\xF9ng | \u0111\u1EC3 xu\u1ED1ng d\xF2ng)" value="${t(Z.label)}" style="width:200px;min-width:160px" />
          <span class="muted">X:</span>
          <input id="lobbyIslandXInput" type="number" step="0.001" min="0.04" max="0.96" value="${Z.x}" style="width:82px;min-width:82px" />
          <span class="muted">Y:</span>
          <input id="lobbyIslandYInput" type="number" step="0.001" min="0.04" max="0.96" value="${Z.y}" style="width:82px;min-width:82px" />
        </div>
        <div class="toolbar">
          <button id="lobbyResetIslandsBtn" class="btn btn-ghost btn-sm">\u21BA M\u1EB7c \u0111\u1ECBnh g\u1ED1c</button>
          <button id="lobbySaveIslandsBtn" class="btn btn-primary btn-sm">L\u01B0u ch\u1EEF &amp; v\u1ECB tr\xED (${t(Y?.name||"S\u1EA3nh n\xE0y")})</button>
        </div>
      </div>

      <div id="lobbySimStage" class="map-stage-wrap" style="max-width:680px;margin:0 auto;aspect-ratio:16/9">
        <img id="lobbySimDayImg" class="map-stage-img" style="object-fit:cover" src="${t(g.pickedDayDataUrl||g.previewDayUrl)}" alt="Lobby Day" />
        <img id="lobbySimNightImg" class="map-stage-img" style="position:absolute;inset:0;object-fit:cover;transition:opacity 0.15s linear;pointer-events:none" src="${t(g.pickedNightDataUrl||g.previewNightUrl)}" alt="Lobby Night" />
        <div id="lobbySimTint" style="position:absolute;inset:0;pointer-events:none;transition:background 0.15s linear"></div>
        <div class="sprite-stage-hud" style="font-size:11px;padding:4px 10px">
          <span id="lobbySimTimeLabel">--:--</span>
          <span id="lobbySimPhaseLabel">READY</span>
        </div>
      </div>

      <div style="margin-top:12px">
        <input id="lobbyHourSlider" type="range" min="0" max="23.75" step="0.25" value="${g.simHour.toFixed(2)}" />
        <div class="toolbar" style="margin-top:8px;justify-content:space-between">
          <div class="toolbar">
            <button class="btn btn-ghost btn-sm" data-sim-hour="6.25">06:15 B\xECnh minh</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="9">09:00 S\xE1ng</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="12.5">12:30 Tr\u01B0a</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="17.25">17:15 Ho\xE0ng h\xF4n</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="19.5">19:30 Ch\u1EA1ng v\u1EA1ng</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="22.5">22:30 \u0110\xEAm</button>
          </div>
          <div class="toolbar">
            <button id="lobbyApplyAutoTimeBtn" class="btn ${g.timeMode==="auto"?"btn-primary":"btn-secondary"} btn-sm">B\u1EADt T\u1EF1 \u0111\u1ED9ng 24h</button>
            <button id="lobbyApplyFixedTimeBtn" class="btn ${g.timeMode==="fixed"?"btn-warning":"btn-secondary"} btn-sm">\xC9p gi\u1EDD n\xE0y \u0111\u1EC3 Demo</button>
          </div>
        </div>
      </div>
    </div>

    <div class="panel" id="lobbyEditFormPanel">
      <div class="panel-head">
        <h3>${g.editingId?`[ S\u1EECA B\u1ED8 S\u1EA2NH \u0110\xC3 UPLOAD: ${t(g.editingName)} ]`:"[ TH\xCAM B\u1ED8 S\u1EA2NH NG\xC0Y / \u0110\xCAM M\u1EDAI (GI\xC1NG SINH, T\u1EBET, M\xD9A H\xC8...) ]"}</h3>
        <span class="muted">${g.editingId?"B\u1ECF tr\u1ED1ng \u1EA3nh n\u1EBFu mu\u1ED1n gi\u1EEF nguy\xEAn \u1EA3nh c\u0169 \u2014 t\u1EF1 l\u01B0u k\xE8m v\u1ECB tr\xED 4 ch\u1EEF \u1EDF khung tr\xEAn":"L\u01B0u k\xE8m lu\xF4n v\u1ECB tr\xED 4 ch\u1EEF khu v\u1EF1c \u0111ang k\xE9o \u1EDF khung tr\xEAn"}</span>
      </div>
      <div class="field">
        <label>T\xCAN B\u1ED8 S\u1EA2NH CH\u1EDC</label>
        <input id="lobbyPresetNameInput" value="${t(g.editingName||"")}" placeholder="vd: S\u1EA3nh Gi\xE1ng Sinh 2026, S\u1EA3nh T\u1EBFt..." />
      </div>
      <div class="form-grid-2">
        <div class="field">
          <label>\u1EA2NH BAN NG\xC0Y (05:00 \u2192 18:30) ${g.editingId?"<span class='muted'>(ch\u1ECDn \u0111\u1EC3 thay \u1EA3nh c\u0169)</span>":""}</label>
          <input id="lobbyDayFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
        </div>
        <div class="field">
          <label>\u1EA2NH BAN \u0110\xCAM (18:30 \u2192 05:00) ${g.editingId?"<span class='muted'>(ch\u1ECDn \u0111\u1EC3 thay \u1EA3nh c\u0169)</span>":""}</label>
          <input id="lobbyNightFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
        </div>
      </div>
      <div class="toolbar">
        ${g.editingId?`
          <button id="lobbyUpdateExistingBtn" class="btn btn-primary btn-sm">C\u1EACP NH\u1EACT B\u1ED8 S\u1EA2NH N\xC0Y</button>
          <button id="lobbyCancelEditBtn" class="btn btn-ghost btn-sm">\u2716 H\u1EE7y s\u1EEDa</button>
        `:`
          <button id="lobbySaveNewBtn" class="btn btn-primary btn-sm">TH\xCAM B\u1ED8 S\u1EA2NH M\u1EDAI &amp; \xC1P D\u1EE4NG</button>
          <button id="lobbySaveStockBtn" class="btn btn-secondary btn-sm">+ L\u01B0u v\xE0o kho</button>
        `}
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO B\u1ED8 S\u1EA2NH NG\xC0Y / \u0110\xCAM (${g.presets.length}) ]</h3>
        <span class="muted">\u0110ang d\xF9ng: <b class="accent-green">${t(g.activeId)}</b></span>
      </div>
      <div class="orb-pair-grid">
        ${g.presets.map(U=>{let W=U.id===g.activeId,ne=U.id===g.editingId,he=U.id===g.previewId,fe=U.version?`?v=${U.version}`:"";return`
            <div class="orb-pair-card ${W||ne||he?"selected":""}" style="cursor:pointer" data-act="preview-lobby" data-id="${t(U.id)}" title="B\u1EA5m v\xE0o th\u1EBB \u0111\u1EC3 xem demo 24h & k\xE9o th\u1EA3 v\u1ECB tr\xED ch\u1EEF">
              <div class="orb-pair-head">
                <strong>${t(U.name)}</strong>
                ${W?'<span class="badge badge-online">[\u0110ANG D\xD9NG]</span>':'<span class="badge badge-offline">[S\u1EB4N S\xC0NG]</span>'}
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <div>
                  <img class="bg-thumb" src="${t(U.day_url+fe)}" alt="Day" />
                  <div class="muted" style="text-align:center;margin-top:3px">BAN NG\xC0Y</div>
                </div>
                <div>
                  <img class="bg-thumb" src="${t(U.night_url+fe)}" alt="Night" />
                  <div class="muted" style="text-align:center;margin-top:3px">BAN \u0110\xCAM</div>
                </div>
              </div>
              <div class="actions-cell">
                ${W?"":`<button class="btn btn-primary btn-sm" data-act="activate-lobby" data-id="${t(U.id)}">\xC1p d\u1EE5ng</button>`}
                <button class="btn ${ne?"btn-warning":"btn-secondary"} btn-sm" data-act="edit-lobby" data-id="${t(U.id)}">S\u1EEDa giao di\u1EC7n</button>
                ${U.id==="default"&&U.has_override?'<button class="btn btn-ghost btn-sm" data-act="reset-default-lobby">\u21A9 Kh\xF4i ph\u1EE5c g\u1ED1c</button>':""}
                ${U.is_custom?`<button class="btn btn-danger btn-sm" data-act="delete-lobby" data-id="${t(U.id)}">X\xF3a</button>`:""}
              </div>
            </div>
          `}).join("")}
      </div>
    </div>
  `),ce(),e("lobbySimStage").onclick=U=>{if(U.target.classList.contains("lobby-island-pin"))return;let W=e("lobbySimStage").getBoundingClientRect(),ne=g.islands.find(he=>he.key===g.selectedIslandKey);ne&&(ne.x=Number(Math.min(.96,Math.max(.04,(U.clientX-W.left)/W.width)).toFixed(4)),ne.y=Number(Math.min(.96,Math.max(.04,(U.clientY-W.top)/W.height)).toFixed(4)),ge(),ce())},e("lobbyIslandSelect").onchange=U=>{g.selectedIslandKey=U.target.value,ge(),ce()},e("lobbyIslandLabelInput").oninput=U=>{let W=g.islands.find(he=>he.key===g.selectedIslandKey);if(!W)return;W.label=String(U.target.value||"").slice(0,48);let ne=e("lobbyIslandSelect")?.querySelector(`option[value="${W.key}"]`);ne&&(ne.textContent=W.label||W.key),ce()},e("lobbyIslandXInput").oninput=U=>{let W=Number(U.target.value),ne=g.islands.find(he=>he.key===g.selectedIslandKey);Number.isFinite(W)&&ne&&(ne.x=Number(Math.min(.96,Math.max(.04,W)).toFixed(4)),ce())},e("lobbyIslandYInput").oninput=U=>{let W=Number(U.target.value),ne=g.islands.find(he=>he.key===g.selectedIslandKey);Number.isFinite(W)&&ne&&(ne.y=Number(Math.min(.96,Math.max(.04,W)).toFixed(4)),ce())},e("lobbyResetIslandsBtn").onclick=()=>{g.islands=g.defaultIslands.map(U=>({...U})),ge(),ce(),n("\u0110\xE3 \u0111\u1EB7t l\u1EA1i v\u1ECB tr\xED 4 khu v\u1EF1c v\u1EC1 m\u1EB7c \u0111\u1ECBnh")},e("lobbySaveIslandsBtn").onclick=async()=>{let U=g.previewId||g.activeId||"default",W=await i(`/assets/lobby/${encodeURIComponent(U)}/islands`,{method:"POST",body:JSON.stringify({islands:g.islands})});n(W.message,W.success?"success":"error"),W.success&&(g.islands=[],me())};let C=U=>{g.simHour=Number(U);let W=re(g.simHour);e("lobbySimNightImg")&&(e("lobbySimNightImg").style.opacity=W.nightAlpha),e("lobbySimTint")&&(e("lobbySimTint").style.background=W.tintCss,e("lobbySimTint").style.mixBlendMode=W.blend),e("lobbySimTimeLabel")&&(e("lobbySimTimeLabel").textContent=`GI\u1EDC M\xD4 PH\u1ECENG: ${de(g.simHour)} (night=${Math.round(W.nightAlpha*100)}%)`),e("lobbySimPhaseLabel")&&(e("lobbySimPhaseLabel").textContent=W.label)};C(g.simHour),e("lobbyHourSlider").oninput=U=>C(U.target.value),document.querySelectorAll("[data-sim-hour]").forEach(U=>{U.onclick=()=>{let W=Number(U.dataset.simHour);e("lobbyHourSlider").value=W,C(W)}}),e("lobbyApplyAutoTimeBtn").onclick=async()=>{let U=await i("/assets/lobby/time-mode",{method:"POST",body:JSON.stringify({time_mode:"auto"})});n(U.message,U.success?"success":"error"),me()},e("lobbyApplyFixedTimeBtn").onclick=async()=>{let U=await i("/assets/lobby/time-mode",{method:"POST",body:JSON.stringify({time_mode:"fixed",fixed_hour:g.simHour})});n(U.message,U.success?"success":"error"),me()},e("lobbyDayFileInput").onchange=async U=>{let W=U.target.files?.[0];W&&(g.pickedDayDataUrl=(await k([W]))[0],e("lobbySimDayImg")&&(e("lobbySimDayImg").src=g.pickedDayDataUrl),n("\u0110\xE3 n\u1EA1p \u1EA3nh S\u1EA3nh Ban Ng\xE0y l\xEAn khung m\xF4 ph\u1ECFng 24h!"))},e("lobbyNightFileInput").onchange=async U=>{let W=U.target.files?.[0];W&&(g.pickedNightDataUrl=(await k([W]))[0],e("lobbySimNightImg")&&(e("lobbySimNightImg").src=g.pickedNightDataUrl),n("\u0110\xE3 n\u1EA1p \u1EA3nh S\u1EA3nh Ban \u0110\xEAm l\xEAn khung m\xF4 ph\u1ECFng 24h!"))};let z=async({asNew:U=!0,activate:W=!0})=>{let ne=e("lobbyPresetNameInput").value.trim();if(!ne)return n("Vui l\xF2ng nh\u1EADp t\xEAn b\u1ED9 s\u1EA3nh ch\u1EDD!","error");if(U&&(!g.pickedDayDataUrl||!g.pickedNightDataUrl))return n("Vui l\xF2ng ch\u1ECDn \u0111\u1EE7 c\u1EA3 2 \u1EA3nh Ban Ng\xE0y v\xE0 Ban \u0110\xEAm!","error");let he=await i("/assets/lobby/save",{method:"POST",body:JSON.stringify({id:U?null:g.editingId,name:ne,day_data_url:g.pickedDayDataUrl,night_data_url:g.pickedNightDataUrl,islands:g.islands,activate:W})});if(!he.success)return n(he.message,"error");n(he.message),g.pickedDayDataUrl=null,g.pickedNightDataUrl=null,g.editingId=null,g.editingName="",g.previewId=he.preset?.id||null,g.islands=[],me()};e("lobbyUpdateExistingBtn")&&(e("lobbyUpdateExistingBtn").onclick=()=>z({asNew:!1,activate:!0})),e("lobbyCancelEditBtn")&&(e("lobbyCancelEditBtn").onclick=()=>{g.editingId=null,g.editingName="",g.pickedDayDataUrl=null,g.pickedNightDataUrl=null,me()}),e("lobbySaveNewBtn")&&(e("lobbySaveNewBtn").onclick=()=>z({asNew:!0,activate:!0})),e("lobbySaveStockBtn")&&(e("lobbySaveStockBtn").onclick=()=>z({asNew:!0,activate:!1}))}function be(){let j=e("sceneEditorStage");j&&(j.querySelectorAll(".map-pin").forEach(R=>R.remove()),(l.spots||[]).forEach((R,Y)=>{let Z=document.createElement("div"),C="map-pin";l.sceneType==="rating"?R.id===1?C+=" pin-start":R.id===2?C+=" pin-teacher":C+=" pin-chest":R.id===3?C+=" pin-monster":C+=" pin-teacher",Y===l.selectedSpotIdx&&(C+=" pin-selected"),Z.className=C,Z.style.width="28px",Z.style.height="28px",Z.style.marginLeft="-14px",Z.style.marginTop="-14px",Z.style.left=`${(R.x*100).toFixed(3)}%`,Z.style.top=`${(R.y*100).toFixed(3)}%`,Z.textContent=l.sceneType==="lab"&&R.id===3?"W":String(R.id),Z.title=`${R.label} (${R.x}, ${R.y})`,Z.onmousedown=z=>{z.stopPropagation(),l.selectedSpotIdx=Y,_e(),be();let U=j.getBoundingClientRect(),W=he=>{R.x=Number(Math.min(.98,Math.max(.02,(he.clientX-U.left)/U.width)).toFixed(4)),R.y=Number(Math.min(.98,Math.max(.02,(he.clientY-U.top)/U.height)).toFixed(4)),_e(),be()},ne=()=>{window.removeEventListener("mousemove",W),window.removeEventListener("mouseup",ne)};window.addEventListener("mousemove",W),window.addEventListener("mouseup",ne)},j.appendChild(Z)}))}function _e(){let j=l.spots?.[l.selectedSpotIdx];j&&(e("sceneSpotSelect")&&(e("sceneSpotSelect").value=String(l.selectedSpotIdx)),e("sceneSpotXInput")&&(e("sceneSpotXInput").value=j.x),e("sceneSpotYInput")&&(e("sceneSpotYInput").value=j.y))}async function ke(){let j=l.sceneType||"rating",R=await i(`/assets/scenes/${j}`);if(!R||R.success===!1||!Array.isArray(R.presets)){n("Server ch\u01B0a n\u1EA1p API m\u1EDBi \u2014 h\xE3y kh\u1EDFi \u0111\u1ED9ng l\u1EA1i `node server.js` r\u1ED3i t\u1EA3i l\u1EA1i trang!","error");return}if(l.presets=R.presets||[],l.activeId=R.active_id||"default",l.defaultSpots=R.default_spots||[],!l.spots.length){let C=l.presets.find(z=>z.id===l.activeId)||l.presets[0];C&&(l.editingId=null,l.name="",l.imageUrl=C.image_url+(C.version?`?v=${C.version}`:""),l.spots=(C.spots||l.defaultSpots).map(z=>({...z})),l.selectedSpotIdx=0)}let Y=l.spots[l.selectedSpotIdx]||{id:1,x:.5,y:.6,label:"Spot"};p(`
    ${E()}

    <div class="toolbar" style="margin-bottom:4px">
      <button class="btn ${j==="rating"?"btn-primary":"btn-secondary"} btn-sm" data-act="switch-scene-type" data-type="rating">B\u1EA3ng V\xE0ng X\u1EBFp H\u1EA1ng (3 b\u1EE5c)</button>
      <button class="btn ${j==="lab"?"btn-primary":"btn-secondary"} btn-sm" data-act="switch-scene-type" data-type="lab">Ph\xF2ng Nghi\xEAn C\u1EE9u (6 v\u1ECB tr\xED + Ph\xF9 Th\u1EE7y)</button>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ TR\xCCNH CH\u1EC8NH N\u1EC0N &amp; T\u1ECCA \u0110\u1ED8: ${t(R.label||j)} ]</h3>
        <span class="muted">${j==="rating"?"K\xE9o th\u1EA3 3 ch\u1ED1t #1 (Qu\xE1n Qu\xE2n), #2, #3 v\xE0o \u0111\xFAng t\xE2m m\u1EB7t b\u1EE5c":"K\xE9o th\u1EA3 ch\u1ED1t W (Ph\xF9 Th\u1EE7y) v\xE0 c\xE1c ch\u1ED1t 1,2,4,5,6 v\xE0o \u0111\xFAng t\u1EA3ng \u0111\xE1"}</span>
      </div>

      <div class="form-grid-2" style="margin-bottom:12px">
        <div class="field" style="margin-bottom:0">
          <label>T\xCAN GIAO DI\u1EC6N M\u1EDAI</label>
          <input id="scenePresetNameInput" value="${t(l.name)}" placeholder="vd: BXH Gi\xE1ng Sinh, Nghi\xEAn C\u1EE9u T\u1EBFt..." />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>UPLOAD \u1EA2NH N\u1EC0N M\u1EDAI (16:9 \u2014 PNG/JPG/WEBP)</label>
          <input id="sceneBgFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
        </div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;justify-content:space-between">
        <div class="toolbar">
          <select id="sceneSpotSelect" style="min-width:170px">
            ${l.spots.map((C,z)=>`<option value="${z}" ${z===l.selectedSpotIdx?"selected":""}>${t(C.label)}</option>`).join("")}
          </select>
          <span class="muted">X:</span>
          <input id="sceneSpotXInput" type="number" step="0.001" min="0.02" max="0.98" value="${Y.x}" style="width:86px;min-width:86px" />
          <span class="muted">Y:</span>
          <input id="sceneSpotYInput" type="number" step="0.001" min="0.02" max="0.98" value="${Y.y}" style="width:86px;min-width:86px" />
        </div>
        <button id="sceneResetSpotsBtn" class="btn btn-ghost btn-sm">\u21BA T\u1ECDa \u0111\u1ED9 g\u1ED1c</button>
      </div>

      <div id="sceneEditorStage" class="map-stage-wrap" style="max-width:760px;margin:0 auto">
        <img id="sceneStageImg" class="map-stage-img" style="object-fit:cover" src="${t(l.pickedImageDataUrl||l.imageUrl)}" alt="Scene Preview" />
      </div>

      <div class="toolbar" style="margin-top:12px;justify-content:space-between">
        <div class="muted">&gt; ${l.editingId?`\u0110ang s\u1EEDa preset: <b class="cyan-val">${t(l.editingId)}</b>`:'Ch\u1EBF \u0111\u1ED9: <b class="accent-green">TH\xCAM M\u1EDAI</b> (gi\u1EEF nguy\xEAn to\xE0n b\u1ED9 preset c\u0169)'}</div>
        <div class="toolbar">
          ${l.editingId?'<button id="sceneUpdateBtn" class="btn btn-secondary btn-sm">C\u1EADp nh\u1EADt preset n\xE0y</button>':""}
          <button id="sceneSaveStockBtn" class="btn btn-secondary btn-sm">+ Th\xEAm v\xE0o kho</button>
          <button id="sceneSaveActivateBtn" class="btn btn-primary btn-sm">TH\xCAM M\u1EDAI &amp; \xC1P D\u1EE4NG</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO GIAO DI\u1EC6N ${t((R.label||"").toUpperCase())} (${l.presets.length}) ]</h3>
        <span class="muted">\u0110ang d\xF9ng: <b class="accent-green">${t(l.activeId)}</b></span>
      </div>
      <div class="asset-card-grid">
        ${l.presets.map(C=>{let z=C.id===l.activeId,U=C.id===l.editingId,W=C.image_url+(C.version?`?v=${C.version}`:"");return`
            <div class="asset-item-card ${z||U?"selected":""}" style="cursor:pointer" data-act="edit-scene-preset" data-id="${t(C.id)}" title="B\u1EA5m v\xE0o th\u1EBB \u0111\u1EC3 m\u1EDF l\xEAn khung k\xE9o th\u1EA3 v\u1ECB tr\xED">
              <img class="bg-thumb" src="${t(W)}" alt="${t(C.name)}" />
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${t(C.name)}</strong>
                ${z?'<span class="badge badge-online">[\u0110ANG D\xD9NG]</span>':'<span class="badge badge-offline">[S\u1EB4N S\xC0NG]</span>'}
              </div>
              <div class="actions-cell">
                ${z?"":`<button class="btn btn-primary btn-sm" data-act="activate-scene-preset" data-id="${t(C.id)}">\xC1p d\u1EE5ng</button>`}
                ${C.is_custom?`<button class="btn btn-danger btn-sm" data-act="delete-scene-preset" data-id="${t(C.id)}">X\xF3a</button>`:""}
              </div>
            </div>
          `}).join("")}
      </div>
    </div>
  `),be(),e("sceneEditorStage").onclick=C=>{if(C.target.classList.contains("map-pin"))return;let z=e("sceneEditorStage").getBoundingClientRect(),U=l.spots[l.selectedSpotIdx];U&&(U.x=Number(Math.min(.98,Math.max(.02,(C.clientX-z.left)/z.width)).toFixed(4)),U.y=Number(Math.min(.98,Math.max(.02,(C.clientY-z.top)/z.height)).toFixed(4)),_e(),be())},e("sceneSpotSelect").onchange=C=>{l.selectedSpotIdx=Number(C.target.value),_e(),be()},e("sceneSpotXInput").oninput=C=>{let z=Number(C.target.value);Number.isFinite(z)&&l.spots[l.selectedSpotIdx]&&(l.spots[l.selectedSpotIdx].x=Number(Math.min(.98,Math.max(.02,z)).toFixed(4)),be())},e("sceneSpotYInput").oninput=C=>{let z=Number(C.target.value);Number.isFinite(z)&&l.spots[l.selectedSpotIdx]&&(l.spots[l.selectedSpotIdx].y=Number(Math.min(.98,Math.max(.02,z)).toFixed(4)),be())},e("sceneResetSpotsBtn").onclick=()=>{l.spots=l.defaultSpots.map(C=>({...C})),_e(),be(),n("\u0110\xE3 \u0111\u1EB7t l\u1EA1i t\u1ECDa \u0111\u1ED9 g\u1ED1c")},e("sceneBgFileInput").onchange=async C=>{let z=C.target.files?.[0];z&&(l.pickedImageDataUrl=(await k([z]))[0],e("sceneStageImg").src=l.pickedImageDataUrl,n("\u0110\xE3 n\u1EA1p \u1EA3nh n\u1EC1n m\u1EDBi \u2014 k\xE9o c\xE1c ch\u1ED1t v\xE0o \u0111\xFAng v\u1ECB tr\xED r\u1ED3i b\u1EA5m L\u01B0u!"))};let Z=async({asNew:C=!0,activate:z=!0})=>{let U=e("scenePresetNameInput").value.trim();if(!U)return n("Vui l\xF2ng nh\u1EADp t\xEAn giao di\u1EC7n!","error");if(C&&!l.pickedImageDataUrl)return n("H\xE3y ch\u1ECDn \u1EA3nh n\u1EC1n m\u1EDBi!","error");let W=await i(`/assets/scenes/${j}/save`,{method:"POST",body:JSON.stringify({id:C?null:l.editingId,name:U,image_data_url:l.pickedImageDataUrl,spots:l.spots,activate:z})});if(!W.success)return n(W.message,"error");n(W.message),l.editingId=null,l.name="",l.pickedImageDataUrl=null,l.spots=[],ke()};e("sceneUpdateBtn")&&(e("sceneUpdateBtn").onclick=()=>Z({asNew:!1,activate:!0})),e("sceneSaveStockBtn").onclick=()=>Z({asNew:!0,activate:!1}),e("sceneSaveActivateBtn").onclick=()=>Z({asNew:!0,activate:!0})}return{mapEditorState:c,performMapUndo:u,performMapRedo:S,lobbyStudioState:g,sceneEditorState:l,spriteStudioState:d,skinStudioState:r,stopSpritePreview:v,studioSubTabsHtml:E,renderSpriteStudio:q,renderStudioSkins:X,openBackgroundModal:D,renderStudioOrbs:_,openOrbUploadModal:O,renderStudioMaps:se,renderStudioLobby:me,renderStudioScenes:ke}}var pt=[{id:"none",group:"basic",label:"T\u1EAFt hi\u1EC7u \u1EE9ng",desc:"Kh\xF4ng hi\u1EC3n th\u1ECB h\u1EA1t r\u01A1i tr\xEAn m\u1ECDi Scene"},{id:"snow",group:"basic",label:"Tuy\u1EBFt R\u01A1i (Gi\xE1ng Sinh)",desc:"Tinh th\u1EC3 tuy\u1EBFt 6 c\xE1nh xoay nh\u1EB9 + h\u1EA1t tuy\u1EBFt bokeh 3 t\u1EA7ng"},{id:"peach",group:"basic",label:"Hoa \u0110\xE0o (Xu\xE2n Mi\u1EC1n B\u1EAFc)",desc:"C\xE1nh hoa \u0111\xE0o l\u1EADt 3D m\u1EC1m + b\xF4ng \u0111\xE0o 5 c\xE1nh nh\u1EE5y v\xE0ng"},{id:"both",group:"basic",label:"K\u1EBFt H\u1EE3p Tuy\u1EBFt & Hoa \u0110\xE0o",desc:"Tuy\u1EBFt r\u01A1i lung linh h\xF2a quy\u1EC7n c\xF9ng c\xE1nh hoa \u0111\xE0o"},{id:"tet",group:"event",label:"T\u1EBFt Nguy\xEAn \u0110\xE1n",desc:"Hoa mai v\xE0ng 5 c\xE1nh + Bao l\xEC x\xEC \u0111\u1ECF vi\u1EC1n v\xE0ng + Ph\xE1o hoa kim tuy\u1EBFn"},{id:"national",group:"event",label:"Gi\u1EA3i Ph\xF3ng 30/4 & Qu\u1ED1c Kh\xE1nh 2/9",desc:"C\u1EDD \u0111\u1ECF sao v\xE0ng mini bay ph\u1EA5p ph\u1EDBi + Sao v\xE0ng + Ph\xE1o hoa l\u1EC5 h\u1ED9i"},{id:"midautumn",group:"event",label:"T\u1EBFt Trung Thu (R\u1EB1m Th\xE1ng 8)",desc:"\u0110\xE8n l\u1ED3ng \u0111\u1ECF v\xE0ng th\u1EA3 bay l\xEAn tr\u1EDDi + \u0110\xE8n \xF4ng sao + H\u1EA1t \xE1nh tr\u0103ng"},{id:"womens",group:"event",label:"Ph\u1EE5 N\u1EEF 8/3 & 20/10",desc:"C\xE1nh hoa h\u1ED3ng \u0111\u1ECF & h\u1ED3ng ph\u1EA5n xoay theo gi\xF3 + Tr\xE1i tim \xE1nh kim"},{id:"lotus",group:"event",label:"Hoa Sen & M\xF9a Thu H\xE0 N\u1ED9i",desc:"C\xE1nh hoa sen h\u1ED3ng thanh tao + L\xE1 v\xE0ng m\xF9a thu chao l\u01B0\u1EE3n"},{id:"teachers",group:"event",label:"Ng\xE0y Nh\xE0 Gi\xE1o Vi\u1EC7t Nam 20/11",desc:"Hoa h\u01B0\u1EDBng d\u01B0\u01A1ng tri \xE2n + Trang s\xE1ch m\u1EDF + H\u1EA1t \xE1nh s\xE1ng tri th\u1EE9c"}],Ja=new Set(pt.map(a=>a.id));function sa(a,e,t,s,o,n){a.beginPath();for(let i=0;i<s*2;i++){let h=i%2===0?o:n,m=i*Math.PI/s-Math.PI/2,p=e+Math.cos(m)*h,f=t+Math.sin(m)*h;i===0?a.moveTo(p,f):a.lineTo(p,f)}a.closePath()}function Qa(a){let e=document.createElement("canvas"),t=Math.ceil(a*.45),s=a+t*2;e.width=s,e.height=s;let o=e.getContext("2d"),n=s/2,i=a*.48;o.save(),o.translate(n,n),o.strokeStyle="rgba(255, 255, 255, 0.96)",o.fillStyle="rgba(255, 255, 255, 0.96)",o.shadowColor="rgba(186, 232, 255, 0.95)",o.shadowBlur=Math.max(4,a*.35),o.lineCap="round";for(let h=0;h<6;h++){o.save(),o.rotate(h*Math.PI/3),o.lineWidth=Math.max(1.1,a*.08),o.beginPath(),o.moveTo(0,0),o.lineTo(0,-i),o.stroke(),o.lineWidth=Math.max(.85,a*.055);let m=-i*.46,p=-i*.74,f=i*.25,L=i*.18;o.beginPath(),o.moveTo(0,m),o.lineTo(-f,m-f*.85),o.moveTo(0,m),o.lineTo(f,m-f*.85),o.moveTo(0,p),o.lineTo(-L,p-L*.85),o.moveTo(0,p),o.lineTo(L,p-L*.85),o.stroke(),o.restore()}return o.beginPath(),o.arc(0,0,Math.max(1.2,a*.11),0,Math.PI*2),o.fill(),o.restore(),e}function Wn(a){let e=document.createElement("canvas"),t=Math.max(12,Math.ceil(a*2.2));e.width=t,e.height=t;let s=e.getContext("2d"),o=t/2,n=s.createRadialGradient(o,o,0,o,o,o);return n.addColorStop(0,"rgba(255, 255, 255, 0.98)"),n.addColorStop(.4,"rgba(232, 246, 255, 0.78)"),n.addColorStop(.75,"rgba(190, 228, 255, 0.24)"),n.addColorStop(1,"rgba(190, 228, 255, 0)"),s.fillStyle=n,s.fillRect(0,0,t,t),e}function Za(a){let e=document.createElement("canvas");e.width=48,e.height=48;let t=e.getContext("2d");t.translate(24,24),t.shadowColor=a.glow,t.shadowBlur=7;let s=t.createRadialGradient(-2,-4,1,0,2,18);return s.addColorStop(0,a.light),s.addColorStop(.55,a.mid),s.addColorStop(1,a.deep),t.fillStyle=s,t.beginPath(),t.moveTo(0,14),t.bezierCurveTo(-13,6,-14,-10,-4,-15),t.quadraticCurveTo(0,-11,0,-9),t.quadraticCurveTo(0,-11,4,-15),t.bezierCurveTo(14,-10,13,6,0,14),t.closePath(),t.fill(),t.strokeStyle="rgba(255,255,255,0.35)",t.lineWidth=1,t.beginPath(),t.moveTo(0,11),t.quadraticCurveTo(-1,0,0,-7),t.stroke(),e}function Jn(){let a=document.createElement("canvas");a.width=56,a.height=56;let e=a.getContext("2d");e.translate(28,28),e.shadowColor="rgba(255, 130, 175, 0.75)",e.shadowBlur=8;for(let t=0;t<5;t++){e.save(),e.rotate(t*Math.PI*2/5);let s=e.createRadialGradient(0,-4,1,0,-10,12);s.addColorStop(0,"#fff0f5"),s.addColorStop(.5,"#ff8fb8"),s.addColorStop(1,"#e84a86"),e.fillStyle=s,e.beginPath(),e.moveTo(0,-1),e.bezierCurveTo(-8,-5,-8,-16,-2,-18),e.quadraticCurveTo(0,-15,2,-18),e.bezierCurveTo(8,-16,8,-5,0,-1),e.closePath(),e.fill(),e.restore()}e.shadowBlur=0,e.fillStyle="#fde047",e.beginPath(),e.arc(0,0,3.2,0,Math.PI*2),e.fill();for(let t=0;t<6;t++){let s=t*Math.PI/3;e.fillStyle="#fff7ed",e.beginPath(),e.arc(Math.cos(s)*5.2,Math.sin(s)*5.2,1.1,0,Math.PI*2),e.fill()}return a}function en(a,e,t){let s=document.createElement("canvas");s.width=28,s.height=28;let o=s.getContext("2d"),n=o.createRadialGradient(14,14,0,14,14,14);return n.addColorStop(0,a),n.addColorStop(.45,e),n.addColorStop(1,t),o.fillStyle=n,o.fillRect(0,0,28,28),s}function Qn(){let a=document.createElement("canvas");a.width=56,a.height=56;let e=a.getContext("2d");e.translate(28,28),e.shadowColor="rgba(250, 204, 21, 0.75)",e.shadowBlur=8;for(let t=0;t<5;t++){e.save(),e.rotate(t*Math.PI*2/5);let s=e.createRadialGradient(0,-5,1,0,-11,13);s.addColorStop(0,"#fef9c3"),s.addColorStop(.5,"#fde047"),s.addColorStop(1,"#eab308"),e.fillStyle=s,e.beginPath(),e.ellipse(0,-11,7.2,10.2,0,0,Math.PI*2),e.fill(),e.restore()}e.shadowBlur=0,e.fillStyle="#ea580c",e.beginPath(),e.arc(0,0,4.2,0,Math.PI*2),e.fill(),e.fillStyle="#fef08a";for(let t=0;t<6;t++){let s=t*Math.PI/3;e.beginPath(),e.arc(Math.cos(s)*6.2,Math.sin(s)*6.2,1.3,0,Math.PI*2),e.fill()}return a}function Zn(){let a=document.createElement("canvas");a.width=52,a.height=60;let e=a.getContext("2d");e.translate(26,30),e.shadowColor="rgba(220, 38, 38, 0.65)",e.shadowBlur=7;let t=28,s=40;return e.fillStyle="#dc2626",e.strokeStyle="#facc15",e.lineWidth=2,e.beginPath(),e.roundRect?e.roundRect(-t/2,-s/2,t,s,4):e.rect(-t/2,-s/2,t,s),e.fill(),e.stroke(),e.shadowBlur=0,e.beginPath(),e.moveTo(-t/2,-s*.16),e.quadraticCurveTo(0,s*.12,t/2,-s*.16),e.stroke(),e.fillStyle="#fde047",e.beginPath(),e.arc(0,0,5.2,0,Math.PI*2),e.fill(),e.fillStyle="#dc2626",e.fillRect(-1.8,-1.8,3.6,3.6),a}function es(){let a=document.createElement("canvas");a.width=64,a.height=48;let e=a.getContext("2d");e.translate(32,24),e.shadowColor="rgba(218, 37, 29, 0.55)",e.shadowBlur=7;let t=44,s=29;return e.fillStyle="#da251d",e.beginPath(),e.moveTo(-t/2,-s/2),e.quadraticCurveTo(0,-s/2-4,t/2,-s/2+2),e.lineTo(t/2,s/2+2),e.quadraticCurveTo(0,s/2-4,-t/2,s/2),e.closePath(),e.fill(),e.shadowColor="rgba(255, 255, 0, 0.7)",e.shadowBlur=5,sa(e,0,0,5,9.5,3.9),e.fillStyle="#ffff00",e.fill(),a}function ts(){let a=document.createElement("canvas");a.width=48,a.height=48;let e=a.getContext("2d");return e.translate(24,24),e.shadowColor="rgba(253, 224, 71, 0.85)",e.shadowBlur=9,sa(e,0,0,5,16,6.8),e.fillStyle="#fde047",e.fill(),a}function tn(a){let e=document.createElement("canvas");e.width=32,e.height=20;let t=e.getContext("2d");return t.fillStyle=a,t.fillRect(4,5,24,10),e}function as(){let a=document.createElement("canvas");a.width=56,a.height=68;let e=a.getContext("2d");e.translate(28,30);let t=e.createRadialGradient(0,-2,2,0,0,22);return t.addColorStop(0,"#fff7c2"),t.addColorStop(.45,"#ff8c00"),t.addColorStop(1,"#dc2626"),e.shadowColor="rgba(255, 165, 0, 0.9)",e.shadowBlur=12,e.fillStyle=t,e.beginPath(),e.ellipse(0,0,15,19,0,0,Math.PI*2),e.fill(),e.shadowBlur=0,e.strokeStyle="rgba(254, 240, 138, 0.45)",e.lineWidth=1,e.beginPath(),e.ellipse(0,0,7,19,0,0,Math.PI*2),e.stroke(),e.fillStyle="#facc15",e.fillRect(-7,-21,14,3.5),e.fillRect(-6,18,12,3.2),e.strokeStyle="#fde047",e.lineWidth=1.6,e.beginPath(),e.moveTo(0,21),e.lineTo(0,32),e.stroke(),a}function ns(){let a=document.createElement("canvas");a.width=56,a.height=56;let e=a.getContext("2d");return e.translate(28,28),e.shadowColor="rgba(255, 200, 60, 0.85)",e.shadowBlur=10,sa(e,0,0,5,18,7.6),e.fillStyle="#ff595e",e.fill(),e.strokeStyle="#fde047",e.lineWidth=2,e.stroke(),e.beginPath(),e.arc(0,0,18,0,Math.PI*2),e.stroke(),a}function an(a,e){let t=document.createElement("canvas");t.width=48,t.height=48;let s=t.getContext("2d");s.translate(24,24),s.shadowColor="rgba(244, 63, 94, 0.5)",s.shadowBlur=6;let o=s.createRadialGradient(-3,-4,1,0,2,18);return o.addColorStop(0,a),o.addColorStop(1,e),s.fillStyle=o,s.beginPath(),s.moveTo(0,-15),s.bezierCurveTo(17,-12,15,12,0,16),s.bezierCurveTo(-15,12,-17,-12,0,-15),s.fill(),t}function ss(){let a=document.createElement("canvas");a.width=48,a.height=48;let e=a.getContext("2d");return e.translate(24,25),e.shadowColor="rgba(244, 114, 182, 0.75)",e.shadowBlur=9,e.fillStyle="#f472b6",e.beginPath(),e.moveTo(0,12),e.bezierCurveTo(-22,-4,-14,-22,0,-8),e.bezierCurveTo(14,-22,22,-4,0,12),e.fill(),a}function is(){let a=document.createElement("canvas");a.width=48,a.height=56;let e=a.getContext("2d");e.translate(24,28),e.shadowColor="rgba(244, 114, 182, 0.55)",e.shadowBlur=7;let t=e.createLinearGradient(0,-18,0,18);return t.addColorStop(0,"#ec4899"),t.addColorStop(.55,"#fbcfe8"),t.addColorStop(1,"#fff1f2"),e.fillStyle=t,e.beginPath(),e.moveTo(0,-19),e.quadraticCurveTo(15,0,0,19),e.quadraticCurveTo(-15,0,0,-19),e.fill(),a}function nn(a,e){let t=document.createElement("canvas");t.width=48,t.height=56;let s=t.getContext("2d");s.translate(24,28);let o=s.createLinearGradient(0,-18,0,18);return o.addColorStop(0,a),o.addColorStop(1,e),s.fillStyle=o,s.beginPath(),s.moveTo(0,-19),s.quadraticCurveTo(15,-3,0,19),s.quadraticCurveTo(-15,-3,0,-19),s.fill(),s.strokeStyle="rgba(254, 243, 199, 0.65)",s.lineWidth=1.2,s.beginPath(),s.moveTo(0,-15),s.lineTo(0,16),s.stroke(),t}function os(){let a=document.createElement("canvas");a.width=56,a.height=56;let e=a.getContext("2d");e.translate(28,28),e.shadowColor="rgba(250, 204, 21, 0.65)",e.shadowBlur=7;for(let t=0;t<10;t++)e.save(),e.rotate(t*Math.PI*2/10),e.fillStyle=t%2===0?"#facc15":"#fbbf24",e.beginPath(),e.ellipse(0,-12,4.8,9.5,0,0,Math.PI*2),e.fill(),e.restore();return e.shadowBlur=0,e.fillStyle="#78350f",e.beginPath(),e.arc(0,0,7.2,0,Math.PI*2),e.fill(),e.fillStyle="#b45309",e.beginPath(),e.arc(0,0,4.2,0,Math.PI*2),e.fill(),a}function rs(){let a=document.createElement("canvas");a.width=56,a.height=44;let e=a.getContext("2d");e.translate(28,22),e.shadowColor="rgba(253, 224, 71, 0.65)",e.shadowBlur=7;let t=36,s=24;return e.fillStyle="#fef3c7",e.strokeStyle="#d97706",e.lineWidth=1.8,e.beginPath(),e.moveTo(0,-s*.35),e.quadraticCurveTo(-t*.35,-s*.58,-t*.52,-s*.2),e.lineTo(-t*.52,s*.45),e.quadraticCurveTo(-t*.25,s*.24,0,s*.45),e.quadraticCurveTo(t*.25,s*.24,t*.52,s*.45),e.lineTo(t*.52,-s*.2),e.quadraticCurveTo(t*.35,-s*.58,0,-s*.35),e.fill(),e.stroke(),e.beginPath(),e.moveTo(0,-s*.35),e.lineTo(0,s*.45),e.stroke(),a}var Rt=null;function ls(){return Rt||(Rt={crystalSm:Qa(14),crystalLg:Qa(22),softFlake:Wn(12),petalLight:Za({light:"#fff1f5",mid:"#ffa6c9",deep:"#f4689c",glow:"rgba(255,150,190,0.7)"}),petalDeep:Za({light:"#ffe4ee",mid:"#ff79ad",deep:"#db3274",glow:"rgba(235,80,145,0.65)"}),blossom:Jn(),pinkBokeh:en("rgba(255,232,242,0.95)","rgba(255,158,198,0.55)","rgba(255,130,180,0)"),goldBokeh:en("rgba(255,250,205,0.95)","rgba(253,224,71,0.55)","rgba(250,204,21,0)"),mai:Qn(),lixi:Zn(),flag:es(),goldStar:ts(),confettiRed:tn("#ef4444"),confettiGold:tn("#facc15"),lantern:as(),starLantern:ns(),roseRed:an("#fb7185","#be123c"),rosePink:an("#ffe4e6","#f43f5e"),heart:ss(),lotusPetal:is(),leafGold:nn("#fde047","#d97706"),leafOrange:nn("#fb923c","#c2410c"),sunflower:os(),book:rs()},Rt)}function Ot(a,{initialMode:e="snow",initialDensity:t=46}={}){let s=a.getContext("2d"),o=ls(),n=1128,i=636,h=Ja.has(e)?e:"snow",m=Math.max(20,Math.min(115,Number(t||46))),p=46,f=!0,L=!1,I=null,$=[],P=[],F=1.4;function T(){let u=Math.max(.55,Math.min(1,n*i/717408));p=Math.max(16,Math.min(82,Math.round(m*u)))}function M(u,S){n=Math.max(320,Math.round(u||1128)),i=Math.max(180,Math.round(S||636)),a.width=n,a.height=i,s.setTransform(1,0,0,1,0,0),T()}function G(){if(h!=="tet"&&h!=="national")return;let u=h==="tet"?["#ffd700","#ff4d4f","#ff9f1a","#fff3b0"]:["#ef4444","#fde047","#ff6b6b","#fff176"],S=n*(.14+Math.random()*.72),g=i*(.14+Math.random()*.45),l=u[Math.floor(Math.random()*u.length)],d=16;for(let r=0;r<d;r++){let v=Math.PI*2*r/d+(Math.random()-.5)*.16,x=48+Math.random()*88;P.push({x:S,y:g,vx:Math.cos(v)*x,vy:Math.sin(v)*x,life:1,decay:.65+Math.random()*.45,color:l,r:1.8+Math.random()*1.6})}}function H(){let u=Math.random();if(h==="snow")return u<.35?"snow_crystal":"snow_soft";if(h==="peach")return u<.42?"petal_light":u<.74?"petal_deep":u<.9?"blossom":"pink_bokeh";if(h==="both"){if(u<.44)return Math.random()<.35?"snow_crystal":"snow_soft";let S=Math.random();return S<.44?"petal_light":S<.78?"petal_deep":S<.92?"blossom":"pink_bokeh"}return h==="tet"?u<.58?"mai":u<.84?"lixi":"gold_bokeh":h==="national"?u<.3?"flag":u<.62?"gold_star":u<.82?"confetti_red":"confetti_gold":h==="midautumn"?u<.48?"lantern":u<.74?"star_lantern":"gold_bokeh":h==="womens"?u<.4?"rose_red":u<.74?"rose_pink":u<.91?"heart":"pink_bokeh":h==="lotus"?u<.48?"lotus_petal":u<.74?"leaf_gold":u<.92?"leaf_orange":"gold_bokeh":h==="teachers"?u<.5?"sunflower":u<.78?"book":"gold_bokeh":"snow_soft"}function c(u=!1){let S=H(),g=h==="midautumn",l=Math.random(),d=l<.4?0:l<.78?1:2,r=Math.random(),v=g?"rise":r<.25?"settle":r<.52?"fade_mid":"fall_through",x=S==="snow_crystal"||S==="snow_soft",w=x?d===0?3.2+Math.random()*3.4:d===1?6.2+Math.random()*5.2:10.5+Math.random()*7.5:S==="lixi"||S==="flag"||S==="lantern"||S==="star_lantern"||S==="book"?d===0?15+Math.random()*5:d===1?21+Math.random()*6:27+Math.random()*7:d===0?9+Math.random()*4.5:d===1?14+Math.random()*5.5:19+Math.random()*7,E=(d===0?22:d===1?35:48)+Math.random()*15,q=g?-E*.78:E,K=g?(Math.random()-.5)*14:E*(h==="lotus"?.45+Math.random()*.3:.24+Math.random()*.24),X,te;u?(X=Math.random()*n,te=Math.random()*i):g?(X=Math.random()*n,te=i+20+Math.random()*45):Math.random()<.76?(X=-n*.22+Math.random()*(n*1.15),te=-20-Math.random()*44):(X=-20-Math.random()*24,te=Math.random()*i*.55);let le=x?d===0?.38+Math.random()*.24:d===1?.58+Math.random()*.26:.74+Math.random()*.22:d===0?.56+Math.random()*.22:d===1?.76+Math.random()*.16:.88+Math.random()*.12,D=S==="lantern"||S==="flag"||S==="lixi";return{x:X,y:te,vx:K,vy:q,size:w,layer:d,subType:S,lifeMode:v,isRising:g,keepUpright:D,baseAlpha:le,alpha:u?le:0,fadeInDone:u,swayAmp:(d===0?7:d===1?14:20)+Math.random()*8,swayFreq:.65+Math.random()*.95,swayPhase:Math.random()*Math.PI*2,rot:D?(Math.random()-.5)*.22:Math.random()*Math.PI*2,rotSpeed:D?(Math.random()-.5)*.18:(Math.random()<.5?-1:1)*(.4+Math.random()*1.05),flipPhase:Math.random()*Math.PI*2,flipFreq:1.3+Math.random()*1.6,fadeStartY:i*(.48+Math.random()*.34),fadeDist:i*(.16+Math.random()*.14),settleY:i-(4+Math.random()*12),settled:!1,settleTimer:0,settleHold:2.2+Math.random()*3.5,meltDuration:1.4+Math.random()*1.1}}function V({mode:u,density:S}={},g=!1){let l=h;u&&Ja.has(String(u))&&(h=String(u)),S!==void 0&&!Number.isNaN(Number(S))&&(m=Math.max(20,Math.min(115,Number(S))),T());let d=f&&h!=="none";if(a.style.display=d?"block":"none",!d){s.clearRect(0,0,n,i);return}if(g||l!==h){$.length=0,P.length=0;for(let r=0;r<p;r++)$.push(c(!0));(h==="tet"||h==="national")&&G()}}function A(u,S){if(s.save(),s.globalAlpha=u.alpha,s.translate(u.x,u.y),u.keepUpright?s.rotate(Math.sin(S*1.4+u.swayPhase)*.14):s.rotate(u.rot),u.subType==="petal_light"||u.subType==="petal_deep"||u.subType==="rose_red"||u.subType==="rose_pink"||u.subType==="lotus_petal"||u.subType==="leaf_gold"||u.subType==="leaf_orange"||u.subType==="confetti_red"||u.subType==="confetti_gold"){let v=u.settled?.55:.38+.62*Math.abs(Math.sin(S*u.flipFreq+u.flipPhase));s.scale(1,v)}let l=o.softFlake,d=u.size*1.4,r=d;switch(u.subType){case"petal_light":l=o.petalLight,d=r=u.size*1.25;break;case"petal_deep":l=o.petalDeep,d=r=u.size*1.25;break;case"blossom":l=o.blossom,d=r=u.size*1.35;break;case"pink_bokeh":l=o.pinkBokeh,d=r=u.size*1.1;break;case"gold_bokeh":l=o.goldBokeh,d=r=u.size*1.05;break;case"snow_crystal":l=u.size>=14?o.crystalLg:o.crystalSm,d=r=u.size*1.75;break;case"snow_soft":l=o.softFlake,d=r=u.size*2.1;break;case"mai":l=o.mai,d=r=u.size*1.35;break;case"lixi":l=o.lixi,d=u.size*.95,r=u.size*1.12;break;case"flag":l=o.flag,d=u.size*1.35,r=u.size*1;break;case"gold_star":l=o.goldStar,d=r=u.size*1.2;break;case"confetti_red":l=o.confettiRed,d=u.size*1,r=u.size*.62;break;case"confetti_gold":l=o.confettiGold,d=u.size*1,r=u.size*.62;break;case"lantern":l=o.lantern,d=u.size*1.05,r=u.size*1.28;break;case"star_lantern":l=o.starLantern,d=r=u.size*1.18;break;case"rose_red":l=o.roseRed,d=r=u.size*1.25;break;case"rose_pink":l=o.rosePink,d=r=u.size*1.25;break;case"heart":l=o.heart,d=r=u.size*1.15;break;case"lotus_petal":l=o.lotusPetal,d=u.size*1.15,r=u.size*1.35;break;case"leaf_gold":l=o.leafGold,d=u.size*1.15,r=u.size*1.35;break;case"leaf_orange":l=o.leafOrange,d=u.size*1.15,r=u.size*1.35;break;case"sunflower":l=o.sunflower,d=r=u.size*1.35;break;case"book":l=o.book,d=u.size*1.25,r=u.size*.98;break}s.drawImage(l,-d/2,-r/2,d,r),s.restore()}let b=0,B=performance.now();function y(u){if(L)return;if(I=requestAnimationFrame(y),!f||h==="none"||document.hidden){B=u;return}let S=(u-B)/1e3;if(S<.032)return;let g=Math.min(.06,Math.max(.001,S));for(B=u,b+=g;$.length<p;)$.push(c(!1));$.length>p+12&&($.length=p);let l=Math.sin(b*.45)*9+Math.sin(b*.19)*5;if(s.clearRect(0,0,n,i),h==="tet"||h==="national"){F-=g,F<=0&&(G(),F=1.6+Math.random()*1.6);for(let d=P.length-1;d>=0;d--){let r=P[d];if(r.x+=r.vx*g,r.y+=r.vy*g,r.vy+=42*g,r.vx*=.97,r.life-=r.decay*g,r.life<=0){P.splice(d,1);continue}s.save(),s.globalAlpha=r.life,s.fillStyle=r.color,s.shadowColor=r.color,s.shadowBlur=8,s.beginPath(),s.arc(r.x,r.y,r.r,0,Math.PI*2),s.fill(),s.restore()}}for(let d=0;d<$.length;d++){let r=$[d];if(r.settled){if(r.settleTimer+=g,r.settleTimer>r.settleHold){let v=(r.settleTimer-r.settleHold)/r.meltDuration;if(r.alpha=r.baseAlpha*Math.max(0,1-v),v>=1){$[d]=c(!1);continue}}}else{let v=Math.cos(b*r.swayFreq+r.swayPhase)*r.swayAmp;if(r.x+=(r.vx+v+(r.isRising?l*.18:l*(.35+r.layer*.3)))*g,r.y+=r.vy*g,r.rot+=r.rotSpeed*g,r.fadeInDone||(r.alpha=Math.min(r.baseAlpha,r.alpha+g*1.45),r.alpha>=r.baseAlpha&&(r.fadeInDone=!0)),r.isRising){if(r.y<i*.14&&(r.alpha=r.baseAlpha*Math.max(0,r.y/(i*.14))),r.y<-36||r.x<-50||r.x>n+50){$[d]=c(!1);continue}}else if(r.lifeMode==="fade_mid"&&r.y>=r.fadeStartY){let x=(r.y-r.fadeStartY)/r.fadeDist;if(r.alpha=r.baseAlpha*Math.max(0,1-x),x>=1){$[d]=c(!1);continue}}else if(r.lifeMode==="settle"&&r.y>=r.settleY&&r.x>=8&&r.x<=n-8)r.y=r.settleY,r.settled=!0,r.settleTimer=0,r.alpha=Math.min(r.baseAlpha,.86);else if(r.lifeMode==="fall_through"){if(r.y>i*.9){let x=(r.y-i*.9)/(i*.14);r.alpha=r.baseAlpha*Math.max(0,1-x)}if(r.y>i+32||r.x>n+48){$[d]=c(!1);continue}}else if(r.y>i+32||r.x>n+48){$[d]=c(!1);continue}}r.alpha<=.01||A(r,b)}}T();for(let u=0;u<p;u++)$.push(c(!0));return I=requestAnimationFrame(y),{resize:M,applyConfig:V,setEnabled(u){f=!!u;let S=f&&h!=="none";a.style.display=S?"block":"none",S||s.clearRect(0,0,n,i)},isEnabled:()=>f&&h!=="none",getConfig:()=>({mode:h,density:m}),destroy(){L=!0,I&&cancelAnimationFrame(I),I=null}}}var Ee={ruby:{label:"H\u1ED3ng Ng\u1ECDc",outline:"#580614",bodyLight:"#ff9b70",bodyMid:"#ef233c",bodyDark:"#800f2f",swirlA:"rgba(255,214,153,0.36)",swirlB:"rgba(89,13,34,0.38)",pipFill:"#fff8f0",pipStroke:"#590d22",pipOne:"#fef08a"},jade:{label:"Ng\u1ECDc B\xEDch",outline:"#073b32",bodyLight:"#8ef7d8",bodyMid:"#14b89a",bodyDark:"#065f52",swirlA:"rgba(180,255,232,0.34)",swirlB:"rgba(4,78,66,0.34)",pipFill:"#f8fffd",pipStroke:"#064e43",pipOne:"#fef08a"},ocean:{label:"\u0110\u1EA1i D\u01B0\u01A1ng",outline:"#082552",bodyLight:"#93e5ff",bodyMid:"#0ea5e9",bodyDark:"#1d3a8a",swirlA:"rgba(210,245,255,0.36)",swirlB:"rgba(15,35,105,0.35)",pipFill:"#ffffff",pipStroke:"#0c2d5e",pipOne:"#fde047"},amber:{label:"H\u1ED5 Ph\xE1ch",outline:"#6b2900",bodyLight:"#fff08a",bodyMid:"#f59e0b",bodyDark:"#c2410c",swirlA:"rgba(255,250,200,0.40)",swirlB:"rgba(154,52,18,0.34)",pipFill:"#fffdf5",pipStroke:"#7c2d12",pipOne:"#ffffff"},ivory:{label:"Ng\xE0 Tr\u1EAFng",outline:"#6e6a63",bodyLight:"#ffffff",bodyMid:"#eceae4",bodyDark:"#bab6ad",swirlA:"rgba(255,255,255,0.55)",swirlB:"rgba(160,155,146,0.18)",pipFill:"#1a1a1a",pipStroke:"#44403c",pipOne:"#dc2626"}},cs={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.26,.26],[.5,.5],[.74,.74]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.26,.26],[.74,.26],[.5,.5],[.26,.74],[.74,.74]],6:[[.28,.24],[.72,.24],[.28,.5],[.72,.5],[.28,.76],[.72,.76]]},sn=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],on=[{num:1,verts:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]},{num:6,verts:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]},{num:2,verts:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]},{num:5,verts:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]},{num:3,verts:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]},{num:4,verts:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]}],bt={1:{rx:0,ry:0},6:{rx:Math.PI,ry:0},2:{rx:Math.PI/2,ry:0},5:{rx:-Math.PI/2,ry:0},3:{rx:0,ry:-Math.PI/2},4:{rx:0,ry:Math.PI/2}};function ia(a,e,t,s){let[o,n,i]=a,h=Math.cos(e),m=Math.sin(e),p=n*h-i*m,f=n*m+i*h;n=p,i=f;let L=Math.cos(t),I=Math.sin(t),$=o*L+i*I,P=-o*I+i*L;o=$,i=P;let F=Math.cos(s),T=Math.sin(s);return[o*F-n*T,o*T+n*F,i]}function rn(a){let e=a.slice().sort((n,i)=>n[0]===i[0]?n[1]-i[1]:n[0]-i[0]);if(e.length<=2)return e;let t=(n,i,h)=>(i[0]-n[0])*(h[1]-n[1])-(i[1]-n[1])*(h[0]-n[0]),s=[];for(let n of e){for(;s.length>=2&&t(s[s.length-2],s[s.length-1],n)<=0;)s.pop();s.push(n)}let o=[];for(let n=e.length-1;n>=0;n--){let i=e[n];for(;o.length>=2&&t(o[o.length-2],o[o.length-1],i)<=0;)o.pop();o.push(i)}return s.pop(),o.pop(),s.concat(o)}var gt=[{id:"gold",label:"V\xE0ng Ho\xE0ng Kim",top:"#fff799",mid:"#ffd426",bot:"#cc7400"},{id:"cyan",label:"Xanh Ng\u1ECDc Cyan",top:"#a5f3fc",mid:"#22d3ee",bot:"#0369a1"},{id:"ruby",label:"\u0110\u1ECF H\u1ED3ng Ng\u1ECDc",top:"#fecaca",mid:"#ef4444",bot:"#991b1b"},{id:"violet",label:"T\xEDm V\u0169 Tr\u1EE5",top:"#e9d5ff",mid:"#a855f7",bot:"#581c87"},{id:"jade",label:"Xanh Ng\u1ECDc B\xEDch",top:"#a7f3d0",mid:"#10b981",bot:"#065f46"}],ft=[{id:"classic",label:"Chu\u1EA9n (Xanh \u2192 V\xE0ng \u2192 \u0110\u1ECF)",start:"#34d399",mid:"#facc15",end:"#f43f5e"},{id:"frost",label:"B\u0103ng Tuy\u1EBFt (Cyan \u2192 T\xEDm)",start:"#67e8f9",mid:"#3b82f6",end:"#a855f7"},{id:"flame",label:"H\u1ECFa Long (V\xE0ng \u2192 Cam \u2192 \u0110\u1ECF)",start:"#fde047",mid:"#fb923c",end:"#dc2626"},{id:"neon",label:"Neon (H\u1ED3ng \u2192 T\xEDm \u2192 Cyan)",start:"#f472b6",mid:"#a855f7",end:"#22d3ee"}],Fe=[{id:"top_right",label:"Tr\xEAn-Ph\u1EA3i \u2192 Gi\u1EEFa",s1:[.88,.12],s2:[.94,.2]},{id:"top_left",label:"Tr\xEAn-Tr\xE1i \u2192 Gi\u1EEFa",s1:[.12,.12],s2:[.06,.2]},{id:"bottom_right",label:"D\u01B0\u1EDBi-Ph\u1EA3i \u2192 Gi\u1EEFa",s1:[.88,.84],s2:[.94,.76]},{id:"bottom_left",label:"D\u01B0\u1EDBi-Tr\xE1i \u2192 Gi\u1EEFa",s1:[.12,.84],s2:[.06,.76]},{id:"bottom_center",label:"T\u1EEB D\u01B0\u1EDBi Bay L\xEAn",s1:[.45,.88],s2:[.55,.88]}],Pe={dice_skin:"ruby",dice_custom_light:"#ff9b70",dice_custom_mid:"#ef233c",dice_custom_dark:"#800f2f",dice_custom_pip:"#fff8f0",btn_color_top:"#fff799",btn_color_mid:"#ffd426",btn_color_bot:"#cc7400",arc_color_start:"#34d399",arc_color_mid:"#facc15",arc_color_end:"#f43f5e",throw_dir:"top_right",land_x:.508,land_y:.435,land_spread:36,die1_dx:-36,die1_dy:-18,die2_dx:36,die2_dy:18,dice_scale:1};function mt(a,e=.65){let t=/^#([0-9a-f]{6})$/i.exec(String(a||""));if(!t)return"#553300";let s=parseInt(t[1],16),o=Math.max(0,Math.min(255,Math.round((s>>16&255)*e))),n=Math.max(0,Math.min(255,Math.round((s>>8&255)*e))),i=Math.max(0,Math.min(255,Math.round((s&255)*e)));return`#${((1<<24)+(o<<16)+(n<<8)+i).toString(16).slice(1)}`}function oa(a={}){let e=a.dice_skin||"ruby";if(e!=="custom"&&Ee[e])return Ee[e];let t=a.dice_custom_dark||"#800f2f";return{label:"T\xF9y ch\u1EC9nh",outline:mt(t,.58),bodyLight:a.dice_custom_light||"#ff9b70",bodyMid:a.dice_custom_mid||"#ef233c",bodyDark:t,swirlA:"rgba(255,255,255,0.34)",swirlB:"rgba(0,0,0,0.28)",pipFill:a.dice_custom_pip||"#fff8f0",pipStroke:mt(t,.52),pipOne:"#fef08a"}}function ra(a){let e=typeof a=="string"?Ee[a]||Ee.ruby:a||Ee.ruby,t=a==="ivory",s={};for(let o=1;o<=6;o++){let n=document.createElement("canvas");n.width=128,n.height=128;let i=n.getContext("2d"),h=i.createLinearGradient(8,8,120,120);h.addColorStop(0,e.bodyLight),h.addColorStop(.48,e.bodyMid),h.addColorStop(1,e.bodyDark),i.fillStyle=h,i.beginPath(),i.roundRect?i.roundRect(4,4,120,120,26):i.rect(4,4,120,120),i.fill(),i.save(),i.beginPath(),i.roundRect?i.roundRect(4,4,120,120,26):i.rect(4,4,120,120),i.clip(),i.fillStyle=e.swirlA,i.beginPath(),i.ellipse(38,28,56,22,-.45,0,Math.PI*2),i.fill(),i.fillStyle=e.swirlB,i.beginPath(),i.ellipse(92,98,54,24,-.5,0,Math.PI*2),i.fill(),i.fillStyle=e.swirlA,i.beginPath(),i.ellipse(98,34,34,14,.55,0,Math.PI*2),i.fill();let m=i.createLinearGradient(0,4,0,56);m.addColorStop(0,"rgba(255,255,255,0.45)"),m.addColorStop(1,"rgba(255,255,255,0)"),i.fillStyle=m,i.beginPath(),i.ellipse(64,22,48,18,0,0,Math.PI*2),i.fill(),i.restore();let p=cs[o],f=o===1?15.5:11.2;for(let[L,I]of p){let $=14+L*100,P=14+I*100;i.beginPath(),i.arc($,P+1.2,f+1.4,0,Math.PI*2),i.fillStyle="rgba(255,255,255,0.32)",i.fill(),i.beginPath(),i.arc($,P,f,0,Math.PI*2),i.fillStyle=o===1?e.pipOne:e.pipFill,i.fill(),i.lineWidth=2.6,i.strokeStyle=e.pipStroke,i.stroke(),i.beginPath(),i.arc($-f*.26,P-f*.26,f*.24,0,Math.PI*2),i.fillStyle=t&&o!==1?"rgba(255,255,255,0.28)":"rgba(255,255,255,0.62)",i.fill()}s[o]=n}return s}var ln={_renderDiceScene(a,e){let t=Math.max(.65,Math.min(1.6,Number(this.themeConfig?.dice_scale??1))),s=Math.max(17,Math.min(23,Math.round(Math.min(this._cw,this._ch)*.034)))*t;for(let n of this._dice){if(n.delay>0)continue;let i=Math.min(1,n.z/170),h=n.x+5+i*18,m=n.y+s*1.24,p=s*1.68*(1-i*.28),f=s*.62*(1-i*.28);a.save(),a.translate(h,m),a.scale(1,f/p);let L=a.createRadialGradient(0,0,p*.12,0,0,p);if(L.addColorStop(0,`rgba(10, 14, 28, ${(.62*(1-i*.58)).toFixed(2)})`),L.addColorStop(.62,`rgba(10, 14, 28, ${(.34*(1-i*.62)).toFixed(2)})`),L.addColorStop(1,"rgba(10, 14, 28, 0)"),a.fillStyle=L,a.beginPath(),a.arc(0,0,p,0,Math.PI*2),a.fill(),a.restore(),i<.35){let I=(1-i/.35)*.52;a.save(),a.fillStyle=`rgba(6, 8, 18, ${I.toFixed(2)})`,a.beginPath(),a.ellipse(n.x+2,m-1,s*1.08,s*.34,0,0,Math.PI*2),a.fill(),a.restore()}}for(let n=this._rings.length-1;n>=0;n--){let i=this._rings[n];if(i.life-=e*2.2,i.life<=0){this._rings.splice(n,1);continue}let h=i.r+(i.maxR-i.r)*(1-i.life);a.save(),a.strokeStyle=`${i.color}${(i.life*.88).toFixed(2)})`,a.lineWidth=(i.lw||2.8)*(.5+i.life*.5),a.beginPath(),a.ellipse(i.x,i.y,h,h*.4,0,0,Math.PI*2),a.stroke(),a.restore()}for(let n=this._dust.length-1;n>=0;n--){let i=this._dust[n];if(i.x+=i.vx*e,i.y+=i.vy*e,i.vx*=.94,i.vy*=.94,i.r+=i.grow*e,i.life-=i.decay*e,i.life<=0){this._dust.splice(n,1);continue}a.save();let h=a.createRadialGradient(i.x,i.y,0,i.x,i.y,i.r);h.addColorStop(0,`rgba(255, 252, 240, ${(i.life*.62).toFixed(2)})`),h.addColorStop(1,"rgba(255, 252, 240, 0)"),a.fillStyle=h,a.beginPath(),a.arc(i.x,i.y,i.r,0,Math.PI*2),a.fill(),a.restore()}let o=this._dice.filter(n=>n.delay<=0).sort((n,i)=>n.y-i.y);for(let n of o){let i=1+n.z/200*.36,h=1+(1-n.scaleSquash)*.42,m=n.scaleSquash;a.save(),a.translate(n.x,n.y-n.z),a.scale(h,m),this._drawRounded3DDie(a,0,0,s*i,n),a.restore()}for(let n=this._sparks.length-1;n>=0;n--){let i=this._sparks[n];if(i.x+=i.vx*e,i.y+=i.vy*e,i.vy+=155*e,i.life-=e*2.3,i.life<=0){this._sparks.splice(n,1);continue}a.save(),a.globalAlpha=i.life*this._diceAlpha,a.fillStyle=i.color,a.shadowColor=i.color,a.shadowBlur=6,a.beginPath(),a.arc(i.x,i.y,i.r,0,Math.PI*2),a.fill(),a.restore()}if((this._phase==="settled"||this._phase==="fadeout")&&this._resultData&&this._orbPop>.01){let n=Math.min(1,this._orbPop),i=1.70158,m=1+(i+1)*Math.pow(n-1,3)+i*Math.pow(n-1,2),p=Math.max(.75,Math.min(1.18,Math.min(this._cw/1128,this._ch/636))),f=this.themeConfig||Pe,L=this._cw*Math.max(.22,Math.min(.78,Number(f.land_x??.508))),I=Math.max(58*p,this._ch*Math.max(.22,Math.min(.78,Number(f.land_y??.435)))-115*p),$=38*p;a.save(),a.globalAlpha=Math.min(1,this._orbPop*2.5)*this._diceAlpha,a.translate(L,I),a.scale(m,m),a.save(),a.shadowColor="rgba(0, 0, 0, 0.42)",a.shadowBlur=14*p,a.shadowOffsetY=5*p;let P=a.createRadialGradient(-10*p,-14*p,4*p,0,4*p,$*1.15);P.addColorStop(0,"#ffffff"),P.addColorStop(.55,"#f4f6f9"),P.addColorStop(.86,"#d4dce6"),P.addColorStop(1,"#9aa6b5"),a.fillStyle=P,a.beginPath(),a.arc(0,0,$,0,Math.PI*2),a.fill(),a.restore(),a.strokeStyle="rgba(130, 145, 165, 0.78)",a.lineWidth=2*p,a.beginPath(),a.arc(0,0,$,0,Math.PI*2),a.stroke(),a.save(),a.beginPath(),a.arc(0,0,$-2*p,0,Math.PI*2),a.clip();let F=a.createRadialGradient(-6*p,-$*.7,2*p,0,-$*.2,$*.9);if(F.addColorStop(0,"rgba(255,255,255,0.92)"),F.addColorStop(.5,"rgba(255,255,255,0.35)"),F.addColorStop(1,"rgba(255,255,255,0)"),a.fillStyle=F,a.beginPath(),a.ellipse(0,-$*.36,$*.88,$*.56,0,0,Math.PI*2),a.fill(),a.restore(),a.font=`700 ${Math.round(42*p)}px Signika, 'Segoe UI', Arial, sans-serif`,a.textAlign="center",a.textBaseline="middle",a.fillStyle="#262b33",a.fillText(String(this._resultData.total),0,2*p),a.restore(),this._isDouble){a.save(),a.globalAlpha=Math.min(1,this._orbPop*2.2)*this._diceAlpha,a.translate(L,I+56*p),a.scale(m,m),a.transform(1,0,-.1,1,0,0),a.font=`700 ${Math.round(40*p)}px Signika, 'Segoe UI', Arial, sans-serif`,a.textAlign="center",a.textBaseline="middle",a.lineJoin="round",a.lineWidth=10*p,a.strokeStyle="rgba(62, 34, 0, 0.85)",a.strokeText("TH\xCAM L\u01AF\u1EE2T",0,3*p),a.lineWidth=7*p,a.strokeStyle="#7a4a00",a.strokeText("TH\xCAM L\u01AF\u1EE2T",0,0);let T=a.createLinearGradient(0,-22*p,0,20*p);T.addColorStop(0,"#ffffff"),T.addColorStop(.32,"#fff7a8"),T.addColorStop(.68,"#ffd426"),T.addColorStop(1,"#f59e0b"),a.fillStyle=T,a.fillText("TH\xCAM L\u01AF\u1EE2T",0,0),a.restore()}}},_drawRounded3DDie(a,e,t,s,o){let n=this._skinPalette||Ee[this.skinKey]||Ee.ruby,i=5.4,h=s*.78,m=s*.48,p=T=>{let M=ia(T,o.faceRx,o.faceRy,0);return ia(M,o.isoRx+o.curSpinX,o.isoRy+o.curSpinY,o.isoRz+o.curSpinZ)},f=(T,M)=>{let[G,H,c]=p(T),V=i/(i-c*.4);return[e+G*M*V,t+H*M*V,c]},L=rn(sn.map(T=>f(T,h))),I=()=>{a.beginPath(),L.forEach((T,M)=>M===0?a.moveTo(T[0],T[1]):a.lineTo(T[0],T[1])),a.closePath()};a.save(),a.lineJoin="round",a.lineCap="round",I(),a.strokeStyle=n.outline,a.lineWidth=m+3.6,a.stroke();let $=a.createRadialGradient(e-s*.35,t-s*.42,s*.1,e,t,s*1.35);$.addColorStop(0,n.bodyLight),$.addColorStop(.52,n.bodyMid),$.addColorStop(1,n.bodyDark),I(),a.fillStyle=$,a.fill(),a.strokeStyle=$,a.lineWidth=m,a.stroke(),a.restore();let P=[];for(let T of on){let M=T.verts.map(v=>p(v)),G=M[1][0]-M[0][0],H=M[1][1]-M[0][1],c=M[1][2]-M[0][2],V=M[3][0]-M[0][0],A=M[3][1]-M[0][1],b=M[3][2]-M[0][2],B=H*b-c*A,y=c*V-G*b,u=G*A-H*V;if(u<=.06)continue;let S=(M[0][2]+M[1][2]+M[2][2]+M[3][2])*.25,g=s*.88,l=M.map(([v,x,k])=>{let w=i/(i-k*.4);return[e+v*g*w,t+x*g*w]}),d=Math.hypot(B,y,u)||1,r=Math.max(.48,Math.min(1.12,(B*-.3+y*-.45+u*.84)/d+.18));P.push({num:T.num,pts:l,avgZ:S,light:r})}P.sort((T,M)=>T.avgZ-M.avgZ);let F=(T,M,G)=>[T[0]+(M[0]-T[0])*G,T[1]+(M[1]-T[1])*G];for(let T of P){let[M,G,H,c]=T.pts,V=this._faceTex[T.num],A=()=>{let b=[M,G,H,c];a.beginPath();for(let B=0;B<4;B++){let y=b[(B+3)%4],u=b[B],S=b[(B+1)%4],g=F(u,y,.22),l=F(u,S,.22);B===0?a.moveTo(g[0],g[1]):a.lineTo(g[0],g[1]),a.quadraticCurveTo(u[0],u[1],l[0],l[1])}a.closePath()};a.save(),A(),a.clip(),a.transform((G[0]-M[0])/128,(G[1]-M[1])/128,(c[0]-M[0])/128,(c[1]-M[1])/128,M[0],M[1]),a.drawImage(V,0,0),a.restore(),T.light<.96&&(a.save(),A(),a.fillStyle=`rgba(10, 12, 24, ${(1-T.light)*.45})`,a.fill(),a.restore()),T.light>.85&&(a.save(),A(),a.strokeStyle="rgba(255, 255, 255, 0.42)",a.lineWidth=1.6,a.stroke(),a.restore())}},_drawArcadeButtonAndArc(a,e,t){let s=Math.max(.72,Math.min(1.18,Math.min(this._cw/1128,this._ch/636))),o=this._phase==="charging",n=(2.2+this._pushAnim*10.8)*s,i=o?(Math.random()-.5)*this.chargeLevel*2.2*s:0,h=o?(Math.random()-.5)*this.chargeLevel*2.2*s:0,m=(ie,ae,Q,ee,se,re)=>{let de=Q+ee,ge=Q-ee,ce=ie+Math.cos(se)*Q,me=ae+Math.sin(se)*Q,be=ie+Math.cos(re)*Q,_e=ae+Math.sin(re)*Q;a.beginPath(),a.arc(ie,ae,de,se,re,!1),a.arc(be,_e,ee,re,re+Math.PI,!1),a.arc(ie,ae,ge,re,se,!0),a.arc(ce,me,ee,se+Math.PI,se,!1),a.closePath()},p=(ie,ae=.24)=>{let Q=(ee,se,re)=>[ee[0]+(se[0]-ee[0])*re,ee[1]+(se[1]-ee[1])*re];a.beginPath();for(let ee=0;ee<ie.length;ee++){let se=ie[(ee+ie.length-1)%ie.length],re=ie[ee],de=ie[(ee+1)%ie.length],ge=Q(re,se,ae),ce=Q(re,de,ae);ee===0?a.moveTo(ge[0],ge[1]):a.lineTo(ge[0],ge[1]),a.quadraticCurveTo(re[0],re[1],ce[0],ce[1])}a.closePath()},f=t+6*s,L=94*s,I=10.5*s,$=Math.PI*1.18,P=Math.PI*1.82;a.save(),m(e,f,L,I,$,P),a.fillStyle="rgba(15, 25, 30, 0.45)",a.fill(),a.save(),a.clip(),m(e,f+1.8*s,L,I,$,P),a.strokeStyle="rgba(0, 0, 0, 0.22)",a.lineWidth=2.5*s,a.stroke();let F=this.themeConfig||Pe,T=performance.now(),M=$+(P-$)*this.chargeLevel,G=(ie,ae,Q,ee,se,re,de)=>{if(!(re<=.02||Q<=.5)){a.save(),a.translate(ie,ae),a.rotate(se),a.globalAlpha=Math.max(0,Math.min(1,re)),a.shadowColor=de||"#ffffff",a.shadowBlur=Q*1.4,a.beginPath();for(let ge=0;ge<8;ge++){let ce=ge*Math.PI/4,me=ge%2===0?Q:ee,be=Math.cos(ce)*me,_e=Math.sin(ce)*me;ge===0?a.moveTo(be,_e):a.lineTo(be,_e)}a.closePath(),a.fillStyle="#ffffff",a.fill(),a.restore()}};if(this.chargeLevel>.01){let ie=a.createLinearGradient(e-L,f-L,e+L,f-L);ie.addColorStop(0,F.arc_color_start||"#34d399"),ie.addColorStop(.5,F.arc_color_mid||"#facc15"),ie.addColorStop(1,F.arc_color_end||"#f43f5e"),a.save(),a.lineCap="round",a.beginPath(),a.arc(e,f,L,$,M),a.strokeStyle=ie,a.lineWidth=I*2-1.4*s,a.shadowColor=this.chargeLevel>.72?F.arc_color_end||"#f43f5e":F.arc_color_start||"#34d399",a.shadowBlur=10*s,a.stroke(),a.shadowBlur=0,a.beginPath(),a.arc(e,f,L+3.6*s,$,M),a.strokeStyle="rgba(255, 255, 255, 0.38)",a.lineWidth=3.2*s,a.stroke();let ae=Math.max(.01,M-$);a.globalCompositeOperation="lighter";for(let Q=0;Q<2;Q++){let ee=(T*.00145+Q*.5)%1,se=$+ae*ee,re=Math.min(.11,ae*.24),de=Math.max($,se-re),ge=Math.min(M,se+re);if(ge-de>.005){let ce=e+Math.cos(se)*L,me=f+Math.sin(se)*L,be=a.createRadialGradient(ce,me,1*s,ce,me,28*s);be.addColorStop(0,"rgba(255, 255, 255, 0.68)"),be.addColorStop(.5,"rgba(186, 238, 255, 0.28)"),be.addColorStop(1,"rgba(255, 255, 255, 0)"),a.beginPath(),a.arc(e,f,L,de,ge),a.strokeStyle=be,a.lineWidth=I*1.75,a.stroke()}}a.restore()}if([.33,.66].forEach(ie=>{let ae=$+(P-$)*ie;a.beginPath(),a.moveTo(e+Math.cos(ae)*(L-I+1.5*s),f+Math.sin(ae)*(L-I+1.5*s)),a.lineTo(e+Math.cos(ae)*(L+I-1.5*s),f+Math.sin(ae)*(L+I-1.5*s)),a.strokeStyle="rgba(255, 255, 255, 0.14)",a.lineWidth=1.1*s,a.stroke()}),a.restore(),m(e,f,L,I,$,P),a.shadowColor="rgba(175, 240, 255, 0.28)",a.shadowBlur=4*s,a.strokeStyle="rgba(255, 255, 255, 0.28)",a.lineWidth=1.2*s,a.stroke(),this.chargeLevel>.01){let ie=.78+.22*Math.sin(T*.008),ae=this.chargeLevel>.72?F.arc_color_end||"#a855f7":this.chargeLevel>.35?F.arc_color_mid||"#3b82f6":F.arc_color_start||"#38bdf8";a.save(),a.globalCompositeOperation="lighter",a.lineCap="round";let Q=a.createLinearGradient(e-L,f-L,e+L,f-L);Q.addColorStop(0,F.arc_color_start||"#38bdf8"),Q.addColorStop(.5,F.arc_color_mid||"#3b82f6"),Q.addColorStop(1,F.arc_color_end||"#a855f7"),a.globalAlpha=(.28+this.chargeLevel*.28)*ie,a.shadowColor=ae,a.shadowBlur=(14+this.chargeLevel*10)*s,a.beginPath(),a.arc(e,f,L,$,M),a.strokeStyle=Q,a.lineWidth=I*2+5*s,a.stroke();let ee=e+Math.cos(M)*L,se=f+Math.sin(M)*L,re=(14+this.chargeLevel*7)*s*ie,de=a.createRadialGradient(ee,se,1*s,ee,se,re);de.addColorStop(0,"rgba(255, 255, 255, 0.95)"),de.addColorStop(.38,"rgba(186, 238, 255, 0.55)"),de.addColorStop(1,"rgba(120, 180, 255, 0)"),a.globalAlpha=1,a.shadowBlur=0,a.fillStyle=de,a.beginPath(),a.arc(ee,se,re,0,Math.PI*2),a.fill(),G(ee,se,(7.5+this.chargeLevel*2.5)*s*(.9+.15*Math.sin(T*.012)),(2.1+this.chargeLevel*.6)*s,T*.0022,.95,ae);let ge=[{frac:.14,rOff:12.5,sz:5.2,phase:.3},{frac:.36,rOff:-12,sz:4.5,phase:1.9},{frac:.58,rOff:13.5,sz:5.8,phase:3.4},{frac:.8,rOff:-11.5,sz:4.8,phase:4.8},{frac:.94,rOff:12,sz:5.4,phase:5.9}];for(let ce of ge){if(this.chargeLevel<ce.frac)continue;let me=$+(P-$)*ce.frac,be=Math.sin(T*.0045+ce.phase)*2.2*s,_e=e+Math.cos(me)*(L+ce.rOff*s+be),ke=f+Math.sin(me)*(L+ce.rOff*s+be),j=.45+.55*(.5+.5*Math.sin(T*.0075+ce.phase)),R=ce.sz*s*(.78+.3*j);G(_e,ke,R,R*.28,ce.phase*.4+T*.001,.88*j,ae)}for(let ce=0;ce<2;ce++){let me=Math.max($,M-(.08+ce*.07)),be=(ce===0?11:-10)*s+Math.sin(T*.01+ce*2.5)*2.5*s,_e=e+Math.cos(me)*(L+be),ke=f+Math.sin(me)*(L+be);a.globalAlpha=.72*ie,a.fillStyle="#e0f2fe",a.beginPath(),a.arc(_e,ke,(2-ce*.4)*s,0,Math.PI*2),a.fill()}a.restore()}a.restore(),a.save(),a.translate(e+i,t+h);let H=58*s,c=50*s,V=44*s,A=37*s;a.save();let b=a.createRadialGradient(0,8*s,H*.4,0,8*s,H*1.25);b.addColorStop(0,"rgba(0, 0, 0, 0.48)"),b.addColorStop(.7,"rgba(0, 0, 0, 0.18)"),b.addColorStop(1,"rgba(0, 0, 0, 0)"),a.fillStyle=b,a.beginPath(),a.ellipse(0,8*s,H*1.22,c*1.15,0,0,Math.PI*2),a.fill(),a.restore(),a.save(),a.shadowColor=o?"rgba(255, 248, 170, 0.92)":this._btnHover?"rgba(255, 248, 195, 0.85)":"rgba(255, 245, 195, 0.55)",a.shadowBlur=(o?24:this._btnHover?18:13)*s,a.fillStyle="rgba(255, 255, 255, 0.14)",a.beginPath(),a.ellipse(0,2*s,H+1*s,c+1*s,0,0,Math.PI*2),a.fill(),a.restore();let B=a.createLinearGradient(-H,-c,H,c);B.addColorStop(0,"#f8fafc"),B.addColorStop(.22,"#cbd5e1"),B.addColorStop(.48,"#64748b"),B.addColorStop(.76,"#e2e8f0"),B.addColorStop(1,"#475569"),a.fillStyle=B,a.beginPath(),a.ellipse(0,2*s,H,c,0,0,Math.PI*2),a.fill(),a.strokeStyle="rgba(255, 255, 255, 0.8)",a.lineWidth=1.5*s,a.stroke();let y=a.createLinearGradient(0,-A,0,A);y.addColorStop(0,"#1e293b"),y.addColorStop(.55,"#334155"),y.addColorStop(1,"#94a3b8"),a.fillStyle=y,a.beginPath(),a.ellipse(0,1.5*s,V+4*s,A+4*s,0,0,Math.PI*2),a.fill(),a.save();let u=a.createRadialGradient(0,3*s,V*.65,0,3*s,V+9*s);u.addColorStop(0,"rgba(18, 12, 4, 0.68)"),u.addColorStop(.65,"rgba(18, 12, 4, 0.36)"),u.addColorStop(1,"rgba(18, 12, 4, 0)"),a.fillStyle=u,a.beginPath(),a.ellipse(0,3.5*s,V+9*s,A+8*s,0,0,Math.PI*2),a.fill(),a.restore();let S=F.btn_color_top||"#fff799",g=F.btn_color_mid||"#ffd426",l=F.btn_color_bot||"#cc7400",d=mt(l,.72),r=mt(l,.85),v=1.5*s-n,x=a.createLinearGradient(-V,0,V,0);x.addColorStop(0,d),x.addColorStop(.18,l),x.addColorStop(.45,g),x.addColorStop(.72,l),x.addColorStop(.9,g),x.addColorStop(1,d),a.fillStyle=x,a.beginPath(),a.ellipse(0,1.5*s,V,A,0,0,Math.PI),a.lineTo(-V,v),a.ellipse(0,v,V,A,0,Math.PI,0,!0),a.closePath(),a.fill(),a.save(),a.strokeStyle="rgba(35, 18, 0, 0.50)",a.lineWidth=2.2*s,a.beginPath(),a.ellipse(0,1.5*s,V,A,0,.08*Math.PI,.92*Math.PI),a.stroke(),a.restore();let k=a.createRadialGradient(-8*s,v-14*s,4*s,0,v+2*s,V*1.12);k.addColorStop(0,S),k.addColorStop(.45,g),k.addColorStop(.86,l),k.addColorStop(1,d),a.fillStyle=k,a.beginPath(),a.ellipse(0,v,V,A,0,0,Math.PI*2),a.fill(),a.strokeStyle="rgba(255, 255, 255, 0.35)",a.lineWidth=1.2*s,a.beginPath(),a.ellipse(0,v+1.4*s,V*.8,A*.78,0,0,Math.PI*2),a.stroke(),a.strokeStyle=r,a.globalAlpha*=.45,a.lineWidth=1.3*s,a.beginPath(),a.ellipse(0,v+.2*s,V*.8,A*.78,0,0,Math.PI*2),a.stroke(),a.globalAlpha=this._btnAlpha||1,a.save(),a.beginPath(),a.ellipse(0,v,V-1.5*s,A-1.5*s,0,0,Math.PI*2),a.clip();let w=a.createRadialGradient(-4*s,v-A*.78,2*s,0,v-A*.28,V*.92);w.addColorStop(0,"rgba(255, 255, 255, 0.68)"),w.addColorStop(.48,"rgba(255, 255, 255, 0.22)"),w.addColorStop(1,"rgba(255, 255, 255, 0)"),a.fillStyle=w,a.beginPath(),a.ellipse(0,v-A*.36,V*.92,A*.56,0,0,Math.PI*2),a.fill();let E=a.createRadialGradient(0,v+A*.9,2*s,0,v+A*.65,V*.75);E.addColorStop(0,"rgba(255, 248, 190, 0.35)"),E.addColorStop(1,"rgba(255, 248, 190, 0)"),a.fillStyle=E,a.beginPath(),a.ellipse(0,v+A*.5,V*.78,A*.42,0,0,Math.PI*2),a.fill(),a.restore(),a.save(),a.translate(0,v+1.5*s);let q=[0,-19.5*s],K=[19*s,-10.2*s],X=[19.6*s,6.8*s],te=[3.2*s,16.8*s],le=[-14.8*s,8.6*s],D=[-18.4*s,-9.6*s],_=[1.4*s,-.8*s],O=[q,K,X,te,le,D];a.save(),a.translate(0,1.5*s),p(O,.24),a.strokeStyle="rgba(255, 255, 255, 0.65)",a.lineWidth=2*s,a.lineJoin="round",a.stroke(),a.restore(),a.save(),p(O,.24),a.clip();let N=(ie,ae)=>{a.beginPath(),ie.forEach((Q,ee)=>ee===0?a.moveTo(Q[0],Q[1]):a.lineTo(Q[0],Q[1])),a.closePath(),a.fillStyle=ae,a.fill()};N([q,K,_,D],"rgba(255, 255, 255, 0.48)"),N([D,_,te,le],"rgba(255, 255, 255, 0.16)"),N([_,K,X,te],"rgba(0, 0, 0, 0.12)");let oe=(ie,ae,Q)=>{a.save(),a.translate(0,ie),a.strokeStyle=ae,a.lineWidth=Q,a.lineCap="round",a.lineJoin="round",a.beginPath(),a.moveTo(D[0],D[1]),a.lineTo(_[0],_[1]),a.lineTo(K[0],K[1]),a.moveTo(_[0],_[1]),a.lineTo(te[0],te[1]),a.stroke(),a.restore()};oe(1.2*s,"rgba(255, 255, 255, 0.52)",1.6*s),oe(0,r,1.55*s),a.restore(),p(O,.24),a.strokeStyle=r,a.lineWidth=1.75*s,a.lineJoin="round",a.stroke();let J=(ie,ae,Q,ee,se)=>{a.fillStyle="rgba(255, 255, 255, 0.62)",a.beginPath(),a.ellipse(ie*s,(ae+1.2)*s,Q*s,ee*s,se,0,Math.PI*2),a.fill(),a.fillStyle=r,a.beginPath(),a.ellipse(ie*s,ae*s,Q*s,ee*s,se,0,Math.PI*2),a.fill()};[[-5.8,-10.5],[3.8,-13.5],[1.2,-6.8],[9.8,-9.8]].forEach(([ie,ae])=>J(ie,ae,2.2,1.35,-.2)),J(-6.8,3.8,2.2,2.5,.28),J(9.6,2.8,1.85,2.35,-.28),J(15,6.6,1.85,2.35,-.28),a.restore(),a.restore()}};function cn(a){return function(t,s={},{onPickLanding:o=null}={}){let n=t.getContext("2d"),i=new a(null);i.applyDiceConfig({...Pe,...s}),i._btnAlpha=1,i._pushAnim=1,i._phase="ready";let h=720,m=405,p=null,f=null,L=!1,I=!1,$=!1,P=null,F=null,T=performance.now();function M(v,x){h=Math.max(320,Math.round(v||720)),m=Math.max(180,Math.round(x||405));let k=Math.min(window.devicePixelRatio||1,1.75);t.width=Math.round(h*k),t.height=Math.round(m*k),n.setTransform(k,0,0,k,0,0),i._cw=h,i._ch=m}function G(){let v=i.themeConfig||Pe,x=Math.max(.7,Math.min(1.2,Math.min(h/1128,m/636))),k=h*Math.max(.18,Math.min(.82,Number(v.land_x??.508))),w=m*Math.max(.22,Math.min(.78,Number(v.land_y??.435))),E=Number.isFinite(Number(v.die1_dx))?Number(v.die1_dx):-36,q=Number.isFinite(Number(v.die1_dy))?Number(v.die1_dy):-18,K=Number.isFinite(Number(v.die2_dx))?Number(v.die2_dx):36,X=Number.isFinite(Number(v.die2_dy))?Number(v.die2_dy):18,te=Math.max(.65,Math.min(1.6,Number(v.dice_scale??1))),le=Math.max(17,Math.min(23,Math.round(Math.min(h,m)*.034)))*te;return{S:x,lx:k,ly:w,previewR:le,diceScale:te,v1x:k+E*x,v1y:w+q*x,v2x:k+K*x,v2y:w+X*x}}function H(v){let x=t.getBoundingClientRect();return!x.width||!x.height?null:{px:(v.clientX-x.left)*(h/x.width),py:(v.clientY-x.top)*(m/x.height)}}function c(v,x){if($){let{lx:w,ly:E,v1x:q,v1y:K,v2x:X,v2y:te,previewR:le}=G(),D=Math.max(28,le*1.48),_=Math.hypot(v-q,x-K),O=Math.hypot(v-X,x-te),N=Math.hypot(v-w,x-E);return _<=D&&_<=O?"v1":O<=D?"v2":(N<=20,"center")}return Math.hypot(v-h*.5,x-m*.5)<=Math.max(56,Math.min(h,m)*.16)?"button":null}function V(){if(P){t.style.cursor="grabbing";return}$?t.style.cursor=F==="v1"||F==="v2"?"grab":"crosshair":t.style.cursor=F==="button"?"pointer":"default"}function A(v){let x=H(v);if(!x)return;let{px:k,py:w}=x,{S:E,lx:q,ly:K}=G();if(P==="v1"){let X=Math.max(-180,Math.min(180,Math.round((k-q)/E))),te=Math.max(-140,Math.min(140,Math.round((w-K)/E)));i.applyDiceConfig({...i.themeConfig,die1_dx:X,die1_dy:te}),o?.({die1_dx:X,die1_dy:te})}else if(P==="v2"){let X=Math.max(-180,Math.min(180,Math.round((k-q)/E))),te=Math.max(-140,Math.min(140,Math.round((w-K)/E)));i.applyDiceConfig({...i.themeConfig,die2_dx:X,die2_dy:te}),o?.({die2_dx:X,die2_dy:te})}else{let X=Number(Math.max(.18,Math.min(.82,k/h)).toFixed(3)),te=Number(Math.max(.22,Math.min(.78,w/m)).toFixed(3));i.applyDiceConfig({...i.themeConfig,land_x:X,land_y:te}),o?.({land_x:X,land_y:te})}}function b(v=!1){I=!1,P=null;let x=v?6:1+Math.floor(Math.random()*6),k=v?6:1+Math.floor(Math.random()*6);i._launchDiceFromTopRight(Math.max(.45,i.chargeLevel||.7),x,k),i._resultData={d1:x,d2:k,total:x+k},i._isDouble=x===k,i._orbPop=0}let B=v=>{v.preventDefault();let x=H(v);if(x){if($&&(i._phase==="ready"||i._phase==="charging")){P=c(x.px,x.py),F=P,V(),A(v);return}!$&&i._phase==="ready"&&(I=!0,i._phase="charging",i.chargeLevel=.08,i.chargeDir=1)}},y=v=>{if($&&P){A(v);return}let x=H(v);if(x){if(x.px<0||x.px>h||x.py<0||x.py>m){F=null,i._btnHover=!1;return}F=c(x.px,x.py),i._btnHover=!$&&F==="button",V()}},u=()=>{if(P){P=null,V();return}I&&i._phase==="charging"&&(I=!1,b(!1))};t.addEventListener("pointerdown",B),window.addEventListener("pointermove",y),window.addEventListener("pointerup",u);function S(v,x,k,w,E,q,K,X,te=0){n.save(),n.setLineDash([8,6]),n.lineDashOffset=-(X*.036+te),n.strokeStyle=K,n.lineWidth=2.4,n.beginPath(),n.moveTo(v,x),n.quadraticCurveTo(E,q,k,w),n.stroke(),n.setLineDash([]);let le=.88,D=1-le,_=D*D*v+2*D*le*E+le*le*k,O=D*D*x+2*D*le*q+le*le*w,N=2*D*(E-v)+2*le*(k-E),oe=2*D*(q-x)+2*le*(w-q),J=Math.atan2(oe,N),ie=9;n.fillStyle=K,n.beginPath(),n.moveTo(_+Math.cos(J)*4,O+Math.sin(J)*4),n.lineTo(_-Math.cos(J-.5)*ie,O-Math.sin(J-.5)*ie),n.lineTo(_-Math.cos(J+.5)*ie,O-Math.sin(J+.5)*ie),n.closePath(),n.fill(),n.restore()}function g(v){let x=i.themeConfig||Pe,{S:k,lx:w,ly:E,v1x:q,v1y:K,v2x:X,v2y:te,previewR:le}=G(),D=Fe.find(W=>W.id===x.throw_dir)||Fe[0],_=h*D.s1[0],O=m*D.s1[1],N=h*D.s2[0],oe=m*D.s2[1],J=(_+N)*.5,ie=(O+oe)*.5;n.save();let ae=h*.18,Q=m*.22,ee=h*.64,se=m*.56;n.save(),n.fillStyle="rgba(8, 24, 48, 0.14)",n.strokeStyle="rgba(56, 189, 248, 0.36)",n.lineWidth=1.25,n.setLineDash([5,5]),n.beginPath(),n.roundRect?n.roundRect(ae,Q,ee,se,10):n.rect(ae,Q,ee,se),n.fill(),n.stroke(),n.setLineDash([]),n.restore();let re=(_+q)*.5,de=Math.min(O,K)-54*k,ge=(N+X)*.5,ce=Math.min(oe,te)-44*k;S(_,O,q,K,re,de,"rgba(253, 224, 71, 0.85)",v,0),S(N,oe,X,te,ge,ce,"rgba(56, 189, 248, 0.90)",v,10),n.fillStyle="#38bdf8",n.beginPath(),n.arc(J,ie,6.5,0,Math.PI*2),n.fill(),n.strokeStyle="#ffffff",n.lineWidth=1.6,n.stroke();let me=`H\u01B0\u1EDBng: ${D.label}`;n.font="700 11px Signika, 'Segoe UI', sans-serif";let be=n.measureText(me).width+16,_e=Math.max(10,Math.min(h-be-10,J-be/2)),ke=Math.max(40,Math.min(m-30,ie+(ie>m*.5?-28:14)));n.fillStyle="rgba(6, 18, 36, 0.88)",n.strokeStyle="rgba(56, 189, 248, 0.72)",n.lineWidth=1.2,n.beginPath(),n.roundRect?n.roundRect(_e,ke,be,22,6):n.rect(_e,ke,be,22),n.fill(),n.stroke(),n.fillStyle="#e0f2fe",n.textAlign="center",n.textBaseline="middle",n.fillText(me,_e+be/2,ke+11);let j=h*Math.max(.22,Math.min(.78,Number(x.land_x??.508))),R=Math.max(58*k,E-115*k),Y=24*k;n.save(),n.setLineDash([4,4]),n.strokeStyle="rgba(255, 255, 255, 0.34)",n.lineWidth=1.2,n.beginPath(),n.moveTo(w,E),n.lineTo(j,R+Y),n.stroke(),n.setLineDash([]),n.globalAlpha=.68;let Z=n.createRadialGradient(j-5*k,R-7*k,2,j,R,Y*1.15);Z.addColorStop(0,"#ffffff"),Z.addColorStop(.7,"#dbe4ef"),Z.addColorStop(1,"#94a3b8"),n.fillStyle=Z,n.beginPath(),n.arc(j,R,Y,0,Math.PI*2),n.fill(),n.strokeStyle="rgba(255,255,255,0.85)",n.lineWidth=1.4,n.stroke(),n.font=`700 ${Math.round(20*k)}px Signika, sans-serif`,n.fillStyle="#1e293b",n.textAlign="center",n.textBaseline="middle",n.fillText("11",j,R+1),n.font=`700 ${Math.max(9.5,Math.round(10*k))}px Signika, sans-serif`,n.fillStyle="#e2e8f0",n.fillText("T\u1ED5ng \u0111i\u1EC3m",j,R-Y-8),n.restore(),n.strokeStyle="rgba(255, 255, 255, 0.42)",n.lineWidth=1.3,n.beginPath(),n.moveTo(w,E),n.lineTo(q,K),n.moveTo(w,E),n.lineTo(X,te),n.stroke();let C=(W,ne,he,fe,Ne,Qe,nt,Re,kt,Hn,Dn)=>{n.save(),n.fillStyle="rgba(4, 10, 22, 0.48)",n.beginPath(),n.ellipse(W+3,ne+le*1.18,le*1.28,le*.44,0,0,Math.PI*2),n.fill(),n.restore(),n.save(),n.globalAlpha=Ne||Qe?1:.92,i._drawRounded3DDie(n,W,ne,le,{faceRx:nt,faceRy:Re,isoRx:kt,isoRy:Hn,isoRz:Dn,curSpinX:0,curSpinY:0,curSpinZ:0}),n.restore(),n.save();let ga=le*1.44;n.strokeStyle=fe,n.lineWidth=Ne?2.8:Qe?2.2:1.6,(Ne||Qe)&&(n.shadowColor=fe,n.shadowBlur=10),n.setLineDash(Ne||Qe?[]:[5,3]),n.beginPath(),n.arc(W,ne,ga,0,Math.PI*2),n.stroke(),n.setLineDash([]),n.shadowBlur=0;let fa=W-14,jt=ne-ga-18;n.fillStyle="rgba(6, 16, 34, 0.90)",n.strokeStyle=fe,n.lineWidth=1.3,n.beginPath(),n.roundRect?n.roundRect(fa,jt,28,17,5):n.rect(fa,jt,28,17),n.fill(),n.stroke(),n.font="700 10.5px Signika, sans-serif",n.textAlign="center",n.textBaseline="middle",n.fillStyle=fe,n.fillText(he,W,jt+8.5),n.restore()};C(q,K,"V1","#fde047",P==="v1",F==="v1",Math.PI,0,.92,.34,-.22),C(X,te,"V2","#38bdf8",P==="v2",F==="v2",-Math.PI/2,0,.9,.26,-.16),n.save(),n.strokeStyle="#ffffff",n.lineWidth=2,n.beginPath(),n.moveTo(w-12,E),n.lineTo(w+12,E),n.moveTo(w,E-12),n.lineTo(w,E+12),n.stroke(),n.fillStyle=P==="center"?"#fde047":"#22c55e",n.beginPath(),n.arc(w,E,5.5,0,Math.PI*2),n.fill(),n.strokeStyle="#052e16",n.lineWidth=1.2,n.stroke(),n.restore();let z="K\xE9o V1 / V2 ch\u1EC9nh t\u1EEBng vi\xEAn \u2022 K\xE9o t\xE2m (+) ho\u1EB7c v\xF9ng map \u0111\u1EC3 d\u1EDDi c\u1EA3 2 vi\xEAn";n.font="700 11.5px Signika, 'Segoe UI', sans-serif";let U=Math.min(h-20,n.measureText(z).width+20);n.fillStyle="rgba(6, 16, 34, 0.88)",n.strokeStyle="rgba(56, 189, 248, 0.65)",n.lineWidth=1.2,n.beginPath(),n.roundRect?n.roundRect(10,10,U,24,6):n.rect(10,10,U,24),n.fill(),n.stroke(),n.fillStyle="#e0f2fe",n.textAlign="left",n.textBaseline="middle",n.fillText(z,20,22),n.restore()}function l(){let v=i._phase==="charging"?`\u0110ang t\u1EE5 l\u1EF1c: ${Math.round((i.chargeLevel||0)*100)}% \u2014 Th\u1EA3 chu\u1ED9t \u0111\u1EC3 tung!`:"Nh\u1EA5n gi\u1EEF n\xFAt gi\u1EEFa \u0111\u1EC3 t\u1EE5 l\u1EF1c & tung th\u1EED \u2014 ho\u1EB7c chuy\u1EC3n sang Ch\u1EC9nh V\u1ECB Tr\xED Tr\xEAn Map";n.save(),n.font="700 11.5px Signika, 'Segoe UI', sans-serif";let x=Math.min(h-24,n.measureText(v).width+24),k=(h-x)/2,w=m-34;n.fillStyle="rgba(6, 16, 34, 0.84)",n.strokeStyle=i._phase==="charging"?"rgba(250, 204, 21, 0.78)":"rgba(56, 189, 248, 0.55)",n.lineWidth=1.2,n.beginPath(),n.roundRect?n.roundRect(k,w,x,24,12):n.rect(k,w,x,24),n.fill(),n.stroke(),n.fillStyle=i._phase==="charging"?"#fef08a":"#e0f2fe",n.textAlign="center",n.textBaseline="middle",n.fillText(v,h/2,w+12),n.restore()}function d(v){if(L)return;p=requestAnimationFrame(d);let x=Math.min(.05,(v-T)/1e3);T=v;try{if(n.clearRect(0,0,h,m),$&&(i._phase==="ready"||i._phase==="charging")){g(v);return}let k=i._phase==="ready"||i._phase==="charging"?.4:0;if(i._dimAlpha+=(k-i._dimAlpha)*Math.min(1,x*8),i._dimAlpha>.005&&(n.fillStyle=`rgba(6, 12, 24, ${i._dimAlpha.toFixed(3)})`,n.fillRect(0,0,h,m)),i._phase==="ready"||i._phase==="charging"){let w=i._phase==="charging"?0:1;i._pushAnim+=(w-i._pushAnim)*Math.min(1,x*18),i._phase==="charging"?(i.chargeLevel+=i.chargeDir*x*1.35,i.chargeLevel>=1&&(i.chargeLevel=1,i.chargeDir=-1),i.chargeLevel<=.06&&(i.chargeLevel=.06,i.chargeDir=1)):i.chargeLevel+=(.66-i.chargeLevel)*Math.min(1,x*4);let E=Math.max(.65,Math.min(1.6,Number(i.themeConfig?.dice_scale??1))),q=Math.max(18,Math.min(25,Math.round(Math.min(h,m)*.052)))*E,K={faceRx:0,faceRy:0,isoRx:.72,isoRy:.45,isoRz:-.15,curSpinX:Math.sin(v*.0012)*.28,curSpinY:v*8e-4,curSpinZ:0},X={faceRx:Math.PI/2,faceRy:0,isoRx:.72,isoRy:-.45,isoRz:.15,curSpinX:Math.cos(v*.0012)*.28,curSpinY:-v*8e-4,curSpinZ:0};i._drawRounded3DDie(n,h*.21,m*.5,q,K),i._drawRounded3DDie(n,h*.79,m*.5,q,X),i._drawArcadeButtonAndArc(n,h*.5,m*.5),l();return}i._ctx=n,i._update(v,x*1e3),i._phase==="idle"&&(i._phase="ready",i._btnAlpha=1,i._pushAnim=1,i.chargeLevel=.66)}catch(k){console.error("DiceStudioPreview loop error:",k)}}let r=()=>{let x=(t.parentElement||t).getBoundingClientRect();x.width>40&&x.height>40&&M(x.width,x.height)};return r(),typeof ResizeObserver<"u"&&t.parentElement&&(f=new ResizeObserver(()=>r()),f.observe(t.parentElement)),window.addEventListener("resize",r),p=requestAnimationFrame(d),{resize:M,setConfig(v){i.applyDiceConfig(v)},setMode(v){$=v==="placement",P=null,I=!1,i._phase==="charging"&&(i._phase="ready"),V()},setEditPlacement(v){$=!!v,P=null,I=!1,i._phase==="charging"&&(i._phase="ready"),V()},getMode(){return $?"placement":"style"},testRoll:b,destroy(){if(L=!0,p&&cancelAnimationFrame(p),f){try{f.disconnect()}catch{}f=null}window.removeEventListener("resize",r),t.removeEventListener("pointerdown",B),window.removeEventListener("pointermove",y),window.removeEventListener("pointerup",u)}}}}var vt=class{constructor(e,{singleDie:t=!1,onRoll:s=null,inputDepth:o=215}={}){this.scene=e,this.singleDie=t,this.onRoll=s,this.inputDepth=o,this.isHolding=!1,this.chargeLevel=0,this.chargeDir=1,this.chargeSpeed=1.45,this.active=!1,this.rolling=!1,this.minRatio=1,this.themeConfig={...Pe},this.skinKey=this.themeConfig.dice_skin,this._skinPalette=oa(this.themeConfig),this._faceTex=ra(this._skinPalette),this._onDiceCfgSocket=null,this._canvas=null,this._ctx=null,this._host=null,this._resizeObs=null,this._cw=1128,this._ch=636,this._hitZone=null,this._boardDimRect=null,this._btnHover=!1,this._btnAlpha=0,this._dimAlpha=0,this._pushAnim=1,this._dice=[],this._rings=[],this._dust=[],this._sparks=[],this._resultData=null,this._onHandoff=null,this._phase="idle",this._phaseTimer=0,this._diceAlpha=1,this._orbPop=0,this._isDouble=!1,this._destroyed=!1}setSkin(e){!Ee[e]&&e!=="custom"||this.applyDiceConfig({...this.themeConfig,dice_skin:e})}applyDiceConfig(e={}){!e||typeof e!="object"||(this.themeConfig={...this.themeConfig,...e},this.skinKey=this.themeConfig.dice_skin||"ruby",this._skinPalette=oa(this.themeConfig),this._faceTex=ra(this._skinPalette))}async _syncConfigFromServer(){try{let e=await fetch(`/api/dice-config?t=${Date.now()}`);if(!e.ok)return;let t=await e.json().catch(()=>null);t?.success&&!this._destroyed&&this.applyDiceConfig(t)}catch{}}create(e){this.minRatio=e;let t=this.scene,{width:s,height:o}=t.scale,n=e;this.btnX=s*.5,this.btnY=o*.5,this._host=document.getElementById("root-game")||document.body;let i=this.singleDie?"power-dice-forest-canvas":"power-dice-3d-canvas",h=document.getElementById(i);h&&h.remove();let m=document.createElement("canvas");m.id=i,m.style.cssText=["position: absolute","inset: 0","width: 100%","height: 100%","pointer-events: none","z-index: 420","display: block"].join(";"),this._host.appendChild(m),this._canvas=m,this._ctx=m.getContext("2d"),this._syncCanvasSize=()=>{if(!this._canvas||!this._host)return;let p=this._host.getBoundingClientRect();this._cw=Math.max(320,Math.round(p.width||window.innerWidth)),this._ch=Math.max(240,Math.round(p.height||window.innerHeight));let f=Math.min(window.devicePixelRatio||1,1.5);this._canvas.width=Math.round(this._cw*f),this._canvas.height=Math.round(this._ch*f),this._ctx.setTransform(f,0,0,f,0,0)},this._syncCanvasSize(),typeof ResizeObserver<"u"&&(this._resizeObs=new ResizeObserver(()=>this._syncCanvasSize()),this._resizeObs.observe(this._host)),window.addEventListener("resize",this._syncCanvasSize),this._boardDimRect=t.add.rectangle(s/2,o/2,s,o,396312,1).setDepth(48).setAlpha(0).setVisible(!1),this._hitZone=t.add.circle(this.btnX,this.btnY,64*n,0,0).setDepth(this.inputDepth).setVisible(!1).setInteractive({useHandCursor:!0}),this._hitZone.on("pointerover",()=>{this._btnHover=!0}),this._hitZone.on("pointerout",()=>{this._btnHover=!1,this.isHolding&&this._onPressUp()}),this._hitZone.on("pointerdown",()=>this._onPressDown()),this._hitZone.on("pointerup",()=>this._onPressUp()),this._kbDown=()=>this._onPressDown(),this._kbUp=()=>this._onPressUp(),t.input.keyboard.on("keydown-SPACE",this._kbDown),t.input.keyboard.on("keyup-SPACE",this._kbUp),t.events.on("update",this._update,this),t.events.once("shutdown",this.destroy,this),t.events.once("destroy",this.destroy,this),this._syncConfigFromServer(),t.socket&&(this._onDiceCfgSocket=p=>this.applyDiceConfig(p),t.socket.on("dice:config_updated",this._onDiceCfgSocket))}showForMyTurn(){this._destroyed||(this.active=!0,this.rolling=!1,this.isHolding=!1,this.chargeLevel=0,this.chargeDir=1,this._dice=[],this._rings=[],this._dust=[],this._sparks=[],this._resultData=null,this._onHandoff=null,this._orbPop=0,this._isDouble=!1,this._diceAlpha=1,this._btnAlpha=0,this._dimAlpha=0,this._pushAnim=1,this._phase="ready",this._hitZone&&(this._hitZone.setVisible(!0),this._hitZone.setInteractive({useHandCursor:!0})))}hide(){this.active=!1,this.rolling=!1,this.isHolding=!1,this.chargeLevel=0,this._phase="idle",this._dice=[],this._rings=[],this._dust=[],this._sparks=[],this._resultData=null,this._onHandoff=null,this._orbPop=0,this._isDouble=!1,this._dimAlpha=0,this._hitZone&&this._hitZone.setVisible(!1),this._boardDimRect&&this._boardDimRect.setAlpha(0).setVisible(!1),this._ctx&&this._ctx.clearRect(0,0,this._cw,this._ch)}_onPressDown(){if(!this.active||this.rolling||this.isHolding)return;let e=document.activeElement?.tagName;e==="INPUT"||e==="TEXTAREA"||(this.isHolding=!0,this.chargeLevel=.08,this.chargeDir=1,this._phase="charging")}_onPressUp(){if(!this.isHolding||!this.active||this.rolling)return;if(this.isHolding=!1,this.active=!1,this.rolling=!0,this._hitZone&&this._hitZone.setVisible(!1),this.onRoll){this._phase="idle",this.onRoll();return}let e=Math.max(.2,Math.min(1,this.chargeLevel||.5));this._launchDiceFromTopRight(e,null,null),typeof this.scene._onPowerDiceRollRequested=="function"&&this.scene._onPowerDiceRollRequested()}_launchDiceFromTopRight(e,t=null,s=null){let o=this._cw,n=this._ch,i=t||1+Math.floor(Math.random()*6),h=s||1+Math.floor(Math.random()*6),m=this.themeConfig||Pe,p=Math.max(.7,Math.min(1.2,Math.min(o/1128,n/636))),f=Math.max(.18,Math.min(.82,Number(m.land_x??.508))),L=Math.max(.22,Math.min(.78,Number(m.land_y??.435))),I=o*f,$=n*L,P=Number.isFinite(Number(m.die1_dx))?Number(m.die1_dx):-36,F=Number.isFinite(Number(m.die1_dy))?Number(m.die1_dy):-18,T=Number.isFinite(Number(m.die2_dx))?Number(m.die2_dx):36,M=Number.isFinite(Number(m.die2_dy))?Number(m.die2_dy):18,G=.86+e*.16,H=Fe.find(b=>b.id===m.throw_dir)||Fe[0],c=H.id==="top_left"||H.id==="bottom_left",V=[{val:i,delay:0,startX:o*H.s1[0],startY:n*H.s1[1],endX:this.singleDie?I:I+P*p,endY:this.singleDie?$:$+F*p,isoRx:.92,isoRy:.34,isoRz:-.22,spinDir:c?1:-1},{val:h,delay:.085,startX:o*H.s2[0],startY:n*H.s2[1],endX:I+T*p,endY:$+M*p,isoRx:.9,isoRy:.26,isoRz:-.16,spinDir:c?-1:1}],A=2+Math.round(e*2);this._dice=(this.singleDie?V.slice(0,1):V).map(b=>{let B=bt[b.val]||bt[1];return{...b,t:0,dur:G,peakZ:Math.min(155,n*.22)+e*45,faceRx:B.rx,faceRy:B.ry,spinStartX:b.spinDir*A*Math.PI*2,spinStartY:-b.spinDir*A*Math.PI*2,spinStartZ:b.spinDir*Math.PI*2,curSpinX:0,curSpinY:0,curSpinZ:0,bounced1:!1,bounced2:!1,x:b.startX,y:b.startY,z:85,scaleSquash:1}}),this._diceAlpha=1,this._phase="flying",this._phaseTimer=0}_lockDiceTargetFaces(e,t){let s=[e,t];this._dice.forEach((o,n)=>{let i=s[n]||1,h=bt[i]||bt[1];o.val=i,o.faceRx=h.rx,o.faceRy=h.ry})}playResultAnimation(e,t){if(this._destroyed){t&&t();return}let s,o,n;this.singleDie?(n=Math.min(6,Math.max(1,Number(e)||1)),s=n,o=null):typeof e=="object"&&e!==null?(s=Number(e.dice1)||1,o=Number(e.dice2)||1,n=Number(e.dice)||s+o):(n=Math.max(2,Math.min(12,Number(e)||2)),s=Math.min(6,Math.max(1,Math.floor(n/2))),o=Math.min(6,Math.max(1,n-s))),this._resultData={d1:s,d2:o,total:n},this._onHandoff=t||null,this._isDouble=!this.singleDie&&s===o,this._orbPop=0,this._phase!=="flying"||this._dice.length!==(this.singleDie?1:2)?(this.rolling=!0,this.active=!1,this._hitZone&&this._hitZone.setVisible(!1),this._launchDiceFromTopRight(.6,s,o)):this._lockDiceTargetFaces(s,o)}_spawnGroundImpact(e,t,s){if(this._rings.push({x:e,y:t,r:s?14:10,maxR:s?68:42,life:1,lw:s?3.5:2.2,color:s?"rgba(255, 250, 220,":"rgba(255, 235, 190,"}),s){this._rings.push({x:e,y:t,r:8,maxR:46,life:.92,lw:2.6,color:"rgba(255, 150, 120,"});try{this.scene?.cameras?.main?.shake(110,.0034)}catch{}}let o=s?9:5;for(let i=0;i<o;i++){let h=i%2===0?-1:1,m=.2+Math.random()*.9;this._dust.push({x:e+h*(6+Math.random()*10),y:t+(Math.random()-.5)*6,vx:h*(32+Math.random()*58)*m-(s?18:6),vy:-(8+Math.random()*22),r:s?7+Math.random()*7:4.5+Math.random()*4.5,grow:s?18:10,life:1,decay:s?1.85:2.3})}let n=s?16:8;for(let i=0;i<n;i++){let h=Math.PI*2*i/n+(Math.random()-.5)*.45,m=s?75+Math.random()*95:35+Math.random()*48;this._sparks.push({x:e,y:t,vx:Math.cos(h)*m-(s?26:10),vy:Math.sin(h)*m*.5-(s?44:20),life:1,r:s?2.6+Math.random()*2.4:1.8+Math.random()*1.4,color:i%3===0?"#ff9b70":"#fff08a"})}}_update(e,t){if(this._destroyed||!this._ctx)return;let s=Math.min(.05,(t||16)/1e3),o=this._ctx,n=this._cw,i=this._ch;if(o.clearRect(0,0,n,i),this._phase==="idle")return;let h=!this.singleDie&&(this._phase==="ready"||this._phase==="charging")?.44:0;if(this._dimAlpha+=(h-this._dimAlpha)*Math.min(1,s*8),this._boardDimRect&&(this._dimAlpha>.005?this._boardDimRect.setVisible(!0).setAlpha(this._dimAlpha):this._boardDimRect.setVisible(!1).setAlpha(0)),this._phase==="charging"&&(this.chargeLevel+=this.chargeDir*s*this.chargeSpeed,this.chargeLevel>=1&&(this.chargeLevel=1,this.chargeDir=-1),this.chargeLevel<=.06&&(this.chargeLevel=.06,this.chargeDir=1)),this._phase==="ready"||this._phase==="charging"){this._btnAlpha=Math.min(1,this._btnAlpha+s*5);let m=this._phase==="charging"?0:1;this._pushAnim+=(m-this._pushAnim)*Math.min(1,s*18),o.save(),o.globalAlpha=this._btnAlpha,this._drawArcadeButtonAndArc(o,n*.5,i*.5),o.restore();return}if(this._phase==="flying"||this._phase==="settled"||this._phase==="fadeout"){let m=!0;for(let p of this._dice){if(p.delay>0){p.delay-=s,m=!1;continue}p.t<p.dur&&(p.t=Math.min(p.dur,p.t+s),m=!1);let f=p.t/p.dur,L=1-Math.pow(1-f,2.35);p.x=p.startX+(p.endX-p.startX)*L,p.y=p.startY+(p.endY-p.startY)*L;let I=Math.max(.65,Math.min(1.6,Number(this.themeConfig?.dice_scale??1))),$=Math.max(17,Math.min(23,Math.round(Math.min(n,i)*.034)))*I,P=p.y+$*1.24;if(f<.56){let M=f/.56;p.z=(1-M)*85+Math.sin(M*Math.PI)*p.peakZ}else if(f<.81){p.bounced1||(p.bounced1=!0,p.scaleSquash=.78,this._spawnGroundImpact(p.x,P,!0));let M=(f-.56)/.25;p.z=Math.sin(M*Math.PI)*(p.peakZ*.36)}else{p.bounced2||(p.bounced2=!0,p.scaleSquash=.89,this._spawnGroundImpact(p.x,P,!1));let M=(f-.81)/.19;p.z=Math.sin(M*Math.PI)*(p.peakZ*.13)}p.scaleSquash+=(1-p.scaleSquash)*Math.min(1,s*14);let T=1-(1-Math.pow(1-f,2.9));p.curSpinX=p.spinStartX*T,p.curSpinY=p.spinStartY*T,p.curSpinZ=p.spinStartZ*T}if(this._phase==="flying"&&m&&this._resultData)this._phase="settled",this._phaseTimer=this.singleDie?.48:2.25,this._orbPop=0,this._isDouble&&this._dice.forEach(p=>this._spawnGroundImpact(p.x,p.y+20,!0));else if(this._phase==="settled")this._orbPop=Math.min(1,this._orbPop+s*3.4),this._phaseTimer-=s,this._phaseTimer<=0&&(this._phase="fadeout",this._phaseTimer=.3);else if(this._phase==="fadeout"&&(this._phaseTimer-=s,this._diceAlpha=Math.max(0,this._phaseTimer/.3),this._phaseTimer<=0)){let p=this._onHandoff;this.hide(),p&&p();return}o.save(),o.globalAlpha=this._diceAlpha,this._renderDiceScene(o,s),o.restore()}}destroy(){if(this._destroyed)return;this._destroyed=!0,this.active=!1,this.rolling=!1,this.isHolding=!1;let e=this.scene;if(e?.events&&(e.events.off("update",this._update,this),e.events.off("shutdown",this.destroy,this),e.events.off("destroy",this.destroy,this)),e?.socket&&this._onDiceCfgSocket&&(e.socket.off("dice:config_updated",this._onDiceCfgSocket),this._onDiceCfgSocket=null),e?.input?.keyboard&&(this._kbDown&&e.input.keyboard.off("keydown-SPACE",this._kbDown),this._kbUp&&e.input.keyboard.off("keyup-SPACE",this._kbUp)),this._hitZone){try{this._hitZone.destroy()}catch{}this._hitZone=null}if(this._boardDimRect){try{this._boardDimRect.destroy()}catch{}this._boardDimRect=null}if(this._resizeObs){try{this._resizeObs.disconnect()}catch{}this._resizeObs=null}if(this._syncCanvasSize&&window.removeEventListener("resize",this._syncCanvasSize),this._canvas){try{this._canvas.remove()}catch{}this._canvas=null,this._ctx=null}}};Object.assign(vt.prototype,ln);var dn=cn(vt);function hn(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,showToast:n,api:i,openModal:h,closeModal:m,setTabHtml:p}=a,f=(...H)=>a.studioSubTabsHtml(...H),L=(...H)=>a.stopSpritePreview(...H),I="all";function $(H){let c=Number(H||0);return c?c>=1024*1024?`${(c/(1024*1024)).toFixed(2)} MB`:`${Math.round(c/1024)} KB`:"\u2014"}async function P(){let c=(await i("/assets/audio")).tracks||[],V=I==="all"?c:c.filter(S=>S.category===I),A=c.filter(S=>S.category==="bgm").length,b=c.filter(S=>S.category==="shared").length,B=c.filter(S=>S.category==="board").length,y=c.filter(S=>S.is_custom).length,u={bgm:"NH\u1EA0C N\u1EC0N (BGM)",shared:"GIAO DI\u1EC6N",board:"TRONG TR\u1EACN"};p(`
    ${f()}
    <div class="panel hud-box" style="margin-top:12px">
      <div class="panel-head" style="flex-wrap:wrap;gap:10px">
        <h3>[ QU\u1EA2N L\xDD FILE \xC2M THANH &amp; NH\u1EA0C N\u1EC0N GAME ]</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn ${I==="all"?"btn-primary":"btn-ghost"} btn-sm" data-audio-cat="all">T\u1EA5t c\u1EA3 (${c.length})</button>
          <button class="btn ${I==="bgm"?"btn-primary":"btn-ghost"} btn-sm" data-audio-cat="bgm">Nh\u1EA1c n\u1EC1n (${A})</button>
          <button class="btn ${I==="shared"?"btn-primary":"btn-ghost"} btn-sm" data-audio-cat="shared">Giao di\u1EC7n (${b})</button>
          <button class="btn ${I==="board"?"btn-primary":"btn-ghost"} btn-sm" data-audio-cat="board">Trong tr\u1EADn (${B})</button>
          <span class="badge ${y>0?"badge-ok":"badge-warn"}">\u0110\xC3 T\xD9Y CH\u1EC8NH: ${y}/${c.length}</span>
        </div>
      </div>
      <p class="muted" style="font-size:12px;margin:0 0 14px">
        &gt; T\u1EA3i file <code>.mp3</code> / <code>.wav</code> / <code>.ogg</code> / <code>.m4a</code> (\u2264 12MB) \u0111\u1EC3 thay th\u1EBF tr\u1EF1c ti\u1EBFp nh\u1EA1c n\u1EC1n ho\u1EB7c hi\u1EC7u \u1EE9ng \xE2m thanh trong game. C\xF3 th\u1EC3 ch\u1EC9nh \xE2m l\u01B0\u1EE3ng m\u1EB7c \u0111\u1ECBnh, t\u1EAFt ri\xEAng t\u1EEBng \xE2m thanh v\xE0 kh\xF4i ph\u1EE5c b\u1EA3n g\u1ED1c b\u1EA5t c\u1EE9 l\xFAc n\xE0o.
      </p>

      <div class="audio-studio-grid">
        ${V.map(S=>{let g=Math.round((S.volume??1)*100),l=`/${S.active_url}?v=${S.version||1}`;return`
            <div class="audio-track-card ${S.is_custom?"selected":""}" data-track-card="${t(S.id)}">
              <div class="audio-card-head">
                <div>
                  <div class="audio-card-title">${t(S.label)}</div>
                  <div class="muted" style="font-size:11px">
                    <code class="cyan-val">${t(S.id)}</code> \u2022 ${u[S.category]||S.category} \u2022 ${$(S.file_size)}
                  </div>
                </div>
                <span class="badge ${S.is_custom?"badge-ok":"badge-warn"}">
                  ${S.is_custom?"T\xD9Y CH\u1EC8NH":"M\u1EB6C \u0110\u1ECANH"}
                </span>
              </div>

              <div class="muted" style="font-size:11.5px;line-height:1.4">${t(S.desc)}</div>
              ${S.custom_name?`<div style="font-size:11px"><span class="muted">File \u0111ang d\xF9ng:</span> <span class="ok-txt">${t(S.custom_name)}</span></div>`:""}

              <audio class="audio-preview-player" controls preload="none" src="${t(l)}"></audio>

              <div class="audio-controls-row">
                <label class="audio-vol-wrap">
                  <span class="muted" style="font-size:11px">\xC2m l\u01B0\u1EE3ng: <b class="cyan-val audio-vol-val">${g}%</b></span>
                  <input type="range" class="audio-vol-slider" min="0" max="100" value="${g}" />
                </label>
                <label class="audio-enable-wrap">
                  <input type="checkbox" class="audio-enable-chk" ${S.enabled?"checked":""} />
                  <span>B\u1EADt</span>
                </label>
                <button type="button" class="btn btn-primary btn-sm audio-save-cfg-btn">L\u01AFU</button>
              </div>

              <div class="audio-upload-row">
                <input type="file" class="audio-file-input" accept="audio/*,.mp3,.wav,.ogg,.m4a" />
                <button type="button" class="btn btn-ghost btn-sm audio-upload-btn">T\u1EA2I L\xCAN &amp; \xC1P D\u1EE4NG</button>
                ${S.is_custom?'<button type="button" class="btn btn-danger btn-sm audio-reset-btn">KH\xD4I PH\u1EE4C G\u1ED0C</button>':""}
              </div>
            </div>
          `}).join("")}
      </div>
    </div>
  `),document.querySelectorAll("[data-audio-cat]").forEach(S=>{S.addEventListener("click",()=>{I=S.dataset.audioCat||"all",P()})}),document.querySelectorAll("[data-track-card]").forEach(S=>{let g=S.dataset.trackCard,l=S.querySelector(".audio-vol-slider"),d=S.querySelector(".audio-vol-val"),r=S.querySelector(".audio-enable-chk"),v=S.querySelector(".audio-preview-player"),x=S.querySelector(".audio-file-input");v&&l&&(v.volume=Number(l.value)/100,l.addEventListener("input",()=>{d&&(d.textContent=`${l.value}%`),v.volume=Number(l.value)/100})),S.querySelector(".audio-save-cfg-btn")?.addEventListener("click",async()=>{try{let k=await i(`/assets/audio/${encodeURIComponent(g)}`,{method:"POST",body:JSON.stringify({volume:Number(l?.value||100)/100,enabled:!!r?.checked})});n(k.message||"\u0110\xE3 l\u01B0u c\u1EA5u h\xECnh \xE2m thanh!")}catch(k){n(k.message||"L\u1ED7i l\u01B0u c\u1EA5u h\xECnh \xE2m thanh","error")}}),S.querySelector(".audio-upload-btn")?.addEventListener("click",async()=>{let k=x?.files?.[0];if(!k){n("Vui l\xF2ng ch\u1ECDn file \xE2m thanh (.mp3, .wav, .ogg, .m4a) tr\u01B0\u1EDBc!","error");return}if(k.size>12*1024*1024){n("File \xE2m thanh v\u01B0\u1EE3t qu\xE1 gi\u1EDBi h\u1EA1n 12MB!","error");return}try{let w=await new Promise((q,K)=>{let X=new FileReader;X.onload=()=>q(X.result),X.onerror=()=>K(new Error("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file")),X.readAsDataURL(k)}),E=await i(`/assets/audio/${encodeURIComponent(g)}`,{method:"POST",body:JSON.stringify({data_url:w,file_name:k.name,volume:Number(l?.value||100)/100,enabled:!!r?.checked})});n(E.message||"\u0110\xE3 thay file \xE2m thanh th\xE0nh c\xF4ng!"),P()}catch(w){n(w.message||"L\u1ED7i t\u1EA3i file \xE2m thanh","error")}}),S.querySelector(".audio-reset-btn")?.addEventListener("click",async()=>{if(confirm("Kh\xF4i ph\u1EE5c \xE2m thanh n\xE0y v\u1EC1 b\u1EA3n g\u1ED1c m\u1EB7c \u0111\u1ECBnh?"))try{let k=await i(`/assets/audio/${encodeURIComponent(g)}`,{method:"DELETE"});n(k.message||"\u0110\xE3 kh\xF4i ph\u1EE5c \xE2m thanh g\u1ED1c!"),P()}catch(k){n(k.message||"L\u1ED7i kh\xF4i ph\u1EE5c \xE2m thanh","error")}})})}let F="board";async function T(){L();let[H,c,V]=await Promise.all([i("/weather"),i("/assets/lobby").catch(()=>null),i("/assets/maps").catch(()=>null)]),A=H.mode||"snow",b=Number(H.density||46),B=(c?.presets||[]).find(N=>N.id===c?.active_lobby_id)||c?.presets?.[0]||null,y=B?.version?`?v=${B.version}`:"",u=B?.day_url?`${B.day_url}${y}`:"/assets/ui/lobby/background_light.png",S=B?.night_url?`${B.night_url}${y}`:"/assets/ui/lobby/background_dark.png",g=(V?.maps||[]).find(N=>N.id===V?.active_map_id)||V?.maps?.[0]||null,l=g?.version?`?v=${g.version}`:"",d=g?.image_url?`${g.image_url}${l}`:"/assets/ui/backgrounds/bg_00.png",r=g?.name||"B\xE0n C\u1EDD",v=A,x=b,k=pt.filter(N=>N.group==="basic"),w=pt.filter(N=>N.group==="event"),E=N=>pt.find(oe=>oe.id===N)?.label||N,q=[{id:"board",label:`${r}`,url:d},{id:"day",label:"S\u1EA3nh Ng\xE0y (\u0110ang d\xF9ng)",url:u},{id:"night",label:"S\u1EA3nh \u0110\xEAm (\u0110ang d\xF9ng)",url:S}],K=N=>`
    <button type="button" class="btn ${v===N.id?"btn-primary":"btn-ghost"}" data-sw-mode="${N.id}" style="text-align:left;padding:8px 11px;display:flex;flex-direction:column;gap:2px;">
      <span style="font-weight:700;font-size:12px;">${N.label}</span>
      <span style="font-size:10.5px;opacity:0.78;font-weight:400;line-height:1.3;">${N.desc}</span>
    </button>
  `;p(`
    ${f()}

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:10px">
        <h3>[ HI\u1EC6U \u1EE8NG TH\u1EDCI TI\u1EBET &amp; S\u1EF0 KI\u1EC6N L\u1EDAN VI\u1EC6T NAM \u2014 LIVE PREVIEW ]</h3>
        <span class="muted">\u0111\u1ED3ng b\u1ED9 t\u1EF1 \u0111\u1ED9ng m\u1ECDi Scene cho t\u1EA5t c\u1EA3 ng\u01B0\u1EDDi ch\u01A1i (MySQL weather_settings)</span>
      </div>

      <div style="display:grid;grid-template-columns:minmax(300px, 370px) 1fr;gap:18px;align-items:start;">
        <!-- C\u1ED9t tr\xE1i: \u0110i\u1EC1u khi\u1EC3n -->
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="max-height:420px;overflow-y:auto;padding-right:4px;display:flex;flex-direction:column;gap:10px;" id="studioWeatherModeList">
            <div style="font-size:11px;font-weight:700;color:var(--cyan);letter-spacing:0.5px;">I. TH\u1EDCI TI\u1EBET C\u01A0 B\u1EA2N</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${k.map(K).join("")}
            </div>
            <div style="font-size:11px;font-weight:700;color:#f5c542;letter-spacing:0.5px;margin-top:4px;">II. S\u1EF0 KI\u1EC6N L\u1EDAN TRONG N\u0102M C\u1EE6A VI\u1EC6T NAM</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${w.map(K).join("")}
            </div>
          </div>

          <div class="hud-box" style="padding:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
              <span class="muted">M\u1EACT \u0110\u1ED8 H\u1EA0T HI\u1EC6U \u1EE8NG</span>
              <b id="swDensityVal" class="cyan-val">${x}</b>
            </div>
            <input id="swDensityRange" type="range" min="20" max="115" value="${x}" style="width:100%;accent-color:var(--cyan)" />
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);margin-top:4px;">
              <span>Nh\u1EB9 (20)</span><span>T\u1ED1i \u01B0u FPS (46)</span><span>D\xE0y (115)</span>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="swSaveBtn" class="btn btn-primary" style="flex:1">L\u01AFU &amp; \xC1P D\u1EE4NG TO\xC0N GAME</button>
          </div>
          <div id="swStatusHint" style="font-size:11.5px;color:var(--green);">
            \u2713 \u0110ang \u0111\u1ED3ng b\u1ED9 tr\xEAn Server: ${t(E(A))} \u2022 m\u1EADt \u0111\u1ED9 ${b}
          </div>
        </div>

        <!-- C\u1ED9t ph\u1EA3i: B\u1EA3n Xem Tr\u01B0\u1EDBc Tr\u1EF1c Ti\u1EBFp -->
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <span style="font-size:12px;font-weight:700;color:var(--cyan)">[ LIVE PREVIEW ENGINE \u2014 30 FPS ]</span>
            <div style="display:flex;gap:6px;" id="swBgSwitcher">
              ${q.map(N=>`
                <button type="button" class="btn ${F===N.id?"btn-primary":"btn-ghost"} btn-sm" data-sw-bg="${N.id}">
                  ${N.label}
                </button>
              `).join("")}
            </div>
          </div>

          <div id="swPreviewStage" style="position:relative;width:100%;aspect-ratio:16/9;border-radius:10px;overflow:hidden;border:1px solid #1e3a52;background:#09131f url('${(q.find(N=>N.id===F)||q[0]).url}') center/cover no-repeat;box-shadow:0 8px 28px rgba(0,0,0,0.45);">
            <canvas id="swPreviewCanvas" style="position:absolute;inset:0;width:100%;height:100%;display:block;"></canvas>
            <div id="swPreviewHud" style="position:absolute;left:10px;bottom:10px;background:rgba(6,12,20,0.78);border:1px solid rgba(56,189,248,0.35);padding:5px 11px;border-radius:6px;font-size:11px;color:#dff8ff;">
              Hi\u1EC7u \u1EE9ng: <b>${t(E(v))}</b> \u2022 M\u1EADt \u0111\u1ED9: <b>${x}</b>
            </div>
          </div>
        </div>
      </div>
    </div>
  `);let X=e("swPreviewCanvas"),te=e("swPreviewStage"),le=e("swPreviewHud"),D=e("swStatusHint");a.state.weatherPreviewEngine=Ot(X,{initialMode:v,initialDensity:x}),(()=>{if(!te||!a.state.weatherPreviewEngine)return;let N=te.getBoundingClientRect();a.state.weatherPreviewEngine.resize(N.width||720,N.height||405)})(),a.state.weatherPreviewEngine.applyConfig({mode:v,density:x},!0);let O=()=>{if(le&&(le.innerHTML=`Hi\u1EC7u \u1EE9ng: <b>${t(E(v))}</b> \u2022 M\u1EADt \u0111\u1ED9: <b>${x}</b>`),D){let N=v!==A||x!==b;D.style.color=N?"#f5c542":"var(--green)",D.textContent=N?"\u25CF \u0110ang xem tr\u01B0\u1EDBc thay \u0111\u1ED5i \u2014 b\u1EA5m 'L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME' \u0111\u1EC3 ph\xE1t t\u1EDBi ng\u01B0\u1EDDi ch\u01A1i.":`\u2713 \u0110ang \u0111\u1ED3ng b\u1ED9 tr\xEAn Server: ${E(A)} \u2022 m\u1EADt \u0111\u1ED9 ${b}`}};document.querySelectorAll("[data-sw-mode]").forEach(N=>{N.addEventListener("click",()=>{v=N.dataset.swMode,document.querySelectorAll("[data-sw-mode]").forEach(oe=>{oe.classList.toggle("btn-primary",oe.dataset.swMode===v),oe.classList.toggle("btn-ghost",oe.dataset.swMode!==v)}),a.state.weatherPreviewEngine?.applyConfig({mode:v,density:x},!0),O()})}),e("swDensityRange")?.addEventListener("input",N=>{x=Number(N.target.value),e("swDensityVal")&&(e("swDensityVal").textContent=x),a.state.weatherPreviewEngine?.applyConfig({mode:v,density:x},!1),O()}),document.querySelectorAll("[data-sw-bg]").forEach(N=>{N.addEventListener("click",()=>{F=N.dataset.swBg;let oe=q.find(J=>J.id===F)||q[0];te&&(te.style.backgroundImage=`url('${oe.url}')`),document.querySelectorAll("[data-sw-bg]").forEach(J=>{J.classList.toggle("btn-primary",J.dataset.swBg===F),J.classList.toggle("btn-ghost",J.dataset.swBg!==F)})})}),e("swSaveBtn")?.addEventListener("click",async()=>{let N=e("swSaveBtn");N.disabled=!0,N.textContent="\u0110ANG L\u01AFU...";try{let oe=await i("/weather",{method:"PUT",body:JSON.stringify({mode:v,density:x})});oe.success?(n(`\u0110\xE3 \xE1p d\u1EE5ng hi\u1EC7u \u1EE9ng to\xE0n game: ${E(oe.mode)} (m\u1EADt \u0111\u1ED9 ${oe.density})`),T()):(n(oe.message||"L\u1ED7i l\u01B0u hi\u1EC7u \u1EE9ng th\u1EDDi ti\u1EBFt","error"),N.disabled=!1,N.textContent="L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME")}catch(oe){n(oe.message||"L\u1ED7i l\u01B0u hi\u1EC7u \u1EE9ng th\u1EDDi ti\u1EBFt","error"),N.disabled=!1,N.textContent="L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME"}})}let M="style";async function G(H=null){L(),(H==="style"||H==="placement")&&(M=H);let[c,V]=await Promise.all([i("/dice-config").catch(()=>null),i("/assets/maps").catch(()=>null)]),A={...Pe,...c?.success?c:{}},b={...A},B=(V?.maps||[]).find(D=>D.id===V?.active_map_id)||V?.maps?.[0]||null,y=B?.version?`?v=${B.version}`:"",u=B?.image_url?`${B.image_url}${y}`:"/assets/ui/backgrounds/bg_00.png",S=[...Object.entries(Ee).map(([D,_])=>({id:D,label:_.label,swatch:`linear-gradient(135deg,${_.bodyLight},${_.bodyMid},${_.bodyDark})`})),{id:"custom",label:"T\u1EF1 ch\u1ECDn m\xE0u",swatch:`linear-gradient(135deg,${b.dice_custom_light},${b.dice_custom_mid},${b.dice_custom_dark})`}],g=D=>String(b.btn_color_top).toLowerCase()===D.top.toLowerCase()&&String(b.btn_color_mid).toLowerCase()===D.mid.toLowerCase()&&String(b.btn_color_bot).toLowerCase()===D.bot.toLowerCase(),l=D=>String(b.arc_color_start).toLowerCase()===D.start.toLowerCase()&&String(b.arc_color_mid).toLowerCase()===D.mid.toLowerCase()&&String(b.arc_color_end).toLowerCase()===D.end.toLowerCase();p(`
    ${f()}

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:10px;align-items:center;">
        <h3>[ STUDIO X\xDAC X\u1EAEC 3D &amp; N\xDAT TUNG \u2014 LIVE INTERACTIVE PREVIEW ]</h3>
        <span class="muted">l\u01B0u MySQL dice_settings \u2022 \u0111\u1ED3ng b\u1ED9 real-time t\u1EDBi m\u1ECDi b\xE0n \u0111\u1EA5u \u0111ang ch\u01A1i</span>
      </div>

      <div style="display:grid;grid-template-columns:minmax(330px, 405px) 1fr;gap:18px;align-items:start;">
        <!-- C\u1ED9t tr\xE1i: 2 nh\xF3m vai tr\xF2 t\xE1ch b\u1EA1ch (Phong c\xE1ch 3D / V\u1ECB tr\xED & H\u01B0\u1EDBng tung) -->
        <div style="display:flex;flex-direction:column;gap:12px;">

          <!-- Thanh ch\u1ECDn nh\xF3m ch\u1EC9nh s\u1EEDa \u0111\u1ED3ng b\u1ED9 tr\u1EF1c ti\u1EBFp v\u1EDBi ch\u1EBF \u0111\u1ED9 Preview b\xEAn ph\u1EA3i -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:5px;border-radius:8px;background:rgba(6,16,30,0.75);border:1px solid rgba(56,189,248,0.22);">
            <button type="button" id="diceTabStyleBtn" class="btn ${M==="style"?"btn-primary":"btn-ghost"} btn-sm" style="padding:8px 10px;font-size:11.5px;font-weight:700;">
              1. PHONG C\xC1CH 3D
            </button>
            <button type="button" id="diceTabPlaceBtn" class="btn ${M==="placement"?"btn-primary":"btn-ghost"} btn-sm" style="padding:8px 10px;font-size:11.5px;font-weight:700;">
              2. V\u1ECA TR\xCD &amp; H\u01AF\u1EDANG TUNG
            </button>
          </div>

          <!-- NH\xD3M 1: PHONG C\xC1CH X\xDAC X\u1EAEC, N\xDAT TUNG & THANH L\u1EF0C -->
          <div id="dicePaneStyle" style="display:${M==="style"?"flex":"none"};flex-direction:column;gap:11px;">

            <!-- I. SKIN X\xDAC X\u1EAEC 3D -->
            <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:9px;">
              <div style="font-size:11.5px;font-weight:700;color:var(--cyan);">I. M\xC0U S\u1EAEC / SKIN C\u1EE4C X\xDAC X\u1EAEC 3D</div>
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;" id="diceSkinGrid">
                ${S.map(D=>`
                  <button type="button" class="btn ${b.dice_skin===D.id?"btn-primary":"btn-ghost"} btn-sm" data-dice-skin="${D.id}" style="display:flex;align-items:center;gap:7px;justify-content:flex-start;padding:7px 9px;">
                    <span ${D.id==="custom"?'id="diceCustomSwatch"':""} style="width:16px;height:16px;border-radius:4px;background:${D.swatch};border:1px solid rgba(255,255,255,0.45);flex-shrink:0;"></span>
                    <span>${t(D.label)}</span>
                  </button>
                `).join("")}
              </div>

              <div id="diceCustomColors" style="display:${b.dice_skin==="custom"?"grid":"none"};grid-template-columns:repeat(4,1fr);gap:6px;padding-top:6px;border-top:1px dashed rgba(56,189,248,0.25);">
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">S\xE1ng
                  <input type="color" id="dcLight" value="${b.dice_custom_light}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Gi\u1EEFa
                  <input type="color" id="dcMid" value="${b.dice_custom_mid}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">T\u1ED1i
                  <input type="color" id="dcDark" value="${b.dice_custom_dark}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Ch\u1EA5m
                  <input type="color" id="dcPip" value="${b.dice_custom_pip}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
              </div>
            </div>

            <!-- II. GRADIENT N\xDAT B\u1EA4M 3D -->
            <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:11.5px;font-weight:700;color:#f5c542;">II. M\xC0U GRADIENT N\xDAT B\u1EA4M TUNG 3D</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;">
                ${gt.map(D=>`
                  <button type="button" class="btn ${g(D)?"btn-primary":"btn-ghost"} btn-sm" data-btn-preset="${D.id}" style="display:inline-flex;align-items:center;gap:5px;padding:5px 8px;font-size:11px;">
                    <span style="width:12px;height:12px;border-radius:50%;background:linear-gradient(180deg,${D.top},${D.mid},${D.bot});border:1px solid rgba(255,255,255,0.5);"></span>
                    ${t(D.label)}
                  </button>
                `).join("")}
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">\u0110\u1EC9nh s\xE1ng
                  <input type="color" id="btnColTop" value="${b.btn_color_top}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Th\xE2n gi\u1EEFa
                  <input type="color" id="btnColMid" value="${b.btn_color_mid}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">\u0110\xE1y tr\u1EE5
                  <input type="color" id="btnColBot" value="${b.btn_color_bot}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
              </div>
            </div>

            <!-- III. GRADIENT THANH T\u1EE4 L\u1EF0C -->
            <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:11.5px;font-weight:700;color:#34d399;">III. M\xC0U GRADIENT THANH T\u1EE4 L\u1EF0C C\xC1NH CUNG</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;">
                ${ft.map(D=>`
                  <button type="button" class="btn ${l(D)?"btn-primary":"btn-ghost"} btn-sm" data-arc-preset="${D.id}" style="display:inline-flex;align-items:center;gap:5px;padding:5px 8px;font-size:11px;">
                    <span style="width:22px;height:8px;border-radius:99px;background:linear-gradient(90deg,${D.start},${D.mid},${D.end});"></span>
                    ${t(D.label)}
                  </button>
                `).join("")}
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">L\u1EF1c th\u1EA5p
                  <input type="color" id="arcColStart" value="${b.arc_color_start}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">L\u1EF1c gi\u1EEFa
                  <input type="color" id="arcColMid" value="${b.arc_color_mid}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
                <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">L\u1EF1c m\u1EA1nh
                  <input type="color" id="arcColEnd" value="${b.arc_color_end}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
                </label>
              </div>
            </div>
          </div>

          <!-- NH\xD3M 2: H\u01AF\u1EDANG TUNG, \u0110I\u1EC2M R\u01A0I, K\xCDCH TH\u01AF\u1EDAC & T\u1ECCA \u0110\u1ED8 V1/V2 -->
          <div id="dicePanePlacement" style="display:${M==="placement"?"flex":"none"};flex-direction:column;gap:11px;">

            <!-- IV-A. H\u01AF\u1EDANG BAY V\xC0O B\xC0N -->
            <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:11.5px;font-weight:700;color:#38bdf8;">I. H\u01AF\u1EDANG TUNG X\xDAC X\u1EAEC V\xC0O B\xC0N C\u1EDC</div>
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">
                ${Fe.map(D=>`
                  <button type="button" class="btn ${b.throw_dir===D.id?"btn-primary":"btn-ghost"} btn-sm" data-throw-dir="${D.id}" style="font-size:11px;padding:7px 9px;text-align:left;">
                    ${t(D.label)}
                  </button>
                `).join("")}
              </div>
            </div>

            <!-- IV-B. \u0110I\u1EC2M R\u01A0I, K\xCDCH TH\u01AF\u1EDAC & KHO\u1EA2NG C\xC1CH -->
            <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:11.5px;font-weight:700;color:#f5c542;">II. \u0110I\u1EC2M R\u01A0I, K\xCDCH TH\u01AF\u1EDAC &amp; KHO\u1EA2NG C\xC1CH</div>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>V\u1ECB tr\xED r\u01A1i ngang (X)</span><b id="diceLandXVal" class="cyan-val">${(b.land_x*100).toFixed(1)}%</b></span>
                <input type="range" id="diceLandXRange" min="18" max="82" step="0.5" value="${(b.land_x*100).toFixed(1)}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>V\u1ECB tr\xED r\u01A1i d\u1ECDc (Y)</span><b id="diceLandYVal" class="cyan-val">${(b.land_y*100).toFixed(1)}%</b></span>
                <input type="range" id="diceLandYRange" min="22" max="78" step="0.5" value="${(b.land_y*100).toFixed(1)}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>K\xEDch th\u01B0\u1EDBc x\xFAc x\u1EAFc</span><b id="diceScaleVal" class="cyan-val">${Math.round((b.dice_scale||1)*100)}%</b></span>
                <input type="range" id="diceScaleRange" min="65" max="160" step="5" value="${Math.round((b.dice_scale||1)*100)}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <div style="display:flex;gap:5px;">
                <button type="button" class="btn ${Math.abs((b.dice_scale||1)-.85)<.02?"btn-primary":"btn-ghost"} btn-sm" data-dice-scale="0.85" style="flex:1;padding:4px 6px;font-size:10.5px;">Nh\u1ECF (85%)</button>
                <button type="button" class="btn ${Math.abs((b.dice_scale||1)-1)<.02?"btn-primary":"btn-ghost"} btn-sm" data-dice-scale="1.0"  style="flex:1;padding:4px 6px;font-size:10.5px;">Chu\u1EA9n (100%)</button>
                <button type="button" class="btn ${Math.abs((b.dice_scale||1)-1.25)<.02?"btn-primary":"btn-ghost"} btn-sm" data-dice-scale="1.25" style="flex:1;padding:4px 6px;font-size:10.5px;">L\u1EDBn (125%)</button>
              </div>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>Kho\u1EA3ng c\xE1ch 2 vi\xEAn</span><b id="diceSpreadVal" class="cyan-val">${b.land_spread}px</b></span>
                <input type="range" id="diceSpreadRange" min="22" max="80" step="1" value="${b.land_spread}" style="width:100%;accent-color:var(--cyan)" />
              </label>
            </div>

            <!-- IV-C. T\u1ECCA \u0110\u1ED8 T\u1EEANG VI\xCAN V1 / V2 & C\u0102N NHANH -->
            <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:11.5px;font-weight:700;color:#34d399;">III. T\u1ECCA \u0110\u1ED8 R\u01A0I RI\xCANG T\u1EEANG VI\xCAN (V1 / V2)</div>
              <div style="font-size:11px;color:#cbd5e1;background:rgba(15,23,42,0.72);padding:7px 9px;border-radius:6px;border:1px solid rgba(56,189,248,0.18);">
                <span id="dicePerDieReadout">V1 (${b.die1_dx}, ${b.die1_dy}) \u2022 V2 (${b.die2_dx}, ${b.die2_dy})</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                <button type="button" id="diceSymBtn" class="btn btn-ghost btn-sm" style="padding:6px 8px;font-size:11px;">C\xE2n \u0111\u1ED1i V1\u2013V2</button>
                <button type="button" id="diceCenterBtn" class="btn btn-ghost btn-sm" style="padding:6px 8px;font-size:11px;">\u0110\u01B0a v\u1EC1 gi\u1EEFa b\xE0n</button>
              </div>
              <div class="muted" style="font-size:11px;line-height:1.45;">
                &gt; K\xE9o tr\u1EF1c ti\u1EBFp v\xF2ng <b style="color:#fde047;">V1</b> / <b style="color:#38bdf8;">V2</b> tr\xEAn b\u1EA3n \u0111\u1ED3 b\xEAn ph\u1EA3i \u0111\u1EC3 ch\u1EC9nh t\u1EEBng vi\xEAn, ho\u1EB7c k\xE9o t\xE2m <b style="color:#4ade80;">(+)</b> \u0111\u1EC3 d\u1EDDi c\u1EA3 c\u1EE5m. B\xF3ng <b>T\u1ED5ng \u0111i\u1EC3m</b> minh h\u1ECDa \u0111\xFAng v\u1ECB tr\xED hi\u1EC3n th\u1ECB trong tr\u1EADn.
              </div>
            </div>
          </div>

          <!-- Thanh l\u01B0u & kh\xF4i ph\u1EE5c lu\xF4n hi\u1EC3n th\u1ECB g\u1ECDn ph\xEDa d\u01B0\u1EDBi -->
          <div style="display:flex;gap:8px;">
            <button type="button" id="diceSaveBtn" class="btn btn-primary" style="flex:1;padding:10px 12px;">L\u01AFU &amp; \xC1P D\u1EE4NG TO\xC0N GAME</button>
            <button type="button" id="diceResetBtn" class="btn btn-ghost btn-sm" style="padding:10px 12px;">M\u1EB7c \u0111\u1ECBnh</button>
          </div>
          <div id="diceStatusHint" style="font-size:11.5px;color:var(--green);line-height:1.4;">
            \u2713 \u0110ang \u0111\u1ED3ng b\u1ED9 v\u1EDBi c\u1EA5u h\xECnh tr\u1EF1c ti\u1EBFp tr\xEAn Server (Skin: ${t(A.dice_skin)})
          </div>
        </div>

        <!-- C\u1ED9t ph\u1EA3i: Live Interactive 3D Preview -->
        <div style="position:sticky;top:12px;display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button type="button" id="dicePreviewModeStyleBtn" class="btn ${M==="style"?"btn-primary":"btn-ghost"} btn-sm" style="font-size:11px;padding:6px 10px;">
                Xem N\xFAt &amp; Phong C\xE1ch
              </button>
              <button type="button" id="dicePreviewModePlaceBtn" class="btn ${M==="placement"?"btn-primary":"btn-ghost"} btn-sm" style="font-size:11px;padding:6px 10px;">
                Ch\u1EC9nh V\u1ECB Tr\xED Tr\xEAn Map
              </button>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" id="diceTestNormalBtn" class="btn btn-secondary btn-sm">Tung Th\u1EED Th\u01B0\u1EDDng</button>
              <button type="button" id="diceTestDoubleBtn" class="btn btn-primary btn-sm">Tung Th\u1EED \u0110\xF4i 12</button>
            </div>
          </div>

          <div id="dicePreviewStage" style="position:relative;width:100%;aspect-ratio:16/9;border-radius:10px;overflow:hidden;border:1px solid #1e3a52;background:#09131f url('${u}') center/cover no-repeat;box-shadow:0 8px 28px rgba(0,0,0,0.45);">
            <canvas id="dicePreviewCanvas" style="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;"></canvas>
          </div>

          <div id="diceTelemetryBar" style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:8px;background:rgba(6,16,30,0.75);border:1px solid rgba(56,189,248,0.18);font-size:11.5px;color:#cbd5e1;"></div>
        </div>
      </div>
    </div>
  `);let d=e("dicePreviewCanvas"),r=e("dicePreviewStage"),v=e("diceStatusHint"),x=D=>D==="custom"?"T\u1EF1 ch\u1ECDn m\xE0u":Ee[D]?.label||D,k=D=>Fe.find(_=>_.id===D)?.label||D,w=()=>{e("dicePerDieReadout")&&(e("dicePerDieReadout").textContent=`V1 (${b.die1_dx}, ${b.die1_dy}) \u2022 V2 (${b.die2_dx}, ${b.die2_dy})`),e("diceCustomSwatch")&&(e("diceCustomSwatch").style.background=`linear-gradient(135deg,${b.dice_custom_light},${b.dice_custom_mid},${b.dice_custom_dark})`),e("diceTelemetryBar")&&(e("diceTelemetryBar").innerHTML=`
        <span>Skin: <b class="cyan-val">${t(x(b.dice_skin))}</b></span>
        <span>H\u01B0\u1EDBng: <b class="cyan-val">${t(k(b.throw_dir))}</b></span>
        <span>T\xE2m r\u01A1i: <b class="cyan-val">${(b.land_x*100).toFixed(1)}%, ${(b.land_y*100).toFixed(1)}%</b></span>
        <span>C\u1EE1: <b class="cyan-val">${Math.round((b.dice_scale||1)*100)}%</b></span>
        <span>V1(<b style="color:#fde047">${b.die1_dx},${b.die1_dy}</b>) \u2022 V2(<b style="color:#38bdf8">${b.die2_dx},${b.die2_dy}</b>)</span>
      `)},E=()=>{document.querySelectorAll("[data-dice-skin]").forEach(D=>{D.classList.toggle("btn-primary",D.dataset.diceSkin===b.dice_skin),D.classList.toggle("btn-ghost",D.dataset.diceSkin!==b.dice_skin)}),e("diceCustomColors")&&(e("diceCustomColors").style.display=b.dice_skin==="custom"?"grid":"none"),document.querySelectorAll("[data-btn-preset]").forEach(D=>{let _=gt.find(N=>N.id===D.dataset.btnPreset),O=_&&g(_);D.classList.toggle("btn-primary",!!O),D.classList.toggle("btn-ghost",!O)}),document.querySelectorAll("[data-arc-preset]").forEach(D=>{let _=ft.find(N=>N.id===D.dataset.arcPreset),O=_&&l(_);D.classList.toggle("btn-primary",!!O),D.classList.toggle("btn-ghost",!O)}),document.querySelectorAll("[data-throw-dir]").forEach(D=>{D.classList.toggle("btn-primary",D.dataset.throwDir===b.throw_dir),D.classList.toggle("btn-ghost",D.dataset.throwDir!==b.throw_dir)}),document.querySelectorAll("[data-dice-scale]").forEach(D=>{let _=Math.abs(Number(D.dataset.diceScale)-Number(b.dice_scale||1))<.02;D.classList.toggle("btn-primary",_),D.classList.toggle("btn-ghost",!_)})},q=()=>{e("dcLight")&&(e("dcLight").value=b.dice_custom_light),e("dcMid")&&(e("dcMid").value=b.dice_custom_mid),e("dcDark")&&(e("dcDark").value=b.dice_custom_dark),e("dcPip")&&(e("dcPip").value=b.dice_custom_pip),e("btnColTop")&&(e("btnColTop").value=b.btn_color_top),e("btnColMid")&&(e("btnColMid").value=b.btn_color_mid),e("btnColBot")&&(e("btnColBot").value=b.btn_color_bot),e("arcColStart")&&(e("arcColStart").value=b.arc_color_start),e("arcColMid")&&(e("arcColMid").value=b.arc_color_mid),e("arcColEnd")&&(e("arcColEnd").value=b.arc_color_end);let D=(b.land_x*100).toFixed(1),_=(b.land_y*100).toFixed(1),O=Math.round((b.dice_scale||1)*100);e("diceLandXRange")&&(e("diceLandXRange").value=D),e("diceLandXVal")&&(e("diceLandXVal").textContent=`${D}%`),e("diceLandYRange")&&(e("diceLandYRange").value=_),e("diceLandYVal")&&(e("diceLandYVal").textContent=`${_}%`),e("diceScaleRange")&&(e("diceScaleRange").value=O),e("diceScaleVal")&&(e("diceScaleVal").textContent=`${O}%`),e("diceSpreadRange")&&(e("diceSpreadRange").value=b.land_spread),e("diceSpreadVal")&&(e("diceSpreadVal").textContent=`${b.land_spread}px`),E(),w()},K=D=>{M=D==="placement"?"placement":"style";let _=M==="placement";e("dicePaneStyle")&&(e("dicePaneStyle").style.display=_?"none":"flex"),e("dicePanePlacement")&&(e("dicePanePlacement").style.display=_?"flex":"none"),e("diceTabStyleBtn")?.classList.toggle("btn-primary",!_),e("diceTabStyleBtn")?.classList.toggle("btn-ghost",_),e("diceTabPlaceBtn")?.classList.toggle("btn-primary",_),e("diceTabPlaceBtn")?.classList.toggle("btn-ghost",!_),e("dicePreviewModeStyleBtn")?.classList.toggle("btn-primary",!_),e("dicePreviewModeStyleBtn")?.classList.toggle("btn-ghost",_),e("dicePreviewModePlaceBtn")?.classList.toggle("btn-primary",_),e("dicePreviewModePlaceBtn")?.classList.toggle("btn-ghost",!_),a.state.dicePreviewEngine?.setMode(M)},X=(D="\u25CF \u0110ang xem tr\u01B0\u1EDBc thay \u0111\u1ED5i \u2014 b\u1EA5m 'L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME' \u0111\u1EC3 ph\xE1t t\u1EDBi ng\u01B0\u1EDDi ch\u01A1i.")=>{a.state.dicePreviewEngine?.setConfig(b),E(),w(),v&&(v.style.color="#f5c542",v.textContent=D)};if(a.state.dicePreviewEngine=dn(d,b,{onPickLanding:D=>{if(Object.assign(b,D),D.land_x!==void 0){let _=(b.land_x*100).toFixed(1);e("diceLandXRange")&&(e("diceLandXRange").value=_),e("diceLandXVal")&&(e("diceLandXVal").textContent=`${_}%`)}if(D.land_y!==void 0){let _=(b.land_y*100).toFixed(1);e("diceLandYRange")&&(e("diceLandYRange").value=_),e("diceLandYVal")&&(e("diceLandYVal").textContent=`${_}%`)}w(),v&&(v.style.color="#f5c542",v.textContent="\u25CF \u0110\xE3 k\xE9o ch\u1EC9nh v\u1ECB tr\xED tr\xEAn Map \u2014 b\u1EA5m 'Tung Th\u1EED' \u0111\u1EC3 ki\u1EC3m tra ho\u1EB7c 'L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME'.")}}),r){let D=r.getBoundingClientRect();a.state.dicePreviewEngine.resize(D.width||720,D.height||405)}K(M),w(),e("diceTabStyleBtn")?.addEventListener("click",()=>K("style")),e("diceTabPlaceBtn")?.addEventListener("click",()=>K("placement")),e("dicePreviewModeStyleBtn")?.addEventListener("click",()=>K("style")),e("dicePreviewModePlaceBtn")?.addEventListener("click",()=>K("placement")),document.querySelectorAll("[data-throw-dir]").forEach(D=>{D.addEventListener("click",()=>{b.throw_dir=D.dataset.throwDir,M!=="placement"&&K("placement"),X()})}),e("diceLandXRange")?.addEventListener("input",D=>{b.land_x=Number((Number(D.target.value)/100).toFixed(3)),e("diceLandXVal")&&(e("diceLandXVal").textContent=`${Number(D.target.value).toFixed(1)}%`),M!=="placement"&&K("placement"),X()}),e("diceLandYRange")?.addEventListener("input",D=>{b.land_y=Number((Number(D.target.value)/100).toFixed(3)),e("diceLandYVal")&&(e("diceLandYVal").textContent=`${Number(D.target.value).toFixed(1)}%`),M!=="placement"&&K("placement"),X()});let te=D=>{b.dice_scale=Number(Math.max(.65,Math.min(1.6,D)).toFixed(2));let _=Math.round(b.dice_scale*100);e("diceScaleRange")&&(e("diceScaleRange").value=_),e("diceScaleVal")&&(e("diceScaleVal").textContent=`${_}%`),X()};e("diceScaleRange")?.addEventListener("input",D=>te(Number(D.target.value)/100)),document.querySelectorAll("[data-dice-scale]").forEach(D=>{D.addEventListener("click",()=>te(Number(D.dataset.diceScale)))}),e("diceSpreadRange")?.addEventListener("input",D=>{b.land_spread=Number(D.target.value),b.die1_dx=-b.land_spread,b.die1_dy=-Math.round(b.land_spread*.48),b.die2_dx=b.land_spread,b.die2_dy=Math.round(b.land_spread*.48),e("diceSpreadVal")&&(e("diceSpreadVal").textContent=`${b.land_spread}px`),M!=="placement"&&K("placement"),X()}),e("diceSymBtn")?.addEventListener("click",()=>{let D=Number(b.land_spread||36);b.die1_dx=-D,b.die1_dy=-Math.round(D*.48),b.die2_dx=D,b.die2_dy=Math.round(D*.48),X()}),e("diceCenterBtn")?.addEventListener("click",()=>{let D=Number(b.land_spread||36);b.land_x=Pe.land_x,b.land_y=Pe.land_y,b.die1_dx=-D,b.die1_dy=-Math.round(D*.48),b.die2_dx=D,b.die2_dy=Math.round(D*.48),q(),X("\u25CF \u0110\xE3 \u0111\u01B0a \u0111i\u1EC3m r\u01A1i v\u1EC1 gi\u1EEFa b\xE0n c\u1EDD \u2014 b\u1EA5m 'L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME' \u0111\u1EC3 l\u01B0u.")}),document.querySelectorAll("[data-dice-skin]").forEach(D=>{D.addEventListener("click",()=>{b.dice_skin=D.dataset.diceSkin,X()})});let le=(D,_)=>{e(D)?.addEventListener("input",O=>{b[_]=O.target.value,X()})};le("dcLight","dice_custom_light"),le("dcMid","dice_custom_mid"),le("dcDark","dice_custom_dark"),le("dcPip","dice_custom_pip"),le("btnColTop","btn_color_top"),le("btnColMid","btn_color_mid"),le("btnColBot","btn_color_bot"),le("arcColStart","arc_color_start"),le("arcColMid","arc_color_mid"),le("arcColEnd","arc_color_end"),document.querySelectorAll("[data-btn-preset]").forEach(D=>{D.addEventListener("click",()=>{let _=gt.find(O=>O.id===D.dataset.btnPreset);_&&(b.btn_color_top=_.top,b.btn_color_mid=_.mid,b.btn_color_bot=_.bot,e("btnColTop")&&(e("btnColTop").value=_.top),e("btnColMid")&&(e("btnColMid").value=_.mid),e("btnColBot")&&(e("btnColBot").value=_.bot),X())})}),document.querySelectorAll("[data-arc-preset]").forEach(D=>{D.addEventListener("click",()=>{let _=ft.find(O=>O.id===D.dataset.arcPreset);_&&(b.arc_color_start=_.start,b.arc_color_mid=_.mid,b.arc_color_end=_.end,e("arcColStart")&&(e("arcColStart").value=_.start),e("arcColMid")&&(e("arcColMid").value=_.mid),e("arcColEnd")&&(e("arcColEnd").value=_.end),X())})}),e("diceTestNormalBtn")?.addEventListener("click",()=>{a.state.dicePreviewEngine?.testRoll(!1)}),e("diceTestDoubleBtn")?.addEventListener("click",()=>{a.state.dicePreviewEngine?.testRoll(!0)}),e("diceResetBtn")?.addEventListener("click",()=>{Object.assign(b,Pe),q(),X("\u25CF \u0110\xE3 kh\xF4i ph\u1EE5c v\u1EC1 c\u1EA5u h\xECnh m\u1EB7c \u0111\u1ECBnh \u2014 b\u1EA5m 'L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME' \u0111\u1EC3 \xE1p d\u1EE5ng."),n("\u0110\xE3 n\u1EA1p l\u1EA1i c\u1EA5u h\xECnh x\xFAc x\u1EAFc m\u1EB7c \u0111\u1ECBnh (ch\u01B0a l\u01B0u l\xEAn Server)")}),e("diceSaveBtn")?.addEventListener("click",async()=>{let D=e("diceSaveBtn");D.disabled=!0,D.textContent="\u0110ANG L\u01AFU...";try{let _=await i("/dice-config",{method:"PUT",body:JSON.stringify(b)});_.success?(n("\u0110\xE3 l\u01B0u & \u0111\u1ED3ng b\u1ED9 X\xFAc X\u1EAFc 3D + N\xFAt Tung t\u1EDBi to\xE0n b\u1ED9 ng\u01B0\u1EDDi ch\u01A1i!"),G(M)):(n(_.message||"L\u1ED7i l\u01B0u c\u1EA5u h\xECnh x\xFAc x\u1EAFc","error"),D.disabled=!1,D.textContent="L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME")}catch(_){n(_.message||"L\u1ED7i l\u01B0u c\u1EA5u h\xECnh x\xFAc x\u1EAFc","error"),D.disabled=!1,D.textContent="L\u01AFU & \xC1P D\u1EE4NG TO\xC0N GAME"}})}return{renderStudioAudio:P,renderStudioWeather:T,renderStudioDice:G}}function un(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,showToast:n,api:i,openModal:h,closeModal:m,setTabHtml:p}=a,f=(...F)=>a.loadTab(...F),L=null;function I(F){return`${Number(F||0).toLocaleString("vi-VN")} \u0111`}function $({bankCode:F,bankAccount:T,accountName:M,amount:G=5e4}){let H=new URLSearchParams({amount:String(G),addInfo:"CTPTEST01",accountName:String(M||"")});return`https://img.vietqr.io/image/${encodeURIComponent(F||"MB")}-${encodeURIComponent(T||"")}-qr_only.png?${H.toString()}`}async function P(F="all",T=""){let M=new URLSearchParams;F&&F!=="all"&&M.set("status",F),T&&T.trim()&&M.set("search",T.trim());let G=await i(`/payments/summary?${M.toString()}`);L=G;let H=G.stats||{},c=G.settings||{},V=G.supported_banks||[],A=G.orders||[],b=G.exceptions||[],B=G.daily_chart||[],y=G.top_spenders||[],u={UNDERPAID:"CHUY\u1EC2N THI\u1EBEU TI\u1EC0N",EXPIRED_PAID:"CHUY\u1EC2N SAU H\u1EBET H\u1EA0N QR",UNMATCHED_CONTENT:"SAI N\u1ED8I DUNG CK"},S=`
    <div class="subtab-bar" style="margin-bottom:14px">
      <button class="btn ${a.state.paymentSubTab==="history"?"btn-primary":"btn-ghost"} btn-sm" data-pay-sub="history">
        01. Doanh Thu &amp; L\u1ECBch S\u1EED (${H.total_orders||0})
      </button>
      <button class="btn ${a.state.paymentSubTab==="config"?"btn-primary":"btn-ghost"} btn-sm" data-pay-sub="config">
        02. T\xE0i Kho\u1EA3n G\u1ED1c &amp; Webhook payOS
      </button>
      <button class="btn ${a.state.paymentSubTab==="packages"?"btn-primary":"btn-ghost"} btn-sm" data-pay-sub="packages">
        03. G\xF3i N\u1EA1p &amp; T\u1EF7 Gi\xE1 (${(c.packages||[]).length})
      </button>
      <span style="margin-left:auto;display:inline-flex;align-items:center;gap:8px;font-size:12px">
        <span class="badge ${c.maintenance_mode?"badge-danger":"badge-ok"}">
          ${c.maintenance_mode?"C\u1ED4NG N\u1EA0P: B\u1EA2O TR\xCC":"C\u1ED4NG N\u1EA0P: HO\u1EA0T \u0110\u1ED8NG"}
        </span>
        <span class="badge ${c.payos_configured?"badge-ok":"badge-warn"}">
          ${c.payos_configured?"PAYOS: \u0110\xC3 K\u1EBET N\u1ED0I":"VIETQR TR\u1EF0C TI\u1EBEP"}
        </span>
      </span>
    </div>
  `,g="";if(a.state.paymentSubTab==="history"){let l=[];for(let r=6;r>=0;r--){let v=new Date;v.setDate(v.getDate()-r);let x=v.toISOString().slice(0,10),k=B.find(w=>w.day===x);l.push({day:x.slice(5),revenue_vnd:Number(k?.revenue_vnd||0),orders:Number(k?.orders||0)})}let d=Math.max(1,...l.map(r=>r.revenue_vnd));g=`
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">T\u1ED4NG DOANH THU (PAID)</div>
          <div class="kpi-value accent-green">${I(H.total_revenue_vnd)}</div>
          <div class="kpi-sub">th\xE1ng n\xE0y: <span class="cyan-val">${I(H.month_revenue_vnd)}</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">DOANH THU H\xD4M NAY</div>
          <div class="kpi-value cyan-val">${I(H.today_revenue_vnd)}</div>
          <div class="kpi-sub">t\xE0i kho\u1EA3n nh\u1EADn: <b>${t(c.bank_code)} ${t(c.bank_account)}</b></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">\u0110\u01A0N TH\xC0NH C\xD4NG / CH\u1EDC</div>
          <div class="kpi-value">${H.paid_count||0} <span class="muted">/ ${H.pending_count||0}</span></div>
          <div class="kpi-sub">t\u1EF7 l\u1EC7 ho\xE0n t\u1EA5t: <span class="ok-txt">${H.conversion_rate||0}%</span> (${H.total_orders||0} \u0111\u01A1n)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">T\u1ED4NG ECOIN \u0110\xC3 PH\xC1T H\xC0NH</div>
          <div class="kpi-value">${s(H.total_ecoin_issued||0)}</div>
          <div class="kpi-sub">t\u1EF1 \u0111\u1ED9ng qua payOS &amp; \u0111\u1ED1i so\xE1t</div>
        </div>
      </div>

      <div class="pay-split-grid" style="margin-top:14px">
        <div class="panel hud-box">
          <div class="panel-head">
            <h3>[ BI\u1EC2U \u0110\u1ED2 DOANH THU 7 NG\xC0Y G\u1EA6N NH\u1EA4T ]</h3>
            <span class="muted">\u0111\u01A1n v\u1ECB: VN\u0110 (ch\u1EC9 t\xEDnh \u0111\u01A1n PAID)</span>
          </div>
          <div class="pay-chart-bars">
            ${l.map(r=>{let v=r.revenue_vnd>0?Math.max(8,Math.round(r.revenue_vnd/d*100)):2,x=r.revenue_vnd>=1e6?`${(r.revenue_vnd/1e6).toFixed(1)}M`:r.revenue_vnd>=1e3?`${Math.round(r.revenue_vnd/1e3)}K`:"0";return`
                <div class="pay-chart-col" title="${r.day}: ${I(r.revenue_vnd)} (${r.orders} \u0111\u01A1n)">
                  <div class="pay-chart-val">${x}</div>
                  <div class="pay-chart-bar" style="height:${v}%"></div>
                  <div class="pay-chart-day">${r.day}</div>
                </div>
              `}).join("")}
          </div>
        </div>

        <div class="panel hud-box">
          <div class="panel-head">
            <h3>[ TOP 5 NG\u01AF\u1EDCI CH\u01A0I N\u1EA0P NHI\u1EC0U NH\u1EA4T ]</h3>
          </div>
          ${y.length?`
            <table class="data-table">
              <thead>
                <tr><th>#</th><th>Ng\u01B0\u1EDDi ch\u01A1i</th><th>\u0110\u01A1n</th><th>T\u1ED5ng VN\u0110</th></tr>
              </thead>
              <tbody>
                ${y.map((r,v)=>`
                  <tr>
                    <td><span class="cyan-val">#${v+1}</span></td>
                    <td><b>${t(r.display_name||r.username||`User #${r.user_id}`)}</b></td>
                    <td>${r.paid_orders}</td>
                    <td class="accent-green"><b>${I(r.total_vnd)}</b></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          `:'<div class="empty-state">&gt; ch\u01B0a c\xF3 giao d\u1ECBch th\xE0nh c\xF4ng n\xE0o</div>'}
        </div>
      </div>

      <div class="panel hud-box" style="margin-top:14px;border-color:${b.length?"var(--amber)":"var(--border)"}">
        <div class="panel-head" style="flex-wrap:wrap;gap:10px">
          <h3>[ NGO\u1EA0I L\u1EC6 C\u1EA6N \u0110\u1ED0I SO\xC1T TH\u1EE6 C\xD4NG (${b.length}) ]</h3>
          <span class="muted" style="font-size:11.5px">
            &gt; H\u1EC7 th\u1ED1ng n\u1EA1p t\u1EF1 \u0111\u1ED9ng 100% qua Webhook payOS \u2014 CH\u1EC8 li\u1EC7t k\xEA &amp; cho ph\xE9p duy\u1EC7t c\xE1c \u0111\u01A1n \u0111\xE3 c\xF3 ti\u1EC1n v\xE0o ng\xE2n h\xE0ng nh\u01B0ng g\u1EB7p ngo\u1EA1i l\u1EC7 (chuy\u1EC3n thi\u1EBFu, qu\xE1 h\u1EA1n QR, sai n\u1ED9i dung).
          </span>
        </div>
        ${b.length?`
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>M\xE3 \u0111\u01A1n</th>
                  <th>Ng\u01B0\u1EDDi ch\u01A1i</th>
                  <th>Lo\u1EA1i ngo\u1EA1i l\u1EC7 &amp; L\xFD do</th>
                  <th>Th\u1EF1c nh\u1EADn / Y\xEAu c\u1EA7u</th>
                  <th>M\xE3 GD Ng\xE2n h\xE0ng</th>
                  <th>X\u1EED l\xFD ngo\u1EA1i l\u1EC7</th>
                </tr>
              </thead>
              <tbody>
                ${b.map(r=>{let v=u[r.exception_reason]||r.exception_reason,x=Number(r.user_id)>0,k=r.exception_reason==="UNDERPAID"&&Number(r.paid_amount_vnd)>0?Math.round(Number(r.paid_amount_vnd)*7):Number(r.ecoin_amount||0);return`
                    <tr>
                      <td>
                        <span class="cyan-val">#${t(r.order_code)}</span>
                        <div class="muted" style="font-size:11px"><code class="ok-txt">${t(r.transfer_code||"-")}</code></div>
                      </td>
                      <td>
                        <b>${t(r.display_name||r.username||(r.user_id?`UID ${r.user_id}`:"Ch\u01B0a x\xE1c \u0111\u1ECBnh"))}</b>
                        ${r.user_id?`<div class="muted" style="font-size:11px">@${t(r.username||"-")} (ID: ${r.user_id})</div>`:""}
                      </td>
                      <td>
                        <span class="badge badge-warn">${t(v)}</span>
                        <div class="muted" style="font-size:11.5px;margin-top:3px">${t(r.exception_detail||"C\u1EA7n ki\u1EC3m tra sao k\xEA")}</div>
                      </td>
                      <td>
                        <b class="accent-green">${I(r.paid_amount_vnd||0)}</b>
                        <span class="muted"> / ${I(r.amount_vnd)}</span>
                      </td>
                      <td class="muted" style="font-size:11.5px">${t(r.payos_reference||"\u2014")}</td>
                      <td>
                        <div style="display:flex;gap:6px;flex-wrap:wrap">
                          ${x?`<button class="btn btn-primary btn-sm" data-pay-approve="${t(r.order_code)}" data-pay-ecoin="${k}" data-pay-reason="${t(v)}">\u2713 C\u1ED9ng +${s(k)}</button>`:'<span class="muted" style="font-size:11px">Ch\u01B0a kh\u1EDBp UID</span>'}
                          <button class="btn btn-danger btn-sm" data-pay-cancel="${t(r.order_code)}">\u2715 \u0110\xF3ng</button>
                        </div>
                      </td>
                    </tr>
                  `}).join("")}
              </tbody>
            </table>
          </div>
        `:'<div class="empty-state">&gt; kh\xF4ng c\xF3 giao d\u1ECBch ngo\u1EA1i l\u1EC7 n\xE0o \u2014 to\xE0n b\u1ED9 giao d\u1ECBch \u0111ang v\u1EADn h\xE0nh t\u1EF1 \u0111\u1ED9ng 100%</div>'}
      </div>

      <div class="panel hud-box" style="margin-top:14px">
        <div class="panel-head" style="flex-wrap:wrap;gap:10px">
          <h3>[ L\u1ECACH S\u1EEC GIAO D\u1ECACH N\u1EA0P T\u1EF0 \u0110\u1ED8NG ]</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input id="paySearchInput" type="text" placeholder="M\xE3 \u0111\u01A1n, m\xE3 CTP, username..." value="${t(T)}" style="min-width:210px" />
            <select id="payStatusSelect">
              <option value="all" ${F==="all"?"selected":""}>T\u1EA5t c\u1EA3 tr\u1EA1ng th\xE1i</option>
              <option value="PAID" ${F==="PAID"?"selected":""}>PAID (T\u1EF1 \u0111\u1ED9ng th\xE0nh c\xF4ng)</option>
              <option value="EXCEPTION" ${F==="EXCEPTION"?"selected":""}>NGO\u1EA0I L\u1EC6 (C\u1EA7n \u0111\u1ED1i so\xE1t)</option>
              <option value="PENDING" ${F==="PENDING"?"selected":""}>PENDING (\u0110ang ch\u1EDD CK)</option>
              <option value="EXPIRED" ${F==="EXPIRED"?"selected":""}>EXPIRED (H\u1EBFt h\u1EA1n QR)</option>
              <option value="CANCELLED" ${F==="CANCELLED"?"selected":""}>CANCELLED (\u0110\xE3 \u0111\xF3ng)</option>
            </select>
            <button id="payFilterBtn" class="btn btn-primary btn-sm">L\u1ECCC</button>
            <button id="payExportCsvBtn" class="btn btn-ghost btn-sm">\u2B07 XU\u1EA4T CSV</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>M\xE3 \u0111\u01A1n</th>
                <th>Ng\u01B0\u1EDDi ch\u01A1i</th>
                <th>N\u1ED9i dung CK</th>
                <th>S\u1ED1 ti\u1EC1n</th>
                <th>Ecoin</th>
                <th>Tr\u1EA1ng th\xE1i</th>
                <th>Tham chi\u1EBFu</th>
                <th>Th\u1EDDi gian</th>
                <th>C\u01A1 ch\u1EBF x\u1EED l\xFD</th>
              </tr>
            </thead>
            <tbody>
              ${A.length?A.map(r=>{let v=!!(r.exception_reason&&r.status!=="PAID"),x=v?'<span class="badge badge-warn">NGO\u1EA0I L\u1EC6</span>':r.status==="PAID"?'<span class="badge badge-ok">PAID</span>':r.status==="PENDING"?'<span class="badge badge-warn">PENDING</span>':`<span class="badge badge-danger">${t(r.status)}</span>`,k=v?`<span class="amber-val" style="font-size:11.5px">${t(u[r.exception_reason]||r.exception_reason)}</span>`:r.status==="PAID"?String(r.payos_reference||"").includes("ADMIN")?'<span class="cyan-val" style="font-size:11.5px">\u0110\xE3 \u0111\u1ED1i so\xE1t ngo\u1EA1i l\u1EC7</span>':'<span class="ok-txt" style="font-size:11.5px">T\u1EF1 \u0111\u1ED9ng (payOS)</span>':r.status==="PENDING"?'<span class="muted" style="font-size:11.5px">Ch\u1EDD Webhook...</span>':'<span class="muted" style="font-size:11.5px">H\u1EBFt h\u1EA1n t\u1EF1 \u0111\u1ED9ng</span>';return`
                  <tr>
                    <td><span class="cyan-val">#${t(r.order_code)}</span></td>
                    <td>
                      <b>${t(r.display_name||r.username||(r.user_id?`UID ${r.user_id}`:"Ch\u01B0a kh\u1EDBp"))}</b>
                      ${r.user_id?`<div class="muted" style="font-size:11px">@${t(r.username||"-")} (ID: ${r.user_id})</div>`:""}
                    </td>
                    <td><code class="ok-txt">${t(r.transfer_code||"-")}</code></td>
                    <td><b>${I(r.amount_vnd)}</b></td>
                    <td class="cyan-val">+${s(r.ecoin_amount)}</td>
                    <td>${x}</td>
                    <td class="muted" style="font-size:11px">${t(r.payos_reference||"\u2014")}</td>
                    <td class="muted" style="font-size:11px">
                      T\u1EA1o: ${o(r.created_at)}
                      ${r.paid_at?`<br/>TT: <span class="ok-txt">${o(r.paid_at)}</span>`:""}
                    </td>
                    <td>${k}</td>
                  </tr>
                `}).join(""):'<tr><td colspan="9" class="empty-state">&gt; kh\xF4ng t\xECm th\u1EA5y giao d\u1ECBch n\xE0o</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `}else if(a.state.paymentSubTab==="config"){let l=`${window.location.origin}/api/payment/payos-webhook`,d=$({bankCode:c.bank_code,bankAccount:c.bank_account,accountName:c.account_name});g=`
      <form id="paymentSettingsForm" autocomplete="off">
        <div class="pay-split-grid">
          <div class="panel hud-box">
            <div class="panel-head">
              <h3>[ 01. T\xC0I KHO\u1EA2N NG\xC2N H\xC0NG G\u1ED0C NH\u1EACN TI\u1EC0N (VIETQR) ]</h3>
            </div>
            <div class="form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="field">
                <label>NG\xC2N H\xC0NG NH\u1EACN TI\u1EC0N</label>
                <select id="cfgBankCode" name="cfg_bank_code" autocomplete="off">
                  ${V.map(r=>`<option value="${t(r.code)}" data-name="${t(r.name)}" ${r.code===c.bank_code?"selected":""}>${t(r.code)} \u2014 ${t(r.name)}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label>S\u1ED0 T\xC0I KHO\u1EA2N G\u1ED0C</label>
                <input id="cfgBankAccount" name="cfg_bank_account" type="text" autocomplete="off" value="${t(c.bank_account||"")}" required />
              </div>
              <div class="field">
                <label>T\xCAN CH\u1EE6 T\xC0I KHO\u1EA2N (IN HOA KH\xD4NG D\u1EA4U)</label>
                <input id="cfgAccountName" name="cfg_account_name" type="text" autocomplete="off" value="${t(c.account_name||"")}" required />
              </div>
              <div class="field">
                <label>TH\u1EDCI H\u1EA0N M\xC3 QR (PH\xDAT)</label>
                <input id="cfgQrExpire" name="cfg_qr_expire" type="number" min="3" max="60" value="${Number(c.qr_expire_minutes||15)}" />
              </div>
            </div>

            <div style="margin-top:12px;display:flex;align-items:center;gap:10px;padding:10px;background:var(--bg);border:1px solid var(--border)">
              <input id="cfgMaintenance" name="cfg_maintenance" type="checkbox" ${c.maintenance_mode?"checked":""} style="width:18px;height:18px;cursor:pointer" />
              <label for="cfgMaintenance" style="margin:0;cursor:pointer">
                <b>B\u1EADt ch\u1EBF \u0111\u1ED9 b\u1EA3o tr\xEC c\u1ED5ng n\u1EA1p ti\u1EC1n</b>
                <span class="muted" style="display:block;font-size:11px">Khi b\u1EADt, ng\u01B0\u1EDDi ch\u01A1i trong game s\u1EBD t\u1EA1m kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c \u0111\u01A1n n\u1EA1p m\u1EDBi.</span>
              </label>
            </div>

            <div class="panel-head" style="margin-top:18px">
              <h3>[ 02. C\u1EA4U H\xCCNH K\u1EBET N\u1ED0I PAYOS WEBHOOK T\u1EF0 \u0110\u1ED8NG ]</h3>
            </div>
            <div class="pay-webhook-box" style="margin-bottom:12px">
              <span class="muted">WEBHOOK URL:</span>
              <code id="payWebhookUrlText" class="cyan-val" style="flex:1">${t(l)}</code>
              <button type="button" id="copyWebhookUrlBtn" class="btn btn-ghost btn-sm">COPY</button>
              <button type="button" id="testWebhookPingBtn" class="btn btn-primary btn-sm">TEST PING HMAC</button>
            </div>
            <div id="testWebhookResult" class="muted" style="font-size:12px;margin-bottom:10px"></div>

            <div class="form-grid" style="display:grid;grid-template-columns:1fr;gap:10px">
              <div class="field">
                <label>PAYOS CLIENT ID ${c.has_client_id?`<span class="ok-txt">(\u0111\xE3 l\u01B0u: ${t(c.client_id_masked)})</span>`:'<span class="muted">(ch\u01B0a c\u1EA5u h\xECnh)</span>'}</label>
                <input id="cfgClientId" name="cfg_payos_cid" type="text" class="secret-input" placeholder="\u0110\u1EC3 tr\u1ED1ng n\u1EBFu gi\u1EEF nguy\xEAn key c\u0169..." autocomplete="off" spellcheck="false" />
              </div>
              <div class="field">
                <label>PAYOS API KEY ${c.has_api_key?`<span class="ok-txt">(\u0111\xE3 l\u01B0u: ${t(c.api_key_masked)})</span>`:'<span class="muted">(ch\u01B0a c\u1EA5u h\xECnh)</span>'}</label>
                <input id="cfgApiKey" name="cfg_payos_akey" type="text" class="secret-input" placeholder="\u0110\u1EC3 tr\u1ED1ng n\u1EBFu gi\u1EEF nguy\xEAn key c\u0169..." autocomplete="off" spellcheck="false" />
              </div>
              <div class="field">
                <label>PAYOS CHECKSUM KEY ${c.has_checksum_key?`<span class="ok-txt">(\u0111\xE3 l\u01B0u: ${t(c.checksum_key_masked)})</span>`:'<span class="muted">(ch\u01B0a c\u1EA5u h\xECnh)</span>'}</label>
                <input id="cfgChecksumKey" name="cfg_payos_ckey" type="text" class="secret-input" placeholder="\u0110\u1EC3 tr\u1ED1ng n\u1EBFu gi\u1EEF nguy\xEAn key c\u0169..." autocomplete="off" spellcheck="false" />
              </div>
            </div>

            <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
              <button type="submit" class="btn btn-primary">L\u01AFU C\u1EA4U H\xCCNH THANH TO\xC1N</button>
              ${c.payos_configured?'<button type="button" id="clearPayosKeysBtn" class="btn btn-danger btn-sm">X\xD3A KEY PAYOS</button>':""}
            </div>
          </div>

          <div class="panel hud-box">
            <div class="panel-head">
              <h3>[ XEM TR\u01AF\u1EDAC M\xC3 VIETQR TH\u1EF0C T\u1EBE ]</h3>
            </div>
            <div class="pay-qr-preview-box">
              <img id="adminQrPreviewImg" class="pay-qr-preview-img" src="${t(d)}" alt="VietQR Preview" />
              <div style="width:100%;font-size:12px;display:flex;flex-direction:column;gap:5px">
                <div><span class="muted">Ng\xE2n h\xE0ng:</span> <b id="prevBankLabel" class="cyan-val">${t(c.bank_name)}</b></div>
                <div><span class="muted">S\u1ED1 TK:</span> <b id="prevAccLabel">${t(c.bank_account)}</b></div>
                <div><span class="muted">Ch\u1EE7 TK:</span> <b id="prevNameLabel">${t(c.account_name)}</b></div>
                <div><span class="muted">M\u1EABu test:</span> <b class="accent-green">50.000 \u0111</b> \u2022 N\u1ED9i dung: <code class="ok-txt">CTPTEST01</code></div>
              </div>
              <div class="muted" style="font-size:11px;text-align:center">
                &gt; Qu\xE9t th\u1EED b\u1EB1ng app ng\xE2n h\xE0ng \u0111\u1EC3 ki\u1EC3m tra \u0111\xFAng STK v\xE0 t\xEAn ch\u1EE7 t\xE0i kho\u1EA3n tr\u01B0\u1EDBc khi l\u01B0u.
              </div>
            </div>
          </div>
        </div>
      </form>
    `}else a.state.paymentSubTab==="packages"&&(g=`
      <div class="panel hud-box">
        <div class="panel-head" style="flex-wrap:wrap;gap:10px">
          <h3>[ C\u1EA4U H\xCCNH B\u1EA2NG G\xD3I N\u1EA0P &amp; T\u1EF6 GI\xC1 QUY \u0110\u1ED4I ]</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="addPkgRowBtn" class="btn btn-ghost btn-sm">+ TH\xCAM G\xD3I</button>
            <button type="button" id="resetPkgBtn" class="btn btn-danger btn-sm">KH\xD4I PH\u1EE4C M\u1EB6C \u0110\u1ECANH</button>
            <button type="button" id="savePkgBtn" class="btn btn-primary btn-sm">L\u01AFU B\u1EA2NG GI\xC1</button>
          </div>
        </div>
        <p class="muted" style="font-size:12px;margin:0 0 12px">
          &gt; Thay \u0111\u1ED5i t\u1EA1i \u0111\xE2y s\u1EBD \xE1p d\u1EE5ng ngay l\u1EADp t\u1EE9c cho b\u1EA3ng N\u1EA1p Ti\u1EC1n trong game (kh\xF4ng c\u1EA7n kh\u1EDFi \u0111\u1ED9ng l\u1EA1i server).
        </p>
        <div class="table-wrap">
          <table class="data-table" id="pkgConfigTable">
            <thead>
              <tr>
                <th>M\xE3 g\xF3i (ID)</th>
                <th>Nh\xE3n hi\u1EC3n th\u1ECB</th>
                <th>S\u1ED1 ti\u1EC1n (VN\u0110)</th>
                <th>Ecoin nh\u1EADn</th>
                <th>T\u1EF7 gi\xE1 (Ecoin/1\u0111)</th>
                <th>Ghi ch\xFA / Bonus</th>
                <th>X\xF3a</th>
              </tr>
            </thead>
            <tbody id="pkgTableBody">
              ${(c.packages||[]).map((d,r)=>{let v=d.amount_vnd>0?(d.ecoin/d.amount_vnd).toFixed(2):"0";return`
                  <tr data-pkg-row="${r}">
                    <td><input class="pkg-id" type="text" value="${t(d.id)}" style="width:110px" /></td>
                    <td><input class="pkg-label" type="text" value="${t(d.label)}" style="width:85px" /></td>
                    <td><input class="pkg-vnd" type="number" min="1000" step="1000" value="${Number(d.amount_vnd)}" style="width:125px" /></td>
                    <td><input class="pkg-ecoin" type="number" min="1000" step="1000" value="${Number(d.ecoin)}" style="width:135px" /></td>
                    <td class="cyan-val pkg-ratio">${v}x</td>
                    <td><input class="pkg-bonus" type="text" value="${t(d.bonus||"")}" placeholder="VD: +15%" style="width:100px" /></td>
                    <td><button type="button" class="btn btn-danger btn-sm pkg-del-btn">\u2715</button></td>
                  </tr>
                `}).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `);if(p(S+g),document.querySelectorAll("[data-pay-sub]").forEach(l=>{l.addEventListener("click",()=>{a.state.paymentSubTab=l.dataset.paySub,P(F,T)})}),a.state.paymentSubTab==="history"){let l=()=>P(e("payStatusSelect")?.value||"all",e("paySearchInput")?.value||"");e("payFilterBtn")?.addEventListener("click",l),e("payStatusSelect")?.addEventListener("change",l),e("paySearchInput")?.addEventListener("keydown",d=>{d.key==="Enter"&&l()}),document.querySelectorAll("[data-pay-approve]").forEach(d=>{d.addEventListener("click",async()=>{let r=d.dataset.payApprove,v=Number(d.dataset.payEcoin||0).toLocaleString("vi-VN");if(confirm(`X\xE1c nh\u1EADn \u0111\xE3 nh\u1EADn ti\u1EC1n v\xE0 c\u1ED9ng +${v} Ecoin cho \u0111\u01A1n #${r}?`))try{let x=await i(`/payments/orders/${r}/approve`,{method:"POST"});n(x.message||"\u0110\xE3 duy\u1EC7t \u0111\u01A1n th\xE0nh c\xF4ng!"),P(F,T)}catch(x){n(x.message||"L\u1ED7i duy\u1EC7t \u0111\u01A1n","error")}})}),document.querySelectorAll("[data-pay-cancel]").forEach(d=>{d.addEventListener("click",async()=>{let r=d.dataset.payCancel;if(confirm(`H\u1EE7y \u0111\u01A1n n\u1EA1p #${r}?`))try{let v=await i(`/payments/orders/${r}/cancel`,{method:"POST"});n(v.message||"\u0110\xE3 h\u1EE7y \u0111\u01A1n!"),P(F,T)}catch(v){n(v.message||"L\u1ED7i h\u1EE7y \u0111\u01A1n","error")}})}),e("payExportCsvBtn")?.addEventListener("click",()=>{let r="\uFEFF"+[["OrderCode","TransferCode","UserID","Username","DisplayName","AmountVND","Ecoin","Status","PayOSRef","CreatedAt","PaidAt"],...A.map(w=>[w.order_code,w.transfer_code||"",w.user_id,w.username||"",w.display_name||"",w.amount_vnd,w.ecoin_amount,w.status,w.payos_reference||"",w.created_at||"",w.paid_at||""])].map(w=>w.map(E=>`"${String(E??"").replace(/"/g,'""')}"`).join(",")).join(`
`),v=new Blob([r],{type:"text/csv;charset=utf-8;"}),x=URL.createObjectURL(v),k=document.createElement("a");k.href=x,k.download=`lich_su_nap_tien_${new Date().toISOString().slice(0,10)}.csv`,k.click(),URL.revokeObjectURL(x),n("\u0110\xE3 xu\u1EA5t b\xE1o c\xE1o CSV!")})}else if(a.state.paymentSubTab==="config"){let l=()=>{let d=e("cfgBankCode"),r=d?.value||"MB",v=d?.selectedOptions?.[0]?.dataset?.name||r,x=(e("cfgBankAccount")?.value||"").trim(),k=(e("cfgAccountName")?.value||"").trim().toUpperCase();e("prevBankLabel")&&(e("prevBankLabel").textContent=v),e("prevAccLabel")&&(e("prevAccLabel").textContent=x||"\u2014"),e("prevNameLabel")&&(e("prevNameLabel").textContent=k||"\u2014"),e("adminQrPreviewImg")&&x&&(e("adminQrPreviewImg").src=$({bankCode:r,bankAccount:x,accountName:k}))};e("cfgBankCode")?.addEventListener("change",l),e("cfgBankAccount")?.addEventListener("input",l),e("cfgAccountName")?.addEventListener("input",l),e("copyWebhookUrlBtn")?.addEventListener("click",async()=>{let d=e("payWebhookUrlText")?.textContent||"";try{await navigator.clipboard.writeText(d),n("\u0110\xE3 copy Webhook URL!")}catch{}}),e("testWebhookPingBtn")?.addEventListener("click",async()=>{let d=e("testWebhookResult");d&&(d.textContent="> \u0111ang g\u1EEDi ping test k\xFD HMAC-SHA256...");try{let r=await i("/payments/test-webhook",{method:"POST"});d&&(d.innerHTML=r.success?`<span class="ok-txt">\u2713 Webhook OK! HMAC-SHA256 h\u1EE3p l\u1EC7 (${t(r.signature_preview)}) \u2022 ${r.using_live_checksum?"d\xF9ng Checksum Key th\u1EADt":"d\xF9ng key test m\u1EABu"}</span>`:'<span class="err-txt">\u2715 Test th\u1EA5t b\u1EA1i</span>'),n(r.success?"Webhook & ch\u1EEF k\xFD HMAC-SHA256 ho\u1EA1t \u0111\u1ED9ng chu\u1EA9n!":"Test webhook l\u1ED7i",r.success?"success":"error")}catch(r){d&&(d.innerHTML=`<span class="err-txt">\u2715 ${t(r.message)}</span>`)}}),e("clearPayosKeysBtn")?.addEventListener("click",async()=>{if(confirm("X\xF3a Client ID, API Key, Checksum Key kh\u1ECFi DB v\xE0 chuy\u1EC3n v\u1EC1 ch\u1EBF \u0111\u1ED9 VietQR tr\u1EF1c ti\u1EBFp?"))try{await i("/payments/settings",{method:"PUT",body:JSON.stringify({clear_payos_keys:!0})}),n("\u0110\xE3 x\xF3a key payOS!"),P(F,T)}catch(d){n(d.message||"L\u1ED7i x\xF3a key","error")}}),e("paymentSettingsForm")?.addEventListener("submit",async d=>{d.preventDefault();let r=e("cfgBankCode"),v={bank_code:r?.value||"MB",bank_name:r?.selectedOptions?.[0]?.dataset?.name||"MB BANK",bank_account:e("cfgBankAccount")?.value||"",account_name:e("cfgAccountName")?.value||"",qr_expire_minutes:Number(e("cfgQrExpire")?.value||15),maintenance_mode:!!e("cfgMaintenance")?.checked,payos_client_id:e("cfgClientId")?.value||"",payos_api_key:e("cfgApiKey")?.value||"",payos_checksum_key:e("cfgChecksumKey")?.value||""};try{(await i("/payments/settings",{method:"PUT",body:JSON.stringify(v)})).success&&(n("\u0110\xE3 l\u01B0u c\u1EA5u h\xECnh t\xE0i kho\u1EA3n g\u1ED1c & payOS!"),P(F,T))}catch(x){n(x.message||"L\u1ED7i l\u01B0u c\u1EA5u h\xECnh","error")}})}else if(a.state.paymentSubTab==="packages"){let l=d=>{let r=()=>{let v=Number(d.querySelector(".pkg-vnd")?.value||0),x=Number(d.querySelector(".pkg-ecoin")?.value||0),k=d.querySelector(".pkg-ratio");k&&(k.textContent=v>0?`${(x/v).toFixed(2)}x`:"0x")};d.querySelector(".pkg-vnd")?.addEventListener("input",r),d.querySelector(".pkg-ecoin")?.addEventListener("input",r),d.querySelector(".pkg-del-btn")?.addEventListener("click",()=>d.remove())};document.querySelectorAll("#pkgTableBody tr").forEach(l),e("addPkgRowBtn")?.addEventListener("click",()=>{let d=e("pkgTableBody"),r=document.createElement("tr");r.innerHTML=`
        <td><input class="pkg-id" type="text" value="pkg_new_${Date.now().toString().slice(-3)}" style="width:110px" /></td>
        <td><input class="pkg-label" type="text" value="300K" style="width:85px" /></td>
        <td><input class="pkg-vnd" type="number" min="1000" step="1000" value="300000" style="width:125px" /></td>
        <td><input class="pkg-ecoin" type="number" min="1000" step="1000" value="2500000" style="width:135px" /></td>
        <td class="cyan-val pkg-ratio">8.33x</td>
        <td><input class="pkg-bonus" type="text" value="+18%" style="width:100px" /></td>
        <td><button type="button" class="btn btn-danger btn-sm pkg-del-btn">\u2715</button></td>
      `,d.appendChild(r),l(r)}),e("resetPkgBtn")?.addEventListener("click",async()=>{if(confirm("Kh\xF4i ph\u1EE5c b\u1EA3ng g\xF3i n\u1EA1p v\u1EC1 m\u1EB7c \u0111\u1ECBnh chu\u1EA9n (10K \u2192 1M)?"))try{await i("/payments/settings",{method:"PUT",body:JSON.stringify({reset_packages:!0})}),n("\u0110\xE3 kh\xF4i ph\u1EE5c b\u1EA3ng gi\xE1 m\u1EB7c \u0111\u1ECBnh!"),P(F,T)}catch(d){n(d.message||"L\u1ED7i kh\xF4i ph\u1EE5c","error")}}),e("savePkgBtn")?.addEventListener("click",async()=>{let d=[];if(document.querySelectorAll("#pkgTableBody tr").forEach(r=>{let v=(r.querySelector(".pkg-id")?.value||"").trim(),x=(r.querySelector(".pkg-label")?.value||"").trim(),k=Number(r.querySelector(".pkg-vnd")?.value||0),w=Number(r.querySelector(".pkg-ecoin")?.value||0),E=(r.querySelector(".pkg-bonus")?.value||"").trim();k>=1e3&&w>=1e3&&d.push({id:v,label:x,amount_vnd:k,ecoin:w,bonus:E})}),!d.length){n("C\u1EA7n \xEDt nh\u1EA5t 1 g\xF3i n\u1EA1p h\u1EE3p l\u1EC7!","error");return}try{await i("/payments/settings",{method:"PUT",body:JSON.stringify({packages:d})}),n(`\u0110\xE3 l\u01B0u ${d.length} g\xF3i n\u1EA1p th\xE0nh c\xF4ng!`),P(F,T)}catch(r){n(r.message||"L\u1ED7i l\u01B0u b\u1EA3ng g\xF3i n\u1EA1p","error")}})}}return{fmtVnd:I,renderPayments:P}}function pn(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,showToast:n,api:i,openModal:h,closeModal:m,setTabHtml:p}=a,f=(...c)=>a.loadTab(...c),L=[];function I(){return`
    <div class="subtab-bar" style="margin-bottom:14px;">
      ${[{key:"queue",label:"01. H\xE0ng \u0111\u1EE3i Ticket & X\u1EED l\xFD 1-Click"},{key:"kb",label:"02. Kho Tri Th\u1EE9c AI & M\u1EABu Ph\u1EA3n H\u1ED3i (Macros)"},{key:"sla",label:"03. Lu\u1EADt SLA & T\u1EF1 \u0111\u1ED9ng Ph\xE2n lo\u1EA1i"},{key:"analytics",label:"04. Ph\xE2n T\xEDch AI & Ch\u1EA5t L\u01B0\u1EE3ng CSKH"}].map(V=>`
        <button class="btn ${a.state.supportSubTab===V.key?"btn-primary":"btn-secondary"} btn-sm" data-sup-sub="${V.key}">
          ${V.label}
        </button>
      `).join("")}
    </div>
  `}function $(c,V,A){document.querySelectorAll("[data-sup-sub]").forEach(b=>{b.addEventListener("click",()=>{a.state.supportSubTab=b.dataset.supSub,F(c,V,A)})})}function P(c){if(c.status==="RESOLVED"||c.status==="CLOSED")return'<span class="badge ok">HO\xC0N T\u1EA4T</span>';let V=new Date(c.sla_due_at).getTime();if(!Number.isFinite(V))return'<span class="badge">\u2014</span>';let A=Math.round((V-Date.now())/6e4);return A<0?`<span class="badge danger">QU\xC1 H\u1EA0N ${Math.abs(A)}p</span>`:A<=10?`<span class="badge warn">C\xD2N ${A}p</span>`:`<span class="badge info">C\xD2N ${A}p</span>`}async function F(c="all",V="all",A=""){if(a.state.supportSubTab==="kb")return T(c,V,A);if(a.state.supportSubTab==="sla")return M(c,V,A);let b=new URLSearchParams({status:c,category:V,search:A}),B=await i(`/support/summary?${b.toString()}`),y=B.stats||{},u=B.tickets||[],S=B.analytics||{top_intents:[],csat_distribution:[]};if(L=B.macros||[],a.state.supportSubTab==="analytics")return G(y,S,c,V,A);let g=r=>r==="HIGH"?'<span class="badge danger">HIGH</span>':r==="MEDIUM"?'<span class="badge warn">MEDIUM</span>':'<span class="badge info">LOW</span>',l=r=>r==="OPEN"?'<span class="badge warn">OPEN</span>':r==="IN_PROGRESS"?'<span class="badge info">IN_PROGRESS</span>':r==="RESOLVED"?'<span class="badge ok">RESOLVED</span>':'<span class="badge">CLOSED</span>';p(`
    ${I()}

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">AI DEFLECTION RATE (TIER 0)</div>
        <div class="kpi-value accent-green">${y.deflection_rate||0}%</div>
        <div class="kpi-sub">AI t\u1EF1 gi\u1EA3i quy\u1EBFt: <span class="cyan-val">${y.ai_resolved||0}/${y.total_ai_queries||0}</span> l\u01B0\u1EE3t h\u1ECFi</div>
        <div class="kpi-bar-track"><div class="kpi-bar-fill" style="width:${Math.min(100,y.deflection_rate||0)}%"></div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">T\u1EF6 L\u1EC6 \u0110\u1EA0T CAM K\u1EBET SLA</div>
        <div class="kpi-value cyan-val">${y.sla_compliance??100}%</div>
        <div class="kpi-sub">\u0111ang m\u1EDF: <b>${y.active_tickets||0}</b> \u2022 qu\xE1 h\u1EA1n: <b class="${y.sla_breached>0?"danger-txt":""}">${y.sla_breached||0}</b></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">\u0110I\u1EC2M H\xC0I L\xD2NG CSAT</div>
        <div class="kpi-value" style="color:#f5c542">${y.avg_csat?`${y.avg_csat} \u2605`:"\u2014"}</div>
        <div class="kpi-sub">tr\xEAn ${y.csat_count||0} l\u01B0\u1EE3t \u0111\xE1nh gi\xE1 (thang 5.0)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MTTR (PH\u1EA2N H\u1ED2I \u0110\u1EA6U TB)</div>
        <div class="kpi-value">${y.avg_mttr_min||0} <span style="font-size:15px">ph\xFAt</span></div>
        <div class="kpi-sub">t\u1ED5ng ${y.total_tickets||0} phi\u1EBFu \u2022 \u0111\xE3 xong ${y.resolved_tickets||0}</div>
      </div>
    </div>

    <div class="hud-box panel-pad" style="margin-top:14px;">
      <div class="toolbar">
        <select id="supStatusSelect" class="input-sm">
          <option value="all" ${c==="all"?"selected":""}>T\u1EA5t c\u1EA3 tr\u1EA1ng th\xE1i</option>
          <option value="OPEN" ${c==="OPEN"?"selected":""}>OPEN (M\u1EDBi)</option>
          <option value="IN_PROGRESS" ${c==="IN_PROGRESS"?"selected":""}>IN_PROGRESS (\u0110ang x\u1EED l\xFD)</option>
          <option value="RESOLVED" ${c==="RESOLVED"?"selected":""}>RESOLVED (\u0110\xE3 gi\u1EA3i quy\u1EBFt)</option>
          <option value="CLOSED" ${c==="CLOSED"?"selected":""}>CLOSED (\u0110\xE3 \u0111\xF3ng)</option>
        </select>
        <select id="supCatSelect" class="input-sm">
          <option value="all" ${V==="all"?"selected":""}>T\u1EA5t c\u1EA3 ph\xE2n lo\u1EA1i</option>
          <option value="PAYMENT" ${V==="PAYMENT"?"selected":""}>PAYMENT (N\u1EA1p ti\u1EC1n)</option>
          <option value="ACCOUNT" ${V==="ACCOUNT"?"selected":""}>ACCOUNT (T\xE0i kho\u1EA3n)</option>
          <option value="BUG" ${V==="BUG"?"selected":""}>BUG (L\u1ED7i k\u1EF9 thu\u1EADt)</option>
          <option value="REPORT" ${V==="REPORT"?"selected":""}>REPORT (T\u1ED1 c\xE1o)</option>
          <option value="OTHER" ${V==="OTHER"?"selected":""}>OTHER (Kh\xE1c)</option>
        </select>
        <input id="supSearchInput" class="input-sm" style="min-width:220px" placeholder="T\xECm m\xE3 SUP-..., ti\xEAu \u0111\u1EC1, ng\u01B0\u1EDDi ch\u01A1i..." value="${t(A)}" />
        <button id="supFilterBtn" class="btn btn-primary btn-sm">L\u1ECCC</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>M\xC3 PHI\u1EBEU</th>
              <th>NG\u01AF\u1EDCI CH\u01A0I</th>
              <th>PH\xC2N LO\u1EA0I / TI\xCAU \u0110\u1EC0</th>
              <th>\u01AFU TI\xCAN</th>
              <th>SLA</th>
              <th>TR\u1EA0NG TH\xC1I</th>
              <th>CSAT</th>
              <th>T\u1EA0O L\xDAC</th>
              <th>THAO T\xC1C</th>
            </tr>
          </thead>
          <tbody>
            ${u.length?u.map(r=>`
              <tr>
                <td><b class="cyan-val">${t(r.ticket_code)}</b><div class="muted" style="font-size:11px">${r.msg_count||0} tin nh\u1EAFn</div></td>
                <td><b>${t(r.user_name||r.username||"UID #"+r.user_id)}</b><div class="muted" style="font-size:11px">@${t(r.username||"\u2014")}</div></td>
                <td style="max-width:260px">
                  <span class="badge">${t(r.category)}</span>
                  <div style="margin-top:3px;font-weight:600">${t(r.subject)}</div>
                </td>
                <td>${g(r.priority)}</td>
                <td>${P(r)}</td>
                <td>${l(r.status)}</td>
                <td>${r.csat_rating?`<span style="color:#f5c542">${"\u2605".repeat(r.csat_rating)}</span>`:'<span class="muted">\u2014</span>'}</td>
                <td style="font-size:12px">${o(r.created_at)}</td>
                <td>
                  <button class="btn btn-primary btn-sm sup-open-btn" data-id="${r.id}">X\u1EEC L\xDD</button>
                </td>
              </tr>
            `).join(""):'<tr><td colspan="9" class="empty-state">&gt; ch\u01B0a c\xF3 phi\u1EBFu h\u1ED7 tr\u1EE3 n\xE0o ph\xF9 h\u1EE3p b\u1ED9 l\u1ECDc.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `),$(c,V,A);let d=()=>F(e("supStatusSelect")?.value||"all",e("supCatSelect")?.value||"all",e("supSearchInput")?.value||"");e("supFilterBtn")?.addEventListener("click",d),e("supStatusSelect")?.addEventListener("change",d),e("supCatSelect")?.addEventListener("change",d),e("supSearchInput")?.addEventListener("keydown",r=>{r.key==="Enter"&&d()}),document.querySelectorAll(".sup-open-btn").forEach(r=>{r.addEventListener("click",()=>H(Number(r.dataset.id)))})}async function T(c,V,A){let[b,B]=await Promise.all([i("/support/kb"),i("/support/macros")]),y=b.articles||[],u=B.macros||[];L=u,p(`
    ${I()}

    <div class="panel" style="margin-bottom:14px;">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px;">
        <h3>[ KHO TRI TH\u1EE8C AI TIER 0 (ADMIN D\u1EA0Y TR\u1EE2 L\xDD AI KH\xD4NG C\u1EA6N S\u1EECA CODE) ]</h3>
        <button id="supAddKbBtn" class="btn btn-primary btn-sm">+ D\u1EA0Y TRI TH\u1EE8C M\u1EDAI CHO AI</button>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:10px;">
        Khi ng\u01B0\u1EDDi ch\u01A1i h\u1ECFi trong game, Tr\u1EE3 l\xFD AI t\u1EF1 \u0111\u1ED9ng \u0111\u1ED1i kh\u1EDBp t\u1EEB kh\xF3a t\u1EA1i \u0111\xE2y v\xE0 tr\u1EA3 l\u1EDDi t\u1EE9c th\xEC (ghi nh\u1EADn l\u01B0\u1EE3t d\xF9ng <code>hit_count</code> \u0111\u1EC3 \u0111o hi\u1EC7u qu\u1EA3).
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>TI\xCAU \u0110\u1EC0 / DANH M\u1EE4C</th>
              <th>T\u1EEA KH\xD3A K\xCDCH HO\u1EA0T</th>
              <th>C\xC2U TR\u1EA2 L\u1EDCI C\u1EE6A AI</th>
              <th>L\u01AF\u1EE2T D\xD9NG</th>
              <th>TR\u1EA0NG TH\xC1I</th>
              <th>THAO T\xC1C</th>
            </tr>
          </thead>
          <tbody>
            ${y.map(l=>`
              <tr>
                <td><b>${t(l.title)}</b><div><span class="badge">${t(l.category)}</span></div></td>
                <td style="max-width:190px;font-size:12px;color:var(--cyan)">${t(l.keywords)}</td>
                <td style="max-width:300px;font-size:12px">${t(l.answer.slice(0,140))}${l.answer.length>140?"\u2026":""}</td>
                <td><b class="accent-green">${l.hit_count||0}</b></td>
                <td>${l.is_active?'<span class="badge ok">B\u1EACT</span>':'<span class="badge">T\u1EAET</span>'}</td>
                <td class="actions-cell">
                  <button class="btn btn-ghost btn-sm kb-edit-btn" data-id="${l.id}">S\u1EECA</button>
                  <button class="btn btn-danger btn-sm kb-del-btn" data-id="${l.id}">X\xD3A</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px;">
        <h3>[ M\u1EAAU PH\u1EA2N H\u1ED2I NHANH (MACROS) CHO NH\xC2N VI\xCAN CSKH ]</h3>
        <button id="supAddMacroBtn" class="btn btn-primary btn-sm">+ TH\xCAM M\u1EAAU PH\u1EA2N H\u1ED2I</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>T\xCAN M\u1EAAU</th>
              <th>PH\xC2N LO\u1EA0I</th>
              <th>N\u1ED8I DUNG CH\xC8N 1-CLICK</th>
              <th>THAO T\xC1C</th>
            </tr>
          </thead>
          <tbody>
            ${u.map(l=>`
              <tr>
                <td><b>${t(l.title)}</b></td>
                <td><span class="badge">${t(l.category)}</span></td>
                <td style="font-size:12px">${t(l.content)}</td>
                <td class="actions-cell">
                  <button class="btn btn-ghost btn-sm mac-edit-btn" data-id="${l.id}">S\u1EECA</button>
                  <button class="btn btn-danger btn-sm mac-del-btn" data-id="${l.id}">X\xD3A</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),$(c,V,A);let S=(l=null)=>{h(l?"S\u1EECA TRI TH\u1EE8C AI":"D\u1EA0Y TRI TH\u1EE8C M\u1EDAI CHO TR\u1EE2 L\xDD AI",`
      <form id="kbForm">
        <div class="form-grid-2">
          <div class="field"><label>TI\xCAU \u0110\u1EC0 B\xC0I TRI TH\u1EE8C</label><input id="kbTitle" value="${t(l?.title||"")}" required /></div>
          <div class="field"><label>DANH M\u1EE4C</label>
            <select id="kbCat">
              ${["GENERAL","PAYMENT","GAMEPLAY","ACCOUNT","TECH"].map(d=>`<option value="${d}" ${l?.category===d?"selected":""}>${d}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>T\u1EEA KH\xD3A K\xCDCH HO\u1EA0T (c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y, kh\xF4ng c\u1EA7n d\u1EA5u)</label>
          <input id="kbKeywords" value="${t(l?.keywords||"")}" placeholder="VD: tinh cau, cap 2, lv2, xay nha" required />
        </div>
        <div class="field"><label>N\u1ED8I DUNG AI S\u1EBC TR\u1EA2 L\u1EDCI NG\u01AF\u1EDCI CH\u01A0I</label>
          <textarea id="kbAnswer" rows="4" required>${t(l?.answer||"")}</textarea>
        </div>
        <div style="display:flex;gap:16px;margin-bottom:12px;font-size:12.5px;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input id="kbActive" type="checkbox" style="width:auto" ${l?l.is_active?"checked":"":"checked"} /> K\xEDch ho\u1EA1t b\xE0i tri th\u1EE9c n\xE0y</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input id="kbEsc" type="checkbox" style="width:auto" ${l?.escalate_allowed?"checked":""} /> Hi\u1EC7n th\xEAm n\xFAt chuy\u1EC3n phi\u1EBFu Admin</label>
        </div>
        <button type="submit" class="btn btn-primary btn-block">L\u01AFU V\xC0O KHO TRI TH\u1EE8C AI</button>
      </form>
    `),e("kbForm").onsubmit=async d=>{d.preventDefault();let r=await i("/support/kb",{method:"POST",body:JSON.stringify({id:l?.id||null,title:e("kbTitle").value,category:e("kbCat").value,keywords:e("kbKeywords").value,answer:e("kbAnswer").value,is_active:e("kbActive").checked?1:0,escalate_allowed:e("kbEsc").checked?1:0})});r.success?(n("\u0110\xE3 c\u1EADp nh\u1EADt Kho Tri Th\u1EE9c AI! Tr\u1EE3 l\xFD trong game \u0111\xE3 \xE1p d\u1EE5ng ngay."),m(),T(c,V,A)):n(r.message||"L\u1ED7i l\u01B0u","error")}},g=(l=null)=>{h(l?"S\u1EECA M\u1EAAU PH\u1EA2N H\u1ED2I NHANH":"TH\xCAM M\u1EAAU PH\u1EA2N H\u1ED2I NHANH (MACRO)",`
      <form id="macForm">
        <div class="form-grid-2">
          <div class="field"><label>T\xCAN M\u1EAAU</label><input id="macTitle" value="${t(l?.title||"")}" required /></div>
          <div class="field"><label>PH\xC2N LO\u1EA0I</label>
            <select id="macCat">
              ${["PAYMENT","ACCOUNT","BUG","REPORT","GENERAL"].map(d=>`<option value="${d}" ${l?.category===d?"selected":""}>${d}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>N\u1ED8I DUNG M\u1EAAU</label><textarea id="macContent" rows="4" required>${t(l?.content||"")}</textarea></div>
        <button type="submit" class="btn btn-primary btn-block">L\u01AFU M\u1EAAU PH\u1EA2N H\u1ED2I</button>
      </form>
    `),e("macForm").onsubmit=async d=>{d.preventDefault();let r=await i("/support/macros",{method:"POST",body:JSON.stringify({id:l?.id||null,title:e("macTitle").value,category:e("macCat").value,content:e("macContent").value})});r.success?(n("\u0110\xE3 l\u01B0u m\u1EABu ph\u1EA3n h\u1ED3i nhanh!"),m(),T(c,V,A)):n(r.message||"L\u1ED7i l\u01B0u","error")}};e("supAddKbBtn")?.addEventListener("click",()=>S(null)),document.querySelectorAll(".kb-edit-btn").forEach(l=>l.addEventListener("click",()=>S(y.find(d=>d.id===Number(l.dataset.id))))),document.querySelectorAll(".kb-del-btn").forEach(l=>l.addEventListener("click",async()=>{confirm("X\xF3a b\xE0i tri th\u1EE9c AI n\xE0y?")&&(await i(`/support/kb/${l.dataset.id}`,{method:"DELETE"}),n("\u0110\xE3 x\xF3a b\xE0i tri th\u1EE9c AI!"),T(c,V,A))})),e("supAddMacroBtn")?.addEventListener("click",()=>g(null)),document.querySelectorAll(".mac-edit-btn").forEach(l=>l.addEventListener("click",()=>g(u.find(d=>d.id===Number(l.dataset.id))))),document.querySelectorAll(".mac-del-btn").forEach(l=>l.addEventListener("click",async()=>{confirm("X\xF3a m\u1EABu ph\u1EA3n h\u1ED3i nhanh n\xE0y?")&&(await i(`/support/macros/${l.dataset.id}`,{method:"DELETE"}),n("\u0110\xE3 x\xF3a m\u1EABu ph\u1EA3n h\u1ED3i!"),T(c,V,A))}))}async function M(c,V,A){let B=(await i("/support/sla-rules")).rules||[];p(`
    ${I()}

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px;">
        <h3>[ C\u1EA4U H\xCCNH LU\u1EACT SLA &amp; T\u1EF0 \u0110\u1ED8NG \u0110\u1ECANH TUY\u1EBEN \u01AFU TI\xCAN (AUTO-TRIAGE) ]</h3>
        <button id="saveSlaRulesBtn" class="btn btn-primary btn-sm">L\u01AFU C\u1EA4U H\xCCNH SLA</button>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:12px;">
        Khi ng\u01B0\u1EDDi ch\u01A1i t\u1EA1o phi\u1EBFu m\u1EDBi, h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED9ng g\xE1n M\u1EE9c \u01AFu Ti\xEAn, \u0111\u1EBFm ng\u01B0\u1EE3c th\u1EDDi h\u1EA1n SLA (ph\xFAt) v\xE0 g\u1EEDi Tin nh\u1EAFn x\xE1c nh\u1EADn t\u1EF1 \u0111\u1ED9ng theo b\u1EA3ng d\u01B0\u1EDBi \u0111\xE2y.
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>M\xC3 LO\u1EA0I</th>
              <th>T\xCAN HI\u1EC2N TH\u1ECA</th>
              <th>M\u1EE8C \u01AFU TI\xCAN</th>
              <th>CAM K\u1EBET SLA (PH\xDAT)</th>
              <th>TIN NH\u1EAEN X\xC1C NH\u1EACN T\u1EF0 \u0110\u1ED8NG</th>
            </tr>
          </thead>
          <tbody id="slaRulesBody">
            ${B.map(y=>`
              <tr data-cat="${t(y.category)}">
                <td><b class="cyan-val">${t(y.category)}</b></td>
                <td><input class="input-sm sla-label" value="${t(y.label)}" style="width:170px" /></td>
                <td>
                  <select class="input-sm sla-prio">
                    <option value="HIGH" ${y.priority==="HIGH"?"selected":""}>HIGH (Kh\u1EA9n c\u1EA5p)</option>
                    <option value="MEDIUM" ${y.priority==="MEDIUM"?"selected":""}>MEDIUM (Trung b\xECnh)</option>
                    <option value="LOW" ${y.priority==="LOW"?"selected":""}>LOW (Th\u1EA5p)</option>
                  </select>
                </td>
                <td><input class="input-sm sla-min" type="number" min="5" max="1440" value="${Number(y.sla_minutes||60)}" style="width:90px" /></td>
                <td><input class="input-sm sla-auto" value="${t(y.auto_reply||"")}" style="width:100%;min-width:240px" /></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `),$(c,V,A),e("saveSlaRulesBtn")?.addEventListener("click",async()=>{let y=[];document.querySelectorAll("#slaRulesBody tr").forEach(S=>{y.push({category:S.dataset.cat,label:S.querySelector(".sla-label").value,priority:S.querySelector(".sla-prio").value,sla_minutes:Number(S.querySelector(".sla-min").value||60),auto_reply:S.querySelector(".sla-auto").value})});let u=await i("/support/sla-rules",{method:"PUT",body:JSON.stringify({rules:y})});u.success?n("\u0110\xE3 l\u01B0u lu\u1EADt SLA & Auto-Triage! \xC1p d\u1EE5ng ngay cho c\xE1c phi\u1EBFu m\u1EDBi."):n(u.message||"L\u1ED7i l\u01B0u SLA","error")})}function G(c,V,A,b,B){let y=V.top_intents||[],u=Math.max(1,...y.map(l=>Number(l.cnt||0))),S=new Map((V.csat_distribution||[]).map(l=>[Number(l.star),Number(l.cnt)])),g=Math.max(1,Number(c.csat_count||0));p(`
    ${I()}

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
      <div class="panel">
        <div class="panel-head">
          <h3>[ TOP CH\u1EE6 \u0110\u1EC0 NG\u01AF\u1EDCI CH\u01A0I H\u1ECEI TR\u1EE2 L\xDD AI ]</h3>
          <span class="muted">t\u1EEB support_ai_logs</span>
        </div>
        ${y.length?y.map(l=>{let d=Math.round(Number(l.cnt)/u*100),r=Number(l.cnt)>0?Math.round(Number(l.resolved_cnt)/Number(l.cnt)*100):0;return`
            <div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <b class="cyan-val">${t(l.intent)}</b>
                <span><b>${l.cnt}</b> l\u01B0\u1EE3t \u2022 AI t\u1EF1 x\u1EED l\xFD: <b class="accent-green">${r}%</b></span>
              </div>
              <div class="kpi-bar-track"><div class="kpi-bar-fill" style="width:${d}%"></div></div>
            </div>
          `}).join(""):'<div class="empty-state">&gt; ch\u01B0a c\xF3 d\u1EEF li\u1EC7u c\xE2u h\u1ECFi AI.</div>'}
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>[ PH\xC2N B\u1ED4 \u0110\xC1NH GI\xC1 H\xC0I L\xD2NG CSAT (1\u20135 \u2605) ]</h3>
          <span class="cyan-val">TB: ${c.avg_csat?`${c.avg_csat} \u2605`:"\u2014"}</span>
        </div>
        ${[5,4,3,2,1].map(l=>{let d=S.get(l)||0,r=c.csat_count?Math.round(d/g*100):0;return`
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;font-size:12.5px;">
              <span style="width:58px;color:#f5c542;font-weight:700">${l} \u2605</span>
              <div class="kpi-bar-track" style="flex:1;margin:0"><div class="kpi-bar-fill" style="width:${r}%;background:${l>=4?"var(--green)":l===3?"#f5c542":"var(--red)"}"></div></div>
              <span style="width:74px;text-align:right">${d} (${r}%)</span>
            </div>
          `}).join("")}
      </div>
    </div>
  `),$(A,b,B)}async function H(c){h("\u0110ANG T\u1EA2I PHI\u1EBEU H\u1ED6 TR\u1EE2...",'<div class="empty-state">&gt; \u0111ang \u0111\u1ECDc telemetry &amp; l\u1ECBch s\u1EED h\u1ED9i tho\u1EA1i...</div>');let V=await i(`/support/tickets/${c}`);if(!V?.success||!V.ticket){h("L\u1ED6I",`<div class="error-box">${t(V?.message||"Kh\xF4ng t\xECm th\u1EA5y phi\u1EBFu!")}</div>`);return}let A=V.ticket,b=V.messages||[],B=A.telemetry||{},y=`
    <div style="background:#081018;border:1px solid #1e3a52;border-radius:6px;padding:10px 12px;margin-bottom:10px;font-size:12px;">
      <div style="color:#38bdf8;font-weight:700;margin-bottom:6px;">[ AUTO-TELEMETRY SNAPSHOT ]</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 14px;">
        <div>Ng\u01B0\u1EDDi ch\u01A1i: <b>${t(A.user_name||A.username)}</b> (ID #${A.user_id})</div>
        <div>Ecoin hi\u1EC7n t\u1EA1i: <b class="accent-green">${s(A.user_ecoin??B.server_ecoin)}</b></div>
        <div>Scene / M\xE0n h\xECnh: <span class="cyan-val">${t(B.scene||"\u2014")}</span> (${t(B.resolution||"\u2014")})</div>
        <div>Ping / Socket: <span class="cyan-val">${B.ping_ms??"\u2014"} ms</span> \u2022 ${B.socket_connected?"OK":"OFF"}</div>
        <div style="grid-column:1 / -1;">\u0110\u01A1n n\u1EA1p g\u1EA7n nh\u1EA5t: ${B.latest_order?`<b>#${t(B.latest_order.order_code)}</b> (${t(B.latest_order.transfer_code)}) \u2014 <span class="cyan-val">${t(B.latest_order.status)}</span>${B.latest_order.exception_reason?` <span class="badge danger">${t(B.latest_order.exception_reason)}</span>`:""}`:'<span class="muted">Kh\xF4ng c\xF3</span>'}</div>
      </div>
    </div>
  `,u=`
    <div style="background:#0c1926;border:1px solid #224461;border-radius:6px;padding:8px 10px;margin-bottom:10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;">
      <span style="color:#f5c542;font-weight:700;">X\u1EEC L\xDD 1-CLICK:</span>
      <input id="supCompAmount" class="input-sm" type="number" min="1000" step="1000" placeholder="S\u1ED1 Ecoin b\xF9..." style="width:125px" />
      <button type="button" id="supCompBtn" class="btn btn-primary btn-sm">C\u1ED8NG B\xD9 ECOIN + G\u1EECI BI\xCAN LAI</button>
      <button type="button" id="supUnmuteBtn" class="btn btn-ghost btn-sm">G\u1EE0 C\u1EA4M CHAT</button>
      <button type="button" id="supCopilotBtn" class="btn btn-secondary btn-sm" style="margin-left:auto;">AI COPILOT SO\u1EA0N TR\u1EA2 L\u1EDCI</button>
    </div>
  `,S=b.map(l=>{let d=l.sender_role==="ADMIN"?"#22c55e":l.sender_role==="USER"?"#38bdf8":"#f5c542",r=l.sender_role==="ADMIN"?"rgba(34,197,94,0.08)":l.sender_role==="USER"?"rgba(56,189,248,0.08)":"rgba(245,197,66,0.08)";return`
      <div style="border-left:3px solid ${d};background:${r};padding:7px 10px;border-radius:4px;margin-bottom:7px;">
        <div style="font-size:11px;color:${d};font-weight:700;margin-bottom:2px;">
          [${t(l.sender_role)}] ${t(l.sender_name||"")} \u2022 ${o(l.created_at)}
        </div>
        <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.45;">${t(l.message)}</div>
      </div>
    `}).join("");h(`PHI\u1EBEU ${A.ticket_code} \u2022 ${A.priority} \u2022 ${A.status}`,`
    <div style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <div>
        <div style="font-weight:700;font-size:14px;">${t(A.subject)}</div>
        <div class="muted" style="font-size:11.5px;">Ph\xE2n lo\u1EA1i: ${t(A.category)} \u2022 SLA: ${A.sla_minutes}p \u2022 ${A.csat_rating?`CSAT: ${"\u2605".repeat(A.csat_rating)}`:"Ch\u01B0a \u0111\xE1nh gi\xE1"}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="btn btn-ghost btn-sm sup-st-btn" data-st="IN_PROGRESS">\u0110ANG X\u1EEC L\xDD</button>
        <button class="btn btn-primary btn-sm sup-st-btn" data-st="RESOLVED">\u2713 \u0110\xC3 GI\u1EA2I QUY\u1EBET (M\u1EDCI CSAT)</button>
        <button class="btn btn-danger btn-sm sup-st-btn" data-st="CLOSED">\u0110\xD3NG PHI\u1EBEU</button>
      </div>
    </div>

    ${y}
    ${u}

    <div id="adminSupMsgList" style="max-height:210px;overflow-y:auto;padding-right:4px;margin-bottom:10px;">
      ${S}
    </div>

    ${L.length?`
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
        <select id="adminSupMacroSel" class="input-sm" style="flex:1;font-size:12px;">
          <option value="">-- Ch\xE8n nhanh M\u1EABu Ph\u1EA3n H\u1ED3i (Macro) --</option>
          ${L.map(l=>`<option value="${t(l.content)}">[${t(l.category)}] ${t(l.title)}</option>`).join("")}
        </select>
      </div>
    `:""}

    <form id="adminSupReplyForm" style="display:flex;gap:8px;">
      <textarea id="adminSupReplyInput" class="input-sm" rows="2" style="flex:1;resize:vertical;" placeholder="Nh\u1EADp c\xE2u tr\u1EA3 l\u1EDDi ho\u1EB7c b\u1EA5m 'AI Copilot So\u1EA1n Tr\u1EA3 L\u1EDDi'..." required></textarea>
      <button type="submit" class="btn btn-primary btn-sm">G\u1EECI PH\u1EA2N H\u1ED2I</button>
    </form>
  `);let g=e("adminSupMsgList");g&&(g.scrollTop=g.scrollHeight),e("adminSupMacroSel")?.addEventListener("change",l=>{l.target.value&&e("adminSupReplyInput")&&(e("adminSupReplyInput").value=l.target.value,l.target.value="")}),e("supCopilotBtn")?.addEventListener("click",async()=>{let l=e("supCopilotBtn");l.disabled=!0,l.textContent="AI \u0111ang so\u1EA1n...";let d=await i(`/support/tickets/${c}/copilot-draft`,{method:"POST"});d?.success&&d.draft&&e("adminSupReplyInput")?(e("adminSupReplyInput").value=d.draft,n("AI Copilot \u0111\xE3 so\u1EA1n xong g\u1EE3i \xFD d\u1EF1a tr\xEAn d\u1EEF li\u1EC7u th\u1EADt c\u1EE7a ng\u01B0\u1EDDi ch\u01A1i!")):n(d?.message||"L\u1ED7i AI Copilot","error"),l.disabled=!1,l.textContent="AI COPILOT SO\u1EA0N TR\u1EA2 L\u1EDCI"}),e("supCompBtn")?.addEventListener("click",async()=>{let l=Number(e("supCompAmount")?.value||0);if(!l||l<=0)return n("Nh\u1EADp s\u1ED1 Ecoin c\u1EA7n c\u1ED9ng b\xF9!","error");if(!confirm(`X\xE1c nh\u1EADn c\u1ED9ng b\xF9 +${l.toLocaleString("vi-VN")} Ecoin cho ${A.user_name||A.username} v\xE0 g\u1EEDi bi\xEAn lai v\xE0o phi\u1EBFu?`))return;let d=await i(`/support/tickets/${c}/action`,{method:"POST",body:JSON.stringify({action:"compensate_ecoin",amount:l,reason:`\u0110\u1ED1i so\xE1t phi\u1EBFu ${A.ticket_code}`})});d?.success?(n(d.message),H(c),f("support",{silent:!0})):n(d?.message||"L\u1ED7i c\u1ED9ng b\xF9 Ecoin","error")}),e("supUnmuteBtn")?.addEventListener("click",async()=>{if(!confirm(`G\u1EE1 tr\u1EA1ng th\xE1i c\u1EA5m chat cho ${A.user_name||A.username}?`))return;let l=await i(`/support/tickets/${c}/action`,{method:"POST",body:JSON.stringify({action:"unmute_user"})});l?.success?(n(l.message),H(c)):n(l?.message||"L\u1ED7i g\u1EE1 c\u1EA5m chat","error")}),document.querySelectorAll(".sup-st-btn").forEach(l=>{l.addEventListener("click",async()=>{let d=l.dataset.st,r=await i(`/support/tickets/${c}/status`,{method:"PATCH",body:JSON.stringify({status:d})});r?.success?(n(`\u0110\xE3 chuy\u1EC3n phi\u1EBFu ${A.ticket_code} sang ${d}`),H(c),f("support",{silent:!0})):n(r?.message||"L\u1ED7i c\u1EADp nh\u1EADt tr\u1EA1ng th\xE1i","error")})}),e("adminSupReplyForm")?.addEventListener("submit",async l=>{l.preventDefault();let r=(e("adminSupReplyInput")?.value||"").trim();if(!r)return;let v=await i(`/support/tickets/${c}/reply`,{method:"POST",body:JSON.stringify({message:r})});v?.success?(n(`\u0110\xE3 g\u1EEDi ph\u1EA3n h\u1ED3i t\u1EDBi ${A.user_name||A.username}!`),H(c),f("support",{silent:!0})):n(v?.message||"Kh\xF4ng th\u1EC3 g\u1EEDi ph\u1EA3n h\u1ED3i","error")})}return{renderSupport:F,openSupportTicketModal:H}}function mn(a){let{$:e,esc:t,fmtMoney:s,fmtDate:o,showToast:n,api:i,openModal:h,closeModal:m,setTabHtml:p}=a,f=null,L={ruby:{light:"#ff9b70",mid:"#ef233c",dark:"#800f2f",pip:"#fff8f0"},gold:{light:"#fde68a",mid:"#f59e0b",dark:"#92400e",pip:"#fffbeb"},emerald:{light:"#6ee7b7",mid:"#10b981",dark:"#065f46",pip:"#ecfdf5"},sapphire:{light:"#93c5fd",mid:"#2563eb",dark:"#1e3a8a",pip:"#eff6ff"},obsidian:{light:"#64748b",mid:"#1e293b",dark:"#020617",pip:"#38bdf8"},ivory:{light:"#ffffff",mid:"#e7e5e4",dark:"#a8a29e",pip:"#1c1917"}},I={none:"linear-gradient(110deg, rgba(15,23,42,0.92), rgba(30,41,59,0.72))",snow:"linear-gradient(110deg, rgba(12,25,48,0.92), rgba(56,189,248,0.34))",peach:"linear-gradient(110deg, rgba(45,15,32,0.90), rgba(244,114,182,0.36))",both:"linear-gradient(110deg, rgba(24,24,52,0.90), rgba(167,139,250,0.36))",tet:"linear-gradient(110deg, rgba(55,14,14,0.92), rgba(245,158,11,0.38))",midautumn:"linear-gradient(110deg, rgba(38,20,10,0.92), rgba(251,146,60,0.38))",national:"linear-gradient(110deg, rgba(58,12,16,0.92), rgba(239,68,68,0.35))",womens:"linear-gradient(110deg, rgba(46,16,42,0.90), rgba(232,121,249,0.34))",lotus:"linear-gradient(110deg, rgba(10,40,36,0.90), rgba(52,211,153,0.32))",teachers:"linear-gradient(110deg, rgba(20,30,52,0.92), rgba(250,204,21,0.30))"};function $(u){let S=Math.max(0,Math.floor(Number(u||0))),g=Math.floor(S/60),l=S%60;return g>0?`${g}p ${String(l).padStart(2,"0")}s`:`${l}s`}function P(u){if(!u)return"Ch\u01B0a \u0111\u1EB7t m\u1ED1c gi\u1EDD";let S=new Date(u).getTime()-Date.now();return S<=0?"\u0110\xE3 \u0111\u1EBFn m\u1ED1c d\u1EF1 ki\u1EBFn":`C\xF2n ~${Math.ceil(S/6e4)} ph\xFAt (${new Date(u).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})})`}function F(u){let S=document.querySelector(".sidebar-meta .meta-row:last-child span:last-child");!S||!u||(u.mode==="MAINTENANCE"?(S.className="err-txt",S.textContent="[MAINTENANCE]"):u.mode==="DRAINING"?(S.className="warn-txt",S.textContent="[DRAINING]"):(S.className="ok-txt",S.textContent="[ONLINE]"))}function T(u,S,g="M\u1EB7c \u0111\u1ECBnh"){let l=(u||[]).find(d=>String(d.id)===String(S));return l?l.name||l.label||l.id:S||g}function M(u,S,g="image_url"){let l=(u||[]).find(r=>String(r.id)===String(S));if(!l)return"";let d=l[g]||l.day_url||l.image_url||"";return d?l.version?`${d}${d.includes("?")?"&":"?"}v=${l.version}`:d:""}function G(u={}){let S=String(u?.dice_skin||"ruby");return S==="custom"?{light:u.dice_custom_light||"#ff9b70",mid:u.dice_custom_mid||"#ef233c",dark:u.dice_custom_dark||"#800f2f",pip:u.dice_custom_pip||"#fff8f0"}:L[S]||L.ruby}function H({label:u,value:S,sub:g="",bgUrl:l="",tint:d="",badgeHtml:r=""}){let v=l?t(l):"";return`
      <div class="lo-visual-tile" style="${v?`background-image: linear-gradient(95deg, rgba(2,6,23,0.92) 0%, rgba(2,6,23,0.72) 52%, rgba(2,6,23,0.22) 100%), url('${v}');`:`background: ${d||"linear-gradient(110deg, rgba(15,23,42,0.88), rgba(30,41,59,0.62))"};`}">
        <div class="lo-visual-body">
          <div class="lo-visual-label">${t(u)}</div>
          <div class="lo-visual-val">${t(S)}</div>
          ${g?`<div class="lo-visual-sub">${t(g)}</div>`:""}
        </div>
        ${r?`<div class="lo-visual-right">${r}</div>`:""}
      </div>
    `}async function c(){let u=await i("/liveops/overview");if(!u?.success){p(`<div class="error-box">[ERR] ${t(u?.message||"Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u LiveOps")}</div>`);return}f=u;let S=u.state||{},g=u.radar||{},l=u.releases||[],d=u.catalogs||{},r=a.state.liveOpsSubTab||"radar";F(S);let v=S.mode==="MAINTENANCE"?"lo-mode-maint":S.mode==="DRAINING"?"lo-mode-drain":"lo-mode-online",x=S.mode==="MAINTENANCE"?"\u0110ANG B\u1EA2O TR\xCC (MAINTENANCE)":S.mode==="DRAINING"?"CH\u1EDC R\xDAT TR\u1EACN (DRAINING)":"HO\u1EA0T \u0110\u1ED8NG B\xCCNH TH\u01AF\u1EDCNG (ONLINE)",k=S.pending_release_id?l.find(q=>q.id===S.pending_release_id):null,w=`
      <div class="panel hud-box lo-banner ${v}">
        <div class="lo-banner-left">
          <div class="lo-mode-row">
            <span class="lo-dot"></span>
            <strong class="lo-mode-title">${x}</strong>
            <span class="badge badge-cyan">PHI\xCAN B\u1EA2N LIVE: ${t(S.active_release_code||"v1.0")}</span>
            ${S.allow_admin_bypass?'<span class="badge badge-ok">ADMIN BYPASS: B\u1EACT</span>':""}
          </div>
          <div class="lo-mode-sub">
            ${S.mode==="ONLINE"?`\u0110ang ch\u1EA1y g\xF3i <b>${t(S.active_release_title||"Phi\xEAn b\u1EA3n hi\u1EC7n t\u1EA1i")}</b> \u2022 \u0110ang \u0111\u1EA5u: <b>${g.active_matches_count||0}</b> tr\u1EADn \u2022 Online: <b>${g.total_online_users||0}</b> ng\u01B0\u1EDDi.`:`${t(S.title||"")}${S.message?` \u2014 ${t(S.message)}`:""} \u2022 D\u1EF1 ki\u1EBFn: <b>${t(P(S.eta_at))}</b>${S.mode==="DRAINING"?` \u2022 Khi h\u1EBFt tr\u1EADn s\u1EBD: <b>${S.drain_auto_action==="PUBLISH_RELEASE"?`T\u1EF1 \u0111\u1ED3ng b\u1ED9 ${t(k?.version_code||"phi\xEAn m\u1EDBi")}`:"T\u1EF1 chuy\u1EC3n sang B\u1EA2O TR\xCC"}</b>`:""}`}
          </div>
        </div>
        <div class="lo-banner-actions">
          <button class="btn ${S.mode==="ONLINE"?"btn-primary":"btn-ghost"} btn-sm lo-btn-dot" data-lo-act="quick-online">
            <span class="lo-mini-dot lo-mini-green"></span>M\u1EDE ONLINE
          </button>
          <button class="btn ${S.mode==="DRAINING"?"btn-warn":"btn-ghost"} btn-sm lo-btn-dot" data-lo-act="open-drain-modal">
            <span class="lo-mini-dot lo-mini-amber"></span>CH\u1EDC R\xDAT TR\u1EACN
          </button>
          <button class="btn ${S.mode==="MAINTENANCE"?"btn-danger":"btn-ghost"} btn-sm lo-btn-dot" data-lo-act="open-maint-modal">
            <span class="lo-mini-dot lo-mini-red"></span>B\u1EA2O TR\xCC NGAY
          </button>
        </div>
      </div>

      <div class="subtab-bar" style="margin:14px 0">
        <button class="btn ${r==="radar"?"btn-primary":"btn-ghost"} btn-sm" data-lo-sub="radar">
          01. Radar Ng\u01B0\u1EDDi Ch\u01A1i &amp; B\u1EA3o Tr\xEC (${g.active_matches_count||0} tr\u1EADn \u0111ang \u0111\u1EA5u)
        </button>
        <button class="btn ${r==="releases"?"btn-primary":"btn-ghost"} btn-sm" data-lo-sub="releases">
          02. Phi\xEAn Ph\xE1t H\xE0nh \u2014 \u0110\u1ED3ng B\u1ED9 1 L\u1EA7n (${l.length} phi\xEAn)
        </button>
      </div>
    `,E="";if(r==="radar"){let q=g.ready_for_maintenance?'<span class="ok-txt">S\u1EB5n s\xE0ng n\xE2ng c\u1EA5p ngay (0 tr\u1EADn \u0111ang \u0111\xE1nh)</span>':`<span class="warn-txt">C\xF2n ${g.active_matches_count} tr\u1EADn \u0111ang \u0111\xE1nh \u2014 n\xEAn b\u1EADt Ch\u1EDD R\xFAt Tr\u1EADn</span>`,K=(g.active_matches||[]).length===0?'<div class="empty-state">&gt; Kh\xF4ng c\xF3 tr\u1EADn \u0111\u1EA5u n\xE0o \u0111ang di\u1EC5n ra. M\xE1y ch\u1EE7 ho\xE0n to\xE0n s\u1EA1ch \u0111\u1EC3 b\u1EA3o tr\xEC ho\u1EB7c \u0111\u1ED3ng b\u1ED9 b\u1EA3n c\u1EADp nh\u1EADt.</div>':`
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PH\xD2NG</th>
                  <th>CH\u1EBE \u0110\u1ED8</th>
                  <th>B\u1EA2N \u0110\u1ED2 (SNAPSHOT)</th>
                  <th>V\xD2NG / PHA</th>
                  <th>NG\u01AF\u1EDCI CH\u01A0I TRONG TR\u1EACN</th>
                  <th>TH\u1EDCI GIAN</th>
                  <th>THAO T\xC1C</th>
                </tr>
              </thead>
              <tbody>
                ${g.active_matches.map(te=>`
                  <tr>
                    <td><b class="cyan-val">#${te.room_id}</b></td>
                    <td><span class="badge">${t(te.match_mode)}</span></td>
                    <td>${t(te.map_name)} <span class="muted">(v${te.release_version})</span></td>
                    <td>V\xF2ng <b>${te.turn_number}</b> \u2022 <span class="muted">${t(te.phase)}</span></td>
                    <td>
                      <div class="lo-player-chips">
                        ${(te.players||[]).map(le=>`
                          <span class="lo-chip ${le.is_bot_controlled?"lo-chip-bot":le.is_connected?"lo-chip-on":"lo-chip-off"}">
                            ${le.is_bot_controlled?"[BOT]":le.is_connected?"[ON]":"[OFF]"} ${t(le.name)}
                          </span>
                        `).join("")}
                      </div>
                    </td>
                    <td>${$(te.elapsed_sec)}</td>
                    <td>
                      <button class="btn btn-danger btn-xs" data-lo-act="abort-match" data-room-id="${te.room_id}">
                        \u0110\xF3ng an to\xE0n
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `,X=(g.waiting_rooms||[]).length===0?'<div class="empty-state">&gt; Kh\xF4ng c\xF3 ph\xF2ng ch\u1EDD n\xE0o \u0111ang m\u1EDF.</div>':`
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PH\xD2NG</th>
                  <th>KHU V\u1EF0C</th>
                  <th>CH\u1EBE \u0110\u1ED8</th>
                  <th>M\u1EE8C C\u01AF\u1EE2C</th>
                  <th>CH\u1EE6 PH\xD2NG</th>
                  <th>S\u0128 S\u1ED0</th>
                  <th>TR\u1EA0NG TH\xC1I M\u1EDE TR\u1EACN</th>
                </tr>
              </thead>
              <tbody>
                ${g.waiting_rooms.map(te=>`
                  <tr>
                    <td><b>#${te.id}</b></td>
                    <td>${t(te.room_type)}</td>
                    <td>${t(te.match_mode)}</td>
                    <td class="accent-green">${s(te.bet_ecoin)}</td>
                    <td>${t(te.host_name)}</td>
                    <td>${te.live_players}/${te.max_players}</td>
                    <td>
                      ${S.mode==="ONLINE"?'<span class="badge badge-ok">Cho ph\xE9p b\u1EAFt \u0111\u1EA7u</span>':'<span class="badge badge-warn">\u0110\xC3 KH\xD3A B\u1EAET \u0110\u1EA6U</span>'}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;E=`
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">T\u1ED4NG NG\u01AF\u1EDCI CH\u01A0I ONLINE</div>
            <div class="kpi-value cyan-val">${g.total_online_users||0}</div>
            <div class="kpi-sub">theo k\u1EBFt n\u1ED1i Socket th\u1EDDi gian th\u1EF1c</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">\u0110ANG \u0110\xC1NH TR\u1EACN (C\u1EA6N B\u1EA2O V\u1EC6)</div>
            <div class="kpi-value ${(g.active_matches_count||0)>0?"warn-txt":"accent-green"}">
              ${g.active_matches_count||0} <span class="muted">tr\u1EADn</span>
            </div>
            <div class="kpi-sub">${g.in_match_users||0} ng\u01B0\u1EDDi \u0111ang trong v\xE1n \u2022 ${q}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">\u0110ANG NG\u1ED2I PH\xD2NG CH\u1EDC</div>
            <div class="kpi-value">${g.waiting_room_users||0}</div>
            <div class="kpi-sub">${g.waiting_rooms_count||0} ph\xF2ng \u0111ang \u1EDF tr\u1EA1ng th\xE1i waiting</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">\u0110ANG R\u1EA2NH (S\u1EA2NH / SHOP / T\xDAI)</div>
            <div class="kpi-value accent-green">${g.idle_lobby_users||0}</div>
            <div class="kpi-sub">s\u1EBD nh\u1EADn \u0111\u1ED3ng b\u1ED9 ho\u1EB7c m\xE0n b\u1EA3o tr\xEC ngay l\u1EADp t\u1EE9c</div>
          </div>
        </div>

        <div class="panel hud-box" style="margin-top:14px">
          <div class="panel-head">
            <h3>[ RADAR TR\u1EACN \u0110\u1EA4U \u0110ANG DI\u1EC4N RA (${g.active_matches_count||0}) ]</h3>
            <div style="display:flex;gap:8px;align-items:center">
              <span class="muted">Ng\u01B0\u1EDDi \u0111ang \u0111\xE1nh s\u1EBD ch\u01A1i h\u1EBFt v\xE1n b\u1EB1ng snapshot c\u0169</span>
              ${(g.active_matches_count||0)>0?`
                <button class="btn btn-danger btn-xs" data-lo-act="abort-all-matches">
                  \u0110\xF3ng to\xE0n b\u1ED9 tr\u1EADn an to\xE0n (kh\u1EA9n c\u1EA5p)
                </button>
              `:""}
            </div>
          </div>
          ${K}
        </div>

        <div class="panel hud-box" style="margin-top:14px">
          <div class="panel-head">
            <h3>[ PH\xD2NG \u0110ANG CH\u1EDC (${g.waiting_rooms_count||0}) ]</h3>
            <span class="muted">Khi b\u1EADt Ch\u1EDD r\xFAt tr\u1EADn ho\u1EB7c B\u1EA3o tr\xEC, to\xE0n b\u1ED9 ph\xF2ng ch\u1EDD b\u1ECB kh\xF3a n\xFAt B\u1EAFt \u0111\u1EA7u</span>
          </div>
          ${X}
        </div>
      `}else E=`
        <div class="panel hud-box" style="margin-bottom:14px">
          <div class="panel-head" style="margin-bottom:0">
            <div>
              <h3>[ QU\u1EA2N L\xDD PHI\xCAN PH\xC1T H\xC0NH \u2014 \u0110\u1ED2NG B\u1ED8 1 L\u1EA6N ]</h3>
              <div class="muted" style="font-size:12px;margin-top:4px">
                Quy tr\xECnh chu\u1EA9n: <b>1. T\u1EA1o Phi\xEAn Nh\xE1p</b> \u2192 <b>2. Ch\u1ECDn \u0111\u1EE7 Map, S\u1EA3nh, BXH, Lab, Th\u1EDDi ti\u1EBFt, X\xFAc x\u1EAFc, Th\xF4ng b\xE1o</b> \u2192 <b>3. Xem tr\u01B0\u1EDBc</b> \u2192 <b>4. B\u1EA5m \u0110\u1ED3ng b\u1ED9 1 l\u1EA7n</b> (h\u1ED7 tr\u1EE3 h\u1EB9n gi\u1EDD &amp; kh\xF4i ph\u1EE5c 1-Click).
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-primary btn-sm" data-lo-act="create-release">+ T\u1EA0O PHI\xCAN NH\xC1P M\u1EDAI</button>
            </div>
          </div>
        </div>
        <div class="lo-release-list">${l.map(K=>{let X=K.bundle||{},te=K.status==="LIVE",le=K.status==="DRAFT",D=K.status==="SCHEDULED",_=te?'<span class="badge badge-ok">\u0110ANG CH\u1EA0Y (LIVE)</span>':D?`<span class="badge badge-cyan">\u0110\xC3 H\u1EB8N GI\u1EDC: ${t(o(K.scheduled_at))}</span>`:le?'<span class="badge badge-warn">B\u1EA2N NH\xC1P (DRAFT)</span>':'<span class="badge">L\u1ECACH S\u1EEC (ARCHIVED)</span>',O=T(d.maps,X.map_id),N=M(d.maps,X.map_id,"image_url"),oe=T(d.lobbies,X.lobby_id),J=X.lobby_time_mode==="fixed"&&(Number(X.lobby_fixed_hour)<6||Number(X.lobby_fixed_hour)>=18),ie=M(d.lobbies,X.lobby_id,J?"night_url":"day_url"),ae=X.lobby_time_mode==="fixed"?`C\u1ED1 \u0111\u1ECBnh ${X.lobby_fixed_hour}h`:"T\u1EF1 \u0111\u1ED9ng 24h",Q=T(d.scenes_rating,X.scene_rating_id),ee=M(d.scenes_rating,X.scene_rating_id,"image_url"),se=T(d.scenes_lab,X.scene_lab_id),re=M(d.scenes_lab,X.scene_lab_id,"image_url"),de=X.weather?.mode||"snow",ge=T(d.weather_modes,de,"M\u1EB7c \u0111\u1ECBnh"),ce=I[de]||I.snow,me=T(d.dice_skins,X.dice?.dice_skin,"Ruby"),be=G(X.dice),_e=`
          <div class="lo-dice-cube" style="background:linear-gradient(145deg, ${t(be.light)}, ${t(be.mid)} 58%, ${t(be.dark)});">
            <span class="lo-dice-pip" style="background:${t(be.pip)};"></span>
          </div>
        `,ke=X.world_announcement?.icon||"HOT",j=X.world_announcement?.message||"",R='<img class="lo-tile-icon" src="/assets/ui/shared/speaker.png" alt="Th\xF4ng b\xE1o" />',Y=K.diffs_vs_live||[],Z=te?'<div class="lo-diff-box lo-diff-live">Phi\xEAn b\u1EA3n n\xE0y \u0111ang \u0111\u1ED3ng b\u1ED9 tr\xEAn m\xE1y ch\u1EE7.</div>':Y.length===0?'<div class="lo-diff-box">Ch\u01B0a c\xF3 thay \u0111\u1ED5i n\xE0o so v\u1EDBi b\u1EA3n \u0111ang ch\u1EA1y.</div>':`
              <div class="lo-diff-box lo-diff-changes">
                <div class="lo-diff-title">Thay \u0111\u1ED5i s\u1EBD \u0111\u01B0\u1EE3c \u0110\u1ED2NG B\u1ED8 1 L\u1EA6N (${Y.length} m\u1EE5c):</div>
                <ul>
                  ${Y.map(C=>`<li><b>${t(C.field)}:</b> <span class="muted">${t(C.from)}</span> \u2192 <span class="accent-green">${t(C.to)}</span></li>`).join("")}
                </ul>
              </div>
            `;return`
          <div class="panel hud-box lo-release-card ${te?"lo-rel-live":D?"lo-rel-sched":le?"lo-rel-draft":""}">
            <div class="lo-rel-head">
              <div>
                <div class="lo-rel-title-row">
                  <span class="lo-ver-tag">${t(K.version_code)}</span>
                  <h4 style="margin:0;font-size:15px">${t(K.title)}</h4>
                  ${_}
                  ${D?`<span class="badge">${K.scheduled_strategy==="drain"?"Ch\u1EDD h\u1EBFt tr\u1EADn":"\u0110\u1ED3ng b\u1ED9 ngay"}</span>`:""}
                  ${S.pending_release_id===K.id?'<span class="badge badge-cyan">\u0110ANG CH\u1EDC R\xDAT TR\u1EACN \u0110\u1EC2 T\u1EF0 \u0110\u1ED2NG B\u1ED8</span>':""}
                </div>
                <div class="muted" style="font-size:11px;margin-top:4px">
                  T\u1EA1o b\u1EDFi <b>${t(K.created_by_name)}</b> \u2022 C\u1EADp nh\u1EADt: ${o(K.updated_at)}
                  ${K.published_at?` \u2022 Ph\xE1t h\xE0nh: <b>${o(K.published_at)}</b> (${t(K.published_by_name||"Auto")})`:""}
                </div>
              </div>
              <div class="lo-rel-actions">
                ${le||D?`
                  <button class="btn btn-ghost btn-sm" data-lo-act="preview-release" data-id="${K.id}" title="M\u1EDF tab m\u1EDBi xem tr\u1EF1c ti\u1EBFp b\u1EA3n nh\xE1p trong game (ch\u1EC9 Admin th\u1EA5y)">XEM TR\u01AF\u1EDAC</button>
                  <button class="btn btn-ghost btn-sm" data-lo-act="edit-release" data-id="${K.id}">CH\u1EC8NH G\xD3I</button>
                  ${D?`<button class="btn btn-warn btn-sm" data-lo-act="cancel-schedule" data-id="${K.id}">H\u1EE6Y H\u1EB8N GI\u1EDC</button>`:`<button class="btn btn-ghost btn-sm" data-lo-act="schedule-release" data-id="${K.id}">H\u1EB8N GI\u1EDC</button>`}
                  <button class="btn btn-primary btn-sm" data-lo-act="publish-now" data-id="${K.id}">\u0110\u1ED2NG B\u1ED8 NGAY</button>
                  <button class="btn btn-warn btn-sm" data-lo-act="publish-drain" data-id="${K.id}" title="Kh\xF3a m\u1EDF tr\u1EADn m\u1EDBi, \u0111\u1EE3i h\u1EBFt tr\u1EADn hi\u1EC7n t\u1EA1i r\u1ED3i t\u1EF1 \u0111\u1ED9ng \u0111\u1ED3ng b\u1ED9 1 l\u1EA7n">CH\u1EDC H\u1EBET TR\u1EACN</button>
                  <button class="btn btn-danger btn-xs" data-lo-act="delete-release" data-id="${K.id}">X\xD3A</button>
                `:te?`
                  <button class="btn btn-primary btn-sm" data-lo-act="clone-release" data-id="${K.id}">+ T\u1EA0O NH\xC1P T\u1EEA B\u1EA2N N\xC0Y</button>
                `:`
                  <button class="btn btn-ghost btn-sm" data-lo-act="preview-release" data-id="${K.id}">XEM TR\u01AF\u1EDAC</button>
                  <button class="btn btn-warn btn-sm" data-lo-act="rollback-release" data-id="${K.id}">KH\xD4I PH\u1EE4C 1-CLICK</button>
                  <button class="btn btn-ghost btn-sm" data-lo-act="clone-release" data-id="${K.id}">NH\xC2N B\u1EA2N TH\xC0NH NH\xC1P</button>
                `}
              </div>
            </div>

            ${K.notes?`<div class="lo-rel-notes"><b>Ghi ch\xFA c\u1EADp nh\u1EADt:</b> ${t(K.notes)}</div>`:""}

            <div class="lo-visual-grid">
              ${H({label:"B\u1EA2N \u0110\u1ED2 B\xC0N C\u1EDC",value:O,bgUrl:N})}
              ${H({label:"S\u1EA2NH CH\u1EDC",value:oe,sub:ae,bgUrl:ie})}
              ${H({label:"B\u1EA2NG X\u1EBEP H\u1EA0NG",value:Q,bgUrl:ee})}
              ${H({label:"PH\xD2NG NGHI\xCAN C\u1EE8U",value:se,bgUrl:re})}
              ${H({label:"TH\u1EDCI TI\u1EBET",value:ge,sub:`M\u1EADt \u0111\u1ED9 h\u1EA1t: ${X.weather?.density||72}`,tint:ce})}
              ${H({label:"X\xDAC X\u1EAEC 3D",value:me,sub:`Skin: ${X.dice?.dice_skin||"ruby"}`,tint:`linear-gradient(110deg, rgba(2,6,23,0.92) 0%, ${be.dark}cc 100%)`,badgeHtml:_e})}
              ${H({label:"TH\xD4NG B\xC1O TH\u1EBE GI\u1EDAI",value:`[${ke}] ${j.slice(0,64)}${j.length>64?"\u2026":""}`,tint:"linear-gradient(110deg, rgba(15,23,42,0.92) 0%, rgba(180,83,9,0.34) 100%)",badgeHtml:R})}
            </div>

            ${Z}
          </div>
        `}).join("")||'<div class="empty-state">Ch\u01B0a c\xF3 phi\xEAn ph\xE1t h\xE0nh n\xE0o.</div>'}</div>
      `;p(w+E),y()}function V(u){let S=f?.state||{},g=f?.radar||{},l=(f?.releases||[]).filter(v=>v.status==="DRAFT"||v.status==="SCHEDULED"),d=u==="DRAINING";h(d?"B\u1EACT CH\u1EBE \u0110\u1ED8 CH\u1EDC R\xDAT TR\u1EACN (DRAIN MODE)":"CHUY\u1EC2N SANG B\u1EA2O TR\xCC NGAY (MAINTENANCE)",`
        <form id="loModeForm" class="lo-form">
          <div class="lo-info-callout">
            ${d?`Hi\u1EC7n c\xF3 <b>${g.active_matches_count||0} tr\u1EADn \u0111ang \u0111\u1EA5u</b> v\xE0 <b>${g.idle_lobby_users||0} ng\u01B0\u1EDDi \u0111ang \u1EDF s\u1EA3nh</b>. Ch\u1EBF \u0111\u1ED9 n\xE0y s\u1EBD <b>kh\xF3a t\u1EA1o/b\u1EAFt \u0111\u1EA7u tr\u1EADn m\u1EDBi</b>, \u0111\u1EC3 c\xE1c tr\u1EADn \u0111ang \u0111\u1EA5u ho\xE0n t\u1EA5t b\xECnh th\u01B0\u1EDDng r\u1ED3i t\u1EF1 \u0111\u1ED9ng th\u1EF1c thi h\xE0nh \u0111\u1ED9ng \u0111\xEDch.`:`Ch\u1EBF \u0111\u1ED9 <b>B\u1EA2O TR\xCC</b> s\u1EBD kh\xF3a ngay m\xE0n h\xECnh ng\u01B0\u1EDDi \u0111ang \u1EDF s\u1EA3nh &amp; ch\u1EB7n \u0111\u0103ng nh\u1EADp m\u1EDBi (t\xE0i kho\u1EA3n Admin v\u1EABn v\xE0o test \u0111\u01B0\u1EE3c n\u1EBFu b\u1EADt Bypass). ${g.active_matches_count>0?`<b class="warn-txt">L\u01B0u \xFD: ${g.active_matches_count} tr\u1EADn \u0111ang \u0111\xE1nh v\u1EABn \u0111\u01B0\u1EE3c ch\u01A1i n\u1ED1t v\xE1n r\u1ED3i m\u1EDBi kh\xF3a m\xE0n h\xECnh.</b>`:"Hi\u1EC7n c\xF3 0 tr\u1EADn \u0111ang \u0111\u1EA5u."}`}
          </div>

          <div class="field">
            <label>TI\xCAU \u0110\u1EC0 HI\u1EC2N TH\u1ECA CHO NG\u01AF\u1EDCI CH\u01A0I</label>
            <input id="loModeTitle" type="text" required value="${t(d?"M\xE1y ch\u1EE7 chu\u1EA9n b\u1ECB n\xE2ng c\u1EA5p phi\xEAn b\u1EA3n m\u1EDBi":"M\xE1y ch\u1EE7 \u0111ang b\u1EA3o tr\xEC & n\xE2ng c\u1EA5p")}" />
          </div>

          <div class="field">
            <label>N\u1ED8I DUNG TH\xD4NG B\xC1O / L\xDD DO</label>
            <textarea id="loModeMsg" rows="3" placeholder="VD: C\u1EADp nh\u1EADt s\u1EF1 ki\u1EC7n Gi\xE1ng Sinh, t\u1ED1i \u01B0u t\u1ED1c \u0111\u1ED9 m\u1EA1ng...">${t(S.message||"H\u1EC7 th\u1ED1ng \u0111ang \u0111\u1ED3ng b\u1ED9 b\u1EA3n \u0111\u1ED3, s\u1EF1 ki\u1EC7n m\u1EDBi v\xE0 t\u1ED1i \u01B0u m\xE1y ch\u1EE7. C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 ch\u1EDD \u0111\u1EE3i!")}</textarea>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>${d?"D\u1EF0 KI\u1EBEN HO\xC0N T\u1EA4T R\xDAT TR\u1EACN (PH\xDAT)":"D\u1EF0 KI\u1EBEN M\u1EDE L\u1EA0I SAU (PH\xDAT)"}</label>
              <input id="loModeEta" type="number" min="0" max="720" value="${d?10:15}" />
            </div>
            ${d?`
              <div class="field">
                <label>KHI C\xD2N 0 TR\u1EACN S\u1EBC T\u1EF0 \u0110\u1ED8NG L\xC0M G\xCC?</label>
                <select id="loDrainAction">
                  <option value="MAINTENANCE">Chuy\u1EC3n sang m\xE0n h\xECnh B\u1EA2O TR\xCC</option>
                  ${l.length>0?'<option value="PUBLISH_RELEASE">T\u1EF1 \u0111\u1ED9ng \u0110\u1ED2NG B\u1ED8 1 Phi\xEAn Nh\xE1p &amp; m\u1EDF l\u1EA1i ONLINE</option>':""}
                </select>
              </div>
            `:`
              <div class="field">
                <label>QUY\u1EC0N ADMIN TEST KHI B\u1EA2O TR\xCC</label>
                <select id="loAdminBypass">
                  <option value="1" selected>Cho ph\xE9p Admin v\xE0o game test b\xECnh th\u01B0\u1EDDng</option>
                  <option value="0">Kh\xF3a c\u1EA3 Admin</option>
                </select>
              </div>
            `}
          </div>

          ${d&&l.length>0?`
            <div class="field hidden" id="loPendingRelWrap">
              <label>CH\u1ECCN PHI\xCAN NH\xC1P S\u1EBC T\u1EF0 \u0110\u1ED8NG \u0110\u1ED2NG B\u1ED8 KHI H\u1EBET TR\u1EACN</label>
              <select id="loPendingRelId">
                ${l.map(v=>`<option value="${v.id}">${t(v.version_code)} \u2014 ${t(v.title)}</option>`).join("")}
              </select>
            </div>
          `:""}

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn btn-ghost" id="loCancelBtn">H\u1EE7y</button>
            <button type="submit" class="btn ${d?"btn-warn":"btn-danger"}">
              ${d?"X\xE1c nh\u1EADn b\u1EADt Ch\u1EDD R\xFAt Tr\u1EADn":"X\xE1c nh\u1EADn B\u1EA2O TR\xCC"}
            </button>
          </div>
        </form>
      `),e("loCancelBtn").onclick=m;let r=e("loDrainAction");r&&(r.onchange=()=>{e("loPendingRelWrap")?.classList.toggle("hidden",r.value!=="PUBLISH_RELEASE")}),e("loModeForm").onsubmit=async v=>{v.preventDefault();let x=e("loDrainAction")?.value||"MAINTENANCE",k=x==="PUBLISH_RELEASE"?Number(e("loPendingRelId")?.value||0):null,w=e("loAdminBypass")?e("loAdminBypass").value==="1":!0,E=await i("/liveops/mode",{method:"POST",body:JSON.stringify({mode:u,title:e("loModeTitle").value.trim(),message:e("loModeMsg").value.trim(),etaMinutes:Number(e("loModeEta").value||0),drainAutoAction:x,pendingReleaseId:k,allowAdminBypass:w})});n(E.message||"\u0110\xE3 c\u1EADp nh\u1EADt",E.success?"success":"error"),E.success&&(m(),c())}}function A(u=null,S=null){let g=f?.catalogs||{},l=f?.current_live_bundle||{},r=(u||S)?.bundle||l,v=!!u,x=Number(f?.state?.active_release_version||1)+1,k=null,w=(E,q,K="name")=>(E||[]).map(X=>`<option value="${t(X.id)}" ${String(X.id)===String(q)?"selected":""}>${t(X[K]||X.label||X.id)}</option>`).join("");h(v?`CH\u1EC8NH S\u1EECA PHI\xCAN NH\xC1P ${u.version_code}`:"T\u1EA0O PHI\xCAN PH\xC1T H\xC0NH NH\xC1P (\u0110\u1ED2NG B\u1ED8 1 L\u1EA6N)",`
        <div class="ops-release-editor">
        <form id="loRelForm" class="lo-form">
          <div class="lo-form-grid-2">
            <div class="field">
              <label>M\xC3 PHI\xCAN B\u1EA2N</label>
              <input id="loRelCode" type="text" required placeholder="VD: v2.0-noel" value="${t(v?u.version_code:`v1.${x}`)}" />
            </div>
            <div class="field">
              <label>T\xCAN PHI\xCAN / S\u1EF0 KI\u1EC6N</label>
              <input id="loRelTitle" type="text" required placeholder="VD: S\u1EF1 ki\u1EC7n Gi\xE1ng Sinh 2026" value="${t(v?u.title:S?`${S.title} (B\u1EA3n m\u1EDBi)`:`B\u1EA3n c\u1EADp nh\u1EADt v1.${x}`)}" />
            </div>
          </div>

          <div class="field">
            <label>GHI CH\xDA C\u1EACP NH\u1EACT (HI\u1EC6N CHO NG\u01AF\u1EDCI CH\u01A0I KHI \u0110\u1ED2NG B\u1ED8)</label>
            <textarea id="loRelNotes" rows="2" placeholder="VD: Ra m\u1EAFt b\u1EA3n \u0111\u1ED3 m\xF9a \u0111\xF4ng m\u1EDBi, x\xFAc x\u1EAFc b\u0103ng lam & tuy\u1EBFt r\u01A1i...">${t(v?u.notes:"")}</textarea>
          </div>

          <div class="lo-section-sep">G\xD3I T\xC0I NGUY\xCAN &amp; C\u1EA4U H\xCCNH \u0110\u1ED2NG B\u1ED8 C\xD9NG L\xDAC</div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>B\u1EA2N \u0110\u1ED2 B\xC0N C\u1EDC</label>
              <select id="loMapId">${w(g.maps,r.map_id||"default")}</select>
            </div>
            <div class="field">
              <label>S\u1EA2NH CH\u1EDC (LOBBY)</label>
              <select id="loLobbyId">${w(g.lobbies,r.lobby_id||"default")}</select>
            </div>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>GIAO DI\u1EC6N B\u1EA2NG X\u1EBEP H\u1EA0NG</label>
              <select id="loSceneRatingId">${w(g.scenes_rating,r.scene_rating_id||"default")}</select>
            </div>
            <div class="field">
              <label>GIAO DI\u1EC6N PH\xD2NG NGHI\xCAN C\u1EE8U</label>
              <select id="loSceneLabId">${w(g.scenes_lab,r.scene_lab_id||"default")}</select>
            </div>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>KHUNG GI\u1EDC S\u1EA2NH 24H</label>
              <div style="display:flex;gap:8px">
                <select id="loLobbyTimeMode" style="flex:1">
                  <option value="auto" ${r.lobby_time_mode!=="fixed"?"selected":""}>Theo gi\u1EDD Vi\u1EC7t Nam</option>
                  <option value="fixed" ${r.lobby_time_mode==="fixed"?"selected":""}>Gi\u1EDD c\u1ED1 \u0111\u1ECBnh</option>
                </select>
                <input id="loLobbyFixedHour" type="number" min="0" max="23" value="${Number(r.lobby_fixed_hour??12)}" style="width:76px" title="Gi\u1EDD (0-23)" />
              </div>
            </div>
            <div class="field">
              <label>HI\u1EC6U \u1EE8NG TH\u1EDCI TI\u1EBET &amp; M\u1EACT \u0110\u1ED8</label>
              <div style="display:flex;gap:8px">
                <select id="loWeatherMode" style="flex:1">${w(g.weather_modes,r.weather?.mode||"snow","label")}</select>
                <input id="loWeatherDensity" type="number" min="25" max="115" value="${Number(r.weather?.density??72)}" style="width:76px" title="M\u1EADt \u0111\u1ED9 25-115" />
              </div>
            </div>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>GIAO DI\u1EC6N X\xDAC X\u1EAEC 3D</label>
              <select id="loDiceSkin">${w(g.dice_skins,r.dice?.dice_skin||"ruby","label")}</select>
            </div>
            <div class="field">
              <label>NH\xC3N TH\xD4NG B\xC1O TH\u1EBE GI\u1EDAI</label>
              <select id="loAnnIcon">
                ${["HOT","NEW","TOP"].map(E=>`<option value="${E}" ${(r.world_announcement?.icon||"HOT")===E?"selected":""}>${E}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="field">
            <label>N\u1ED8I DUNG TH\xD4NG B\xC1O TH\u1EBE GI\u1EDAI</label>
            <input id="loAnnMsg" type="text" maxlength="340" value="${t(r.world_announcement?.message||"")}" placeholder="Nh\u1EADp th\xF4ng b\xE1o ch\u1EA1y \u1EDF Chat Th\u1EBF Gi\u1EDBi..." />
          </div>

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn btn-ghost" id="loRelCancelBtn">H\u1EE7y</button>
            <button type="submit" class="btn btn-primary">${v?"L\u01B0u thay \u0111\u1ED5i Nh\xE1p":"T\u1EA1o Phi\xEAn Nh\xE1p"}</button>
          </div>
        </form>
        <aside id="loDraftPreview" class="ops-release-preview">
          <h4>Xem tr\u01B0\u1EDBc b\u1EA3n nh\xE1p</h4>
          <p class="ops-preview-label">C\u1EADp nh\u1EADt theo c\xE1c l\u1EF1a ch\u1ECDn trong form.</p>
          <div class="ops-preview-tabs" aria-label="Ch\u1ECDn c\u1EA3nh xem tr\u01B0\u1EDBc">
            ${[["map","B\xE0n c\u1EDD"],["lobby","S\u1EA3nh"],["rating","B\u1EA3ng x\u1EBFp h\u1EA1ng"],["lab","Nghi\xEAn c\u1EE9u"]].map(([E,q])=>`<button class="btn btn-ghost btn-sm" type="button" data-surface="${E}">${q}</button>`).join("")}
          </div>
          <div class="ops-release-stage">
            <img hidden alt="" /><span>Ch\u01B0a c\xF3 \u1EA3nh xem tr\u01B0\u1EDBc</span><canvas aria-hidden="true"></canvas>
          </div>
          <p class="ops-preview-caption" id="loDraftSceneCaption"></p>
          <div class="ops-preview-extra">
            <span class="ops-die" aria-hidden="true">::</span>
            <p class="ops-preview-caption" id="loDraftConfigCaption"></p>
          </div>
          <div class="ops-preview-label">Th\xF4ng b\xE1o Chat Th\u1EBF Gi\u1EDBi</div>
          ${wt()}
        </aside>
        </div>
      `,{wide:!0,onClose:()=>k?.()}),e("loRelCancelBtn").onclick=m,k=b(g,r.dice),e("loRelForm").onsubmit=async E=>{E.preventDefault();let q={version_code:e("loRelCode").value.trim(),title:e("loRelTitle").value.trim(),notes:e("loRelNotes").value.trim(),bundle:{...r,map_id:e("loMapId").value,lobby_id:e("loLobbyId").value,lobby_time_mode:e("loLobbyTimeMode").value,lobby_fixed_hour:Number(e("loLobbyFixedHour").value||12),scene_rating_id:e("loSceneRatingId").value,scene_lab_id:e("loSceneLabId").value,weather:{mode:e("loWeatherMode").value,density:Number(e("loWeatherDensity").value||72)},dice:{...r.dice||{},dice_skin:e("loDiceSkin").value},world_announcement:{icon:e("loAnnIcon").value,message:e("loAnnMsg").value.trim()}}},K=v?await i(`/liveops/releases/${u.id}`,{method:"PUT",body:JSON.stringify(q)}):await i("/liveops/releases",{method:"POST",body:JSON.stringify(q)});n(K.message||"\u0110\xE3 l\u01B0u phi\xEAn nh\xE1p",K.success?"success":"error"),K.success&&(m(),a.state.liveOpsSubTab="releases",c())}}function b(u,S){let g=e("loRelForm"),l=e("loDraftPreview"),d=l.querySelector(".ops-release-stage"),r=d.querySelector("img"),v=d.querySelector("span"),x=l.querySelector(".ops-die"),k=Ot(d.querySelector("canvas"),{initialMode:"none"}),w=new ResizeObserver(()=>{k.resize(Math.max(1,d.clientWidth),Math.max(1,d.clientHeight)),it(l,e("loAnnMsg").value,e("loAnnIcon").value)});w.observe(d);let E={map:["loMapId",u.maps],lobby:["loLobbyId",u.lobbies],rating:["loSceneRatingId",u.scenes_rating],lab:["loSceneLabId",u.scenes_lab]},q=[...l.querySelectorAll("[data-surface]")],K="map",X=null,te="";function le(){let[D,_]=E[K],O=e(D).value,oe=e("loLobbyTimeMode").value==="fixed"?Math.min(23,Math.max(0,Number(e("loLobbyFixedHour").value||0))):Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",hourCycle:"h23"}).format()),J=oe<6||oe>=18,ae=M(_,O,K==="lobby"?J?"night_url":"day_url":"image_url");ae!==X&&(X=ae,r.hidden=!ae,v.hidden=!!ae,ae?r.src=ae:r.removeAttribute("src"));let Q=T(_,O);e("loDraftSceneCaption").textContent=K==="lobby"?`${Q} \xB7 ${String(oe).padStart(2,"0")}:00 \xB7 ${J?"Ban \u0111\xEAm":"Ban ng\xE0y"}`:Q;let ee=e("loWeatherMode").value||"none",se=Math.min(115,Math.max(25,Number(e("loWeatherDensity").value||72))),re=`${ee}:${se}`;re!==te&&(te=re,k.applyConfig({mode:ee,density:se},ee!==k.getConfig().mode),k.setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches));let de=e("loDiceSkin").value,ge=G({...S,dice_skin:de});for(let ce of["light","mid","dark","pip"])x.style.setProperty(`--die-${ce}`,ge[ce]);e("loDraftConfigCaption").textContent=`${T(u.dice_skins,de)} \xB7 ${T(u.weather_modes,ee)}${ee==="none"?"":` \xB7 ${se}%`}`,it(l,e("loAnnMsg").value,e("loAnnIcon").value),q.forEach(ce=>{let me=ce.dataset.surface===K;ce.classList.toggle("btn-primary",me),ce.classList.toggle("btn-ghost",!me),ce.setAttribute("aria-pressed",me)})}return r.onerror=()=>{r.hidden=!0,v.hidden=!1},q.forEach(D=>D.onclick=()=>{K=D.dataset.surface,le()}),g.addEventListener("input",D=>{let _=D.target.id,O=Object.keys(E).find(N=>E[N][0]===_);O?K=O:(_==="loLobbyTimeMode"||_==="loLobbyFixedHour")&&(K="lobby"),le()}),le(),()=>{w.disconnect(),k.destroy()}}function B(u){let S=d=>String(d).padStart(2,"0"),g=d=>`${d.getFullYear()}-${S(d.getMonth()+1)}-${S(d.getDate())}T${S(d.getHours())}:${S(d.getMinutes())}`,l=new Date(Date.now()+9e5);h(`H\u1EB8N GI\u1EDC T\u1EF0 \u0110\u1ED8NG PH\xC1T H\xC0NH ${u.version_code}`,`
        <form id="loSchedForm" class="lo-form">
          <div class="lo-info-callout">
            H\u1EC7 th\u1ED1ng s\u1EBD t\u1EF1 \u0111\u1ED9ng k\xEDch ho\u1EA1t \u0111\u1ED3ng b\u1ED9 g\xF3i <b>${t(u.version_code)} \u2014 ${t(u.title)}</b> \u0111\xFAng m\u1ED1c gi\u1EDD \u0111\xE3 c\xE0i, kh\xF4ng c\u1EA7n Admin m\u1EDF m\xE1y canh b\u1EA5m n\xFAt.
          </div>

          <div class="field">
            <label>CH\u1ECCN NHANH M\u1ED0C TH\u1EDCI GIAN</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              <button type="button" class="btn btn-ghost btn-xs" data-sched-preset="15m">+15 ph\xFAt</button>
              <button type="button" class="btn btn-ghost btn-xs" data-sched-preset="1h">+1 gi\u1EDD</button>
              <button type="button" class="btn btn-ghost btn-xs" data-sched-preset="midnight">00:00 \u0111\xEAm nay</button>
            </div>
            <input id="loSchedDt" type="datetime-local" required value="${g(l)}" />
          </div>

          <div class="field">
            <label>C\xC1CH \u0110\u1ED2NG B\u1ED8 KHI \u0110\u1EBEN GI\u1EDC</label>
            <select id="loSchedStrategy">
              <option value="immediate">\u0110\u1ED3ng b\u1ED9 n\xF3ng ngay l\u1EADp t\u1EE9c (tr\u1EADn \u0111ang \u0111\u1EA5u gi\u1EEF snapshot c\u0169)</option>
              <option value="drain">T\u1EF1 b\u1EADt Ch\u1EDD r\xFAt tr\u1EADn (kh\xF3a tr\u1EADn m\u1EDBi, \u0111\u1EE3i h\u1EBFt tr\u1EADn r\u1ED3i t\u1EF1 \u0111\u1ED3ng b\u1ED9)</option>
            </select>
          </div>

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn btn-ghost" id="loSchedCancel">H\u1EE7y</button>
            <button type="submit" class="btn btn-primary">L\u01B0u l\u1ECBch h\u1EB9n ph\xE1t h\xE0nh</button>
          </div>
        </form>
      `),e("loSchedCancel").onclick=m,document.querySelectorAll("[data-sched-preset]").forEach(d=>{d.onclick=()=>{let r=d.dataset.schedPreset,v=new Date;r==="15m"?v.setMinutes(v.getMinutes()+15):r==="1h"?v.setHours(v.getHours()+1):r==="midnight"&&(v.setDate(v.getDate()+1),v.setHours(0,0,0,0)),e("loSchedDt").value=g(v)}}),e("loSchedForm").onsubmit=async d=>{d.preventDefault();let r=e("loSchedDt").value,v=new Date(r);if(Number.isNaN(v.getTime())){n("Th\u1EDDi gian kh\xF4ng h\u1EE3p l\u1EC7","error");return}let x=await i(`/liveops/releases/${u.id}/schedule`,{method:"POST",body:JSON.stringify({scheduledAt:v.toISOString(),strategy:e("loSchedStrategy").value})});n(x.message||"\u0110\xE3 l\u01B0u l\u1ECBch h\u1EB9n",x.success?"success":"error"),x.success&&(m(),c())}}function y(){document.querySelectorAll("[data-lo-sub]").forEach(u=>{u.onclick=()=>{a.state.liveOpsSubTab=u.dataset.loSub,c()}}),document.querySelectorAll("[data-lo-act]").forEach(u=>{u.onclick=async()=>{let S=u.dataset.loAct,g=Number(u.dataset.id||0),d=(f?.releases||[]).find(r=>r.id===g);if(S==="quick-online"){let r=await i("/liveops/mode",{method:"POST",body:JSON.stringify({mode:"ONLINE",title:"H\u1EC7 th\u1ED1ng ho\u1EA1t \u0111\u1ED9ng b\xECnh th\u01B0\u1EDDng",message:""})});n(r.message,r.success?"success":"error"),r.success&&c()}else if(S==="open-drain-modal")V("DRAINING");else if(S==="open-maint-modal")V("MAINTENANCE");else if(S==="abort-match"){let r=Number(u.dataset.roomId||0);if(!confirm(`\u0110\xF3ng an to\xE0n tr\u1EADn #${r}? Tr\u1EADn s\u1EBD k\u1EBFt th\xFAc ngay v\xE0 kh\xF4ng tr\u1EEB Ecoin c\u01B0\u1EE3c.`))return;let v=await i(`/liveops/matches/${r}/abort`,{method:"POST",body:JSON.stringify({})});n(v.message,v.success?"success":"error"),v.success&&c()}else if(S==="abort-all-matches"){if(!confirm("\u0110\xF3ng an to\xE0n TO\xC0N B\u1ED8 tr\u1EADn \u0111\u1EA5u \u0111ang ch\u1EA1y? C\xE1c tr\u1EADn s\u1EBD k\u1EBFt th\xFAc ngay m\xE0 kh\xF4ng tr\u1EEB Ecoin c\u01B0\u1EE3c."))return;let r=await i("/liveops/matches/abort-all",{method:"POST",body:JSON.stringify({})});n(r.message,r.success?"success":"error"),r.success&&c()}else if(S==="create-release")A(null,null);else if(S==="edit-release"&&d)A(d,null);else if(S==="clone-release"&&d)A(null,d);else if(S==="delete-release"&&d){if(!confirm(`X\xF3a b\u1EA3n nh\xE1p ${d.version_code} (${d.title})?`))return;let r=await i(`/liveops/releases/${d.id}`,{method:"DELETE"});n(r.message,r.success?"success":"error"),r.success&&c()}else if(S==="publish-now"&&d){let r=f?.radar?.active_matches_count||0;if(!confirm(`\u0110\u1ED2NG B\u1ED8 1 L\u1EA6N phi\xEAn b\u1EA3n ${d.version_code} (${d.title}) ngay b\xE2y gi\u1EDD?

\u2022 Map, S\u1EA3nh, BXH, Lab, Th\u1EDDi ti\u1EBFt, X\xFAc x\u1EAFc 3D & Th\xF4ng b\xE1o s\u1EBD \u0111\u1ED5i kh\u1EDBp nhau c\xF9ng l\xFAc.
`+(r>0?`\u2022 ${r} tr\u1EADn \u0111ang \u0111\xE1nh ti\u1EBFp t\u1EE5c d\xF9ng b\u1EA3n c\u0169 \u0111\u1EBFn h\u1EBFt v\xE1n \u0111\u1EC3 kh\xF4ng b\u1ECB l\u1ED7i.`:"\u2022 Hi\u1EC7n c\xF3 0 tr\u1EADn \u0111ang \u0111\u1EA5u \u2014 \u0111\u1ED3ng b\u1ED9 s\u1EA1ch 100%.")))return;let x=await i(`/liveops/releases/${d.id}/publish`,{method:"POST",body:JSON.stringify({strategy:"immediate"})});n(x.message,x.success?"success":"error"),x.success&&c()}else if(S==="publish-drain"&&d){let r=f?.radar?.active_matches_count||0;if(!confirm(r>0?`B\u1EADt CH\u1EDC R\xDAT TR\u1EACN v\xE0 t\u1EF1 \u0111\u1ED9ng \u0110\u1ED2NG B\u1ED8 1 L\u1EA6N phi\xEAn ${d.version_code} ngay khi ${r} tr\u1EADn \u0111ang \u0111\u1EA5u k\u1EBFt th\xFAc?

H\u1EC7 th\u1ED1ng s\u1EBD t\u1EA1m kh\xF3a m\u1EDF tr\u1EADn m\u1EDBi cho t\u1EDBi khi \u0111\u1ED3ng b\u1ED9 xong.`:`Hi\u1EC7n c\xF3 0 tr\u1EADn \u0111ang \u0111\u1EA5u \u2014 h\u1EC7 th\u1ED1ng s\u1EBD \u0110\u1ED2NG B\u1ED8 1 L\u1EA6N phi\xEAn ${d.version_code} ngay l\u1EADp t\u1EE9c!`))return;let x=await i(`/liveops/releases/${d.id}/publish`,{method:"POST",body:JSON.stringify({strategy:"drain",drainMinutes:5})});n(x.message,x.success?"success":"error"),x.success&&c()}else if(S==="rollback-release"&&d){if(!confirm(`Kh\xF4i ph\u1EE5c 1-Click to\xE0n b\u1ED9 game quay v\u1EC1 phi\xEAn ${d.version_code} (${d.title})?`))return;let r=await i(`/liveops/releases/${d.id}/rollback`,{method:"POST"});n(r.message,r.success?"success":"error"),r.success&&c()}else if(S==="preview-release"&&d)window.open(`/?preview_release=${d.id}`,"_blank","noopener"),n(`\u0110\xE3 m\u1EDF tab Xem tr\u01B0\u1EDBc b\u1EA3n ${d.version_code} (ch\u1EC9 hi\u1EC3n th\u1ECB tr\xEAn tab Admin c\u1EE7a b\u1EA1n).`,"success");else if(S==="schedule-release"&&d)B(d);else if(S==="cancel-schedule"&&d){if(!confirm(`H\u1EE7y l\u1ECBch h\u1EB9n ph\xE1t h\xE0nh c\u1EE7a phi\xEAn ${d.version_code}?`))return;let r=await i(`/liveops/releases/${d.id}/cancel-schedule`,{method:"POST"});n(r.message,r.success?"success":"error"),r.success&&c()}}})}return{renderLiveOps:c,updateSidebarServerBadge:F}}var ds={overview:"gear",rooms:"ticket_blue",users:"medal",liveops:"upgrade_up",payments:"coins_stack",support:"chat",questions:"help",tarots:"ticket_purple",characters:"lightning",sprites:"chest",rankSeasons:"trophy",security:"shield",blacklist:"lock",audit:"quill_scroll",console:"clock"};function bn(){document.querySelectorAll(".nav-item[data-tab]").forEach(a=>{let e=ds[a.dataset.tab];if(!e||a.querySelector(".nav-icon"))return;let t=xt(e,24,{className:"nav-icon",pad:0});a.insertAdjacentHTML("afterbegin",t),a.querySelector(".nav-icon")?.setAttribute("aria-hidden","true")})}var vo=Object.freeze({season:{label:"Cao Th\u1EE7",icon:"trophy"},wealth:{label:"\u0110\u1EA1i Gia",icon:"coins_stack"},scholar:{label:"Tr\u1EA1ng Nguy\xEAn",icon:"book"},streak:{label:"Chu\u1ED7i Th\u1EAFng",icon:"lightning"}});function gn(a){let e=String(a||"");return/^\/assets\/(?:ui\/(?:rating|backgrounds)|custom\/rank-seasons)\/[a-z0-9_-]+\.(?:png|webp)$/i.test(e)?e:""}var fn=Object.freeze({columns:6,rows:3,frameWidth:208,frameHeight:192,frames:18}),yt=Object.freeze({dragon:{format:"webp",fps:12},phoenix:{format:"webp",fps:14},turtle:{format:"webp",fps:10},fox:{format:"png",fps:12},deer:{format:"png",fps:12},qilin:{format:"png",fps:12}});function vn(a){return typeof a=="string"&&Object.hasOwn(yt,a)}function yn(a,e=!1){let t=`assets/ui/rating/${a}`;return e?`${t}-flight.webp`:`${t}.${yt[a]?.format||"webp"}`}var _n={gold:"V\xE0ng",violet:"T\xEDm",azure:"Xanh lam"};function la(a,e,t,s=""){if(!a)return"";let{frames:o,columns:n,rows:i}=fn,h=vn(a.id),m=h?`<span class="rs-admin-flight" aria-hidden="true"
    style="--rs-sheet:url('/${yn(a.id,!0)}');--rs-columns:${n};--rs-rows:${i};
    --rs-cycle:${o/yt[a.id].fps}s;--rs-row-cycle:${n/yt[a.id].fps}s"></span>`:"",p=[s,h?`${o} khung h\xECnh`:"\u1EA2nh t\u0129nh"].filter(Boolean).join(" \xB7 ");return`<div class="rs-admin-art${h?" is-animated":""}">
    <img src="${gn(a.icon_url)}" alt="">${m}
    <b>${t(e)}</b>${p?`<small>${t(p)}</small>`:""}
  </div>`}function ca(a){return new Promise((e,t)=>{if(!a||!["image/png","image/webp"].includes(a.type)||a.size>2*1024*1024){t(new Error("Ch\u1ECDn \u1EA3nh PNG/WebP t\u1ED1i \u0111a 2 MB."));return}let s=new FileReader;s.onload=()=>e(s.result),s.onerror=()=>t(new Error("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c \u1EA3nh \u0111\xE3 ch\u1ECDn.")),s.readAsDataURL(a)})}async function Sn(a){let{api:e,esc:t,setTabHtml:s,showToast:o}=a,n=await e("/rank-seasons");if(a.state.currentTab!=="rankSeasons")return;if(!n.success)throw new Error(n.message||"Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c m\xF9a gi\u1EA3i");let{season:i,settings:h,catalog:m}=n,p=G=>m.map(H=>`<option value="${t(H.id)}"${H.id===G?" selected":""}>${t(H.name)}</option>`).join("");s(`
    <div id="rankSeasonsPanel" class="ops-overview">
      <section class="hud-box rs-admin-panel">
        <h3 class="section-bracket">[ ${t(i.name.toUpperCase())} \u0110ANG DI\u1EC4N RA ]</h3>
        <p>K\u1EBFt th\xFAc ${new Date(Number(i.ends_ms)).toLocaleString("vi-VN")}</p>
        <div class="rs-admin-gallery">${[i.first_guardian,i.second_guardian,i.third_guardian].map((G,H)=>{let c=m.find(V=>V.id===G);return la(c,`H\u1EA1ng ${H+1} \xB7 ${c?.name||""}`,t)}).join("")}</div>
      </section>
      <form id="rankNextSeasonForm" class="hud-box rs-admin-panel">
        <h3 class="section-bracket">[ C\u1EA4U H\xCCNH M\xD9A K\u1EBE TI\u1EBEP ]</h3>
        <div class="rs-admin-fields">
          <label>Th\u1EDDi l\u01B0\u1EE3ng (ng\xE0y)<input name="duration_days" type="number" min="7" max="120" required value="${Number(h.duration_days)}"></label>
          ${["first","second","third"].map((G,H)=>`<label>Qu\xE0 h\u1EA1ng ${H+1}<select name="${G}_guardian">${p(h[`${G}_guardian`])}</select></label>`).join("")}
        </div>
        <div class="rs-admin-gallery" data-rs-next-preview></div>
        <button class="btn btn-primary" type="submit">L\u01B0u m\xF9a k\u1EBF ti\u1EBFp</button>
      </form>
      <section class="hud-box rs-admin-panel">
        <h3 class="section-bracket" data-rs-catalog-title>[ DANH M\u1EE4C LINH V\u1EACT (${m.length}) ]</h3>
        <p class="rs-admin-hint">M\u1ED7i m\xF9a gi\u1EA3i ch\u1EC9 ch\u1ECDn 3 linh v\u1EADt cho H\u1EA1ng 1\u20133. Danh s\xE1ch d\u01B0\u1EDBi \u0111\xE2y hi\u1EC3n th\u1ECB to\xE0n b\u1ED9 linh v\u1EADt hi\u1EC7n c\xF3 trong h\u1EC7 th\u1ED1ng \u0111\u1EC3 ch\u1ECDn \u1EDF m\u1EE5c C\u1EA5u h\xECnh m\xF9a k\u1EBF ti\u1EBFp.</p>
        <div class="rs-admin-gallery" data-rs-catalog-gallery></div>
      </section>
      <form id="rankGuardianForm" class="hud-box rs-admin-panel">
        <h3 class="section-bracket">[ TH\xCAM LINH V\u1EACT ]</h3>
        <div class="rs-admin-fields">
          <label>T\xEAn<input name="name" required maxlength="80" placeholder="T\xEAn linh v\u1EADt"></label>
          <label>M\xE0u<select name="palette">${Object.entries(_n).map(([G,H])=>`<option value="${G}">${H}</option>`).join("")}</select></label>
          <label>\u1EA2nh avatar v\xE0 emoji<input name="icon" type="file" accept="image/png,image/webp" required></label>
          <label>N\u1EC1n h\u1ED3 s\u01A1<input name="background" type="file" accept="image/png,image/webp" required></label>
        </div>
        <div class="rs-admin-gallery" aria-label="Xem tr\u01B0\u1EDBc \u1EA3nh linh v\u1EADt">
          <img data-rs-image="icon" alt="Xem tr\u01B0\u1EDBc avatar" hidden>
          <img data-rs-image="background" alt="Xem tr\u01B0\u1EDBc ph\xF4ng n\u1EC1n" hidden>
        </div>
        <button class="btn btn-primary" type="submit">Th\xEAm v\xE0o danh m\u1EE5c</button>
      </form>
    </div>`);let f=document.querySelector("#rankNextSeasonForm"),L=f.querySelector("[data-rs-next-preview]"),I=document.querySelector("[data-rs-catalog-title]"),$=document.querySelector("[data-rs-catalog-gallery]"),P=new Set([i.first_guardian,i.second_guardian,i.third_guardian]),F=()=>{I&&(I.textContent=`[ DANH M\u1EE4C LINH V\u1EACT (${m.length}) ]`),$&&($.innerHTML=m.map(G=>{let H=_n[G.palette]||G.palette||"",c=P.has(G.id)?`${H} \xB7 \u0110ang d\xF9ng`:H;return la(G,G.name,t,c)}).join(""))},T=()=>{L.innerHTML=["first","second","third"].map((G,H)=>{let c=m.find(V=>V.id===f.elements.namedItem(`${G}_guardian`).value);return la(c,`H\u1EA1ng ${H+1} \xB7 ${c?.name||""}`,t)}).join("")};T(),F(),f.addEventListener("change",T),f.addEventListener("submit",async G=>{G.preventDefault();let H=f.querySelector("button");H.disabled=!0;try{let c=Object.fromEntries(new FormData(f));c.duration_days=Number(c.duration_days);let V=await e("/rank-seasons/settings",{method:"PUT",body:JSON.stringify(c)});if(!V.success)throw new Error(V.message);o("\u0110\xE3 l\u01B0u c\u1EA5u h\xECnh m\xF9a k\u1EBF ti\u1EBFp.")}catch(c){o(c.message,"error")}finally{H.disabled=!1}});let M=document.querySelector("#rankGuardianForm");for(let G of["icon","background"]){let H=M.elements.namedItem(G),c=M.querySelector(`[data-rs-image="${G}"]`);H.addEventListener("change",async()=>{let V=H.files[0];if(c.hidden=!0,!!V)try{let A=await ca(V);if(H.files[0]!==V)return;c.src=A,c.hidden=!1}catch(A){o(A.message,"error")}})}M.addEventListener("submit",async G=>{G.preventDefault();let H=M.querySelector("button");H.disabled=!0;try{let c=new FormData(M),[V,A]=await Promise.all([ca(c.get("icon")),ca(c.get("background"))]),b={name:c.get("name"),palette:c.get("palette"),icon:V,background:A},B=await e("/rank-seasons/guardians",{method:"POST",body:JSON.stringify(b)});if(!B.success)throw new Error(B.message);o("\u0110\xE3 th\xEAm linh v\u1EADt v\xE0o danh m\u1EE5c.");let y={id:B.id,name:b.name.trim(),palette:b.palette,icon_url:B.icon_url};m.push(y);for(let u of f.querySelectorAll("select"))u.add(new Option(y.name,y.id));F(),M.reset(),M.querySelectorAll("[data-rs-image]").forEach(u=>{u.hidden=!0})}catch(c){o(c.message,"error")}finally{H.disabled=!1}})}var pe={state:{currentTab:"overview",studioSubTab:"npcs",consoleCategory:"ALL",paymentSubTab:"history",supportSubTab:"queue",liveOpsSubTab:"radar",cacheUsers:[],cacheQuestions:[],cacheTarots:[],cacheCharacters:[],weatherPreviewEngine:null,dicePreviewEngine:null}},We="cotyphu_admin_token",qe=null,Be=!0,Ut=null,Vt=!1,ma={overview:3e3,security:3e3,rooms:3e3,blacklist:4e3,audit:4e3,users:5e3,questions:12e3,tarots:12e3,characters:12e3,sprites:6e4,console:2e3,payments:5e3,support:4e3,liveops:3e3,rankSeasons:6e4},ue=a=>document.getElementById(a);function xn(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function hs(a){return Number(a||0).toLocaleString("vi-VN")}function us(a){if(!a)return"\u2014";try{return new Date(a).toLocaleString("vi-VN")}catch{return String(a)}}function ps(){let a=()=>{let e=ue("hudClock");if(!e)return;let t=new Date;e.textContent=t.toLocaleTimeString("en-GB",{hour12:!1})};a(),setInterval(a,1e3)}function $e(a,e="success"){let t=document.createElement("div");t.className=`toast ${e}`,t.textContent=`${e==="error"?"[ERR] ":"[OK] "}${a}`,ue("toastContainer").appendChild(t),setTimeout(()=>t.remove(),3500)}async function xe(a,e={}){let t=localStorage.getItem(We),s={"Content-Type":"application/json",...e.headers||{}};t&&(s.Authorization=`Bearer ${t}`);let o=await fetch(`/api/admin${a}`,{...e,headers:s}),n=await o.json().catch(()=>({success:!1,message:"Ph\u1EA3n h\u1ED3i kh\xF4ng h\u1EE3p l\u1EC7"}));if(o.status===401&&a!=="/login")throw t===localStorage.getItem(We)&&(localStorage.removeItem(We),St(n.message||"Phi\xEAn \u0111\u0103ng nh\u1EADp h\u1EBFt h\u1EA1n")),new Error(n.message||"Phi\xEAn \u0111\u0103ng nh\u1EADp h\u1EBFt h\u1EA1n");return n}var qt=null;function ms(a,e,{wide:t=!1,onClose:s=null}={}){qt?.(),qt=s,ue("modalOverlay").classList.toggle("ops-wide-modal",t),ue("modalTitle").textContent=`[ ${a} ]`,ue("modalBody").innerHTML=e,ue("modalOverlay").classList.remove("hidden")}function zt(){qt?.(),qt=null,ue("modalOverlay").classList.add("hidden"),ue("modalOverlay").classList.remove("ops-wide-modal"),ue("modalBody").innerHTML=""}function St(a=""){qe=null,ba(),pe.stopOverviewTelemetry?.(),zt(),ue("appView").classList.add("hidden"),ue("loginView").classList.remove("hidden"),ue("loginError").textContent=a,ue("loginError").classList.toggle("hidden",!a)}function $n(){ue("loginView").classList.add("hidden"),ue("appView").classList.remove("hidden"),ue("adminProfile").textContent=`ADMIN: ${qe?.name||qe?.username||"ROOT"}`,bs(),xe("/liveops/overview").then(a=>{a?.success&&a.state&&Rs(a.state)}).catch(()=>{}),at(pe.state.currentTab),Kt()}var Je=!1;function wn(){let a=ue("loginLockoutToggleBtn");a&&(a.textContent=Je?"KH\xD3A \u0110N SAI: B\u1EACT":"KH\xD3A \u0110N SAI: T\u1EAET",a.style.borderColor=Je?"#00ff88":"rgba(255, 193, 7, 0.55)",a.style.color=Je?"#00ff88":"#ffd166")}async function bs(){try{let a=await xe("/security/login-lockout");a?.success&&(Je=!!a.enabled,wn())}catch{}}function ba(){Ut&&(clearTimeout(Ut),Ut=null)}function Tn(){let a=Math.round((ma[pe.state.currentTab]||3e3)/1e3),e=ue("liveToggleLabel"),t=ue("liveToggleBtn");if(e){let s=pe.state.currentTab==="overview"?"LIVE":`LIVE ${a}s`;e.textContent=Be?s:"PAUSED"}t&&(t.style.opacity=Be?"1":"0.55",t.setAttribute("aria-pressed",String(Be)))}function Cn(){let a=ue("syncStatusText");if(!a)return;let e=Math.round((ma[pe.state.currentTab]||3e3)/1e3),t=new Date().toLocaleTimeString("en-GB",{hour12:!1});a.textContent=Be?`auto-sync: ${e}s \u2022 synced ${t}`:`auto-sync: paused \u2022 synced ${t}`}function gs(){let a=document.activeElement;return!a||!ue("tabContent")?.contains(a)?!1:["INPUT","SELECT","TEXTAREA"].includes(a.tagName)}function Kt(){if(ba(),Tn(),!Be||!qe)return;let a=ma[pe.state.currentTab]||3e3;Ut=setTimeout(async()=>{let e=!ue("modalOverlay")?.classList.contains("hidden"),t=pe.state.currentTab!=="overview"&&gs();!document.hidden&&!e&&!t&&!Vt&&await at(pe.state.currentTab,{silent:!0}),Kt()},a)}var fs={overview:"[ T\u1ED4NG QUAN V\u1EACN H\xC0NH ]",users:"[ QU\u1EA2N L\xDD NG\u01AF\u1EDCI CH\u01A0I ]",rooms:"[ GI\xC1M S\xC1T PH\xD2NG \u0110\u1EA4U \u2014 LIVE & DB ]",questions:"[ NG\xC2N H\xC0NG C\xC2U H\u1ECEI QUIZ ]",tarots:"[ KHO TH\u1EBA TAROT ]",characters:"[ NH\xC2N V\u1EACT & K\u1EF8 N\u0102NG ]",audit:"[ NH\u1EACT K\xDD QU\u1EA2N TR\u1ECA \u2014 AUDIT LOG ]",security:"[ GI\xC1M S\xC1T AN NINH & CH\u1ED0NG GIAN L\u1EACN \u2014 SOC ]",blacklist:"[ IP BLACKLIST & PHI\xCAN \u0110\u0102NG NH\u1EACP ]",sprites:"[ ASSET & SPRITE STUDIO \u2014 NPC / SKIN / TAROT / PH\xD4NG N\u1EC0N / TINH C\u1EA6U ]",console:"[ SYSTEM CONSOLE \u2014 LIVE TAIL TO\xC0N H\u1EC6 TH\u1ED0NG ]",payments:"[ QU\u1EA2N L\xDD N\u1EA0P TI\u1EC0N, T\xC0I KHO\u1EA2N G\u1ED0C & DOANH THU ]",support:"[ TRUNG T\xC2M H\u1ED6 TR\u1EE2 NG\u01AF\u1EDCI CH\u01A0I \u2014 AI / SLA / CSAT ]",liveops:"[ PH\xC1T H\xC0NH \u0110\u1ED2NG B\u1ED8 1 L\u1EA6N & B\u1EA2O TR\xCC M\xC1Y CH\u1EE6 \u2014 LIVEOPS ]",rankSeasons:"[ M\xD9A GI\u1EA2I & LINH V\u1EACT ]"};function Nn(){return document.querySelector(".main-content")}function Mn(a,e=ha){let t=ue("tabContent"),s=Nn(),o=s?s.scrollTop:0,n=window.scrollY;if(e){t.innerHTML=a,s&&(s.scrollTop=o),n&&window.scrollTo(0,n);return}t.classList.remove("hud-enter"),t.offsetWidth,t.innerHTML=a,t.classList.add("hud-enter")}var ha=!1;async function at(a,{silent:e=!1}={}){if(e&&a!==pe.state.currentTab)return;let t=pe.state.currentTab;a!=="overview"&&t==="overview"&&pe.stopOverviewTelemetry(),pe.state.currentTab=a,ue("pageTitle").textContent=fs[a]||"[ ADMIN ]",document.querySelectorAll(".nav-item").forEach(F=>{let T=F.dataset.tab===a;F.classList.toggle("active",T),T?F.setAttribute("aria-current","page"):F.removeAttribute("aria-current")});let s=e&&t===a,o=s&&ue("roomStatusSelect")?.value||"all",n=s&&ue("qSearchInput")?.value||"",i=s&&ue("secSevSelect")?.value||"all",h=s&&ue("secTypeSelect")?.value||"all",m=s&&ue("secSearchInput")?.value||"",p=s&&ue("consoleSearchInput")?.value||"",f=s&&ue("payStatusSelect")?.value||"all",L=s&&ue("paySearchInput")?.value||"",I=s&&ue("supStatusSelect")?.value||"all",$=s&&ue("supCatSelect")?.value||"all",P=s&&ue("supSearchInput")?.value||"";if(!(e&&a==="payments"&&pe.state.paymentSubTab!=="history")&&!(e&&a==="support"&&pe.state.supportSubTab!=="queue")&&!(e&&a==="liveops"&&pe.state.liveOpsSubTab!=="radar")&&!(e&&a==="rankSeasons")){if(t!==a&&Ps(),!e){let F=Nn();F&&t!==a&&(F.scrollTop=0),ue("tabContent").innerHTML='<div class="empty-state">&gt; \u0111ang t\u1EA3i telemetry...</div>'}Vt=!0,ha=e;try{a==="overview"?(await vs(),pe.startOverviewTelemetry()):a==="users"?await ua():a==="rooms"?await pa(o):a==="questions"?await In(n):a==="tarots"?await xs():a==="characters"?await ws():a==="audit"?await Cs():a==="security"?await Pn(i,h,m):a==="blacklist"?await An():a==="sprites"?await Ft():a==="console"?await En(pe.state.consoleCategory,p):a==="payments"?await Ds(f,L):a==="support"?await Ls(I,$,P):a==="liveops"?await Bs():a==="rankSeasons"&&await Sn(pe),Cn()}catch(F){e||Mn(`<div class="error-box">[ERR] ${xn(F.message)}</div>`)}finally{ha=!1,Vt=!1,e||Kt()}}}Object.assign(pe,{TOKEN_KEY:We,$:ue,esc:xn,fmtMoney:hs,fmtDate:us,showToast:$e,api:xe,openModal:ms,closeModal:zt,setTabHtml:Mn,loadTab:at,canStreamOverview:()=>!!(qe&&Be&&!document.hidden&&pe.state.currentTab==="overview")});Object.assign(pe,Ca(pe));Object.assign(pe,Va(pe));Object.assign(pe,qa(pe));Object.assign(pe,Wa(pe));Object.assign(pe,hn(pe));Object.assign(pe,un(pe));Object.assign(pe,pn(pe));Object.assign(pe,mn(pe));var{renderOverview:vs,renderUsers:ua,openEditUserModal:ys,openBanUserModal:_s,openMuteUserModal:Ss,renderRooms:pa,renderQuestions:In,openQuestionModal:ks,renderTarots:xs,openTarotModal:$s,renderCharacters:ws,openCharacterModal:Ts,renderAuditLogs:Cs,renderSecurity:Pn,openBlockIpModal:Ns,renderBlacklistAndSessions:An,renderSystemConsole:En,mapEditorState:Ie,performMapUndo:Ms,performMapRedo:Is,lobbyStudioState:Se,sceneEditorState:we,spriteStudioState:Ye,skinStudioState:Ve,stopSpritePreview:Ps,renderSpriteStudio:Ft,renderStudioSkins:kn,openBackgroundModal:As,renderStudioOrbs:Es,openOrbUploadModal:Hs,renderStudioMaps:da,renderStudioLobby:_t,renderStudioScenes:Gt,renderStudioAudio:Do,renderStudioWeather:Lo,renderStudioDice:Bo,renderPayments:Ds,renderSupport:Ls,renderLiveOps:Bs,updateSidebarServerBadge:Rs}=pe;document.addEventListener("click",async a=>{let e=a.target.closest("[data-act]");if(!e)return;let t=e.dataset.act,s=Number(e.dataset.id);try{if(t==="edit-user")ys(s);else if(t==="ban-user")_s(s);else if(t==="mute-user")Ss(s);else if(t==="unban-user"){let o=await xe(`/users/${s}/unban`,{method:"POST"});$e(o.message,o.success?"success":"error"),pe.state.currentTab==="users"&&await ua()}else if(t==="unmute-user"){let o=await xe(`/users/${s}/unmute`,{method:"POST"});$e(o.message,o.success?"success":"error"),pe.state.currentTab==="users"&&await ua()}else if(t==="close-room"){if(!confirm(`Bu\u1ED9c \u0111\xF3ng ph\xF2ng #${s}?`))return;let o=await xe(`/rooms/${s}/close`,{method:"POST"});$e(o.message,o.success?"success":"error"),pa(ue("roomStatusSelect")?.value||"all")}else if(t==="delete-room"){if(!confirm(`X\xF3a v\u0129nh vi\u1EC5n ph\xF2ng #${s}?`))return;let o=await xe(`/rooms/${s}`,{method:"DELETE"});$e(o.message,o.success?"success":"error"),pa(ue("roomStatusSelect")?.value||"all")}else if(t==="edit-question")ks(s);else if(t==="delete-question"){if(!confirm(`X\xF3a c\xE2u h\u1ECFi #${s}?`))return;let o=await xe(`/questions/${s}`,{method:"DELETE"});$e(o.message,o.success?"success":"error"),In(ue("qSearchInput")?.value||"")}else if(t==="edit-tarot")$s(s);else if(t==="edit-char")Ts(s);else if(t==="quick-block-ip")Ns(e.dataset.ip||"");else if(t==="unblock-ip"){if(!confirm("G\u1EE1 ch\u1EB7n \u0111\u1ECBa ch\u1EC9 IP n\xE0y?"))return;let o=await xe(`/security/blacklist/${s}`,{method:"DELETE"});$e(o.message,o.success?"success":"error"),An()}else if(t==="quick-ban-uid"){if(!confirm(`Kh\xF3a t\xE0i kho\u1EA3n #${s} trong 24 gi\u1EDD v\xEC h\xE0nh vi kh\u1EA3 nghi?`))return;let o=await xe(`/users/${s}/ban`,{method:"POST",body:JSON.stringify({duration_minutes:1440,reason:"Ph\xE1t hi\u1EC7n h\xE0nh vi gian l\u1EADn t\u1EEB h\u1EC7 th\u1ED1ng SOC"})});$e(o.message,o.success?"success":"error"),Pn()}else if(t==="select-npc-slot")Ye.slot=e.dataset.slot||"monster",Ye.mode="idle",Ye.idleDataUrls=[],Ye.attackDataUrls=[],Ye.frameIdx=0,Ft();else if(t==="reset-npc-slot"){let o=e.dataset.slot||"monster";if(!confirm(`Kh\xF4i ph\u1EE5c ${o} v\u1EC1 sprite m\u1EB7c \u0111\u1ECBnh v\xE0 x\xF3a \u1EA3nh custom tr\xEAn \u1ED5 c\u1EE9ng?`))return;let n=await xe(`/assets/npcs/${o}/reset`,{method:"POST"});$e(n.message,n.success?"success":"error"),Ye.idleDataUrls=[],Ye.attackDataUrls=[],Ft()}else if(t==="studio-subtab")pe.state.studioSubTab=e.dataset.sub||"npcs",Ft();else if(t==="select-skin-slot")Ve.skinId=s,Ve.mode="idle",Ve.idleDataUrls=[],Ve.runDataUrls=[],Ve.hurtDataUrls=[],Ve.frameIdx=0,kn();else if(t==="reset-skin-slot"){if(!confirm("Kh\xF4i ph\u1EE5c \u1EA3nh g\u1ED1c cho trang ph\u1EE5c n\xE0y?"))return;let o=await xe(`/assets/skins/${s}/reset`,{method:"POST"});$e(o.message,o.success?"success":"error"),Ve.idleDataUrls=[],Ve.runDataUrls=[],Ve.hurtDataUrls=[],kn()}else if(t==="edit-bg-asset")As(s);else if(t==="upload-orb-img")Hs(e.dataset.key);else if(t==="reset-orb-img"){let o=e.dataset.key;if(!confirm(`Kh\xF4i ph\u1EE5c \u1EA3nh g\u1ED1c cho tinh c\u1EA7u ${o}?`))return;let n=await xe(`/assets/orbs/${o}/reset`,{method:"POST"});$e(n.message,n.success?"success":"error"),Es()}else if(t==="activate-map"){let o=e.dataset.id,n=await xe(`/assets/maps/${encodeURIComponent(o)}/activate`,{method:"POST"});$e(n.message,n.success?"success":"error"),da()}else if(t==="load-map-editor"){let o=e.dataset.id,n=Ie.maps.find(i=>i.id===o);if(n){Ie.editingId=n.is_custom?n.id:null,Ie.sourceMapId=n.id,Ie.name=n.is_custom?n.name:"B\u1EA3n sao t\u1EEB M\u1EB7c \u0111\u1ECBnh",Ie.imageUrl=n.image_url+(n.version?`?v=${n.version}`:""),Ie.pickedImageDataUrl=null;let i=n.board_path||Ie.defaultBoardPath;Ie.boardPath=i.map((h,m)=>({...h,index:m,role:ut({...h,index:m},i.length)})),Ie.chestWeights=Ue(n.chest_weights),Ie.selectedCell=0,Ie.undoStack=[],Ie.redoStack=[],da()}}else if(t==="delete-map"){let o=e.dataset.id;if(!confirm("X\xF3a v\u0129nh vi\u1EC5n b\u1EA3n \u0111\u1ED3 n\xE0y?"))return;let n=await xe(`/assets/maps/${encodeURIComponent(o)}`,{method:"DELETE"});$e(n.message,n.success?"success":"error"),Ie.editingId===o&&(Ie.editingId=null),Ie.sourceMapId===o&&(Ie.sourceMapId=null),da()}else if(t==="activate-lobby"){let o=e.dataset.id,n=await xe(`/assets/lobby/${encodeURIComponent(o)}/activate`,{method:"POST"});$e(n.message,n.success?"success":"error"),Se.pickedDayDataUrl=null,Se.pickedNightDataUrl=null,Se.previewId=e.dataset.id,Se.islands=[],_t()}else if(t==="preview-lobby"){let o=e.dataset.id,n=Se.presets.find(i=>i.id===o);if(n){let i=n.version?`?v=${n.version}`:"";Se.previewId=n.id,Se.pickedDayDataUrl=null,Se.pickedNightDataUrl=null,Se.previewDayUrl=n.day_url+i,Se.previewNightUrl=n.night_url+i,Se.islands=(n.islands||Se.defaultIslands).map(h=>({...h})),await _t(),ue("lobbySimStage")?.scrollIntoView({behavior:"smooth",block:"center"})}}else if(t==="edit-lobby"){let o=e.dataset.id,n=Se.presets.find(i=>i.id===o);if(n){let i=n.version?`?v=${n.version}`:"";Se.editingId=n.id,Se.editingName=n.name,Se.previewId=n.id,Se.pickedDayDataUrl=null,Se.pickedNightDataUrl=null,Se.previewDayUrl=n.day_url+i,Se.previewNightUrl=n.night_url+i,Se.islands=(n.islands||Se.defaultIslands).map(h=>({...h})),await _t(),ue("lobbyEditFormPanel")?.scrollIntoView({behavior:"smooth",block:"center"})}}else if(t==="reset-default-lobby"){if(!confirm("Kh\xF4i ph\u1EE5c S\u1EA3nh M\u1EB7c \u0110\u1ECBnh v\u1EC1 \u1EA3nh v\xE0 v\u1ECB tr\xED g\u1ED1c ban \u0111\u1EA7u?"))return;let o=await xe("/assets/lobby/default/reset",{method:"POST"});$e(o.message,o.success?"success":"error"),Se.editingId=null,Se.editingName="",Se.previewId="default",Se.islands=[],_t()}else if(t==="delete-lobby"){let o=e.dataset.id;if(!confirm("X\xF3a v\u0129nh vi\u1EC5n b\u1ED9 s\u1EA3nh ch\u1EDD n\xE0y?"))return;let n=await xe(`/assets/lobby/${encodeURIComponent(o)}`,{method:"DELETE"});$e(n.message,n.success?"success":"error"),Se.editingId===o&&(Se.editingId=null,Se.editingName=""),Se.previewId=null,Se.islands=[],_t()}else if(t==="console-cat")pe.state.consoleCategory=e.dataset.cat||"ALL",En(pe.state.consoleCategory,ue("consoleSearchInput")?.value||"");else if(t==="switch-scene-type")we.sceneType=e.dataset.type||"rating",we.editingId=null,we.name="",we.imageUrl=we.sceneType==="lab"?"/assets/scenes/bg_lab_default.png":"/assets/scenes/bg_rating_default.png",we.pickedImageDataUrl=null,we.spots=[],we.selectedSpotIdx=0,Gt();else if(t==="activate-scene-preset"){let o=e.dataset.id,n=await xe(`/assets/scenes/${we.sceneType}/${encodeURIComponent(o)}/activate`,{method:"POST"});$e(n.message,n.success?"success":"error"),we.spots=[],Gt()}else if(t==="edit-scene-preset"){let o=e.dataset.id,n=we.presets.find(i=>i.id===o);n&&(we.editingId=n.is_custom?n.id:null,we.name=n.is_custom?n.name:"",we.imageUrl=n.image_url+(n.version?`?v=${n.version}`:""),we.pickedImageDataUrl=null,we.spots=(n.spots||we.defaultSpots).map(i=>({...i})),we.selectedSpotIdx=0,await Gt(),ue("sceneEditorStage")?.scrollIntoView({behavior:"smooth",block:"center"}))}else if(t==="delete-scene-preset"){let o=e.dataset.id;if(!confirm("X\xF3a v\u0129nh vi\u1EC5n giao di\u1EC7n n\xE0y?"))return;let n=await xe(`/assets/scenes/${we.sceneType}/${encodeURIComponent(o)}`,{method:"DELETE"});$e(n.message,n.success?"success":"error"),we.spots=[],Gt()}}catch(o){$e(o.message||"C\xF3 l\u1ED7i x\u1EA3y ra","error")}});bn();document.querySelectorAll(".nav-item").forEach(a=>{a.addEventListener("mousedown",e=>{e.preventDefault()}),a.addEventListener("click",()=>{a.dataset.tab!==pe.state.currentTab&&at(a.dataset.tab)})});ue("liveToggleBtn").onclick=()=>{Be=!Be,Tn(),Cn(),Be?(at(pe.state.currentTab,{silent:!0}),Kt()):(ba(),pe.stopOverviewTelemetry())};ue("loginLockoutToggleBtn")&&(ue("loginLockoutToggleBtn").onclick=async()=>{let a=ue("loginLockoutToggleBtn");a.disabled=!0;try{let e=await xe("/security/login-lockout",{method:"POST",body:JSON.stringify({enabled:!Je})});e?.success&&(Je=!!e.enabled,wn(),$e(e.message||(Je?"\u0110\xE3 b\u1EADt kh\xF3a \u0111\u0103ng nh\u1EADp sai":"\u0110\xE3 t\u1EAFt kh\xF3a \u0111\u0103ng nh\u1EADp sai")))}catch(e){$e(e.message||"Kh\xF4ng th\u1EC3 \u0111\u1ED5i tr\u1EA1ng th\xE1i kh\xF3a \u0111\u0103ng nh\u1EADp","error")}finally{a.disabled=!1}});document.addEventListener("visibilitychange",()=>{document.hidden?pe.stopOverviewTelemetry():Be&&qe&&!Vt&&at(pe.state.currentTab,{silent:!0})});ue("modalCloseBtn").onclick=zt;ue("modalOverlay").onclick=a=>{a.target===ue("modalOverlay")&&zt()};ue("logoutBtn").onclick=()=>{localStorage.removeItem(We),qe=null,St()};ue("loginForm").onsubmit=async a=>{a.preventDefault(),ue("loginError").classList.add("hidden");try{let e=await xe("/login",{method:"POST",body:JSON.stringify({username:ue("loginUsername").value.trim(),password:ue("loginPassword").value})});if(!e.success){ue("loginError").textContent=e.message||"\u0110\u0103ng nh\u1EADp th\u1EA5t b\u1EA1i",ue("loginError").classList.remove("hidden");return}localStorage.setItem(We,e.token),qe=e.admin,$n()}catch(e){ue("loginError").textContent=e.message||"Kh\xF4ng th\u1EC3 k\u1EBFt n\u1ED1i server",ue("loginError").classList.remove("hidden")}};document.addEventListener("keydown",a=>{if(pe.state.currentTab!=="sprites"||pe.state.studioSubTab!=="maps")return;let e=document.activeElement?.tagName;if(e==="INPUT"||e==="TEXTAREA"||!(a.ctrlKey||a.metaKey))return;let s=(a.key||"").toLowerCase();s==="z"&&!a.shiftKey?(a.preventDefault(),Ms()):(s==="y"||s==="z"&&a.shiftKey)&&(a.preventDefault(),Is())});ps();(async function(){if(!localStorage.getItem(We))return St();try{let t=await xe("/me");t.success&&t.admin?(qe=t.admin,$n()):St(t.message||"Phi\xEAn Admin kh\xF4ng c\xF2n hi\u1EC7u l\u1EF1c")}catch(t){St(t.message||"Kh\xF4ng th\u1EC3 k\u1EBFt n\u1ED1i server")}})();
