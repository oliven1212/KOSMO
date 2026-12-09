<script setup lang="ts">
// Import the cleanup hook from vue
import { onUnmounted } from 'vue';
// Import the icon, the button only places it and doesn't draw anything itself
import { Speaker } from '@/components/icons';
// The shared read-aloud helpers, so every place speaks the same way
import { speak, stopSpeaking } from '@/utils/speech';

// The data the parent must give us
const props = defineProps<{
    /** The sentence that is read aloud when the button is clicked */
    text: string;
}>();

// Runs when the button is clicked
function onSpeak(): void {
    speak(props.text);
}

// Runs when the button is removed from the page
onUnmounted((): void => {
    // Stop speech so it doesn't keep talking after the button is gone
    stopSpeaking();
});
</script>

<template>
    <!-- Same classes as StartButton, only the background differs: button--tts gives the read-aloud colour -->
    <button type="button" class="button button--round button--tts button--drop-shadow ttsButton" aria-label="Læs op" @click="onSpeak">
        <!-- aria-hidden hides the picture from screen readers, the label above does the talking -->
        <Speaker aria-hidden="true" />
    </button>
</template>

<style scoped lang="scss">
/* Visible outline when using the keyboard */
.ttsButton:focus-visible {
    outline: 3px solid #1a3040;
    outline-offset: 4px;
    border-radius: 50%;
}
</style>