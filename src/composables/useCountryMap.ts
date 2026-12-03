// Import the Vue helpers we use
import { onMounted, watch } from 'vue';
// Import the Leaflet functions and the Path class (every country shape is a Path)
import { control, map, geoJSON, Path } from 'leaflet';
// Import the Leaflet map type under another name, because Map would clash with JavaScript's own Map
import type { Map as LeafletMap } from 'leaflet';
// Import the GeoJSON type for the loaded file
import type { Feature, FeatureCollection } from 'geojson';
// Import Leaflet's stylesheet
import 'leaflet/dist/leaflet.css';
// Import the game types the map works with
import type { CountryGame, Highlight } from '@/composables/useCountryGame';
// Import the data helpers and the regions
import { countryCode, countryName, findRegion } from '@/utils/countryData';
import { regions } from '@/data/regions';

// The parts of the game the map needs: what to colour, which country is the goal, and what to do on clicks
export type CountryMapGame = Pick<CountryGame, 'highlights' | 'target' | 'selectCountry' | 'startGame'>;

// Wrap a list of features in a FeatureCollection, so Leaflet's types accept it
function toCollection(features: Feature[]): FeatureCollection {
    // A FeatureCollection is just a type tag plus the list of features
    return { type: 'FeatureCollection', features };
}

// Everything with the Leaflet map in the country game: creates the map, loads and draws the countries,
// colours them as the game changes, and moves the camera to the right region every round.
// mapId is the id of the element Leaflet draws into. Must be called in a component's setup
export function useCountryMap(mapId: string, game: CountryMapGame): void {
    // The Leaflet map, created in onMounted (null until then)
    let gameMap: LeafletMap | null = null;
    // One Leaflet layer per playable country, so we can recolour a country by its code
    const layers = new Map<string, Path>();
    // The region id of each playable country, so we can mute the ones outside the current region
    const layerRegions = new Map<string, string>();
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

    // Show one region: point the camera at it and mute the countries outside it
    function showRegion(regionId: string): void {
        // Find the region's settings (its camera box)
        const region = regions.find((r) => r.id === regionId);

        // Stop if the map or the region does not exist
        if (!gameMap || !region) {
            return;
        }
        // Unlock the camera first, so the old region's limits do not squeeze the new one
        gameMap.setMinZoom(0);
        gameMap.setMaxBounds([[-90, -180], [90, 180]]);
        // Fit the camera to the new region's box, without animation
        gameMap.fitBounds(region.bounds, { animate: false });
        // Do not allow zooming out further than the zoom that fits the region on this screen
        gameMap.setMinZoom(gameMap.getZoom());
        // Do not allow panning outside the region's box
        gameMap.setMaxBounds(region.bounds);
        // Go through every playable country
        layers.forEach((layer, code) => {
            // Get the SVG element Leaflet drew for this country
            const element = layer.getElement();

            // Skip it if it has not been drawn
            if (!element) {
                return;
            }
            // Mute the country if it is outside this region (muted countries are drawn but cannot be clicked)
            element.classList.toggle('country--muted', layerRegions.get(code) !== regionId);
        });
    }

    // Load the country data and draw it on the map
    async function loadCountries(mapInstance: LeafletMap): Promise<void> {
        // Try the loading code, so any failure is caught below
        try {
            // Fetch the GeoJSON file from the public folder and wait for the response
            const response = await fetch('/data/maps/countries.geojson');

            // Treat HTTP errors like a 404 (wrong path) as failures too
            if (!response.ok) {
                // Throw an error with a helpful message, which jumps to the catch block
                throw new Error(`Failed to load countries: ${response.status}`);
            }
            // Convert the response body into a typed GeoJSON object
            const data = (await response.json()) as FeatureCollection;

            // Countries that belong to a playable region
            const inRegions = data.features.filter((feature) => findRegion(feature) !== undefined);
            // Everything else: always muted
            const others = data.features.filter((feature) => findRegion(feature) === undefined);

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
                        layerRegions.set(countryCode(feature), findRegion(feature)?.id ?? '');
                    }
                    // Run this when the player clicks the country
                    layer.on('click', () => {
                        // Let the game decide what a click means
                        game.selectCountry(countryCode(feature));
                    });
                },
            }).addTo(mapInstance);

            // Hand every playable country to the game, which picks a region and a country for each turn
            game.startGame(inRegions.flatMap((feature) => {
                // Look up the country's region
                const region = findRegion(feature);

                // Skip countries without a region (cannot happen here, but TypeScript wants the check)
                if (!region) {
                    return [];
                }
                // The country as the game sees it
                return [{ code: countryCode(feature), name: countryName(feature), regionId: region.id }];
            }));
        } catch (error) {
            // Log the problem to the browser console so you can see what went wrong
            console.error('Could not load the map data:', error);
        }
    }

    // Recolour the map whenever the game changes the highlights
    watch(game.highlights, (current) => {
        // Update all country colours
        applyHighlights(current);
    });

    // Show the right region whenever a new country is up (this also resets the zoom every round)
    watch(game.target, (current) => {
        // Nothing to show before the game has started
        if (current) {
            // Switch the map to this country's region
            showRegion(current.regionId);
        }
    });

    // Run this code once the template (and the map element) exists in the page
    onMounted(() => {
        // Create the map without the default zoom buttons, because they would sit under the floating header
        const mapInstance = map(mapId, { maxBoundsViscosity: 1.0, zoomSnap: 0.25, zoomControl: false });

        // Add the zoom buttons in the bottom left corner instead, as in the design (styled in the view's SCSS)
        control.zoom({ position: 'bottomleft', zoomInTitle: 'Zoom ind', zoomOutTitle: 'Zoom ud' }).addTo(mapInstance);
        // Remember the map so showRegion can use it
        gameMap = mapInstance;

        // Start loading; void tells the linter we are intentionally not awaiting here
        void loadCountries(mapInstance);
    });
}
