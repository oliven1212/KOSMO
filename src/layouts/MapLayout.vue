<script setup lang="ts">
import { useTemplateRef } from 'vue';
import ProfileInfo from '@/components/ProfileInfo.vue';
import Map from '@/components/icons/Map.vue';
import StageSelectModal from '@/components/modals/StageSelectModal.vue';
import { useGameStore } from '@/stores/games';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { useLoginStore } from '@/stores/login';

const loginStore = useLoginStore();
const gameStore = useGameStore();
const gameSettingsStore = useGameSettingsStore();
const stageSelectModal = useTemplateRef<InstanceType<typeof StageSelectModal>>('stageSelectModal');

// Opens the StageSelectModal for the task button that was pressed on the map
async function onSelectStage(gameId: string): Promise<void> {
    const game = await gameStore.getGame(gameId);

    if (!game) {
        return;
    }

    // getSettings gives the classroom's own settings, or the game's defaults if it has none
    const classroomId = loginStore.currentUser?.classroomIds[0];
    const settings = classroomId ? await gameSettingsStore.getSettings(classroomId, gameId) : null;

    stageSelectModal.value?.open(game, Number(settings?.totalTurns ?? 0));
}
</script>

<template>
    <div class="w-vw--100 h-vh--100 flex fillScreen background">
        <Map class="w--auto h--100 ms--auto" @select="onSelectStage" />
    </div>
    <div class="w-vw--100 h-vh--100 grid fillScreen asideSplit">    
        <ProfileInfo v-if="loginStore.loggedIn == true"/>
        <slot/>
    </div>

    <!-- Shown over the map when a task button is pressed. The play button opens the game -->
    <!-- TODO: open() is never told the task is locked until there is data for finished and unlocked games -->
    <StageSelectModal ref="stageSelectModal" />

</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;
    .fillScreen{
        position: absolute;
        overflow: hidden;
    }

    .background{
        background: c.$background;
        box-sizing: border-box;
        padding-right: 10%; //Moves the background left and right
    }

    .background svg{
        object-fit: contain;
    }

    .asideSplit{
        grid-template-columns: clamp(190px, 24%, 300px) minmax(0, 1fr); // ProfileInfo aldrig smallere end 190px, så modalen ikke lægger sig ovenpå
        column-gap: 16px;
        align-content: center;     // rækken får ProfileInfos højde, så modalen kan matche den
        pointer-events: none;      // tomme områder lader klik gå igennem til kortet

        > * {
            pointer-events: auto;  // men ProfileInfo, header osv. kan stadig klikkes
        }

        // Slot content does not count toward the row height, so ProfileInfo decides it.
        // The element then stretches to that height (grid default) and scrolls inside.
        // Dialogs (e.g. LoginModal) are left out: they open on top of everything and need their full height
        > :slotted(:not(dialog)) {
            contain: size;
        }
    }
</style>
