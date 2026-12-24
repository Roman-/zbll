<script setup>
import {computed, ref} from "vue";
import {useModal} from "@/helpers/modal";
import {useSelectedStore} from "@/stores/SelectedStore";
import ZbllCard from "@/components/select_view/ZbllCard.vue";
import ZbllCaseInfo from "@/components/select_view/ZbllCaseInfo.vue";

const props = defineProps(['oll', 'coll', 'closeCallback']);
const {oll, coll, closeCallback} = props;
const selected = useSelectedStore();
const zbllKeys = selected.allZbllKeysArray.filter(k => k.startsWith(`${oll} ${coll}`))
const modalTitle = computed(() => {
  return oll + " • " + coll
      + " (" + selected.numZbllsInCollSelected(oll, coll)
      + "/" + zbllKeys.length + ")";
});

const zbllNames = zbllKeys.map(key => key.split(' ')[2])

const {modalElement} = useModal(closeCallback)

const allBtnClicked = () => {
  selected.removeColl(oll, coll) // remove all cases in case some were selected already
  selected.addColl(oll, coll)
}

const inspectingKey = ref(null)
</script>

<template>
  <div class="modal" ref="modalElement" tabindex="-1" :aria-label="modalTitle">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">{{ modalTitle }}</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">
          <div class="row gx-0">
            <div
                v-for="zbll in zbllNames" :key="zbll" class="col-3"
                @mouseenter="inspectingKey=`${oll} ${coll} ${zbll}`"
            >
              <ZbllCard :zbllKey="`${oll} ${coll} ${zbll}`"/>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" @click="allBtnClicked">
            {{ $t("zbll_select_card.all") }}
          </button>
          <button type="button" class="btn btn-secondary" @click="selected.removeColl(oll, coll);">
            {{ $t("zbll_select_card.none") }}
          </button>
          <button type="button" class="btn btn-primary" data-bs-dismiss="modal">
            {{ $t("zbll_select_card.done") }}
          </button>
        </div>
        <ZbllCaseInfo v-if="inspectingKey" :zbllKey="inspectingKey"/>
      </div>
    </div>
  </div>
</template>

<style scoped>
</style>
