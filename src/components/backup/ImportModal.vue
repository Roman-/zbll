<script setup>
import {computed, onMounted, reactive, ref} from "vue";
import {Modal} from 'bootstrap'
import {applyBackup, formatBytes, jsonSize, parseBackup, typesInBackup} from "@/helpers/backup";

const props = defineProps(['closeCallback']);

const importModal = ref(null)

const backup = ref(null)
const fileError = ref(false)
const chosen = reactive({})

const availableTypes = computed(() => backup.value ? typesInBackup(backup.value) : [])
const chosenIds = computed(() => availableTypes.value.filter(type => chosen[type.id]).map(type => type.id))

const exportedAt = computed(() => {
  const date = new Date(backup.value?.exportedAt)
  return isNaN(date) ? null : date.toLocaleString()
})

onMounted(() => {
  const modal = new Modal(importModal.value)
  modal.show()
  importModal.value.addEventListener('hidden.bs.modal', props.closeCallback)
})

const onFileChosen = async event => {
  const file = event.target.files[0]
  backup.value = null
  fileError.value = false
  if (!file) {
    return
  }
  try {
    backup.value = parseBackup(await file.text())
  } catch (e) {
    console.error("import: cannot read backup file", e)
    fileError.value = true
    return
  }
  // everything the file contains is imported by default
  typesInBackup(backup.value).forEach(type => chosen[type.id] = true)
}

const onImportBtnClicked = () => {
  applyBackup(backup.value, chosenIds.value)
  // stores read localStorage on load only, so reload to pick the imported data up
  location.reload()
}
</script>

<template>
  <div class="modal" ref="importModal" tabindex="-1">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">{{ $t("backup.import_title") }}</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">
          <p class="text-secondary">{{ $t("backup.import_hint") }}</p>
          <input
              type="file"
              accept="application/json,.json"
              class="form-control mb-3"
              :aria-label="$t('backup.import_title')"
              @change="onFileChosen"/>

          <p v-if="fileError" class="text-danger">{{ $t("backup.invalid_file") }}</p>

          <template v-if="backup">
            <p v-if="exportedAt" class="text-secondary small">
              {{ $t("backup.exported_at") }}: {{ exportedAt }}
            </p>
            <div v-for="type in availableTypes" :key="type.id" class="d-flex align-items-center mb-2">
              <input
                  type="checkbox"
                  class="form-check-input mt-0 me-2"
                  v-model="chosen[type.id]"
                  :id="`import-${type.id}`"/>
              <label class="form-check-label flex-grow-1" :for="`import-${type.id}`">
                {{ $t(`backup.${type.id}`) }}
              </label>
              <span class="text-secondary small">{{ formatBytes(jsonSize(backup.data[type.id])) }}</span>
            </div>
            <p class="text-danger mt-3 mb-0">{{ $t("backup.import_warning") }}</p>
          </template>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
            {{ $t("backup.cancel_btn") }}
          </button>
          <button
              type="button"
              class="btn btn-primary"
              :disabled="chosenIds.length === 0"
              @click="onImportBtnClicked">
            <i class="bi bi-box-arrow-in-down me-1"></i>{{ $t("backup.import_btn") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
</style>
