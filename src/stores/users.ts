import { defineStore } from 'pinia';
import { ref } from 'vue';
import { db } from '@/config/firebase';
import { collection, DocumentReference, getDocs, query, where, doc, getDoc, documentId } from 'firebase/firestore';
import type { User } from '@/types/databaseTypes';

export const useUserStore = defineStore('users', () => {

    const currentlyViewing = ref<User>;
    
    // Henter brugere ud fra et felt, fx alle med en bestemt rolle
    async function fetchUsersWhere(field: string, value: string) {
    // Bygger en forespørgsel med et where-filter
        const q = query(collection(db, 'users'), where(field, '==', value));
        // Kører forespørgslen
        const snapshot = await getDocs(q);

        // Mapper resultaterne til user-objekter
        return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as User);
    }

    // Gets one user by its document ID (the username), or null if it does not exist
    async function getUser(userId: string): Promise<User | null> {
        const user = await getDoc(doc(db, 'users', userId));

        if (!user.exists()) {
            return null;
        }

        return { id: user.id, ...user.data() as Omit<User, 'id'> };
    }

    return { fetchUsersWhere, getUser };
});

