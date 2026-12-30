import * as THREE from 'three';

export const FIELD_SECRETS = [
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

export function createFieldSecrets(scene, terrainHeight, riverCenterZ) {
  const random = seededRandom(670067);
  const used = [];
  const points = [];
  for (let i = 0; i < FIELD_SECRETS.length; i++) {
    let x = 0, z = 0, attempts = 0;
    do {
      x = (random() - .5) * 360;
      z = (random() - .5) * 360;
      attempts++;
    } while (attempts < 600 && (
      Math.hypot(x, z) < 17 ||
      Math.hypot(x, z + 31) < 13 ||
      Math.abs(z - riverCenterZ(x)) < 15 ||
      used.some(p => Math.hypot(p.x - x, p.z - z) < 10)
    ));
    used.push({ x, z });
    const y = terrainHeight(x, z);
    const reward = rewardDeck[i % rewardDeck.length];
    points.push({
      ...FIELD_SECRETS[i],
      x, y: y + .85, z,
      found: false,
      hint: regionHint(x, z),
      reward: { ...reward },
      mesh: null,
      instanceId: -1,
    });
  }

  const buckets = new Map();
  for (const point of points) {
    const cx = Math.floor(point.x / 72), cz = Math.floor(point.z / 72);
    const key = cx + ':' + cz;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(point);
  }

  const crystalGeometry = new THREE.OctahedronGeometry(.34, 0);
  const crystalMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: .22, metalness: .42,
    emissive: 0x123b70, emissiveIntensity: 1.25,
    vertexColors: false,
  });
  const ringGeometry = new THREE.TorusGeometry(.34, .024, 5, 14);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x78eaff, transparent: true, opacity: .85 });
  const chunks = [];
  for (const [key, items] of buckets) {
    const crystals = new THREE.InstancedMesh(crystalGeometry, crystalMaterial, items.length);
    const rings = new THREE.InstancedMesh(ringGeometry, ringMaterial, items.length);
    crystals.name = 'field-secret-crystals-' + key;
    rings.name = 'field-secret-rings-' + key;
    crystals.castShadow = false; crystals.receiveShadow = false;
    rings.castShadow = false; rings.receiveShadow = false;
    const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(1, 1, 1);
    const quaternion = new THREE.Quaternion();
    for (let i = 0; i < items.length; i++) {
      const point = items[i];
      position.set(point.x, point.y + .08, point.z);
      quaternion.setFromEuler(new THREE.Euler(.1, random() * Math.PI * 2, .12));
      matrix.compose(position, quaternion, scale);
      crystals.setMatrixAt(i, matrix);
      point.crystalMatrix = matrix.clone();
      position.y = point.y - .64;
      quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      matrix.compose(position, quaternion, scale);
      rings.setMatrixAt(i, matrix);
      point.ringMatrix = matrix.clone();
      const hue = (i * .137 + point.index * .071) % 1;
      const color = new THREE.Color().setHSL(hue, .88, .64);
      crystals.setColorAt(i, color);
      point.mesh = crystals;
      point.ringMesh = rings;
      point.instanceId = i;
    }
    crystals.instanceMatrix.needsUpdate = true;
    rings.instanceMatrix.needsUpdate = true;
    crystals.computeBoundingSphere(); rings.computeBoundingSphere();
    scene.add(crystals, rings);
    chunks.push({ crystals, rings, x: items.reduce((n,p)=>n+p.x,0)/items.length, z:items.reduce((n,p)=>n+p.z,0)/items.length });
  }

  function hide(point) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    point.mesh.setMatrixAt(point.instanceId, zero);
    point.ringMesh.setMatrixAt(point.instanceId, zero);
    point.mesh.instanceMatrix.needsUpdate = true;
    point.ringMesh.instanceMatrix.needsUpdate = true;
    point.found = true;
  }
  function show(point) {
    point.mesh.setMatrixAt(point.instanceId, point.crystalMatrix);
    point.ringMesh.setMatrixAt(point.instanceId, point.ringMatrix);
    point.mesh.instanceMatrix.needsUpdate = true;
    point.ringMesh.instanceMatrix.needsUpdate = true;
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
