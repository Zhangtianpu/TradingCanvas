import type { AppStorage, EmotionDaily, Theme, Stock, CustomTradeMode, CustomTradeStyle, CustomCyclePhase, AppSettings, IndependentLabel, EmotionAnchorSettings } from '@/types'

const STORAGE_KEY = 'trading-canvas-data'
const APP_VERSION = '1.0.0'

export function getDefaultEmotionAnchorSettings(): EmotionAnchorSettings {
  return {
    aboveScore: 100,
    matchScore: 50,
    belowScore: 0,
    strongRepairMin: 75,
    weakRepairMin: 50,
    weakDivergeMin: 25
  }
}

// 默认设置
function getDefaultSettings(): AppSettings {
  return {
    autoBackup: false,
    autoBackupInterval: 60,
    lastAutoBackup: ''
  }
}

// 默认交易模式
function getDefaultTradeModes(): CustomTradeMode[] {
  return [
    { id: 'mode-limit-up', name: '打板', color: '#f85149', description: '涨停价买入，次日冲高卖出', createdAt: new Date().toISOString() },
    { id: 'mode-low-suck', name: '低吸', color: '#3fb950', description: '低位分批买入，反弹卖出', createdAt: new Date().toISOString() },
    { id: 'mode-half-way', name: '半路', color: '#58a6ff', description: '涨势中段介入，涨停或冲高卖出', createdAt: new Date().toISOString() },
    { id: 'mode-follow', name: '跟随', color: '#a371f5', description: '龙头上板后跟随买入，次日溢价卖出', createdAt: new Date().toISOString() },
    { id: 'mode-reversal', name: '反核', color: '#f0883e', description: '深水区反核买入，地天板或冲高卖出', createdAt: new Date().toISOString() },
    { id: 'mode-other', name: '其他', color: '#8b949e', description: '', createdAt: new Date().toISOString() }
  ]
}

function getDefaultTradeStyles(): CustomTradeStyle[] {
  return [
    { id: 'ts-trend', key: 'trend', name: '趋势', color: '#58a6ff', description: '趋势交易风格', isDefault: true, createdAt: new Date().toISOString() },
    { id: 'ts-board', key: 'board', name: '连板', color: '#f0c040', description: '连板接力风格', isDefault: true, createdAt: new Date().toISOString() }
  ]
}

