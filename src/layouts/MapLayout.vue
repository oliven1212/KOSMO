<script setup lang="ts">
import ProfileInfo from '@/components/ProfileInfo.vue';
import Map from '@/components/icons/Map.vue';
import { useLoginStore } from '@/stores/login';

const loginStore = useLoginStore();

</script>

<template>
    <div class="w-vw--100 h-vh--100 flex fillScreen background">
        <Map class="w--auto h--100 ms--auto" />
    </div>
    <div class="w-vw--100 h-vh--100 grid fillScreen asideSplit">    
        <ProfileInfo v-if="loginStore.loggedIn == true"/>
        <slot/>
    </div>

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
