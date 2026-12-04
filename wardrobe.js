/* Тиввиг: единая система костюмов. Новые наряды добавляются в CATALOG. */
(function(){
  'use strict';
  const SELECTED='tivvig_outfit_selected_v1';
  const MERMAID='tivvig_outfit_mermaid_unlocked_v1';
  const STARS='tivvig_outfit_stars_unlocked_v1';
  const MONANKAKA='tivvig_outfit_monankaka_unlocked_v1';
  const HECATE='tivvig_outfit_hecate_unlocked_v1';
  const EGYPT_MOON='tivvig_outfit_egypt_moon_unlocked_v1';
  const HIPPO_MATH='tivvig_outfit_hippomath_unlocked_v1';
  const NILE_CASE='tivvig_egypt_sphinx_investigation_v1';
  const CHAPTER=[
    'tivvig_reward_jungle_friends_v1',
    'tivvig_reward_merman_waterhouse_v1',
    'tivvig_reward_vampire_nosferatu_v1'
  ];
  const SHARK='tivvig_outfit_shark_unlocked_v1';
  const SHARK_CLASSES=["tivvig_reward_shark_school_math_v1","tivvig_reward_shark_school_writing_v1","tivvig_reward_shark_school_reading_v1"];
  const fittedBases=new WeakMap();
  const CATALOG=[
    {id:'default',name:'Обычный наряд',description:'Платье с цветами',src:null,available:'always'},
    {id:'mermaid',name:'Наряд русалки',description:'Лес Майкла Джексона',src:'images/mermaid-outfit.webp',available:'mermaid'},
    {id:'stars',name:'Звёздный наряд',description:'Пять испытаний в обсерватории',src:'images/star-outfit.webp',available:'stars'},
    {id:'monankaka',name:'Доспехи ночных крыльев',description:'Кузница Вулкана в Дубовом квартале',src:'images/monankaka-armor.svg',available:'monankaka'},
    {id:'hecate',name:'Наряд Гекаты с лирой',description:'Книга Орфея и Эвридики',src:'images/hecate-lyre-costume-layer.webp',available:'hecate'},
    {id:'egyptMoon',name:'Лунная принцесса Нила',description:'Награда за «Ночную тайну Нила»',src:'images/lada-egypt-moon-dress-layer.webp',available:'egyptMoon'},
    {id:'hippomath',name:'Наряд Бегематкатики',description:'Награда за семь вольеров зоопарка Нафири',src:'images/lada-hippomath-fitted.webp',available:'hippomath'},
    {id:'shark',name:'Наряд акулы',description:'Награда за все три класса Дня акул',src:'images/lada-shark-fitted-neck.webp',available:'shark'}
  ];
  function get(key){try{return window.localStorage.getItem(key)}catch(e){return null}}
  function set(key,value){try{window.localStorage.setItem(key,value);return true}catch(e){return false}}
  function isChapterComplete(){return CHAPTER.every(k=>get(k)==='unlocked')}
  function checkUnlock(){
    const already=get(MERMAID)==='unlocked';
    const complete=isChapterComplete();
    if(complete&&!already)set(MERMAID,'unlocked');
    return {unlocked:already||complete,newlyUnlocked:complete&&!already};
  }
  function egyptMoonUnlocked(){
    if(get(EGYPT_MOON)==='unlocked')return true;
    // Existing saves from the Nile chapter also receive this newly added prize.
    if(get(NILE_CASE)==='unlocked'){set(EGYPT_MOON,'unlocked');return true}
    return false;
  }
  function unlocked(id){return (id==='shark'&&(get(SHARK)==='unlocked'||SHARK_CLASSES.every(k=>get(k)==='unlocked')))||id==='default'||(id==='mermaid'&&checkUnlock().unlocked)||['stars','monankaka','hecate','egyptMoon','hippomath'].includes(id)}
  function selected(){const id=get(SELECTED)||'default';return unlocked(id)?id:'default'}
  function select(id){
    if(!CATALOG.some(x=>x.id===id)||!unlocked(id))return false;
    // Wearing the same outfit again must not retrigger the room/avatar update chain.
    if(get(SELECTED)===id)return true;
    if(!set(SELECTED,id))return false;
    window.dispatchEvent(new CustomEvent('tivvig-outfit-changed',{detail:{id}}));
    return true;
  }
  function equip(container){
    if(!container)return;
    const img=container.querySelector('[data-outfit-layer]');
    if(!img)return;
    const id=selected(),current=CATALOG.find(o=>o.id===id);
    // Setting src to its existing value may trigger needless image decoding on iPad.
    if(current&&current.src){
      if(img.getAttribute('src')!==current.src)img.setAttribute('src',current.src);
      if(img.hidden)img.hidden=false;
    }else{
      if(!img.hidden)img.hidden=true;
      if(img.hasAttribute('src'))img.removeAttribute('src');
    }
    // Preserve the photograph's face and hair above the star cloak or winged armor.
    const isStar=current?.id==='stars'||current?.id==='monankaka';
    let face=container.querySelector('[data-outfit-face]');
    if(isStar && !face){
      face=document.createElement('img');face.setAttribute('data-outfit-face','');
      face.setAttribute('aria-hidden','true');face.alt='';face.src='images/lada-cutout.webp';
      face.draggable=false;container.appendChild(face);
    }
    if(face){
      face.hidden=!isStar;
      if(isStar)Object.assign(face.style,{
        position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',
        zIndex:'4',pointerEvents:'none',clipPath:'ellipse(19% 16.8% at 49.6% 14.5%)'
      });
    }
    if(img)img.style.zIndex='3';
    // Some older scenes crop outfits below the chin; the hippo hood must remain visible.
    img.style.clipPath=(id==='hippomath'||id==='shark')?'none':'';
    const base=Array.from(container.querySelectorAll('img')).find(n=>n!==img&&n.getAttribute('src')?.split('?')[0].endsWith('/lada-cutout.webp'));
    if(base){if(id==='shark'){if(!fittedBases.has(base))fittedBases.set(base,base.style.clipPath);base.style.clipPath='polygon(38% 7%,62% 7%,65% 15%,65% 23%,57% 25%,56% 31.5%,44% 31.5%,43% 25%,37% 23%,37% 15%)'}else if(fittedBases.has(base)){base.style.clipPath=fittedBases.get(base);fittedBases.delete(base)}}
    // The costume is transparent over the real Lada model. Never paste her hands
    // on top of the tunic: this makes them look as if they emerge from fabric.
    // Hecate's approved illustration has a transparent face aperture.
    // The existing real Lada cutout beneath it remains the face, not a replacement character.
    if(container.dataset.outfit!==id)container.dataset.outfit=id;
  }
  function rememberChapter(){const status=checkUnlock();return status}
  window.TivvigWardrobe={CATALOG,CHAPTER,checkUnlock,isChapterComplete,unlocked,selected,select,equip,rememberChapter};
  checkUnlock();egyptMoonUnlocked();
  // One-time fit migration: put the earned hippo outfit on the base model
  // if Lada is still wearing default. Never override an explicit other costume.
  const fitKey='tivvig_hippomath_fitted_once_v1';
  if(get(HIPPO_MATH)==='unlocked'&&get(fitKey)!=='yes'){
    set(fitKey,'yes');
    if((get(SELECTED)||'default')==='default'){
      set(SELECTED,'hippomath');
      window.dispatchEvent(new CustomEvent('tivvig-outfit-changed',{detail:{id:'hippomath'}}));
    }
  }
})();