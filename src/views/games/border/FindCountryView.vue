<script setup lang="ts">
// Import the Vue helpers we use
import { computed, onMounted, ref, watch } from 'vue';
// Import the Leaflet functions and the Path class (every country shape is a Path)
import { control, map, geoJSON, latLngBounds, Path } from 'leaflet';
// Import the Leaflet map type under another name, because Map would clash with JavaScript's own Map
import type { Map as LeafletMap } from 'leaflet';
// Import the GeoJSON type for the loaded file
import type { Feature, FeatureCollection } from 'geojson';
// Import Leaflet's stylesheet
import 'leaflet/dist/leaflet.css';
// Import the game rules and the highlight type
import { useCountryGame, type Highlight } from '@/composables/useCountryGame';
// Import the data helpers, the regions and the facts
import { countryCode, countryName, isInRegion, loadCountryFeatures } from '@/utils/countryData';
import { regions } from '@/data/regions';
import type { Region } from '@/data/regions';
import { DEFAULT_COUNTRY_SETTINGS } from '@/data/countryGameSettings';
import { useLoginStore } from '@/stores/login';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { getCountryFact } from '@/data/countryFacts';
import { countryGameDescription } from '@/data/tasksTexts';
// Import the header and the four modals
import HeaderElement from '@/components/HeaderElement.vue';
import { ExitButton } from '@/components/buttons';
// Import the loading screen, which covers the game while the map data loads
import LoadingLayout from '@/layouts/LoadingLayout.vue';
import TaskDescriptionModal from '@/components/modals/TaskDescriptionModal.vue';
import TaskConfirmationModal from '@/components/modals/TaskConfirmationModal.vue';
import TaskResultModal from '@/components/modals/TaskResultModal.vue';
import QuizResultModal from '@/components/modals/QuizResultModal.vue';

const loginStore = useLoginStore();
const gameSettingsStore = useGameSettingsStore();

// Take the state apart at the top level so the template can use it without .value
const {
    phase, target, turnNumber, totalTurns, correctCount, lastAnswerCorrect,
    highlights, coins, xp, selectCountry, startGame, cancelSelection, confirmSelection, nextTurn,
} = useCountryGame();

// Whether the task description modal is open (it opens when the loading screen is done)
const showDescription = ref(false);

// Read the description aloud on its own, only when the game starts (not from the ? button)
const speakOnOpen = ref(false);

// Opens the description: with voice after the loading screen, without from the ? button
function openDescription(withVoice: boolean): void {
    speakOnOpen.value = withVoice;
    showDescription.value = true;
}
// Whether the final summary modal is open
const showQuizResult = ref(false);
// The Leaflet map, created in onMounted (null until then)
let gameMap: LeafletMap | null = null;
// One Leaflet layer per playable country, so we can recolour a country by its code
const layers = new Map<string, Path>();
// Hvilke af de valgte regioner hvert land hører til (et land kan være i flere, fx Danmark i Europa og Skandinavien)
const countryRegions = new Map<string, Region[]>();
// Regionen kameraet står på lige nu (null før første runde)
let currentRegion: Region | null = null;
// Every highlight class a country can carry, so they can all be removed before a new one is added
const highlightClasses: string[] = ['country--selected', 'country--correct', 'country--wrong'];

// The text shown in the header
const headerText = computed((): string => {
    // Read the country of this turn
    const goal = target.value;

    // Show a placeholder until the data has loaded
    if (!goal) {
        return 'Henter kortet...';
    }
    // The country to find and the turn counter
    return `Find: ${goal.name} (${turnNumber.value}/${totalTurns.value})`;
});

// The text that is read aloud: the same as the header, but without the turn counter
const headerSpeech = computed((): string => {
    // Read the country of this turn
    const goal = target.value;

    // Empty until the data has loaded, so the header hides the speech button
    if (!goal) {
        return '';
    }
    // Only the task itself, "1/5" would sound strange when read aloud
    return `Find: ${goal.name}`;
});

