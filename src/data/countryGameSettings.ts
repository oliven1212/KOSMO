// Indstillinger for landespillet. Præcis de felter der gemmes i Firestore: gameSettings/{classroomId}_findCountry -> settings
// Det er et "type" og ikke et "interface", så det kan sendes til setSettings (som tager Record<string, unknown>)
export interface CountryGameSettings {
    // Id'er på de regioner spillet foregår i (bestemmer hvilke lande der kan klikkes på, og hvor kameraet låses)
    regionIds: string[];
    // De lande læreren har valgt (tom liste når randomCountriesFromRegions er true)
    countryCodes: string[];
    // true = spillet trækker tilfældige lande inden for de valgte regioner
    randomCountriesFromRegions: boolean;
    // Antal runder: ved valgte lande er det antallet af lande, ved tilfældige bestemmer læreren det
    totalTurns: number;
};

// Bruges hvis klassen ikke har egne indstillinger, og til felter der mangler i et gammelt dokument
export const DEFAULT_COUNTRY_SETTINGS: CountryGameSettings = {
    // Starter i Europa
    regionIds: ['europe'],
    // Ingen faste lande
    countryCodes: [],
    // Tilfældige lande, så spillet virker uden at læreren har sat noget op
    randomCountriesFromRegions: true,
    // Ti runder, som spillet havde før
    totalTurns: 10,
};