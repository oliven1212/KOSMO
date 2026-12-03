<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ListContainer, MenuModal } from '@/components';
import { useLoginStore } from '@/stores/login';
import { useClassroomStore } from '@/stores/classrooms';

const loginStore = useLoginStore();
const classroomStore = useClassroomStore();

const dropdownOpen = ref(false);

// Aktiverer en classroom og lukker dropdown'en, returnerer ingenting
async function handleAdd(classroomId: string): Promise<void> {
    // Sætter classroom aktiv via storen (opdaterer både database og state)
    await classroomStore.setClassroomActive(classroomId, true);
    // Lukker dropdown'en igen
    dropdownOpen.value = false;
}

onMounted(async (): Promise<void> => {
    const classroomIds = loginStore.currentUser?.classroomIds ?? [];

    // Viser hele brugeren, så du kan se de faktiske feltnavne
    console.log('currentUser:', loginStore.currentUser);

    console.log(classroomIds);

    await classroomStore.fetchClassrooms(classroomIds);
    // Viser hvad der faktisk blev hentet fra Firestore
    console.log('hentet:', classroomStore.classrooms);
    // Viser om isActive findes på de hentede classrooms
    console.log('med skole:', classroomStore.classroomsWithSchool);
});

</script>

<template>
    <div class="w-vw--100 h-vh--100 background flex flex--justify-center flex--align-center">
        <MenuModal :title="'Vælg eller tilføj klasse'" :close-to="{ name: 'teacher-login' }" class="menu-modal">
            <ListContainer :columns="2">
                <!-- Wrapper der er referencepunkt for den svævende liste -->
                <div v-if="classroomStore.inactiveClassrooms.length" class="dropdown">
                    <!-- Selve knappen, kun den toggler dropdown'en -->
                    <div
                        class="flex flex--align-center flex--gap-2 p--2 ps--4 classroomCard"
                        @click="dropdownOpen = !dropdownOpen"
                    >
                        Tilføj en ny klasse
                    </div>
                    <!-- Listen ligger udenfor knappen, så den ikke arver dens layout -->
                    <div v-show="dropdownOpen" class="dropdownList">
                        <!-- Går igennem de inaktive classrooms -->
                        <div
                            v-for="classroom in classroomStore.inactiveClassrooms"
                            :key="classroom.id"
                            class="flex flex--align-center flex--gap-2 p--2 ps--4 classroomCard"
                            @click="handleAdd(classroom.id)"
                        >
                            {{ classroom.name }} ({{ classroom.schoolName }})
                        </div>
                    </div>
                </div>
                <!-- Går igennem de aktive classrooms -->
                <RouterLink
                    v-for="classroom in classroomStore.activeClassrooms"
                    :key="classroom.id"
                    :to="{ name: 'teacher-menu', params: { classId: classroom.id } }"
                    class="flex flex--align-center flex--gap-2 p--2 ps--4 classroomCard exists"
                >
                    <!-- Viser klassens navn og skolens navn -->
                    {{ classroom.name }} ({{ classroom.schoolName }})
                </RouterLink>
            </ListContainer>
        </MenuModal>
    </div>
</template>

<style scoped lang="scss">
@use '@/assets/scss/abstracts/colors' as c;

.background{
    background-color: c.$background;
    inset: 0;
    position: fixed;

    & .menu-modal{
    // Eksplicit bredde, fordi contain: size gør at modalen ikke kan regne den ud selv
    width: min(900px, calc(100vw - 48px));
    // Eksplicit højde, af samme grund (contain: size giver ellers 0 i højden)
    height: min(700px, calc(100vh - 48px));
    // Fjerner den højre margen fra komponenten, så modalen kan centreres
    margin-right: 0;
    // Centrerer modalen vandret (og lodret) i flex-containeren
    margin: auto;
}

}

.classroomCard {
    border-radius: 12px;
    background-color: c.$modalDark;
    color: c.$secondary;
    font-size: 20px;
    font-weight: 700;

    &.exists {
        background-color: c.$achievementUnlocked;
    }
}

// Wrapper der gør, at listen kan placeres i forhold til knappen
.dropdown {
    // Referencepunkt for position: absolute på listen
    position: relative;
}

// Selve den svævende liste
.dropdownList {
    // Almindelig liste i flowet, så den ikke klippes af scroll-containeren
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;

        & .classroomCard {
        // Viser at rækken kan klikkes på
        cursor: pointer;
    }
}

</style>