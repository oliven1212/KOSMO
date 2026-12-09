// Seeds the local Firebase emulators with the normal seed data before the e2e tests (npm run test:e2e).
// It reuses the data and builders in seed/, but needs no service account key: `firebase emulators:exec` sets
// FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST, so the Admin SDK talks to the emulators instead of the cloud
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { seedPersonalData } from '../seed/personalData';
import { seedUsers } from '../seed/users';
import { seedGameResults } from '../seed/gameResults';
import { seedGameSettings } from '../seed/gameSettings';
import { schools } from '../seed/data/schools';
import { classrooms } from '../seed/data/classrooms';
import { achievements } from '../seed/data/achievements';
import { kosmoCustomization } from '../seed/data/kosmoCustomization';
import { games } from '../seed/data/games';

// Never write to a real project by mistake
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    console.error('✘ The emulators are not running. Use npm run test:e2e');
    process.exit(1);
}

initializeApp({ projectId: 'demo-kosmo' });
const db = getFirestore();

db.settings({ ignoreUndefinedProperties: true });

// Writes a list to a collection. The id becomes the document ID, the rest becomes the fields
async function writeCollection(name: string, items: { id: string }[]): Promise<void> {
    for (let i = 0; i < items.length; i += 400) {
        const batch = db.batch();

        for (const { id, ...data } of items.slice(i, i + 400)) {
            batch.set(db.collection(name).doc(id), data);
        }
        await batch.commit();
    }
    console.log(`✔ ${name}: ${items.length} documents`);
}

async function main(): Promise<void> {
    await writeCollection('kosmoCustomization', kosmoCustomization);
    await writeCollection('achievements', achievements);
    await writeCollection('games', games);
    await writeCollection('schools', schools);
    await writeCollection('classrooms', classrooms);
    await writeCollection('gameSettings', seedGameSettings());
    await writeCollection('personalData', await seedPersonalData());
    await writeCollection('users', seedUsers());
    await writeCollection('gameResults', seedGameResults());
}

main()
    .then((): void => {
        process.exit(0);
    })
    .catch((error: unknown): void => {
        console.error(error);
        process.exit(1);
    });
