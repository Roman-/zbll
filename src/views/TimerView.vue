<script setup>
import Scramble from "@/components/timer/Scramble.vue";
import Timer from "@/components/timer/Timer.vue";
import ResultCard from "@/components/timer/ResultCard.vue";
import StatsCard from "@/components/timer/StatsCard.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";
import {useI18n} from 'vue-i18n'
import {TimerState, useSessionStore} from "@/stores/SessionStore";
import {useRouter} from "vue-router";
import Settings from "@/components/Settings.vue";
import {computed, onMounted, onUnmounted, ref} from "vue";
import {useSelectedStore} from "@/stores/SelectedStore";
import {useSettingsStore} from "@/stores/SettingsStore"
import {usePresetsStore, starredName} from "@/stores/PresetStore";
import {useDisplayStore} from "@/stores/DisplayStore";
import {isModalOpen} from "@/helpers/modal";
import {msToHumanReadable} from "@/helpers/time_formatter";

const {t} = useI18n()
const router = useRouter();
const sessionStore = useSessionStore()
const settings = useSettingsStore()
const timerNotRunning = computed(() => sessionStore.timerState === TimerState.NOT_RUNNING)
const timerWrapClass = computed(() => timerNotRunning.value
        ? ("col-lg-8 col-5 " + ((displayStore.showSettings || displayStore.showStatistics) ? "align-self-start" : "h-100"))
        : "col-12")
const rightColumnClass = computed(() => timerNotRunning.value ? "col-lg-4 col-7 align-items-start" : "d-none")
const selectStore = useSelectedStore()
const presets = usePresetsStore()
const displayStore = useDisplayStore()

const confirmation = ref(null)

const confirmDeleteResult = () => {
  const index = sessionStore.observingResult
  const result = sessionStore.stats()[index]
  if (!timerNotRunning.value || !result) return

  const time = msToHumanReadable(result.ms, settings.store.timerPrecision)
  confirmation.value = {
    title: t("result_card.are_you_sure_to_delete"),
    detail: t("result_card.result_no", index + 1) + " · " + time,
    confirmLabel: t("result_card.delete_btn"),
    onConfirm: () => {
      if (sessionStore.stats()[index] === result) sessionStore.deleteResult(index)
    }
  }
}

const confirmClearSession = () => {
  const count = sessionStore.stats().length
  if (!timerNotRunning.value || !count) return

  confirmation.value = {
    title: t("stats_card.are_you_sure_to_clean"),
    detail: t("stats_card.n_solves", count),
    confirmLabel: t("stats_card.clear_btn_hint"),
    onConfirm: sessionStore.clearSession
  }
}

