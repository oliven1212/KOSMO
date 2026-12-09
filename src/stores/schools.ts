import { ref } from 'vue';
import { defineStore } from 'pinia';
import { doc, getDoc, collection, getDocs, query, where, documentId  } from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { School } from '@/types/databaseTypes';

export const useSchoolStore = defineStore('schools', () => {

    // Hentede skoler gemt med skolens id som nøgle, så de er nemme at slå op
    const schools = ref<Record<string, School>>({});

    // Gets one school by its document ID, or null if it does not exist
    async function getSchool(schoolId: string): Promise<School | null> {
        const school = await getDoc(doc(db, 'schools', schoolId));

        if (!school.exists()) {
            return null;
        }
        //Omit id cause its not part of the document but on school.id itself 
        return { id: school.id, ...school.data() as Omit<School, 'id'> };
    }

    // Henter de skoler der mangler ud fra en liste af id'er, returnerer ingenting
    async function fetchSchoolsByIds(ids: string[]): Promise<void> {
        // Fjerner dubletter og skoler vi allerede har hentet
        const missingIds = [...new Set(ids)].filter((id) => !(id in schools.value));

        // Stopper hvis alle skoler allerede er hentet (sparer reads)
        if (missingIds.length === 0) {
            return;
        }

        // Deler id'erne i grupper på max 30, fordi en in-query ikke må have flere
        const chunks: string[][] = [];

        // Løber igennem id'erne 30 ad gangen
        for (let i = 0; i < missingIds.length; i += 30) {
        // Tilføjer en gruppe på op til 30 id'er
            chunks.push(missingIds.slice(i, i + 30));
        }

        // Kører én query pr. gruppe parallelt
        const snapshots = await Promise.all(
        // Henter skoler hvis dokument-id er i gruppen
            chunks.map((chunk) =>
                getDocs(query(collection(db, 'schools'), where(documentId(), 'in', chunk))),
            ),
        );

        // Gemmer hver hentet skole i state under sit id
        for (const snap of snapshots) {
        // Løber igennem dokumenterne i dette snapshot
            for (const d of snap.docs) {
                // Tilføjer skolen med id og data
                schools.value[d.id] = { id: d.id, ...d.data() } as School;
            }
        }
    }


    return { schools ,getSchool, fetchSchoolsByIds };
});
