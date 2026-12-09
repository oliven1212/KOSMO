// Import the GeoJSON types for a single country and for the whole file
import type { Feature, FeatureCollection } from 'geojson';
// Import our regions and the Region type
import { regions, type Region } from '@/data/regions';

// Translator from region codes to Danish names, created once and reused for every country
const danishNames = new Intl.DisplayNames(['da'], { type: 'region' });

// Read a text property from a feature safely (returns an empty string if it is missing)
export function prop(feature: Feature, key: string): string {
    // Look up the value without assuming its type
    const value: unknown = feature.properties?.[key];

    // Only return it if it really is text
    return typeof value === 'string' ? value : '';
}

// The unique code used to compare answers
export function countryCode(feature: Feature): string {
    // ADM0_A3 does not have the -99 placeholders that some ISO fields have
    return prop(feature, 'ADM0_A3');
}

// The name shown to the player, in Danish
export function countryName(feature: Feature): string {
    // Try the fixed code field first; the plain ISO_A2 is -99 for France and Norway
    for (const key of ['ISO_A2_EH', 'ISO_A2']) {
        // Read the two-letter code from the country's data
        const code = prop(feature, key);

        // Try to translate it
        try {
            // Ask the browser for the Danish name of this code
            const danish = danishNames.of(code);

            // Use it if the browser really translated it (it hands the code back when it does not know it)
            if (danish && danish !== code) {
                return danish;
            }
        } catch {
            // An invalid code like -99 makes of() throw, so try the next field
        }
    }
    // No usable code: fall back to the English name from the file
    return prop(feature, 'NAME');
}

// Whether a country belongs to one specific region
export function isInRegion(feature: Feature, region: Region): boolean {
    // Read the country's code once
    const code = countryCode(feature);

    // Countries on the exclude list never belong to the region
    if (region.exclude.includes(code)) {
        return false;
    }
    // A region with a fixed list only contains the countries on that list
    if (region.countryCodes) {
        return region.countryCodes.includes(code);
    }
    // Otherwise the country belongs if it is on the region's continent
    return region.continent !== undefined && region.continent === prop(feature, 'CONTINENT');
}

// Find the first playable region a country belongs to (undefined if it is in none)
export function findRegion(feature: Feature): Region | undefined {
    // Look for the first region that contains this country
    return regions.find((region) => isInRegion(feature, region));
}

// The request is stored here, so the file is only downloaded once even when several views need it
let featuresRequest: Promise<FeatureCollection> | null = null;

// Load the country file (the first call downloads it, later calls reuse the same answer)
export function loadCountryFeatures(): Promise<FeatureCollection> {
    // Only start a new download if there is no request yet
    featuresRequest ??= fetch('/data/maps/countries.geojson')
        // Look at the response when it arrives
        .then((response) => {
            // Treat HTTP errors like a 404 (wrong path) as failures too
            if (!response.ok) {
                // Throw an error with a helpful message, which jumps to the catch below
                throw new Error(`Failed to load countries: ${response.status}`);
            }
            // Convert the body into a typed GeoJSON object
            return response.json() as Promise<FeatureCollection>;
        })
        // On failure, forget the request so the next call tries again
        .catch((error: unknown) => {
            // Clear the stored request
            featuresRequest = null;
            // Pass the error on to whoever asked
            throw error;
        });
    // Hand back the (new or stored) request
    return featuresRequest;
}

// Danish country names keyed by ADM0_A3 code (the code the country game saves), e.g. { DNK: "Danmark" }.
// Uses loadCountryFeatures, so the map file is shared with the country game and only downloaded once
export async function getCountryNames(): Promise<Record<string, string>> {
    const data = await loadCountryFeatures();
    const names: Record<string, string> = {};

    for (const feature of data.features) {
        names[countryCode(feature)] = countryName(feature);
    }

    return names;
}
