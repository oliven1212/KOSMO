<script setup lang="ts">
import { AchievementCard, BodyPanel, BuyBox, ListContainer, TabBar } from '@/components';
import { AcceptButton, TryAgainButton } from '@/components/buttons';
import { useRoute } from 'vue-router';
import { useWardrobe } from '@/composables/useWardrobe';
import { useAchievements } from '@/composables/useAchievements';

import MapLayout from '@/layouts/MapLayout.vue';
import MenuModal from '@/components/modals/MenuModal.vue';
import ClothingCard from '@/components/ClothingCard.vue';

const route = useRoute();
const {
    activeTab, tabs, cards, unOwnedPrice, canSave, canAfford,
    select, saveAndClose, cancelTryOn, buyTryOn,
} = useWardrobe();

// Begge composables har 'cards', så præstationernes hedder achievementCards her
const { cards: achievementCards, unlockedCount, total } = useAchievements();
</script>

<template>
    <MapLayout>
        <MenuModal v-if="route.name === 'wardrobe'" class="homepage__modal" title="Garderobe">
            <template #tabs>
                <TabBar :tabs="tabs" v-model="activeTab" />
            </template>

            <BodyPanel v-if="activeTab === 'body'" />

            <ListContainer v-else :columns="4">
                <ClothingCard
                    v-for="card in cards"
                    :key="card.item.id"
                    v-bind="card.props"
                    @select="select(card.item)"
                ></ClothingCard>
            </ListContainer>

            <!-- Knapper nederst: Fortryd og Gem -->
            <div class="wardrobe__actions">
                <BuyBox
                    v-if="unOwnedPrice > 0"
                    class="wardrobe__buyBox"
                    :disabled="!canAfford"
                    @buy="buyTryOn" />
                <TryAgainButton aria-label="Fortryd" @click="cancelTryOn" />
                <AcceptButton :disabled="!canSave" @click="saveAndClose" />
            </div>
        </MenuModal>

        <MenuModal v-if="route.name === 'achievement'" class="homepage__modal" title="Præstationer">
            <p class="achievements__count">Du har {{ unlockedCount }} af {{ total }}.</p>

            <ListContainer :columns="2" :min-item-width="260">
                <AchievementCard
                    v-for="card in achievementCards"
                    :key="card.id"
                    :unlocked="true"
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
    }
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
