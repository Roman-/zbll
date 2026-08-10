import {reactive, ref, watch} from 'vue'
import { defineStore } from 'pinia'

export const notesStorageKey = "zbllTrainerNotes"

export const useNotesStore = defineStore('notes', () => {
  const store = reactive(
      JSON.parse(localStorage.getItem(notesStorageKey)) || {}
  )

  watch(() => store, () => {
    localStorage.setItem(notesStorageKey, JSON.stringify(store))
  }, {deep: true})

  return {store}
});
