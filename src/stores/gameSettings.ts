import { ref } from 'vue';
import { defineStore } from 'pinia';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useGameStore } from '@/stores/games';
import type { GameSettings } from '@/types/databaseTypes';
// NY: landespillets indstillinger og deres standardværdier
import { DEFAULT_COUNTRY_SETTINGS, type CountryGameSettings } from '@/data/countryGameSettings';

// A classroom's settings for each game. A classroom without its own settings uses the game's default settings
export const useGameSettingsStore = defineStore('gameSettings', () => {

    const gameStore = useGameStore();

    // Fetched settings, keyed by the document ID (`${classroomId}_${gameId}`)
    const gameSettings = ref<Record<string, GameSettings>>({});

    // The document ID for a classroom's settings for one game
    function settingsId(classroomId: string, gameId: string): string {
        return `${classroomId}_${gameId}`;
    }

    // Gets the settings a classroom plays a game with: its own if it has them, otherwise the game's default settings
    // Returns null if the game does not exist
    async function getSettings(classroomId: string, gameId: string): Promise<GameSettings['settings'] | null> {
        const id = settingsId(classroomId, gameId);
        const cached = gameSettings.value[id];

        if (cached) {
            return cached.settings;
        }

        const settings = await getDoc(doc(db, 'gameSettings', id));

        if (settings.exists()) {
            gameSettings.value[id] = { id, ...settings.data() as Omit<GameSettings, 'id'> };

            return gameSettings.value[id]?.settings ?? null;
        }

        const game = await gameStore.getGame(gameId);

        return game?.settings ?? null;
    }

    // NY: Gets the country game's settings for a classroom, with defaults for anything that is missing
    async function getCountryGameSettings(classroomId: string): Promise<CountryGameSettings> {
        // Read the classroom's own settings, or the game's defaults from the games collection
        const stored = await getSettings(classroomId, 'findCountry');

        // Fill in missing fields, so a document without every field still gives a complete object
        return { ...DEFAULT_COUNTRY_SETTINGS, ...(stored as Partial<CountryGameSettings> | null) };
    }

    // Sets a classroom's settings for a game, both in the database and in state
    // setDoc creates the document if the classroom has no settings for the game yet
    async function setSettings(classroomId: string, gameId: string, settings: GameSettings['settings']): Promise<void> {
        const id = settingsId(classroomId, gameId);
        const data: Omit<GameSettings, 'id'> = { classroomId, gameId, settings };

        await setDoc(doc(db, 'gameSettings', id), data);
        gameSettings.value[id] = { id, ...data };
    }

    // NY: Sets the country game's settings for a classroom
    async function setCountryGameSettings(classroomId: string, settings: CountryGameSettings): Promise<void> {
        // Spread laver et almindeligt objekt, så det kan sendes som Record<string, unknown> uanset om typen er "type" eller "interface"
        await setSettings(classroomId, 'findCountry', { ...settings });
    }

    return { gameSettings, getSettings, getCountryGameSettings, setSettings, setCountryGameSettings };
});