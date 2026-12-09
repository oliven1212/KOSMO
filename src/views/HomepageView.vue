<script setup lang="ts">
import { AchievementCard, BodyPanel, BuyBox, ListContainer, TabBar } from '@/components';
import { AcceptButton, NextButton, TryAgainButton } from '@/components/buttons';
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useWardrobe } from '@/composables/useWardrobe';
import { useAchievements } from '@/composables/useAchievements';
import { usePagination } from '@/composables/usePagination';

import MapLayout from '@/layouts/MapLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import ClothingCard from '@/components/ClothingCard.vue';

const route = useRoute();
const {
    activeTab, tabs, cards, unOwnedPrice, canSave, canAfford,
    select, saveAndClose, cancelTryOn, buyTryOn,
} = useWardrobe();

// Tøjet vises på sider i stedet for at scrolle. clothesArea er det felt, kortene skal passe ind i
const clothesArea = ref<HTMLElement | null>(null);
const { page, pageCount, pageItems, hasPrev, hasNext, prev, next } = usePagination(cards, clothesArea);

// Ny fane = start på første side
watch(activeTab, () => {
    page.value = 0;
});

// Begge composables har 'cards', så præstationernes hedder achievementCards her
const { cards: achievementCards, unlockedCount, total } = useAchievements();
</script>

<template>
    <MapLayout>
        <MenuModal v-if="route.name === 'wardrobe'" class="homepage__modal" title="Garderobe" :tts="true">
            <template #tabs>
                <TabBar :tabs="tabs" v-model="activeTab" />
            </template>

            <!-- Fylder hele modalen, så knapperne altid står samme sted nederst, og intet scroller -->
            <div class="wardrobe">
                <BodyPanel v-if="activeTab === 'body'" />

                <!-- Tøj: pil | én side kort | pil -->
                <div v-else class="wardrobe__clothes">
                    <NextButton
                        class="wardrobe__arrow wardrobe__arrow--prev"
                        :class="{ 'wardrobe__arrow--hidden': pageCount < 2 }"
                        aria-label="Forrige side"
                        :disabled="!hasPrev"
                        @click="prev" />

                    <!-- Her måler usePagination, hvor mange kort der er plads til -->
                    <div ref="clothesArea" class="wardrobe__page">
                        <ListContainer :columns="4">
                            <ClothingCard
                                v-for="card in pageItems"
                                :key="card.item.id"
                                v-bind="card.props"
                                @select="select(card.item)"
                            ></ClothingCard>
                        </ListContainer>
                    </div>

                    <NextButton
                        class="wardrobe__arrow"
                        :class="{ 'wardrobe__arrow--hidden': pageCount < 2 }"
                        aria-label="Næste side"
                        :disabled="!hasNext"
                        @click="next" />
                </div>

                <!-- Knapper nederst: sidetal, køb, Fortryd og Gem -->
                <div class="wardrobe__actions">
                    <span v-if="activeTab !== 'body' && pageCount > 1" class="wardrobe__pageText">
                        Side {{ page + 1 }} af {{ pageCount }}
                    </span>
                    <BuyBox
                        v-if="unOwnedPrice > 0"
                        class="wardrobe__buyBox"
                        :disabled="!canAfford"
                        @buy="buyTryOn" />
                    <TryAgainButton aria-label="Fortryd" @click="cancelTryOn" />
                    <AcceptButton :disabled="!canSave" @click="saveAndClose" />
                </div>
            </div>
        </MenuModal>

        <MenuModal v-if="route.name === 'achievement'" class="homepage__modal" title="Præstationer" :tts="true">
            <p class="achievements__count">Du har {{ unlockedCount }} af {{ total }}.</p>

            <ListContainer :columns="2" :min-item-width="260">
                <AchievementCard
                    v-for="card in achievementCards"
                    :key="card.id"
                    v-bind="card.props" />
            </ListContainer>
        </MenuModal>
    </MapLayout>
</template>

<style scoped lang="scss">
@use '@/assets/scss/abstracts/colors' as c;
@use '@/assets/scss/abstracts/sizes' as s;

.homepage__modal {
    margin-right: 12vw;

    @media (max-width: s.$breakpointCompact) {
        margin-right: 16px;   // på tablet er der ikke plads at spilde
        min-height: 70vh;     // på tablet er ProfileInfo lav, så modalen får selv plads nok til Krop og en side tøj uden scroll
    }
}

// Fylder hele modalens indhold: kortene i midten, knapperne fast nederst
.wardrobe {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

// Pil | side med kort | pil
.wardrobe__clothes {
    flex: 1;
    min-height: 0;   // må blive mindre end kortene, så de deles op i sider i stedet for at scrolle
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
}

// Feltet usePagination måler. overflow: hidden, så der aldrig kommer scroll
.wardrobe__page {
    align-self: stretch;
    min-height: 0;
    overflow: hidden;
}

.wardrobe__arrow {
    width: 56px;
    height: 56px;
    padding: 10px;

    // Er der kun én side, er pilene usynlige, men fylder stadig, så kortene ikke hopper
    &--hidden {
        visibility: hidden;
    }

    // Pilen er bredere end høj, så den skal passe i bredden, ellers bliver den skåret af i den runde knap
    :deep(svg) {
        width: 100%;
        height: auto;
    }

    // Samme pil som Næste, bare vendt
    &--prev :deep(svg) {
        transform: scaleX(-1);
    }
}

.wardrobe__pageText {
    margin-right: auto;   // står helt til venstre, knapperne til højre
    font-weight: 700;
    color: c.$secondary;
}

.wardrobe__actions {
    margin-top: auto; // skubber knapperne helt ned
    position: relative; // så køb-boksen kan placeres i midten af rækken
    display: flex;
    flex-wrap: wrap;   // så køb-boksen kan få sin egen række på små skærme
    justify-content: flex-end;
    align-items: center;
    gap: 16px;

    .button--round {
        width: 56px;
        height: 56px;
        padding: 10px;  // mindre end standard 16px, så ikonet bliver større
    }
}

// Midt i modalen, uafhængigt af knapperne til højre
.wardrobe__buyBox {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: max-content;              // teksten på én linje, når der er plads
    max-width: calc(100% - 288px);   // men aldrig ind over knapperne (2 × 56px + mellemrum, på begge sider)

    // På små skærme er der ikke plads i midten: boksen får sin egen række over knapperne
    @media (max-width: s.$breakpointCompact) {
        position: static;
        transform: none;
        width: auto;
        max-width: none;
        flex-basis: 100%;
    }
}

.achievements__count {
    margin: 0;
    font-size: 32px;
    color: c.$secondary;
}
</style>
