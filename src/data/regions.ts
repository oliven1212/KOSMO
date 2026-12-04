// Import the Leaflet type for a bounds box written as numbers, so TypeScript can check our values
import type { LatLngBoundsLiteral } from 'leaflet';

// Describes one playable part of the world
export interface Region {
    // Short id for use in code, menus, URLs and Firestore (gameSettings.regionIds)
    id: string;
    // Name shown to the teacher and the player, in Danish
    label: string;
    // Camera box: [[south, west], [north, east]] in lat/lng (LatLngBoundsLiteral, so latLngBounds() accepts it too)
    bounds: LatLngBoundsLiteral;
    // Value of the CONTINENT field in the GeoJSON: every country on that continent belongs here
    continent?: string;
    // OR a fixed list of country codes (ADM0_A3), for regions that are not a continent, like Skandinavien
    countryCodes?: string[];
    // Country codes (ADM0_A3) to leave out of a continent region
    exclude: string[];
}

// All playable regions (the bounds are rough starting values, adjust them by eye)
// A country can be in more than one region (Danmark is in both Europa and Skandinavien)
export const regions: Region[] = [
    // Europe
    { id: 'europe', label: 'Europa', bounds: [[34, -25], [72, 45]], continent: 'Europe', exclude: [] },
    // Scandinavia: a fixed list, because it is not a continent (add 'FIN' and 'ISL' if you want the Nordic countries)
    { id: 'scandinavia', label: 'Skandinavien', bounds: [[54, 4], [71, 32]], countryCodes: ['DNK', 'SWE', 'NOR'], exclude: [] },
    // Asia
    { id: 'asia', label: 'Asien', bounds: [[-11, 26], [60, 146]], continent: 'Asia', exclude: [] },
    // Africa
    { id: 'africa', label: 'Afrika', bounds: [[-35, -18], [38, 52]], continent: 'Africa', exclude: [] },
    // North America
    { id: 'north-america', label: 'Nordamerica', bounds: [[7, -168], [75, -52]], continent: 'North America', exclude: [] },
    // South America
    { id: 'south-america', label: 'Sydamerica', bounds: [[-56, -82], [13, -34]], continent: 'South America', exclude: [] },
    // Oceania
    { id: 'oceania', label: 'Oceanien', bounds: [[-48, 110], [-5, 180]], continent: 'Oceania', exclude: [] },
];