<template>
  <div class="stair-chart">
    <div class="chart-header">
      <div class="title-wrapper">
        <input
          v-if="editingTitle"
          v-model="customTitle"
          class="title-input"
          @blur="saveTitle"
          @keyup.enter="saveTitle"
          @keyup.esc="cancelEditTitle"
          ref="titleInputRef"
        />
        <span v-else class="chart-title" :class="{ clickable: !readOnly }" @click="!readOnly && startEditTitle()" :title="readOnly ? '' : '点击修改名称'">
          {{ displayTitle }}
          <span v-if="!readOnly" class="edit-icon">✎</span>
        </span>
      </div>
      <div class="chart-legend">
        <span class="legend-item"><span class="dot breakthrough"></span>突破</span>
        <span class="legend-item"><span class="dot median"></span>中位</span>
        <span class="legend-item"><span class="dot ice"></span>冰点</span>
        <span class="legend-item"><span class="dot announcement"></span>公告</span>
        <span v-for="def in stairDateTagDefs" :key="def.key" class="legend-item">
          <span class="date-legend-badge" :style="{ background: def.color }">{{ def.badge || def.name.slice(0, 1) }}</span>{{ def.name }}
        </span>
      </div>
    </div>
    <!-- 显示范围控制 -->
    <div class="stair-range-controls">
      <span class="stair-range-label">显示范围：</span>
      <button
        v-for="r in timeRanges"
        :key="r.value"
        class="stair-range-btn"
        :class="{ active: stairRange === r.value }"
        @click="stairRange = r.value"
      >{{ r.label }}</button>
      <div class="stair-custom-range">
        <input
          type="number"
          v-model.number="customStairRange"
          min="1"
          max="365"
          class="stair-range-input"
          placeholder="天数"
        />
        <button class="stair-range-btn" @click="applyCustomStairRange">确定</button>
      </div>
    </div>
    <div class="chart-body" v-if="displayEmotions.length > 0">
      <!-- 高度标签 -->
      <div class="height-labels">
        <div class="market-overview-label up">上涨</div>
        <div class="market-overview-label limit-up">涨停</div>
        <div class="market-overview-label limit-down">跌停</div>
        <div class="market-overview-label board-count" title="连板家数">连板</div>
        <div class="market-overview-label promotion-rate" title="连板晋级率">晋级率</div>
        <div class="market-overview-label seal-rate" title="封板率">封板率</div>
        <div class="market-overview-label target-stocks" title="目标标的">目标</div>
        <div class="market-overview-label anchor-opening" title="情绪锚定开盘判断">锚定开盘</div>
        <div class="market-overview-label anchor-closing" title="情绪锚定尾盘核对结果">锚定尾盘</div>
        <div class="height-axis-spacer"></div>
        <div v-if="chartId === 'stairChart1'" class="journal-week-label">周记</div>
        <div v-for="(row, index) in dateNoteRows" :key="row.id" class="date-note-label">
          <span>备注{{ dateNoteRows.length > 1 ? index + 1 : '' }}</span>
          <button v-if="!readOnly" class="height-btn" @click="addDateNoteRow" title="增加备注行" aria-label="增加备注行">+</button>
          <button v-if="!readOnly" class="height-btn date-note-delete" @click="removeDateNoteRow(row.id)" :title="`删除备注${index + 1}整行（所有日期）`" :aria-label="`删除备注${index + 1}`">−</button>
        </div>
        <div v-for="h in heightRange" :key="h" class="height-label" :class="{ 'row-highlight': hoveredHeight === h }">{{ h }}板</div>
        <div class="height-adjust">
          <button class="height-btn" @click="addHeightLevel" title="增加板高">+</button>
          <button class="height-btn" @click="removeHeightLevel" title="减少板高">−</button>
        </div>
      </div>
      <!-- 表格主体 -->
      <div class="table-container">
        <!-- 表格（含高度输入行，同步滚动） -->
        <div class="table-wrapper">
          <div class="table-scroll" ref="scrollContainerRef" @scroll="onScroll">
            <!-- 涨跌概况（与日期列和天梯表同步滚动） -->
            <div class="market-overview-table" :style="{ width: displayEmotions.length * cellWidth + 'px' }">
              <div class="market-overview-row up">
                <div v-for="e in displayEmotions" :key="`up-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ e.upCount || 0 }}</div>
              </div>
              <div class="market-overview-row limit-up">
                <div v-for="e in displayEmotions" :key="`limit-up-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ e.limitUpCount || 0 }}</div>
              </div>
              <div class="market-overview-row limit-down">
                <div v-for="e in displayEmotions" :key="`limit-down-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ e.limitDownCount || 0 }}</div>
              </div>
              <div class="market-overview-row board-count">
                <div v-for="e in displayEmotions" :key="`board-count-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ e.continuousBoardCount || 0 }}</div>
              </div>
              <div class="market-overview-row promotion-rate">
                <div v-for="e in displayEmotions" :key="`promotion-rate-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ formatPercent(promotionRates[e.date] || 0) }}</div>
              </div>
              <div class="market-overview-row seal-rate">
                <div v-for="e in displayEmotions" :key="`seal-rate-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ formatPercent(e.sealRate || 0) }}</div>
              </div>
              <div class="market-overview-row target-stocks">
                <div v-for="e in displayEmotions" :key="`target-stocks-${e.id}`" class="market-overview-cell" :style="{ width: cellWidth + 'px' }">{{ reviewStore.getReviewByDate(e.date)?.targetStocks || 0 }}</div>
              </div>
              <div class="market-overview-row anchor-opening">
                <div
                  v-for="e in displayEmotions"
                  :key="`anchor-opening-${e.id}`"
                  class="market-overview-cell"
                  :style="{ width: cellWidth + 'px' }"
                  :title="getAnchorResultTitle(e.date)"
                >
                  <span v-if="getAnchorResult(e.date)" class="anchor-result-badge" :class="getAnchorResultClass(e.date)">
                    {{ getAnchorResult(e.date)?.label }}
                  </span>
                  <span v-else class="anchor-result-empty">—</span>
                </div>
              </div>
              <div class="market-overview-row anchor-closing">
                <div
                  v-for="e in displayEmotions"
                  :key="`anchor-closing-${e.id}`"
                  class="market-overview-cell"
                  :style="{ width: cellWidth + 'px' }"
                  :title="getAnchorResultTitle(e.date)"
                >
                  <span v-if="getAnchorClosingResult(e.date)" class="anchor-result-badge closing" :class="getAnchorClosingResultClass(e.date)">
                    {{ getAnchorClosingResult(e.date)?.label }}
                  </span>
                  <span v-else class="anchor-result-empty">—</span>
                </div>
              </div>
            </div>
            <!-- 高度计算输入行（与表格同步滚动） -->
            <div class="height-input-bar" :style="{ width: displayEmotions.length * cellWidth + 'px' }">
              <input
                v-for="e in displayEmotions"
                :key="e.id"
                type="text"
                :value="getHeightCalc(e)"
                :disabled="readOnly"
                @change="(ev) => updateHeightCalc(e, (ev.target as HTMLInputElement).value)"
                @mousedown.stop
                draggable="false"
                class="height-input"
                :style="{ width: cellWidth + 'px' }"
                :placeholder="String(e.maxBoardHeight)"
                title="高度计算结果（如4进5，不影响表格）"
              />
            </div>
            <table class="stair-table" :style="{ '--cell-width': cellWidth + 'px', width: displayEmotions.length * cellWidth + 'px' }">
              <thead>
                <tr>
                  <th
                    v-for="e in displayEmotions"
                    :key="e.id"
                    class="date-header"
                  :class="{ 'has-date-tag': getActiveDateTagDefs(e).length > 0, 'journal-selected-date': chartId === 'stairChart1' && selectedJournalDate === e.date }"
                  :tabindex="chartId === 'stairChart1' ? 0 : undefined"
                  @click="chartId === 'stairChart1' ? openJournalDate(e.date) : !readOnly && handleDateClick(e)"
                  @keydown.enter.prevent="chartId === 'stairChart1' && openJournalDate(e.date)"
                  @keydown.space.prevent="chartId === 'stairChart1' && openJournalDate(e.date)"
                  :title="chartId === 'stairChart1' ? '点击在下方查看当天日记' : readOnly ? '' : '点击设置日期节点标签'"
                >
                    {{ formatDateWithWeekday(e.date, true) }}
                    <button v-if="chartId === 'stairChart1' && !readOnly" class="journal-date-open" :title="`设置${e.date}日期标签`" :aria-label="`设置${e.date}日期标签`" @keydown.stop @click.stop="handleDateClick(e)">✎</button>
                    <span class="date-badges">
                      <span
                        v-for="def in getActiveDateTagDefs(e)"
                        :key="def.key"
                        class="date-tag-badge"
                        :style="{ background: def.color }"
                      >{{ def.badge || def.name.slice(0, 1) }}</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody v-if="chartId === 'stairChart1'" class="journal-week-body">
                <tr>
                  <td v-for="week in journalWeeks" :key="week.key" :colspan="week.count" class="journal-week-cell">
                    <button
                      class="journal-week-bar"
                      :class="{ active: selectedJournalKind === 'week' && selectedJournalWeek === week.key }"
                      :title="`查看周记：${week.start} 至 ${week.end}`"
                      @click="openJournalDate(week.date, 'week')"
                    >周记 · {{ week.start.slice(5) }} — {{ week.end.slice(5) }}</button>
                  </td>
                </tr>
              </tbody>
              <tbody class="date-notes-body">
                <tr v-for="(row, index) in dateNoteRows" :key="row.id">
                  <td
                    v-for="e in displayEmotions"
                    :key="e.date"
                    class="date-note-cell"
                    :style="getDateNoteStyle(row, e.date)"
                    @contextmenu="openDateNoteColor($event, row, e.date)"
                  >
                    <textarea
                      :value="row.notes[e.date] || ''"
                      :readonly="readOnly"
                      :placeholder="readOnly ? '' : '填写备注'"
                      :aria-label="`${e.date} 备注${index + 1}`"
                      :title="row.notes[e.date] || ''"
                      @input="updateDateNote(row, e.date, ($event.target as HTMLTextAreaElement).value)"
                      @mousedown.stop
                      @click.stop
                    ></textarea>
                  </td>
                </tr>
              </tbody>
              <tbody>
                <tr
                  v-for="h in heightRange"
                  :key="h"
                  :class="{ 'row-highlight': hoveredHeight === h }"
                  @mouseenter="hoveredHeight = h"
                  @mouseleave="hoveredHeight = null"
                >
                  <td
                    v-for="(e, idx) in displayEmotions"
                    :key="e.id"
                    class="cell"
                    :class="[getCellClass(e, h, idx), { 'is-editable': !readOnly, 'has-stock-decoration': !!getStockDecoration(e, h) }]"
                    :style="getStockCellStyle(e, h)"
                    :title="getStockCellTitle(e, h)"
                    @click="!readOnly && handleCellClick(e, h)"
                    @contextmenu.prevent.stop="!readOnly && openStockDecorMenu($event, e, h)"
                  >
                    <template v-if="hasStockAtHeight(e, h)">
                      <div class="cell-content">
                        <span
                          class="stock-name"
                          :class="{ clickable: !readOnly }"
                          @click.stop="!readOnly && handleCellClick(e, h)"
                          :title="readOnly ? '' : '点击编辑'"
                        >
                          {{ getStockAtHeight(e, h)?.name }}
                        </span>
                        <div class="badge-row">
                          <span
                            v-for="tag in getActiveTagDefs(e, h)"
                            :key="tag.key"
                            class="dynamic-badge"
                            :style="{ background: tag.color }"
                          >{{ tag.badge || tag.name.slice(0, 1) }}</span>
                        </div>
                      </div>
                      <i v-if="getStockDecoration(e, h)?.note" class="stock-note-mark">注</i>
                      <span v-if="!readOnly" class="edit-hint" @click.stop="handleCellClick(e, h)">✎</span>
                    </template>
                    <template v-else-if="h === e.maxBoardHeight">
                      <div class="cell-content">
                        <span
                          class="stock-name"
                          :class="{ clickable: !readOnly }"
                          @click.stop="!readOnly && handleCellClick(e, h)"
                          :title="readOnly ? '' : '点击编辑'"
                        >
                          {{ getFirstStock(e)?.name || '-' }}
                        </span>
                        <div class="badge-row">
                          <span
                            v-for="tag in getActiveTagDefs(e, h)"
                            :key="tag.key"
                            class="dynamic-badge"
                            :style="{ background: tag.color }"
                          >{{ tag.badge || tag.name.slice(0, 1) }}</span>
                        </div>
                      </div>
                      <i v-if="getStockDecoration(e, h)?.note" class="stock-note-mark">注</i>
                      <span v-if="!readOnly" class="edit-hint" @click.stop="handleCellClick(e, h)">✎</span>
                    </template>
                    <template v-else-if="h <= e.maxBoardHeight">
                      <span class="fill-dot" @click.stop="!readOnly && handleCellClick(e, h)"></span>
                    </template>
                    <template v-else-if="!readOnly">
                      <span
                        class="add-hint"
                        :class="{ visible: h === e.maxBoardHeight + 1 }"
                        @click.stop="handleCellClick(e, h)"
                      >+</span>
                    </template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <!-- 拖拽滚动条 -->
        <div
          class="custom-scrollbar"
          :class="{ 'is-disabled': !showScrollbar }"
          ref="scrollbarRef"
          @mousedown="onScrollbarMouseDown"
        >
          <div
            class="scrollbar-thumb"
            :style="{ width: thumbWidth + '%', left: thumbLeft + '%' }"
          ></div>
        </div>
      </div>
    </div>
    <div v-else class="empty-hint">暂无数据</div>

    <JournalPanel
      v-if="chartId === 'stairChart1' && displayEmotions.length > 0"
      ref="journalPanelRef"
      :emotions="displayEmotions"
      :all-emotions="props.emotions"
      :read-only="readOnly"
      @date-change="selectedJournalDate = $event"
      @kind-change="selectedJournalKind = $event"
    />

    <!-- 抱团标的：日期列与上方天梯图保持同步 -->
    <section v-if="displayEmotions.length > 0" class="cluster-section">
      <div class="cluster-header">
        <div class="cluster-heading">
          <strong>抱团标的</strong>
          <small>逐日记录走势与涨跌幅</small>
          <router-link to="/emotion-cluster" class="cluster-module-link">进入情绪抱团 →</router-link>
        </div>
        <form v-if="!readOnly" class="cluster-add-form" @submit.prevent="addClusterTarget">
          <input v-model.trim="newClusterTargetName" type="text" placeholder="输入标的名称" maxlength="30" />
          <button type="submit" class="btn-primary">+ 添加标的</button>
        </form>
      </div>

      <div v-if="clusterTargets.length > 0" class="cluster-matrix">
        <div class="cluster-target-column">
          <div class="cluster-corner">标的 / 日期</div>
          <div v-for="(target, targetIndex) in clusterTargets" :key="target.id" class="cluster-target-name" :title="target.name">
            <span>{{ target.name }}</span>
            <div v-if="!readOnly" class="cluster-target-controls">
              <button
                type="button"
                title="上移"
                :disabled="targetIndex === 0"
                @click="moveClusterTarget(target, 'up')"
              >↑</button>
              <button
                type="button"
                title="下移"
                :disabled="targetIndex === clusterTargets.length - 1"
                @click="moveClusterTarget(target, 'down')"
              >↓</button>
              <button
                type="button"
                class="cluster-archive-button"
                title="保存到历史"
                @click="archiveClusterTarget(target)"
              >存</button>
              <button
                type="button"
                class="cluster-delete-button"
                title="删除标的"
                @click="removeClusterTarget(target)"
              >×</button>
            </div>
          </div>
        </div>

        <div ref="clusterScrollRef" class="cluster-scroll" @scroll="onClusterScroll">
          <div class="cluster-grid" :style="{ width: displayEmotions.length * cellWidth + 'px' }">
            <div class="cluster-date-row">
              <div
                v-for="e in displayEmotions"
                :key="`cluster-date-${e.id}`"
                class="cluster-date-cell"
                :style="{ width: cellWidth + 'px' }"
              >{{ formatDateWithWeekday(e.date, true) }}</div>
            </div>
            <div v-for="target in clusterTargets" :key="target.id" class="cluster-target-row">
              <button
                v-for="e in displayEmotions"
                :key="`${target.id}-${e.date}`"
                type="button"
                class="cluster-cell"
                :class="getClusterCellClass(target, e.date)"
                :style="{ width: cellWidth + 'px' }"
                :disabled="readOnly"
                :title="getClusterCellTitle(target, e.date)"
                @click="openClusterEntry(target, e.date)"
              >
                <template v-if="target.entries[e.date]">
                  <span class="cluster-trend">{{ target.entries[e.date].trend || '—' }}</span>
                  <b v-if="target.entries[e.date].changePercent !== null" class="cluster-change">
                    {{ formatChangePercent(target.entries[e.date].changePercent) }}
                  </b>
                </template>
                <span v-else class="cluster-empty-cell">{{ readOnly ? '—' : '+' }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="cluster-empty">
        {{ readOnly ? '暂无抱团标的记录' : '添加标的后，可按日期填写走势和涨跌幅。' }}
      </div>
    </section>

    <!-- 题材梯队热力概览：与天梯图和抱团标的共用日期轴 -->
    <section v-if="displayEmotions.length > 0" class="theme-ladder-section">
      <div class="theme-ladder-header">
        <div class="theme-ladder-heading">
          <strong>题材梯队记录</strong>
          <small>{{ themeCompareMode ? '点击日期或卡片选择需要同时展示的交易日' : '按日期自由记录题材、梯队和核心标的' }}</small>
        </div>
        <div class="theme-compare-actions">
          <template v-if="themeCompareMode">
            <span>已选 {{ selectedThemeCompareDates.length }} 天</span>
            <button type="button" class="btn-secondary" @click="clearThemeCompareDates">清空选择</button>
          </template>
          <button type="button" :class="themeCompareMode ? 'btn-primary' : 'btn-secondary'" @click="toggleThemeCompareMode">
            {{ themeCompareMode ? '退出展示' : '多天题材展示' }}
          </button>
        </div>
      </div>

      <div class="theme-ladder-matrix">
        <div ref="themeScrollRef" class="theme-ladder-scroll" @scroll="onThemeScroll">
          <div class="theme-ladder-grid" :style="{ width: displayEmotions.length * cellWidth + 'px' }">
            <div class="theme-ladder-date-row">
              <button
                v-for="e in displayEmotions"
                :key="`theme-date-${e.id}`"
                type="button"
                class="theme-ladder-date"
                :class="{ selectable: themeCompareMode, selected: themeCompareDates.includes(e.date) }"
                :style="{ width: cellWidth + 'px' }"
                :disabled="!themeCompareMode"
                @click="toggleThemeCompareDate(e.date)"
              >
                {{ formatDateWithWeekday(e.date, true) }}
              </button>
            </div>
            <div class="theme-ladder-card-row">
              <div v-for="e in displayEmotions" :key="`theme-day-${e.id}`" class="theme-day-column" :style="{ width: cellWidth + 'px' }">
                <button
                  :key="`theme-card-${e.date}`"
                  type="button"
                  class="theme-topic-card"
                  :class="{
                    empty: !hasThemeDailyRecord(e.date),
                    active: !themeCompareMode && editingThemeCell?.date === e.date,
                    'compare-selected': themeCompareMode && themeCompareDates.includes(e.date)
                  }"
                  :title="themeCompareMode ? '选择或取消此日期' : (getThemeDailyContent(e.date) || getThemeDailyNote(e.date) || '点击记录当天全部题材梯队')"
                  @click="handleThemeCardClick(e.date)"
                >
                  <span class="theme-card-topic-name">当日题材梯队</span>
                  <span class="theme-card-content">{{ getThemeDailyContent(e.date) || (readOnly ? '—' : '+ 点击记录') }}</span>
                  <span v-if="getThemeDailyNote(e.date)" class="theme-card-note">备注：{{ getThemeDailyNote(e.date) }}</span>
                  <span v-if="themeCompareMode" class="theme-compare-check">{{ themeCompareDates.includes(e.date) ? '✓' : '+' }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="themeCompareMode" class="theme-compare-panel">
        <div v-if="!selectedThemeCompareDates.length" class="theme-compare-empty">
          请在上方点选需要同时展示的日期
        </div>
        <section v-for="date in selectedThemeCompareDates" v-else :key="`compare-${date}`" class="theme-compare-day">
          <div class="theme-compare-day-header">
            <strong>{{ formatDateWithWeekday(date) }}</strong>
            <span>{{ getThemeContentBlocks(getThemeDailyContent(date)).length }} 个题材</span>
            <span>涨停合计 {{ getThemeDailyLimitUpTotal(date) || '—' }}</span>
            <button type="button" title="移出对比" @click="toggleThemeCompareDate(date)">×</button>
          </div>
          <div v-if="getThemeContentBlocks(getThemeDailyContent(date)).length" class="theme-horizontal-list theme-compare-list">
            <article
              v-for="(block, index) in getThemeContentBlocks(getThemeDailyContent(date))"
              :key="`${date}-${index}`"
              class="theme-horizontal-item"
            >
              <div class="theme-horizontal-title">
                <strong>{{ block.title }}</strong>
                <span class="theme-limit-count">涨停 {{ block.totalCount || '—' }}</span>
              </div>
              <p>{{ block.body }}</p>
            </article>
          </div>
          <div v-else class="theme-compare-no-data">当天暂无题材梯队记录</div>
          <div v-if="getThemeDailyNote(date)" class="theme-daily-note compact">
            <strong>当日备注</strong>
            <p>{{ getThemeDailyNote(date) }}</p>
          </div>
        </section>
      </div>

      <div v-if="editingThemeCell" ref="themeExpandedRef" class="theme-expanded-card">
        <div class="theme-expanded-header">
          <div>
            <strong>{{ editingThemeCell.date }} · 当日题材梯队</strong>
            <small>{{ readOnly ? '横向放大查看' : themeEditing ? '正在编辑当天全部内容' : '各题材横向展示' }}</small>
          </div>
          <button type="button" class="btn-close" title="收起" @click="closeThemeEntry">×</button>
        </div>
        <div class="theme-expanded-body">
          <div v-if="themeEditing" class="theme-editor-list">
            <article v-for="(block, index) in themeEditBlocks" :key="block.id" class="theme-editor-item">
              <div class="theme-editor-item-header">
                <input v-model="block.title" type="text" maxlength="30" placeholder="题材名称" />
                <span class="theme-limit-count">涨停 {{ getThemeLimitUpCount(block.body) || '—' }}</span>
                <button type="button" title="删除此题材" @click="removeThemeEditBlock(index)">×</button>
              </div>
              <textarea
                v-model="block.body"
                rows="8"
                placeholder="梯队：4-2-1&#10;个数：1-6-2&#10;大业股份（4），泰尔股份、日海智能（2）"
              ></textarea>
            </article>
            <button type="button" class="theme-add-card" @click="addThemeEditBlock">＋ 添加题材</button>
          </div>
          <div v-else-if="getThemeContentBlocks(themeEntryForm.content).length" class="theme-horizontal-list">
            <article
              v-for="(block, index) in getThemeContentBlocks(themeEntryForm.content)"
              :key="`${editingThemeCell.date}-${index}`"
              class="theme-horizontal-item"
            >
              <div class="theme-horizontal-title">
                <strong>{{ block.title }}</strong>
                <span class="theme-limit-count">涨停 {{ block.totalCount || '—' }}</span>
              </div>
              <p>{{ block.body }}</p>
            </article>
          </div>
          <div v-else class="theme-horizontal-empty">当天暂无题材梯队记录</div>
          <div v-if="themeEditing" class="theme-daily-note-editor">
            <div class="theme-daily-note-heading">
              <label for="theme-daily-note">当日备注</label>
              <small>{{ themeNoteSaveText }} · 拖动右下角调整大小</small>
            </div>
            <textarea
              id="theme-daily-note"
              v-model="themeNote"
              rows="3"
              placeholder="记录当天题材强弱、轮动节奏、观察重点等"
              @input="queueThemeNoteAutoSave"
            ></textarea>
          </div>
          <div v-else-if="themeNote" class="theme-daily-note">
            <strong>当日备注</strong>
            <p>{{ themeNote }}</p>
          </div>
        </div>
        <div class="theme-expanded-footer">
          <template v-if="!readOnly && themeEditing">
            <button class="btn-danger" @click="clearThemeEntry">清空当天</button>
            <button class="btn-secondary" @click="cancelThemeEdit">取消编辑</button>
            <button class="btn-primary" @click="saveThemeEntry">保存梯队</button>
          </template>
          <template v-else-if="!readOnly">
            <button class="btn-secondary" @click="closeThemeEntry">收起</button>
            <button class="btn-primary" @click="startThemeEdit">编辑内容</button>
          </template>
          <button v-else class="btn-secondary" @click="closeThemeEntry">收起</button>
        </div>
      </div>
    </section>

    <!-- 题材涨停天梯图：根据每日题材记录中的涨停总数自动生成 -->
    <section v-if="displayEmotions.length > 0" class="theme-count-ladder-section">
      <div class="theme-count-ladder-header">
        <div>
          <strong>题材涨停天梯图</strong>
          <small>按题材涨停家数排列，日期与连板天梯图保持一致</small>
        </div>
      </div>

      <div v-if="themeCountHasData" class="theme-count-ladder-matrix">
        <div class="theme-count-guide" aria-hidden="true">
          <strong>题材排行</strong>
          <span>按涨停家数</span>
          <small>由强到弱 ↓</small>
        </div>
        <div ref="themeCountScrollRef" class="theme-count-ladder-scroll" @scroll="onThemeCountScroll">
          <div class="theme-count-ladder-grid" :style="{ width: displayEmotions.length * cellWidth + 'px' }">
            <div class="theme-count-date-row">
              <div
                v-for="e in displayEmotions"
                :key="`theme-count-date-${e.id}`"
                class="theme-count-date"
                :class="{ 'has-date-tag': getActiveDateTagDefs(e).length > 0 }"
                :style="{ width: cellWidth + 'px' }"
                :title="readOnly ? '' : '点击标注龙头断板或中位出清'"
                @click="!readOnly && handleDateClick(e)"
              >
                <span class="theme-count-date-label">{{ formatDateWithWeekday(e.date, true) }}</span>
                <span class="theme-count-date-badges">
                  <span
                    v-for="def in getActiveDateTagDefs(e)"
                    :key="def.key"
                    class="date-tag-badge"
                    :style="{ background: def.color }"
                  >{{ def.badge || def.name.slice(0, 1) }}</span>
                </span>
              </div>
            </div>
            <div class="theme-count-days-row">
              <div
                v-for="e in displayEmotions"
                :key="`theme-count-day-${e.id}`"
                class="theme-count-day"
                :style="{ width: cellWidth + 'px' }"
              >
                <button
                  v-for="(block, blockIndex) in themeCountBlocksByDate[e.date]"
                  :key="`${e.date}-${block.title}`"
                  type="button"
                  class="theme-count-card"
                  :class="{ 'has-custom-color': !!getThemeCardColor(e.date, block.title) }"
                  :style="getThemeCardStyle(e.date, block.title)"
                  :title="`${block.title} · 涨停${block.totalCount}家\n${block.body}`"
                  @click="openThemeEntry(e.date)"
                  @contextmenu.prevent.stop="openThemeColorMenu($event, e.date, block.title)"
                >
                  <span class="theme-count-card-main">
                    <span class="theme-count-rank">{{ blockIndex + 1 }}</span>
                    <span class="theme-count-name">{{ block.title }}</span>
                  </span>
                  <b>涨停 {{ block.totalCount }} 家</b>
                </button>
                <span v-if="!themeCountBlocksByDate[e.date]?.length" class="theme-count-day-empty">—</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="theme-count-ladder-empty">题材梯队记录中暂无可计算的涨停家数</div>
    </section>

    <div
      v-if="dateNoteColorMenu"
      class="theme-color-menu date-note-color-menu"
      :style="{ left: dateNoteColorMenu.x + 'px', top: dateNoteColorMenu.y + 'px' }"
      @contextmenu.prevent
    >
      <div class="theme-color-menu-title"><span>{{ dateNoteColorMenu.date }} · 备注背景</span></div>
      <div class="theme-color-presets">
        <button
          v-for="color in stockDecorPresets"
          :key="color"
          type="button"
          :class="{ active: getDateNoteColor(dateNoteColorMenu.row, dateNoteColorMenu.date) === color }"
          :style="{ backgroundColor: color }"
          :aria-label="`设置备注背景 ${color}`"
          @click="setDateNoteColor(color)"
        />
      </div>
      <label class="theme-color-custom">
        <span>自定义颜色</span>
        <input type="color" :value="getDateNoteColor(dateNoteColorMenu.row, dateNoteColorMenu.date) || '#161b22'" @change="setDateNoteColor(($event.target as HTMLInputElement).value)">
      </label>
      <button type="button" class="theme-color-reset" @click="setDateNoteColor('')">恢复默认背景</button>
    </div>

    <div
      v-if="themeColorMenu"
      class="theme-color-menu"
      :style="{ left: themeColorMenu.x + 'px', top: themeColorMenu.y + 'px' }"
      @click.stop
      @contextmenu.prevent
    >
      <div class="theme-color-menu-title">
        <span>{{ themeColorMenu.title }}</span>
        <small>设置自定义背景色</small>
      </div>
      <button
        type="button"
        class="theme-main-rise-option"
        :class="{ active: getThemeCardColor(themeColorMenu.date, themeColorMenu.title) === 'main-rise' }"
        @click="setThemeCardColor('main-rise')"
      >
        <span>主升题材</span>
        <small>标记当前市场主升方向</small>
      </button>
      <button
        type="button"
        class="theme-focus-watch-option"
        :class="{ active: getThemeCardColor(themeColorMenu.date, themeColorMenu.title) === 'focus-watch' }"
        @click="setThemeCardColor('focus-watch')"
      >
        <span>重点观察</span>
        <small>标记需要持续跟踪的题材</small>
      </button>
      <div class="theme-color-presets">
        <button
          v-for="color in themeColorPresets"
          :key="color"
          type="button"
          :class="{ active: getThemeCardColor(themeColorMenu.date, themeColorMenu.title) === color }"
          :style="{ backgroundColor: color }"
          :aria-label="`选择颜色 ${color}`"
          @click="setThemeCardColor(color)"
        />
      </div>
      <label class="theme-color-custom">
        <span>自定义颜色</span>
        <input
          type="color"
          :value="getThemeColorPickerValue(themeColorMenu.date, themeColorMenu.title)"
          @input="setThemeCardColor(($event.target as HTMLInputElement).value, false)"
          @change="closeThemeColorMenu"
        >
      </label>
      <button type="button" class="theme-color-reset" @click="resetThemeCardColor">恢复默认背景</button>
    </div>

    <div
      v-if="stockDecorMenu"
      class="stock-decor-menu"
      :style="{ left: stockDecorMenu.x + 'px', top: stockDecorMenu.y + 'px' }"
      @click.stop
      @contextmenu.prevent
    >
      <div class="stock-decor-title">
        <div><strong>{{ stockDecorMenu.stockName }}</strong><span>{{ stockDecorMenu.date }} · {{ stockDecorMenu.height }}板</span></div>
        <button type="button" @click="closeStockDecorMenu">×</button>
      </div>
      <label class="stock-decor-note">
        <span>标的注释</span>
        <textarea v-model="stockDecorMenu.note" rows="3" placeholder="记录逻辑、地位、预期或风险点"></textarea>
      </label>
      <span class="stock-decor-label">背景颜色</span>
      <div class="stock-decor-presets">
        <button
          v-for="color in stockDecorPresets"
          :key="color"
          type="button"
          :class="{ active: stockDecorMenu.color === color }"
          :style="{ backgroundColor: color }"
          :aria-label="`选择颜色 ${color}`"
          @click="stockDecorMenu.color = color"
        />
      </div>
      <label class="stock-decor-custom">
        <span>自定义颜色</span>
        <input v-model="stockDecorMenu.color" type="color">
      </label>
      <div class="stock-decor-actions">
        <button type="button" class="reset" @click="clearStockDecoration">清除设置</button>
        <button type="button" class="save" @click="saveStockDecoration">保存设置</button>
      </div>
    </div>

    <!-- 日期节点标签弹窗 -->
    <div v-if="editingDate" class="edit-modal" @click.self="closeDateEdit">
      <div class="edit-dialog date-tag-dialog">
        <div class="edit-header">
          <span>{{ editingDate.date }} · 日期节点</span>
          <button class="btn-close" @click="closeDateEdit">×</button>
        </div>
        <div class="edit-body">
          <p class="date-tag-help">可选择一个或多个节点标签，保存后显示在连板与题材天梯图日期栏，并同步到折线图。</p>
          <div class="date-tag-grid">
            <label v-for="def in stairDateTagDefs" :key="def.key" class="date-tag-option">
              <input v-model="dateTagKeys" type="checkbox" :value="def.key" />
              <span :style="{ background: def.color }">{{ def.badge || def.name.slice(0, 1) }}</span>
              <b>{{ def.name }}</b>
              <small>{{ def.description }}</small>
            </label>
          </div>
          <div v-if="stairDateTagDefs.length === 0" class="empty-hint">请先在标签管理中创建天梯日期标签。</div>
        </div>
        <div class="edit-footer">
          <button class="btn-danger" @click="clearDateTags">清除标记</button>
          <button class="btn-secondary" @click="closeDateEdit">取消</button>
          <button class="btn-primary" @click="saveDateTags">保存</button>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editingCell" class="edit-modal" @click.self="closeEdit">
      <div class="edit-dialog">
        <div class="edit-header">
          <span>{{ editingCell.date.slice(5) }} - {{ editingCell.height }}板</span>
          <button class="btn-close" @click="closeEdit">×</button>
        </div>
        <div class="edit-body">
          <div class="edit-row">
            <label>选择个股</label>
            <select v-model="editForm.selectedStockId" @change="onStockSelect" class="stock-select">
              <option value="">手动输入</option>
              <option v-for="s in stockStore.stocks" :key="s.id" :value="s.id">
                {{ s.name }} ({{ s.code }})
              </option>
            </select>
          </div>
          <div class="edit-row" v-if="!editForm.selectedStockId">
            <label>股票名称</label>
            <input
              v-model="editForm.stockName"
              type="text"
              placeholder="输入股票名称"
              @keyup.enter="saveEdit"
              ref="editInputRef"
            />
          </div>
          <div class="tag-grid">
            <label v-for="def in stairTagDefs" :key="def.key" class="dynamic-tag-option">
              <input type="checkbox" :value="def.key" v-model="editForm.tagKeys" />
              <span class="tag-preview" :style="{ background: def.color }">{{ def.badge || def.name.slice(0, 1) }}</span>
              {{ def.name }}
            </label>
          </div>
          <div class="edit-row">
            <label>备注信息</label>
            <textarea v-model="editForm.remark" placeholder="输入备注..." rows="2"></textarea>
          </div>
        </div>
        <div class="edit-footer">
          <button class="btn-danger" v-if="hasExistingStock" @click="deleteEdit">删除</button>
          <button class="btn-secondary" @click="closeEdit">取消</button>
          <button class="btn-primary" @click="saveEdit">保存</button>
        </div>
      </div>
    </div>

    <!-- 抱团标的每日记录弹窗 -->
    <div v-if="editingClusterCell" class="edit-modal" @click.self="closeClusterEntry">
      <div class="edit-dialog cluster-edit-dialog">
        <div class="edit-header">
          <span>{{ editingClusterCell.targetName }} · {{ editingClusterCell.date }}</span>
          <button class="btn-close" @click="closeClusterEntry">×</button>
        </div>
        <div class="edit-body">
          <div class="edit-row">
            <label>当日走势</label>
            <input
              v-model.trim="clusterEntryForm.trend"
              type="text"
              maxlength="40"
              placeholder="例如：高开回落、弱转强、横盘震荡"
              @keyup.enter="saveClusterEntry"
            />
          </div>
          <div class="edit-row">
            <label>涨跌幅（%）</label>
            <input
              ref="clusterChangeInputRef"
              v-model="clusterEntryForm.changePercent"
              type="number"
              step="0.01"
              placeholder="例如：5.68 或 -3.20"
              @keyup.enter="saveClusterEntry"
            />
          </div>
        </div>
        <div class="edit-footer">
          <button class="btn-danger" @click="clearClusterEntry">清空当天</button>
          <button class="btn-secondary" @click="closeClusterEntry">取消</button>
          <button class="btn-primary" @click="saveClusterEntry">保存</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import type { CSSProperties } from 'vue'
import { useRouter } from 'vue-router'
import type { EmotionClusterTarget, EmotionDaily, SpaceBoardStock, ThemeLadderTopic, JournalKind } from '@/types'
import { useEmotionStore } from '@/stores/emotion'
import { useStockStore } from '@/stores/stock'
import { useReviewStore } from '@/stores/review'
import { useIndependentLabelStore } from '@/stores/independentLabel'
import { useEmotionClusterStore } from '@/stores/emotionCluster'
import { useEmotionAnchorStore } from '@/stores/emotionAnchor'
import { useThemeLadderStore } from '@/stores/themeLadder'
import { buildContinuousBoardPromotionRates } from '@/composables/useEmotionMetrics'
import JournalPanel from '@/components/JournalPanel.vue'
import { formatDateWithWeekday } from '@/composables/useDate'
import { journalPeriod } from '@/composables/useJournalPeriod'

const props = defineProps<{
  emotions: EmotionDaily[]
  dateRange?: number
  title?: string
  chartId?: string
  readOnly?: boolean
}>()

// 每张天梯图独立保存备注行；日期作为键，切换显示范围不会丢失内容。
type DateNoteRow = { id: string; notes: Record<string, string>; colors?: Record<string, string> }
const dateNotesStorageKey = computed(() => `stairChartDateNotes_${props.chartId || 'default'}`)
const dateNoteRows = ref<DateNoteRow[]>([])
const dateNoteColorMenu = ref<{ row: DateNoteRow; date: string; x: number; y: number } | null>(null)

function getDateNoteColor(row: DateNoteRow, date: string) {
  const color = row.colors?.[date]
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : ''
}

function getDateNoteStyle(row: DateNoteRow, date: string) {
  const color = getDateNoteColor(row, date)
  return color ? { backgroundColor: color, color: getContrastColor(color) } : undefined
}

function openDateNoteColor(event: MouseEvent, row: DateNoteRow, date: string) {
  if (props.readOnly) return
  event.preventDefault()
  dateNoteColorMenu.value = {
    row,
    date,
    x: Math.max(8, Math.min(event.clientX, window.innerWidth - 228)),
    y: Math.max(8, Math.min(event.clientY, window.innerHeight - 220))
  }
}

function setDateNoteColor(color: string) {
  const menu = dateNoteColorMenu.value
  if (!menu || props.readOnly) return
  const colors = { ...menu.row.colors }
  if (color) colors[menu.date] = color
  else delete colors[menu.date]
  menu.row.colors = colors
  persistDateNotes()
  dateNoteColorMenu.value = null
}

function createDateNoteRow(): DateNoteRow {
  return { id: `note-${Date.now()}-${Math.random().toString(36).slice(2)}`, notes: {} }
}

function loadDateNotes() {
  dateNoteColorMenu.value = null
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(dateNotesStorageKey.value) || 'null')
    dateNoteRows.value = Array.isArray(saved) ? saved.filter((row): row is DateNoteRow =>
      !!row && typeof row.id === 'string' && !!row.notes && typeof row.notes === 'object'
      && !Array.isArray(row.notes) && Object.values(row.notes).every(note => typeof note === 'string')
    ) : []
  } catch {
    dateNoteRows.value = []
  }
  if (!dateNoteRows.value.length) dateNoteRows.value = [createDateNoteRow()]
}

