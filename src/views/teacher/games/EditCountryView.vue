<script setup lang="ts">
// Vue-værktøjer
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
// Router: classId står i adressen
import { useRoute } from 'vue-router';
// Layout og komponenter
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import { InfoModal, ListContainer } from '@/components';
import { AcceptButton } from '@/components/buttons';
import RemoveButton from '@/components/buttons/RemoveButton.vue';
// Regionerne, og logikken bag siden
import { regions } from '@/data/regions';
import { useCountryGameEditor } from '@/composables/useCountryGameEditor';

// Klassen der redigeres, fra adressen /teacher/games/editCountryView/:classId
const route = useRoute();
const classId = String(route.params.classId);

// Al logikken ligger i composablen, viewet henter kun det templaten bruger
const {
    regionIds, random, randomTurns, dropdownOpen, isLoading, isSaving, errorMessage, savedMessage,
    availableCountries, selectedCountries, dropdownCountries, canSave,
    toggleRegion, addCountry, removeCountry, selectRandom, removeRandom, save,
} = useCountryGameEditor(classId);

// Wrapperen om dropdown'en, bruges til at se om et klik var udenfor
const dropdownRef = ref<HTMLElement | null>(null);
// Selve listen, bruges til at scrolle den ind i billedet
const listRef = ref<HTMLElement | null>(null);

