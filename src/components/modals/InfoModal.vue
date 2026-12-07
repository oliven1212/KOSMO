<!--
    InfoModal

    Som MenuModal, men uden faner og med scroll i indholdet. Til sider hvor læreren redigerer noget.

    Brug:
        <InfoModal title="Rediger Landespil">
            ... indholdet ...
            <template #actions>
                <AcceptButton @click="save" />
            </template>
        </InfoModal>

    Knapperne i #actions står nederst til højre, udenfor scroll-området, så de aldrig dækker indholdet.
-->

<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router';
import HeaderElement from '@/components/HeaderElement.vue'; // overskriften i toppen
import CloseButton from '@/components/buttons/CloseButton.vue'; // den eksisterende luk-knap

defineProps<{
    title: string; // overskriften
    tts?: boolean; // om overskriften kan læses op
    /** Where the close button leads. Without it, the button's own default is used */
    closeTo?: RouteLocationRaw;
}>();
</script>

<template>
    <div class="p--2 flex flex--column flex--gap-2 infoModal">
        <!-- Overskrift i toppen, som i MenuModal -->
        <HeaderElement :title="title" :tts="tts" />

        <div class="p--3 modal infoModal__content">
            <!-- Luk-knappen til højre, ovenover indholdet -->
            <div class="infoModal__top">
                <CloseButton :to="closeTo" class="infoModal__close" />
            </div>

            <!-- Kun dette område scroller, så scrollbaren bliver inde i den runde boks -->
            <div class="infoModal__scroll pe--2 pb--2">
                <slot />
            </div>

            <!-- Knapperne nederst til højre, kun hvis der er nogen. Ligger efter scroll-området og ikke ovenpå det -->
            <div v-if="$slots.actions" class="infoModal__actions">
                <slot name="actions" />
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.infoModal {
    box-sizing: border-box;

    &__content {
        flex: 1;
        min-height: 0; // lader boksen blive mindre, så scroll-området kan scrolle
        display: flex;
        flex-direction: column;
        gap: 16px; // luft mellem rækkerne
    }

    &__top {
        display: flex;
        justify-content: flex-end; // luk-knappen til højre
    }

    &__close {
        width: 44px;
        height: 44px;
    }

    &__scroll {
        flex: 1;
        min-height: 0; // uden den vokser området i stedet for at scrolle
        overflow: auto; // scroller indholdet, ikke siden (kræver at modalen har en højde)
        display: flex;
        flex-direction: column;
        gap: 24px;
        scrollbar-width: thin;
    }

    &__actions {
        display: flex;
        justify-content: flex-end; // knapperne til højre
        gap: 12px;
    }
}
</style>