function persistDateNotes() {
  localStorage.setItem(dateNotesStorageKey.value, JSON.stringify(dateNoteRows.value))
}

function addDateNoteRow() {
  if (props.readOnly) return
  dateNoteRows.value.push(createDateNoteRow())
  persistDateNotes()
}

function removeDateNoteRow(id: string) {
  if (props.readOnly) return
  const row = dateNoteRows.value.find(item => item.id === id)
  if (!row) return
  if ((Object.values(row.notes).some(note => note.trim()) || Object.keys(row.colors || {}).length > 0)
    && !window.confirm('确定删除这行备注吗？该行所有日期的备注都会删除。')) return
  dateNoteRows.value = dateNoteRows.value.filter(item => item.id !== id)
  if (!dateNoteRows.value.length) dateNoteRows.value = [createDateNoteRow()]
  persistDateNotes()
}

function updateDateNote(row: DateNoteRow, date: string, value: string) {
  if (props.readOnly) return
  row.notes[date] = value
  persistDateNotes()
}

watch(dateNotesStorageKey, loadDateNotes, { immediate: true })

// 自定义标题（支持持久化，每个chartId独立存储）
const storageKey = computed(() => `stairChartTitle_${props.chartId || props.title || 'default'}`)
const customTitle = ref('')
const editingTitle = ref(false)
const titleInputRef = ref<HTMLInputElement | null>(null)

