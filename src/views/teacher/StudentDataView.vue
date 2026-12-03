<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import StudentSelection from '@/components/StudentSelection.vue';

const route = useRoute();

// The student's username, e.g. "emni74871". Computed, so it updates when another student is chosen
const title = computed((): string => {
    return route.params.studentId as string;
});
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
            </MenuModal>
        </div>
    </TeacherLayout>
</template>

<style lang="scss" scoped>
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
}
</style>
