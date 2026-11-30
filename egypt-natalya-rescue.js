/* Tivvig · Apophis prison: six sequential speech therapist trials.
 * Adult verifies off-screen speech and movements; no fictitious automatic assessment.
 * All gameplay buttons have stable native IDs for room-authoritative Firebase mirroring.
 */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const scene=$('natalyaScene'),line=$('natalyaMessage'),q=$('natQuest');
if(!scene||!line||!q)return;
const STORAGE='tivvig_natalya_rescue_progress_v1';
const REWARD='tivvig_reward_natalya_freed_v1';
const BACKGROUNDS=[
 'images/nat-mirror-cinematic.webp','images/nat-chest-cinematic.webp',
 'images/nat-snow-1.webp','images/nat-fresco-cinematic.webp',
 'images/nat-strength-cinematic.webp','images/nat-pharaoh-cinematic.webp'
];
const articulation=[
 {name:'Обезьянка',short:'ГУБЫ',type:'monkey',
  instruction:'Спрячь нижнюю губу, затем верхнюю, потом обе.',
  adult:'По памятке логопеда: каждый вариант удерживать 5 секунд, отработать около 30 секунд. Не прикусывать больно.'},
 {name:'Крокодил',short:'КРОКОДИЛ',type:'crocodile',
  instruction:'Покажи нижние зубы, не двигая верхней губой.',
  adult:'Зубы вместе. Опускаем лишь нижнюю губу, открывая нижние зубы. Повторить 10 раз.'},
 {name:'Счёт',short:'ОДИН ВДОХ',type:'breath',
  instruction:'Вдохни носом и посчитай на одном выдохе.',
  adult:'После вдоха носом считайте «один, два…» на естественном выдохе, смыкая губы после каждого числа. Не добирайте воздух; остановитесь, когда нужно вдохнуть.'},
 {name:'Разминка',short:'4 ДВИЖЕНИЯ',type:'warmup',
  instruction:'Забор — слоник — окно — трубочка.',
  adult:'По кругу 4 раза: «забор» — зубы вместе; «слоник» — губы вперёд; «окно» — широкий рот; «трубочка» — губы округлить.'},
 {name:'Поцелуйчики',short:'ФИГУРЫ',type:'kisses',
  instruction:'Рисуй сомкнутыми губами фигуры.',
  adult:'Сомкнутыми вытянутыми губами «нарисовать» круг, треугольник, квадрат и букву А. По памятке — около 1 минуты.'},
 {name:'Штанга',short:'ЯЗЫЧОК',type:'barbell',
  instruction:'Удерживай язычок у верхних зубов.',
  adult:'Только под наблюдением взрослого: кончик языка прижимает ватную палочку к бугоркам за верхними зубами (альвеолам). В памятке — до 1 минуты; прекратить при дискомфорте, не помещать палочку глубоко в рот.'}
];
const objects=[
 ['Мангал','grill','Мангал нужен, чтобы готовить еду на углях.'],
 ['Лопата','shovel','Лопата нужна для того, чтобы копать.'],
 ['Пенал','case','Пенал нужен, чтобы хранить карандаши и ручки.'],
 ['Кукла','doll','Кукла нужна, чтобы играть.'],
 ['Лупа','glass','Лупа нужна, чтобы рассматривать мелкие предметы.'],
 ['Булавка','pin','Булавка нужна, чтобы скреплять ткань.'],
 ['Палатка','tent','Палатка нужна, чтобы ночевать на природе.'],
 ['Баклажан','eggplant','Баклажан нужен, чтобы готовить еду.'],
 ['Лыжи','skis','Лыжи нужны, чтобы кататься по снегу.'],
 ['Ластик','eraser','Ластик нужен, чтобы стирать карандаш.']
];
const lines=[
 ['Белый снег. Белый мел.','снег','Прочитайте строку вместе, выделяя звук «Л» в словах «белый», «мел».'],
 ['Белый сахар тоже бел.','sugar','Прочитайте вслух, попроси Ладу повторить.'],
 ['А вот белка не бела.','squirrel','Здесь «белка» похожа на «белая», но белка рыжая. Обсудите почему.'],
 ['Белой даже не была.','squirrel','Прочитайте заключительную строку и всё стихотворение целиком.']
];
const verbs=[
 ['Папа плавал.','swim','Что делал папа? Папа плавал.'],
 ['Мама гладила.','iron','Что делала мама? Мама гладила.'],
 ['Сын гулял с собакой.','dog','Что делал сын? Сын гулял с собакой.'],
 ['Папа читал.','read','Что делал папа? Папа читал.'],
 ['Мама пела.','sing','Что делала мама? Мама пела.'],
 ['Сын играл.','ball','Что делал сын? Сын играл.'],
 ['Папа ловил рыбу.','fish','Что делал папа? Папа ловил рыбу.'],
 ['Мама мыла посуду.','wash','Что делала мама? Мама мыла посуду.'],
 ['Сын бегал.','run','Что делал сын? Сын бегал.'],
 ['Папа говорил по телефону.','phone','Что делал папа? Папа говорил.'],
 ['Мама подметала.','sweep','Что делала мама? Мама подметала.'],
 ['Сын ходил в кино.','movie','Куда ходил сын? Сын ходил в кино.'],
 ['Мама покупала продукты.','cart','Что делала мама? Мама покупала.'],
 ['Папа спал.','sleep','Что делал папа? Папа спал.'],
 ['Сын качался на качелях.','swing','Что делал сын? Сын качался.'],
 ['Мама танцевала.','dance','Что делала мама? Мама танцевала.']
];
const motor=[
 {name:'Волшебный лист',type:'paper',instruction:'Скомкай лист одной рукой и расправь.',
  adult:'Материал: 1 лист А4. Скомкать лист одной рукой, не помогая другой, затем расправить. По возможности повторить второй рукой.'},
 {name:'Три положения пальцев',type:'fingers',instruction:'Повтори положения пальцев пять раз.',
  adult:'Сложи руки как на рисунке: ладони домиком, затем соединение пальцев «рамкой», затем пальцы вытянуты поперёк. Повторить всю серию 5 раз.'},
 {name:'Сила эспандера',type:'squeeze',instruction:'Сожми кольцо правой и левой рукой.',
  adult:'Материал: мягкий эспандер-кольцо. Каждой рукой по 10 спокойных сжатий; не перенапрягать кисть.'}
];
const gestures=[
 {name:'Руки вверх',type:'pose-up',instruction:'Подними обе руки вверх.',adult:'Первая цепочка, движение 1 из 4. Подними обе руки вверх.'},
 {name:'Одна рука вверх',type:'pose-one',instruction:'Правая рука вверх, левая на пояс.',adult:'Первая цепочка, движение 2 из 4.'},
 {name:'Руки вперёд',type:'pose-forward',instruction:'Выпрями обе руки перед собой.',adult:'Первая цепочка, движение 3 из 4.'},
 {name:'Руки вниз',type:'pose-down',instruction:'Опусти обе руки вниз. Затем повтори всю первую цепочку три раза.',adult:'Первая цепочка, движение 4 из 4. Повторить все четыре движения подряд трижды.'},
 {name:'Рука в сторону',type:'pose-left',instruction:'Отведи левую руку в сторону.',adult:'Вторая цепочка, движение 1 из 4.'},
 {name:'Руки на пояс',type:'pose-waist',instruction:'Поставь обе руки на пояс.',adult:'Вторая цепочка, движение 2 из 4.'},
 {name:'Рука в сторону и за спину',type:'pose-back',instruction:'Правая рука в сторону, левая за спину.',adult:'Вторая цепочка, движение 3 из 4.'},
 {name:'Руки вниз',type:'pose-finish',instruction:'Опусти обе руки вниз. Теперь повтори вторую цепочку три раза.',adult:'Вторая цепочка, движение 4 из 4. Повторить все четыре движения подряд трижды.'},
 {name:'Птички клюют',type:'peck',instruction:'Поставь три точки внутри круга.',adult:'На листе нарисуйте круг около 10 см. Локоть остаётся на столе. Поставить три точки, повторить пять раз.'}
];
const LEVELS=[
 {name:'Зеркало Бастет',background:BACKGROUNDS[0],steps:articulation,kind:'face'},
 {name:'Сундук вещей',background:BACKGROUNDS[1],steps:objects,kind:'object'},
 {name:'Белый папирус',background:BACKGROUNDS[2],steps:lines,kind:'poem'},
 {name:'Ожившие фрески',background:BACKGROUNDS[3],steps:verbs,kind:'verb'},
 {name:'Сила рук',background:BACKGROUNDS[4],steps:motor,kind:'hand'},
 {name:'Последняя печать',background:BACKGROUNDS[5],steps:gestures,kind:'gesture'}
];
let phase='prison',level=0,step=0,inspections=0,signal='',revealed=false,finished=false;
const saved=(()=>{try{return JSON.parse(localStorage.getItem(STORAGE)||'null')}catch{return null}})();
const already=(()=>{try{return localStorage.getItem(REWARD)==='unlocked'}catch{return false}})();
const params=new URLSearchParams(location.search);
const shared=params.get('coop')==='1', replay=params.get('replay')==='1';
// Completion is a permanent reward, NOT a gate that disables future exercises.
// In co-op, only this room's Firebase action history can restore a session.
if(replay||shared){phase='prison';level=0;step=0;finished=already;}
else if(saved&&saved.started&&Number.isInteger(saved.level)&&saved.level>=0&&saved.level<LEVELS.length){
 phase=saved.paused?'prison':'trial';level=saved.level;step=Math.max(0,Math.min(LEVELS[level].steps.length-1,saved.step|0));finished=already;
}
else if(already){phase='prison';finished=true;}
function persist(paused=false){
 if(shared)return; // Do not mix old local checkpoints with the active online room.
 try{localStorage.setItem(STORAGE,JSON.stringify({started:phase==='trial'||paused,paused,level,step}))}catch{}
}
function message(t){
 signal=t;line.textContent=t;scene.classList.remove('is-attention');void scene.offsetWidth;scene.classList.add('is-attention');
}
function inspect(){
 inspections++;$('natalyaLock').classList.add('is-listened');
 message('У Апопа шесть печатей. Их снимут задания Натальи!');
}
function plain(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function svg(content){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 310" aria-hidden="true" role="img">'+content+'</svg>';}
const gold='#efd398',ink='#4a3240',teal='#43bfc3';
function sceneSvg(type){
 if(type==='monkey')return svg('<circle cx="220" cy="155" r="103" fill="#8b6149" stroke="#f8d993" stroke-width="9"/><circle cx="112" cy="144" r="35" fill="#a77854"/><circle cx="328" cy="144" r="35" fill="#a77854"/><ellipse cx="220" cy="183" rx="78" ry="67" fill="#dbad83"/><circle cx="180" cy="123" r="14" fill="#29272f"/><circle cx="260" cy="123" r="14" fill="#29272f"/><ellipse cx="220" cy="188" rx="22" ry="15" fill="#563b39"/><path d="M174 219Q220 250 266 219" fill="none" stroke="#62313c" stroke-width="13" stroke-linecap="round"/><path d="M174 215Q220 203 266 215" fill="none" stroke="#ec8998" stroke-width="10"/>');
 if(type==='crocodile')return svg('<path d="M49 176Q98 75 258 90L329 142L395 166L370 219L249 236L100 218Z" fill="#89ad61" stroke="#385a54" stroke-width="7"/><path d="M88 170L274 155L394 170L364 205L206 220L94 196Z" fill="#d0cf88"/><path d="M86 176L370 187" stroke="#233a41" stroke-width="7"/><path d="M120 170L130 193L147 172L163 196L184 176L200 199L219 179L235 202L260 181L283 197L300 177L318 195L337 178" fill="none" stroke="white" stroke-width="9"/><circle cx="223" cy="117" r="27" fill="#d5da7c"/><circle cx="223" cy="117" r="12" fill="#273c43"/><circle cx="347" cy="160" r="7" fill="#254d42"/><path d="M98 125L87 99L110 112L120 85L148 100L162 77L187 92" fill="#537d4c" stroke="#3d6148" stroke-width="5"/>');
 if(type==='breath')return svg('<circle cx="220" cy="154" r="111" fill="#0b6e86aa" stroke="'+gold+'" stroke-width="8"/><path d="M110 153Q162 83 218 152T330 153" fill="none" stroke="#caf6f2" stroke-width="12" stroke-linecap="round"/><path d="M208 100L257 153L207 202" fill="none" stroke="#fff6d7" stroke-width="12" stroke-linecap="round"/><circle cx="115" cy="91" r="9" fill="#fbf0bc"/><circle cx="304" cy="217" r="7" fill="#fbf0bc"/>');
 if(type==='warmup')return svg('<g fill="#f2e1b8" stroke="#6b4c53" stroke-width="5"><rect x="37" y="86" width="155" height="63" rx="28"/><rect x="248" y="86" width="155" height="63" rx="28"/><ellipse cx="113" cy="231" rx="82" ry="40"/><ellipse cx="322" cy="231" rx="82" ry="40"/></g><g fill="none" stroke="#a34d68" stroke-width="11" stroke-linecap="round"><path d="M54 113H175M288 116H368M63 230H161M289 233H356"/></g><path d="M88 103v27m24-27v27m25-27v27M301 103q13 26 28 0M96 225q17 30 32 0M322 220q30 20 0 34" fill="none" stroke="#fff4db" stroke-width="5"/>');
 if(type==='kisses')return svg('<g fill="none" stroke="#ffdf9e" stroke-width="12" stroke-linejoin="round"><circle cx="85" cy="105" r="42"/><path d="M197 65L148 148H249Z"/><rect x="296" y="64" width="85" height="83" rx="4"/><path d="M157 264L199 184L240 264M173 237H226"/></g><path d="M53 231Q85 196 115 231Q84 254 53 231Z" fill="#f2a0a8" stroke="#b95d7b" stroke-width="5"/>');
 if(type==='barbell')return svg('<path d="M83 103Q210 53 347 103L323 231Q220 279 116 231Z" fill="#e1ae93" stroke="#a77965" stroke-width="6"/><path d="M160 116Q220 176 282 116" fill="none" stroke="#934e61" stroke-width="11"/><path d="M152 114Q221 137 291 114" fill="none" stroke="#f9d7b3" stroke-width="14"/><rect x="214" y="47" width="13" height="140" rx="5" fill="#f5eed9" transform="rotate(5 220 118)"/><circle cx="221" cy="49" r="17" fill="white"/><path d="M145 92Q218 57 296 92" fill="none" stroke="'+gold+'" stroke-width="4" stroke-dasharray="7 8"/>');
 return svg('<circle cx="220" cy="150" r="80" fill="#ffe0a7"/>');
}
function itemSvg(type){
 const fill=' fill="#e5c48e" stroke="#51424a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
 const lines={
 grill:'<rect x="105" y="102" width="228" height="95" rx="12"'+fill+'/><path d="M130 128H310M130 151H310M130 172H310" stroke="#523d3c" stroke-width="6"/><path d="M135 200L116 286M303 200L326 286" stroke="#51424a" stroke-width="12"/><path d="M180 85Q159 54 186 31M250 85Q228 52 256 22" fill="none" stroke="#ffd788" stroke-width="10"/>',
 shovel:'<path d="M105 210L263 70" stroke="#a8774f" stroke-width="19" stroke-linecap="round"/><path d="M261 68L289 40L317 70L288 96Z" fill="none" stroke="#ddd8cb" stroke-width="12"/><path d="M79 216Q54 275 118 282L165 218L116 181Z" fill="#93a5aa" stroke="#42505c" stroke-width="8"/>',
 case:'<rect x="77" y="102" width="284" height="126" rx="24" fill="#508eb4" stroke="#e5c28f" stroke-width="9"/><path d="M78 140H360" stroke="#f5cd75" stroke-width="8"/><rect x="190" y="130" width="49" height="19" rx="5" fill="#e6cf96"/><circle cx="135" cy="189" r="20" fill="#eecc81"/><path d="M265 198l25-42 32 42" fill="none" stroke="#f7d0b7" stroke-width="8"/>',
 doll:'<circle cx="220" cy="80" r="49" fill="#eac49c" stroke="#765e54" stroke-width="7"/><path d="M181 66Q188 12 224 22Q270 23 262 74" fill="#774d38"/><path d="M180 142L260 142L292 272H150Z" fill="#b65e71" stroke="#e6b88f" stroke-width="8"/><path d="M182 157L98 218M257 157L339 215M199 273L186 298M247 273L262 298" stroke="#e8bb91" stroke-width="17" stroke-linecap="round"/><circle cx="203" cy="80" r="5"/><circle cx="238" cy="80" r="5"/>',
 glass:'<circle cx="184" cy="112" r="73" fill="#bdebf1a8" stroke="#c69d65" stroke-width="17"/><path d="M240 171L342 274" stroke="#9b653f" stroke-width="27" stroke-linecap="round"/><path d="M156 72Q179 54 200 65" stroke="white" stroke-width="11" fill="none"/>',
 pin:'<path d="M94 167Q96 72 217 70Q361 69 359 177Q352 237 238 233L120 229Q90 226 94 167" fill="none" stroke="#f5dfb5" stroke-width="14"/><path d="M139 170L326 226M139 170L330 121" stroke="#b9aeb1" stroke-width="8"/><rect x="112" y="150" width="45" height="38" rx="8" fill="#b3a4aa" stroke="#e4cda7" stroke-width="6"/>',
 tent:'<path d="M220 40L62 262H383Z" fill="#83a965" stroke="#e5c68d" stroke-width="9"/><path d="M220 42L254 262H173Z" fill="#4e775c" stroke="#e1bf80" stroke-width="7"/><path d="M220 164L174 262H254Z" fill="#2f4954"/><path d="M61 263H384" stroke="#64594d" stroke-width="11"/>',
 eggplant:'<path d="M192 103Q133 119 119 187Q112 280 207 283Q285 281 322 200Q346 143 283 112Q242 88 192 103Z" fill="#694276" stroke="#c7a4c9" stroke-width="9"/><path d="M221 107Q208 82 182 83L202 46L236 80L281 67L264 112" fill="#65925d" stroke="#477754" stroke-width="7"/><path d="M171 156Q133 196 153 232" stroke="#b888c7" stroke-width="9" fill="none"/>',
 skis:'<path d="M108 247L299 50M153 274L344 82" stroke="#c77b62" stroke-width="23" stroke-linecap="round"/><path d="M95 245q-11 32 29 31M142 273q-10 36 29 31" fill="none" stroke="#deae93" stroke-width="10"/><path d="M83 76L317 254M323 77L90 254" stroke="#6c594c" stroke-width="6"/><path d="M81 68L69 89M331 68L349 87" stroke="#d0c0a2" stroke-width="10"/>',
 eraser:'<path d="M120 248L58 167L211 75L362 155L229 271Z" fill="#db726e" stroke="#e6b28a" stroke-width="8"/><path d="M210 75L362 155L284 224L132 144Z" fill="#79a7ce" stroke="#f5d9be" stroke-width="7"/>'
 };
 return svg(lines[type]||lines.shovel);
}
function actionSvg(type){
 const body='<circle cx="195" cy="91" r="26" fill="#e8c69b" stroke="#593f43" stroke-width="7"/>';
 const person='<path d="M195 119V216M195 149L126 190M195 149L256 175M195 215L145 283M195 215L254 284" fill="none" stroke="#ecbd8f" stroke-width="17" stroke-linecap="round"/>';
 const extras={
 swim:'<path d="M55 214Q100 186 140 214T225 214T310 214T394 214" stroke="#a0edf2" stroke-width="14" fill="none"/><path d="M142 139L254 156L300 187" stroke="#e9bb91" stroke-width="18" fill="none"/><circle cx="118" cy="127" r="29" fill="#e8c69b"/>',
 iron:'<path d="M70 231H377" stroke="#e5caa5" stroke-width="15"/><path d="M269 190L311 167L357 209H268Z" fill="#9bafbd" stroke="#4e5f6b" stroke-width="8"/><path d="M205 160L268 193" stroke="#e9bc93" stroke-width="16"/>',
 dog:'<path d="M239 218h96l27 34h-102Z" fill="#bd8d65"/><circle cx="340" cy="218" r="21" fill="#bd8d65"/><path d="M229 180Q297 148 338 191" fill="none" stroke="#e6d29b" stroke-width="5"/><path d="M246 251v27m83-25v27" stroke="#9a7658" stroke-width="10"/>',
 read:'<path d="M207 160Q272 125 351 166V251Q277 220 207 250Z" fill="#e7e3c3" stroke="#b18c6b" stroke-width="6"/><path d="M207 160Q148 130 76 164V251Q147 224 207 250Z" fill="#fff7d6" stroke="#b18c6b" stroke-width="6"/><path d="M206 157v96" stroke="#9a735b" stroke-width="7"/>',
 sing:'<text x="262" y="95" font-size="68" fill="#ffeab5">♫</text><text x="312" y="143" font-size="56" fill="#c8f5ef">♪</text>',
 ball:'<circle cx="324" cy="217" r="39" fill="#c86d79" stroke="#f6dfa6" stroke-width="8"/><path d="M287 206q34-32 73 21M326 178v75" stroke="#fbe2a2" stroke-width="7" fill="none"/>',
 fish:'<path d="M280 210Q310 175 358 207Q313 244 280 210L252 185V235Z" fill="#7ac2b7" stroke="#ddedbf" stroke-width="7"/><path d="M209 153L262 235" stroke="#e6cba4" stroke-width="7"/>',
 wash:'<path d="M249 220H375V281H249Z" fill="#7ba2b2" stroke="#f0d7b1" stroke-width="8"/><path d="M269 218Q261 177 306 168Q352 173 350 218" stroke="#d8f4f6" stroke-width="7" fill="none"/>',
 run:'<path d="M194 154L265 129M195 206L121 253M195 208L292 265" stroke="#edc99c" stroke-width="20" fill="none" stroke-linecap="round"/>',
 phone:'<path d="M258 75Q283 48 307 78L297 125Q261 119 258 75" fill="#c7b3a8" stroke="#5b5963" stroke-width="8"/><path d="M209 143L271 104" stroke="#edc99c" stroke-width="15"/>',
 sweep:'<path d="M224 150L311 277" stroke="#a4774d" stroke-width="11"/><path d="M303 258L356 281L293 295Z" fill="#d3ad71"/>',
 movie:'<rect x="248" y="87" width="132" height="103" rx="9" fill="#3e4158" stroke="#e5d3a0" stroke-width="8"/><path d="M248 110H377" stroke="#e5d3a0" stroke-width="8"/><path d="M258 93l23 20m17-20 21 20m19-20 21 20" stroke="#a9c4c0" stroke-width="8"/>',
 cart:'<path d="M239 174H370L347 251H260Z" fill="#d2ac74" stroke="#a27f60" stroke-width="9"/><circle cx="274" cy="275" r="14" fill="#5b5a62"/><circle cx="333" cy="275" r="14" fill="#5b5a62"/>',
 sleep:'<path d="M65 230H384" stroke="#f3d8a0" stroke-width="14"/><rect x="67" y="180" width="325" height="54" rx="13" fill="#96a5c5"/><text x="320" y="97" font-size="70" fill="#ffedbc">zZ</text>',
 swing:'<path d="M288 27L257 190M380 27L351 190M252 191H360" stroke="#ecd9b5" stroke-width="10" fill="none"/><circle cx="299" cy="122" r="28" fill="#eac499"/>',
 dance:'<path d="M195 155L106 86M195 155L301 86M195 213L110 270M195 213L314 262" stroke="#f1c391" stroke-width="16" fill="none" stroke-linecap="round"/><text x="316" y="91" font-size="50" fill="#ffe6a3">♪</text>'
 };
 if(type==='swim')return svg(extras.swim);
 return svg(body+person+(extras[type]||''));
}
function handSvg(type){
 if(type==='paper')return svg('<path d="M140 65L292 41L336 204L184 236Z" fill="#fff5dd" stroke="#d7c09b" stroke-width="8"/><path d="M190 132q34-55 86 17l-30 61-52-23z" fill="#f7ebd5" stroke="#a6a1a0" stroke-width="4"/><path d="M101 290Q64 204 133 153L171 138L201 153L192 199L234 173Q266 164 278 187L208 278Z" fill="#edc49c" stroke="#a4766c" stroke-width="8"/>');
 if(type==='fingers')return svg('<g fill="#efc79e" stroke="#9b7466" stroke-width="7"><path d="M80 253L139 169L183 113L197 132L178 182L202 138L219 157L211 204L238 174L256 193L235 265Z"/><path d="M360 253L301 169L257 113L243 132L262 182L238 138L221 157L229 204L202 174L184 193L205 265Z"/></g><path d="M190 121L250 121" stroke="#fff4c7" stroke-width="8" stroke-dasharray="8 8"/>');
 return svg('<path d="M105 238Q101 158 148 148Q186 150 197 180L236 171L251 193L276 186L294 213L253 280H156Z" fill="#e8bd94" stroke="#986b60" stroke-width="8"/><ellipse cx="252" cy="172" rx="67" ry="63" fill="none" stroke="#a9d76f" stroke-width="35"/><ellipse cx="252" cy="172" rx="67" ry="63" fill="none" stroke="#e7e7b1" stroke-width="5" stroke-dasharray="10 16"/>');
}
function gestureSvg(type){
 if(type==='peck')return svg('<circle cx="255" cy="157" r="91" fill="#f6ead1c9" stroke="#a87850" stroke-width="8"/><circle cx="219" cy="134" r="9" fill="#b96d54"/><circle cx="281" cy="149" r="9" fill="#b96d54"/><circle cx="240" cy="189" r="9" fill="#b96d54"/><path d="M118 68L231 142" stroke="#9b7050" stroke-width="14" stroke-linecap="round"/><path d="M119 64L99 45" stroke="#d9bf8d" stroke-width="26" stroke-linecap="round"/>');
 const positions=type==='pose1'?['↑↑','↑ ⌁','→→','↓↓']:['←','⌁⌁','→↶','↓↓'];
 const arms=type==='pose1'?[
 '<path d="M87 140L68 43M87 140L109 43"/>',
 '<path d="M87 140L67 43M87 140L115 166"/>',
 '<path d="M87 140L12 143M87 140L161 143"/>',
 '<path d="M87 140L72 224M87 140L103 224"/>']:
 ['<path d="M87 140L11 143M87 140L114 171"/>',
 '<path d="M87 140L54 172M87 140L118 172"/>',
 '<path d="M87 140L164 143M87 140L110 176"/>',
 '<path d="M87 140L72 224M87 140L103 224"/>'];
 let figures='';
 for(let i=0;i<4;i++){
  const x=27+i*103;
  figures+='<g transform="translate('+x+' 0) scale(.66)"><circle cx="87" cy="90" r="30" fill="#e7bd94" stroke="#966e5e" stroke-width="6"/><path d="M87 120V211M87 211L55 270M87 211L120 270" stroke="#e5bf96" stroke-width="18" fill="none" stroke-linecap="round"/><g stroke="#f7d8a0" stroke-width="17" fill="none" stroke-linecap="round">'+arms[i]+'</g></g>';
 }
 return svg(figures);
}
function renderArt(){
 const current=LEVELS[level],item=current.steps[step];
 // Cinematic hotspots are the actual game. Avoid building and discarding legacy
 // SVG scenes (hundreds of nodes) on every click, especially on tablets.
 if(window.TivvigNatalyaVisuals){
  $('natTitle').textContent=current.name;
  $('natSub').textContent=(level+1)+' / 6 · '+(step+1)+' / '+current.steps.length;
  $('natQuest').dataset.trial=String(level);
  $('natSeals').replaceChildren();
  for(let i=0;i<LEVELS.length;i++){
   const token=document.createElement('span');
   token.className='nat-seal'+(i<level?' is-broken':i===level?' is-current':'');
   token.textContent=i<level?'✦':i===level?'✧':'◆';
   token.setAttribute('aria-label','Печать '+(i+1)+(i<level?' разрушена':''));
   $('natSeals').append(token);
  }
  $('natGuide').textContent=item.adult||item[2]||'Выполните упражнение и нажмите «Выполнили».';
  $('natCommand').textContent=item.instruction||item[0]||'';
  $('natDone').textContent=step===current.steps.length-1?'Снять печать ›':'Выполнили ›';
  $('natBackStep').disabled=level===0&&step===0;
  window.TivvigNatalyaVisuals.render({level,step,quest:q,art:$('natArt'),hero:$('natHero'),item,command:$('natCommand')});
  return;
 }

 $('natTitle').textContent=current.name;
 $('natSub').textContent=(level+1)+' / 6 · '+(step+1)+' / '+current.steps.length;
 $('natQuest').dataset.trial=String(level);
 $('natQuest').style.backgroundImage='url("'+current.background+'")';
 $('natSeals').replaceChildren();
 for(let i=0;i<6;i++){
  const token=document.createElement('span');
  token.className='nat-seal'+(i<level?' is-broken':i===level?' is-current':'');
  token.textContent=i<level?'✦':i===level?'✧':'◆';
  token.setAttribute('aria-label','Печать '+(i+1)+(i<level?' разрушена':''));
  $('natSeals').append(token);
 }
 const art=$('natArt'),hero=$('natHero');
 hero.textContent='';
 art.replaceChildren();
 $('natGuide').textContent='';
 revealed=false;
 $('natVisualButton').classList.remove('is-reacting');
 if(current.kind==='face'){
  $('natAction').textContent=item.name;
  $('natCommand').textContent=item.instruction;
  $('natGuide').textContent='Взрослому · '+item.adult+(level===0?' По памятке: ежедневно 2–3 упражнения, можно сделать перерыв.':'');
  art.innerHTML=sceneSvg(item.type);
  hero.textContent=item.short;
 }else if(current.kind==='object'){
  $('natAction').textContent='Для чего это?';
  $('natCommand').textContent='Скажи полным предложением.';
  $('natGuide').textContent='Взрослому · '+item[2]+' Дождись ответа Лады, затем нажми «Выполнили».';
  hero.textContent=item[0];
  art.innerHTML=itemSvg(item[1]);
 }else if(current.kind==='poem'){
  $('natAction').textContent='Белый, белый…';
  $('natCommand').textContent=item[0];
  $('natGuide').textContent='Взрослому · '+item[2];
  hero.textContent='Белка — не белая!';
  art.innerHTML=item[1]==='squirrel'?svg('<path d="M264 197Q344 148 308 70Q402 65 394 189Q376 290 260 273" fill="#bd6b42" stroke="#f9b37c" stroke-width="10"/><ellipse cx="217" cy="207" rx="79" ry="71" fill="#c87b48"/><circle cx="206" cy="123" r="57" fill="#d9965c"/><path d="M169 87L170 46L195 72M233 82L257 47L260 104" fill="#c87b48" stroke="#a46542" stroke-width="8"/><ellipse cx="212" cy="138" rx="32" ry="26" fill="#f1cca4"/><circle cx="198" cy="120" r="7"/><circle cx="236" cy="120" r="7"/><path d="M187 236L196 296M242 240L253 297" stroke="#ac714a" stroke-width="18"/>'):svg('<g stroke="#f9f1dc" fill="none" stroke-width="12"><path d="M215 30V255M108 89L330 206M105 206L330 89"/><path d="M174 63L215 30L254 65M107 91l-55-3 5-54M330 88l52-13-17-45M104 205l-50 10 6 43M330 206l52 9-18 43M176 252l39 31 40-31"/></g>');
 }else if(current.kind==='verb'){
  $('natAction').textContent='Кто что делал?';
  $('natCommand').textContent='Расскажи о действии на картинке.';
  $('natGuide').textContent='Взрослому · '+item[2]+' Звук Л в словах и глаголах; попроси сказать полное предложение.';
  hero.textContent=item[0];
  art.innerHTML=actionSvg(item[1]);
 }else if(current.kind==='hand'){
  $('natAction').textContent=item.name;
  $('natCommand').textContent=item.instruction;
  $('natGuide').textContent='Взрослому · '+item.adult;
  hero.textContent=item.type==='paper'?'ЛИСТ':item.type==='fingers'?'5 РАЗ':'10 + 10';
  art.innerHTML=handSvg(item.type);
 }else{
  $('natAction').textContent=item.name;
  $('natCommand').textContent=item.instruction;
  $('natGuide').textContent='Взрослому · '+item.adult;
  hero.textContent=item.type==='peck'?'3 ТОЧКИ · 5 РАЗ':'3 ПОВТОРА';
  art.innerHTML=gestureSvg(item.type);
 }
 $('natDone').textContent=step===current.steps.length-1?'Снять печать ›':'Выполнили ›';
 $('natBackStep').disabled=level===0&&step===0;
 // The generated story art replaces old temporary SVGs without changing the therapist's tasks.
 // Native hotspots are mirrored by the existing room-authoritative Firebase bridge.
 window.TivvigNatalyaVisuals?.render({level,step,quest:q,art,hero,item,command:$('natCommand')});
}
function render(){
 const trial=phase==='trial',free=phase==='freed';
 q.hidden=!trial;$('natFreed').hidden=!free;
 scene.classList.toggle('nat-at-intro',phase==='prison');
 // Preserve the original established silver-haired Natalia model.
 // Never replace her with the unrelated young woman from a generated intro.
 if(phase==='prison'){
  scene.style.backgroundImage='url("images/egypt-natalya-prison-scene-hq.avif")';
  scene.style.backgroundSize='100% 100%';
 }
 $('natalyaStart').hidden=trial||free;
 $('natalyaStart').textContent=level>0||step>0?'Продолжить спасение ›':'Помочь Наталье ›';
 for(const id of ['natalyaLock','natalyaLook','natalyaSpeak','natalyaApop'])$(id).disabled=trial||free;
 $('natalyaMessage').hidden=trial||free;
 if(trial)renderArt();
 if(free){scene.classList.add('is-rescued');$('natFreed').hidden=false;}
 else scene.classList.remove('is-rescued');
}
function begin(){
 if(phase==='freed')return;
 phase='trial';persist();render();
}
// Called only by the co-op parent after reconstructing this room's action history.
function restore(checkpoint){
 if(!shared||!checkpoint||!['prison','trial','freed'].includes(checkpoint.phase))return;
 if(!Number.isInteger(checkpoint.level)||checkpoint.level<0||checkpoint.level>=LEVELS.length)return;
 if(!Number.isInteger(checkpoint.step)||checkpoint.step<0||checkpoint.step>=LEVELS[checkpoint.level].steps.length)return;
 phase=checkpoint.phase;level=checkpoint.level;step=checkpoint.step;
 finished=already||phase==='freed';
 render();
}
function repeat(){
 phase='trial';level=0;step=0;finished=already;
 persist();render();
}
function next(){
 if(phase!=='trial')return;
 const n=LEVELS[level].steps.length;
 if(step+1<n){step++;}
 else if(level+1<LEVELS.length){level++;step=0;}
 else {unlock();return;}
 persist();render();
}
function back(){
 if(phase!=='trial')return;
 if(step>0)step--;
 else if(level>0){level--;step=LEVELS[level].steps.length-1;}
 else{phase='prison';}
 persist();render();
}
function pause(){
 if(phase!=='trial')return;
 phase='prison';persist(true);render();
 message('Отлично! Продолжим с того же задания в другой день.');
}
function unlock(){
 phase='freed';finished=true;level=5;step=LEVELS[5].steps.length-1;
 try{
  if(window.TivvigRegistry?.unlockReward)window.TivvigRegistry.unlockReward(REWARD);
  else {localStorage.setItem(REWARD,'unlocked');
    window.dispatchEvent(new CustomEvent('tivvig:reward-unlocked',{detail:{key:REWARD}}));}
 }catch{}
 try{localStorage.removeItem(STORAGE)}catch{}
 message('Шесть печатей сняты. Наталья свободна!');
 render();
}
function reset(){
 if(!shared)try{localStorage.removeItem(STORAGE)}catch{}
 level=0;step=0;
 phase=already?'trial':'prison';inspections=0;signal='';render();
}
$('natalyaLock').addEventListener('click',inspect);
$('natalyaLook').addEventListener('click',inspect);
$('natalyaSpeak').addEventListener('click',()=>{inspections++;message('Наталья ждёт Ладу. Нужно снять шесть печатей!');});
$('natalyaApop').addEventListener('click',()=>{inspections++;message('Апоп охраняет клетку. Каждое испытание ослабит его замок.');});
$('natalyaStart').addEventListener('click',begin);
$('natBackStep').addEventListener('click',back);
$('natPause').addEventListener('click',pause);
$('natDone').addEventListener('click',next);
$('natReplay').addEventListener('click',repeat);
$('natVisualButton').addEventListener('click',()=>{
 if(phase!=='trial')return;
 revealed=!revealed;$('natVisualButton').classList.toggle('is-reacting',revealed);
});
window.TivvigNatalyaDebug=Object.freeze({
 state:()=>({scene:phase==='prison'?'prison':phase,captive:phase!=='freed',
 inspections,lastMessage:signal,level,step,finished,
 asset:'images/egypt-natalya-prison-scene-hq.avif',
 steps:LEVELS.map(x=>x.steps.length),reward:REWARD}),
 begin,next,back,pause,inspect,reset,restore,repeat
});
render();
})();
