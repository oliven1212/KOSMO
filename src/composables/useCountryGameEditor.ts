// Vue-værktøjer (shallowRef bruges til geojson-filen, så Vue ikke gør hele den store fil reaktiv)
import { computed, onMounted, ref, shallowRef, watch, type ComputedRef, type Ref } from 'vue';
// Typen for ét land i geojson-filen
import type { Feature } from 'geojson';
// Regionerne, landehjælperne og indstillingerne
import { regions } from '@/data/regions';
import { countryCode, countryName, isInRegion, loadCountryFeatures } from '@/utils/countryData';
import { DEFAULT_COUNTRY_SETTINGS, type CountryGameSettings } from '@/data/countryGameSettings';
import { useGameSettingsStore } from '@/stores/gameSettings';

// Et land som listen bruger det: kode + dansk navn
export interface CountryOption {
    // Landets unikke kode (ADM0_A3)
    code: string;
    // Navnet på dansk
    name: string;
}

// Alt viewet kan bruge fra editoren
export interface CountryGameEditor {
    // De valgte regioner (id'er)
    regionIds: Ref<string[]>;
    // Om spillet trækker tilfældige lande
    random: Ref<boolean>;
    // Antal runder, bruges kun når random er true
    randomTurns: Ref<number>;
    // Om dropdown-listen er åben
    dropdownOpen: Ref<boolean>;
    // Om siden stadig henter data
    isLoading: Ref<boolean>;
    // Om der er ved at blive gemt
    isSaving: Ref<boolean>;
    // Fejltekst til læreren (tom = ingen fejl)
    errorMessage: Ref<string>;
    // Om indstillingerne lige er gemt (vises indtil læreren ændrer noget igen)
    savedMessage: Ref<boolean>;
    // Alle lande i de valgte regioner, sorteret efter navn
    availableCountries: ComputedRef<CountryOption[]>;
    // De valgte lande med navn
    selectedCountries: ComputedRef<CountryOption[]>;
    // Landene der stadig kan vælges i dropdown'en
    dropdownCountries: ComputedRef<CountryOption[]>;
    // Må læreren gemme?
    canSave: ComputedRef<boolean>;
    // Vælg eller fravælg en region
    toggleRegion: (id: string) => void;
    // Vælg et land
    addCountry: (code: string) => void;
    // Fjern et valgt land
    removeCountry: (code: string) => void;
    // Vælg "Tilfældige"
    selectRandom: () => void;
    // Fjern "Tilfældige" igen
    removeRandom: () => void;
    // Gem indstillingerne
    save: () => Promise<void>;
}