// The text for the result modal: always about the CORRECT country, whatever the player clicked
const resultFact = computed((): string => {
    // Read the country of this turn
    const goal = target.value;

    // Nothing to say if there is no target
    if (!goal) {
        return '';
    }
    // After a wrong answer, start with the name of the right country
    const intro = lastAnswerCorrect.value ? '' : `Det rigtige svar var ${goal.name}. `;

    // Then the fact about the correct country (the fallback is handled by getCountryFact)
    return intro + getCountryFact(goal.code);
});

// Wrap a list of features in a FeatureCollection, so Leaflet's types accept it
function toCollection(features: Feature[]): FeatureCollection {
    // A FeatureCollection is just a type tag plus the list of features
    return { type: 'FeatureCollection', features };
}

// Recolour every country by switching CSS classes (the colours themselves live in the SCSS below)
function applyHighlights(current: Record<string, Highlight>): void {
    // Go through every drawn country
    layers.forEach((layer, code) => {
        // Get the SVG element Leaflet drew for this country
        const element = layer.getElement();

        // Skip it if it has not been drawn
        if (!element) {
            return;
        }
        // Remove any highlight from the previous state
        element.classList.remove(...highlightClasses);
        // Look up the highlight this country should have now
        const highlight = current[code];

        // Nothing more to do for countries without a highlight
        if (highlight === undefined) {
            return;
        }
        // Add the class that matches the highlight (selected, correct or wrong)
        element.classList.add(`country--${highlight}`);
        // Draw highlighted borders on top of their neighbours
        layer.bringToFront();
    });
}

// Erstat showRegions med disse tre funktioner
// Hvor stort et område en region dækker (bruges til at vælge den mest specifikke region)
function regionArea(region: Region): number {
    // Lav bounds om til et objekt, så vi kan læse siderne
    const box = latLngBounds(region.bounds);

    // Højde gange bredde i grader er godt nok til at sammenligne
    return (box.getNorth() - box.getSouth()) * (box.getEast() - box.getWest());
}

// Dæm landene udenfor rundens region (dæmpede lande kan ikke klikkes på)
function muteOutside(region: Region): void {
    // Gå igennem alle tegnede lande
    layers.forEach((layer, code) => {
        // Spring over hvis landet ikke er tegnet
        layer.getElement()?.classList.toggle('country--muted', !countryRegions.get(code)?.includes(region));
    });
}

// Flyt kameraet til regionen for dette land, men kun hvis den er en anden end sidste runde
function showRegionFor(code: string): void {
    // Stop hvis kortet ikke findes
    if (!gameMap) {
        return;
    }
    // Landets valgte regioner, og den mindste af dem (Skandinavien frem for Europa)
    const options = countryRegions.get(code) ?? [];
    const region = options.reduce<Region | null>(
        (best, candidate) => (best === null || regionArea(candidate) < regionArea(best) ? candidate : best),
        null,
    );

    // Stop hvis landet ikke hører til nogen valgt region, eller hvis kameraet allerede står rigtigt
    if (!region || region === currentRegion) {
        return;
    }
    // Husk regionen til næste runde
    currentRegion = region;
    // Lås kameraet op, så den gamle regions grænser ikke klemmer den nye
    gameMap.setMinZoom(0);
    gameMap.setMaxBounds([[-90, -180], [90, 180]]);
    // Tilpas kameraet til den nye region, uden animation
    gameMap.fitBounds(region.bounds, { animate: false });
    // Ikke længere ud end det der passer til skærmen
    gameMap.setMinZoom(gameMap.getZoom());
    // Ikke videre væk end regionen
    gameMap.setMaxBounds(region.bounds);
    // Dæm landene udenfor regionen
    muteOutside(region);
}

// Watch på target: flyt kameraet til rundens region
watch(target, (current) => {
    // Intet at vise før spillet er startet
    if (current) {
        showRegionFor(current.code);
    }
});

