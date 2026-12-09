// data/gameResults.ts – dummy rounds from the games in data/games.ts
// Every student gets one of these two sets (the seeder alternates), so there is a mix to test with
// findCountry answers are country codes (ADM0_A3) and temperature answers are degrees, so both data types are covered
// The temperature answers follow the default round: Is -10, Damp 130, Vand 45
// Each entry is one played round. The seeder adds id, userId and playedAt
import type { GameResult } from "@/types/databaseTypes";

export type DummyRound = Pick<GameResult, "gameId" | "answers">;

export const gameResultSets: DummyRound[][] = [
  // Set 1: mostly correct
  [
    {
      gameId: "findCountry",
      answers: [
        { correctAnswer: "DNK", givenAnswer: "DNK" },
        { correctAnswer: "SWE", givenAnswer: "SWE" },
        { correctAnswer: "NOR", givenAnswer: "FIN" },
      ],
    },
    {
      gameId: "findCountry",
      answers: [
        { correctAnswer: "DEU", givenAnswer: "DEU" },
        { correctAnswer: "POL", givenAnswer: "POL" },
        { correctAnswer: "NLD", givenAnswer: "NLD" },
      ],
    },
    {
      gameId: "temperature",
      answers: [
        { correctAnswer: -10, givenAnswer: -10 },
        { correctAnswer: 130, givenAnswer: 130 },
        { correctAnswer: 45, givenAnswer: 130 },
      ],
    },
  ],

  // Set 2: mostly wrong
  [
    {
      gameId: "findCountry",
      answers: [
        { correctAnswer: "DNK", givenAnswer: "SWE" },
        { correctAnswer: "SWE", givenAnswer: "NOR" },
        { correctAnswer: "NOR", givenAnswer: "NOR" },
      ],
    },
    {
      gameId: "temperature",
      answers: [
        { correctAnswer: -10, givenAnswer: 45 },
        { correctAnswer: 130, givenAnswer: 130 },
        { correctAnswer: 45, givenAnswer: -10 },
      ],
    },
    {
      gameId: "temperature",
      answers: [
        { correctAnswer: -10, givenAnswer: 130 },
        { correctAnswer: 130, givenAnswer: 45 },
        { correctAnswer: 45, givenAnswer: -10 },
      ],
    },
  ],
];
