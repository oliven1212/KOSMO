<script setup lang="ts">
import { ref } from 'vue';
import Back from '@/components/icons/Back.vue';
import type { GameAnswer } from '@/types/gameTypes';
import { getCountryNames } from '@/utils/countryData';

const dialogRef = ref<HTMLDialogElement | null>(null);
// The game's name and the round's answers, given by the page that opens the modal
const title = ref<string>('');
const answers = ref<GameAnswer[]>([]);
// Danish country names by code, only loaded when a round has country answers
const countryNames = ref<Record<string, string>>({});

// Opens the modal with a dark backdrop for one played round
async function open(gameTitle: string, roundAnswers: GameAnswer[]): Promise<void> {
    title.value = gameTitle;
    answers.value = roundAnswers;

    // Country answers are saved as codes like "DEU", so the names are loaded before the modal is shown
    const hasCountries = roundAnswers.some((answer: GameAnswer): boolean => {
        return typeof answer.correctAnswer === 'string';
    });

    if (hasCountries) {
        try {
            countryNames.value = await getCountryNames();
        } catch {
            // The map file could not be loaded, so the codes are shown instead of the names
        }
    }

    dialogRef.value?.showModal();
}

// Closes the modal
function close(): void {
    dialogRef.value?.close();
}

// Temperatures are stored as numbers and get "Grader" after them, country codes become the country's name
function formatAnswer(value: string | number): string {
    if (typeof value === 'number') {
        return `${value} Grader`;
    }

    return countryNames.value[value] ?? value;
}

// open is the only thing the parent can use, closing is handled in here
defineExpose({ open });
</script>

<template>
    <!-- The Esc key closes the dialog natively, so no extra handling is needed -->
    <dialog ref="dialogRef" class="modal px--4 py--4 studentGameResult">
        <div class="flex flex--just-between flex--align-center flex--gap-3">
            <h2 class="modal__title">{{ title }}</h2>
            <!-- A <button> and not CloseButton, since CloseButton is a link that changes route -->
            <button
                type="button"
                aria-label="Luk"
                class="button button--round button--danger button--drop-shadow studentGameResult__close"
                @click="close">
                <Back />
            </button>
        </div>

        <ul class="m--0 p--0 flex flex--column flex--gap-3 studentGameResult__list">
            <li v-for="(answer, index) in answers" :key="index" class="flex flex--column flex--gap-1">
                <span class="font--bold">{{ formatAnswer(answer.correctAnswer) }} Svar:</span>
                <span class="flex flex--align-center flex--gap-2">
                    <!-- Green when the student answered correctly, red when not -->
                    <span
                        class="studentGameResult__dot"
                        :class="{ 'studentGameResult__dot--wrong': answer.givenAnswer !== answer.correctAnswer }"
                    ></span>
                    {{ formatAnswer(answer.givenAnswer) }}
                </span>
            </li>
        </ul>
    </dialog>
</template>

<style scoped lang="scss">
@use '@/assets/scss/abstracts/colors' as c;

.studentGameResult {
    width: min(30vw, 90vw);

    &__close {
        flex-shrink: 0;
        width: 40px;
        height: 40px;
        margin-top: 0; // button--round adds a top margin, here it sits next to the title instead
        padding: 8px;
    }

    &__list {
        list-style: none;
    }

    &__dot {
        width: 0.7em;
        height: 0.7em;
        border-radius: 50%;
        background-color: c.$primary;

        &--wrong {
            background-color: c.$dangerButton;
        }
    }
}
</style>
