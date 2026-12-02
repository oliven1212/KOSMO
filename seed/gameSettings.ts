// gameSettings.ts – builds the gameSettings documents
// Every other classroom gets settings for every game, alternating between the variants in data/gameSettings.ts
// Classrooms without settings use the game's default settings
import { classrooms } from './data/classrooms';
import { games } from './data/games';
import { gameSettingVariants } from './data/gameSettings';
import type { GameSettings } from '@/types/databaseTypes';

// Returns one document per game for every other classroom, with `${classroomId}_${gameId}` as id
export function seedGameSettings(): GameSettings[] {
    const chosenClassrooms = classrooms.filter((_classroom, index): boolean => {
        return index % 2 === 0;
    });

    return chosenClassrooms.flatMap((classroom, classroomIndex): GameSettings[] => {
        return games.map((game): GameSettings => {
            const variants = gameSettingVariants[game.id] ?? [];
            const settings = variants[classroomIndex % variants.length] ?? game.settings;

            return {
                id: `${classroom.id}_${game.id}`,
                classroomId: classroom.id,
                gameId: game.id,
                settings,
            };
        });
    });
}
