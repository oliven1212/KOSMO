<script setup lang="ts">
// The whole game (rules, Leaflet map, texts and modals) lives in the composable, so the view only shows it
import { useFindCountry } from '@/composables/useFindCountry';
import { countryGameDescription } from '@/data/tasksTexts';
// Import the header, the exit button and the loading screen
import HeaderElement from '@/components/HeaderElement.vue';
import { ExitButton } from '@/components/buttons';
import LoadingLayout from '@/layouts/LoadingLayout.vue';
// Import the four modals
import TaskDescriptionModal from '@/components/modals/TaskDescriptionModal.vue';
import TaskConfirmationModal from '@/components/modals/TaskConfirmationModal.vue';
import TaskResultModal from '@/components/modals/TaskResultModal.vue';
import QuizResultModal from '@/components/modals/QuizResultModal.vue';

// 'map' is the id of the element Leaflet draws into (see the template)
const {
    phase, totalTurns, correctCount, lastAnswerCorrect, coins, xp,
    headerText, headerSpeech, resultFact,
    showDescription, speakOnOpen, showQuizResult, openDescription,
    cancelSelection, confirmSelection, nextTurn,
} = useFindCountry('map');
</script>

<template>
    <!-- Loading screen with fun facts on top; the map is built and loads its countries underneath -->
    <LoadingLayout @done="openDescription(true)">
        <!-- Wrapper pinned to the window: the map fills it and the header floats on top -->
        <div class="game">
            <!-- The element Leaflet draws into, filling the whole screen -->
            <div id="map" class="game__map"></div>

            <!-- Floating bar on top of the map with the exit button, the header and the instructions button -->
            <div class="game__top">
                <!-- Asks "are you sure?" before going back to the map -->
                <ExitButton class="game__exit" />
                <!-- The premade header; the text goes in its slot -->
                <HeaderElement class="game__header" :title="headerText" :tts="true" :ttsText="headerSpeech">
                </HeaderElement>
                <!-- Small button that reopens the instructions -->
                <button type="button" class="game__help" aria-label="Vis opgaven" @click="openDescription(false)">
                    ?
                </button>
            </div>

            <!-- Instructions: open at the start, and again from the button above -->
            <TaskDescriptionModal v-if="showDescription" :content="countryGameDescription" :auto-speak="speakOnOpen"
                @close="showDescription = false" />

            <!-- Confirmation: says nothing about the country, the neutral highlight on the map is the only hint -->
            <TaskConfirmationModal v-if="phase === 'confirming'" text="Er du sikker på dit valg?"
                @confirm="confirmSelection" @close="cancelSelection" />

            <!-- Result of one turn; the answer and the fact are set before it appears -->
            <TaskResultModal v-if="phase === 'result'" :is-correct="lastAnswerCorrect" :fact="resultFact"
                @close="nextTurn" />

            <!-- Summary after the last turn -->
            <QuizResultModal v-if="showQuizResult" :max-tasks="totalTurns" :correct-tasks="correctCount"
                :coins-gotten="coins" :xp-gotten="xp" />
        </div>
    </LoadingLayout>
</template>

<style scoped lang="scss">
// Bring in the project's colour, size and z-index variables
@use 'sass:color';
@use '@/assets/scss/abstracts/colors' as *;
@use '@/assets/scss/abstracts/sizes' as *;
@use '@/assets/scss/abstracts/z-index' as *;

// Pin the game to the visible window so the page never scrolls
.game {
    position: fixed;
    inset: 0;
}

// The map fills the whole screen; the z-index creates a stacking context, which keeps
// Leaflet's own layers (up to about 700) from climbing above the header
.game__map {
    position: absolute;
    inset: 0;
    z-index: $z-map;
    background: $background;
}

// The floating bar, centred at the top and above the map
.game__top {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: $z-header;
    display: flex;
    align-items: center;
    gap: 12px;
    width: calc(100% - 24px);
    max-width: 1275px;
    // Clicks and drags in the empty space pass through to the map
    pointer-events: none;
}

// The header takes all the width the button leaves free, and still catches its own clicks
.game__header {
    flex: 1;
    pointer-events: auto;
}

// The exit button: round and as tall as the header (ExitButton makes itself clickable)
.game__exit {
    flex: none;
    width: $topBarHeight;
    height: $topBarHeight;
}

// The instructions button: as tall as the header, square, with the same frame style
.game__help {
    flex: none;
    width: $topBarHeight;
    height: $topBarHeight;
    box-sizing: border-box;
    background: $modalBackground;
    border: 3px solid $modalStroke;
    border-radius: 24px;
    color: $secondary;
    font-family: 'Baloo 2', sans-serif;
    font-weight: 700;
    font-size: 22px;
    cursor: pointer;
    pointer-events: auto;

    // Tablets have no hover, so give a press effect instead
    &:active {
        background: $modalDark;
    }
}

// Leaflet adds these classes to the SVG shapes, which are created outside Vue, so :deep is needed
// A normal playable country
.game :deep(.country) {
    fill: $white;
    fill-opacity: 1;
    stroke: $secondary;
    stroke-width: 1;
    stroke-dasharray: none;
    transition: fill 0.2s;
}

// Neighbours that are not part of the quiz
.game :deep(.country--muted) {
    fill: $modalStroke;
    // Makes the shape ignore clicks and hovers; !important so Leaflet's own click rule cannot override it
    pointer-events: none !important;
}

// The country the player just clicked, neutral so it gives nothing away
.game :deep(.country--selected) {
    fill: $kosmoLemon;
    stroke-width: 3;
}

// The correct country
.game :deep(.country--correct) {
    fill: $primary;
    stroke-width: 3;
}

// A wrong answer: a dashed border as well as the colour, so colour-blind players can tell it from green
.game :deep(.country--wrong) {
    fill: $dangerButton;
    stroke-width: 3;
    stroke-dasharray: 6 4;
}

// Leaflet's zoom buttons, restyled like the game's other buttons: big, green and with a pressed effect
.game :deep(.leaflet-control-zoom) {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0 0 24px 24px;
    border: none;
    box-shadow: none;
}

.game :deep(.leaflet-control-zoom a) {
    width: 56px;
    height: 56px;
    line-height: 56px;
    border: none;
    border-radius: 16px;
    background: $mapButton;
    color: $secondary;
    font-size: 32px;
    box-shadow: 0 4px 0 color.scale($mapButton, $lightness: -25%);

    // Tablets have no hover, so give a press effect instead
    &:active {
        transform: translateY(4px);
        box-shadow: none;
    }
}

// Leaflet greys out a button when you cannot zoom further
.game :deep(.leaflet-control-zoom a.leaflet-disabled) {
    opacity: 0.5;
}
</style>
