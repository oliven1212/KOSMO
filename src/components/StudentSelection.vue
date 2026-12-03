<script setup lang="ts">
import { onMounted, ref } from 'vue';
import HeaderElement from '@/components/HeaderElement.vue';
import StudentCard from '@/components/StudentCard.vue';
import { useClassroomStore } from '@/stores/classrooms';
import type { PersonalData } from '@/types/databaseTypes';

const props = defineProps<{
    /** The classroom whose students are listed */
    classId: string;
}>();

const classroomStore = useClassroomStore();

// Empty until the students have loaded
const students = ref<PersonalData[]>([]);

// Loaded once. A new classroom means going back to the classroom selection, which mounts the component again
onMounted(async (): Promise<void> => {
    students.value = await classroomStore.fetchStudentsInClassroom(props.classId);
});
</script>

<template>
    <div class="h--100 min-h--0 max-w--100 p--2 flex flex--column flex--gap-2 studentSelection">
        <HeaderElement title="Vælg elev" class="flex--just-center" />

        <div class="p--2 min-h--0 flex flex--column modal studentSelection__grow">
            <!-- So the scrollbar stays inside the rounded box -->
            <div class="flex flex--column flex--gap-3 studentSelection__grow studentSelection__scroll">
                <StudentCard
                v-for="student in students"
                :key="student.id"
                :to="{ name: 'teacher-student-data', params: { classId, studentId: student.username } }"
                :username="student.username"
                :name="student.name"
                />
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.studentSelection {
    width: 24ch; // based on characters

    &__grow {
        flex: 1;
    }

    &__scroll {
        overflow: auto;
        scrollbar-width: thin;
    }
}
</style>
