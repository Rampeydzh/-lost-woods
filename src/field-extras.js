import * as THREE from 'three';

const BASE_FIELD_SECRETS = [
  ['Резиновая утка','Она прошла через больше испытаний, чем твой GPS.','УТКА'],
  ['Кружка смотрителя','На донышке написано: «Не трогать. Это моя кружка».','КРУЖКА'],
  ['Кассета тишины','На записи слышно ровно ничего. Очень редкий альбом.','КАССЕТА'],
  ['GPS с характером','Он уверенно советует повернуть налево. Там дерево.','GPS'],
  ['Записка от белки','«Орехи не трогал. Честно. Подпись: белка».','ЗАПИСКА'],
  ['Пластиковая корона','Лес официально признал тебя королём просеки.','КОРОНА'],
  ['Супер-шишка','Обычная шишка. Просто с завышенной самооценкой.','ШИШКА'],
  ['Потерянный носок','Второй носок, как обычно, исчез в параллельной вселенной.','НОСОК'],
  ['Диплом следопыта','Выдан за умение находить вещи, которые сам же потерял.','ДИПЛОМ'],
  ['Карманный фонарь','Не светит, но очень старается. Заряд всё равно пригодится.','ФОНАРИК'],
  ['Секретный сухарь','Твёрдый как гранит. Возможно, старше сторожки.','СУХАРЬ'],
  ['Монетка удачи','На одной стороне орёл, на другой — опять орёл.','МОНЕТА'],
  ['Пульт от телевизора','Телевизора поблизости нет. Пульт тоже не помогает.','ПУЛЬТ'],
  ['Миниатюрный маяк','Крошечный сигнал для очень маленькой экспедиции.','МАЯК'],
  ['Письмо самому себе','«Не забудь, зачем пришёл». Полезно. Очень полезно.','ПИСЬМО'],
  ['Камень с лицом','Он выглядит так, будто знает, где север.','КАМЕНЬ'],
  ['Пустая банка','Внутри ничего. Зато найдено с чувством победы.','БАНКА'],
  ['Сломанный компас','Стрелка показывает на ближайший перекус.','КОМПАС'],
  ['Лесной чек','Покупка: один воздух. Итого: бесценно.','ЧЕК'],
  ['Кепка туриста','На ней вышито: «Я почти не заблудился».','КЕПКА'],
  ['Тайный пароль','Пароль: «куст». Доступ: к следующему кусту.','ПАРОЛЬ'],
  ['Светящийся жетон','Похоже, лес оставил тебе маленькую награду.','ЖЕТОН'],
  ['Почти карта','На ней нарисован круг. Ты сейчас внутри круга.','КАРТА'],
  ['Ложка экспедиции','Самая важная ложка в радиусе нескольких километров.','ЛОЖКА'],
  ['Запасная пуговица','На случай, если куртка решит уйти отдельно.','ПУГОВИЦА'],
  ['Секретный гриб','Он не съедобный. Он просто очень фотогеничный.','ГРИБ'],
  ['Письмо от комара','«Спасибо за ужин». Наглость невероятная.','ПИСЬМО'],
  ['Утерянная батарейка','Маленькая, но полезная находка для оборудования.','БАТАРЕЙКА'],
  ['Лесной мем','На бумаге нарисовано дерево и подпись: «это я».','МЕМ'],
  ['Значок «не заблудился»','Получен в момент, когда ты точно заблудился.','ЗНАЧОК'],
  ['Старинный жетон','Кто-то уже исследовал эти места до тебя.','ЖЕТОН'],
  ['Сосновый свисток','Если подуть, можно спугнуть только собственную скуку.','СВИСТОК'],
  ['Крошечная шестерёнка','Одна деталь неизвестного механизма.','ШЕСТЕРЁНКА'],
  ['Полевой блокнот','Тут записано: «видел дерево. Дерево видело меня».','БЛОКНОТ'],
  ['Потерянная перчатка','Вторая где-то рядом. Или уже нет.','ПЕРЧАТКА'],
  ['Секретный сухой лист','Он пережил дождь. Легенда леса.','ЛИСТ'],
  ['Пробка от термоса','Термос пропал, но пробка выполнила миссию.','ПРОБКА'],
  ['Мини-антенна','Ловит один сигнал: «пик». Иногда два.','АНТЕННА'],
  ['Загадочная гайка','Подходит ко всему и ни к чему одновременно.','ГАЙКА'],
  ['Памятка выжившего','Пункт первый: не спорь с деревом.','ПАМЯТКА'],
  ['Билет в никуда','Место у окна. Окна нет. Поезд тоже не найден.','БИЛЕТ'],
  ['Фальшивая медаль','За отвагу перед особенно большим кустом.','МЕДАЛЬ'],
  ['Лесной календарь','Все дни недели подписаны словом «лес».','КАЛЕНДАРЬ'],
  ['Забытый фонарик','Удивительно, но он действительно работает как находка.','ФОНАРИК'],
  ['Тайный камешек','С виду обычный. Но ты-то знаешь.','КАМЕШЕК'],
  ['Улыбка на коре','Кто-то нарисовал смайлик на упавшей ветке.','УЛЫБКА'],
  ['Деталь дрона','Похоже, чей-то эксперимент закончился встречей с землёй.','ДЕТАЛЬ'],
  ['Лесной купон','Скидка 100% на бесплатный воздух.','КУПОН'],
  ['Запасной шнурок','На всякий случай. Лес любит неожиданные узлы.','ШНУРОК'],
  ['Микро-радио','Передача одна: «не забудь сохраниться».','РАДИО'],
  ['Пластиковый динозавр','Он не боится волков. Он вообще ничего не боится.','ДИНОЗАВР'],
  ['Секретная кнопка','Нажать нельзя. Она нарисована на бумаге.','КНОПКА'],
  ['Потерянная ложка №2','Первая ложка передаёт ей привет.','ЛОЖКА'],
  ['Камень-талисман','Говорят, он приносит удачу. Камень молчит.','ТАЛИСМАН'],
  ['Старая фотография','На снимке этот же лес. И подозрительно знакомый куст.','ФОТО'],
  ['Метка разработчика','«Здесь должен был быть босс». Спойлер: нет.','МЕТКА'],
  ['Лесной будильник','Звенит только тогда, когда ты уже проснулся.','БУДИЛЬНИК'],
  ['Миниатюрный рюкзак','Внутри ещё один, совсем крошечный рюкзак.','РЮКЗАК'],
  ['Записка «почти рядом»','Автор не уточнил, рядом с чем именно.','ЗАПИСКА'],
  ['Редкая шишка 2.0','Обновление шишки. Исправлена ошибка падения.','ШИШКА'],
  ['Сломанный пиксель','Кажется, лес на секунду стал восьмибитным.','ПИКСЕЛЬ'],
  ['Полевой талон','Разрешает официально смотреть на красивый закат.','ТАЛОН'],
  ['Тихий колокольчик','Звенит так тихо, что его слышно только в мыслях.','КОЛОКОЛЬЧИК'],
  ['Секретный запас','Небольшой набор полезных мелочей. Наконец-то без шуток.','ЗАПАС'],
  ['Загадка последней сосны','Кажется, кто-то оставил здесь подсказку, но забыл саму загадку.','СОСНА'],
  ['Телефон без сети','Три полоски сигнала. Ни одна не работает.','ТЕЛЕФОН'],
  ['Последний секрет','67 из 67. Даже лесу не верится.','67']
].map((entry, index) => ({ id: 'field-secret-' + String(index + 1).padStart(2, '0'), index, title: entry[0], description: entry[1], mark: entry[2] }));

