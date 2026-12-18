<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

interface LightboxImage {
  src: string
  alt: string
}

const props = defineProps<{
  modelValue: LightboxImage | null
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: LightboxImage | null): void
}>()

const closeButton = ref<HTMLButtonElement | null>(null)
let previousOverflow = ''
let locked = false

function close() {
  emit('update:modelValue', null)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

function unlockBody() {
  if (!locked || typeof document === 'undefined') return
  locked = false
  document.body.style.overflow = previousOverflow
  window.removeEventListener('keydown', onKeydown)
}

watch(
  () => props.modelValue,
  async (value) => {
    if (typeof document === 'undefined') return
    if (value) {
      if (!locked) {
        previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        locked = true
        window.addEventListener('keydown', onKeydown)
      }
      await nextTick()
      closeButton.value?.focus()
    } else {
      unlockBody()
    }
  },
)

onBeforeUnmount(() => {
  unlockBody()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox">
      <div
        v-if="modelValue"
        class="lightbox-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="图片预览"
        @click.self="close"
      >
        <button
          ref="closeButton"
          type="button"
          class="lightbox-close"
          aria-label="关闭图片预览"
          title="关闭（Esc）"
          @click="close"
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

        <figure class="lightbox-figure">
          <img class="lightbox-img" :src="modelValue.src" :alt="modelValue.alt" />
          <figcaption v-if="modelValue.alt" class="lightbox-caption">
            {{ modelValue.alt }}
          </figcaption>
        </figure>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 56px 24px 24px;
  background: rgba(8, 12, 24, 0.86);
  cursor: zoom-out;
}

.lightbox-close {
  position: fixed;
  top: 16px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.lightbox-close:hover {
  background: rgba(255, 255, 255, 0.24);
}

.lightbox-close:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.lightbox-figure {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  max-width: 100%;
  margin: 0;
  cursor: default;
}

.lightbox-img {
  max-width: min(92vw, 1200px);
  max-height: 82vh;
  border-radius: var(--radius);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.45);
  object-fit: contain;
}

.lightbox-caption {
  max-width: min(80vw, 720px);
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
}

.lightbox-enter-active,
.lightbox-leave-active {
  transition: opacity 0.15s ease;
}

.lightbox-enter-from,
.lightbox-leave-to {
  opacity: 0;
}
</style>
