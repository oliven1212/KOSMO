<script setup lang="ts">
import { TtsButton } from '@/components/buttons'; // oplæsningsknap

defineProps<{
    /** Overskriften: vises på skærmen OG læses op, hvis tts er slået til */
    title: string;
    /** Slå oplæsningsknappen til (valgfri, så den kun vises de steder, hvor du vil have den) */
    tts?: boolean;
}>();
</script>

<template>
    <header class="header">
        <!-- Knappen vises kun hvis tts er slået til OG der er noget at læse op -->
        <TtsButton v-if="tts" :text="title" />
        <h2 class="header__title">
            <!-- Slot som fallback: bruges title ikke, vises slot-indholdet i stedet -->
            {{ title }}
        </h2>
    </header>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as *;
@use '@/assets/scss/abstracts/fonts' as *;
@use '@/assets/scss/abstracts/sizes' as *;

.header {
    width: 100%;
    height: $topBarHeight; // samme højde som XP-baren
    box-sizing: border-box;

    position: relative;
    z-index: 10;

    display: flex;
    align-items: center;
    gap: 12px; // afstand mellem knap og titel (ellers klistrer de sammen)
    padding: 0 24px;

    background-color: $modalBackground;
    border: 3px solid $modalStroke;
    border-radius: 24px;

    &__title {
        margin: 0;
        font-family: 'Baloo 2', sans-serif;
        font-weight: 700;
        font-size: 22px;
        color: $secondary;
    }
}
</style>