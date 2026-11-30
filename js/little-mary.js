// ==================== 🎰 懷舊小瑪莉機台 (使用 ★ 星幣遊玩) ====================
// 由原 little-mary-game 移植為 Vue 組件。CREDIT 直接使用勇者的星幣：
// 押注時立即扣星幣，退幣/得分入袋時退回或加回星幣。

// 8 門押注 (賠率已比原機台下修 20%，搭配下方權重，每一門的長期回收率約 91%，避免星幣無限膨脹)
const LM_BET_ITEMS = [
  { key: 'BAR',    name: 'BAR', odds: 80, icon: 'BAR', isBar: true },
  { key: 'SEVEN',  name: '77',  odds: 32, icon: '7️⃣' },
  { key: 'STAR',   name: '雙星', odds: 24, icon: '⭐⭐' },
  { key: 'MELON',  name: '西瓜', odds: 16, icon: '🍉' },
  { key: 'BELL',   name: '鈴鐺', odds: 16, icon: '🔔' },
  { key: 'LEMON',  name: '檸檬', odds: 12, icon: '🍋' },
  { key: 'ORANGE', name: '橘子', odds: 8,  icon: '🍊' },
  { key: 'APPLE',  name: '蘋果', odds: 4,  icon: '🍎' }
];

// 24 格盤面 (順時針：上排左→右、右排上→下、下排右→左、左排下→上)
const LM_BOARD = [
  { type: 'ORANGE', mult: 1,    weight: 42, bulb: 'bulb-bottom' },
  { type: 'BELL',   mult: 1,    weight: 22, bulb: 'bulb-bottom' },
  { type: 'BAR',    mult: 0.5,  weight: 12, label: '50',  bulb: 'bulb-bottom' },
  { type: 'BAR',    mult: 1,    weight: 4,  label: '100', bulb: 'bulb-bottom' },
  { type: 'APPLE',  mult: 1,    weight: 46, bulb: 'bulb-bottom' },
  { type: 'APPLE',  mult: 0.4,  weight: 38, label: 'x2', bulb: 'bulb-bottom' },
  { type: 'LEMON',  mult: 1,    weight: 29, bulb: 'bulb-bottom' },
  { type: 'MELON',  mult: 1,    weight: 38, bulb: 'bulb-left' },
  { type: 'MELON',  mult: 0.15, weight: 83, label: 'x3', bulb: 'bulb-left' },
  { type: 'ONCE',   mult: 0,    weight: 22, bulb: 'bulb-left' },
  { type: 'APPLE',  mult: 1,    weight: 46, bulb: 'bulb-left' },
  { type: 'ORANGE', mult: 0.3,  weight: 54, label: 'x3', bulb: 'bulb-left' },
  { type: 'ORANGE', mult: 1,    weight: 42, bulb: 'bulb-top' },
  { type: 'BELL',   mult: 1,    weight: 22, bulb: 'bulb-top' },
  { type: 'SEVEN',  mult: 0.1,  weight: 76, label: 'x3', bulb: 'bulb-top' },
  { type: 'SEVEN',  mult: 1,    weight: 17, bulb: 'bulb-top' },
  { type: 'APPLE',  mult: 1,    weight: 46, bulb: 'bulb-top' },
  { type: 'LEMON',  mult: 0.2,  weight: 46, label: 'x3', bulb: 'bulb-top' },
  { type: 'LEMON',  mult: 1,    weight: 29, bulb: 'bulb-top' },
  { type: 'STAR',   mult: 1,    weight: 26, bulb: 'bulb-right' },
  { type: 'STAR',   mult: 0.1,  weight: 75, label: 'x3', bulb: 'bulb-right' },
  { type: 'ONCE',   mult: 0,    weight: 22, bulb: 'bulb-right' },
  { type: 'APPLE',  mult: 1,    weight: 46, bulb: 'bulb-right' },
  { type: 'BELL',   mult: 0.15, weight: 40, label: 'x3', bulb: 'bulb-right' }
];

const LM_GRID_POS = [
  [1,1],[1,2],[1,3],[1,4],[1,5],[1,6],[1,7],
  [2,7],[3,7],[4,7],[5,7],[6,7],
  [7,7],[7,6],[7,5],[7,4],[7,3],[7,2],[7,1],
  [6,1],[5,1],[4,1],[3,1],[2,1]
];

