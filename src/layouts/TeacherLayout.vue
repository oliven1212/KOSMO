<script setup lang="ts">
</script>

<template>
    <div class="w-vw--100 h-vh--100 grid">
        <slot></slot>
    </div>
</template>

<style lang="scss" scoped>
@use '@/assets/scss/abstracts/colors' as c;
div{
    background-color: c.$background;
    grid-template-columns: 1fr; // one column filling the full width
    grid-template-rows: 1fr;    // one row filling the full height
    align-items: center;
    justify-items: center; // centers the items inside the full-width column
}
</style>
