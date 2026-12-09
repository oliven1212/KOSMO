// data/gameSettings.ts – different settings a classroom can have for each game, keyed by game id
// The seeder gives every other classroom settings and alternates between these, so there is a mix to test with
// The settings have the same fields as the game's default settings in data/games.ts
import type { GameSettings } from '@/types/databaseTypes';

export const gameSettingVariants: Record<string, GameSettings['settings'][]> = {
    findCountry: [
        // Nordic and neighbouring countries only
        {
            totalTurns: 5,
            regionIds: ['europe'],
            randomCountriesFromRegions: false,
            countryCodes: ['DNK', 'SWE', 'NOR', 'DEU', 'FIN'],
        },
        // Random countries from Europe and Africa
        {
            totalTurns: 10,
            regionIds: ['europe', 'africa'],
            randomCountriesFromRegions: true,
            countryCodes: [],
        },
        // Chosen countries in Asia and South America
        {
            totalTurns: 8,
            regionIds: ['asia', 'south-america'],
            randomCountriesFromRegions: false,
            countryCodes: ['JPN', 'CHN', 'IND', 'NPL', 'BRA', 'ARG', 'CHL', 'PER'],
        },
    ],
    temperature: [
        // The water phases, in another order
        {
            totalTurns: 1, // one per entry in rounds
            rounds: [
                {
                    items: [
                        { label: 'Vand', image: 'Glass.vue', temperature: 45 },
                        { label: 'Is', image: 'Snowman.vue', temperature: -10 },
                        { label: 'Damp', image: 'Pot.vue', temperature: 130 },
                    ],
                },
            ],
        },
        // Weather and fire
        {
            totalTurns: 1, // one per entry in rounds
            rounds: [
                {
                    items: [
                        { label: 'Snefnug', image: 'Snowflake.vue', temperature: -5 },
                        { label: 'Solskin', image: 'Sun.vue', temperature: 25 },
                        { label: 'Bål', image: 'Fire.vue', temperature: 600 },
                    ],
                },
            ],
        },
        // Two rounds
        {
            totalTurns: 2, // one per entry in rounds
            rounds: [
                {
                    items: [
                        { label: 'Is', image: 'Snowman.vue', temperature: -10 },
                        { label: 'Damp', image: 'Pot.vue', temperature: 130 },
                        { label: 'Vand', image: 'Glass.vue', temperature: 45 },
                    ],
                },
                {
                    items: [
                        { label: 'Snefnug', image: 'Snowflake.vue', temperature: -5 },
                        { label: 'Solskin', image: 'Sun.vue', temperature: 25 },
                        { label: 'Bål', image: 'Fire.vue', temperature: 600 },
                    ],
                },
            ],
        },
    ],
};
