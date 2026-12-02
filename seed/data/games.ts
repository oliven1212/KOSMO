// data/games.ts – every game and its default settings (static data)
// The document ID describes the game. fileName is the game's view file in the code
// The settings are used when a class has not changed them
import type { Game } from '@/types/databaseTypes';

export const games: Game[] = [
    {
        id: 'findCountry',
        fileName: 'FindCountryView.vue',
        routeName: 'graense-minigame',
        title: 'Find det rigtige land',
        description: 'Se hvilket land du skal finde, og klik på det på kortet. Efter hvert svar får du en fakta om landet.',
        settings: {
            totalTurns: 10,
            regionIds: ['europe', 'asia', 'africa', 'south-america'],
            randomCountriesFromRegions: true, // true = random countries from regionIds, false = only countryCodes
            countryCodes: [],
        },
    },
    {
        id: 'temperature',
        fileName: 'TemperatureView.vue',
        routeName: 'is',
        title: 'Vandets tre faser',
        description: 'Flyt is, vand og damp hen på termometeret, der hvor du tror, de hører til.',
        settings: {
            totalTurns: 1, // one per entry in rounds
            rounds: [
                {
                    items: [
                        { label: 'Is', image: 'Snowman.vue', temperature: -10 },
                        { label: 'Damp', image: 'Pot.vue', temperature: 130 },
                        { label: 'Vand', image: 'Glass.vue', temperature: 45 },
                    ],
                },
            ],
        },
    },
];