// 从localStorage加载自定义标题
function loadCustomTitle() {
  const saved = localStorage.getItem(storageKey.value)
  customTitle.value = saved || props.title || '连板楼梯图'
}

// 显示标题：优先显示自定义标题
const displayTitle = computed(() => customTitle.value || props.title || '连板楼梯图')

// 兼容旧代码
const title = computed(() => displayTitle.value)

function startEditTitle() {
  editingTitle.value = true
  customTitle.value = displayTitle.value
  nextTick(() => {
    titleInputRef.value?.focus()
    titleInputRef.value?.select()
  })
}

function saveTitle() {
  const trimmed = customTitle.value.trim()
  if (trimmed) {
    localStorage.setItem(storageKey.value, trimmed)
    customTitle.value = trimmed
  } else {
    // 空值时恢复默认
    localStorage.removeItem(storageKey.value)
    customTitle.value = props.title || '连板楼梯图'
  }
  editingTitle.value = false
}

function cancelEditTitle() {
  editingTitle.value = false
  customTitle.value = displayTitle.value
}

// 初始化加载
loadCustomTitle()

const router = useRouter()
const emotionStore = useEmotionStore()
const stockStore = useStockStore()
const reviewStore = useReviewStore()
const labelStore = useIndependentLabelStore()
const clusterStore = useEmotionClusterStore()
const anchorStore = useEmotionAnchorStore()
const themeLadderStore = useThemeLadderStore()
const stairTagDefs = computed(() => labelStore.sortedLabels.filter(l => l.category === 'stair'))
const stairDateTagDefs = computed(() => labelStore.sortedLabels.filter(l => l.category === 'stairDate'))
const promotionRates = computed(() => buildContinuousBoardPromotionRates(props.emotions))

function formatPercent(value: number) {
  return `${Number(value.toFixed(1))}%`
}

function getAnchorResult(date: string) {
  const record = anchorStore.records.find(item => item.date === date)
  if (!record) return null
  const result = anchorStore.stats(record)
  return result.judged > 0 ? result : null
}

function getAnchorClosingResult(date: string) {
  const record = anchorStore.records.find(item => item.date === date)
  if (!record) return null
  const levels = record.items.map(item => item.closingLevel).filter(level => level !== undefined)
  if (!levels.length) return null
  const above = levels.filter(level => level === 'above').length
  const match = levels.filter(level => level === 'match').length
  const below = levels.filter(level => level === 'below').length
  const totalScore = levels.reduce((sum, level) => {
    if (level === 'above') return sum + anchorStore.settings.aboveScore
    if (level === 'match') return sum + anchorStore.settings.matchScore
    return sum + anchorStore.settings.belowScore
  }, 0)
  const score = Math.round(totalScore / levels.length)
  const label = score >= anchorStore.settings.strongRepairMin
    ? '强修复'
    : score >= anchorStore.settings.weakRepairMin
      ? '弱修复'
      : score >= anchorStore.settings.weakDivergeMin
        ? '弱分歧'
        : '强分歧'
  return { judged: levels.length, above, match, below, score, label }
}

function getAnchorResultTitle(date: string) {
  const opening = getAnchorResult(date)
  const closing = getAnchorClosingResult(date)
  const record = anchorStore.records.find(item => item.date === date)
  if (!opening && !closing) return '当日暂无情绪锚定判断'
  const lines: string[] = []
  if (opening) lines.push(`开盘：${opening.label} · 得分 ${opening.score} · 超 ${opening.above} / 符 ${opening.match} / 低 ${opening.below}`)
  if (closing) lines.push(`尾盘：${closing.label} · 得分 ${closing.score} · 超 ${closing.above} / 符 ${closing.match} / 低 ${closing.below}`)
  if (record) {
    const result = anchorStore.stats(record)
    if (result.reviewed) lines.push(`核对：${result.correct}/${result.reviewed} 正确 · 正确率 ${result.accuracy.toFixed(1)}%`)
  }
  return lines.join('\n')
}

function getAnchorResultClass(date: string) {
  return getAnchorLabelClass(getAnchorResult(date)?.label)
}

function getAnchorClosingResultClass(date: string) {
  return getAnchorLabelClass(getAnchorClosingResult(date)?.label)
}

function getAnchorLabelClass(label?: string) {
  return {
    'strong-repair': label === '强修复',
    'weak-repair': label === '弱修复',
    'weak-diverge': label === '弱分歧',
    'strong-diverge': label === '强分歧'
  }
}

function getDateTagKeys(e: EmotionDaily) {
  if (Object.prototype.hasOwnProperty.call(dateTagOverrides.value, e.date)) {
    return [...dateTagOverrides.value[e.date]]
  }
  const keys = new Set(e.stairDateTags || [])
  // 兼容旧版已保存的布尔标记。
  if (e.isClear) keys.add('isClear')
  if (e.isLeaderBreak) keys.add('isLeaderBreak')
  return [...keys]
}

function getActiveDateTagDefs(e: EmotionDaily) {
  const active = getDateTagKeys(e)
  return stairDateTagDefs.value.filter(def => active.includes(def.key))
}

// ===== 独立标签管理系统 =====
// 每个图表实例独立存储标签数据，不共享
interface TagFlags {
  isBreakthrough: boolean
  isMedian: boolean
  isIcePoint: boolean
  isAnnouncement: boolean
  isSpaceFirst: boolean
  isSpace: boolean
  isNextDayBroken: boolean
  isNextDayNoPremium: boolean
  isNextDayPremium: boolean
  tags?: string[]
}

const STAIR_FLAG_KEYS = [
  'isBreakthrough',
  'isMedian',
  'isIcePoint',
  'isAnnouncement',
  'isSpaceFirst',
  'isSpace',
  'isNextDayBroken',
  'isNextDayNoPremium',
  'isNextDayPremium'
]

const tagStorageKey = computed(() => `stairChartTags_${props.chartId || 'default'}`)
const tagOverrides = ref<Record<string, Record<string, TagFlags>>>({})
const dateTagStorageKey = computed(() => `stairChartDateTags_${props.chartId || 'default'}`)
const dateTagOverrides = ref<Record<string, string[]>>({})

type StockDecoration = { note: string; color: string }
type StockDecorMenuState = StockDecoration & {
  key: string
  date: string
  stockName: string
  height: number
  x: number
  y: number
}

const stockDecorStorageKey = computed(() => `stairChartStockDecorations_${props.chartId || 'default'}`)
const stockDecorations = ref<Record<string, StockDecoration>>({})
const stockDecorMenu = ref<StockDecorMenuState | null>(null)
const stockDecorPresets = ['#5a2026', '#173d5f', '#48381d', '#17442c', '#3b2a58', '#4a2428', '#243042', '#30363d']

// 从localStorage加载标签覆盖数据
function loadTagOverrides() {
  const saved = localStorage.getItem(tagStorageKey.value)
  if (saved) {
    try {
      tagOverrides.value = JSON.parse(saved)
    } catch {
      tagOverrides.value = {}
    }
  }
}

// 保存标签覆盖数据到localStorage
function persistTagOverrides() {
  localStorage.setItem(tagStorageKey.value, JSON.stringify(tagOverrides.value))
  // 通知其他组件标签已更新
  window.dispatchEvent(new CustomEvent('stairChartTagsUpdated', { detail: { chartId: props.chartId } }))
}

function loadDateTagOverrides() {
  const saved = localStorage.getItem(dateTagStorageKey.value)
  if (!saved) return
  try {
    dateTagOverrides.value = JSON.parse(saved)
  } catch {
    dateTagOverrides.value = {}
  }
}

function persistDateTagOverrides() {
  localStorage.setItem(dateTagStorageKey.value, JSON.stringify(dateTagOverrides.value))
  window.dispatchEvent(new CustomEvent('stairChartTagsUpdated', {
    detail: { chartId: props.chartId, dateTags: true }
  }))
}

function loadStockDecorations() {
  try {
    const saved = localStorage.getItem(stockDecorStorageKey.value)
    stockDecorations.value = saved ? JSON.parse(saved) : {}
  } catch {
    stockDecorations.value = {}
  }
}

function persistStockDecorations() {
  localStorage.setItem(stockDecorStorageKey.value, JSON.stringify(stockDecorations.value))
}

function stockDecorationKey(date: string, stockName: string, height: number) {
  return `${date}::${stockName}::${height}`
}

function resolveCellStock(e: EmotionDaily, height: number) {
  return getStockAtHeight(e, height) || (height === e.maxBoardHeight ? getFirstStock(e) : null)
}

function getStockDecoration(e: EmotionDaily, height: number) {
  const stock = resolveCellStock(e, height)
  if (!stock) return null
  return stockDecorations.value[stockDecorationKey(e.date, stock.name, stock.height)] || null
}

function getStockCellStyle(e: EmotionDaily, height: number): CSSProperties | undefined {
  const decoration = getStockDecoration(e, height)
  if (!decoration?.color) return undefined
  return {
    '--stock-decoration-color': decoration.color,
    background: decoration.color,
    borderColor: decoration.color,
    boxShadow: `inset 3px 0 0 ${decoration.color}`
  } as CSSProperties
}

function getStockCellTitle(e: EmotionDaily, height: number) {
  const stock = resolveCellStock(e, height)
  const decoration = getStockDecoration(e, height)
  const lines: string[] = []
  if (stock) lines.push(`${stock.name} · ${stock.height}板`)
  if (decoration?.note) lines.push(`注释：${decoration.note}`)
  else if (e.remark) lines.push(e.remark)
  if (!props.readOnly) lines.push(stock ? '左键编辑 · 右键添加注释和颜色' : '点击录入该网格数据')
  return lines.join('\n')
}

function openStockDecorMenu(event: MouseEvent, e: EmotionDaily, height: number) {
  const stock = resolveCellStock(e, height)
  if (!stock) return
  const key = stockDecorationKey(e.date, stock.name, stock.height)
  const current = stockDecorations.value[key]
  const menuWidth = 280
  const menuHeight = 350
  stockDecorMenu.value = {
    key,
    date: e.date,
    stockName: stock.name,
    height: stock.height,
    note: current?.note || '',
    color: current?.color || '#30363d',
    x: Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8)),
    y: Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8))
  }
}

function closeStockDecorMenu() {
  stockDecorMenu.value = null
}

function saveStockDecoration() {
  const value = stockDecorMenu.value
  if (!value) return
  stockDecorations.value = {
    ...stockDecorations.value,
    [value.key]: { note: value.note.trim(), color: value.color }
  }
  persistStockDecorations()
  closeStockDecorMenu()
}

function clearStockDecoration() {
  const value = stockDecorMenu.value
  if (!value) return
  const next = { ...stockDecorations.value }
  delete next[value.key]
  stockDecorations.value = next
  persistStockDecorations()
  closeStockDecorMenu()
}

// 生成个股标签的key
function getStockTagKey(stockName: string, height: number): string {
  return `${stockName}_${height}`
}

// 获取某只股票的标签覆盖
function getStockTags(date: string, stockName: string, height: number): TagFlags | null {
  const dateTags = tagOverrides.value[date]
  if (!dateTags) return null
  return dateTags[getStockTagKey(stockName, height)] || null
}

// 设置某只股票的标签覆盖
function setStockTags(date: string, stockName: string, height: number, tags: TagFlags) {
  if (!tagOverrides.value[date]) {
    tagOverrides.value[date] = {}
  }
  tagOverrides.value[date][getStockTagKey(stockName, height)] = tags
  persistTagOverrides()
}

// 删除某只股票的标签覆盖
function removeStockTags(date: string, stockName: string, height: number) {
  if (tagOverrides.value[date]) {
    delete tagOverrides.value[date][getStockTagKey(stockName, height)]
    persistTagOverrides()
  }
}

