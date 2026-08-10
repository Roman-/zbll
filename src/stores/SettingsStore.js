import {reactive, watch} from 'vue'
import {defineStore} from 'pinia'

export const fontsList = ["Roboto Mono", "Courier New", "Ubuntu Mono", "Arial", "Helvetica",
    "sans-serif", "Times", "serif",]

export const defaultSettings = {
    pictureView: "top",
    timerUpdate: "seconds",
    timerPrecision: 2,
    timerFont: fontsList[0],
    scrambleFontSize: 28,
    timerFontSize: 64,
    showHowTo: true,
    timerStartDelayMs: 100,
    scrambleAppendix: "None",
}

export const settingsStorageKey = "zbllTrainerSettings"

// stored settings may be empty, partial or from an older version, so they only
// override the defaults instead of replacing them
export const withDefaults = (stored) =>
    (typeof stored === "object" && stored !== null) ? {...defaultSettings, ...stored} : {...defaultSettings}

export const useSettingsStore = defineStore('settings', () => {
    const store = reactive(
        withDefaults(JSON.parse(localStorage.getItem(settingsStorageKey)))
    )

    const resetDefaults = () => {
        for (let key in defaultSettings) {
            store[key] = defaultSettings[key]
        }
    }

    watch(() => store, () => {
        localStorage.setItem(settingsStorageKey, JSON.stringify(store))
    }, {deep: true})

    return { resetDefaults, store }
});