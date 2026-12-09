// types.ts – interfaces til alle dokumenter i Firestore
// Alle interfaces har et "id" i seed-filerne. Det bliver dokument-ID'et og gemmes IKKE som felt i dokumentet.
import type { Timestamp } from 'firebase/firestore';
import type { GameAnswer } from '@/types/gameTypes';

export type Role = 'teacher' | 'student'; // de to roller i appen
export type Category = 'hair' | 'clothing' | 'items'; // faner i garderoben der hentes fra databasen (krop ligger i koden)


export interface School {
  id: string; // dokument-ID
  name: string; // skolens navn
  emailSuffix: string; // the part after the username in this school's e-mails, e.g. "@sondermark.test.dk"
}

export interface Classroom {
  id: string; // dokument-ID
  name: string; // fx "3.A"
  isActive: boolean; // true når en lærer har oprettet klassen i appen (så findes elevernes users)
  schoolId: string; // reference til schools
}

export interface PersonalData {
  id: string; // document ID = Auth uid
  username: string; // the part of the e-mail before the @, e.g. "peve88912"
  name: string; // navn fra "staten"
  classroomIds: string[]; // klasser personen tilhører
}

export interface Achievement {
  id: string; // dokument-ID (fx "firstLanding")
  title: string; // titel
  description: string; // beskrivelse
  goal?: number; // hvor mange gange det skal ske (uden goal er én gang nok)
  condition?: string; // TODO: betingelsen. Format er ikke besluttet endnu, så feltet er tomt i seed-dataen
}

export interface KosmoCustomization {
  id: string; // dokument-ID
  name: string; // navn som vises i appen (fx "Gul hoodie")
  category: Category; // hovedkategori = fane i garderoben (og slot-navn i equippedClothing)
  svgName?: string; // SVG-fil der tegnes
  price?: number; // pris i mønter
}

export interface Kosmo {
    kosmoName: string; // kosmos navn
    skinColor: string; // valgt hudfarve som nøgle fra koden (fx "mint"). Fjern feltet, hvis det gemmes et andet sted
    equippedClothing: Record<string, string>; // slot (= category) -> kosmoCustomization-ID
    unlockedClothingIds: string[]; // alt kosmo har låst op
}

// A game and its default settings. The document ID describes the game
export interface Game {
    id: string; // document ID, e.g. "findCountry"
    fileName: string; // the game's view file in the code, with file type
    routeName: string; // the route the game opens on, e.g. "graense-minigame"
    title: string; // the game's name, shown in the StageSelectModal
    description: string; // a short text about the game, shown in the StageSelectModal
    settings: Record<string, unknown>; // default settings, different from game to game
}

// A classroom's settings for one game
export interface GameSettings {
    id: string; // document ID = `${classroomId}_${gameId}`
    classroomId: string; // reference to classrooms
    gameId: string; // reference to games
    settings: Record<string, unknown>; // same fields as the game's default settings
}

// One played round of a game. Its own collection, so saving a round is a single new document
export interface GameResult {
    id: string; // document ID
    userId: string; // the student's username (users document ID)
    gameId: string; // reference to games, e.g. "findCountry"
    playedAt: Timestamp; // when the round was played
    answers: GameAnswer[];
}

export interface User {
    id: string; // document ID = username from the matching personalData
    personalId: string; // the username of the matching personalData
    email: string; // username + the school's emailSuffix, made when seeding
    role: Role; // lærer eller elev
    classroomIds: string[]; // copied from personalData when seeding (teachers can have more than one)
    coins?: number; // mønter (kun elever)
    xp?: number; // erfaringspoint (kun elever)
    unlockedAchievementIds?: string[]; // oplåste achievements (kun elever)
    achievementProgress?: Record<string, number>; // achievementId -> count so far, for goals above 1 (students only)
    kosmo?: Kosmo; // indlejret map (kun elever har en kosmo, lærere har ingen)
}
