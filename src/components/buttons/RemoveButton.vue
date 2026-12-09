<!--
    RemoveButton

    Lille, rund, rød knap med et kryds. Til at fjerne ét element fra en liste (fx et valgt land).
    Den gør ingenting selv: forælderen tilføjer @click og bestemmer størrelsen.

    Brug:
        <RemoveButton label="Fjern Danmark" class="card__remove" @click="remove" />
-->

<script setup lang="ts">
// label læses op af skærmlæsere, da knappen kun har et ikon
withDefaults(defineProps<{
    label?: string; // beskrivelse af hvad knappen fjerner
}>(), {
    label: 'Fjern',
});
</script>

<template>
    <!-- En <button>, fordi den udfører en handling. Samme klasser som AcceptButton, men rød -->
    <button
        type="button"
        :aria-label="label"
        class="
        button
        button--round
        button--danger
        button--drop-shadow
        removeButton">
        <!-- Krydset tegnes her, så knappen ikke afhænger af en ekstern ikonfil. currentColor følger knappens tekstfarve -->
        <svg
            class="removeButton__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3.5"
            stroke-linecap="round"
            aria-hidden="true"
        >
            <path d="M6 6l12 12M18 6L6 18" />
        </svg>
    </button>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c; // farvevariabler

.removeButton {
    flex: none; // krympes ikke, når teksten ved siden af er lang
    display: grid;
    place-items: center; // krydset i midten
    padding: 0; // ellers æder knappens standard-padding af ikonets plads
    color: c.$white; // krydset er hvidt på den røde knap

    // Krydset fylder en del af knappen, så det passer uanset størrelse
    &__icon {
        width: 55%;
        height: auto;
    }
}
</style>