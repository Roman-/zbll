/*
* Export / import of everything the trainer keeps in localStorage, so that the data
* can be moved to another browser, or to the same app hosted on another domain.
*
* Stores read localStorage once, at module load, so an import writes the raw keys
* and the caller reloads the page afterwards.
*/
import {presetsStorageKey, withStarred} from "@/stores/PresetStore"
import {selectedStorageKey} from "@/stores/SelectedStore"
import {defaultSessionStore, legacyStatsKey, sessionStoreKey} from "@/stores/SessionStore"
import {settingsStorageKey, withDefaults} from "@/stores/SettingsStore"
import {notesStorageKey} from "@/stores/NotesStore"
import {darkNameKey, isDarkKey, lightNameKey} from "@/stores/ThemeStore"
import {localeStorageKey} from "@/locale"

export const backupFormat = "zbll-trainer-backup"
export const backupVersion = 1

const readJson = (key, fallback = null) => {
    const raw = localStorage.getItem(key)
    if (raw === null) {
        return fallback
    }
    try {
        return JSON.parse(raw) ?? fallback
    } catch (e) {
        console.error(`backup: cannot parse localStorage["${key}"]`, e)
        return fallback
    }
}

const writeJson = (key, value) => localStorage.setItem(key, JSON.stringify(value))

// themes and locale are stored as plain strings, not as JSON
const writeString = (key, value) => {
    if (typeof value === "string") {
        localStorage.setItem(key, value)
    }
}

/*
* The data types offered in the export / import dialogs. `id` is also the i18n key
* ("backup.<id>") and the key under which the data sits in the backup file.
*/
export const dataTypes = [
    {
        id: "presets",
        collect: () => ({
            presets: withStarred(readJson(presetsStorageKey)),
            selected: readJson(selectedStorageKey, []),
        }),
        apply: data => {
            // never drop the starred preset, even when importing an empty presets map
            if (data.presets) writeJson(presetsStorageKey, withStarred(data.presets))
            if (data.selected) writeJson(selectedStorageKey, data.selected)
        },
    },
    {
        id: "solves",
        collect: () => readJson(sessionStoreKey, {}).stats ?? readJson(legacyStatsKey, []),
        apply: stats => {
            if (!Array.isArray(stats)) return
            const session = {...defaultSessionStore(), ...readJson(sessionStoreKey, {})}
            session.stats = stats
            writeJson(sessionStoreKey, session)
        },
    },
    {
        id: "settings",
        collect: () => ({
            // the exporting browser may never have saved any settings, so export the
            // effective ones rather than an empty object
            settings: withDefaults(readJson(settingsStorageKey)),
            isDark: localStorage.getItem(isDarkKey),
            darkTheme: localStorage.getItem(darkNameKey),
            lightTheme: localStorage.getItem(lightNameKey),
            locale: localStorage.getItem(localeStorageKey),
        }),
        apply: data => {
            // an older or partial backup must not blank out settings it does not carry
            if (data.settings) writeJson(settingsStorageKey, withDefaults(data.settings))
            writeString(isDarkKey, data.isDark)
            writeString(darkNameKey, data.darkTheme)
            writeString(lightNameKey, data.lightTheme)
            writeString(localeStorageKey, data.locale)
        },
    },
    {
        id: "notes",
        collect: () => readJson(notesStorageKey, {}),
        apply: notes => writeJson(notesStorageKey, notes),
    },
]

const encoder = new TextEncoder()

// size in bytes of a value once serialized, same serialization as the exported file
export const jsonSize = value => encoder.encode(JSON.stringify(value)).length

export const formatBytes = bytes => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

// ids: array of dataTypes ids to include
export const buildBackup = ids => {
    const data = {}
    dataTypes.filter(type => ids.includes(type.id)).forEach(type => data[type.id] = type.collect())
    return {
        format: backupFormat,
        version: backupVersion,
        exportedAt: new Date().toISOString(),
        data,
    }
}

export const backupFileName = backup => `zbll-trainer-${backup.exportedAt.slice(0, 10)}.json`

export const downloadBackup = backup => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type: "application/json"}))
    const link = document.createElement("a")
    link.href = url
    link.download = backupFileName(backup)
    document.body.appendChild(link)
    link.click()
    link.remove()
    // give the browser time to start the download before the url goes away
    setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// throws if the text is not a backup file
export const parseBackup = text => {
    const backup = JSON.parse(text)
    if (backup?.format !== backupFormat || typeof backup.data !== "object" || backup.data === null) {
        throw new Error("not a ZBLL trainer backup file")
    }
    return backup
}

// data types present in a parsed backup file
export const typesInBackup = backup =>
    dataTypes.filter(type => backup.data[type.id] !== undefined && backup.data[type.id] !== null)

// ids: array of dataTypes ids to restore; the caller is expected to reload the page
export const applyBackup = (backup, ids) => {
    typesInBackup(backup)
        .filter(type => ids.includes(type.id))
        .forEach(type => type.apply(backup.data[type.id]))
}
