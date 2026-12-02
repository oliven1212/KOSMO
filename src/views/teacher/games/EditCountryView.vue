<script setup lang="ts">
import { ref } from 'vue';
import TeacherLayout from '@/layouts/TeacherLayout.vue';
import { MenuModal, ListContainer } from '@/components';
import { countryCode } from '@/utils/countryData';

const regionsPicked = ref([]);
const countriesPicked = ref([]);

const dropdownOpen = ref(false);

</script>

<template>
    <TeacherLayout>
        <MenuModal :title="'Rediger Landespil'">
            <h2>Regioner</h2>
            <ListContainer :columns="2">
                <div v-for="region in gameSettingStore" class="pickerCard" :class="picked ? regionsPicked.includes(region.id)"></div>
            </ListContainer>
            <h2>Lande</h2>
            <ListContainer :columns="2">
                <div
                class="flex flex--align-center flex--gap-2 p--2 ps--4 pickerCard"
                @click="dropdownOpen = !dropdownOpen"
                >
                Vælg land(e)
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
                <div v-for="country in gameSettingStore.regionCountries" class="pickerCard" :class="picked ? countriesPicked.includes(regionsPicked.includes(countriesPicked.regionId))"></div>
            </ListContainer>
        </MenuModal>
    </TeacherLayout>
</template>

<style lang="scss" scoped>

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

.pickerCard {
    border-radius: 12px;
    background-color: c.$modalDark;
    color: c.$secondary;
    font-size: 20px;
    font-weight: 700;

    &.picked {
        background-color: c.$achievementUnlocked;
    }
}

</style>