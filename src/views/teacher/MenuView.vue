<script setup lang="ts">
import MenuModal from '@/components/modals/MenuModal.vue';
</script>

<template>
    <MenuModal :title="''">
        <RouterLink 
        :to=" { name: 'achievement' } " 
        aria-label="achievement" 
        >

    </RouterLink>

    </MenuModal>
</template>

<style lang="scss" scoped>
</style>