const LM_BET_UNIT = 1;      // 每點一下押 1 ★
const LM_MAX_PER_SLOT = 99; // 每門押注上限

// 復古街機音效引擎
class LmArcadeAudio {
  constructor() { this.ctx = null; }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  playTone(freq, type = 'square', duration = 0.08, startTime = null, volume = 0.1) {
    try {
      if (!this.init()) return;
      const now = startTime || this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (e) {}
  }
  now() { return this.init() ? this.ctx.currentTime : 0; }
  playBet() {
    const t = this.now();
    this.playTone(987.77, 'square', 0.04, t, 0.08);
    this.playTone(1318.51, 'square', 0.09, t + 0.04, 0.08);
  }
  playStep(step, total) {
    this.playTone(420 + Math.sin((step / total) * Math.PI) * 480, 'triangle', 0.035, null, 0.15);
  }
  playWin(big = false) {
    const t = this.now();
    const notes = big
      ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone(f, 'square', i === notes.length - 1 ? 0.25 : 0.07, t + i * 0.08, 0.12));
  }
  playOnceMore() {
    const t = this.now();
    [587.33, 880, 1174.66].forEach((f, i) => this.playTone(f, 'square', 0.08, t + i * 0.07, 0.12));
  }
  playLose() {
    try {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.25);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }
  playGambleTick(step) {
    this.playTone(step % 2 === 0 ? 880 : 1174.66, 'square', 0.03, null, 0.08);
  }
  playGambleLose() {
    const t = this.now();
    [392, 349.23, 329.63, 261.63].forEach((f, i) => this.playTone(f, 'sawtooth', 0.11, t + i * 0.09, 0.12));
  }
}
const lmSfx = new LmArcadeAudio();