const ADJECTIVES = ['Скомканный','Латунный','Пластиковый','Потерянный','Секретный','Миниатюрный','Забытый','Сломанный','Старинный','Карманный','Полевой','Странный','Ночной'];
const OBJECT_NOUNS = ['свисток','бинокль','термометр','жетон','ключ','фонарик','компас','контейнер','брелок','радиоприёмник','телескоп'];
const EXTRA_JOKES = [
  'Кто-то очень старался не потерять эту вещь. Получилось не очень.',
  'На корпусе есть царапина в форме вопросительного знака.',
  'Внутри ничего подозрительного. Пока что.',
  'Вещь выглядит важной. Инструкция к ней, разумеется, отсутствует.',
  'Смотритель записал её в журнал, но забыл зачем.',
  'Белка осмотрела находку и отказалась давать комментарии.',
  'Найдено в месте, где логичнее всего было бы потерять что-то другое.',
  'Похоже на часть большого механизма. Остальные детали гуляют отдельно.',
  'Надпись стёрлась, но чувство собственного достоинства осталось.',
  'Очень редкий экземпляр. Таких в лесу всего несколько. Наверное.'
];
const EXTRA_FIELD_SECRETS = [];
for (let i = 0; i < 133; i++) {
  const title = ADJECTIVES[Math.floor(i / OBJECT_NOUNS.length)] + ' ' + OBJECT_NOUNS[i % OBJECT_NOUNS.length] + ' №' + String(i + 68).padStart(3, '0');
  const joke = EXTRA_JOKES[i % EXTRA_JOKES.length];
  EXTRA_FIELD_SECRETS.push([title, joke + ' Каталожный номер: ' + String(i + 68).padStart(3, '0') + '.', title.slice(0, 16).toUpperCase()]);
}
export const FIELD_SECRETS = [...BASE_FIELD_SECRETS, ...EXTRA_FIELD_SECRETS]
  .map((entry, index) => ({ id: 'field-secret-' + String(index + 1).padStart(3, '0'), index, title: Array.isArray(entry) ? entry[0] : entry.title, description: Array.isArray(entry) ? entry[1] : entry.description, mark: Array.isArray(entry) ? entry[2] : entry.mark }));

