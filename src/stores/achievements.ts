import { computed, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useLoginStore } from '@/stores/login';
import { updateDocument } from '@/utils/firestore';
import type { Achievement, User } from '@/types/databaseTypes';
import type { AchievementId } from '@/types/achievements';

export const useAchievementStore = defineStore('achievements', () => {

    const loginStore = useLoginStore();

    const definitions = ref<Achievement[]>([]);
    const unlocked = ref<string[]>([]);
    const progress = ref<Record<string, number>>({});

    // Resolves when definitions and the student's status are loaded. Every write waits for it,
    // so an early unlock() can never be overwritten by the initial load
    let ready: Promise<void> = Promise.resolve();
    let definitionsLoaded = false;

    // Only counts ids that still exist as definitions, so it can never exceed the total
    const unlockedCount = computed<number>(() =>
        definitions.value.filter(achievement => unlocked.value.includes(achievement.id)).length,
    );

    function isUnlocked(id: string): boolean {
        return unlocked.value.includes(id);
    }

    // Definitions are the same for everyone, so they are only fetched once per session
    async function fetchDefinitions(): Promise<void> {
        if (definitionsLoaded) {
            return;
        }

        const snapshot = await getDocs(collection(db, 'achievements'));

        // The document id wins over any id field stored in the document itself
        definitions.value = snapshot.docs.map(d => ({ ...d.data(), id: d.id }) as Achievement);
        definitionsLoaded = true;
    }

    // Read straight from Firestore, because the user cached in localStorage can be outdated
    async function fetchStudentStatus(userId: string): Promise<void> {
        const snapshot = await getDoc(doc(db, 'users', userId));
        const data = snapshot.data() as Partial<User> | undefined;

        unlocked.value = data?.unlockedAchievementIds ?? [];
        progress.value = data?.achievementProgress ?? {};
    }

    async function load(user: User | null): Promise<void> {
        // Reset first, so one student never sees the status of the previous one
        unlocked.value = [];
        progress.value = {};

        if (!user || user.role !== 'student') {
            return;
        }

        try {
            await Promise.all([fetchDefinitions(), fetchStudentStatus(user.id)]);
        } catch (error) {
            console.error('Could not load achievements:', error);
        }
    }

    // Runs on login, on page reload with a cached user, and on logout
    watch(
        () => loginStore.currentUser?.id,
        () => {
            ready = load(loginStore.currentUser);
        },
        { immediate: true },
    );

    // Writes status and progress together, so a single call covers every change
    async function save(): Promise<void> {
        const userId = loginStore.currentUser?.id;

        if (!userId) {
            return;
        }

        try {
            // Copies, so Firestore never receives Vue's reactive proxies
            await updateDocument('users', userId, {
                unlockedAchievementIds: [...unlocked.value],
                achievementProgress: { ...progress.value },
            });
        } catch (error) {
            // The local state stays correct for this session even if the write fails
            console.error('Could not save achievements:', error);
        }
    }

    // Only students track achievements, the id must exist in the collection, and unlocked ones are done
    function canTrack(id: AchievementId): boolean {
        if (loginStore.currentUser?.role !== 'student') {
            return false;
        }

        if (!definitions.value.some(achievement => achievement.id === id)) {
            console.warn(`Achievement "${id}" does not exist in the achievements collection`);

            return false;
        }

        return !isUnlocked(id);
    }

    // Does nothing if already unlocked, so it may be called repeatedly
    async function unlock(id: AchievementId): Promise<void> {
        await ready;

        if (!canTrack(id)) {
            return;
        }

        unlocked.value.push(id);
        await save();
    }

    // Counts up and unlocks when the goal is reached
    async function addProgress(id: AchievementId, amount = 1): Promise<void> {
        await ready;

        if (!canTrack(id)) {
            return;
        }

        const goal = definitions.value.find(achievement => achievement.id === id)?.goal ?? 1;
        const count = (progress.value[id] ?? 0) + amount;

        progress.value[id] = count;

        if (count >= goal) {
            unlocked.value.push(id);
        }

        await save();
    }

    // For "in a row" achievements: a wrong answer starts over
    async function resetProgress(id: AchievementId): Promise<void> {
        await ready;

        // Nothing to reset, so skip the database write
        if (!canTrack(id) || !progress.value[id]) {
            return;
        }

        progress.value[id] = 0;
        await save();
    }

    return {
        definitions,
        unlocked,
        progress,
        unlockedCount,
        isUnlocked,
        unlock,
        addProgress,
        resetProgress,
    };
});