/**
 * Сид «Улыбка смерти» по PDF (Untitled (3).pdf).
 *
 * — Три персонажа: Рассказчик (ремарки, сцена, фон), Аня (ГГ и её мысли), Даниил.
 * — Каждая реплика в replies с полем speaker; у узлов с одним блоком — speaker у body.
 * — Финалы парка и ресторана разведены (ожидание / честность; вместе / одна). Ветка «так будет лучше?» из PDF.
 * — Навыки: чутьё, эмпатия, самообладание, напористость + эффекты на входе в сцены и в финалах.
 *
 * Запуск: npm run seed -w @narrative-platform/cms
 * Пересоздать: npm run seed:force -w @narrative-platform/cms  (или npm run seed -w … -- --force)
 */

import path from 'node:path'
import { fileURLToPath } from 'node:url'

import dotenv from 'dotenv'
import { getPayload, type Payload } from 'payload'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const DEMO_STORY_SLUG = 'narrative-demo'

const WIPE_NODES = 800
const WIPE_CHOICES = 800

function transitionId(t: unknown): string | undefined {
  if (t == null) return undefined
  if (typeof t === 'object' && 'id' in t && t.id != null) return String(t.id)
  if (typeof t === 'string' || typeof t === 'number') return String(t)
  return undefined
}

async function wipeDemoStory(payload: Payload) {
  const existing = await payload.find({
    collection: 'stories',
    where: { slug: { equals: DEMO_STORY_SLUG } },
    limit: 1,
    overrideAccess: true,
  })
  const story = existing.docs[0]
  if (!story) return

  const storyId = story.id

  const chapters = await payload.find({
    collection: 'chapters',
    where: { story: { equals: storyId } },
    limit: 100,
    overrideAccess: true,
  })
  const chapterIds = chapters.docs.map((c) => c.id)

  const scenes =
    chapterIds.length > 0
      ? await payload.find({
          collection: 'scenes',
          where: { chapter: { in: chapterIds } },
          limit: 200,
          overrideAccess: true,
        })
      : { docs: [] as { id: string }[] }
  const sceneIds = scenes.docs.map((s) => s.id)

  const dialogueNodes =
    sceneIds.length > 0
      ? await payload.find({
          collection: 'dialogue-nodes',
          where: { scene: { in: sceneIds } },
          limit: WIPE_NODES,
          overrideAccess: true,
        })
      : { docs: [] as { id: string }[] }
  const nodeIds = dialogueNodes.docs.map((n) => n.id)

  const choices =
    nodeIds.length > 0
      ? await payload.find({
          collection: 'choices',
          where: { dialogueNode: { in: nodeIds } },
          limit: WIPE_CHOICES,
          overrideAccess: true,
        })
      : { docs: [] as { id: string; transition?: unknown }[] }

  const transitionIds = new Set<string>()
  for (const ch of choices.docs) {
    const id = transitionId(ch.transition)
    if (id) transitionIds.add(id)
  }

  for (const ch of choices.docs) {
    await payload.delete({
      collection: 'choices',
      id: ch.id,
      overrideAccess: true,
    })
  }
  for (const tid of transitionIds) {
    await payload.delete({
      collection: 'transitions',
      id: tid,
      overrideAccess: true,
    })
  }
  for (const n of dialogueNodes.docs) {
    await payload.delete({
      collection: 'dialogue-nodes',
      id: n.id,
      overrideAccess: true,
    })
  }
  for (const s of scenes.docs) {
    await payload.delete({ collection: 'scenes', id: s.id, overrideAccess: true })
  }

  const conditionGroups = await payload.find({
    collection: 'condition-groups',
    where: { story: { equals: storyId } },
    limit: 200,
    overrideAccess: true,
  })
  const groupIds = conditionGroups.docs.map((g) => g.id)

  if (groupIds.length > 0) {
    const conditions = await payload.find({
      collection: 'conditions',
      where: { group: { in: groupIds } },
      limit: 500,
      overrideAccess: true,
    })
    for (const c of conditions.docs) {
      await payload.delete({
        collection: 'conditions',
        id: c.id,
        overrideAccess: true,
      })
    }
  }
  for (const g of conditionGroups.docs) {
    await payload.delete({
      collection: 'condition-groups',
      id: g.id,
      overrideAccess: true,
    })
  }

  const effects = await payload.find({
    collection: 'effects',
    where: { story: { equals: storyId } },
    limit: 200,
    overrideAccess: true,
  })
  for (const e of effects.docs) {
    await payload.delete({ collection: 'effects', id: e.id, overrideAccess: true })
  }

  const flags = await payload.find({
    collection: 'flag-definitions',
    where: { story: { equals: storyId } },
    limit: 100,
    overrideAccess: true,
  })
  for (const f of flags.docs) {
    await payload.delete({
      collection: 'flag-definitions',
      id: f.id,
      overrideAccess: true,
    })
  }

  const skills = await payload.find({
    collection: 'skill-definitions',
    where: { story: { equals: storyId } },
    limit: 100,
    overrideAccess: true,
  })
  for (const s of skills.docs) {
    await payload.delete({
      collection: 'skill-definitions',
      id: s.id,
      overrideAccess: true,
    })
  }

  const characters = await payload.find({
    collection: 'characters',
    where: { story: { equals: storyId } },
    limit: 100,
    overrideAccess: true,
  })
  for (const c of characters.docs) {
    await payload.delete({
      collection: 'characters',
      id: c.id,
      overrideAccess: true,
    })
  }
  for (const ch of chapters.docs) {
    await payload.delete({
      collection: 'chapters',
      id: ch.id,
      overrideAccess: true,
    })
  }
  await payload.delete({
    collection: 'stories',
    id: storyId,
    overrideAccess: true,
  })

  console.log(`Удалена предыдущая демо-история (${DEMO_STORY_SLUG}).`)
}

