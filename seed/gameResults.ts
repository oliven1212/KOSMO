// gameResults.ts – builds the gameResults documents from the dummy rounds
import { users } from './data/users';
import { gameResultSets } from './data/gameResults';
import type { GameResult } from '@/types/databaseTypes';

// The Admin SDK turns a Date into a Firestore Timestamp when it writes
type SeedGameResult = Omit<GameResult, 'playedAt'> & { playedAt: Date };

// Every student gets one of the dummy sets, alternating between them. One document per round, a day apart
export function seedGameResults(): SeedGameResult[] {
    const students = users.filter((user): boolean => {
        return user.role === 'student';
    });

    return students.flatMap((student, studentIndex): SeedGameResult[] => {
        const rounds = gameResultSets[studentIndex % gameResultSets.length] ?? [];

        return rounds.map((round, roundIndex): SeedGameResult => {
            return {
                id: `${student.personalId}_${roundIndex}`,
                userId: student.personalId,
                playedAt: new Date(2026, 10, 1 + roundIndex),
                ...round,
            };
        });
    });
}