export function getDefaultIndependentLabels(): IndependentLabel[] {
  const now = new Date().toISOString()
  const items: Array<[string, string, string, string, string, string]> = [
    ['il-position-leader', 'position', 'leader', '龙头', '#f0c040', '行情领涨标的'],
    ['il-position-catchup', 'position', 'catchup', '补涨', '#58a6ff', '行情补涨标的'],
    ['il-status-board', 'status', 'board', '连板', '#f85149', '持续连板抬升'],
    ['il-status-breakRebound', 'status', 'breakRebound', '断板反包', '#f0883e', '断板后接反包的N字节奏'],
    ['il-status-divergence', 'status', 'divergence', '分歧', '#a371f7', '放量分歧、资金博弈明显'],
    ['il-status-limitRepair', 'status', 'limitRepair', '涨停修复', '#3fb950', '弱化后重新用涨停修复形态'],
    ['il-status-avoidAlert', 'status', 'avoidAlert', '躲异动', '#d29922', '主动压低涨幅规避监管异动'],
    ['il-status-end', 'status', 'end', '结束', '#8b949e', '本轮行情结束'],
    ['il-fund-independent', 'fund', 'independent', '独立', '#bc8cff', '不依赖题材的独立资金逻辑'],
    ['il-fund-theme', 'fund', 'theme', '题材', '#58a6ff', '属于题材驱动的上涨'],
    ['il-fund-switch', 'fund', 'switch', '高低切', '#f0c040', '资金从高位切换到低位'],
    ['il-fund-recognition', 'fund', 'recognition', '辨识度', '#f0883e', '市场辨识度高']
  ]
  const regular = items.map(([id, category, key, name, color, description]) => ({
    id,
    category: category as IndependentLabel['category'],
    key,
    name,
    color,
    description,
    isDefault: true,
    createdAt: now
  }))
  const stairLabels: IndependentLabel[] = [
    { id: 'il-stair-breakthrough', category: 'stair', key: 'isBreakthrough', name: '高度突破', color: '#f85149', badge: '突', description: '空间高度突破前期高点', isDefault: true, createdAt: now },
    { id: 'il-stair-median', category: 'stair', key: 'isMedian', name: '中位标记', color: '#f0c040', badge: '中', description: '处于中位高度', isDefault: true, createdAt: now },
    { id: 'il-stair-ice', category: 'stair', key: 'isIcePoint', name: '冰点', color: '#58a6ff', badge: '冰', description: '市场冰点节点', isDefault: true, createdAt: now },
    { id: 'il-stair-announcement', category: 'stair', key: 'isAnnouncement', name: '公告', color: '#bc8cff', badge: '公', description: '公告驱动或公告风险', isDefault: true, createdAt: now },
    { id: 'il-stair-space-first', category: 'stair', key: 'isSpaceFirst', name: '空间板先手', color: '#3fb950', badge: '先', description: '空间板方向先手', isDefault: true, createdAt: now },
    { id: 'il-stair-space', category: 'stair', key: 'isSpace', name: '空间板', color: '#f0883e', badge: '空', description: '当前空间板', isDefault: true, createdAt: now },
    { id: 'il-stair-next-broken', category: 'stair', key: 'isNextDayBroken', name: '次日炸板', color: '#f85149', badge: '炸', description: '次日炸板反馈', isDefault: true, createdAt: now },
    { id: 'il-stair-no-premium', category: 'stair', key: 'isNextDayNoPremium', name: '次日无溢价', color: '#8b949e', badge: '无', description: '次日无溢价反馈', isDefault: true, createdAt: now },
    { id: 'il-stair-premium', category: 'stair', key: 'isNextDayPremium', name: '次日有溢价', color: '#3fb950', badge: '溢', description: '次日溢价反馈', isDefault: true, createdAt: now }
  ]
  const stairDateLabels: IndependentLabel[] = [
    { id: 'il-stair-date-clear', category: 'stairDate', key: 'isClear', name: '中位出清', color: '#f0883e', badge: '清', description: '中位股大面积出清的日期节点', isDefault: true, createdAt: now },
    { id: 'il-stair-date-leader-break', category: 'stairDate', key: 'isLeaderBreak', name: '龙头断板', color: '#f85149', badge: '断', description: '核心龙头首次断板的日期节点', isDefault: true, createdAt: now }
  ]
  return [...regular, ...stairLabels, ...stairDateLabels]
}

function getDefaultCyclePhases(): CustomCyclePhase[] {
  return [
    { id: 'cp-start', key: 'start', name: '启动', color: '#3fb950', description: '情绪启动阶段', isDefault: true, createdAt: new Date().toISOString() },
    { id: 'cp-main', key: 'main', name: '主升', color: '#f85149', description: '情绪主升阶段', isDefault: true, createdAt: new Date().toISOString() },
    { id: 'cp-diverge', key: 'diverge', name: '分歧', color: '#a371f7', description: '情绪分歧阶段', isDefault: true, createdAt: new Date().toISOString() },
    { id: 'cp-retreat', key: 'retreat', name: '退潮', color: '#8b949e', description: '情绪退潮阶段', isDefault: true, createdAt: new Date().toISOString() }
  ]
}

function createDefaultData(): AppStorage {
  return {
    journals: [],
    themes: [],
    stocks: [],
    emotions: [],
    reviews: [],
    tradeModes: getDefaultTradeModes(),
    customTradeStyles: getDefaultTradeStyles(),
    customCyclePhases: getDefaultCyclePhases(),
    tradeStyleHistory: [],
    cyclePhaseHistory: [],
    marketCycles: [],
    cycleSummaries: [],
    independentTargets: [],
    independentLabels: getDefaultIndependentLabels(),
    patternTrades: [],
    emotionAnchors: [],
    emotionAnchorSettings: getDefaultEmotionAnchorSettings(),
    emotionClusters: [],
    themeLadders: [],
    settings: getDefaultSettings(),
    appVersion: APP_VERSION,
    lastBackupDate: ''
  }
}

