<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import { useClassroomStore } from '@/stores/classrooms';

const route = useRoute();
const classroomStore = useClassroomStore();

// E.g. "3.X Elmelundskolen", empty until it has loaded
const title = ref<string>('');

onMounted(async (): Promise<void> => {
    title.value = await classroomStore.getClassroomTitle(route.params.classId as string) ?? '';
});
</script>

<template>
    <TeacherLayout>
        <MenuModal :title="title"
        class="w--75"
        >

        </MenuModal>
    </TeacherLayout>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;

</style>