// 合并基础数据和标签覆盖
function applyTagOverrides(e: EmotionDaily, stock: SpaceBoardStock | null): SpaceBoardStock | null {
  if (!stock) return null
  const tags = getStockTags(e.date, stock.name, stock.height)
  if (tags) {
    return {
      ...stock,
      isBreakthrough: tags.isBreakthrough,
      isMedian: tags.isMedian,
      isIcePoint: tags.isIcePoint,
      isAnnouncement: tags.isAnnouncement,
      isSpaceFirst: tags.isSpaceFirst,
      isSpace: tags.isSpace,
      isNextDayBroken: tags.isNextDayBroken,
      isNextDayNoPremium: tags.isNextDayNoPremium,
      isNextDayPremium: tags.isNextDayPremium
    }
  }
  // 没有覆盖表时使用基础数据中的标签
  return stock
}

// 初始化加载标签数据
loadTagOverrides()
loadDateTagOverrides()
loadStockDecorations()

// ===== 独立高度计算存储 =====
// 每个图表实例独立存储heightCalc，不共享
const heightCalcStorageKey = computed(() => `stairChartHeightCalc_${props.chartId || 'default'}`)
const heightCalcOverrides = ref<Record<string, string>>({})

function loadHeightCalcOverrides() {
  const saved = localStorage.getItem(heightCalcStorageKey.value)
  if (saved) {
    try {
      heightCalcOverrides.value = JSON.parse(saved)
    } catch {
      heightCalcOverrides.value = {}
    }
  }
}

function persistHeightCalcOverrides() {
  localStorage.setItem(heightCalcStorageKey.value, JSON.stringify(heightCalcOverrides.value))
}

// 获取某日的高度计算值（优先使用独立覆盖表）
function getHeightCalc(e: EmotionDaily): string {
  return heightCalcOverrides.value[e.date] ?? e.heightCalc ?? ''
}

// 更新高度计算结果（独立存储，不共享）
function updateHeightCalc(e: EmotionDaily, value: string) {
  heightCalcOverrides.value[e.date] = value.trim()
  persistHeightCalcOverrides()
}

// 初始化加载高度计算数据
loadHeightCalcOverrides()

// ===== 抱团标的逐日记录（与“情绪抱团”模块共用数据） =====
const clusterTargets = computed(() => clusterStore.activeTargets)
const newClusterTargetName = ref('')
const editingClusterCell = ref<{ targetId: string; targetName: string; date: string } | null>(null)
const clusterChangeInputRef = ref<HTMLInputElement | null>(null)
const clusterEntryForm = ref<{ trend: string; changePercent: string | number }>({
  trend: '',
  changePercent: ''
})

function addClusterTarget() {
  const name = newClusterTargetName.value.trim()
  if (!name) return
  if (clusterStore.targets.some(target => target.name === name)) {
    window.alert('该抱团标的已存在。')
    return
  }
  clusterStore.addTarget({ name, code: undefined, theme: undefined, note: '' })
  newClusterTargetName.value = ''
}

function removeClusterTarget(target: EmotionClusterTarget) {
  if (!window.confirm(`确定删除抱团标的“${target.name}”及其全部每日记录吗？`)) return
  clusterStore.deleteTarget(target.id)
}

function moveClusterTarget(target: EmotionClusterTarget, direction: 'up' | 'down') {
  clusterStore.moveTarget(target.id, direction)
}

function archiveClusterTarget(target: EmotionClusterTarget) {
  clusterStore.archiveTarget(target.id)
}

function openClusterEntry(target: EmotionClusterTarget, date: string) {
  if (props.readOnly) return
  const entry = target.entries[date]
  editingClusterCell.value = { targetId: target.id, targetName: target.name, date }
  clusterEntryForm.value = {
    trend: entry?.trend || '',
    changePercent: entry?.changePercent === null || entry?.changePercent === undefined
      ? ''
      : String(entry.changePercent)
  }
  nextTick(() => {
    clusterChangeInputRef.value?.focus()
    clusterChangeInputRef.value?.select()
  })
}

function closeClusterEntry() {
  editingClusterCell.value = null
  clusterEntryForm.value = { trend: '', changePercent: '' }
}

function saveClusterEntry() {
  if (!editingClusterCell.value) return
  const target = clusterStore.targets.find(item => item.id === editingClusterCell.value?.targetId)
  if (!target) return
  const rawChange = String(clusterEntryForm.value.changePercent ?? '').trim()
  const parsedChange = rawChange === '' ? null : Number(rawChange)
  if (parsedChange !== null && !Number.isFinite(parsedChange)) {
    window.alert('请输入正确的涨跌幅。')
    return
  }
  const trend = clusterEntryForm.value.trend.trim()
  if (!trend && parsedChange === null) {
    clusterStore.clearEntry(target.id, editingClusterCell.value.date)
  } else {
    clusterStore.saveEntry(target.id, editingClusterCell.value.date, {
      trend,
      changePercent: parsedChange,
      note: target.entries[editingClusterCell.value.date]?.note || ''
    })
  }
  closeClusterEntry()
}

function clearClusterEntry() {
  if (!editingClusterCell.value) return
  const target = clusterStore.targets.find(item => item.id === editingClusterCell.value?.targetId)
  if (target) {
    clusterStore.clearEntry(target.id, editingClusterCell.value.date)
  }
  closeClusterEntry()
}

function formatChangePercent(value: number | null) {
  if (value === null) return '—'
  const prefix = value > 0 ? '+' : ''
  return `${prefix}${Number(value.toFixed(2))}%`
}

function getClusterCellClass(target: EmotionClusterTarget, date: string) {
  const value = target.entries[date]?.changePercent
  return {
    'has-entry': !!target.entries[date],
    gain: typeof value === 'number' && value > 0,
    loss: typeof value === 'number' && value < 0,
    flat: value === 0
  }
}

function getClusterCellTitle(target: EmotionClusterTarget, date: string) {
  const entry = target.entries[date]
  if (!entry) return props.readOnly ? '暂无记录' : '点击记录当日走势和涨跌幅'
  return [entry.trend, entry.changePercent === null ? '' : formatChangePercent(entry.changePercent)]
    .filter(Boolean)
    .join(' · ')
}

// ===== 题材梯队热力概览 =====
const DAILY_THEME_TOPIC_NAME = '__daily_theme_ladder__'
const editingThemeCell = ref<{ date: string } | null>(null)
const themeEntryForm = ref({ content: '' })
const themeOriginalContent = ref('')
const themeNote = ref('')
const themeOriginalNote = ref('')
const themeEditing = ref(false)
const themeEditBlocks = ref<Array<{ id: string; title: string; body: string }>>([])
const themeExpandedRef = ref<HTMLElement | null>(null)
const themeNoteSaveState = ref<'idle' | 'pending' | 'saved'>('idle')
const themeNoteSaveText = computed(() => {
  if (themeNoteSaveState.value === 'pending') return '正在自动保存…'
  if (themeNoteSaveState.value === 'saved') return '已自动保存'
  return '输入后自动保存'
})
let themeNoteSaveTimer: number | null = null
const themeCompareMode = ref(false)
const themeCompareDates = ref<string[]>([])
const selectedThemeCompareDates = computed(() => displayEmotions.value
  .map(item => item.date)
  .filter(date => themeCompareDates.value.includes(date)))

function toggleThemeCompareMode() {
  themeCompareMode.value = !themeCompareMode.value
  closeThemeEntry()
  if (!themeCompareMode.value) clearThemeCompareDates()
}

function clearThemeCompareDates() {
  themeCompareDates.value = []
}

function toggleThemeCompareDate(date: string) {
  if (!themeCompareMode.value) return
  const index = themeCompareDates.value.indexOf(date)
  if (index >= 0) themeCompareDates.value.splice(index, 1)
  else themeCompareDates.value.push(date)
}

function handleThemeCardClick(date: string) {
  if (themeCompareMode.value) {
    toggleThemeCompareDate(date)
    return
  }
  openThemeEntry(date)
}

const THEME_BLOCK_TEMPLATE = '梯队：\n个数：'
const THEME_DAILY_NOTE_TEMPLATE = `1.首板发酵：

2.连板梯队排序：

3.最高板：

4.其他有潜力的连板：`

function createThemeEditBlock(title = '', body = '') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title,
    body: body.trim() ? body : THEME_BLOCK_TEMPLATE
  }
}

function hasThemeBlockDetails(body: string) {
  return body
    .split('\n')
    .some(line => {
      const value = line.trim()
      return value !== '' && !/^梯队[：:]\s*$/.test(value) && !/^个数[：:]\s*$/.test(value)
    })
}

function hasThemeDailyNoteDetails(note: string) {
  return note
    .split('\n')
    .some(line => {
      const value = line.trim()
      return value !== ''
        && !/^\d+[.、]\s*(?:首板发酵|连板梯队排序|最高板|其他有潜力的连板)[：:]\s*$/.test(value)
    })
}

function persistThemeNote(date: string) {
  const rawNote = themeNote.value.trim()
  const note = hasThemeDailyNoteDetails(rawNote) ? rawNote : ''
  const content = getThemeDailyContent(date)

  if (!content && !note) {
    clearThemeDateEntries(date)
  } else {
    let targetTopic = themeLadderStore.topics.find(topic => topic.name === DAILY_THEME_TOPIC_NAME)
    targetTopic ||= themeLadderStore.addTopic(DAILY_THEME_TOPIC_NAME) || undefined
    if (!targetTopic) return

    const oldTopicIds = themeLadderStore.topics
      .filter(topic => topic.id !== targetTopic?.id && !!topic.entries[date])
      .map(topic => topic.id)
    for (const topicId of oldTopicIds) themeLadderStore.clearEntry(topicId, date)
    themeLadderStore.saveEntry(targetTopic.id, date, {
      content,
      stocks: [],
      heightCounts: {},
      note
    })
    for (const topicId of oldTopicIds) removeThemeTopicIfEmpty(topicId)
  }

  if (editingThemeCell.value?.date === date) {
    themeOriginalNote.value = note
    themeNoteSaveState.value = 'saved'
  }
}

function clearThemeNoteSaveTimer() {
  if (themeNoteSaveTimer !== null) {
    window.clearTimeout(themeNoteSaveTimer)
    themeNoteSaveTimer = null
  }
}

function queueThemeNoteAutoSave() {
  if (!editingThemeCell.value || props.readOnly) return
  clearThemeNoteSaveTimer()
  themeNoteSaveState.value = 'pending'
  const date = editingThemeCell.value.date
  themeNoteSaveTimer = window.setTimeout(() => {
    themeNoteSaveTimer = null
    persistThemeNote(date)
  }, 500)
}

function flushThemeNoteAutoSave() {
  if (themeNoteSaveTimer === null || !editingThemeCell.value) return
  const date = editingThemeCell.value.date
  clearThemeNoteSaveTimer()
  persistThemeNote(date)
}

function setThemeEditBlocks(content: string) {
  const blocks = getThemeContentBlocks(content)
  themeEditBlocks.value = blocks.length
    ? blocks.map(block => createThemeEditBlock(block.title, block.body === '—' ? '' : block.body))
    : [createThemeEditBlock()]
}

function openThemeEntry(date: string) {
  flushThemeNoteAutoSave()
  const content = getThemeDailyContent(date)
  const note = getThemeDailyNote(date)
  editingThemeCell.value = { date }
  themeEntryForm.value = { content }
  themeOriginalContent.value = content
  themeOriginalNote.value = note
  themeEditing.value = !props.readOnly && !content && !note
  themeNote.value = note || (themeEditing.value ? THEME_DAILY_NOTE_TEMPLATE : '')
  themeNoteSaveState.value = 'idle'
  setThemeEditBlocks(content)
  nextTick(() => themeExpandedRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}

function closeThemeEntry() {
  flushThemeNoteAutoSave()
  editingThemeCell.value = null
  themeEntryForm.value = { content: '' }
  themeOriginalContent.value = ''
  themeNote.value = ''
  themeOriginalNote.value = ''
  themeNoteSaveState.value = 'idle'
  themeEditing.value = false
  themeEditBlocks.value = []
}

function startThemeEdit() {
  if (props.readOnly) return
  setThemeEditBlocks(themeEntryForm.value.content)
  if (!themeNote.value) themeNote.value = THEME_DAILY_NOTE_TEMPLATE
  themeNoteSaveState.value = 'idle'
  themeEditing.value = true
}

function addThemeEditBlock() {
  themeEditBlocks.value.push(createThemeEditBlock())
}

function removeThemeEditBlock(index: number) {
  themeEditBlocks.value.splice(index, 1)
  if (!themeEditBlocks.value.length) addThemeEditBlock()
}

function cancelThemeEdit() {
  flushThemeNoteAutoSave()
  themeEntryForm.value = { content: themeOriginalContent.value }
  themeNote.value = themeOriginalNote.value
  if (!themeOriginalContent.value && !themeOriginalNote.value) {
    closeThemeEntry()
    return
  }
  setThemeEditBlocks(themeOriginalContent.value)
  themeEditing.value = false
}

function saveThemeEntry() {
  if (!editingThemeCell.value) return
  clearThemeNoteSaveTimer()
  const date = editingThemeCell.value.date
  const content = themeEditBlocks.value
    .map(block => ({ title: block.title.trim(), body: block.body.trim() }))
    .filter(block => block.title || hasThemeBlockDetails(block.body))
    .sort((a, b) => getThemeLimitUpCount(b.body) - getThemeLimitUpCount(a.body))
    .map((block, index) => `${block.title || `未命名题材 ${index + 1}`}\n${block.body}`.trim())
    .join('\n\n')
  const rawNote = themeNote.value.trim()
  const note = hasThemeDailyNoteDetails(rawNote) ? rawNote : ''
  if (!content && !note) {
    clearThemeDateEntries(date)
    closeThemeEntry()
    return
  }
  let targetTopic = themeLadderStore.topics.find(topic => topic.name === DAILY_THEME_TOPIC_NAME)
  targetTopic ||= themeLadderStore.addTopic(DAILY_THEME_TOPIC_NAME) || undefined
  if (!targetTopic) return
  const oldTopicIds = themeLadderStore.topics
    .filter(topic => topic.id !== targetTopic?.id && !!topic.entries[date])
    .map(topic => topic.id)
  for (const topicId of oldTopicIds) themeLadderStore.clearEntry(topicId, date)
  themeLadderStore.saveEntry(targetTopic.id, date, {
    content,
    stocks: [],
    heightCounts: {},
    note
  })
  for (const topicId of oldTopicIds) removeThemeTopicIfEmpty(topicId)
  themeOriginalContent.value = content
  themeOriginalNote.value = note
  themeEntryForm.value = { content }
  themeNote.value = note
  setThemeEditBlocks(content)
  themeEditing.value = false
}

function removeThemeTopicIfEmpty(topicId: string) {
  const topic = themeLadderStore.topics.find(item => item.id === topicId)
  if (topic && Object.keys(topic.entries).length === 0) themeLadderStore.deleteTopic(topicId)
}

function clearThemeEntry() {
  if (!editingThemeCell.value) return
  clearThemeNoteSaveTimer()
  themeNoteSaveState.value = 'idle'
  clearThemeDateEntries(editingThemeCell.value.date)
  closeThemeEntry()
}

function clearThemeDateEntries(date: string) {
  const topicIds = themeLadderStore.topics.filter(topic => !!topic.entries[date]).map(topic => topic.id)
  for (const topicId of topicIds) themeLadderStore.clearEntry(topicId, date)
  for (const topicId of topicIds) removeThemeTopicIfEmpty(topicId)
}

function getThemeEntryContent(entry?: ThemeLadderTopic['entries'][string], includeNote = true) {
  if (!entry) return ''
  if (entry.content?.trim()) return entry.content.trim()
  const lines: string[] = []
  const counts = { ...(entry.heightCounts || {}) }
  for (const stock of entry.stocks || []) {
    const key = String(stock.height)
    const namedCount = entry.stocks.filter(item => item.height === stock.height).length
    counts[key] = Math.max(counts[key] || 0, namedCount)
  }
  const ladder = Object.keys(counts)
    .map(Number)
    .filter(height => Number.isFinite(height) && counts[String(height)] > 0)
    .sort((a, b) => b - a)
    .map(height => `${height}板：${counts[String(height)]}家`)
  if (ladder.length) lines.push(ladder.join('，'))
  for (const stock of entry.stocks || []) {
    const roles = [stock.role === 'leader' ? '题材龙头' : '', stock.role === 'branchLeader' ? `分支龙头${stock.branch ? `·${stock.branch}` : ''}` : '', stock.isUnique ? '同梯队唯一' : ''].filter(Boolean)
    lines.push(`${stock.height}板：${stock.name}${roles.length ? `（${roles.join('、')}）` : ''}`)
  }
  if (entry.limitUpCount !== undefined) lines.push(`板块涨停：${entry.limitUpCount}家`)
  if (entry.marketRank !== undefined) lines.push(`全市场排名：${entry.marketRank}`)
  if (includeNote && entry.note) lines.push(entry.note)
  return lines.join('\n')
}

function getThemeDailyContent(date: string) {
  const dailyTopic = themeLadderStore.topics.find(topic => topic.name === DAILY_THEME_TOPIC_NAME)
  const dailyContent = getThemeEntryContent(dailyTopic?.entries[date], false)
  if (dailyContent) return dailyContent
  return themeLadderStore.topics
    .filter(topic => topic.name !== DAILY_THEME_TOPIC_NAME && !!topic.entries[date])
    .map(topic => {
      const content = getThemeEntryContent(topic.entries[date])
      return content ? `${topic.name}：\n${content}` : ''
    })
    .filter(Boolean)
    .join('\n\n')
}

function getThemeDailyNote(date: string) {
  const dailyTopic = themeLadderStore.topics.find(topic => topic.name === DAILY_THEME_TOPIC_NAME)
  return dailyTopic?.entries[date]?.note?.trim() || ''
}

function hasThemeDailyRecord(date: string) {
  return !!(getThemeDailyContent(date) || getThemeDailyNote(date))
}

function getThemeContentBlocks(content: string) {
  return content
    .trim()
    .split(/\n\s*\n+/)
    .map(block => block.split('\n').map(line => line.trim()).filter(Boolean))
    .filter(lines => lines.length > 0)
    .map((lines, index) => {
      const heading = lines[0] || `题材 ${index + 1}`
      const headingMatch = heading.match(/^(.{1,24}?)[：:]\s*(.*)$/)
      if (headingMatch) {
        const body = [headingMatch[2].trim(), ...lines.slice(1)].filter(Boolean).join('\n') || '—'
        return {
          title: headingMatch[1].trim(),
          body,
          totalCount: getThemeLimitUpCount(body)
        }
      }
      const body = lines.slice(1).join('\n') || '—'
      return {
        title: heading,
        body,
        totalCount: getThemeLimitUpCount(body)
      }
    })
    .sort((a, b) => b.totalCount - a.totalCount)
}

function getThemeLimitUpCount(content: string) {
  const explicitCount = content.match(/(?:个数|总涨停(?:数)?|板块涨停(?:家数)?)[：:]\s*([^\n]+)/)
  if (explicitCount) {
    const values = explicitCount[1].match(/\d+/g)?.map(Number) || []
    return values.reduce((sum, value) => sum + value, 0)
  }

  const ladderCounts = Array.from(content.matchAll(/(?:首板|\d+\s*板)[：:\s]*([0-9]+)\s*家/g))
  return ladderCounts.reduce((sum, match) => sum + Number(match[1]), 0)
}

function getThemeDailyLimitUpTotal(date: string) {
  return getThemeContentBlocks(getThemeDailyContent(date))
    .reduce((sum, block) => sum + block.totalCount, 0)
}

// 连板楼梯图独立的显示范围控制
const timeRanges = [
  { label: '10天', value: 10 },
  { label: '20天', value: 20 },
  { label: '30天', value: 30 },
  { label: '60天', value: 60 },
  { label: '全部', value: 'all' }
]
const stairRange = ref<number | string>(20)
const customStairRange = ref<number | null>(null)

// 根据独立 range 截取的显示数据（props.emotions 为从旧到新的全部数据）
const displayEmotions = computed(() => {
  if (stairRange.value === 'all') {
    return props.emotions
  }
  return props.emotions.slice(-stairRange.value)
})

const themeCountBlocksByDate = computed(() => Object.fromEntries(
  displayEmotions.value.map(emotion => [
    emotion.date,
    getThemeContentBlocks(getThemeDailyContent(emotion.date)).filter(block => block.totalCount > 0)
  ])
))

const themeCountHasData = computed(() => Object.values(themeCountBlocksByDate.value).some(blocks => blocks.length > 0))

type ThemeColorMenuState = {
  date: string
  title: string
  x: number
  y: number
}

const themeColorStorageKey = 'themeCountCardColors'
const themeColorPresets = ['#3b2a58', '#173d5f', '#48381d', '#17442c', '#4a2428', '#243042', '#3b303f', '#30363d']
const themeCardColors = ref<Record<string, string>>({})
const themeColorMenu = ref<ThemeColorMenuState | null>(null)

function getThemeColorKey(date: string, title: string) {
  return `${date}::${title}`
}

function loadThemeCardColors() {
  try {
    const saved = localStorage.getItem(themeColorStorageKey)
    themeCardColors.value = saved ? JSON.parse(saved) : {}
  } catch {
    themeCardColors.value = {}
  }
}

function saveThemeCardColors() {
  localStorage.setItem(themeColorStorageKey, JSON.stringify(themeCardColors.value))
  window.dispatchEvent(new CustomEvent('theme-card-colors-change', { detail: themeCardColors.value }))
}

function getThemeCardColor(date: string, title: string) {
  return themeCardColors.value[getThemeColorKey(date, title)] || ''
}

function getThemeColorPickerValue(date: string, title: string) {
  const color = getThemeCardColor(date, title)
  return /^#[0-9a-f]{6}$/i.test(color) ? color : '#30363d'
}

function getContrastColor(background: string) {
  const hex = background.replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(hex)) return '#f0f3f6'
  const red = Number.parseInt(hex.slice(0, 2), 16)
  const green = Number.parseInt(hex.slice(2, 4), 16)
  const blue = Number.parseInt(hex.slice(4, 6), 16)
  return (red * 299 + green * 587 + blue * 114) / 1000 > 150 ? '#17202a' : '#f0f3f6'
}

