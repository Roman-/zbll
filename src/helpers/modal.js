import {onBeforeUnmount, onMounted, ref} from "vue";
import {Modal} from "bootstrap";

export const isModalOpen = () => document.body.classList.contains("modal-open")

// Each modal is mounted with v-if and removed when Bootstrap finishes hiding it.
export const useModal = onClose => {
  const modalElement = ref(null)
  let modal
  let opener

  onMounted(() => {
    if (isModalOpen()) {
      onClose()
      return
    }
    opener = document.activeElement
    modal = new Modal(modalElement.value)
    modalElement.value.addEventListener("hidden.bs.modal", onClose)
    modal.show()
  })

  onBeforeUnmount(() => {
    if (!modal) return
    modalElement.value.removeEventListener("hidden.bs.modal", onClose)
    // Navigation can unmount the view while the backdrop is still visible.
    modal.hide()
    modal.dispose()
    opener?.focus({preventScroll: true})
  })

  return {modalElement, hide: () => modal.hide()}
}