// Åbn eller luk dropdown'en
async function toggleDropdown(): Promise<void> {
    // Skift mellem åben og lukket
    dropdownOpen.value = !dropdownOpen.value;

    // Når den åbner, vent til listen findes, og scrol den ind i billedet (listen svæver og kan ligge under kanten)
    if (dropdownOpen.value) {
        await nextTick();
        listRef.value?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
}

// Luk dropdown'en ved klik udenfor den
function closeOnOutsideClick(event: MouseEvent): void {
    // composedPath() er læst da klikket skete, så det virker også hvis elementet er fjernet fra siden i mellemtiden
    if (dropdownRef.value && !event.composedPath().includes(dropdownRef.value)) {
        dropdownOpen.value = false;
    }
}

// Lyt efter klik udenfor, når siden er klar
onMounted((): void => {
    document.addEventListener('click', closeOnOutsideClick);
});

// Fjern lytteren igen, når siden forlades
onBeforeUnmount((): void => {
    document.removeEventListener('click', closeOnOutsideClick);
});
</script>

<template>
    <TeacherLayout>
        <!-- Eksplicit størrelse (class editCountry), så modalen får en højde og kun indholdet scroller, ikke siden -->
        <!-- The back button leads to the teacher menu for this class -->
        <InfoModal
            title="Rediger Landespil"
            class="editCountry"
            :close-to="{ name: 'teacher-menu', params: { classId } }"
        >
            <p v-if="isLoading">Henter indstillinger...</p>

            <template v-else>
                <h2 class="editCountry__heading">Regioner</h2>
                <ListContainer :columns="2">
                    <!-- Én knap pr. region; grøn når den er valgt -->
                    <button
                        v-for="region in regions"
                        :key="region.id"
                        type="button"
                        class="pickerCard pickerCard--button"
                        :class="{ 'pickerCard--picked': regionIds.includes(region.id) }"
                        :aria-pressed="regionIds.includes(region.id)"
                        @click="toggleRegion(region.id)"
                    >
                        {{ region.label }}
                    </button>
                </ListContainer>

                <h2 class="editCountry__heading">Lande</h2>
                <!-- Uden region er der ingen lande at vælge imellem -->
                <p v-if="regionIds.length === 0">Vælg mindst én region først.</p>

                <ListContainer v-else :columns="2">
                    <!-- Dropdown: listen svæver over de andre kort og skubber dem ikke -->
                    <div ref="dropdownRef" class="dropdown">
                        <button
                            type="button"
                            class="pickerCard pickerCard--button"
                            :aria-expanded="dropdownOpen"
                            @click="toggleDropdown"
                        >
                            <span>Vælg land(e)</span>
                            <span class="chevron" :class="{ 'chevron--open': dropdownOpen }" aria-hidden="true"></span>
                        </button>

                        <div v-show="dropdownOpen" ref="listRef" class="dropdownList">
                            <!-- "Tilfældige" ligger øverst, men kun når den ikke allerede er valgt -->
                            <button
                                v-if="!random"
                                type="button"
                                class="pickerCard pickerCard--button"
                                @click="selectRandom"
                            >
                                Tilfældige (inden for valgte regioner)
                            </button>
                            <!-- De lande der kan vælges -->
                            <button
                                v-for="country in dropdownCountries"
                                :key="country.code"
                                type="button"
                                class="pickerCard pickerCard--button"
                                @click="addCountry(country.code)"
                            >
                                {{ country.name }}
                            </button>
                            <!-- Når alle lande er valgt -->
                            <p v-if="dropdownCountries.length === 0" class="dropdownList__empty">Alle lande er valgt.</p>
                        </div>
                    </div>

                    <!-- Kortet for "Tilfældige" med kryds til at fjerne det -->
                    <div v-if="random" class="pickerCard">
                        <span>Tilfældige (inden for valgte regioner)</span>
                        <RemoveButton label="Fjern tilfældige" class="pickerCard__remove" @click="removeRandom" />
                    </div>

                    <!-- Antal runder, kun ved tilfældige lande -->
                    <label v-if="random" class="pickerCard">
                        <span>Antal runder</span>
                        <input
                            v-model.number="randomTurns"
                            type="number"
                            min="1"
                            :max="availableCountries.length"
                            class="turnsInput"
                        />
                    </label>

                    <!-- De valgte lande, hver med et kryds -->
                    <div v-for="country in selectedCountries" :key="country.code" class="pickerCard">
                        <span>{{ country.name }}</span>
                        <RemoveButton
                            :label="`Fjern ${country.name}`"
                            class="pickerCard__remove"
                            @click="removeCountry(country.code)"
                        />
                    </div>
                </ListContainer>

                <!-- Fejl ved hentning eller gem -->
                <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
                <!-- Bekræftelse efter gem -->
                <p v-if="savedMessage" role="status">Indstillingerne er gemt.</p>
            </template>

            <!-- Den grønne knap nederst til højre, udenfor scroll-området (slottet findes i InfoModal) -->
            <template #actions>
                <AcceptButton
                    class="editCountry__accept"
                    aria-label="Gem indstillinger"
                    :disabled="!canSave || isSaving"
                    @click="save"
                />
            </template>
        </InfoModal>
    </TeacherLayout>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c; // farvevariabler

// Selve modalen
.editCountry {
    // Eksplicit størrelse, fordi modalen ellers ikke har en højde, og så kan indholdet ikke scrolle (som i HomeView)
    width: min(900px, calc(100vw - 48px));
    height: min(700px, calc(100vh - 48px));
    margin: auto;

    &__heading {
        margin: 0; // ingen ekstra luft, MenuModal har allerede gap
    }

    // Den grønne bekræft-knap, 82px som i designet
    &__accept {
        width: 82px;
        height: 82px;

        // Grå og ikke klikbar, indtil der kan gemmes
        &:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
    }
}

// Alle kort: regioner, lande og indstillinger
.pickerCard {
    display: flex;
    align-items: center;
    justify-content: space-between; // tekst til venstre, kryds eller pil til højre
    gap: 8px;
    padding: 8px 16px;
    border: none;
    border-radius: 12px;
    background-color: c.$modalDark;
    color: c.$secondary;
    font: inherit; // buttons og labels arver sidens skrifttype
    font-size: 20px;
    font-weight: 700;
    text-align: left;

    // Kort der kan klikkes på
    &--button {
        width: 100%;
        cursor: pointer;
    }

    // Valgt region
    &--picked {
        background-color: c.$achievementUnlocked;
    }
}

// Wrapper der gør, at listen kan placeres i forhold til knappen
.dropdown {
    position: relative; // referencepunkt for position: absolute på listen
}

// Selve listen: svæver under knappen, så den ikke skubber de andre kort
.dropdownList {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 0;
    z-index: 5; // over de kort der ligger nedenunder
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 16rem; // lange lister scroller indeni i stedet for at gøre modalen højere
    overflow-y: auto;
    padding: 8px;
    border-radius: 12px;
    background-color: c.$modalBackground;
    box-shadow: 0 4px 12px rgb(0 0 0 / 25%);

    &__empty {
        margin: 0;
        padding: 8px;
    }
}

// Pilen i dropdown-knappen, tegnet med CSS så den ikke kræver et ikon
.chevron {
    width: 0.6em;
    height: 0.6em;
    border-right: 3px solid currentcolor;
    border-bottom: 3px solid currentcolor;
    transform: rotate(45deg); // peger nedad
    transition: transform 0.2s;

    // Peger opad, når listen er åben
    &--open {
        transform: rotate(-135deg);
    }
}

// Størrelsen på krydset på valgte kort (RemoveButton bestemmer ikke selv sin størrelse)
.pickerCard__remove {
    width: 1.6em;
    height: 1.6em;
}

// Feltet til antal runder
.turnsInput {
    width: 4.5rem;
    padding: 4px 8px;
    border: none;
    border-radius: 8px;
    font: inherit;
    text-align: center;
}
</style>