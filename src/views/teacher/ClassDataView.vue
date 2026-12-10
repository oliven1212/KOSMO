<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import StudentSelection from '@/components/StudentSelection.vue';
import DataChart from '@/components/DataChart.vue';
import type { DataChartItem } from '@/components/DataChart.vue';
import { useClassroomStore } from '@/stores/classrooms';
import { useGameStore } from '@/stores/games';
import { getCountryNames } from '@/utils/countryData';
import type { GameResult, PersonalData } from '@/types/databaseTypes';
import type { GameAnswer } from '@/types/gameTypes';

const route = useRoute();
const classroomStore = useClassroomStore();
const gameStore = useGameStore();

// How many countries each pie chart shows, the ones with the most answers
const chartSize = 5;

// E.g. "3.X Elmelundskolen", empty until it has loaded
const title = ref<string>('');

// Filled from the class's rounds of the country game, empty until they have loaded
const wrongCountries = ref<DataChartItem[]>([]);
const correctCountries = ref<DataChartItem[]>([]);

// Counts the answers per country (the country the student had to find), largest first, limited to chartSize
function countByCountry(answers: GameAnswer[], names: Record<string, string>): DataChartItem[] {
    // { DNK: 3, SWE: 1, ... }: how many answers each country has
    const counts = answers.reduce((count: Record<string, number>, answer: GameAnswer): Record<string, number> => {
        const code = String(answer.correctAnswer);

        count[code] = (count[code] ?? 0) + 1;

        return count;
    }, {});

    return Object.entries(counts)
        .map(([code, value]): DataChartItem => {
            // The code is shown if the map file has no name for it
            return { label: names[code] ?? code, value };
        })
        .sort((a: DataChartItem, b: DataChartItem): number => {
            return b.value - a.value;
        })
        .slice(0, chartSize);
}

onMounted(async (): Promise<void> => {
    const classId = route.params.classId as string;

    // The modal's title, the class's students and the country names for the charts, fetched at the same time
    const [classTitle, students, names] = await Promise.all([
        classroomStore.getClassroomTitle(classId),
        classroomStore.getStudentsInClassroom(classId),
        getCountryNames(),
    ]);

    // Modal title, e.g. "3.A (Søndermarkskolen)"
    title.value = classTitle ?? '';

    // One query per student, since the rules only let a teacher read rounds one student at a time
    const resultsPerStudent = await Promise.all(students.map((student: PersonalData): Promise<GameResult[]> => {
        return gameStore.getGameResults(student.username);
    }));

    // Every answer the class has given in the country game
    const answers = resultsPerStudent
        .flat()
        .filter((result: GameResult): boolean => {
            return result.gameId === 'findCountry';
        })
        .flatMap((result: GameResult): GameAnswer[] => {
            return result.answers;
        });

    // The "Korrekte svar" and "Forkerte svar" pie charts
    correctCountries.value = countByCountry(answers.filter((answer: GameAnswer): boolean => {
        return answer.givenAnswer === answer.correctAnswer;
    }), names);
    wrongCountries.value = countByCountry(answers.filter((answer: GameAnswer): boolean => {
        return answer.givenAnswer !== answer.correctAnswer;
    }), names);
});
</script>

<template>
    <TeacherLayout>
        <div class="w--100 grid classData">
            <StudentSelection :class-id="route.params.classId as string" class="flex--just-self-end classData__students" />

            <MenuModal
            :title="title"
            :close-to="{ name: 'teacher-menu', params: { classId: route.params.classId } }"
            class="min-w--0 min-h--0 classData__menu"
            >
                <h3 class="m--0 font--center font--h2">Navngiv jordens lande</h3>

                <div class="flex flex--row flex--just-around flex--wrap flex--gap-4">
                    <section class="flex flex--column flex--gap-2">
                        <h3 class="m--0 font--center font--h3">Forkerte svar</h3>
                        <DataChart :items="wrongCountries" />
                    </section>
                    <section class="flex flex--column flex--gap-2">
                        <h3 class="m--0 font--center font--h3">Korrekte svar</h3>
                        <DataChart :items="correctCountries" />
                    </section>
                </div>
            </MenuModal>
        </div>
    </TeacherLayout>
</template>

<style lang="scss" scoped>
.classData {
    height: 85vh;
    // The menu keeps the same 75% width and centered position as in MenuView,
    // the student list lives in the free space to the left of it
    grid-template-columns: 1fr 70% 1fr;

    &__students {
        grid-column: 1;
    }

    &__menu {
        grid-column: 2;
    }
}
</style>