function getThemeCardStyle(date: string, title: string) {
  const backgroundColor = getThemeCardColor(date, title)
  if (!backgroundColor) return undefined
  if (backgroundColor === 'main-rise') {
    return {
      background: 'linear-gradient(135deg, #5a2026 0%, #7a2d2d 58%, #8f3d22 100%)',
      borderColor: '#d05a4e',
      color: '#fff5f2',
      boxShadow: 'inset 3px 0 0 #ff7b72'
    }
  }
  if (backgroundColor === 'focus-watch') {
    return {
      background: 'linear-gradient(135deg, #17344d 0%, #194d63 58%, #1e5a5e 100%)',
      borderColor: '#3d8fa3',
      color: '#effbff',
      boxShadow: 'inset 3px 0 0 #56d4dd'
    }
  }
  return {
    background: backgroundColor,
    borderColor: backgroundColor,
    color: getContrastColor(backgroundColor)
  }
}

function openThemeColorMenu(event: MouseEvent, date: string, title: string) {
  const menuWidth = 220
  const menuHeight = 330
  themeColorMenu.value = {
    date,
    title,
    x: Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8)),
    y: Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8))
  }
}

function closeThemeColorMenu() {
  themeColorMenu.value = null
}

function setThemeCardColor(color: string, closeMenu = true) {
  if (!themeColorMenu.value) return
  const key = getThemeColorKey(themeColorMenu.value.date, themeColorMenu.value.title)
  themeCardColors.value = { ...themeCardColors.value, [key]: color }
  saveThemeCardColors()
  if (closeMenu) closeThemeColorMenu()
}

function resetThemeCardColor() {
  if (!themeColorMenu.value) return
  const key = getThemeColorKey(themeColorMenu.value.date, themeColorMenu.value.title)
  const nextColors = { ...themeCardColors.value }
  delete nextColors[key]
  themeCardColors.value = nextColors
  saveThemeCardColors()
  closeThemeColorMenu()
}

function onThemeColorDocumentPointer(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!target?.closest('.date-note-color-menu')) dateNoteColorMenu.value = null
  if (!target?.closest('.theme-color-menu')) closeThemeColorMenu()
  if (!target?.closest('.stock-decor-menu')) closeStockDecorMenu()
}

function syncThemeCardColors(event: Event) {
  const colors = (event as CustomEvent<Record<string, string>>).detail
  if (colors) themeCardColors.value = { ...colors }
}

loadThemeCardColors()

function applyCustomStairRange() {
  if (customStairRange.value && customStairRange.value >= 1 && customStairRange.value <= 365) {
    stairRange.value = customStairRange.value
    customStairRange.value = null
  }
}

// 拖拽滚动条
const scrollContainerRef = ref<HTMLElement | null>(null)
const clusterScrollRef = ref<HTMLElement | null>(null)
const themeScrollRef = ref<HTMLElement | null>(null)
const themeCountScrollRef = ref<HTMLElement | null>(null)
const journalPanelRef = ref<InstanceType<typeof JournalPanel> | null>(null)
const selectedJournalDate = ref('')
const selectedJournalKind = ref<JournalKind>('day')
const selectedJournalWeek = computed(() => selectedJournalDate.value ? journalPeriod('week', selectedJournalDate.value).key : '')
const journalWeeks = computed(() => {
  const weeks: Array<ReturnType<typeof journalPeriod> & { date: string; count: number }> = []
  for (const emotion of displayEmotions.value) {
    const period = journalPeriod('week', emotion.date)
    const last = weeks[weeks.length - 1]
    if (last?.key === period.key) last.count++
    else weeks.push({ ...period, date: emotion.date, count: 1 })
  }
  return weeks
})

function openJournalDate(date: string, kind: JournalKind = 'day') {
  selectedJournalDate.value = date
  selectedJournalKind.value = kind
  journalPanelRef.value?.select(date, kind)
  journalPanelRef.value?.$el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}
const scrollbarRef = ref<HTMLElement | null>(null)
const thumbWidth = ref(100)
const thumbLeft = ref(0)
const showScrollbar = ref(false)
const isDragging = ref(false)
let resizeObserver: ResizeObserver | null = null

function updateScrollbar() {
  const el = scrollContainerRef.value
  if (!el) return
  
  // 强制重新计算布局
  el.offsetHeight // 触发 reflow
  
  const { scrollWidth, clientWidth, scrollLeft } = el
  
  if (scrollWidth <= clientWidth + 1) {
    // 不需要滚动：thumb 占满轨道，禁用拖动
    showScrollbar.value = false
    thumbWidth.value = 100
    thumbLeft.value = 0
    return
  }
  showScrollbar.value = true
  thumbWidth.value = (clientWidth / scrollWidth) * 100
  thumbLeft.value = (scrollLeft / (scrollWidth - clientWidth)) * (100 - thumbWidth.value)
}

function onScroll() {
  const main = scrollContainerRef.value
  if (main) syncStairScroll(main)
  // 拖动时也需要更新 thumb 位置（提供视觉反馈）
  updateScrollbar()
}

function onClusterScroll() {
  const cluster = clusterScrollRef.value
  if (cluster) syncStairScroll(cluster)
}

function onThemeScroll() {
  const theme = themeScrollRef.value
  if (theme) syncStairScroll(theme)
}

function onThemeCountScroll() {
  const themeCount = themeCountScrollRef.value
  if (themeCount) syncStairScroll(themeCount)
}

function syncStairScroll(source: HTMLElement) {
  const targets = [scrollContainerRef.value, clusterScrollRef.value, themeScrollRef.value, themeCountScrollRef.value]
  for (const target of targets) {
    if (target && target !== source && Math.abs(target.scrollLeft - source.scrollLeft) > 0.5) {
      target.scrollLeft = source.scrollLeft
    }
  }
}

function onScrollbarMouseDown(e: MouseEvent) {
  const el = scrollContainerRef.value
  const bar = scrollbarRef.value
  const thumb = bar?.querySelector('.scrollbar-thumb') as HTMLElement | null
  if (!el || !bar || !showScrollbar.value) return
  
  // 判断点击位置是否在 thumb 上
  const barRect = bar.getBoundingClientRect()
  const clickX = e.clientX - barRect.left
  const thumbWidthPx = (thumbWidth.value / 100) * barRect.width
  const thumbLeftPx = (thumbLeft.value / 100) * barRect.width
  
  let dragStartScrollLeft = el.scrollLeft
  let dragStartClientX = e.clientX
  
  if (clickX >= thumbLeftPx && clickX <= thumbLeftPx + thumbWidthPx) {
    // 点击在 thumb 上：记录 thumb 内偏移，实现精准拖动
    const thumbOffset = clickX - thumbLeftPx
    dragStartScrollLeft = el.scrollLeft
    dragStartClientX = e.clientX
    
    isDragging.value = true
    e.preventDefault()
    document.body.style.userSelect = 'none'
    
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - dragStartClientX
      // 将像素位移转换为滚动比例
      const maxScroll = el.scrollWidth - el.clientWidth
      // thumb 可移动范围 = 轨道宽度 - thumb 宽度
      const thumbMovablePx = barRect.width - thumbWidthPx
      if (thumbMovablePx <= 0) return
      // 滚动量 = 像素位移 × (最大滚动量 / thumb可移动范围)
      const scrollDelta = dx * (maxScroll / thumbMovablePx)
      el.scrollLeft = Math.max(0, Math.min(maxScroll, dragStartScrollLeft + scrollDelta))
    }
    
    const onUp = () => {
      isDragging.value = false
      document.body.style.userSelect = ''
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  } else {
    // 点击在轨道空白处：跳转使该位置位于 thumb 中心
    const thumbCenterRatio = clickX / barRect.width - thumbWidth.value / 200
    const targetRatio = Math.max(0, Math.min(1 - thumbWidth.value / 100, thumbCenterRatio))
    const maxScroll = el.scrollWidth - el.clientWidth
    el.scrollLeft = targetRatio * maxScroll
  }
}

onMounted(() => {
  // 多次延迟更新，确保表格完全渲染
  nextTick(() => {
    updateScrollbar()
    if (scrollContainerRef.value && clusterScrollRef.value) {
      clusterScrollRef.value.scrollLeft = scrollContainerRef.value.scrollLeft
    }
    if (scrollContainerRef.value && themeScrollRef.value) {
      themeScrollRef.value.scrollLeft = scrollContainerRef.value.scrollLeft
    }
    if (scrollContainerRef.value && themeCountScrollRef.value) {
      themeCountScrollRef.value.scrollLeft = scrollContainerRef.value.scrollLeft
    }
    nextTick(updateScrollbar)
  })
  window.addEventListener('resize', updateScrollbar)
  window.addEventListener('theme-card-colors-change', syncThemeCardColors)
  document.addEventListener('mousedown', onThemeColorDocumentPointer)

  // 监听容器尺寸变化
  if (scrollContainerRef.value) {
    resizeObserver = new ResizeObserver(() => updateScrollbar())
    resizeObserver.observe(scrollContainerRef.value)
  }
})

onBeforeUnmount(() => {
  flushThemeNoteAutoSave()
  window.removeEventListener('resize', updateScrollbar)
  window.removeEventListener('theme-card-colors-change', syncThemeCardColors)
  document.removeEventListener('mousedown', onThemeColorDocumentPointer)
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})

watch(() => displayEmotions.value, () => {
  nextTick(() => {
    updateScrollbar()
    if (scrollContainerRef.value && clusterScrollRef.value) {
      clusterScrollRef.value.scrollLeft = scrollContainerRef.value.scrollLeft
    }
    if (scrollContainerRef.value && themeScrollRef.value) {
      themeScrollRef.value.scrollLeft = scrollContainerRef.value.scrollLeft
    }
    if (scrollContainerRef.value && themeCountScrollRef.value) {
      themeCountScrollRef.value.scrollLeft = scrollContainerRef.value.scrollLeft
    }
    nextTick(updateScrollbar)
  })
}, { deep: true })

// 悬停行高亮
const hoveredHeight = ref<number | null>(null)

// 编辑状态
const editingCell = ref<{ date: string; height: number; emotion: EmotionDaily } | null>(null)
const editingDate = ref<EmotionDaily | null>(null)
const dateTagKeys = ref<string[]>([])
const editForm = ref({
  stockName: '',
  selectedStockId: '',
  tagKeys: [] as string[],
  remark: ''
})
const editInputRef = ref<HTMLInputElement | null>(null)

// 手动增加的额外高度层级
const extraHeight = ref(0)

// 计算高度范围：基于实际股票高度、maxBoardHeight 和手动调整的最大值
const heightRange = computed(() => {
  const data = displayEmotions.value
  if (data.length === 0) return []
  // 取所有股票的最大高度和 maxBoardHeight 中的最大值，最低7板
  let maxH = 7
  for (const e of data) {
    if (e.maxBoardHeight > maxH) maxH = e.maxBoardHeight
    if (e.spaceBoardStocks) {
      for (const s of e.spaceBoardStocks) {
        if (s.height > maxH) maxH = s.height
      }
    }
  }
  // 加上手动增加的层级
  maxH += extraHeight.value
  const range = []
  for (let i = maxH; i >= 1; i--) {
    range.push(i)
  }
  return range
})

// 增加高度层级
function addHeightLevel() {
  extraHeight.value++
}

// 减少高度层级
function removeHeightLevel() {
  if (extraHeight.value > 0) {
    extraHeight.value--
  }
}

// 动态计算单元格宽度
const cellWidth = computed(() => {
  const count = displayEmotions.value.length
  if (count <= 7) return 110
  if (count <= 10) return 100
  if (count <= 15) return 92
  return 84
})

// 是否有现有股票
const hasExistingStock = computed(() => {
  if (!editingCell.value) return false
  const { emotion, height } = editingCell.value
  return emotion.spaceBoardStocks?.some(s => s.height === height)
})

// 检查该高度是否有股票
function hasStockAtHeight(e: EmotionDaily, h: number): boolean {
  if (!e.spaceBoardStocks) return false
  return e.spaceBoardStocks.some(s => s.height === h)
}

// 获取该高度的股票信息（合并独立标签）
function getStockAtHeight(e: EmotionDaily, h: number): SpaceBoardStock | null {
  if (!e.spaceBoardStocks) return null
  const stock = e.spaceBoardStocks.find(s => s.height === h) || null
  return applyTagOverrides(e, stock)
}

// 获取第一个股票信息（优先返回最高板的股票，合并独立标签）
function getFirstStock(e: EmotionDaily): SpaceBoardStock | null {
  if (!e.spaceBoardStocks || e.spaceBoardStocks.length === 0) return null
  // 优先返回height等于maxBoardHeight的股票
  const maxStock = e.spaceBoardStocks.find(s => s.height === e.maxBoardHeight)
  return applyTagOverrides(e, maxStock || e.spaceBoardStocks[0])
}

function getActiveTagDefs(e: EmotionDaily, h: number) {
  const stock = getStockAtHeight(e, h) || getFirstStock(e)
  if (!stock) return []
  const overrides = getStockTags(e.date, stock.name, stock.height)
  const stockAny = stock as unknown as Record<string, unknown>
  const overridesAny = overrides as unknown as Record<string, unknown> | null
  const active: string[] = []
  for (const def of stairTagDefs.value) {
    if (STAIR_FLAG_KEYS.includes(def.key)) {
      const on = overridesAny ? !!overridesAny[def.key] : !!stockAny[def.key]
      if (on) active.push(def.key)
    } else if (overrides?.tags?.includes(def.key)) {
      active.push(def.key)
    }
  }
  return stairTagDefs.value.filter(def => active.includes(def.key))
}