// Recolour the map whenever the game changes the highlights
watch(highlights, (current) => {
    // Update all country colours
    applyHighlights(current);
});

// Open the summary when the last turn is done (the rewards were already paid out by the game)
watch(phase, (current) => {
    // Only react to the end of the game
    if (current === 'finished') {
        // Show the summary
        showQuizResult.value = true;
    }
});

// Run this code once the template (and the map div) exists in the page
onMounted(() => {
    // Create the map without the default zoom buttons, because they would sit under the floating header
    const mapInstance = map('map', { maxBoundsViscosity: 1.0, zoomSnap: 0.25, zoomControl: false });

    // Add the zoom buttons in the bottom left corner instead, as in the design (styled in the SCSS below)
    control.zoom({ position: 'bottomleft', zoomInTitle: 'Zoom ind', zoomOutTitle: 'Zoom ud' }).addTo(mapInstance);
    // Remember the map so showRegion can use it
    gameMap = mapInstance;

    // Async function that loads the country data and draws it on the map
    async function loadCountries(): Promise<void> {
        // Try the loading code, so any failure is caught below
        try {

            // Hent landefilen og klassens indstillinger samtidig (eleven har én klasse)
            const [data, settings] = await Promise.all([
                loadCountryFeatures(),
                gameSettingsStore.getCountryGameSettings(loginStore.currentUser?.classroomIds[0] ?? ''),
            ]);

            // De valgte regioner, med europe som nødløsning hvis ingen id passer
            let activeRegions = regions.filter((r) => settings.regionIds.includes(r.id));

            if (activeRegions.length === 0) {
                activeRegions = regions.filter((r) => DEFAULT_COUNTRY_SETTINGS.regionIds.includes(r.id));
            }
            // Lande i en eller anden region tegnes klikbare, resten er altid dæmpet
            const inRegions = data.features.filter((f) => regions.some((r) => isInRegion(f, r)));
            const others = data.features.filter((f) => !regions.some((r) => isInRegion(f, r)));

            // Draw the others first, muted and not clickable, so nothing disappears from the map
            geoJSON(toCollection(others), {
                // Make these shapes ignore clicks
                interactive: false,
                // The CSS classes go in the style option, because className belongs to the shapes, not to the layer
                style: { className: 'country country--muted' },
            }).addTo(mapInstance);

            // Draw all playable countries once; every round mutes the ones outside its region
            geoJSON(toCollection(inRegions), {
                // The CSS class that the SCSS styles
                style: { className: 'country' },
                // Runs once per country, so we can attach behaviour to each one
                onEachFeature: (feature, layer) => {
                    // Only country shapes can be recoloured
                    if (layer instanceof Path) {
                        // Remember the layer and its region so the rounds can find them by code
                        layers.set(countryCode(feature), layer);
                    }
                    // Run this when the player clicks the country
                    layer.on('click', () => {
                        // Let the game decide what a click means
                        selectCountry(countryCode(feature));
                    });
                },
            }).addTo(mapInstance);

            // Kun landene i de valgte regioner kan klikkes på og trækkes som mål
            const playable = inRegions.filter((f) => activeRegions.some((r) => isInRegion(f, r)));

            // Hvilke af de valgte regioner hvert land hører til, så runderne kan finde deres region
            for (const feature of playable) {
                countryRegions.set(countryCode(feature), activeRegions.filter((r) => isInRegion(feature, r)));
            }

            // Start spillet med landene og lærerens indstillinger (skal stå efter løkken, så regionerne er klar til første runde)
            startGame(playable.map((f) => ({ code: countryCode(f), name: countryName(f) })), settings);
        } catch (error) {
            // Log the problem to the browser console so you can see what went wrong
            console.error('Could not load the map data:', error);
        }
    }

    // Start loading; void tells the linter we are intentionally not awaiting here
    void loadCountries();
});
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
