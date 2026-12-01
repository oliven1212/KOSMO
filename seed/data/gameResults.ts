// data/gameResults.ts – dummy rounds from games, until the real games exist
// Every student gets one of these two sets (the seeder alternates), so there is a mix to test with
// game_dummy_1 has text answers and game_dummy_2 has number answers, so both data types are covered
// Each entry is one played round. The seeder adds id, userId and playedAt
import type { GameResult } from "@/types/databaseTypes";

export type DummyRound = Pick<GameResult, "gameId" | "answers">;

export const gameResultSets: DummyRound[][] = [
  // Set 1: mostly correct
  [
    {
      gameId: "game_dummy_1",
      answers: [
        { correctAnswer: "Danmark", givenAnswer: "Danmark" },
        { correctAnswer: "Sverige", givenAnswer: "Sverige" },
        { correctAnswer: "Norge", givenAnswer: "Finland" },
      ],
    },
    {
      gameId: "game_dummy_1",
      answers: [
        { correctAnswer: "Tyskland", givenAnswer: "Tyskland" },
        { correctAnswer: "Polen", givenAnswer: "Polen" },
        { correctAnswer: "Holland", givenAnswer: "Holland" },
      ],
    },
    {
      gameId: "game_dummy_2",
      answers: [
        { correctAnswer: 18, givenAnswer: 18 },
        { correctAnswer: 4, givenAnswer: 6 },
        { correctAnswer: 25, givenAnswer: 25 },
      ],
    },
  ],

  // Set 2: mostly wrong
  [
    {
      gameId: "game_dummy_1",
      answers: [
        { correctAnswer: "Danmark", givenAnswer: "Sverige" },
        { correctAnswer: "Sverige", givenAnswer: "Norge" },
        { correctAnswer: "Norge", givenAnswer: "Norge" },
      ],
    },
    {
      gameId: "game_dummy_2",
      answers: [
        { correctAnswer: 18, givenAnswer: 30 },
        { correctAnswer: 4, givenAnswer: 4 },
        { correctAnswer: 25, givenAnswer: 10 },
      ],
    },
    {
      gameId: "game_dummy_2",
      answers: [
        { correctAnswer: 12, givenAnswer: 0 },
        { correctAnswer: 30, givenAnswer: 22 },
        { correctAnswer: 8, givenAnswer: 8 },
      ],
    },
  ],
];