// 获取单元格样式类
function getCellClass(e: EmotionDaily, h: number, idx: number): Record<string, boolean> {
  const classes: Record<string, boolean> = {}
  const stock = getStockAtHeight(e, h) || (h === e.maxBoardHeight ? getFirstStock(e) : null)

  if (stock) {
    classes['has-stock'] = true
    if (h === e.maxBoardHeight) {
      classes['max-height'] = true
    }
    // 从股票对象读取标签
    if (stock.isBreakthrough) {
      classes['breakthrough'] = true
    } else if (stock.isMedian) {
      classes['median'] = true
    } else if (stock.isIcePoint) {
      classes['ice-point'] = true
    }
    if (stock.isAnnouncement) {
      classes['announcement'] = true
    }
    if (stock.isSpaceFirst) {
      classes['space-first'] = true
    }
    if (stock.isSpace) {
      classes['space-board'] = true
    }
    if (stock.isNextDayBroken) {
      classes['next-day-broken'] = true
    }
    if (stock.isNextDayNoPremium) {
      classes['next-day-no-premium'] = true
    }
    if (stock.isNextDayPremium) {
      classes['next-day-premium'] = true
    }
  } else if (h <= e.maxBoardHeight) {
    classes['filled'] = true
  }

  return classes
}

// 跳转到个股详情
function goToStock(e: EmotionDaily, h: number) {
  const stock = getStockAtHeight(e, h) || getFirstStock(e)
  if (!stock) return

  // 如果有关联的stockId，跳转到详情页
  if (stock.stockId) {
    router.push(`/stocks/${stock.stockId}`)
  } else {
    // 否则尝试按名称查找
    const found = stockStore.stocks.find(s => s.name === stock.name)
    if (found) {
      router.push(`/stocks/${found.id}`)
    }
  }
}

// 选择个股时自动填充名称
function onStockSelect() {
  if (editForm.value.selectedStockId) {
    const stock = stockStore.stocks.find(s => s.id === editForm.value.selectedStockId)
    if (stock) {
      editForm.value.stockName = stock.name
    }
  }
}

// 点击单元格
function handleCellClick(e: EmotionDaily, h: number) {
  editingCell.value = { date: e.date, height: h, emotion: e }

  // 获取现有股票信息
  const existingStock = getStockAtHeight(e, h) || (h === e.maxBoardHeight ? getFirstStock(e) : null)

  const tagKeys = new Set<string>()
  if (existingStock) {
    const overrides = getStockTags(e.date, existingStock.name, existingStock.height)
    const stockAny = existingStock as unknown as Record<string, unknown>
    const overridesAny = overrides as unknown as Record<string, unknown> | null
    for (const def of stairTagDefs.value) {
      if (STAIR_FLAG_KEYS.includes(def.key)) {
        const active = overridesAny ? !!overridesAny[def.key] : !!stockAny[def.key]
        if (active) tagKeys.add(def.key)
      } else if (overrides?.tags?.includes(def.key)) {
        tagKeys.add(def.key)
      }
    }
  }

  editForm.value = {
    stockName: existingStock?.name || '',
    selectedStockId: existingStock?.stockId || '',
    tagKeys: [...tagKeys],
    remark: e.remark || ''
  }

  // 聚焦输入框
  nextTick(() => {
    editInputRef.value?.focus()
  })
}

// 关闭编辑
function closeEdit() {
  editingCell.value = null
}

// 点击日期，打开日期节点标签选择。
function handleDateClick(e: EmotionDaily) {
  editingDate.value = e
  dateTagKeys.value = getDateTagKeys(e)
}

function closeDateEdit() {
  editingDate.value = null
  dateTagKeys.value = []
}

function saveDateTags() {
  if (!editingDate.value) return
  const selected = [...new Set(dateTagKeys.value)]
  dateTagOverrides.value[editingDate.value.date] = selected
  persistDateTagOverrides()
  closeDateEdit()
}

function clearDateTags() {
  dateTagKeys.value = []
  saveDateTags()
}

// 保存编辑
function saveEdit() {
  if (!editingCell.value) return

  const { emotion, height } = editingCell.value
  const stockName = editForm.value.stockName.trim()

  // 更新空间板股票列表（基础数据共享，不含标签）
  const stocks: SpaceBoardStock[] = emotion.spaceBoardStocks ? [...emotion.spaceBoardStocks] : []

  // 移除同高度的旧股票
  const existingIdx = stocks.findIndex(s => s.height === height)
  if (existingIdx >= 0) {
    stocks.splice(existingIdx, 1)
  }

  // 添加新股票（基础数据，标签独立存储）
  if (stockName) {
    stocks.push({
      name: stockName,
      height,
      stockId: editForm.value.selectedStockId || undefined
    })
  }

  // 计算新的最高板高度
  const maxBoardHeight = stocks.length > 0
    ? Math.max(...stocks.map(s => s.height))
    : emotion.maxBoardHeight

  // 更新情绪数据（基础数据，不含标签）
  emotionStore.addOrUpdateEmotion({
    ...emotion,
    maxBoardHeight,
    spaceBoardStocks: stocks,
    remark: editForm.value.remark.trim()
  })

  // 保存标签到独立的覆盖表（每个图表实例独立）
  if (stockName) {
    const selected = editForm.value.tagKeys
    setStockTags(emotion.date, stockName, height, {
      isBreakthrough: selected.includes('isBreakthrough'),
      isMedian: selected.includes('isMedian'),
      isIcePoint: selected.includes('isIcePoint'),
      isAnnouncement: selected.includes('isAnnouncement'),
      isSpaceFirst: selected.includes('isSpaceFirst'),
      isSpace: selected.includes('isSpace'),
      isNextDayBroken: selected.includes('isNextDayBroken'),
      isNextDayNoPremium: selected.includes('isNextDayNoPremium'),
      isNextDayPremium: selected.includes('isNextDayPremium'),
      tags: [...selected]
    })
  }

  closeEdit()
}

// 删除股票
function deleteEdit() {
  if (!editingCell.value) return

  const { emotion, height } = editingCell.value

  // 获取要删除的股票名称（用于清理标签覆盖）
  const stockToDelete = emotion.spaceBoardStocks?.find(s => s.height === height)

  // 更新空间板股票列表
  const stocks: SpaceBoardStock[] = emotion.spaceBoardStocks
    ? emotion.spaceBoardStocks.filter(s => s.height !== height)
    : []

  // 计算新的最高板高度
  const maxBoardHeight = stocks.length > 0
    ? Math.max(...stocks.map(s => s.height))
    : 0

  // 更新情绪数据
  emotionStore.addOrUpdateEmotion({
    ...emotion,
    maxBoardHeight,
    spaceBoardStocks: stocks
  })

  // 删除该图表实例中该股票的标签覆盖
  if (stockToDelete) {
    removeStockTags(emotion.date, stockToDelete.name, height)
  }

  closeEdit()
}
</script>

