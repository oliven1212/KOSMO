<!--
    TaskDescriptionModal

    Shows how a task is played: a title, why the game is played, and a short looping video.
    The written steps are folded away behind "Vis tekst", and everything can be read aloud.
    Without a video in the content, the steps are shown right away.
    Knows nothing about which game it is used in. The parent decides which text to show.

    Usage in the parent example:
        import { countryGameDescription } from '@/data/tasksTexts';

        const showDescription = ref(true);

        <TaskDescriptionModal
            v-if="showDescription"
            :content="countryGameDescription"
            :auto-speak="true"
            @close="showDescription = false"
        />

    Rules:
        - Always mount it with v-if, because it opens itself in onMounted.
        - content must be a complete TaskDescription (title and items), never an empty object.
        - @close must clear the parent's state, or the modal never disappears.
        - auto-speak reads everything aloud when it opens (use it when the game starts, not from the ? button).
-->

<script setup lang="ts">
// Bring in the Vue tools we use: computed (derived value), lifecycle hooks and ref (holds a value)
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { TtsButton, StartButton } from '@/components/buttons';
import type { TaskDescription } from '@/data/tasksTexts';
import { speak, stopSpeaking } from '@/utils/speech';

const props = defineProps<{
    /** The title, purpose, video and steps that are shown and read aloud */
    content: TaskDescription;
    /** Read everything aloud as soon as the modal opens */
    autoSpeak?: boolean;
}>();

// Declare the event we send UP to the parent
const emit = defineEmits<{
    /** The user pressed Start, the parent should remove the modal */
    close: [];
}>();

// Will hold the <dialog> element itself, null until it exists on the page
const dialogRef = ref<HTMLDialogElement | null>(null);

// Whether the written steps are unfolded. Without a video they are always shown
const showSteps = ref<boolean>(!props.content.video);

// Title, purpose and steps as one string for reading aloud
const spokenText = computed((): string => {
    return [props.content.title, props.content.purpose, ...props.content.items]
        .filter((part): part is string => Boolean(part))
        .join('. ');
});

// Runs once, right after the component has appeared on the page
onMounted((): void => {
    // Open the dialog as a modal (this gives the dark backdrop)
    dialogRef.value?.showModal();

    // Read aloud on its own, so the children know why and how the game is played
    if (props.autoSpeak) {
        speak(spokenText.value);
    }
});

// Stop talking when the modal disappears
onUnmounted((): void => {
    stopSpeaking();
});

// Runs when Start is clicked
function onClose(): void {
    // Tell the parent: please remove me
    emit('close');
}
</script>

<template>
    <!-- ref="dialogRef" connects this element to the dialogRef variable above -->
    <!-- @cancel.prevent stops the Esc key from closing it -->
    <dialog ref="dialogRef" class="modal taskDescriptionModal" @cancel.prevent>
        <p class="modal__title">
            {{ content.title }}
        </p>

        <!-- Why the game is played -->
        <p v-if="content.purpose" class="modal__text">
            {{ content.purpose }}
        </p>

        <!-- The demonstration: starts by itself, loops and has no sound (browsers only allow autoplay without sound) -->
        <video
            v-if="content.video"
            :src="content.video"
            class="taskDescriptionModal__video"
            autoplay
            loop
            muted
            playsinline
            aria-label="Video der viser, hvordan spillet spilles">
        </video>

        <!-- One <li> per item; the item text itself is the key (fine as long as no two items are identical) -->
        <ul v-if="showSteps" id="taskSteps" class="modal__list">
            <li v-for="item in content.items" :key="item">
                {{ item }}
            </li>
        </ul>

        <div class="modal__actions">
            <!-- spokenText is the title, purpose and steps joined into one string -->
            <TtsButton :text="spokenText" />

            <div class="taskDescriptionModal__right">
                <!-- Fold the written steps in and out (only needed when there is a video) -->
                <button
                    v-if="content.video"
                    type="button"
                    class="button button--rounded button--drop-shadow px--3 py--1 taskDescriptionModal__stepsButton"
                    aria-controls="taskSteps"
                    :aria-expanded="showSteps"
                    @click="showSteps = !showSteps">
                    {{ showSteps ? 'Skjul tekst' : 'Vis tekst' }}
                </button>
                <!-- @click falls through to the <button> inside StartButton -->
                <StartButton @click="onClose" />
            </div>
        </div>
    </dialog>
</template>

<style scoped lang="scss">
@use '@/assets/scss/abstracts/colors' as c;

.taskDescriptionModal {
    width: 672px;

    &__video {
        display: block;
        width: 100%;
        max-height: 40vh;   // so the steps and buttons still fit on screen when the text is unfolded
        object-fit: contain;
        border-radius: 16px;
        background-color: c.$modalDark;
    }

    &__right {
        display: flex;
        align-items: center;
        gap: 16px;
    }

    &__stepsButton {
        background-color: c.$modalDark;
        color: c.$secondary;
        font: inherit;
        font-weight: 700;
    }
}
</style>