const LittleMaryGame = {
  name: 'LittleMaryGame',
  // userId：此局所屬勇者，避免轉盤途中切換使用者時把星幣算到別人身上
  props: ['stars', 'userId'],
  emits: ['change-stars'],
  setup(props, { emit }) {
    const { ref, reactive, computed, onBeforeUnmount } = Vue;

    const betItems = LM_BET_ITEMS;
    const board = LM_BOARD.map((cell, idx) => ({
      ...cell,
      idx,
      row: LM_GRID_POS[idx][0],
      col: LM_GRID_POS[idx][1],
      info: LM_BET_ITEMS.find(b => b.key === cell.type) || null
    }));

    const bets = reactive(Object.fromEntries(LM_BET_ITEMS.map(b => [b.key, 0])));
    let lastBets = null;
    const currentIndex = ref(0);
    const isRunning = ref(false);
    const isGambling = ref(false);
    const pendingWin = ref(0);
    const gambleNumber = ref('0');
    const status = ref(`點擊下方水果欄押注！每下 ${LM_BET_UNIT} ★`);
    let pendingTarget = null; // 跑燈途中的開獎結果 (離開頁面時用來補結算)

    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    };
    let gambleInterval = null;

    const totalBet = computed(() => Object.values(bets).reduce((a, b) => a + b, 0));
    const inGamblePhase = computed(() => pendingWin.value > 0 || isGambling.value);

    const changeStars = (delta) => {
      if (delta) emit('change-stars', { userId: props.userId, delta });
    };

    const placeBet = (key) => {
      if (isRunning.value || inGamblePhase.value) return;
      if ((props.stars || 0) < LM_BET_UNIT) {
        status.value = '❌ 星幣不足！快去背單字賺星幣吧！';
        return;
      }
      if (bets[key] + LM_BET_UNIT > LM_MAX_PER_SLOT) return;
      lmSfx.playBet();
      changeStars(-LM_BET_UNIT);
      bets[key] += LM_BET_UNIT;
    };

    const refundBets = () => {
      const total = totalBet.value;
      Object.keys(bets).forEach(k => { bets[k] = 0; });
      changeStars(total);
      return total;
    };

    const clearBets = () => {
      if (isRunning.value || inGamblePhase.value) return;
      if (refundBets() > 0) {
        lmSfx.playTone(400, 'triangle', 0.08);
        status.value = '已退幣，星幣退回！';
      }
    };

    const getWeightedTarget = () => {
      const total = LM_BOARD.reduce((s, c) => s + c.weight, 0);
      let r = Math.floor(Math.random() * total);
      for (let i = 0; i < LM_BOARD.length; i++) {
        if (r < LM_BOARD[i].weight) return i;
        r -= LM_BOARD[i].weight;
      }
      return 0;
    };

    const computeWin = (targetIndex) => {
      const cell = LM_BOARD[targetIndex];
      const info = LM_BET_ITEMS.find(b => b.key === cell.type);
      return { cell, info, win: Math.round(bets[cell.type] * info.odds * cell.mult) };
    };

    const startGame = (isFreeSpin = false) => {
      if (isRunning.value && !isFreeSpin) return;
      if (inGamblePhase.value) return;

      if (!isFreeSpin) {
        // 沒押注時自動沿用上一局押注 (續押)
        if (totalBet.value === 0 && lastBets) {
          const lastTotal = Object.values(lastBets).reduce((a, b) => a + b, 0);
          if (lastTotal > 0 && (props.stars || 0) >= lastTotal) {
            Object.assign(bets, lastBets);
            changeStars(-lastTotal);
            lmSfx.playBet();
          }
        }
        if (totalBet.value === 0) {
          status.value = '請先點擊下方欄位押注！';
          return;
        }
        lastBets = { ...bets };
      }

      isRunning.value = true;
      status.value = isFreeSpin ? '🔥 ONCE MORE 免費再轉！' : '開獎跑燈中...';

      const targetIndex = getWeightedTarget();
      pendingTarget = targetIndex;
      const rounds = isFreeSpin ? 2 : 3;
      const totalSteps = rounds * 24 + ((targetIndex - currentIndex.value + 24) % 24);
      let step = 0;

      const runStep = () => {
        currentIndex.value = (currentIndex.value + 1) % 24;
        lmSfx.playStep(step, totalSteps);
        step++;
        if (step < totalSteps) {
          let delay = 32;
          const remain = totalSteps - step;
          if (step < 8) delay = 140 - step * 14;
          else if (remain < 12) delay = 38 + Math.pow(12 - remain, 2) * 3;
          later(runStep, delay);
        } else {
          settleGame(targetIndex);
        }
      };
      runStep();
    };

    const settleGame = (targetIndex) => {
      const cell = LM_BOARD[targetIndex];
      if (cell.type === 'ONCE') {
        lmSfx.playOnceMore();
        status.value = '✨ 中 ONCE MORE！免費送燈一次！';
        later(() => startGame(true), 900);
        return;
      }

      const { info, win } = computeWin(targetIndex);
      pendingTarget = null;
      Object.keys(bets).forEach(k => { bets[k] = 0; });
      isRunning.value = false;

      if (win > 0) {
        pendingWin.value = win;
        lmSfx.playWin(info.odds * cell.mult >= 24);
        if (win >= 50 && window.confetti) confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        gambleNumber.value = '?';
        status.value = `🎉 中獎 ${win} ★！要「比倍」還是「得分」？`;
      } else {
        lmSfx.playLose();
        status.value = `開出【${info.name}】，再接再厲！`;
      }
    };

    const playGamble = (guess) => {
      if (isGambling.value || pendingWin.value <= 0) return;
      isGambling.value = true;
      const finalNum = Math.floor(Math.random() * 14) + 1;
      let tick = 0;
      status.value = guess === 'SMALL' ? '比倍押注：小 (1~7)' : '比倍押注：大 (8~14)';

      gambleInterval = setInterval(() => {
        gambleNumber.value = String(Math.floor(Math.random() * 14) + 1);
        lmSfx.playGambleTick(tick);
        tick++;
        if (tick >= 20) {
          clearInterval(gambleInterval);
          gambleInterval = null;
          gambleNumber.value = String(finalNum);
          evaluateGamble(guess, finalNum);
        }
      }, 60);
    };

    const evaluateGamble = (guess, finalNum) => {
      const isSmall = finalNum <= 7;
      const won = (guess === 'SMALL') === isSmall;
      if (won) {
        pendingWin.value *= 2;
        lmSfx.playWin(false);
        status.value = `開出 ${finalNum} 猜中翻倍！繼續比倍或得分？`;
        isGambling.value = false;
      } else {
        lmSfx.playGambleLose();
        status.value = `開出 ${finalNum}，比倍失敗歸零！`;
        pendingWin.value = 0;
        later(() => { isGambling.value = false; gambleNumber.value = '0'; }, 1300);
      }
    };

    const collectWin = () => {
      if (isGambling.value) return;
      if (pendingWin.value > 0) {
        lmSfx.playBet();
        changeStars(pendingWin.value);
        status.value = `💰 ${pendingWin.value} ★ 已入袋！點擊押注或按開始續押`;
        pendingWin.value = 0;
      }
      gambleNumber.value = '0';
    };

    // 離開小瑪莉頁面 / 切換勇者時：退回未開獎押注、補結算跑燈中的局、自動收下未入袋獎金
    onBeforeUnmount(() => {
      timers.forEach(id => clearTimeout(id));
      timers.clear();
      if (gambleInterval) {
        clearInterval(gambleInterval);
        gambleInterval = null;
        // 比倍數字還在跳：視同未比倍，原獎金入袋
      }
      if (isRunning.value) {
        let target = pendingTarget;
        while (target === null || LM_BOARD[target].type === 'ONCE') target = getWeightedTarget();
        const { win } = computeWin(target);
        changeStars(win);
        Object.keys(bets).forEach(k => { bets[k] = 0; });
      } else if (totalBet.value > 0) {
        refundBets();
      }
      if (pendingWin.value > 0) changeStars(pendingWin.value);
    });

    return {
      betItems, board, bets, currentIndex, isRunning, isGambling, pendingWin,
      gambleNumber, status, totalBet, inGamblePhase, betUnit: LM_BET_UNIT,
      placeBet, clearBets, startGame, playGamble, collectWin
    };
  },
  template: `
    <div class="lm-root">
      <div class="lm-cabinet">
        <div class="lm-top-led-panel">
          <div class="lm-led-box">
            <div class="lm-led-label">BONUS-WIN</div>
            <div class="lm-led-screen">{{ pendingWin }}</div>
          </div>
          <div class="lm-led-box">
            <div class="lm-led-label">★ CREDIT</div>
            <div class="lm-led-screen">{{ stars || 0 }}</div>
          </div>
        </div>

        <div class="lm-board">
          <div v-for="cell in board" :key="cell.idx"
               class="lm-cell" :class="{ active: currentIndex === cell.idx }"
               :style="{ gridRow: cell.row, gridColumn: cell.col }">
            <div v-if="cell.type === 'ONCE'" class="lm-cell-once">ONCE<br>MORE</div>
            <div v-else-if="cell.type === 'BAR'" class="lm-cell-bar">BAR<br>{{ cell.label }}<br>BAR</div>
            <template v-else>
              <span v-if="cell.label" class="lm-cell-tag">{{ cell.label }}</span>
              <div class="lm-cell-icon">{{ cell.info.icon }}</div>
            </template>
            <div class="lm-led-bulb" :class="cell.bulb"></div>
          </div>

          <div class="lm-center-art">
            <div class="lm-retro-title">小瑪莉</div>
            <div class="lm-center-emoji">🍄🐢💎</div>
            <div class="lm-center-gamble-led">{{ gambleNumber }}</div>
            <div class="lm-status-banner">{{ status }}</div>
          </div>
        </div>

        <div class="lm-bet-strip">
          <div v-for="item in betItems" :key="item.key"
               class="lm-bet-slot" :class="{ 'has-bet': bets[item.key] > 0 }"
               @click="placeBet(item.key)">
            <div class="lm-odds-badge">{{ item.odds }}</div>
            <div v-if="item.isBar" class="lm-slot-bar-mini">BAR<br>BAR</div>
            <div v-else class="lm-slot-icon">{{ item.icon }}</div>
            <div class="lm-slot-bet-num">{{ bets[item.key] }}</div>
          </div>
        </div>
      </div>

      <div v-if="!inGamblePhase" class="lm-arcade-buttons">
        <button class="lm-arc-btn lm-btn-clear" :disabled="isRunning" @click="clearBets">退幣清除</button>
        <button class="lm-arc-btn lm-btn-start" :disabled="isRunning" @click="startGame()">開始 (START)</button>
      </div>
      <div v-else class="lm-arcade-buttons">
        <button class="lm-arc-btn lm-btn-small" :disabled="isGambling" @click="playGamble('SMALL')">猜小 (1~7)</button>
        <button class="lm-arc-btn lm-btn-big" :disabled="isGambling" @click="playGamble('BIG')">猜大 (8~14)</button>
        <button class="lm-arc-btn lm-btn-collect" :disabled="isGambling" @click="collectWin">得分入袋</button>
      </div>
      <p class="lm-hint">每點一次押 {{ betUnit }} ★ · 中途離開會自動退回押注並收下獎金</p>
    </div>
  `
};
