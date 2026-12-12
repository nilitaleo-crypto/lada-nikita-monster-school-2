/* Единый реестр Тиввига. Новую игру регистрируем ЗДЕСЬ. */
(()=>{
"use strict";
const pages=[{"path":"index.html","title":"Карта Тиввига","menuLabel":"🗺️ Карта"},{"path":"michael-jackson-jungle.html","title":"Джунгли: подруги","menuLabel":"🌺 Подруги"},{"path":"michael-jackson-merman.html","title":"Спасение русала","menuLabel":"🌊 Русал"},{"path":"michael-jackson-vampire.html","title":"Побег от вампира","menuLabel":"🦇 Вампир"},{"path":"ladaburg.html","title":"Ладабург — столица Тиввига","menuLabel":"🏰 Ладабург · Карта города","entry":true,"region":"ladaburg"},{"path":"magic-school.html","title":"Магическая школа Ладабурга","menuLabel":"Ладабург · Школа магии"},{"path":"school-hall.html","title":"Школа магии — вестибюль","menuLabel":"Школа · Вестибюль"},{"path":"school-time.html","title":"Школа невозможных вопросов — Утро Болика и Волика","menuLabel":"Школа · Комната времени"},{"path":"school-flight.html","title":"Урок полётов — Буквенные кольца","menuLabel":"Школа · Полёты на метле"},{"path":"school-flight-storm.html","title":"Урок полётов — Слоговая буря","menuLabel":"Школа · Слоговая буря"},{"path":"school-flight-words.html","title":"Урок полётов — Собери слово","menuLabel":"Школа · Собери слово в полёте"},{"path":"school-flight-fork.html","title":"Урок полётов — Воздушная развилка","menuLabel":"Школа · Воздушная развилка"},{"path":"school-greenhouse.html","title":"Волшебная оранжерея","menuLabel":"Школа · Волшебная оранжерея"},{"path":"school-zoo.html","title":"Волшебный зоопарк","menuLabel":"Школа · Волшебный зоопарк"},{"path":"school-mirror.html","title":"Волшебное зеркало","menuLabel":"Школа · Волшебное зеркало"},{"path":"school-reading.html","title":"Миссис Пухлис — Чтение","menuLabel":"Школа · Миссис Пухлис"},{"path":"school-antonyms.html","title":"Антонимы","menuLabel":"Школа · Антонимы"},{"path":"school-writing.html","title":"Миссис Венсдей — Прописи","menuLabel":"Школа · Венсдей"},{"path":"school-math.html","title":"МатематиКатя — Побег от Гасядокуро","menuLabel":"Школа · МатематиКатя"},{"path":"remote-sync-test.html","title":"Проверка новой игры: пять звёзд","menuLabel":"🧪 Тест новой игры"},{"path":"wardrobe.html","title":"Наряды Лады","menuLabel":"♛ Наряды"}];
const rewards=[{"key":"tivvig_reward_maze_coins_v1","gallery":false},{"key":"tivvig_reward_empedocles_v1","gallery":false},{"key":"tivvig_reward_forge_v1","gallery":false},{"key":"tivvig_reward_sword_v1","gallery":false},{"key":"tivvig_reward_hydra_v1","gallery":false},{"key":"tivvig_reward_jungle_friends_v1","gallery":false},{"key":"tivvig_reward_merman_waterhouse_v1","gallery":false},{"key":"tivvig_reward_vampire_nosferatu_v1","gallery":false},{"key":"tivvig_outfit_mermaid_unlocked_v1","gallery":false},{"key":"tivvig_reward_observatory_weaver_v1","gallery":false},{"key":"tivvig_outfit_stars_unlocked_v1","gallery":false},{"key":"tivvig_reward_fountain_spirits_v1","gallery":false},{"key":"tivvig_reward_aphrodite_password_v1","gallery":false},{"key":"tivvig_reward_cat_recruited_v1","gallery":false},{"key":"tivvig_reward_rabbit_recruited_v1","gallery":false},{"key":"tivvig_reward_monkey_recruited_v1","gallery":false},{"key":"tivvig_reward_council_plan_v1","gallery":false},{"key":"tivvig_outfit_monankaka_unlocked_v1","gallery":false},{"key":"tivvig_reward_nosferatu_rescue_v1","gallery":false},{"key":"tivvig_reward_garden_escape_v1","gallery":false},{"key":"tivvig_reward_ladaburg_arcimboldo_v1","gallery":false},{"key":"tivvig_reward_expedition_supplies_v1","gallery":false},{"key":"tivvig_reward_cerberus_paper_rescue_v1","gallery":false},{"key":"tivvig_reward_charon_angler_friend_v1","gallery":false},{"key":"tivvig_reward_hypnos_story_v1","gallery":false},{"key":"tivvig_reward_hecate_outfit_lyre_v1","gallery":false},{"key":"tivvig_outfit_hecate_unlocked_v1","gallery":false},{"key":"tivvig_weapon_hecate_lyre_v1","gallery":false},{"key":"tivvig_hades_stage_1_v1","gallery":false},{"key":"tivvig_hades_stage_2_v1","gallery":false},{"key":"tivvig_hades_stage_3_v1","gallery":false},{"key":"tivvig_hades_stage_4_v1","gallery":false},{"key":"tivvig_hades_stage_5_v1","gallery":false},{"key":"tivvig_hades_persephone_freed_v1","gallery":false},{"key":"tivvig_egypt_apophis_prologue_v1","gallery":false},{"key":"tivvig_egypt_pomegranate_portal_v1","gallery":false},{"key":"tivvig_egypt_sphinx_investigation_v1","gallery":false},{"key":"tivvig_outfit_egypt_moon_unlocked_v1","gallery":false},{"key":"tivvig_egypt_sphinx_temple_v1","gallery":false},{"key":"tivvig_egypt_thoth_feather_v1","gallery":false},{"key":"tivvig_egypt_mummy_scarab_v1","gallery":false},{"key":"tivvig_egypt_motion_temple_v1","gallery":false},{"key":"tivvig_reward_egypt_school_v1","gallery":false},{"key":"tivvig_egypt_ra_solar_amulet_v1","gallery":false},{"key":"tivvig_reward_natalya_freed_v1","gallery":false},{"key":"tivvig_reward_zoo_ibis_v1","gallery":false},{"key":"tivvig_reward_zoo_camel_v1","gallery":false},{"key":"tivvig_reward_zoo_fennec_v1","gallery":false},{"key":"tivvig_reward_zoo_baboon_v1","gallery":false},{"key":"tivvig_reward_zoo_cobra_v1","gallery":false},{"key":"tivvig_reward_zoo_hippo_v1","gallery":false},{"key":"tivvig_reward_zoo_crocodile_v1","gallery":false},{"key":"tivvig_outfit_hippomath_unlocked_v1","gallery":false},{"key":"tivvig_reward_dino_reading_v1","gallery":false},{"key":"tivvig_reward_dino_writing_v1","gallery":false}];
rewards.push(...["tivvig_reward_shark_school_math_v1","tivvig_reward_shark_school_writing_v1","tivvig_reward_shark_school_reading_v1","tivvig_outfit_shark_unlocked_v1"].map(key=>({key,gallery:false})));
const SHARK_CLASSES=["tivvig_reward_shark_school_math_v1","tivvig_reward_shark_school_writing_v1","tivvig_reward_shark_school_reading_v1"],SHARK_REWARD='tivvig_outfit_shark_unlocked_v1';
function checkSharkSchool(){
 try{if(localStorage.getItem(SHARK_REWARD)==='unlocked'||!SHARK_CLASSES.every(k=>localStorage.getItem(k)==='unlocked'))return false;
 localStorage.setItem(SHARK_REWARD,'unlocked');
 window.dispatchEvent(new CustomEvent('tivvig:reward-unlocked',{detail:{key:SHARK_REWARD}}));
 window.dispatchEvent(new Event('tivvig-inventory-changed'));return true;}catch{return false}
}
const byPath=Object.fromEntries(pages.map(p=>[p.path,p]));
const byReward=Object.fromEntries(rewards.map(r=>[r.key,r]));
function unlockReward(key){
 if(!Object.prototype.hasOwnProperty.call(byReward,key))return false;
 try{localStorage.setItem(key,"unlocked");}catch{}
 window.dispatchEvent(new CustomEvent("tivvig:reward-unlocked",{detail:{key}}));
 window.dispatchEvent(new Event("tivvig-inventory-changed"));
 if(SHARK_CLASSES.includes(key))checkSharkSchool();
 return true;
}
// Preserve references held by the running Firebase controller when the registry is refreshed.
const existing=window.TivvigRegistry;
if(existing){
 existing.pages=pages;existing.rewards=rewards;existing.byPath=byPath;existing.byReward=byReward;
 existing.allowedPages.clear();pages.forEach(p=>existing.allowedPages.add(p.path));
 for(const key of Object.keys(existing.titles))delete existing.titles[key];
 pages.forEach(p=>{existing.titles[p.path]=p.title});
 existing.unlockReward=unlockReward;existing.checkSharkSchool=checkSharkSchool;
}else window.TivvigRegistry={
 pages,rewards,byPath,byReward,allowedPages:new Set(pages.map(p=>p.path)),
 titles:Object.fromEntries(pages.map(p=>[p.path,p.title])),unlockReward,checkSharkSchool
};
checkSharkSchool();
})();
