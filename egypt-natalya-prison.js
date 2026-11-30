/* Тиввиг: Наталья в плену у Апопа.
 * This is a story location only. The actual speech-therapy rescue game
 * will be added when the tasks are defined; don't silently unlock her.
 * Buttons are native for reliable co-op click mirroring.
 */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const scene=$('natalyaScene'),line=$('natalyaMessage');
if(!scene||!line)return;
let inspections=0,signal='';
function message(value){
 signal=value;line.textContent=value;
 scene.classList.remove('is-attention');
 void scene.offsetWidth;scene.classList.add('is-attention');
}
function inspect(){
 inspections++;$('natalyaLock').classList.add('is-listened');
 message('Апоп запер Наталью! Нам понадобится волшебный ключ.');
}
$('natalyaLock').addEventListener('click',inspect);
$('natalyaLook').addEventListener('click',inspect);
$('natalyaSpeak').addEventListener('click',()=>{
 inspections++;message('Наталья грустит и очень ждёт, когда Лада её освободит.');
});
$('natalyaApop').addEventListener('click',()=>{
 inspections++;message('Апоп стережёт клетку. Нужно найти способ открыть замок.');
});
window.TivvigNatalyaDebug=Object.freeze({
 state:()=>({scene:'prison',captive:true,inspections,lastMessage:signal,
             asset:'images/egypt-natalya-prison-scene-hq.avif'}),
 inspect
});
})();