// Logikken bag EditCountryView (kald den inde i en komponents setup, fordi den bruger storen og onMounted)
export function useCountryGameEditor(classId: string): CountryGameEditor {
    // Storen der gemmer og henter klassens indstillinger
    const gameSettingsStore = useGameSettingsStore();

    // Alle lande fra geojson-filen (shallowRef, fordi filen er stor og aldrig ændres)
    const features = shallowRef<Feature[]>([]);
    // De valgte regioner (id'er)
    const regionIds = ref<string[]>([]);
    // De valgte lande (koder)
    const countryCodes = ref<string[]>([]);
    // Om spillet trækker tilfældige lande
    const random = ref(false);
    // Antal runder, bruges kun når random er true
    const randomTurns = ref(DEFAULT_COUNTRY_SETTINGS.totalTurns);
    // Om dropdown-listen er åben
    const dropdownOpen = ref(false);
    // Om siden stadig henter data
    const isLoading = ref(true);
    // Om der er ved at blive gemt
    const isSaving = ref(false);
    // Fejltekst til læreren (tom = ingen fejl)
    const errorMessage = ref('');
    // Om indstillingerne lige er gemt
    const savedMessage = ref(false);

    // Alle lande i de valgte regioner, sorteret efter navn (hver kode kun én gang)
    const availableCountries = computed((): CountryOption[] => {
        // De valgte regioner som objekter
        const picked = regions.filter((region) => regionIds.value.includes(region.id));
        // Kode -> navn, så et land i to regioner (fx Danmark) kun kommer med én gang
        const byCode = new Map<string, string>();

        // Gå igennem alle lande i filen
        for (const feature of features.value) {
            // Land uden kode kan ikke bruges
            const code = countryCode(feature);

            // Tag landet med, hvis det er i mindst én af de valgte regioner
            if (code && picked.some((region) => isInRegion(feature, region))) {
                byCode.set(code, countryName(feature));
            }
        }
        // Lav kortet til en liste og sortér efter dansk alfabet
        return [...byCode].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, 'da'));
    });

    // De valgte lande med navn (i den rækkefølge læreren valgte dem)
    const selectedCountries = computed((): CountryOption[] =>
        // Slå hver valgt kode op i listen over tilgængelige lande
        countryCodes.value.flatMap((code) => availableCountries.value.filter((country) => country.code === code)),
    );

    // Landene der stadig kan vælges i dropdown'en (de valgte er fjernet)
    const dropdownCountries = computed((): CountryOption[] =>
        // Behold dem der ikke allerede er valgt
        availableCountries.value.filter((country) => !countryCodes.value.includes(country.code)),
    );

    // Må læreren gemme? Mindst én region, og enten gyldigt antal runder (tilfældige) eller mindst ét land
    const canSave = computed((): boolean => {
        // Uden region kan spillet ikke starte
        if (regionIds.value.length === 0) {
            return false;
        }
        // Tilfældige: antal runder skal være et helt tal fra 1 til antallet af lande
        if (random.value) {
            return Number.isInteger(randomTurns.value)
                && randomTurns.value >= 1
                && randomTurns.value <= availableCountries.value.length;
        }
        // Valgte lande: der skal være mindst ét
        return countryCodes.value.length > 0;
    });

    // Når listen over lande ændrer sig (fx fordi en region blev fravalgt), ryd op i det der ikke længere passer
    watch(availableCountries, (list): void => {
        // Koderne på de lande der stadig er med
        const codes = new Set(list.map((country) => country.code));

        // Fjern valgte lande der ikke længere er i en valgt region
        countryCodes.value = countryCodes.value.filter((code) => codes.has(code));
        // Antal runder må ikke være højere end antallet af lande (og mindst 1)
        randomTurns.value = Math.min(Math.max(randomTurns.value, 1), Math.max(list.length, 1));
    });

    // Når læreren ændrer noget efter at have gemt, gælder bekræftelsen ikke længere
    watch([regionIds, countryCodes, random, randomTurns], (): void => {
        // Skjul "Gemt"
        savedMessage.value = false;
    });

    // Vælg eller fravælg en region
    function toggleRegion(id: string): void {
        // Hvis den er valgt, fjern den, ellers tilføj den
        regionIds.value = regionIds.value.includes(id)
            ? regionIds.value.filter((regionId) => regionId !== id)
            : [...regionIds.value, id];
    }

    // Vælg et land (dropdown'en bliver åben, så læreren kan vælge flere)
    function addCountry(code: string): void {
        // Tilføj landet
        countryCodes.value = [...countryCodes.value, code];
        // Et valgt land fjerner "Tilfældige"
        random.value = false;
    }

    // Fjern et valgt land
    function removeCountry(code: string): void {
        // Behold alle andre end det valgte
        countryCodes.value = countryCodes.value.filter((countryCodeValue) => countryCodeValue !== code);
    }

    // Vælg "Tilfældige"
    function selectRandom(): void {
        // Slå tilfældige til
        random.value = true;
        // Tilfældige og valgte lande udelukker hinanden, så listen ryddes
        countryCodes.value = [];
        // Luk dropdown'en
        dropdownOpen.value = false;
    }

    // Fjern "Tilfældige" igen
    function removeRandom(): void {
        // Slå tilfældige fra, så den igen ligger øverst i dropdown'en
        random.value = false;
    }

    // Gem indstillingerne (læreren bliver på siden)
    async function save(): Promise<void> {
        // Stop hvis noget mangler, eller der allerede gemmes
        if (!canSave.value || isSaving.value) {
            return;
        }
        // Slå gem-tilstand til og ryd gammel fejl
        isSaving.value = true;
        errorMessage.value = '';
        savedMessage.value = false;

        // Byg indstillingerne (arrays kopieres, så Firestore får almindelige lister og ikke Vue-proxies)
        const settings: CountryGameSettings = {
            regionIds: [...regionIds.value],
            // Ved tilfældige gemmes ingen faste lande
            countryCodes: random.value ? [] : [...countryCodes.value],
            randomCountriesFromRegions: random.value,
            // Ved valgte lande er antal runder lig antal lande
            totalTurns: random.value ? randomTurns.value : countryCodes.value.length,
        };

        // try/finally sikrer, at gem-tilstanden altid slås fra igen
        try {
            // Gem i databasen (og i storen)
            await gameSettingsStore.setCountryGameSettings(classId, settings);
            // Bliv på siden, så læreren kan dobbelttjekke, og vis en bekræftelse
            savedMessage.value = true;
        } catch (error) {
            // Log fejlen og fortæl læreren, at det ikke lykkedes
            console.error('Could not save the settings:', error);
            errorMessage.value = 'Det lykkedes ikke at gemme. Prøv igen.';
        } finally {
            // Slå gem-tilstand fra
            isSaving.value = false;
        }
    }

    // Hent landene og klassens nuværende indstillinger, når siden er klar
    onMounted(async (): Promise<void> => {
        // try/finally sikrer, at loading altid slås fra
        try {
            // Hent filen og indstillingerne samtidig
            const [collection, settings] = await Promise.all([
                loadCountryFeatures(),
                gameSettingsStore.getCountryGameSettings(classId),
            ]);

            // Alt sættes i samme omgang, så opryddings-watch'en ser både lande og valg samtidig
            features.value = collection.features;
            regionIds.value = [...settings.regionIds];
            countryCodes.value = [...settings.countryCodes];
            random.value = settings.randomCountriesFromRegions;
            randomTurns.value = settings.totalTurns;
        } catch (error) {
            // Log fejlen og fortæl læreren, at siden ikke kunne hentes
            console.error('Could not load the settings:', error);
            errorMessage.value = 'Kunne ikke hente indstillingerne.';
        } finally {
            // Slå loading fra
            isLoading.value = false;
        }
    });

    // Det viewet har brug for
    return {
        regionIds, random, randomTurns, dropdownOpen, isLoading, isSaving, errorMessage, savedMessage,
        availableCountries, selectedCountries, dropdownCountries, canSave,
        toggleRegion, addCountry, removeCountry, selectRandom, removeRandom, save,
    };
}