// 获取日期字符串
function getDateStr(daysOffset: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  return d.toISOString().slice(0, 10)
}

// 生成测试数据
export function generateTestData(): AppStorage {
  const emotions: EmotionDaily[] = []
  const themes: Theme[] = []
  const stocks: Stock[] = []

  // 主题材1：人工智能
  const aiThemeId = generateId()
  themes.push({
    id: aiThemeId,
    name: '人工智能',
    sector: '科技',
    level: 'main',
    status: 'climax',
    burstDate: getDateStr(-10),
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  // 分支题材：算力
  themes.push({
    id: generateId(),
    name: '算力',
    sector: '科技',
    level: 'sub',
    status: 'ferment',
    parentId: aiThemeId,
    burstDate: getDateStr(-5),
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  // 分支题材：CPO
  themes.push({
    id: generateId(),
    name: 'CPO',
    sector: '科技',
    level: 'sub',
    status: 'burst',
    parentId: aiThemeId,
    burstDate: getDateStr(-3),
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  // 主题材2：新能源汽车
  const carThemeId = generateId()
  themes.push({
    id: carThemeId,
    name: '新能源汽车',
    sector: '汽车',
    level: 'main',
    status: 'ferment',
    burstDate: getDateStr(-7),
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  // 分支题材：锂电池
  themes.push({
    id: generateId(),
    name: '锂电池',
    sector: '新能源',
    level: 'sub',
    status: 'climax',
    parentId: carThemeId,
    burstDate: getDateStr(-4),
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  // 生成个股数据
  stocks.push({
    id: generateId(),
    code: '300059',
    name: '东方财富',
    themeId: aiThemeId,
    role: 'leader',
    tags: ['turnover'],
    limitUpRecords: [],
    trades: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  stocks.push({
    id: generateId(),
    code: '002594',
    name: '比亚迪',
    themeId: carThemeId,
    role: 'leader',
    tags: ['turnover'],
    limitUpRecords: [],
    trades: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  stocks.push({
    id: generateId(),
    code: '601012',
    name: '隆基绿能',
    themeId: themes[3].id,
    role: 'leader',
    tags: ['turnover'],
    limitUpRecords: [],
    trades: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })

  // 生成空间板个股（关联个股ID）
  function generateSpaceBoardStocks(maxHeight: number): { name: string; height: number; stockId?: string }[] {
    const result = []
    const count = Math.random() > 0.7 ? Math.floor(Math.random() * 2) + 1 : 1
    for (let i = 0; i < count; i++) {
      const stock = stocks[Math.floor(Math.random() * stocks.length)]
      result.push({
        name: stock.name,
        height: maxHeight,
        stockId: stock.id
      })
    }
    return result
  }

  // 生成最近10天的情绪数据
  const today = new Date()
  const phases = ['freeze', 'repair', 'warm', 'climax', 'retreat'] as const

  for (let i = 9; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().slice(0, 10)

    // 随机生成数据
    const shChange = (Math.random() - 0.5) * 4
    const szChange = (Math.random() - 0.5) * 5
    const cybChange = (Math.random() - 0.5) * 6

    const upCount = Math.floor(Math.random() * 2000) + 1000
    const downCount = Math.floor(Math.random() * 2000) + 1000

    const limitUpCount = Math.floor(Math.random() * 80) + 20
    const limitDownCount = Math.floor(Math.random() * 30) + 5

    const board2Count = Math.floor(Math.random() * 30) + 10
    const board3Count = Math.floor(Math.random() * 15) + 5
    const board4Count = Math.floor(Math.random() * 8) + 2
    const board5Count = Math.floor(Math.random() * 5) + 1
    const board6PlusCount = Math.floor(Math.random() * 3)

    const maxBoardHeight = Math.floor(Math.random() * 8) + 3
    const isBreakthrough = Math.random() > 0.8
    const isMedian = !isBreakthrough && Math.random() > 0.7
    const isIcePoint = !isBreakthrough && !isMedian && Math.random() > 0.85
    const isAnnouncement = Math.random() > 0.95
    const isClear = Math.random() > 0.9

    emotions.push({
      id: generateId(),
      date: dateStr,
      // 指数
      shIndex: 3100 + Math.random() * 200,
      shChange,
      szIndex: 9500 + Math.random() * 500,
      szChange,
      cybIndex: 1800 + Math.random() * 200,
      cybChange,
      allAIndex: 4500 + Math.random() * 300,
      allAChange: (Math.random() - 0.5) * 4,
      allAVolume: Math.floor(8000 + Math.random() * 4000),
      // 市场概况
      upCount,
      downCount,
      limitUpCount,
      limitDownCount,
      brokenRate: Math.floor(Math.random() * 30) + 10,
      sealRate: Math.floor(Math.random() * 30) + 60,
      // 接力结构
      board2Count,
      board3Count,
      board4Count,
      board5Count,
      board6PlusCount,
      continuousBoardCount: board2Count + board3Count + board4Count + board5Count + board6PlusCount,
      // 空间板
      maxBoardHeight,
      spaceBoardStocks: generateSpaceBoardStocks(maxBoardHeight),
      prevHighBoard: 7,
      isBreakthrough,
      isMedian,
      isIcePoint,
      isAnnouncement,
      isClear,
      remark: '',
      // 情绪
      phase: phases[Math.floor(Math.random() * 5)],
      leadingThemeId: '',
      note: ''
    })
  }

  return {
    themes,
    journals: [],
    stocks,
    emotions,
    reviews: [],
    tradeModes: getDefaultTradeModes(),
    customTradeStyles: getDefaultTradeStyles(),
    customCyclePhases: getDefaultCyclePhases(),
    tradeStyleHistory: [],
    cyclePhaseHistory: [],
    marketCycles: [],
    cycleSummaries: [],
    independentTargets: [],
    independentLabels: getDefaultIndependentLabels(),
    patternTrades: [],
    emotionAnchors: [],
    emotionAnchorSettings: getDefaultEmotionAnchorSettings(),
    emotionClusters: [],
    themeLadders: [],
    settings: getDefaultSettings(),
    appVersion: APP_VERSION,
    lastBackupDate: ''
  }
}

export function loadData(): AppStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultData()
    const data = JSON.parse(raw) as Partial<AppStorage>
    // 兼容性处理：确保所有字段存在，缺失字段使用默认值
    const defaults = createDefaultData()
    return {
      ...defaults,
      ...data,
      emotions: migrateStairDateTags(data.emotions ?? defaults.emotions),
      independentLabels: mergeIndependentLabelDefaults(data.independentLabels ?? defaults.independentLabels),
      customTradeStyles: data.customTradeStyles ?? defaults.customTradeStyles,
      customCyclePhases: data.customCyclePhases ?? defaults.customCyclePhases,
      marketCycles: data.marketCycles ?? [],
      patternTrades: data.patternTrades ?? [],
      emotionAnchors: data.emotionAnchors ?? [],
      emotionClusters: data.emotionClusters ?? [],
      themeLadders: data.themeLadders ?? [],
      emotionAnchorSettings: {
        ...defaults.emotionAnchorSettings,
        ...(data.emotionAnchorSettings ?? {})
      },
      appVersion: APP_VERSION
    }
  } catch {
    return createDefaultData()
  }
}

function migrateStairDateTags(emotions: EmotionDaily[]): EmotionDaily[] {
  return emotions.map(emotion => {
    const tags = new Set(emotion.stairDateTags || [])
    // 旧版的 isClear 是原始出清记录，迁移时必须保留。
    if (emotion.isClear) tags.add('isClear')
    if (emotion.isLeaderBreak) tags.add('isLeaderBreak')
    return { ...emotion, stairDateTags: [...tags] }
  })
}

function mergeIndependentLabelDefaults(stored: IndependentLabel[]): IndependentLabel[] {
  const defaults = getDefaultIndependentLabels()
  const merged = stored.map(item => {
    const defaultLabel = defaults.find(label => label.category === item.category && label.key === item.key)
    return defaultLabel ? { ...defaultLabel, ...item, isDefault: true } : item
  })
  defaults.forEach(defaultLabel => {
    if (!merged.some(item => item.category === defaultLabel.category && item.key === defaultLabel.key)) {
      merged.push({ ...defaultLabel })
    }
  })
  return merged
}

export function saveData(data: AppStorage): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch (e) {
    console.error('保存数据失败:', e)
    return false
  }
}

// 独立 localStorage key 的前缀和精确 key（用于导出/导入/清理）
const EXTRA_KEY_PREFIXES = ['stairChartTags_', 'stairChartHeightCalc_', 'stairChartTitle_', 'stairChartCluster_', 'stairChartDateNotes_']
const EXTRA_EXACT_KEYS = ['feeSettings', 'dashboardModuleOrder', 'emotionClusterLegacyMigrated']

// 收集所有独立 localStorage 项
function collectExtras(): Record<string, string> {
  const extras: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key) continue
    if (EXTRA_KEY_PREFIXES.some(p => key.startsWith(p)) || EXTRA_EXACT_KEYS.includes(key)) {
      const val = localStorage.getItem(key)
      if (val !== null) extras[key] = val
    }
  }
  return extras
}

export function exportData(): void {
  const data = loadData()
  const extras = collectExtras()
  const exportPayload = { ...data, _extras: extras }
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `trading-canvas-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)

  // 更新最后备份时间
  data.lastBackupDate = new Date().toISOString()
  saveData(data)
}

// 自动备份（如果开启了自动备份且到达间隔）
export function autoBackupIfNeeded(): void {
  const data = loadData()
  const settings = data.settings

  if (!settings.autoBackup) return

  const now = new Date()
  const lastBackup = settings.lastAutoBackup ? new Date(settings.lastAutoBackup) : new Date(0)
  const intervalMs = settings.autoBackupInterval * 60 * 1000

  if (now.getTime() - lastBackup.getTime() >= intervalMs) {
    const extras = collectExtras()
    const exportPayload = { ...data, _extras: extras }
    // 执行自动备份
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `trading-canvas-auto-${now.toISOString().slice(0, 16).replace('T', '_')}.json`
    a.click()
    URL.revokeObjectURL(url)

    // 更新最后自动备份时间
    data.settings.lastAutoBackup = now.toISOString()
    data.lastBackupDate = now.toISOString()
    saveData(data)
  }
}

// 更新设置
export function updateSettings(updates: Partial<AppSettings>): void {
  const data = loadData()
  data.settings = { ...data.settings, ...updates }
  saveData(data)
}

export function importData(file: File): Promise<AppStorage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const raw = JSON.parse(e.target?.result as string)
        const data = raw as AppStorage & { _extras?: Record<string, string> }
        if (!data.themes || !data.stocks) {
          reject(new Error('数据格式不正确'))
          return
        }
        const merged = {
          ...createDefaultData(),
          ...data,
          emotions: migrateStairDateTags(data.emotions || []),
          independentLabels: mergeIndependentLabelDefaults(data.independentLabels || []),
          appVersion: APP_VERSION
        }
        saveData(merged)
        // 恢复独立 localStorage 项（天梯图标签/高度、手续费、看板排序等）
        if (data._extras && typeof data._extras === 'object') {
          for (const [k, v] of Object.entries(data._extras)) {
            if (typeof v === 'string') {
              localStorage.setItem(k, v)
            }
          }
        }
        resolve(merged)
      } catch {
        reject(new Error('解析文件失败'))
      }
    }
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsText(file)
  })
}

export function clearData(): void {
  localStorage.removeItem(STORAGE_KEY)
  // 同时清理独立存储的 localStorage 项
  const keysToRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key) continue
    if (EXTRA_KEY_PREFIXES.some(p => key.startsWith(p)) || EXTRA_EXACT_KEYS.includes(key)) {
      keysToRemove.push(key)
    }
  }
  keysToRemove.forEach(k => localStorage.removeItem(k))
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
