<script setup lang="ts">
import { ref } from 'vue';
import { Achievements, LockIcon } from '@/components/icons';
import { TtsButton } from '@/components/buttons';

defineProps<{
    title: string;
    description: string;
    unlocked?: boolean;   // opnået = grøn med pokal, ellers grå med lås
}>();

// Will hold the <dialog> element itself, null until it exists on the page
const dialogRef = ref<HTMLDialogElement | null>(null);

</script>

<template>
    <div class="achievementCard flex flex--just-between" :class="{ 'achievementCard--unlocked': unlocked }">
        <div class="achievementCard__content flex flex--gapcol-3">
            <span class="achievementCard__icon">
                <Achievements v-if="unlocked" class="achievementCard__symbol" />
                <LockIcon v-else class="achievementCard__symbol" />
            </span>
            <div>
                <h3 class="achievementCard__title">{{ title }}</h3>
                <p class="achievementCard__description">{{ description }}</p>
            </div>
        </div>
        <TtsButton ref="dialogRef" :text="title + '.' + description" class="achievement-tts flex--align-self-start"></TtsButton>
    </div>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;

.achievementCard {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 12px;
    background-color: c.$modalDark;
    color: c.$secondary;

    &--unlocked {
        background-color: c.$achievementUnlocked;
    }

    &__content {
        flex: 1; // tager den plads knappen ikke bruger
        min-width: 0; // tillader tekstombrydning inde i flex
    }

    &__icon {
        flex-shrink: 0;   // cirklen bliver ikke klemt, når teksten er lang
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background-color: c.$achievementLocked;
    }

    &--unlocked &__icon {
        background-color: c.$achievementTrophy;
    }

    &__symbol {
        width: 55%;
        height: auto;
    }

    &__title {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
    }

    &__description {
        margin: 0;
        font-size: 12px;
    }
}

.achievement-tts {
    flex-shrink: 0; // knappen må aldrig krympe, når teksten fylder mere
    height: 4vh; // samme højde som før
    aspect-ratio: 1; // bredden følger højden, så den altid er kvadratisk
    padding: 1%; // fjernet, så padding ikke æder af ikonets plads
}
</style>
