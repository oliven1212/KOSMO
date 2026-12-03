<script setup lang="ts">
import { TaskIcon } from '@/components/icons';

const props = defineProps<{
    gameId: string; // the games document the button opens, e.g. 'findCountry'
    label: string;  // tekst til skærmlæsere
    x: number;      // position på kortet
    y: number;
}>();

const emit = defineEmits<{
    /** The button was pressed, the map shows the game's StageSelectModal */
    select: [gameId: string];
}>();

function onSelect(): void {
    emit('select', props.gameId);
}
</script>

<template>
    <!-- A <g> and not a <button>, because it sits inside the map's <svg> where HTML elements are not allowed -->
    <g
        role="button"
        tabindex="0"
        :aria-label="label"
        class="task-button"
        @click="onSelect"
        @keydown.enter="onSelect"
        @keydown.space.prevent="onSelect">
        <TaskIcon :x="x" :y="y" width="112" height="116" />
    </g>
</template>

<style lang="scss" scoped>
.task-button {
    cursor: pointer;

    svg {
        transition: transform 0.15s;
        transform-box: fill-box;
        transform-origin: center;
    }

    &:hover svg {
        transform: scale(1.03);
    }
}
</style>
