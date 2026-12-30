<template>
  <section class="journal-panel">
    <header><strong>复盘记录</strong><small>点击上方天梯日期查看对应记录</small></header>
    <nav><button v-for="item in kinds" :key="item.key" :class="{ active: kind === item.key }" @click="kind = item.key">{{ item.label }}</button><input type="date" v-model="selectedDate" aria-label="复盘记录日期" /></nav>
    <template v-if="selectedDate">
      <select v-if="kind === 'cycle' && matchingCycles.length" v-model="cycleId" aria-label="选择关联大周期"><option v-for="cycle in matchingCycles" :key="cycle.id" :value="cycle.id">{{ cycle.name }} · {{ cycle.startDate }} 至 {{ cycle.endDate || '进行中' }}</option></select>
      <template v-if="period">
        <h4>{{ kindLabel }} · {{ period.label }}</h4>
        <p class="journal-summary">{{ period.start }} 至 {{ period.end || '进行中' }} · 已录入 {{ periodEmotions.length }} 个交易日<span v-if="periodEmotions.length"> · 最高 {{ Math.max(...periodEmotions.map(e => e.maxBoardHeight || 0)) }} 板 · 单日跌停最多 {{ Math.max(...periodEmotions.map(e => e.limitDownCount || 0)) }} 家</span></p>
        <textarea :value="content" :readonly="readOnly" :placeholder="readOnly ? '暂无记录' : '记录行情事实、阶段判断、核心标的、验证结果与后续观察……'" :aria-label="`${kindLabel}内容`" @input="save(($event.target as HTMLTextAreaElement).value)"></textarea>
        <footer>{{ saveError ? '保存失败，请重试或先复制内容备份' : entry ? '已自动保存' : '暂无记录' }}<span v-if="entry"> · {{ entry.updatedAt.slice(0, 19).replace('T', ' ') }} UTC</span><button v-if="entry && !readOnly" @click="remove">删除本篇</button></footer>
      </template>
      <p v-else>该日期没有关联的大周期。可选择有周期记录的日期查看。</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { EmotionDaily, JournalKind } from '@/types'
import { useMarketCycleStore } from '@/stores/marketCycle'
import { generateId, loadData, saveData } from '@/composables/useStorage'
import { journalPeriod } from '@/composables/useJournalPeriod'

const props = defineProps<{ emotions: EmotionDaily[]; allEmotions: EmotionDaily[]; readOnly?: boolean }>()
const emit = defineEmits<{ 'date-change': [date: string]; 'kind-change': [kind: JournalKind] }>()
const kinds: { key: JournalKind; label: string }[] = [{ key: 'day', label: '日记' }, { key: 'week', label: '周记' }, { key: 'month', label: '月记' }, { key: 'quarter', label: '季度记' }, { key: 'year', label: '年记' }, { key: 'cycle', label: '周期记录' }]
const cycleStore = useMarketCycleStore()
const journals = ref(loadData().journals || [])
const dates = computed(() => props.emotions.map(e => e.date))
const selectedDate = ref('')
const cycleId = ref('')
const kind = ref<JournalKind>('day')
const saveError = ref(false)
watch(dates, value => { if (!selectedDate.value && value.length) selectedDate.value = value[value.length - 1] }, { immediate: true })
watch(selectedDate, date => { emit('date-change', date); saveError.value = false })
watch(kind, value => emit('kind-change', value))
const matchingCycles = computed(() => cycleStore.sortedCycles.filter(c => c.startDate <= selectedDate.value && (!c.endDate || c.endDate >= selectedDate.value)))
watch(matchingCycles, cycles => { if (!cycles.some(c => c.id === cycleId.value)) cycleId.value = cycles[0]?.id || '' }, { immediate: true })
function cyclePeriod(id: string) {
  const c = cycleStore.cycles.find(c => c.id === id)
  return c ? { key: c.id, start: c.startDate, end: c.endDate || '', label: c.name } : null
}
const period = computed(() => !selectedDate.value ? null : kind.value === 'cycle' ? cyclePeriod(cycleId.value) : journalPeriod(kind.value, selectedDate.value))
const kindLabel = computed(() => kinds.find(item => item.key === kind.value)?.label)
const entry = computed(() => journals.value.find(j => j.kind === kind.value && j.periodKey === period.value?.key))
const content = computed(() => entry.value?.content || '')
const periodEmotions = computed(() => props.allEmotions.filter(e => period.value && e.date >= period.value.start && (!period.value.end || e.date <= period.value.end)))
function select(date: string, type: JournalKind) { selectedDate.value = date; kind.value = type; saveError.value = false }
function save(value: string) {
  if (props.readOnly || !period.value) return
  const now = new Date().toISOString()
  if (entry.value) Object.assign(entry.value, { content: value, updatedAt: now })
  else journals.value.push({ id: generateId(), kind: kind.value, periodKey: period.value.key, content: value, updatedAt: now })
  persist()
}
function persist() { const data = loadData(); data.journals = journals.value; saveError.value = !saveData(data) }
function remove() {
  if (props.readOnly || !entry.value || !window.confirm('确定删除这篇记录吗？')) return
  journals.value = journals.value.filter(j => j.id !== entry.value?.id)
  persist()
}
defineExpose({ select })
</script>

<style scoped>
.journal-panel { margin: 18px 0; border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: var(--bg-secondary); }
header, nav, footer { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px; }
header small, footer, .journal-summary { color: var(--text-secondary); font-size: 12px; }
header button { margin-left: auto; }
button { border: 1px solid var(--border-color); border-radius: 4px; background: var(--bg-tertiary); color: var(--text-primary); padding: 5px 9px; cursor: pointer; }
button.active { color: var(--color-blue); border-color: var(--color-blue); }
h4, .journal-summary { margin: 8px 12px; }
textarea { display: block; width: calc(100% - 24px); min-height: 170px; margin: 12px; resize: vertical; line-height: 1.8; }
select { margin: 0 12px; max-width: calc(100% - 24px); }
footer button { margin-left: auto; }
</style>
