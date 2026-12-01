import { defineStore } from 'pinia';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { School } from '@/types/databaseTypes';

export const useSchoolStore = defineStore('schools', () => {

    // Gets one school by its document ID, or null if it does not exist
    async function getSchool(schoolId: string): Promise<School | null> {
        const school = await getDoc(doc(db, 'schools', schoolId));

        if (!school.exists()) {
            return null;
        }
        //Omit id cause its not part of the document but on school.id itself 
        return { id: school.id, ...school.data() as Omit<School, 'id'> };
    }

    return { getSchool };
});