const rewardDeck = [
  { kind: 'wood', amount: 1, label: '+1 ДЕРЕВО' },
  { kind: 'herbs', amount: 1, label: '+1 ТРАВА' },
  { kind: 'berries', amount: 2, label: '+2 ЯГОДЫ' },
  { kind: 'battery', amount: 9, label: '+9% ЗАРЯДА' },
  { kind: 'stamina', amount: 16, label: '+16 ВЫНОСЛИВОСТИ' },
  { kind: 'warmth', amount: 12, label: '+12 ТЕПЛА' },
  { kind: 'health', amount: 5, label: '+5 ЗДОРОВЬЯ' },
  { kind: 'none', amount: 0, label: 'РЕДКАЯ УЛЫБКА ЛЕСА' },
];

const seededRandom = seed => {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
function regionHint(x, z) {
  const vertical = z < -65 ? 'СЕВЕР' : z > 65 ? 'ЮГ' : 'ЦЕНТР';
  const horizontal = x < -65 ? 'ЗАПАД' : x > 65 ? 'ВОСТОК' : '';
  return [vertical, horizontal].filter(Boolean).join(' · ');
}
function mergeModelParts(parts) {
  const positions = [], normals = [], indices = [];
  let vertexOffset = 0;
  for (const part of parts) {
    const geometry = part.geometry.clone();
    const transform = new THREE.Object3D();
    transform.position.set(...(part.position || [0, 0, 0]));
    transform.rotation.set(...(part.rotation || [0, 0, 0]));
    transform.scale.set(...(part.scale || [1, 1, 1]));
    transform.updateMatrix();
    geometry.applyMatrix4(transform.matrix);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const p = geometry.attributes.position.array, n = geometry.attributes.normal.array;
    for (let i = 0; i < p.length; i++) positions.push(p[i]);
    for (let i = 0; i < n.length; i++) normals.push(n[i]);
    const idx = geometry.index ? geometry.index.array : null;
    if (idx) for (let i = 0; i < idx.length; i++) indices.push(idx[i] + vertexOffset);
    else for (let i = 0; i < geometry.attributes.position.count; i++) indices.push(vertexOffset + i);
    vertexOffset += geometry.attributes.position.count;
    geometry.dispose();
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  result.setIndex(indices);
  result.computeBoundingSphere();
  return result;
}
function makeLathe(profileFn) {
  const profile = [];
  for (let i = 0; i <= 50; i++) {
    const p = profileFn(i / 50);
    profile.push(new THREE.Vector2(p[0], p[1]));
  }
  return new THREE.LatheGeometry(profile, 100);
}
function createDetailedModelGeometry(type) {
  const parts = [];
  const add = (geometry, position = [0,0,0], rotation = [0,0,0], scale = [1,1,1]) => parts.push({ geometry, position, rotation, scale });
  const sphere = (r, w=24, h=16) => new THREE.SphereGeometry(r,w,h);
  const cylinder = (a,b,h,r=24,s=1) => new THREE.CylinderGeometry(a,b,h,r,s);
  const torus = (r,t,rad=24,tub=64) => new THREE.TorusGeometry(r,t,rad,tub);
  const box = (x,y,z,s=1) => new THREE.BoxGeometry(x,y,z,s,s,s);
  switch(type) {
    case 0: {
      const body=sphere(.42,101,51); body.scale(.95,.72,1.18); add(body);
      add(sphere(.22,40,28),[0,.24,-.31]);
      add(new THREE.ConeGeometry(.105,.19,32),[0,.19,-.53],[Math.PI/2,0,0]);
      for(const side of [-1,1]) add(sphere(.027,16,12),[side*.115,.29,-.48]);
      add(sphere(.16,24,16),[0,-.03,.37],[0,0,0],[1.25,.38,.5]); break;
    }
    case 1: {
      add(makeLathe(t=>[t<.08?.23:t>.92?.29:.20+.095*Math.sin(Math.PI*t),-.34+t*.68]));
      add(torus(.235,.035,32,72),[.22,.02,0],[0,Math.PI/2,0]);
      add(torus(.255,.018,16,72),[0,.32,0]); add(torus(.22,.017,16,72),[0,-.30,0]); break;
    }
    case 2: {
      add(box(.64,.43,.16,29));
      for(const side of [-1,1]) {
        add(cylinder(.092,.092,.035,48,10),[side*.17,.02,.105],[Math.PI/2,0,0]);
        add(torus(.068,.012,12,48),[side*.17,.02,.129]);
        for(let b=0;b<4;b++){const a=b*Math.PI/2;add(sphere(.014,10,8),[side*.29+Math.cos(a)*.025,-.17+Math.sin(a)*.025,.09]);}
      }
      add(box(.30,.09,.018,8),[0,-.11,.10]); break;
    }
    case 3: {
      add(box(.52,.39,.15,29),[0,0,0],[.12,0,0]);
      add(box(.34,.235,.012,12),[0,.045,.083]);
      for(let i=-1;i<=1;i++) add(sphere(.025,16,12),[i*.095,-.145,.09]);
      add(cylinder(.025,.025,.18,18,4),[.17,.29,0]);
      add(torus(.055,.012,10,32),[.17,.37,0],[Math.PI/2,0,0]); break;
    }
    case 4: {
      add(torus(.29,.09,50,100),[0,-.05,0]);
      for(let i=0;i<9;i++){const a=i/9*Math.PI*2;add(new THREE.ConeGeometry(.075,.26,20,8),[Math.cos(a)*.28,.17,Math.sin(a)*.28]);add(sphere(.032,16,10),[Math.cos(a)*.28,.29,Math.sin(a)*.28]);}
      break;
    }
    case 5: {
      const body=sphere(.40,101,51),p=body.attributes.position;
      for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1+.085*Math.sin(y*39+Math.atan2(z,x)*11);p.setXYZ(i,x*w*.76,y*1.26,z*w*.76);}
      body.computeVertexNormals();add(body);
      const scaleGeo=new THREE.DodecahedronGeometry(.055,1);
      for(let i=0;i<48;i++){const y=-.31+(i%8)*.087,a=i*2.399,r=.25*Math.sqrt(Math.max(.05,1-y*y*1.8));add(scaleGeo,[Math.cos(a)*r,y,Math.sin(a)*r],[0,a,.22],[1,1.15,.58]);}
      break;
    }
    case 6: {
      add(makeLathe(t=>[.045+.20*Math.pow(Math.sin(Math.PI*t),.55),-.34+t*.68+(t>.55?(t-.55)*.20:0)]),[0,0,0],[0,0,-.18]);
      add(torus(.17,.035,24,64),[0,.29,0],[0,0,-.18]);add(sphere(.045,16,12),[.12,-.19,.04]);break;
    }
    case 7: {
      add(cylinder(.32,.32,.075,100,50));
      add(torus(.29,.027,24,100),[0,0,.055]);
      add(new THREE.OctahedronGeometry(.13,3),[0,0,.075],[0,.2,0]);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;add(sphere(.018,12,8),[Math.cos(a)*.235,Math.sin(a)*.235,.08]);}
      break;
    }
    case 8: {
      add(cylinder(.205,.25,.72,100,50),[0,0,0],[Math.PI/2,0,0]);
      add(torus(.24,.035,22,80),[0,0,-.33],[Math.PI/2,0,0]);
      add(torus(.21,.025,18,80),[0,0,.12],[Math.PI/2,0,0]);
      add(sphere(.19,48,32),[0,0,-.39],[0,0,0],[1,1,.28]);
      add(box(.10,.06,.15,8),[0,.20,.06]);break;
    }
    default: {
      add(sphere(.40,101,51),[0,.16,0],[0,0,0],[1.15,.72,1]);
      add(makeLathe(t=>[.045+.11*Math.sin(Math.PI*t),-.35+t*.48]),[0,-.10,0]);
      add(torus(.12,.018,16,64),[0,-.08,0]);
      for(let i=0;i<7;i++){const a=i/7*Math.PI*2;add(sphere(.027,12,10),[Math.cos(a)*.25,.26,Math.sin(a)*.25]);}
      break;
    }
  }
  return mergeModelParts(parts);
}
const MODEL_COUNT=10;
const modelGeometries=Array.from({length:MODEL_COUNT},(_,i)=>createDetailedModelGeometry(i));
const modelMaterials=Array.from({length:MODEL_COUNT},()=>new THREE.MeshStandardMaterial({color:0xffffff,roughness:.34,metalness:.42,emissive:0x163449,emissiveIntensity:.34}));
export function getModelTriangleCounts(){return modelGeometries.map(g=>g.index?g.index.count/3:g.attributes.position.count/3);}

