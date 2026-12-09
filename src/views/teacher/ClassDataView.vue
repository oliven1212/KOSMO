<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import StudentSelection from '@/components/StudentSelection.vue';
import DataChart from '@/components/DataChart.vue';
import type { DataChartItem } from '@/components/DataChart.vue';
import { useClassroomStore } from '@/stores/classrooms';

const route = useRoute();
const classroomStore = useClassroomStore();

// E.g. "3.X Elmelundskolen", empty until it has loaded
const title = ref<string>('');

const wrongCountries = ref<DataChartItem[]>([
    { label: 'Grønland', value: 10 },
    { label: 'Skotland', value: 5 },
    { label: 'Sverige', value: 2 },
    { label: 'Norge', value: 2 },
    { label: 'Danmark', value: 1 },
]);
const correctCountries = ref<DataChartItem[]>([
    { label: 'Danmark', value: 19 },
    { label: 'Sverige', value: 18 },
    { label: 'Norge', value: 18 },
    { label: 'Skotland', value: 15 },
    { label: 'Grønland', value: 10 },
]);

onMounted(async (): Promise<void> => {
    title.value = await classroomStore.getClassroomTitle(route.params.classId as string) ?? '';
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