<style scoped>
.stair-chart {
  --stair-axis-width: 96px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.chart-title {
  font-size: 13px;
  font-weight: 500;
}

.chart-title.clickable {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  transition: background 0.2s;
}

.chart-title.clickable:hover {
  background: var(--bg-tertiary);
}

.edit-icon {
  font-size: 11px;
  color: var(--text-tertiary);
  opacity: 0;
  transition: opacity 0.2s;
}

.chart-title.clickable:hover .edit-icon {
  opacity: 1;
}

.title-wrapper {
  display: flex;
  align-items: center;
}

.title-input {
  font-size: 13px;
  font-weight: 500;
  padding: 2px 6px;
  background: var(--bg-primary);
  border: 1px solid var(--color-blue);
  border-radius: 4px;
  color: var(--text-primary);
  outline: none;
  width: 160px;
}

/* 显示范围控制 */
.stair-range-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.stair-range-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.stair-range-btn {
  padding: 3px 10px;
  font-size: 12px;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.stair-range-btn:hover {
  border-color: var(--color-blue);
  color: var(--color-blue);
}

.stair-range-btn.active {
  background: var(--color-blue);
  color: #fff;
  border-color: var(--color-blue);
}

.stair-custom-range {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: 8px;
}

.stair-range-input {
  width: 56px;
  padding: 3px 8px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 12px;
  text-align: center;
}

.stair-range-input:focus {
  outline: none;
  border-color: var(--color-blue);
}

.chart-legend {
  display: flex;
  gap: 12px;
  font-size: 11px;
  color: var(--text-secondary);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.dot.breakthrough { background: #f85149; }
.dot.median { background: #3fb950; }
.dot.ice { background: #58a6ff; }
.dot.announcement { background: #a855f7; }
.dot.clear { background: #8b949e; }

.chart-body {
  display: flex;
  gap: 8px;
}

.height-labels {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: var(--stair-axis-width);
}

.market-overview-label {
  width: 100%;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: var(--text-secondary);
  font-size: 10px;
  font-weight: 600;
}

.market-overview-label.up,
.market-overview-label.limit-up { color: var(--color-red); }
.market-overview-label.limit-down { color: var(--color-green); }
.market-overview-label.board-count { color: var(--color-gold); border-top: 2px solid var(--border-color); }
.market-overview-label.promotion-rate { color: var(--color-purple); }
.market-overview-label.seal-rate { color: var(--color-blue); }
.market-overview-label.target-stocks { color: #a371f7; }
.market-overview-label.anchor-opening { color: var(--color-orange); }
.market-overview-label.anchor-closing { color: #79c0ff; }

.height-axis-spacer {
  width: 100%;
  height: 74px; /* 概况表间距(4px) + 高度输入行(32px) + 日期表头(38px) */
  flex-shrink: 0;
}

.date-note-label {
  width: 100%;
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  font-size: 10px;
  color: var(--text-secondary);
}

.journal-week-label {
  height: 32px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: var(--color-blue);
  font-size: 11px;
}

.stair-table .journal-week-cell { height: 32px; padding: 0; }
.journal-week-bar {
  display: block;
  width: 100%;
  height: 31px;
  padding: 0 5px;
  border: 0;
  border-radius: 0;
  background: rgba(88, 166, 255, .08);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.journal-week-bar:hover, .journal-week-bar.active {
  background: rgba(88, 166, 255, .2);
  color: var(--color-blue);
  box-shadow: inset 0 0 0 1px var(--color-blue);
}

.date-note-delete:hover {
  border-color: var(--color-red);
  color: var(--color-red);
}

.stair-table .date-note-cell {
  height: 52px;
  padding: 0;
  background: var(--bg-secondary);
  color: var(--text-primary);
}

.date-note-cell textarea {
  display: block;
  width: 100%;
  height: 51px;
  min-height: 0;
  max-height: 51px;
  box-sizing: border-box;
  resize: none;
  border: 0;
  border-radius: 0;
  padding: 5px;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 20px;
}

.date-note-cell textarea:focus {
  outline: 1px solid var(--color-blue);
  outline-offset: -1px;
}

.date-note-cell textarea::placeholder {
  color: currentColor;
  opacity: 0.45;
}

.height-label {
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  font-size: 12px;
  color: var(--text-secondary);
  width: 100%;
}

.height-adjust {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  justify-content: center;
  width: 100%;
}

.height-btn {
  width: 16px;
  height: 16px;
  border: 1px solid var(--border-color);
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.height-btn:hover {
  border-color: var(--color-blue);
  color: var(--color-blue);
}

/* 表格容器：垂直排列（表格+滚动条） */
.table-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.table-wrapper {
  flex: 1;
  overflow: hidden;
  min-width: 0;
}

.table-scroll {
  overflow-x: auto;
}

.market-overview-table {
  margin-bottom: 4px;
  border-top: 1px solid var(--border-color);
  border-left: 1px solid var(--border-color);
  flex-shrink: 0;
}

.market-overview-row {
  display: flex;
  height: 26px;
}

.market-overview-cell {
  height: 26px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(88, 166, 255, 0.035);
  border-right: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.market-overview-row.up .market-overview-cell,
.market-overview-row.limit-up .market-overview-cell { color: var(--color-red); }
.market-overview-row.limit-down .market-overview-cell { color: var(--color-green); }
.market-overview-row.board-count .market-overview-cell { color: var(--color-gold); border-top: 2px solid var(--border-color); }
.market-overview-row.promotion-rate .market-overview-cell { color: var(--color-purple); }
.market-overview-row.seal-rate .market-overview-cell { color: var(--color-blue); }
.market-overview-row.target-stocks .market-overview-cell { color: #a371f7; }
.market-overview-row.anchor-opening .market-overview-cell { color: var(--color-orange); }
.market-overview-row.anchor-closing .market-overview-cell { color: #79c0ff; }

.anchor-result-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: calc(100% - 6px);
  padding: 2px 4px;
  overflow: hidden;
  border-radius: 4px;
  color: #fff;
  font-size: 9px;
  font-weight: 600;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.anchor-result-badge.closing {
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .28);
}

.anchor-result-badge.strong-repair { background: rgba(248, 81, 73, .9); }
.anchor-result-badge.weak-repair { background: rgba(240, 136, 62, .9); }
.anchor-result-badge.weak-diverge { background: rgba(88, 166, 255, .9); }
.anchor-result-badge.strong-diverge { background: rgba(63, 185, 80, .9); }
.anchor-result-empty { color: var(--text-tertiary); }

/* 隐藏原生滚动条 */
.table-scroll {
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
}
.table-scroll::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}

/* 自定义拖拽滚动条 */
.custom-scrollbar {
  height: 10px;
  background: var(--bg-tertiary);
  border-radius: 5px;
  margin-top: 8px;
  position: relative;
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
}

.scrollbar-thumb {
  position: absolute;
  height: 100%;
  background: var(--color-blue);
  border-radius: 5px;
  opacity: 0.7;
  transition: opacity 0.2s;
}

.custom-scrollbar:hover .scrollbar-thumb {
  opacity: 1;
}

/* 禁用状态：内容未溢出时 */
.custom-scrollbar.is-disabled {
  cursor: default;
}

.custom-scrollbar.is-disabled .scrollbar-thumb {
  background: var(--text-tertiary);
  opacity: 0.3;
}

.custom-scrollbar.is-disabled:hover .scrollbar-thumb {
  opacity: 0.3;
}

/* 抱团标的矩阵 */
.cluster-section {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.cluster-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.cluster-heading {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.cluster-heading strong {
  color: var(--text-primary);
  font-size: 13px;
}

.cluster-heading small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.cluster-module-link {
  color: var(--color-blue);
  font-size: 10px;
}

.cluster-add-form {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cluster-add-form input {
  width: 150px;
  padding: 6px 9px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 12px;
}

.cluster-add-form input:focus {
  outline: none;
  border-color: var(--color-blue);
}

.cluster-add-form button {
  padding: 6px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.cluster-matrix {
  display: flex;
  gap: 8px;
  min-width: 0;
}

.cluster-target-column {
  width: var(--stair-axis-width);
  flex: 0 0 var(--stair-axis-width);
}

.cluster-corner,
.cluster-date-cell {
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 10px;
  font-weight: 600;
}

.cluster-target-name {
  position: relative;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 4px 5px 19px;
  box-sizing: border-box;
  background: rgba(240, 192, 64, 0.08);
  border: 1px solid var(--border-color);
  border-top: 0;
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
}

.cluster-target-name span {
  width: 100%;
  min-width: 0;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cluster-target-controls {
  position: absolute;
  right: 4px;
  bottom: 3px;
  display: flex;
  gap: 3px;
}

.cluster-target-controls button {
  width: 16px;
  height: 15px;
  padding: 0;
  border-radius: 3px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  color: var(--text-tertiary);
  font-size: 10px;
  line-height: 12px;
}

.cluster-target-controls button:not(:disabled):hover {
  border-color: var(--color-blue);
  color: var(--color-blue);
}

.cluster-target-controls button:disabled {
  cursor: default;
  opacity: .3;
}

.cluster-target-controls .cluster-delete-button:not(:disabled):hover {
  background: rgba(248, 81, 73, 0.16);
  border-color: rgba(248, 81, 73, .55);
  color: #f85149;
}

.cluster-target-controls .cluster-archive-button:not(:disabled):hover {
  background: rgba(240, 192, 64, 0.15);
  border-color: rgba(240, 192, 64, .6);
  color: var(--color-gold);
}

.cluster-scroll {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.cluster-scroll::-webkit-scrollbar {
  display: none;
}

.cluster-date-row,
.cluster-target-row {
  display: flex;
}

.cluster-date-cell {
  flex: 0 0 auto;
  border-left: 0;
}

.cluster-date-cell:first-child {
  border-left: 1px solid var(--border-color);
}

.cluster-cell {
  height: 56px;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  box-sizing: border-box;
  padding: 4px;
  overflow: hidden;
  background: var(--bg-primary);
  border: 0;
  border-right: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
  color: var(--text-secondary);
  cursor: pointer;
}

.cluster-cell:first-child {
  border-left: 1px solid var(--border-color);
}

.cluster-cell:not(:disabled):hover {
  background: var(--bg-hover);
  box-shadow: inset 0 0 0 1px rgba(88, 166, 255, 0.45);
}

.cluster-cell:disabled {
  cursor: default;
  opacity: 1;
}

.cluster-cell.has-entry {
  background: rgba(88, 166, 255, 0.06);
}

.cluster-cell.gain { background: rgba(248, 81, 73, 0.11); }
.cluster-cell.loss { background: rgba(63, 185, 80, 0.11); }
.cluster-cell.flat { background: rgba(139, 148, 158, 0.10); }

.cluster-trend {
  display: block;
  width: 100%;
  overflow: hidden;
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 500;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cluster-change {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.cluster-cell.gain .cluster-change { color: var(--color-red); }
.cluster-cell.loss .cluster-change { color: var(--color-green); }
.cluster-cell.flat .cluster-change { color: var(--text-secondary); }

.cluster-empty-cell {
  color: var(--text-tertiary);
  font-size: 14px;
}

.cluster-empty {
  padding: 18px;
  border: 1px dashed var(--border-color);
  border-radius: 6px;
  color: var(--text-tertiary);
  font-size: 12px;
  text-align: center;
}

.cluster-edit-dialog {
  width: 360px;
}

/* 题材梯队热力概览 */
.theme-ladder-section {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.theme-count-ladder-section {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--border-color);
}

.theme-count-ladder-header {
  margin-bottom: 12px;
}

.theme-count-ladder-header > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.theme-count-ladder-header strong {
  color: var(--text-primary);
  font-size: 14px;
}

.theme-count-ladder-header small {
  color: var(--text-tertiary);
  font-size: 11px;
}

.theme-count-ladder-matrix {
  display: flex;
  min-width: 0;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: rgba(13, 17, 23, .34);
}

.theme-count-guide {
  width: var(--stair-axis-width);
  flex: 0 0 var(--stair-axis-width);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
  padding: 13px 6px;
  box-sizing: border-box;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: rgba(110, 118, 129, .05);
  color: var(--text-secondary);
  text-align: center;
}

.theme-count-guide strong {
  color: var(--text-primary);
  font-size: 12px;
}

.theme-count-guide span,
.theme-count-guide small {
  color: var(--text-tertiary);
  font-size: 10px;
  line-height: 1.35;
}

.theme-count-date {
  position: relative;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border: 0;
  border-right: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
  background: rgba(110, 118, 129, .09);
  color: var(--text-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .2px;
  cursor: pointer;
  transition: background .16s ease, color .16s ease;
}

.theme-count-date:hover {
  background: rgba(139, 148, 158, .16);
  color: var(--text-primary);
}

.theme-count-date.has-date-tag {
  align-items: flex-start;
  padding-top: 6px;
  background: rgba(139, 148, 158, .14);
}

.theme-count-date-label {
  line-height: 1;
}

.theme-count-date-badges {
  position: absolute;
  right: 3px;
  bottom: 4px;
  left: 3px;
  display: flex;
  justify-content: center;
  gap: 3px;
  overflow: hidden;
  line-height: 1;
  pointer-events: none;
}

.theme-count-date-badges:empty {
  display: none;
}

.theme-count-ladder-scroll {
  min-width: 0;
  flex: 1;
  overflow-x: auto;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  scrollbar-color: rgba(139, 148, 158, .55) rgba(110, 118, 129, .12);
  scrollbar-width: thin;
}

.theme-count-ladder-scroll::-webkit-scrollbar {
  height: 7px;
}

.theme-count-ladder-scroll::-webkit-scrollbar-track {
  background: rgba(110, 118, 129, .08);
}

.theme-count-ladder-scroll::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(139, 148, 158, .5);
}

.theme-count-date-row,
.theme-count-days-row {
  display: flex;
  align-items: stretch;
}

.theme-count-date {
  flex: 0 0 auto;
}

.theme-count-date:last-child {
  border-right: 0;
}

.theme-count-day {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 210px;
  padding: 8px 5px 10px;
  box-sizing: border-box;
  border-right: 1px solid var(--border-color);
  background: rgba(110, 118, 129, .018);
}

.theme-count-day:nth-child(even) {
  background: rgba(110, 118, 129, .04);
}

.theme-count-day:last-child {
  border-right: 0;
}

.theme-count-card {
  position: relative;
  width: 100%;
  min-width: 0;
  min-height: 62px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 5px;
  overflow: hidden;
  border: 1px solid rgba(139, 148, 158, .24);
  border-radius: 6px;
  background: rgba(110, 118, 129, .08);
  color: var(--text-primary);
  cursor: pointer;
  transition: border-color .16s ease, background .16s ease, transform .16s ease;
}

.theme-count-card:hover {
  z-index: 1;
  border-color: rgba(201, 209, 217, .48);
  background: rgba(139, 148, 158, .14);
  transform: translateY(-1px);
}

.theme-count-card-main {
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
}

.theme-count-rank {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(110, 118, 129, .2);
  color: var(--text-tertiary);
  font-size: 9px;
  font-weight: 700;
}

.theme-count-name {
  flex: 0 1 auto;
  min-width: 0;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
  text-align: left;
  white-space: normal;
}

.theme-count-card b {
  display: block;
  padding: 2px 7px;
  border: 1px solid rgba(139, 148, 158, .25);
  border-radius: 999px;
  background: rgba(110, 118, 129, .12);
  color: var(--text-secondary);
  font-size: 9px;
  line-height: 1.2;
  white-space: nowrap;
}

.theme-count-card.has-custom-color .theme-count-rank,
.theme-count-card.has-custom-color b {
  border-color: currentColor;
  background: rgba(0, 0, 0, .18);
  color: inherit;
}

.theme-color-menu {
  position: fixed;
  z-index: 1200;
  width: 220px;
  padding: 12px;
  box-sizing: border-box;
  border: 1px solid #3d4857;
  border-radius: 8px;
  background: #161b22;
  box-shadow: 0 12px 36px rgba(0, 0, 0, .48);
}

.theme-color-menu-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 10px;
}

.theme-color-menu-title span {
  overflow: hidden;
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.theme-color-menu-title small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-main-rise-option {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-bottom: 10px;
  padding: 8px 10px;
  border: 1px solid rgba(208, 90, 78, .65);
  border-radius: 6px;
  background: linear-gradient(135deg, #5a2026 0%, #7a2d2d 58%, #8f3d22 100%);
  color: #fff5f2;
  cursor: pointer;
}

.theme-main-rise-option span {
  font-size: 11px;
  font-weight: 700;
}

.theme-main-rise-option small {
  color: rgba(255, 245, 242, .68);
  font-size: 9px;
}

.theme-main-rise-option:hover,
.theme-main-rise-option.active {
  border-color: #ff9b91;
  box-shadow: 0 0 0 2px rgba(248, 81, 73, .25);
}

.theme-focus-watch-option {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-bottom: 10px;
  padding: 8px 10px;
  border: 1px solid rgba(61, 143, 163, .7);
  border-radius: 6px;
  background: linear-gradient(135deg, #17344d 0%, #194d63 58%, #1e5a5e 100%);
  color: #effbff;
  cursor: pointer;
}

.theme-focus-watch-option span {
  font-size: 11px;
  font-weight: 700;
}

.theme-focus-watch-option small {
  color: rgba(239, 251, 255, .68);
  font-size: 9px;
}

.theme-focus-watch-option:hover,
.theme-focus-watch-option.active {
  border-color: #79e4eb;
  box-shadow: 0 0 0 2px rgba(86, 212, 221, .22);
}

.theme-color-presets {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  margin-bottom: 10px;
}

.theme-color-presets button {
  height: 28px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
}

.theme-color-presets button:hover,
.theme-color-presets button.active {
  border-color: #f0f6fc;
  box-shadow: 0 0 0 2px rgba(88, 166, 255, .35);
}

.theme-color-custom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 0;
  border-top: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 11px;
}

.theme-color-custom input {
  width: 34px;
  height: 26px;
  padding: 1px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: transparent;
  cursor: pointer;
}

.theme-color-reset {
  width: 100%;
  margin-top: 3px;
  padding: 6px 8px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
}

.theme-color-reset:hover {
  border-color: #8b949e;
  color: var(--text-primary);
}

.stock-decor-menu {
  position: fixed;
  z-index: 1250;
  width: 280px;
  padding: 13px;
  box-sizing: border-box;
  border: 1px solid #3d4857;
  border-radius: 9px;
  background: #161b22;
  box-shadow: 0 14px 40px rgba(0, 0, 0, .5);
}

.stock-decor-title { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 11px; }
.stock-decor-title > div { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.stock-decor-title strong { overflow: hidden; color: var(--text-primary); font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
.stock-decor-title span { color: var(--text-tertiary); font-size: 9px; }
.stock-decor-title button { padding: 0 3px; color: var(--text-tertiary); background: transparent; border: 0; cursor: pointer; font-size: 18px; }
.stock-decor-note { display: grid; gap: 6px; margin-bottom: 11px; }
.stock-decor-note > span, .stock-decor-label { color: var(--text-secondary); font-size: 10px; }
.stock-decor-note textarea { width: 100%; padding: 8px 9px; box-sizing: border-box; color: var(--text-primary); background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: 6px; outline: 0; resize: vertical; font-family: inherit; font-size: 11px; line-height: 1.45; }
.stock-decor-note textarea:focus { border-color: var(--color-blue); }
.stock-decor-presets { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin: 7px 0 9px; }
.stock-decor-presets button { height: 27px; padding: 0; border: 2px solid transparent; border-radius: 6px; cursor: pointer; }
.stock-decor-presets button:hover, .stock-decor-presets button.active { border-color: #f0f6fc; box-shadow: 0 0 0 2px rgba(88, 166, 255, .3); }
.stock-decor-custom { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 7px 0; border-top: 1px solid var(--border-color); color: var(--text-secondary); font-size: 10px; }
.stock-decor-custom input { width: 36px; height: 27px; padding: 1px; background: transparent; border: 1px solid var(--border-color); border-radius: 5px; cursor: pointer; }
.stock-decor-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 7px; }
.stock-decor-actions button { padding: 7px 8px; border-radius: 5px; cursor: pointer; font-size: 10px; }
.stock-decor-actions .reset { color: var(--text-secondary); background: var(--bg-tertiary); border: 1px solid var(--border-color); }
.stock-decor-actions .save { color: #fff; background: var(--color-blue); border: 1px solid var(--color-blue); }

.theme-count-day-empty {
  margin: auto;
  color: var(--text-tertiary);
  font-size: 14px;
  opacity: .55;
}

.theme-count-ladder-empty {
  padding: 24px;
  border: 1px dashed var(--border-color);
  border-radius: 6px;
  color: var(--text-tertiary);
  font-size: 12px;
  text-align: center;
}

.theme-ladder-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.theme-ladder-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}

.theme-ladder-heading strong {
  color: var(--text-primary);
  font-size: 13px;
}

.theme-ladder-heading small {
  margin-right: 3px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-compare-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-compare-actions span {
  color: var(--text-secondary);
  font-size: 11px;
}

.theme-compare-actions button {
  min-width: 82px;
  padding: 6px 10px;
  border-radius: 5px;
  white-space: nowrap;
}

.theme-legend {
  padding: 2px 6px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 9px;
  line-height: 1.3;
}

.theme-legend.strong { color: #ff7b72; background: rgba(248, 81, 73, .13); border-color: rgba(248, 81, 73, .25); }
.theme-legend.warm { color: #e3b341; background: rgba(227, 179, 65, .12); border-color: rgba(227, 179, 65, .24); }
.theme-legend.diverge { color: #79c0ff; background: rgba(88, 166, 255, .12); border-color: rgba(88, 166, 255, .24); }
.theme-legend.weak { color: #8b949e; background: rgba(139, 148, 158, .1); border-color: rgba(139, 148, 158, .2); }

.theme-ladder-matrix {
  display: flex;
  min-width: 0;
  padding-left: calc(var(--stair-axis-width) + 8px);
}

.theme-ladder-scroll {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.theme-ladder-scroll::-webkit-scrollbar {
  display: none;
}

.theme-ladder-date-row,
.theme-ladder-card-row {
  display: flex;
}

.theme-ladder-date {
  height: 32px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-left: 0;
  color: var(--text-secondary);
  font-size: 10px;
  font-weight: 600;
  font-family: inherit;
}

.theme-ladder-date:disabled {
  opacity: 1;
}

.theme-ladder-date.selectable {
  cursor: pointer;
}

.theme-ladder-date.selectable:hover,
.theme-ladder-date.selected {
  background: rgba(88, 166, 255, .16);
  border-color: rgba(88, 166, 255, .7);
  color: #79c0ff;
}

.theme-ladder-date:first-child {
  border-left: 1px solid var(--border-color);
}

.theme-day-column {
  flex: 0 0 auto;
  box-sizing: border-box;
  padding: 4px 3px 2px;
  background: rgba(110, 118, 129, .025);
  border-right: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
}

.theme-day-column:first-child {
  border-left: 1px solid var(--border-color);
}

.theme-topic-card {
  position: relative;
  width: 100%;
  min-height: 132px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  box-sizing: border-box;
  margin-bottom: 4px;
  padding: 22px 4px 6px;
  overflow: hidden;
  background: rgba(163, 113, 247, .055);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  color: var(--text-secondary);
  cursor: pointer;
}

.theme-topic-card:last-child {
  margin-bottom: 0;
}

.theme-topic-card:not(:disabled):hover {
  filter: brightness(1.12);
  border-color: rgba(88, 166, 255, .62);
  box-shadow: 0 2px 7px rgba(0, 0, 0, .18);
}

.theme-topic-card:disabled {
  cursor: default;
  opacity: 1;
}

.theme-topic-card.compare-selected {
  border-color: var(--color-blue);
  background: rgba(88, 166, 255, .12);
  box-shadow: inset 0 0 0 1px rgba(88, 166, 255, .35);
}

.theme-compare-check {
  position: absolute;
  right: 5px;
  bottom: 5px;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border: 1px solid rgba(88, 166, 255, .55);
  border-radius: 50%;
  background: var(--bg-secondary);
  color: var(--color-blue);
  font-size: 12px;
  font-weight: 700;
}

.theme-topic-card.strong { background: linear-gradient(135deg, rgba(248, 81, 73, .26), rgba(248, 81, 73, .1)); }
.theme-topic-card.warm { background: linear-gradient(135deg, rgba(227, 179, 65, .22), rgba(227, 179, 65, .08)); }
.theme-topic-card.diverge { background: linear-gradient(135deg, rgba(88, 166, 255, .2), rgba(88, 166, 255, .06)); }
.theme-topic-card.weak { background: rgba(139, 148, 158, .08); }

.theme-card-content {
  display: -webkit-box;
  width: 100%;
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 9px;
  font-weight: 400;
  line-height: 1.35;
  text-align: left;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
}

.theme-card-note {
  display: -webkit-box;
  width: 100%;
  margin-top: 3px;
  padding-top: 4px;
  overflow: hidden;
  border-top: 1px dashed rgba(139, 148, 158, .25);
  color: var(--text-tertiary);
  font-size: 8px;
  line-height: 1.35;
  text-align: left;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.theme-add-card {
  width: 100%;
  min-height: 36px;
  padding: 6px 3px;
  border: 1px dashed rgba(88, 166, 255, .38);
  border-radius: 6px;
  background: rgba(88, 166, 255, .05);
  color: var(--color-blue);
  font-size: 9px;
}

.theme-add-card:hover {
  border-color: var(--color-blue);
  background: rgba(88, 166, 255, .12);
}

.theme-day-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  color: var(--text-tertiary);
  font-size: 11px;
}

.theme-card-topic-name {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 19px;
  padding: 3px 4px;
  overflow: hidden;
  box-sizing: border-box;
  background: rgba(163, 113, 247, .16);
  color: var(--text-primary);
  font-size: 9px;
  font-weight: 700;
  line-height: 13px;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.theme-ladder-shape {
  display: -webkit-box;
  max-width: 100%;
  overflow: hidden;
  color: var(--text-primary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.theme-core-name {
  display: block;
  width: 100%;
  overflow: hidden;
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.theme-core-tags {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 15px;
}

.theme-core-tags i,
.theme-core-tags em {
  padding: 1px 3px;
  border-radius: 3px;
  color: #fff;
  font-size: 8px;
  font-style: normal;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
}

.theme-core-tags .unique { background: #d29922; }
.theme-core-tags .leader { background: #da3633; }
.theme-core-tags .branch { background: #8957e5; }
.theme-core-tags em { background: rgba(110, 118, 129, .65); color: var(--text-primary); }

.theme-empty-cell {
  color: var(--text-tertiary);
  font-size: 15px;
}

.theme-compare-panel {
  display: grid;
  gap: 10px;
  margin-top: 14px;
  padding: 12px;
  border: 1px solid rgba(88, 166, 255, .38);
  border-radius: 8px;
  background: rgba(88, 166, 255, .035);
}

.theme-compare-empty,
.theme-compare-no-data {
  padding: 22px;
  color: var(--text-tertiary);
  font-size: 12px;
  text-align: center;
}

.theme-compare-day {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 7px;
  background: var(--bg-secondary);
}

.theme-compare-day-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--border-color);
  background: rgba(110, 118, 129, .06);
}

.theme-compare-day-header strong {
  color: var(--text-primary);
  font-size: 13px;
}

.theme-compare-day-header span {
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-compare-day-header button {
  margin-left: auto;
  padding: 1px 7px;
  border: 0;
  background: transparent;
  color: var(--text-tertiary);
  font-size: 18px;
  cursor: pointer;
}

.theme-compare-day-header button:hover {
  color: var(--color-red);
}

.theme-compare-list {
  padding: 10px;
}

.theme-compare-list .theme-horizontal-item {
  flex-basis: 220px;
  min-width: 220px;
}

.theme-expanded-card {
  margin-top: 14px;
  overflow: hidden;
  border: 1px solid rgba(88, 166, 255, .45);
  border-radius: 8px;
  background: var(--bg-secondary);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .18);
}

.theme-expanded-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--border-color);
  background: rgba(88, 166, 255, .06);
}

.theme-expanded-header > div {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.theme-expanded-header strong {
  color: var(--text-primary);
  font-size: 13px;
}

.theme-expanded-header small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-expanded-body {
  padding: 14px;
}

.theme-expanded-body textarea {
  width: 100%;
  min-height: 280px;
  box-sizing: border-box;
  padding: 12px;
  resize: vertical;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.6;
}

.theme-expanded-body textarea:focus {
  outline: none;
  border-color: var(--color-blue);
}

.theme-expanded-body textarea:read-only {
  cursor: default;
}

.theme-editor-list {
  display: flex;
  align-items: stretch;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 5px;
  scrollbar-width: thin;
}

.theme-editor-item {
  flex: 1 0 280px;
  min-width: 280px;
  padding: 12px;
  border: 1px solid rgba(137, 87, 229, .65);
  border-top: 3px solid #8957e5;
  border-radius: 7px;
  background: var(--bg-primary);
}

.theme-editor-item-header,
.theme-horizontal-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-editor-item-header input {
  min-width: 0;
  flex: 1;
  padding: 7px 9px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font: inherit;
  font-weight: 700;
}

.theme-editor-item-header input:focus {
  outline: none;
  border-color: var(--color-blue);
}

.theme-editor-item-header button {
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: rgba(248, 81, 73, .12);
  color: var(--color-red);
  font-size: 18px;
  cursor: pointer;
}

.theme-editor-item textarea {
  min-height: 180px;
  margin-top: 10px;
  resize: vertical;
}

.theme-daily-note-editor {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.theme-daily-note-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 7px;
}

.theme-daily-note-heading label {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}

.theme-daily-note-heading small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-daily-note-editor textarea {
  width: min(100%, 720px);
  min-width: min(320px, 100%);
  max-width: 100%;
  min-height: 78px;
  resize: both;
  overflow: auto;
}

.theme-add-card {
  min-width: 150px;
  min-height: 230px;
  border: 1px dashed rgba(88, 166, 255, .5);
  border-radius: 7px;
  background: rgba(88, 166, 255, .04);
  color: var(--color-blue);
  cursor: pointer;
}

.theme-add-card:hover {
  background: rgba(88, 166, 255, .09);
}

.theme-horizontal-list {
  display: flex;
  align-items: stretch;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 5px;
  scrollbar-width: thin;
}

.theme-horizontal-item {
  flex: 1 0 230px;
  min-width: 230px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-top: 3px solid #8957e5;
  border-radius: 7px;
  background: var(--bg-primary);
}

.theme-horizontal-item:nth-child(3n + 2) {
  border-top-color: #58a6ff;
}

.theme-horizontal-item:nth-child(3n) {
  border-top-color: #d29922;
}

.theme-horizontal-item strong {
  display: block;
  flex: 1;
  color: var(--text-primary);
  font-size: 14px;
}

.theme-limit-count {
  flex: 0 0 auto;
  padding: 3px 7px;
  border: 1px solid rgba(46, 160, 67, .35);
  border-radius: 999px;
  background: rgba(46, 160, 67, .1);
  color: #56d364;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.theme-horizontal-item p {
  margin: 9px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.theme-horizontal-empty {
  display: grid;
  min-height: 110px;
  place-items: center;
  color: var(--text-tertiary);
}

.theme-daily-note {
  margin-top: 12px;
  padding: 10px 12px;
  border-left: 3px solid #d29922;
  border-radius: 5px;
  background: rgba(210, 153, 34, .07);
}

.theme-daily-note strong {
  color: #e3b341;
  font-size: 11px;
}

.theme-daily-note p {
  margin: 5px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.theme-daily-note.compact {
  margin: 0;
  border-top: 1px solid var(--border-color);
  border-left-width: 3px;
  border-radius: 0;
}

.theme-expanded-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-color);
}

.theme-expanded-footer button {
  min-width: 100px;
  padding: 8px 14px;
  border-radius: 5px;
  white-space: nowrap;
}

.theme-topic-card.active {
  border-color: var(--color-blue);
  box-shadow: 0 0 0 1px rgba(88, 166, 255, .35);
}

.theme-meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.theme-count-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 2px 0 8px;
}

.theme-count-heading > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.theme-count-heading strong {
  color: var(--text-primary);
  font-size: 12px;
}

.theme-count-heading small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-count-heading button {
  flex-shrink: 0;
  padding: 4px 8px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  font-size: 10px;
}

.theme-height-count-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
  gap: 6px;
  margin-bottom: 14px;
}

.theme-height-count-field {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 5px;
  padding: 5px 6px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: rgba(110, 118, 129, .05);
  color: var(--text-secondary);
  font-size: 10px;
}

.theme-height-count-field input {
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  padding: 5px 6px;
  border: 1px solid var(--border-color);
  border-radius: 3px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 11px;
  text-align: center;
}

.theme-stock-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 2px 0 8px;
}

.theme-stock-heading > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.theme-stock-heading strong {
  color: var(--text-primary);
  font-size: 12px;
}

.theme-stock-heading small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-stock-heading button {
  flex-shrink: 0;
  padding: 5px 9px;
  border: 1px solid rgba(88, 166, 255, .35);
  border-radius: 4px;
  background: rgba(88, 166, 255, .12);
  color: var(--color-blue);
  font-size: 11px;
}

.theme-stock-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.theme-stock-editor-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 7px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: rgba(110, 118, 129, .05);
}

.theme-stock-editor-row > input,
.theme-stock-editor-row > select,
.height-field input {
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  padding: 7px 8px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 12px;
}

.height-field {
  display: grid;
  grid-template-columns: auto 1fr;
  flex: 0 1 108px;
  align-items: center;
  gap: 5px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.theme-stock-editor-row > .theme-stock-name-input {
  width: auto;
  flex: 1 1 180px;
}

.theme-stock-editor-row > select {
  width: auto;
  flex: 1 1 138px;
}

.theme-stock-editor-row > .theme-branch-input {
  width: auto;
  flex: 1 1 150px;
}

.theme-branch-placeholder {
  flex: 1 1 100px;
  color: var(--text-tertiary);
  text-align: center;
}

.unique-check {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  font-size: 10px;
  white-space: nowrap;
  flex: 0 1 105px;
}

.unique-check input {
  margin: 0;
}

.remove-stock-button {
  flex: 0 0 28px;
  margin-left: auto;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 4px;
  background: rgba(248, 81, 73, .12);
  color: #f85149;
  font-size: 14px;
}

.theme-stock-empty {
  padding: 20px;
  border: 1px dashed var(--border-color);
  border-radius: 5px;
  color: var(--text-tertiary);
  font-size: 11px;
  text-align: center;
}

.theme-note-row {
  margin-top: 12px;
}

.stair-table {
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
}

.stair-table th,
.stair-table td {
  width: var(--cell-width, 80px);
  height: 38px;
  text-align: center;
  border-right: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
  font-size: 12px;
  box-sizing: border-box;
}

.stair-table th:first-child,
.stair-table td:first-child {
  border-left: 1px solid var(--border-color);
}

.stair-table thead th {
  border-top: 1px solid var(--border-color);
}

.date-header {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  font-weight: 500;
  font-size: 11px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
  position: relative;
  height: 38px;
  line-height: 36px;
  padding: 0;
  box-sizing: border-box;
  overflow: hidden;
  white-space: nowrap;
  vertical-align: middle;
}

.date-header.has-date-tag {
  padding-top: 3px;
  line-height: 15px;
  vertical-align: top;
}

.date-header:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.date-header.journal-selected-date {
  box-shadow: inset 0 0 0 2px var(--color-blue);
  color: var(--color-blue);
}

.journal-date-open {
  padding: 0 1px;
  border: 0;
  background: transparent;
  color: var(--color-blue);
  font-size: 11px;
  cursor: pointer;
}

.date-header.has-date-tag {
  background: rgba(139, 148, 158, 0.25);
  color: var(--text-primary);
}

.date-badges {
  position: absolute;
  right: 2px;
  bottom: 3px;
  left: 2px;
  display: flex;
  justify-content: center;
  gap: 2px;
  margin: 0;
  overflow: hidden;
  line-height: 1;
  pointer-events: none;
}

.date-badges:empty { display: none; }

.date-tag-badge,
.date-legend-badge {
  display: inline-block;
  font-size: 9px;
  color: #fff;
  padding: 1px 3px;
  border-radius: 3px;
  font-weight: 500;
  vertical-align: middle;
  line-height: 1;
  white-space: nowrap;
}

.date-legend-badge { margin-right: 2px; }

.date-tag-dialog { width: min(520px, calc(100vw - 32px)); }
.date-tag-help { margin-bottom: 12px; color: var(--text-secondary); font-size: 11px; }
.date-tag-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.date-tag-option { display: grid; grid-template-columns: 24px 1fr; grid-template-rows: auto auto; column-gap: 9px; padding: 10px; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 7px; cursor: pointer; }
.date-tag-option input { position: absolute; opacity: 0; pointer-events: none; }
.date-tag-option > span { grid-row: 1 / 3; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; color: #fff; border-radius: 5px; font-size: 11px; font-weight: 700; }
.date-tag-option b { font-size: 12px; }
.date-tag-option small { margin-top: 2px; color: var(--text-tertiary); font-size: 9px; line-height: 1.35; }
.date-tag-option:has(input:checked) { border-color: var(--color-blue); box-shadow: inset 0 0 0 1px rgba(88,166,255,.25); }

/* 高度输入行（与表格同步滚动） */
.height-input-bar {
  display: flex;
  margin-bottom: 4px;
  flex-shrink: 0;
}

.height-input {
  height: 28px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: 3px;
  text-align: center;
  font-size: 11px;
  color: var(--text-primary);
  font-weight: 500;
  box-sizing: border-box;
  flex-shrink: 0;
  -webkit-user-select: text;
  user-select: text;
}

.height-input::placeholder {
  color: var(--text-tertiary);
  font-weight: 400;
}

.height-input:focus {
  outline: none;
  border-color: var(--color-blue);
}

.height-input:hover {
  border-color: var(--color-blue);
}

.cell {
  background: var(--bg-primary);
  transition: background 0.2s;
  position: relative;
}

.cell.is-editable {
  cursor: pointer;
}

.cell.is-editable:hover {
  box-shadow: inset 0 0 0 1px rgba(88, 166, 255, 0.4);
}

.cell-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.badge-row {
  display: flex;
  gap: 2px;
}

.dynamic-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  border-radius: 3px;
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
}

.cell.filled {
  background: rgba(88, 166, 255, 0.08);
  border-color: rgba(88, 166, 255, 0.18);
}

.cell.has-stock {
  background: rgba(240, 192, 64, 0.16);
  border-color: rgba(240, 192, 64, 0.34);
}

.cell.max-height {
  background: linear-gradient(180deg, rgba(240, 192, 64, 0.38), rgba(240, 192, 64, 0.18));
  border-color: rgba(240, 192, 64, 0.7);
  box-shadow: inset 3px 0 0 rgba(240, 192, 64, 0.9);
}

.cell.breakthrough {
  background: rgba(248, 81, 73, 0.3);
  border-color: rgba(248, 81, 73, 0.65);
  box-shadow: inset 3px 0 0 rgba(248, 81, 73, 0.95);
}

.cell.median {
  background: rgba(63, 185, 80, 0.2);
  border-color: rgba(63, 185, 80, 0.5);
}

.cell.ice-point {
  background: rgba(88, 166, 255, 0.2);
  border-color: rgba(88, 166, 255, 0.5);
}

.cell.announcement {
  background: rgba(188, 140, 255, 0.18);
  border-color: rgba(188, 140, 255, 0.55);
}

.cell.space-first {
  background: rgba(240, 136, 62, 0.22);
  border-color: rgba(240, 136, 62, 0.55);
}

.cell.space-board {
  background: rgba(56, 189, 248, 0.2);
  border-color: rgba(56, 189, 248, 0.5);
}

.cell.next-day-broken {
  background: rgba(239, 68, 68, 0.26);
  border-color: rgba(239, 68, 68, 0.6);
}

.cell.next-day-no-premium {
  background: rgba(107, 114, 128, 0.24);
  border-color: rgba(107, 114, 128, 0.55);
}

.cell.next-day-premium {
  background: rgba(34, 197, 94, 0.22);
  border-color: rgba(34, 197, 94, 0.55);
}

.cell.has-stock-decoration .stock-name {
  background: rgba(0, 0, 0, .28);
  color: #f0f6fc;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16);
}

.stock-note-mark {
  position: absolute;
  z-index: 3;
  top: 2px;
  left: 2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 14px;
  color: #fff;
  background: rgba(0, 0, 0, .52);
  border: 1px solid rgba(255, 255, 255, .22);
  border-radius: 3px;
  font-size: 7px;
  font-style: normal;
  font-weight: 700;
  pointer-events: none;
}

.stair-table tbody tr {
  transition: opacity 0.25s, box-shadow 0.25s;
}

.stair-table tbody tr.row-highlight td {
  box-shadow: inset 0 0 0 1px rgba(88, 166, 255, 0.32), inset 0 0 10px rgba(88, 166, 255, 0.07);
}

.height-label {
  transition: color 0.25s, background 0.25s;
}

.height-label.row-highlight {
  color: rgba(88, 166, 255, 0.88);
  background: rgba(88, 166, 255, 0.11);
  border-radius: 3px;
}

.median-badge {
  display: inline-block;
  font-size: 9px;
  background: #3fb950;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.ice-badge {
  display: inline-block;
  font-size: 9px;
  background: #58a6ff;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.announcement-badge {
  display: inline-block;
  font-size: 9px;
  background: #a855f7;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.breakthrough-badge {
  display: inline-block;
  font-size: 9px;
  background: #f85149;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.space-first-badge {
  display: inline-block;
  font-size: 9px;
  background: #ff8c00;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.space-badge {
  display: inline-block;
  font-size: 9px;
  background: #00bfff;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.broken-badge {
  display: inline-block;
  font-size: 9px;
  background: #ff4500;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.no-premium-badge {
  display: inline-block;
  font-size: 9px;
  background: #808080;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.premium-badge {
  display: inline-block;
  font-size: 9px;
  background: #ffd700;
  color: #1a1a1a;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 500;
}

.stock-name {
  display: inline-block;
  padding: 2px 6px;
  background: rgba(240, 192, 64, 0.8);
  color: #1a1a1a;
  border-radius: 3px;
  font-weight: 500;
  font-size: 11px;
  max-width: calc(var(--cell-width, 80px) - 8px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stock-name.clickable {
  cursor: pointer;
}

.stock-name.clickable:hover {
  background: rgba(240, 192, 64, 1);
}

.cell.breakthrough .stock-name {
  background: rgba(248, 81, 73, 0.9);
  color: #fff;
}

.cell.median .stock-name {
  background: rgba(63, 185, 80, 0.9);
  color: #fff;
}

.cell.ice-point .stock-name {
  background: rgba(88, 166, 255, 0.9);
  color: #fff;
}

.cell.announcement .stock-name {
  background: rgba(168, 85, 247, 0.9);
  color: #fff;
}

.edit-hint {
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 10px;
  color: var(--text-tertiary);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
}

.cell:hover .edit-hint {
  opacity: 1;
}

.edit-hint:hover {
  color: var(--color-blue);
}

.fill-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  background: rgba(240, 192, 64, 0.5);
  border-radius: 50%;
  cursor: pointer;
}

.fill-dot:hover {
  background: rgba(240, 192, 64, 0.8);
}

.add-hint {
  display: inline-block;
  width: 16px;
  height: 16px;
  line-height: 14px;
  text-align: center;
  background: var(--bg-tertiary);
  color: var(--text-tertiary);
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.18s, background 0.18s, color 0.18s;
}

.add-hint.visible,
.cell:hover .add-hint {
  opacity: 1;
}

.add-hint:hover {
  background: var(--color-blue);
  color: #fff;
}

.empty-hint {
  text-align: center;
  padding: 40px;
  color: var(--text-tertiary);
  font-size: 13px;
}

/* 编辑弹窗 */
.edit-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.edit-dialog {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  width: 300px;
  max-width: 90vw;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-color);
  font-size: 13px;
  font-weight: 500;
}

.btn-close {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  font-size: 16px;
  line-height: 1;
}

.edit-body {
  padding: 16px;
  overflow-y: auto;
  flex: 1;
}

.tag-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.dynamic-tag-option {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 7px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  margin: 0;
}

.dynamic-tag-option:hover {
  border-color: var(--color-blue);
}

.tag-preview {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 3px;
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  flex-shrink: 0;
}

.tag-col .edit-row {
  margin-bottom: 8px;
}

.edit-row {
  margin-bottom: 12px;
}

.edit-row:last-child {
  margin-bottom: 0;
}

.edit-row label {
  display: block;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.edit-row input[type="text"],
.edit-row input[type="number"],
.stock-select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 13px;
}

.stock-select {
  cursor: pointer;
}

.edit-row input[type="checkbox"] {
  margin-right: 6px;
}

.edit-footer {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--border-color);
}

.edit-footer button {
  flex: 1;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 13px;
  white-space: nowrap;
}

.btn-secondary {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.btn-primary {
  background: var(--color-blue);
  color: #fff;
}

.btn-danger {
  background: rgba(248, 81, 73, 0.2);
  color: #f85149;
}

@media (max-width: 768px) {
  .theme-ladder-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .theme-stock-heading,
  .theme-stock-heading > div,
  .theme-count-heading,
  .theme-count-heading > div {
    align-items: flex-start;
    flex-direction: column;
  }

  .theme-height-count-grid {
    grid-template-columns: repeat(2, minmax(100px, 1fr));
  }

  .theme-meta-grid {
    grid-template-columns: 1fr;
  }

  .stair-table th,
  .stair-table td {
    height: 28px;
    font-size: 11px;
  }

  .stock-name {
    font-size: 10px;
  }
}
</style>
