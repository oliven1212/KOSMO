import { ref } from 'vue';
import { defineStore } from 'pinia';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useLoginStore } from './login';
import type { Role } from '@/types/databaseTypes';

// Checks what the logged-in user is allowed to see.
// Who the user is comes from the cached user (localStorage), but the role is always read from Firestore.
// The cached id can be changed in the browser, which is accepted since the app is only a demo
export const useAuthorizationStore = defineStore('authorization', () => {

    const loginStore = useLoginStore();

    // The role from the last check, null when nobody is logged in or the user was not found
    const role = ref<Role | null>(null);

    // Looks up the cached user's role in Firestore and saves it in role
    async function fetchRole(): Promise<Role | null> {
        // The id of the cached user is the username, which is also the document id in users
        const userId = loginStore.currentUser?.id;

        if (!userId) {
            role.value = null;

            return role.value;
        }

        const snapshot = await getDoc(doc(db, 'users', userId));

        role.value = (snapshot.data()?.role as Role | undefined) ?? null;

        return role.value;
    }

    // True when the logged-in user has requiredRole. If Firestore cannot be reached, the answer is false
    async function hasRole(requiredRole: Role): Promise<boolean> {
        try {
            return await fetchRole() === requiredRole;
        } catch {
            role.value = null;

            return false;
        }
    }

    return { role, fetchRole, hasRole };

});
