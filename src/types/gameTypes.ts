// gameTypes.ts – types shared by the games and the database

// One question: what was correct and what the student answered
export interface GameAnswer {
    correctAnswer: string | number; // e.g. "DNK" (country code) or -10 (temperature)
    givenAnswer: string | number;
}
