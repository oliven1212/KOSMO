<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import StudentSelection from '@/components/StudentSelection.vue';
import { NextButton } from '@/components/buttons';
import { useClassroomStore } from '@/stores/classrooms';
import { useGameStore } from '@/stores/games';
import { useSchoolStore } from '@/stores/schools';
import { useUserStore } from '@/stores/users';
import StudentGameResultModal from '@/components/modals/StudentGameResultModal.vue';
import type { GameResult } from '@/types/databaseTypes';
import type { GameAnswer } from '@/types/gameTypes';

interface TaskRow {
    id: string; // the round's gameResults document ID
    game: string;
    playedAt: string; // when the round was played, e.g. "04.12.2026 14:30"
    correct: number;
    wrong: number;
    answers: GameAnswer[]; // shown in the StudentGameResultModal
}

const route = useRoute();
const classroomStore = useClassroomStore();
const gameStore = useGameStore();
const schoolStore = useSchoolStore();
const userStore = useUserStore();

// The student's username, e.g. "emni74871". Computed, so it updates when another student is chosen
const title = computed((): string => {
    return route.params.studentId as string;
});

// Empty until they have loaded
const kosmoName = ref<string>('');
const classroomName = ref<string>('');
const schoolName = ref<string>('');
const tasks = ref<TaskRow[]>([]);

const resultModal = useTemplateRef<InstanceType<typeof StudentGameResultModal>>('resultModal');

// Danish date with the time to the minute, e.g. "04.12.2026 14:30".
// Built by hand, since Danish toLocaleString writes the time with a dot (14.30)
function formatPlayedAt(date: Date): string {
    const day = date.toLocaleDateString('da-DK', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${day} ${hours}:${minutes}`;
}

// One row per played round, newest first, so a game played more than once gets a row for each round
function toTaskRows(results: GameResult[]): TaskRow[] {
    const sorted = [...results].sort((a: GameResult, b: GameResult): number => {
        return b.playedAt.toMillis() - a.playedAt.toMillis();
    });

    return sorted.map((result: GameResult): TaskRow => {
        // Counts the round's answers as correct or wrong
        const correct = result.answers.filter((answer): boolean => {
            return answer.givenAnswer === answer.correctAnswer;
        }).length;

        return {
            id: result.id,
            game: gameStore.games[result.gameId]?.title ?? result.gameId,
            playedAt: formatPlayedAt(result.playedAt.toDate()),
            correct,
            wrong: result.answers.length - correct,
            answers: result.answers,
        };
    });
}

// The classroom and school are the same for every student in the list, so they are loaded once
onMounted(async (): Promise<void> => {
    const classroom = await classroomStore.getClassroom(route.params.classId as string);

    classroomName.value = classroom?.name ?? '';

    if (classroom) {
        schoolName.value = (await schoolStore.getSchool(classroom.schoolId))?.name ?? '';
    }
});

// The view is reused when another student is chosen, so the student's own data loads again on every change
watch((): string => {
    return route.params.studentId as string;
}, async (studentId: string): Promise<void> => {
    // Fetches the student, their rounds and the games' names at the same time
    const [user, gameResults] = await Promise.all([
        userStore.getUser(studentId),
        gameStore.getGameResults(studentId),
        gameStore.getGames(),
    ]);

    // Fills the "Kosmonavn" box and the table
    kosmoName.value = user?.kosmo?.kosmoName ?? '';
    tasks.value = toTaskRows(gameResults);
}, { immediate: true }); // Also runs once when the page opens
</script>

<template>
    <TeacherLayout>
        <div class="w--100 grid studentData">
            <StudentSelection :class-id="route.params.classId as string" class="flex--just-self-end studentData__students" />

            <MenuModal
            :title="title"
            :close-to="{ name: 'teacher-class-data', params: { classId: route.params.classId } }"
            class="min-w--0 min-h--0 studentData__menu"
            >
                <div class="grid grid--cols-2 grid--gapcol-3 grid--gaprow-3">
                    <div class="flex flex--column flex--gap-2">
                        <h3 class="m--0 font--h3">
                            Kosmonavn
                        </h3>
                        <p class="m--0 p--3 studentData__box">{{ kosmoName }}</p>
                    </div>
                    <div class="flex flex--column flex--gap-2">
                        <h3 class="m--0 font--h3">
                            Unilogin brugernavn
                        </h3>
                        <p class="m--0 p--3 studentData__box">{{ title }}</p>
                    </div>
                    <div class="flex flex--column flex--gap-2">
                        <h3 class="m--0 font--h3">
                            Klasse
                        </h3>
                        <p class="m--0 p--3 studentData__box">{{ classroomName }}</p>
                    </div>
                    <div class="flex flex--column flex--gap-2">
                        <h3 class="m--0 font--h3">
                            Skole
                        </h3>
                        <p class="m--0 p--3 studentData__box">{{ schoolName }}</p>
                    </div>
                </div>

                <section class="flex flex--column flex--gap-2">
                    <h3 class="m--0 font--h3">
                        Udførte opgaver
                    </h3>

                    <div class="p--2 studentData__box">
                        <table class="w--100 studentData__table">
                            <thead>
                                <tr>
                                    <th class="py--1 px--2 studentData__gameColumn">Spil</th>
                                    <th class="py--1 px--2">Tidspunkt</th>
                                    <th class="py--1 px--2">Rigtige</th>
                                    <th class="py--1 px--2">Forkerte</th>
                                    <th class="py--1 px--2 font--center">Låst</th>
                                    <th class="py--1 px--2 font--center">Se svar</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="task in tasks" :key="task.id">
                                    <td class="py--1 px--2">{{ task.game }}</td>
                                    <td class="py--1 px--2">{{ task.playedAt }}</td>
                                    <td class="py--1 px--2">{{ task.correct }}</td>
                                    <td class="py--1 px--2">{{ task.wrong }}</td>
                                    <td class="py--1 px--2 font--center">
                                        <!-- Not implemented in testing period for easier usage and testing -->
                                        <input type="checkbox" :aria-label="`${task.game} er låst`" />
                                    </td>
                                    <td class="py--1 px--2 font--center">
                                        <NextButton
                                        :aria-label="`Se svar for ${task.game}`"
                                        class="studentData__answers"
                                        @click="resultModal?.open(task.game, task.answers)"
                                        />
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </MenuModal>

            <StudentGameResultModal ref="resultModal" />
        </div>
    </TeacherLayout>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;

.studentData {
    height: 85vh;
    // The menu keeps the same width and centered position as in ClassDataView,
    // the student list lives in the free space to the left of it
    grid-template-columns: 1fr 70% 1fr;

    &__students {
        grid-column: 1;
    }

    &__menu {
        grid-column: 2;
    }

    // The beige boxes behind the values and the table
    &__box {
        background-color: c.$modalDark;
        border-radius: 8px;
    }

    &__table {
        border-collapse: collapse;
        text-align: left;
    }

    // The game's name takes 40% of the width, the other columns share the rest
    &__gameColumn {
        width: 40%;
    }

    &__answers {
        margin: 0 auto; // button--round adds a top margin, here it is centered in its cell instead
        font-size: inherit; // buttons don't inherit the font size by themselves, so em would not match the table text
        width: 1.8em; // 1.5 times the table text
        height: 1.8em;
        padding: 2px;
    }
}
</style>
