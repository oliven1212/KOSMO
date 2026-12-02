<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { CloseButton, StartButton } from '@/components/buttons';
import { Coins } from '@/components/icons';
import { REWARD_MONEY, REWARD_XP } from '@/data/rewards';
import type { Game } from '@/types/databaseTypes';

const router = useRouter();

const dialogRef = ref<HTMLDialogElement | null>(null);
// The game that is shown, given by the map when a task button is pressed
const stage = ref<Game | null>(null);
// How many turns the student's classroom plays the game with
const totalTurns = ref<number>(0);
// True when the student has finished the task and the teacher has not unlocked it again
const isLocked = ref<boolean>(false);

// Opens the modal with a dark backdrop for the given game
function open(target: Game, turns: number, locked = false): void {
    stage.value = target;
    totalTurns.value = turns;
    isLocked.value = locked;
    dialogRef.value?.showModal();
}

// Closes the modal
function close(): void {
    dialogRef.value?.close();
}

// Opens the task's game
async function onStart(): Promise<void> {
    if (!stage.value || isLocked.value) {
        return;
    }

    await router.push({ name: stage.value.routeName });
}

// open is the only thing the parent can use, closing and starting are handled in here
defineExpose({ open });
</script>

<template>
    <!-- The Esc key closes the dialog natively, so no extra handling is needed -->
    <dialog ref="dialogRef" class="modal p--4 stageSelect">
        <!-- Grid on a wrapper and not the <dialog>, since display: grid would show the dialog while it is closed -->
        <div v-if="stage" class="grid grid--gap-3 stageSelect__body">
            <!-- Title, close button and description as one block, the tall close button gives the space below the title -->
            <div>
                <div class="flex flex--just-between flex--align-center flex--gap-3">
                    <h2 class="modal__title stageSelect__text">{{ stage.title }}</h2>
                    <CloseButton class="stageSelect__close" @click="close" />
                </div>

                <p class="modal__text stageSelect__text">{{ stage.description }}</p>
            </div>

            <ul class="flex flex--wrap flex--gap-3 p--0 stageSelect__chips">
                <li class="stageSelect__chip">{{ totalTurns }} spørgsmål</li>
                <li class="flex flex--align-center flex--gap-1 stageSelect__chip">
                    Tjen op til {{ REWARD_MONEY }} <Coins />
                </li>
                <li class="stageSelect__chip">Tjen op til {{ REWARD_XP }} xp</li>
            </ul>

            <p v-if="isLocked" class="modal__text p--3 stageSelect__notice">
                Du har klaret den. Vil du prøve igen, skal din lærer låse den op.
            </p>

            <div class="flex flex--just-end">
                <StartButton :disabled="isLocked" class="stageSelect__start" @click="onStart" />
            </div>
        </div>
    </dialog>
</template>

<style scoped lang="scss">
@use '@/assets/scss/abstracts/colors' as c;

.stageSelect {
    width: min(672px, 90vw);

    // The grid gap does the spacing, so the elements' own margins are removed
    &__body > *,
    &__body h2,
    &__body p {
        margin: 0;
    }

    // Never wider than 80% of the modal; pretty wrapping, with balance as the fallback where pretty is not supported
    &__text {
        max-width: 80%;
        text-wrap: balance;
        text-wrap: pretty;
    }

    // 1.5 times one line of .modal__title (font-size 24px × line-height 1.3).
    // A fixed size, because the icon's own size would otherwise make the button grow the row
    &__close {
        flex-shrink: 0;
        width: 24px * 1.3 * 1.5;
        height: 24px * 1.3 * 1.5;
        padding: 8px;
    }

    &__chips {
        list-style: none;
    }

    &__chip {
        padding: 8px 20px;
        border-radius: 16px;
        background-color: c.$mapButton;
        font-weight: 700;

        svg {
            height: 1.2em;
        }
    }

    &__notice {
        border-radius: 24px;
        background-color: c.$achievementUnlocked;
    }

    &__start {
        width: 64px;
        height: 64px;
    }
}
</style>