function personalizeModelGeometry(geometry, seed) {
  const random = seededRandom(seed >>> 0);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const phase = seed * .00031 + i * .071;
    const grain = Math.sin(x * 31 + z * 19 + phase) * .0028
      + Math.cos(y * 27 - x * 13 + phase * 1.7) * .0022
      + (random() - .5) * .0012;
    const radial = 1 + grain;
    position.setXYZ(i, x * radial, y * radial + Math.sin(phase) * .0007, z * radial);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createFieldSecrets(scene, terrainHeight, riverCenterZ) {
  const random = seededRandom(200670);
  const used = [];
  const points = [];
  for (let i = 0; i < FIELD_SECRETS.length; i++) {
    let x = 0, z = 0, attempts = 0;
    do {
      x = (random() - .5) * 360;
      z = (random() - .5) * 360;
      attempts++;
    } while (attempts < 900 && (
      Math.hypot(x, z) < 17 ||
      Math.hypot(x, z + 31) < 13 ||
      Math.abs(z - riverCenterZ(x)) < 15 ||
      used.some(p => Math.hypot(p.x - x, p.z - z) < 8.5)
    ));
    used.push({ x, z });
    const y = terrainHeight(x, z);
    const reward = rewardDeck[i % rewardDeck.length];
    points.push({
      ...FIELD_SECRETS[i], x, y: y + .72, z,
      found: false, hint: regionHint(x, z), reward: { ...reward },
      visualType: i % MODEL_COUNT, mesh: null,
    });
  }

  const sectors = new Map();
  for (const point of points) {
    const cx = Math.floor(point.x / 72), cz = Math.floor(point.z / 72);
    const key = cx + ':' + cz;
    if (!sectors.has(key)) sectors.set(key, { cx, cz, points: [] });
    sectors.get(key).points.push(point);
  }

  const chunks = [];
  for (const sector of sectors.values()) {
    const meshes = [];
    for (const point of sector.points) {
      const geometry = personalizeModelGeometry(
        modelGeometries[point.visualType].clone(),
        200670 + point.index * 977,
      );
      const material = modelMaterials[point.visualType].clone();
      material.color.setHSL((point.index * .173 + .06) % 1, .62 + random() * .24, .48 + random() * .12);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = 'field-secret-model-' + point.id;
      mesh.position.set(point.x, point.y, point.z);
      mesh.rotation.set((random() - .5) * .22, random() * Math.PI * 2, (random() - .5) * .22);
      const size = .72 + random() * .38;
      mesh.scale.setScalar(size);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.visible = false;
      point.mesh = mesh;
      scene.add(mesh);
      meshes.push(mesh);
    }
    chunks.push({
      meshes,
      x: (sector.cx + .5) * 72,
      z: (sector.cz + .5) * 72,
      radius: 58,
    });
  }

  function hide(point) {
    point.mesh.visible = false;
    point.found = true;
  }
  function show(point) {
    point.mesh.visible = true;
    point.found = false;
  }
  return {
    points, chunks,
    restore(foundIds = []) {
      const ids = new Set(Array.isArray(foundIds) ? foundIds : []);
      for (const point of points) {
        show(point);
        if (ids.has(point.id)) hide(point);
      }
    },
    collect(point) {
      if (!point || point.found) return false;
      hide(point);
      return true;
    },
  };
}
