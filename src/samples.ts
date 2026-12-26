export type T = (zh: string, en: string) => string
export type Sample = { title: string; body: string }
export function names(t: T) {
  return [
    t('深度专栏分析', 'Analytical column'),
    t('干货清单笔记', 'Practical checklist'),
    t('温暖叙事长文', 'Personal essay'),
    t('高转化短视频口播', 'Short video pitch'),
  ]
}
export function examples(t: T, kind: number): Sample[] {
  const columns = [
    [
      t('为什么越忙的人，越需要留白？', 'Why busy people need more blank space'),
      t(
        `你有没有发现，日程表被填得越满，真正重要的事情反而越难推进？这不是时间管理的问题，而是注意力分配的错位。\n\n先看一个细节。每次你从写方案切换到回消息，大脑都要重新建立上下文。切换有成本。真正昂贵的不是回复本身，而是找回思路的那段空白。\n\n如果把注意力看作一笔预算，留白就是风险准备金。明天，试着在两场会议之间空出一刻钟。别急着填满它。你会发现，判断力往往在这段留白里重新出现。`,
        `Have you noticed that a crowded calendar often leaves the most important work untouched? The issue is not time management but the way we allocate attention.\n\nLook at the mechanism. Every switch from drafting to messaging means rebuilding a mental map. Switching costs attention. The real cost is finding the thought again.\n\nThink of attention as a budget and blank space as a reserve. Tomorrow leave fifteen minutes between two meetings. Keep that space empty. Notice what happens to your judgment.`,
      ),
    ],
    [
      t('真正的自律，是学会做减法', 'The discipline of doing less'),
      t(
        `自律的本质不是逼自己做更多的事，而是主动放弃那些看似重要、实则消耗精力的选择。很多人恰好做反了。\n\n以阅读为例。同时打开五本书，看似拥有更多选择，实际上每次坐下都要重新分配注意力。结果呢？挑选的时间比阅读还长。\n\n真正有效的策略，是在开始之前就减少决策。把一本书留在桌上，其他的放回书架。让环境替你做一次减法。自律的成本，也就随之降低了。`,
        `Discipline is not a longer list of obligations but a smaller number of decisions competing for attention. We often get this backwards.\n\nConsider reading. Keeping five open books on the desk looks like freedom, but every time you sit down you have to choose again. The result? More time choosing than reading.\n\nThe useful strategy is to reduce decisions before you start. Leave one book on the desk. Return the rest to the shelf. Change the environment and you change the cost of discipline.`,
      ),
    ],
    [
      t('拉开差距的，其实是深度休息', 'Deep rest is the hidden advantage'),
      t(
        `同样是休息两小时，为什么有人神清气爽，有人却比工作时更累？关键在于，我们常常把停止工作误认为恢复精力。\n\n刷短视频就是一个典型的例子。身体停下来了，注意力却仍在高速切换。输入没有停止。大脑依然在判断、筛选和比较。\n\n真正的休息需要降低信息密度。放下屏幕，走一段熟悉的路。不听任何节目。给注意力留一点空白，你才有机会听见自己的想法。`,
        `Why do two hours off leave one person refreshed and another even more tired? We confuse stopping work with restoring energy.\n\nTake scrolling through clips. Your body is still, but attention keeps switching from one story to the next. Input never stops. The brain is still sorting and comparing.\n\nReal rest requires less information. Put the screen away and walk a familiar route. Skip the headphones. Give your attention enough space to hear an idea of your own.`,
      ),
    ],
  ]
  const other = [
    [],
    [
      t('整理桌面', 'Clear your desk'),
      t('安排晨间计划', 'Plan your morning'),
      t('复盘一周', 'Review your week'),
    ],
    [
      t('巷口的旧书店', 'The old bookshop'),
      t('雨中的车站', 'The rainy station'),
      t('窗边的咖啡馆', 'The café window'),
    ],
    [t('收纳', 'Storage'), t('通勤', 'Commuting'), t('备餐', 'Meal prep')],
  ]
  if (!kind) return columns.map(([title, body]) => ({ title, body }))
  return other[kind].map((title, i) => ({
    title,
    body:
      kind === 1
        ? t(
            `3 步帮你${title}。别从大计划开始！\n\n第一步，给自己${i + 2}分钟。列出最费时间的环节。\n第二步，只保留一个目标。删掉多余的动作。\n第三步，今天就做一次。记录结果，明天再看。`,
            `3 steps to ${title.toLowerCase()}. Start small!\n\nFirst, take ${i + 2} minutes. List the biggest delays.\nSecond, keep one goal. Drop the extras.\nThird, try it today. Review it tomorrow.`,
          )
        : kind === 2
          ? t(
              `忙了一整天，我又想起${title}。那是${['春天', '夏天', '秋天'][i]}的一个傍晚，天边还留着淡淡的光。\n\n你说不如再坐一会儿吧。于是我们肩并肩坐下，听风轻轻拂过树叶，谁也没有提明天。原来安心是这么小的一件事。\n\n后来，每当我觉得疲惫，就想把那天的温暖也送给你。`,
              `After a long day I miss ${title.toLowerCase()}. It was a quiet evening in ${['spring', 'summer', 'autumn'][i]} and the sky still held a little light.\n\nYou asked if we could stay a moment longer. We sat together and listened to leaves in the wind. A small moment of comfort.\n\nNow, when the days grow heavy, I wish I could send you that warmth.`,
            )
          : t(
              `还在为${title}烦恼吗？看这里！\n\n先别花钱。试试这个动作：把${['常用物品', '随身物品', '明天的食材'][i]}提前分组。用的时候一步到位！\n\n是不是简单多了？快收藏，今天就试试！`,
              `Still struggling with ${title.toLowerCase()}? Watch this!\n\nDon't spend a cent. Group your ${['essentials', 'travel gear', 'ingredients'][i]} ahead of time. Grab and go!\n\nMuch easier, right? Save this and try it today!`,
            ),
  }))
}
