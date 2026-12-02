import { ref } from 'vue';
import { defineStore } from 'pinia';
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useGameStore } from '@/stores/games';
import type { GameSettings } from '@/types/databaseTypes';

// A classroom's settings for each game. A classroom without its own settings uses the game's default settings
export const useGameSettingsStore = defineStore('gameSettings', () => {

    const gameStore = useGameStore();

    // Fetched settings, keyed by the document ID (`${classroomId}_${gameId}`)
    const gameSettings = ref<Record<string, GameSettings>>({});
    const isLoading = ref(false);

    // The document ID for a classroom's settings for one game
    function settingsId(classroomId: string, gameId: string): string {
        return `${classroomId}_${gameId}`;
    }

    // Gets every game's settings for one classroom
    async function getClassroomSettings(classroomId: string): Promise<void> {
        isLoading.value = true;

        try {
            const snapshot = await getDocs(query(collection(db, 'gameSettings'), where('classroomId', '==', classroomId)));

            for (const settings of snapshot.docs) {
                gameSettings.value[settings.id] = { id: settings.id, ...settings.data() as Omit<GameSettings, 'id'> };
            }
        } finally {
            isLoading.value = false;
        }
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

    // Sets a classroom's settings for a game, both in the database and in state
    // setDoc creates the document if the classroom has no settings for the game yet
    async function setSettings(classroomId: string, gameId: string, settings: GameSettings['settings']): Promise<void> {
        const id = settingsId(classroomId, gameId);
        const data: Omit<GameSettings, 'id'> = { classroomId, gameId, settings };

        await setDoc(doc(db, 'gameSettings', id), data);
        gameSettings.value[id] = { id, ...data };
    }

    return { gameSettings, isLoading, getClassroomSettings, getSettings, setSettings };
});
