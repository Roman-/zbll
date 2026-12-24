<script setup>
import {useModal} from "@/helpers/modal";

defineProps(['title', 'detail', 'confirmLabel'])
const emit = defineEmits(['confirm', 'close'])
const {modalElement, hide} = useModal(() => emit('close'))

const accept = () => {
  emit('confirm')
  hide()
}
</script>

<template>
  <div class="modal" ref="modalElement" tabindex="-1"
       aria-labelledby="confirm-title" aria-describedby="confirm-detail"
       @keydown.ctrl.z.prevent @keydown.meta.z.prevent
       @keydown.enter.self.prevent="!$event.repeat && accept()">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-body">
          <h5 id="confirm-title">{{ title }}</h5>
          <div id="confirm-detail">{{ detail }}</div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
            {{ $t("modal.cancel_btn") }}
          </button>
          <button type="button" class="btn btn-danger" @click="accept">
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
