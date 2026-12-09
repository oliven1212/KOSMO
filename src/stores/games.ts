import { ref } from 'vue';
import { defineStore } from 'pinia';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { Game, GameResult } from '@/types/databaseTypes';

// The games and their default settings. They rarely change, so each one is only fetched once
export const useGameStore = defineStore('games', () => {

    // Fetched games, keyed by the game's id so they are easy to look up
    const games = ref<Record<string, Game>>({});
    const isLoading = ref(false);

    // Gets every game. Skips the read if they are already fetched
    async function getGames(): Promise<void> {
        if (Object.keys(games.value).length > 0) {
            return;
        }

        isLoading.value = true;

        try {
            const snapshot = await getDocs(collection(db, 'games'));

            for (const game of snapshot.docs) {
                games.value[game.id] = { id: game.id, ...game.data() as Omit<Game, 'id'> };
            }
        } finally {
            isLoading.value = false;
        }
    }

    // Gets one game by its id, from the store if it is already fetched, or null if it does not exist
    async function getGame(gameId: string): Promise<Game | null> {
        const cached = games.value[gameId];

        if (cached) {
            return cached;
        }

        const game = await getDoc(doc(db, 'games', gameId));

        if (!game.exists()) {
            return null;
        }

        games.value[game.id] = { id: game.id, ...game.data() as Omit<Game, 'id'> };

        return games.value[game.id] ?? null;
    }

    // Gets every round a student has played, across all games
    async function getGameResults(userId: string): Promise<GameResult[]> {
        const snapshot = await getDocs(query(collection(db, 'gameResults'), where('userId', '==', userId)));

        return snapshot.docs.map((result): GameResult => {
            return { id: result.id, ...result.data() as Omit<GameResult, 'id'> };
        });
    }

    return { games, isLoading, getGames, getGame, getGameResults };
});