async function main() {
  const force = process.argv.includes('--force')

  const { default: config } = await import('../src/payload.config.js')
  const payload = await getPayload({ config })

  if (force) {
    await wipeDemoStory(payload)
  } else {
    const dup = await payload.find({
      collection: 'stories',
      where: { slug: { equals: DEMO_STORY_SLUG } },
      limit: 1,
      overrideAccess: true,
    })
    if (dup.docs.length > 0) {
      console.log(
        `История slug="${DEMO_STORY_SLUG}" уже есть. Запустите с --force чтобы пересоздать.`,
      )
      process.exit(0)
    }
  }

  const story = await payload.create({
    collection: 'stories',
    data: {
      title: 'Улыбка смерти',
      slug: DEMO_STORY_SLUG,
      synopsis:
        'Новый город, Даниил, парк или ресторан. Навыки и отношения с Даниилом копятся через эффекты сцен; два финала парка и два финала вечера в ресторане.',
      _status: 'published',
    },
    overrideAccess: true,
  })
  const storyId = story.id

  const chapter1 = await payload.create({
    collection: 'chapters',
    data: {
      story: storyId,
      title: 'Новый город',
      order: 0,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const charNarr = await payload.create({
    collection: 'characters',
    data: {
      story: storyId,
      name: 'Рассказчик',
      slug: 'ulybka-narrator',
    },
    overrideAccess: true,
  })

  const charGG = await payload.create({
    collection: 'characters',
    data: {
      story: storyId,
      name: 'Аня',
      slug: 'ulybka-gg',
    },
    overrideAccess: true,
  })

  const charDaniil = await payload.create({
    collection: 'characters',
    data: {
      story: storyId,
      name: 'Даниил',
      slug: 'ulybka-daniil',
    },
    overrideAccess: true,
  })

  const skillIntuition = await payload.create({
    collection: 'skill-definitions',
    data: {
      story: storyId,
      key: 'intuition',
      label: 'Чутьё',
      maxLevel: 100,
      description: 'Читать паузы, жесты и то, что не сказано вслух.',
    },
    overrideAccess: true,
  })

  const skillEmpathy = await payload.create({
    collection: 'skill-definitions',
    data: {
      story: storyId,
      key: 'empathy',
      label: 'Эмпатия',
      maxLevel: 100,
      description: 'Мягкость и внимание к чужой уязвимости.',
    },
    overrideAccess: true,
  })

  const skillComposure = await payload.create({
    collection: 'skill-definitions',
    data: {
      story: storyId,
      key: 'composure',
      label: 'Самообладание',
      maxLevel: 100,
      description: 'Сохранять границы и ясность под давлением.',
    },
    overrideAccess: true,
  })

  const skillAssertiveness = await payload.create({
    collection: 'skill-definitions',
    data: {
      story: storyId,
      key: 'assertiveness',
      label: 'Напористость',
      maxLevel: 100,
      description: 'Прямота и способность требовать честности.',
    },
    overrideAccess: true,
  })

  const effArrivalEmpathy = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Прибытие: +5 эмпатии',
      kind: 'delta_skill',
      skillDefinition: skillEmpathy.id,
      skillDelta: 5,
    },
    overrideAccess: true,
  })

  const effMeetingComposure = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Встреча: +4 самообладания',
      kind: 'delta_skill',
      skillDefinition: skillComposure.id,
      skillDelta: 4,
    },
    overrideAccess: true,
  })

  const effMeetingRel = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Встреча: отношение с Даниилом 2',
      kind: 'set_relationship',
      character: charDaniil.id,
      relationshipValue: 2,
    },
    overrideAccess: true,
  })

  const effParkIntuition = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Парк: +6 чутья',
      kind: 'delta_skill',
      skillDefinition: skillIntuition.id,
      skillDelta: 6,
    },
    overrideAccess: true,
  })

  const effRestaurantAssert = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Ресторан: +4 напористости',
      kind: 'delta_skill',
      skillDefinition: skillAssertiveness.id,
      skillDelta: 4,
    },
    overrideAccess: true,
  })

  const effEndParkWaitEmpathy = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал парка (мягкий): +8 эмпатии',
      kind: 'delta_skill',
      skillDefinition: skillEmpathy.id,
      skillDelta: 8,
    },
    overrideAccess: true,
  })

  const effEndParkWaitRel = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал парка (мягкий): отношение 3',
      kind: 'set_relationship',
      character: charDaniil.id,
      relationshipValue: 3,
    },
    overrideAccess: true,
  })

  const effEndParkHonestAssert = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал парка (честность): +8 напористости',
      kind: 'delta_skill',
      skillDefinition: skillAssertiveness.id,
      skillDelta: 8,
    },
    overrideAccess: true,
  })

  const effEndParkHonestIntuition = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал парка (честность): +5 чутья',
      kind: 'delta_skill',
      skillDefinition: skillIntuition.id,
      skillDelta: 5,
    },
    overrideAccess: true,
  })

  const effEndRestWarmEmpathy = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал ресторана (вместе): +6 эмпатии',
      kind: 'delta_skill',
      skillDefinition: skillEmpathy.id,
      skillDelta: 6,
    },
    overrideAccess: true,
  })

  const effEndRestWarmRel = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал ресторана (вместе): отношение 4',
      kind: 'set_relationship',
      character: charDaniil.id,
      relationshipValue: 4,
    },
    overrideAccess: true,
  })

  const effEndRestSoloComposure = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал ресторана (одна): +10 самообладания',
      kind: 'delta_skill',
      skillDefinition: skillComposure.id,
      skillDelta: 10,
    },
    overrideAccess: true,
  })

  const effEndRestSoloIntuition = await payload.create({
    collection: 'effects',
    data: {
      story: storyId,
      internalName: 'Финал ресторана (одна): +4 чутья',
      kind: 'delta_skill',
      skillDefinition: skillIntuition.id,
      skillDelta: 4,
    },
    overrideAccess: true,
  })

  const sceneArrival = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Прибытие',
      slug: 'ch1-arrival',
      isChapterEntry: true,
      editorPosition: { x: 40, y: 220 },
      onEnterEffects: [effArrivalEmpathy.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneMeeting = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'У выхода',
      slug: 'ch1-meeting',
      isChapterEntry: false,
      editorPosition: { x: 300, y: 220 },
      onEnterEffects: [effMeetingComposure.id, effMeetingRel.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneParkAlley = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Парк — аллея',
      slug: 'ch1-park-alley',
      isChapterEntry: false,
      editorPosition: { x: 480, y: 40 },
      onEnterEffects: [effParkIntuition.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneParkPhone = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Парк — телефон',
      slug: 'ch1-park-phone',
      isChapterEntry: false,
      editorPosition: { x: 640, y: 40 },
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneParkPath = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Парк — путь к отелю',
      slug: 'ch1-park-path',
      isChapterEntry: false,
      editorPosition: { x: 800, y: 40 },
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneParkFin = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Парк — разговор всерьёз',
      slug: 'ch1-park-fin',
      isChapterEntry: false,
      editorPosition: { x: 960, y: 40 },
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneRestHall = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Ресторан — зал',
      slug: 'ch1-rest-hall',
      isChapterEntry: false,
      editorPosition: { x: 480, y: 380 },
      onEnterEffects: [effRestaurantAssert.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneRestTalk = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Ресторан — за столом',
      slug: 'ch1-rest-talk',
      isChapterEntry: false,
      editorPosition: { x: 640, y: 380 },
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneRestLeave = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Ресторан — выход',
      slug: 'ch1-rest-leave',
      isChapterEntry: false,
      editorPosition: { x: 800, y: 380 },
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneEndParkWait = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Ночь у «Пармы» — без давления',
      slug: 'ch1-end-park-wait',
      isChapterEntry: false,
      isEnding: true,
      epilogue:
        'Такси мелькает фарами; фасад отеля «Парма» тихий. Ты дала ему время — и он это принял. ' +
        'Странная нежность в конце странного дня: может, это и есть начало доверия. А может — только передышка.',
      editorPosition: { x: 900, y: 0 },
      onEnterEffects: [effEndParkWaitEmpathy.id, effEndParkWaitRel.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneEndParkHonest = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'Ночь у «Пармы» — на грани',
      slug: 'ch1-end-park-honest',
      isChapterEntry: false,
      isEnding: true,
      epilogue:
        'Слова прозвучали жёстче, чем ты хотела — но честнее, чем он ожидал. Даниил отвёл взгляд, будто проиграл раунд. ' +
        'Ты уходишь к отелю одна: с ощущением, что тайна рядом — и что ты уже коснулась её края.',
      editorPosition: { x: 900, y: 120 },
      onEnterEffects: [effEndParkHonestAssert.id, effEndParkHonestIntuition.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneEndRestaurantWarm = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'После ресторана — вместе',
      slug: 'ch1-end-restaurant-warm',
      isChapterEntry: false,
      isEnding: true,
      epilogue:
        'Мороженое на выходе, смех, чужой город вокруг — и ощущение, что вы оба делаете вид, будто всё под контролем. ' +
        'Пока что вам хватает этого. Завтра можно будет снова спрашивать — а сегодня пусть будет сладко.',
      editorPosition: { x: 900, y: 360 },
      onEnterEffects: [effEndRestWarmEmpathy.id, effEndRestWarmRel.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const sceneEndRestaurantSolo = await payload.create({
    collection: 'scenes',
    data: {
      chapter: chapter1.id,
      title: 'После ресторана — одна',
      slug: 'ch1-end-restaurant-solo',
      isChapterEntry: false,
      isEnding: true,
      epilogue:
        'Ты уходишь в ночь без мороженого и без его руки на локте — зато с ясной головой. ' +
        'Он не поспорил. Иногда отступление — не поражение, а граница. И сегодня ты её провела сама.',
      editorPosition: { x: 900, y: 480 },
      onEnterEffects: [effEndRestSoloComposure.id, effEndRestSoloIntuition.id],
      _status: 'published',
    },
    overrideAccess: true,
  })

  // ——— Прибытие: fork → start ———
  const nodeArrivalFork = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneArrival.id,
      order: 1,
      title: 'Прибытие — знакомство недели',
      speaker: charGG.id,
      body:
        'Мы познакомились всего неделю назад. Странно… но сейчас он — единственный человек, которого я здесь знаю.',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeArrivalStart = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneArrival.id,
      order: 0,
      title: 'Прибытие — заголовок и сообщение',
      speaker: charNarr.id,
      nextLinearNode: nodeArrivalFork.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: 'Улыбка смерти' },
        { order: 1, speaker: charNarr.id, body: '(внутренний монолог)' },
        { order: 2, speaker: charGG.id, body: 'Новый город.' },
        { order: 3, speaker: charGG.id, body: 'Новая жизнь.' },
        { order: 4, speaker: charGG.id, body: 'Я сама этого хотела… правда ведь?' },
        { order: 5, speaker: charNarr.id, body: '(телефон вибрирует)' },
        { order: 6, speaker: charNarr.id, body: 'Сообщение от Даниила:' },
        {
          order: 7,
          speaker: charDaniil.id,
          body: '«Ты уже приехала? Я могу тебя встретить.»',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  // ——— Встреча ———
  const nodeMeetingFork = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneMeeting.id,
      order: 1,
      title: 'У выхода — ресторан или парк',
      speaker: charDaniil.id,
      body:
        '— Слушай… давай не будем стоять тут. Есть два варианта: или в ресторан — отметим твой переезд. Можем пойти в парк, там красиво вечером.',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeMeetingStart = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneMeeting.id,
      order: 0,
      title: 'У выхода — сцена 2',
      speaker: charNarr.id,
      nextLinearNode: nodeMeetingFork.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: 'Сцена 2' },
        { order: 1, speaker: charNarr.id, body: '(спустя 20 минут)' },
        { order: 2, speaker: charNarr.id, body: 'Он стоит у выхода.' },
        {
          order: 3,
          speaker: charNarr.id,
          body: 'И улыбается так, будто мы знакомы уже давно.',
        },
        { order: 4, speaker: charDaniil.id, body: '— Рад, что ты приехала. Как дорога?' },
        { order: 5, speaker: charNarr.id, body: '(немного разговора, лёгкий флирт)' },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  // ——— Парк: сцены аллея → телефон → путь → фин ———
  const nodePark_codaHonest = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkFin.id,
      order: 2,
      title: 'После «нужна честность»',
      speaker: charNarr.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Тогда по честному: я боюсь, что ты угадаешь не то.',
        },
        {
          order: 1,
          speaker: charDaniil.id,
          body: '— Но ты права задавать вопросы.',
        },
        {
          order: 2,
          speaker: charGG.id,
          body: '(мысли.) Лёд треснул. Хоть и ненадолго.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_codaWait = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkFin.id,
      order: 1,
      title: 'После «подожду»',
      speaker: charNarr.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Спасибо. Мне не всегда легко… говорить. Особенно когда день такой.',
        },
        {
          order: 1,
          speaker: charNarr.id,
          body: '(он почти касается твоего локтя — и передумывает)',
        },
        {
          order: 2,
          speaker: charGG.id,
          body: '(мысли.) Я не дожала. Пусть так.',
        },
        { order: 3, speaker: charGG.id, body: 'Ни о чём. Пойдём.' },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkHonesty = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkFin.id,
      order: 0,
      title: 'Честность или пауза',
      speaker: charDaniil.id,
      replies: [
        { order: 0, speaker: charDaniil.id, body: '— Эй…' },
        { order: 1, speaker: charNarr.id, body: '(тихо)' },
        {
          order: 2,
          speaker: charDaniil.id,
          body: '— Я не хочу тебя пугать.',
        },
        {
          order: 3,
          speaker: charDaniil.id,
          body: '— Просто… у меня есть вещи, которые сложно объяснить.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_what = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 50,
      title: 'Что ответить?',
      speaker: charGG.id,
      body: 'Он остановился. Решай, как давить дальше.',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkTension = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 40,
      title: '«Что?»',
      speaker: charDaniil.id,
      nextLinearNode: nodePark_what.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(он останавливается)' },
        { order: 1, speaker: charDaniil.id, body: '— Что?' },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_better = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 35,
      title: '«Так будет лучше?»',
      speaker: charGG.id,
      body: 'Он ждёт твоего «да» или оговорки.',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkWalk2 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 30,
      title: 'Через парк к отелю',
      speaker: charDaniil.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Я знаю где он, через парк всё равно быстрее, пойдём!',
        },
        {
          order: 1,
          speaker: charDaniil.id,
          body: '— Ты считаешь, так будет лучше?',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_where = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 22,
      title: 'Такси или отель',
      speaker: charGG.id,
      body: 'Куда направиться дальше?',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkEscort = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 15,
      title: 'Проводить',
      speaker: charDaniil.id,
      nextLinearNode: nodePark_where.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Все в порядке?',
        },
        {
          order: 1,
          speaker: charDaniil.id,
          body: '— Извини, давай я провожу тебя? Сегодня просто тяжёлый день.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_esc = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPath.id,
      order: 10,
      title: 'Я сама / давай / подожди',
      speaker: charGG.id,
      body: 'Он предлагает проводить — как ответишь?',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeAfterPhone_3 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPhone.id,
      order: 25,
      title: 'После звонка — тишина',
      speaker: charNarr.id,
      nextLinearNode: nodePark_esc.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(тишина)' },
        {
          order: 1,
          speaker: charGG.id,
          body: '(мысли.) Он явно что-то скрывает. И я это чувствую.',
        },
        { order: 2, speaker: charDaniil.id, body: '— Все в порядке?' },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeAfterPhone_2 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPhone.id,
      order: 20,
      title: 'После звонка — смягчение',
      speaker: charNarr.id,
      nextLinearNode: nodeAfterPhone_3.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(он смотрит на тебя, немного мягче)' },
        { order: 1, speaker: charDaniil.id, body: '— Да… извини.' },
        { order: 2, speaker: charNarr.id, body: '(пауза)' },
        { order: 3, speaker: charDaniil.id, body: '— Просто день был странный.' },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeAfterPhone_1 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPhone.id,
      order: 15,
      title: 'После звонка — первая реакция',
      speaker: charNarr.id,
      nextLinearNode: nodeAfterPhone_2.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(пауза)' },
        { order: 1, speaker: charNarr.id, body: 'Даниил слегка хмурится.' },
        { order: 2, speaker: charDaniil.id, body: '— Просто работа.' },
        {
          order: 3,
          speaker: charGG.id,
          body: '(мысли.) Он ответил слишком быстро.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_q3 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPhone.id,
      order: 12,
      title: 'Реакция на телефон',
      speaker: charGG.id,
      body: 'Экран спрятан. Что сказать вслух?',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkPhone = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkPhone.id,
      order: 5,
      title: 'Телефон вибрирует',
      speaker: charNarr.id,
      nextLinearNode: nodePark_q3.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(телефон Даниила вибрирует)' },
        {
          order: 1,
          speaker: charNarr.id,
          body: 'Он резко смотрит на экран… и убирает его.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkStrange = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkAlley.id,
      order: 20,
      title: 'Ответ Даниила',
      speaker: charDaniil.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Просто… не все решаются на такое. Мне просто нечего было терять.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_q2 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkAlley.id,
      order: 15,
      title: 'Твоя реплика ему',
      speaker: charGG.id,
      body: 'Он озвучил своё «нечего терять». Твой ход.',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodePark_q1 = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkAlley.id,
      order: 10,
      title: 'На вопрос о страхе',
      speaker: charGG.id,
      body: '«Ты не боишься начинать всё заново?» — как ответишь?',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeParkAlley = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneParkAlley.id,
      order: 0,
      title: 'Аллея',
      speaker: charNarr.id,
      nextLinearNode: nodePark_q1.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(они идут по аллее)' },
        { order: 1, speaker: charNarr.id, body: 'Лёгкий ветер. Листья шуршат под ногами.' },
        {
          order: 2,
          speaker: charDaniil.id,
          body: '— Ты не боишься начинать всё заново?',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  // Ресторан: выход → разговор за столом → зал (создание с конца цепочки)
  const nodeRestIcecream = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestLeave.id,
      order: 35,
      title: 'Мороженое — финал разговора',
      speaker: charDaniil.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Предлагаю этот успех закрепить мороженым.',
        },
        {
          order: 1,
          speaker: charDaniil.id,
          body: '— Все в порядке?',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeTrust_b = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestTalk.id,
      order: 34,
      title: 'Доверие и риск',
      speaker: charDaniil.id,
      nextLinearNode: nodeRestIcecream.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Ты пытаешься понять меня.',
        },
        {
          order: 1,
          speaker: charDaniil.id,
          body: '— Потому что доверие — это слабость.',
        },
        {
          order: 2,
          speaker: charDaniil.id,
          body: '— Тогда ты рискуешь.',
        },
        {
          order: 3,
          speaker: charDaniil.id,
          body: '— Ты опаснее, чем кажешься.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeTrust_a = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestTalk.id,
      order: 33,
      title: 'Ложь',
      speaker: charDaniil.id,
      nextLinearNode: nodeTrust_b.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Потому что я могу врать.',
        },
        {
          order: 1,
          speaker: charGG.id,
          body: '— И сейчас врёшь? Ты серьёзно?',
        },
        { order: 2, speaker: charDaniil.id, body: '— Это плохо?' },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRest_ggThought = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestTalk.id,
      order: 31,
      title: 'Не первая',
      speaker: charGG.id,
      nextLinearNode: nodeTrust_a.id,
      replies: [
        {
          order: 0,
          speaker: charGG.id,
          body: '(мысли.) Я явно не первая, кого он сюда привёл.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRest_flirt = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestTalk.id,
      order: 29,
      title: 'За столом — ближе',
      speaker: charNarr.id,
      nextLinearNode: nodeRest_ggThought.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '(он чуть наклоняется ближе)' },
        { order: 1, speaker: charNarr.id, body: '(он замечает)' },
        { order: 2, speaker: charDaniil.id, body: '— Это мило, милашка.' },
        {
          order: 3,
          speaker: charDaniil.id,
          body: '— Здесь спокойно.',
        },
        { order: 4, speaker: charNarr.id, body: '(пауза)' },
        {
          order: 5,
          speaker: charDaniil.id,
          body: '— И люди не задают лишних вопросов.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRest_menuReply = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestTalk.id,
      order: 27,
      title: 'После выбора у меню',
      speaker: charDaniil.id,
      nextLinearNode: nodeRest_flirt.id,
      replies: [
        {
          order: 0,
          speaker: charDaniil.id,
          body: '— Прекрасно, я думаю, знаю, что возьму — ты будешь удивлена.',
        },
        { order: 1, speaker: charNarr.id, body: '(улыбается)' },
        {
          order: 2,
          speaker: charDaniil.id,
          body: '— Любишь контролировать всё сама?',
        },
        {
          order: 3,
          speaker: charDaniil.id,
          body: '— Это только начало.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRest_menuFork = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestHall.id,
      order: 26,
      title: 'Ответ на «Закажешь особенное?»',
      speaker: charGG.id,
      body: 'Даниил ждёт: как ты выберешь?',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRestMila_intro = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestHall.id,
      order: 25,
      title: 'Стол и меню',
      speaker: charNarr.id,
      nextLinearNode: nodeRest_menuFork.id,
      replies: [
        { order: 0, speaker: charNarr.id, body: '[Фон: уютный ресторан.]' },
        { order: 1, speaker: charNarr.id, body: '(они сидят)' },
        { order: 2, speaker: charNarr.id, body: '(приносят меню)' },
        {
          order: 3,
          speaker: charDaniil.id,
          body: '— Закажешь что-нибудь особенное?',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRestMenu = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestHall.id,
      order: 22,
      title: 'Первый ответ в зале',
      speaker: charGG.id,
      nextLinearNode: nodeRestMila_intro.id,
      replies: [
        {
          order: 0,
          speaker: charGG.id,
          body: 'Ты отвечаешь так, как решила ещё у выхода.',
        },
      ],
      _status: 'published',
    },
    overrideAccess: true,
  })

  const nodeRest_greet = await payload.create({
    collection: 'dialogue-nodes',
    data: {
      scene: sceneRestHall.id,
      order: 5,
      title: 'Приветствие в ресторане',
      speaker: charDaniil.id,
      body: '— Я рад, что ты согласилась встретиться.',
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trR_menu_a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeRest_menuReply.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trR_menu_b = trR_menu_a
  const trR_menu_c = trR_menu_a

  // ——— Переходы между сценами ———
  const trArrivalMeeting = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'к выходу',
      targetScene: sceneMeeting.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trMeetingPark = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'в парк',
      targetScene: sceneParkAlley.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trMeetingRestaurant = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'в ресторан',
      targetScene: sceneRestHall.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trParkEndWait = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'финал парка: мягкий',
      targetScene: sceneEndParkWait.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trParkEndHonest = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'финал парка: честность',
      targetScene: sceneEndParkHonest.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trRestaurantEndWarm = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'финал: вместе',
      targetScene: sceneEndRestaurantWarm.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trRestaurantEndSolo = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: 'финал: одна',
      targetScene: sceneEndRestaurantSolo.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  // Внутри парка: targetDialogueNode
  const trP_q1a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeParkStrange.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_q1b = trP_q1a
  const trP_q1c = trP_q1a

  const trP_q2a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeParkPhone.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_q2b = trP_q2a

  const trP_q3a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeAfterPhone_1.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_q3b = trP_q3a
  const trP_q3c = trP_q3a

  const trP_esc_a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeParkWalk2.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_esc_b = trP_esc_a
  const trP_esc_c = trP_esc_a

  const trP_where_a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeParkWalk2.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_where_b = trP_where_a

  const trP_what_a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeParkHonesty.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_what_b = trP_what_a
  const trP_what_c = trP_what_a

  const trP_hon_wait = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodePark_codaWait.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trP_hon_honest = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodePark_codaHonest.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  const trP_better_merge = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeParkTension.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trP_better_b = trP_better_merge

  // Ресторан: первый выбор → nodeRestMenu (разные реплики Ани сходятся)
  const trR_greet_a = await payload.create({
    collection: 'transitions',
    data: {
      editorLabel: '→',
      targetDialogueNode: nodeRestMenu.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  const trR_greet_b = trR_greet_a
  const trR_greet_c = trR_greet_a

  // ——— Choices: прибытие, встреча ———
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeArrivalFork.id,
      label: 'Идти к выходу',
      order: 0,
      transition: trArrivalMeeting.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeMeetingFork.id,
      label: 'Пойти в парк',
      order: 0,
      transition: trMeetingPark.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeMeetingFork.id,
      label: 'Зайти в ресторан',
      order: 1,
      transition: trMeetingRestaurant.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  // Парк: ветка 1 (три ответа)
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q1.id,
      label: 'Нет, мне это нужно',
      order: 0,
      transition: trP_q1a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q1.id,
      label: 'Немного боюсь',
      order: 1,
      transition: trP_q1b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q1.id,
      label: 'А ты почему спрашиваешь?',
      order: 2,
      transition: trP_q1c.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q2.id,
      label: 'А ты бы решился?',
      order: 0,
      transition: trP_q2a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q2.id,
      label: 'Ты странно себя ведёшь',
      order: 1,
      transition: trP_q2b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q3.id,
      label: 'Всё нормально?',
      order: 0,
      transition: trP_q3a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q3.id,
      label: 'Кто это был?',
      order: 1,
      transition: trP_q3b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_q3.id,
      label: '(промолчать)',
      order: 2,
      transition: trP_q3c.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_esc.id,
      label: 'Я сама',
      order: 0,
      transition: trP_esc_a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_esc.id,
      label: 'Давай',
      order: 1,
      transition: trP_esc_b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_esc.id,
      label: 'Подожди…',
      order: 2,
      transition: trP_esc_c.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_where.id,
      label: 'Может лучше вызовешь такси?',
      order: 0,
      transition: trP_where_a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_where.id,
      label: 'Отель «Парма»',
      order: 1,
      transition: trP_where_b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_what.id,
      label: 'Ты что-то скрываешь?',
      order: 0,
      transition: trP_what_a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_what.id,
      label: 'Я не понимаю тебя',
      order: 1,
      transition: trP_what_b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_what.id,
      label: 'Мне немного не по себе',
      order: 2,
      transition: trP_what_c.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeParkHonesty.id,
      label: 'Я могу подождать',
      order: 0,
      transition: trP_hon_wait.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeParkHonesty.id,
      label: 'Мне нужна честность',
      order: 1,
      transition: trP_hon_honest.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_codaWait.id,
      label: 'Идти к отелю',
      order: 0,
      transition: trParkEndWait.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_codaHonest.id,
      label: 'Разойтись у отеля',
      order: 0,
      transition: trParkEndHonest.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_better.id,
      label: 'Да',
      order: 0,
      transition: trP_better_merge.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodePark_better.id,
      label: 'Нет, но если день был тяжёлый… это лучший вариант',
      order: 1,
      transition: trP_better_b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  // Связать линейные звенья парка: strange→q2, phone→q3, afterPhone→esc, escort→where, walk2→better→tension→what
  await payload.update({
    collection: 'dialogue-nodes',
    id: nodeParkWalk2.id,
    data: { nextLinearNode: nodePark_better.id },
    overrideAccess: true,
  })
  await payload.update({
    collection: 'dialogue-nodes',
    id: nodeParkStrange.id,
    data: { nextLinearNode: nodePark_q2.id },
    overrideAccess: true,
  })
  await payload.update({
    collection: 'dialogue-nodes',
    id: nodeParkPhone.id,
    data: { nextLinearNode: nodePark_q3.id },
    overrideAccess: true,
  })
  await payload.update({
    collection: 'dialogue-nodes',
    id: nodeParkEscort.id,
    data: { nextLinearNode: nodePark_where.id },
    overrideAccess: true,
  })
  await payload.update({
    collection: 'dialogue-nodes',
    id: nodeParkTension.id,
    data: { nextLinearNode: nodePark_what.id },
    overrideAccess: true,
  })

  // Ресторан: вход в сцену — приветствие с тремя вариантами ответа
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRest_greet.id,
      label: 'Я тоже',
      order: 0,
      transition: trR_greet_a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRest_greet.id,
      label: 'Прости, но я тебя почти не знаю',
      order: 1,
      transition: trR_greet_b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRest_greet.id,
      label: 'Посмотрим, стоило ли',
      order: 2,
      transition: trR_greet_c.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRest_menuFork.id,
      label: 'Выбери ты, я доверюсь твоему выбору',
      order: 0,
      transition: trR_menu_a.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRest_menuFork.id,
      label: 'Сперва посмотрю меню',
      order: 1,
      transition: trR_menu_b.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRest_menuFork.id,
      label: 'Ты часто тут бываешь?',
      order: 2,
      transition: trR_menu_c.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRestIcecream.id,
      label: 'Да, пойдём за мороженым',
      order: 0,
      transition: trRestaurantEndWarm.id,
      _status: 'published',
    },
    overrideAccess: true,
  })
  await payload.create({
    collection: 'choices',
    data: {
      dialogueNode: nodeRestIcecream.id,
      label: 'Я уйду одна — мне нужен воздух',
      order: 1,
      transition: trRestaurantEndSolo.id,
      _status: 'published',
    },
    overrideAccess: true,
  })

  await payload.update({
    collection: 'transitions',
    id: trMeetingPark.id,
    data: { targetDialogueNode: nodeParkAlley.id, targetScene: null },
    overrideAccess: true,
  })
  await payload.update({
    collection: 'transitions',
    id: trMeetingRestaurant.id,
    data: { targetDialogueNode: nodeRest_greet.id, targetScene: null },
    overrideAccess: true,
  })

  console.log('Seed готов.')
  console.log(`  Story: ${storyId} (${DEMO_STORY_SLUG}) — «Улыбка смерти»`)
  console.log(
    '  Навыки: чутьё, эмпатия, самообладание, напористость. Эффекты: вход в сцены + финалы. Два финала парка и два финала ресторана.',
  )
  console.log('  Откройте редактор графа и нажмите «Обновить граф».')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
