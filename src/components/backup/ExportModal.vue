<script setup>
import {computed, reactive} from "vue";
import {useModal} from "@/helpers/modal";
import {buildBackup, dataTypes, downloadBackup, formatBytes, jsonSize} from "@/helpers/backup";

const props = defineProps(['closeCallback']);

const {modalElement, hide} = useModal(props.closeCallback)

// all data types are exported by default
const chosen = reactive(Object.fromEntries(dataTypes.map(type => [type.id, true])))

// nothing changes while the dialog is open, so the per-type sizes are computed once
const sizes = Object.fromEntries(dataTypes.map(type => [type.id, jsonSize(type.collect())]))

const chosenIds = computed(() => dataTypes.filter(type => chosen[type.id]).map(type => type.id))
const totalSize = computed(() => jsonSize(buildBackup(chosenIds.value)))

const onExportBtnClicked = () => {
  downloadBackup(buildBackup(chosenIds.value))
  hide()
}
</script>

<template>
  <div class="modal" ref="modalElement" tabindex="-1" :aria-label="$t('backup.export_title')">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">{{ $t("backup.export_title") }}</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">
          <p class="text-secondary">{{ $t("backup.export_hint") }}</p>
          <div v-for="type in dataTypes" :key="type.id" class="d-flex align-items-center mb-2">
            <input
                type="checkbox"
                class="form-check-input mt-0 me-2"
                v-model="chosen[type.id]"
                :id="`export-${type.id}`"/>
            <label class="form-check-label flex-grow-1" :for="`export-${type.id}`">
              {{ $t(`backup.${type.id}`) }}
            </label>
            <span class="text-secondary small">{{ formatBytes(sizes[type.id]) }}</span>
          </div>
        </div>
        <div class="modal-footer">
          <span class="flex-grow-1">{{ $t("backup.total_size") }}: {{ formatBytes(totalSize) }}</span>
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
            {{ $t("backup.cancel_btn") }}
          </button>
          <button
              type="button"
              class="btn btn-primary"
              :disabled="chosenIds.length === 0"
              @click="onExportBtnClicked">
            <i class="bi bi-box-arrow-up me-1"></i>{{ $t("backup.export_btn") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
</style>
