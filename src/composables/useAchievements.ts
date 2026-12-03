import { computed, type ComputedRef } from 'vue';
import { storeToRefs } from 'pinia';
import { useAchievementStore } from '@/stores/achievements';

// One card in the list: id for :key + the props AchievementCard needs
export interface AchievementCardData {
    id: string;
    props: {
        title: string;
        description: string;
        unlocked: boolean;
    };
}

export interface UseAchievements {
    cards: ComputedRef<AchievementCardData[]>;
    unlockedCount: ComputedRef<number>;
    total: ComputedRef<number>;
}

export function useAchievements(): UseAchievements {
    const achievementStore = useAchievementStore();
    const { unlockedCount, definitions } = storeToRefs(achievementStore);

    const cards = computed<AchievementCardData[]>(() =>
        definitions.value.map(achievement => ({
            id: achievement.id,
            props: {
                title: achievement.title,
                description: achievement.description,
                unlocked: achievementStore.isUnlocked(achievement.id),
            },
        })),
    );

    // A computed now, since the definitions arrive after the page has opened
    const total = computed<number>(() => definitions.value.length);

    return { cards, unlockedCount, total };
}