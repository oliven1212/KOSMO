<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';

defineProps<{
    /** Where the card leads when it is pressed */
    to: RouteLocationRaw;
    /** The student's UniLogin username, e.g. "vabr48837" */
    username: string;
    /** The student's full name */
    name: string;
}>();
</script>

<template>
    <!-- A link and not a <button>, because pressing it changes route -->
    <RouterLink :to="to" class="w--100 py--2 px--3 flex flex--column flex--align-start studentCard">
        <span class="studentCard__text">{{ username }}</span>
        <span class="font--bold studentCard__text">{{ name }}</span>
    </RouterLink>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;

.studentCard {
    background-color: c.$modalDark;
    border-radius: 12px;
    color: c.$secondary;
    text-decoration: none;
    box-sizing: border-box;

    // RouterLink adds this class when the card's student is the one being viewed
    &.router-link-exact-active {
        background-color: c.$achievementUnlocked;
    }

    &__text {
        font-size: 14px;
        line-height: 1.2;
    }
}
</style>
