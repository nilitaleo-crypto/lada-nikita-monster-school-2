/* Prehistoric cave school — resolution-independent, original hand-painted cave art.
   Scenes are separate environments, not a shared scene with a replaced word. */
(()=>{
'use strict';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const colors=[
 ['#bd7649','#4b2725','#e6ab68'],['#987253','#392b32','#d5a36f'],
 ['#ac684b','#352a38','#e1a05e'],['#b37c50','#342b2e','#edd09c'],
 ['#995344','#402531','#dfa66e'],['#a86b42','#42302b','#f8b35d'],
 ['#946453','#322b31','#e0aa7a'],['#a46e51','#3a2937','#e9b97d'],
 ['#a16c48','#46302c','#dfbd83'],['#75545d','#242c40','#f5bc78']
];
const glyphs={
 dino:'M4 54 Q21 38 43 47 Q51 23 76 20 Q94 18 106 25 L121 35 132 33 142 37 147 48 127 51 118 62 108 62 106 50 99 47 91 67 78 67 76 53 64 52 61 73 49 73 48 51 33 50 10 67 Z',
 bison:'M9 41 Q14 15 34 21 Q56 6 82 21 Q104 20 113 40 L130 42 143 54 121 53 118 70 107 70 102 50 83 50 80 70 69 70 64 52 35 52 30 70 17 70 15 51 Z',
 mammoth:'M6 47 Q18 24 39 21 Q63 3 89 25 Q111 28 121 45 Q125 62 111 62 L103 52 90 50 84 74 72 74 69 52 43 54 37 72 24 72 19 50 Z',
 horns:'M18 48 Q13 23 8 11 Q24 20 34 35 Q44 18 57 12 Q52 33 44 47 L51 62 23 62Z',
 hand:'M22 81 Q6 70 8 51 L7 17 Q10 10 16 18 L22 41 21 8 Q24 0 30 9 L32 39 36 6 Q41 -1 45 10 L43 41 51 15 Q58 11 60 22 L53 50 66 40 Q75 39 72 50 L50 81Z',
 footprints:'M24 58 Q11 48 18 31 Q23 21 39 25 Q58 27 58 42 Q55 60 39 65Z M8 21 Q2 12 10 7 Q16 6 19 14Z M29 13 Q25 3 35 2 Q43 6 41 17Z M52 18 Q50 10 59 10 Q66 15 60 24Z'
};
function shape(name,x,y,scale,fill,opacity=1,rotate=0){
 return '<path d="'+glyphs[name]+'" transform="translate('+x+' '+y+') rotate('+rotate+') scale('+scale+')" fill="'+fill+'" opacity="'+opacity+'" stroke="'+fill+'" stroke-linejoin="round" stroke-width="1.2"/>';
}
function sun(x,y,r){let o='<g stroke="#74351f" fill="none" opacity=".73" stroke-width="7"><circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';for(let i=0;i<12;i++){let a=Math.PI*i/6;o+='<path d="M'+(x+Math.cos(a)*(r+11))+' '+(y+Math.sin(a)*(r+11))+'L'+(x+Math.cos(a)*(r+27))+' '+(y+Math.sin(a)*(r+27))+'"/>'}return o+'</g>'}
function crystal(x,y,s){return '<g transform="translate('+x+' '+y+') scale('+s+')" filter="url(#glow)"><path d="M0 62 L12 14 29 0 46 19 56 62Z" fill="#d68b42" stroke="#ffdfa0" stroke-width="3"/><path d="M29 0L28 57 12 14Z" fill="#fff1a9" opacity=".82"/><path d="M28 57L46 19 29 0Z" fill="#e6bd70"/></g>'}
function torch(x,y,s=1){return '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-11 0L-4 143 12 143 10 0Z" fill="#6f3a25" stroke="#bc8051" stroke-width="3"/><path d="M-27 0L22 0 11 27-14 27Z" fill="#4b2e20" stroke="#c79564" stroke-width="3"/><path d="M-6 3Q-40-25-9-78Q-2-100 2-117Q12-77 20-74Q46-32 9 3Z" fill="#ffc055" opacity=".92" filter="url(#glow)"/><path d="M-4 2Q-24-38 3-70Q22-43 10 4Z" fill="#fff2a3"/></g>'}
function hills(i){let s='<path d="M0 560Q220 481 388 550T720 522T1113 545T1440 503L1440 960H0Z" fill="url(#floor)" stroke="#7b4b35" stroke-width="12"/>';for(let k=0;k<26;k++){const x=(k*137+i*43)%1430,y=775+(k*47)%180;s+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+(14+k%4*9)+'" ry="'+(4+k%3*4)+'" fill="#3d2726" opacity=".18"/>'}return s}
function sceneFeature(i){
 switch(i){
 case 0: return '<g opacity=".83">'+shape('hand',595,330,1.7,'#a33f2a',.74,-6)+shape('hand',828,270,1.12,'#f5d19e',.74,18)+shape('hand',1045,365,1.5,'#9b3729',.6,-10)+shape('hand',1192,208,.72,'#f5cc99',.73,8)+'</g>'+sun(950,223,30);
 case 1: return '<path d="M360 550Q730 440 1360 525" stroke="#502b27" stroke-width="3" fill="none" opacity=".6"/>'+shape('mammoth',630,230,2.3,'#542e2a',.65)+shape('bison',1085,250,1.4,'#7c3930',.62)+shape('dino',425,423,1.2,'#7e372b',.62);
 case 2: return '<g opacity=".65"><circle cx="905" cy="314" r="91" fill="none" stroke="#5b302e" stroke-width="10" stroke-dasharray="12 18"/><circle cx="905" cy="314" r="52" fill="none" stroke="#a45130" stroke-width="8"/></g>'+shape('dino',1130,235,1.4,'#6e3428',.7);
 case 3: return '<path d="M316 655Q740 700 1360 596" stroke="#e7ab6d" stroke-width="31" stroke-linecap="round" opacity=".18" fill="none"/>'+shape('footprints',855,360,.9,'#b35e32',.7,10)+shape('footprints',1030,280,.55,'#8f3a2b',.6,30);
 case 4: return '<path d="M859 143L838 310 917 391 855 600 M1186 162L1155 335 1209 417" stroke="#392b27" stroke-width="13" opacity=".36" fill="none"/>'+shape('mammoth',1120,363,1.25,'#6b3b32',.7);
 case 5: return '<g><ellipse cx="1080" cy="760" rx="270" ry="84" fill="#57382c" opacity=".54"/><path d="M838 748 Q1084 620 1332 747" stroke="#da9a58" stroke-width="24" fill="none" opacity=".55"/></g>'+shape('dino',1100,310,1.5,'#884b36',.68);
 case 6: return '<g>'+[0,1,2,3].map((j)=>'<ellipse cx="'+(650+j*140)+'" cy="790" rx="53" ry="20" fill="'+['#aa4026','#e4bd8b','#2a2425','#9b683f'][j]+'" stroke="#e0b77a" stroke-width="9"/>').join('')+'</g>'+shape('hand',890,232,2.3,'#91432a',.65);
 case 7: return [0,1,2].map(j=>'<g><path d="M'+(460+j*295)+' 680V383 Q'+(595+j*295)+' 156 '+(730+j*295)+' 383 V680Z" fill="#2d2526" stroke="#d8a579" stroke-width="22"/><path d="M'+(493+j*295)+' 661V403 Q'+(595+j*295)+' 250 '+(697+j*295)+' 403 V661Z" fill="url(#door)" opacity=".77"/></g>').join('');
 case 8: return '<g opacity=".77">'+[0,1,2].map(j=>'<path d="M'+(523+j*232)+' 452q99 -67 199 1v86q-101 32-199 0Z" fill="#daa679" stroke="#814d39" stroke-width="6"/>').join('')+'</g>'+sun(1100,227,21);
 case 9: return sun(1130,204,52)+shape('mammoth',744,245,1.8,'#50312d',.68)+shape('bison',1030,275,1.6,'#89462f',.66)+shape('dino',487,345,1.35,'#934630',.7);
 default:return '';
 }
}
function svg(i){
 i=Math.max(0,Math.min(9,Math.floor(i)));const [rock,shadow,light]=colors[i];
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 1440 960" aria-hidden="true">';
 s+='<defs><radialGradient id="rock"><stop stop-color="'+light+'"/><stop offset=".52" stop-color="'+rock+'"/><stop offset="1" stop-color="'+shadow+'"/></radialGradient><linearGradient id="floor" x2=".2" y2="1"><stop stop-color="'+rock+'"/><stop offset="1" stop-color="'+shadow+'"/></linearGradient><radialGradient id="light"><stop stop-color="#ffe5a8" stop-opacity=".34"/><stop offset="1" stop-color="#f4b25d" stop-opacity="0"/></radialGradient><linearGradient id="door" x2="0" y2="1"><stop stop-color="#bd915e"/><stop offset=".8" stop-color="#4d392e"/></linearGradient><filter id="grain"><feTurbulence baseFrequency=".07" numOctaves="2" seed="'+(i+3)+'" stitchTiles="stitch" result="t"/><feColorMatrix in="t" type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".13"/></feComponentTransfer></filter><filter id="glow"><feGaussianBlur stdDeviation="1.1"/></filter></defs>';
 s+='<rect width="1440" height="960" fill="'+shadow+'"/><path d="M0 0H1440V960H0Z" fill="url(#rock)"/>';
 s+='<path d="M0 0 Q190 56 275 165 Q355 220 325 420 Q259 623 302 960H0Z" fill="'+shadow+'" opacity=".88"/><path d="M1440 0Q1330 143 1340 340T1428 960H1440Z" fill="'+shadow+'" opacity=".78"/>';
 s+='<path d="M280 185Q700 42 1372 165L1315 696Q780 766 307 653Z" fill="#e9ad76" opacity=".22" stroke="#edb98b" stroke-width="10"/>';
 s+='<ellipse cx="990" cy="425" rx="510" ry="360" fill="url(#light)"/><path d="M300 180Q750 46 1335 145" fill="none" stroke="#f0c18b" stroke-width="16" opacity=".22"/>';
 s+=hills(i);
 s+='<path d="M0 0 Q80 225 0 465M1440 0Q1360 238 1440 395" stroke="'+shadow+'" stroke-width="80" fill="none"/>';
 for(let k=0;k<13;k++){const x=75+k*113+(i%3)*14,y=38+(k*67)%68;const h=28+(k*43)%133;s+='<path d="M'+(x-31)+' 0 Q'+x+' '+(y+8)+' '+(x+18)+' 0L'+(x+4)+' '+h+'Z" fill="'+(k%2?rock:shadow)+'" stroke="'+shadow+'" stroke-width="3"/>'}
 s+='<g opacity=".65">'+shape('hand',475,151,.76,'#7b3526',.66,-9)+shape('hand',1250,478,.52,'#642d25',.58,13)+shape('dino',510,125,.84,'#763e2e',.68)+'</g>';
 s+=sceneFeature(i);
 s+='<g opacity=".25">'+Array.from({length:18},(_,k)=>{let x=354+(k*97)%1010,y=172+(k*53)%520;return '<circle cx="'+x+'" cy="'+y+'" r="'+(2+k%4*2)+'" fill="#53302a"/>'}).join('')+'</g>';
 s+='<rect x="335" y="132" width="1000" height="535" filter="url(#grain)" opacity=".5"/>';
 s+=torch(176,366,1.1)+crystal(48,769,1.7)+crystal(1311,742,1.2);
 s+='<path d="M0 910Q350 860 795 932T1440 900V960H0Z" fill="'+shadow+'" opacity=".46"/>';
 s+='</svg>';return s;
}
const root='images/dino-school/reading-hq/';
const rooms=Object.freeze(Array.from({length:10},(_,i)=>root+'room-'+String(i+1).padStart(2,'0')+'.webp'));
const icons=Object.freeze(Object.fromEntries(['berry','burrow','cat','dino','hand','horns','moon','mother','mountain','paw'].map(name=>[name,root+'icon-'+name+'.webp'])));
window.TivvigCaveArt=Object.freeze({url:i=>rooms[Math.max(0,Math.min(9,Math.floor(i)))],rooms,icons,stone:root+'stone.webp',teacher:root+'puhlis.webp',fallback:i=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(i)),svg,shapeNames:Object.keys(glyphs)});
})();