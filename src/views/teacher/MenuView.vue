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
        :close-to="{ name: 'teacher-home' }"
        class="w--75"
        >
            <RouterLink 
            :to=" { name: 'teacher-class-data', params: { classId: route.params.classId } } " 
            >
                <h3>Se klasse- og elevdata</h3>
                <p>Her du også adgang.</p>
            </RouterLink>
            <RouterLink 
            :to=" { name: 'teacher-games-editCountryView', params: { classId: route.params.classId } } " 
            >
                <h3>Rediger landespil</h3>
                <p>Her kan du redigere hvilke lande og områder der vises til eleverne i spillet om lande.</p>
            </RouterLink>
            <RouterLink class="disabled"
            :to=" { name: 'teacher-games-editTemperatureView', params: { classId: route.params.classId } } " 
            >
                <h3>Rediger temperaturspil</h3>
                <p>Her kan du redigere hvilke temperaturer der vises til eleverne i spillet om vands temperatur.</p>
            </RouterLink>
        </MenuModal>
    </TeacherLayout>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;

a{
    padding: 12px 16px;
    border-radius: 16px;
    background-color: c.$modalDark;
    color: c.$secondary;
    text-decoration: none;
    h3, p{
        margin: 0;
    }

}
.disabled{
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
}
</style>