// global key events listener
const onGlobalKeyDown = event => {
  if (isModalOpen()) return

  if (sessionStore.timerState === TimerState.RUNNING) {
    event.preventDefault()
    sessionStore.stopTimer()
    return
  } else if (sessionStore.timerState !== TimerState.NOT_RUNNING) {
    return // don't allow actions like "delete time", "list times" etc. when timer's running
  }
  if (event.target.matches?.('input[type="number"], input[type="text"], textarea, select')) return

  // preventDefault() is done at the end
  const lastIndex = Math.max(0, sessionStore.stats().length - 1)
  const result = sessionStore.stats()[sessionStore.observingResult]
  if (event.key === "ArrowLeft") {
    sessionStore.observingResult = Math.max(0, sessionStore.observingResult - 1)
  } else if (event.key === "ArrowRight") {
    sessionStore.observingResult = Math.min(lastIndex, sessionStore.observingResult + 1)
  } else if (event.key === "Home") {
    sessionStore.observingResult = 0
  } else if (event.key === "End") {
    sessionStore.observingResult = lastIndex
  } else if (event.key === " ") {
    if (sessionStore.timerState === TimerState.NOT_RUNNING && sessionStore.currentScramble) {
      sessionStore.getTimerReady(settings.store.timerStartDelayMs)
    }
  } else if ((event.key === "Delete" && event.shiftKey) || (event.key === "d" && event.altKey)) {
    if (!event.repeat) confirmClearSession()
  } else if (event.key === "Delete" || (event.key === "z" && (event.altKey || event.ctrlKey))) {
    if (!event.repeat) confirmDeleteResult()
  } else if (event.key === "t" && event.altKey) {
    router.push('select')
  } else if (event.key === "r" && event.altKey) {
    sessionStore.startRecap()
  } else if (event.key === "s" && event.altKey && result) {
    selectStore.toggleSelected(result.key)
  } else if (event.key === "a" && event.altKey && result) {
    presets.toggleAddRemove(starredName, result.key)
  } else {
    return // do NOT prevent default
  }
  event.preventDefault()
}
const onGlobalKeyUp = (event) => {
  if (isModalOpen()) return
  if (sessionStore.timerState === TimerState.STOPPING) {
    sessionStore.timerState = TimerState.NOT_RUNNING
  } else if (event.key === " ") {
    if (sessionStore.timerState === TimerState.READY) {
      sessionStore.startTimer()
    } else if (sessionStore.timerState === TimerState.AWAITING_READY) {
      sessionStore.timerState = TimerState.NOT_RUNNING // reset
    }
  } else {
    return
  }
  event.preventDefault()
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('keyup', onGlobalKeyUp);
  sessionStore.timerState = TimerState.NOT_RUNNING
  sessionStore.observingResult = Math.max(sessionStore.stats().length - 1, 0)
});

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeyDown);
  window.removeEventListener('keyup', onGlobalKeyUp);
  sessionStore.timerState = TimerState.NOT_RUNNING
});

const onTimerTouchStart = event => {
  if (sessionStore.timerState === TimerState.RUNNING) {
    sessionStore.stopTimer()
  } else if (sessionStore.timerState === TimerState.NOT_RUNNING && sessionStore.currentScramble) {
    sessionStore.getTimerReady(settings.store.timerStartDelayMs)
  }
  event.preventDefault()
}

const onTimerTouchEnd = event => {
  if (sessionStore.timerState === TimerState.STOPPING) {
    sessionStore.timerState = TimerState.NOT_RUNNING
  } else if (sessionStore.timerState === TimerState.READY) {
    sessionStore.startTimer()
  } else if (sessionStore.timerState === TimerState.AWAITING_READY) {
    sessionStore.timerState = TimerState.NOT_RUNNING // reset
  }
  event.preventDefault()
}

</script>

<template>
  <div class="row flex-grow-1 p-0">
    <div class="d-flex flex-column">
      <div class="row no-gutters">
        <div class="col-12">
          <Scramble/>
        </div>
      </div>

      <div class="row flex-grow-1">

        <div
            class="d-flex flex-column p-0 timer_wrap"
            :class="timerWrapClass">
          <div
              class="flex-grow-1 d-flex align-items-center justify-content-center"
              @touchstart="onTimerTouchStart"
              @touchend="onTimerTouchEnd"
          >
            <Timer/>
          </div>
          <div v-if="displayStore.showSettings">
            <Settings/>
          </div>
          <div v-if="displayStore.showStatistics" class="d-sm-none d-block">
            <StatsCard @clear="confirmClearSession"/>
          </div>
        </div>

        <div
            :class="rightColumnClass">
          <div class="row my-2">
            <div class="col-12">
              <ResultCard v-if="sessionStore.stats()[sessionStore.observingResult]" @delete="confirmDeleteResult"/>
            </div>
          </div>
          <div class="row my-2 d-sm-block d-none">
            <div class="col-12">
              <StatsCard @clear="confirmClearSession"/>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <ConfirmModal v-if="confirmation" v-bind="confirmation" @close="confirmation = null"/>
</template>

<style scoped>
.timer_wrap {
  transition: width 0.1s ease-in-out;
}
</style>
