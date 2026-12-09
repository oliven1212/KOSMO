// Import the Vue helpers we use
import { onMounted, watch } from 'vue';
// Import the Leaflet functions and the Path class (every country shape is a Path)
import { control, map, geoJSON, latLngBounds, Path } from 'leaflet';
// Import the Leaflet map type under another name, because Map would clash with JavaScript's own Map
import type { Map as LeafletMap } from 'leaflet';
// Import the GeoJSON type for the loaded file
import type { Feature, FeatureCollection } from 'geojson';
// Import Leaflet's stylesheet
import 'leaflet/dist/leaflet.css';
// Import the game types the map works with
import type { CountryGame, Highlight } from '@/composables/useCountryGame';
// Import the data helpers, the regions and the teacher's default settings
import { countryCode, countryName, isInRegion, loadCountryFeatures } from '@/utils/countryData';
import { regions, type Region } from '@/data/regions';
import { DEFAULT_COUNTRY_SETTINGS } from '@/data/countryGameSettings';
// Import the stores that know the student's classroom and its settings
import { useLoginStore } from '@/stores/login';
import { useGameSettingsStore } from '@/stores/gameSettings';

// The parts of the game the map needs: what to colour, which country is the goal, and what to do on clicks
export type CountryMapGame = Pick<CountryGame, 'highlights' | 'target' | 'selectCountry' | 'startGame'>;

// Wrap a list of features in a FeatureCollection, so Leaflet's types accept it
function toCollection(features: Feature[]): FeatureCollection {
    // A FeatureCollection is just a type tag plus the list of features
    return { type: 'FeatureCollection', features };
}

// Hvor stort et område en region dækker (bruges til at vælge den mest specifikke region)
function regionArea(region: Region): number {
    // Lav bounds om til et objekt, så vi kan læse siderne
    const box = latLngBounds(region.bounds);

    // Højde gange bredde i grader er godt nok til at sammenligne
    return (box.getNorth() - box.getSouth()) * (box.getEast() - box.getWest());
}

// Everything with the Leaflet map in the country game: loads the countries and the teacher's settings,
// draws the map, starts the game, colours countries as the game changes, and moves the camera every round.
// mapId is the id of the element Leaflet draws into. Must be called in a component's setup
export function useCountryMap(mapId: string, game: CountryMapGame): void {
    const loginStore = useLoginStore();
    const gameSettingsStore = useGameSettingsStore();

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

    // Recolour every country by switching CSS classes (the colours themselves live in the view's SCSS)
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

    // Load the country data and the classroom's settings, draw the map and start the game
    async function loadCountries(mapInstance: LeafletMap): Promise<void> {
        // Try the loading code, so any failure is caught below
        try {
            // Hent landefilen og klassens indstillinger samtidig (eleven har én klasse)
            const [data, settings] = await Promise.all([
                loadCountryFeatures(),
                gameSettingsStore.getCountryGameSettings(loginStore.currentUser?.classroomIds[0] ?? ''),
            ]);

            // De valgte regioner, med standardindstillingerne som nødløsning hvis ingen id passer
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
                        // Remember the layer so the rounds can find it by code
                        layers.set(countryCode(feature), layer);
                    }
                    // Run this when the player clicks the country
                    layer.on('click', () => {
                        // Let the game decide what a click means
                        game.selectCountry(countryCode(feature));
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
            game.startGame(playable.map((f) => ({ code: countryCode(f), name: countryName(f) })), settings);
        } catch (error) {
            // Log the problem to the browser console so you can see what went wrong
            console.error('Could not load the map data:', error);
        }
    }

    // Flyt kameraet til rundens region, hver gang der kommer et nyt land
    watch(game.target, (current) => {
        // Intet at vise før spillet er startet
        if (current) {
            showRegionFor(current.code);
        }
    });

    // Recolour the map whenever the game changes the highlights
    watch(game.highlights, (current) => {
        // Update all country colours
        applyHighlights(current);
    });

    // Run this code once the template (and the map element) exists in the page
    onMounted(() => {
        // Create the map without the default zoom buttons, because they would sit under the floating header
        const mapInstance = map(mapId, { maxBoundsViscosity: 1.0, zoomSnap: 0.25, zoomControl: false });

        // Add the zoom buttons in the bottom left corner instead, as in the design (styled in the view's SCSS)
        control.zoom({ position: 'bottomleft', zoomInTitle: 'Zoom ind', zoomOutTitle: 'Zoom ud' }).addTo(mapInstance);
        // Remember the map so showRegionFor can use it
        gameMap = mapInstance;

        // Start loading; void tells the linter we are intentionally not awaiting here
        void loadCountries(mapInstance);
    });
}
