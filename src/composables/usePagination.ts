import { computed, nextTick, ref, watch, type ComputedRef, type Ref } from 'vue';

// Det usePagination() giver tilbage
export interface UsePagination<T> {
    page: Ref<number>;                // den side man står på, 0 = første side
    pageCount: ComputedRef<number>;   // hvor mange sider der er i alt
    pageItems: ComputedRef<T[]>;      // det, der skal vises på siden lige nu
    hasPrev: ComputedRef<boolean>;
    hasNext: ComputedRef<boolean>;
    prev: () => void;
    next: () => void;
}

// Deler en liste op i sider, så der aldrig skal scrolles.
// area er det element, listen skal være inden i. Den måler, hvor mange kort der kan være i
// bredden (gridets kolonner) og i højden (kortets højde), og laver så sider med præcis så mange
export function usePagination<T>(items: Ref<T[]>, area: Ref<HTMLElement | null>): UsePagination<T> {
    const page = ref<number>(0);

    // Indtil der er målt, vises alt på én side (et stort tal og ikke Infinity, for 0 × Infinity giver NaN)
    const pageSize = ref<number>(Number.MAX_SAFE_INTEGER);

    const pageCount = computed<number>(() => {
        return Math.max(1, Math.ceil(items.value.length / pageSize.value));
    });

    const pageItems = computed<T[]>(() => {
        const start = page.value * pageSize.value;

        return items.value.slice(start, start + pageSize.value);
    });

    const hasPrev = computed<boolean>(() => page.value > 0);
    const hasNext = computed<boolean>(() => page.value < pageCount.value - 1);

    function prev(): void {
        if (hasPrev.value) {
            page.value -= 1;
        }
    }

    function next(): void {
        if (hasNext.value) {
            page.value += 1;
        }
    }

    // Regner ud, hvor mange kort der kan være på én side lige nu
    function measure(): void {
        const grid = area.value?.firstElementChild;
        const card = grid?.firstElementChild;

        // Der skal være mindst ét kort at måle på
        if (!area.value || !(grid instanceof HTMLElement) || !(card instanceof HTMLElement)) {
            return;
        }

        const style = getComputedStyle(grid);
        const columns = style.gridTemplateColumns.split(' ').length;
        const gap = parseFloat(style.rowGap) || 0;

        // Hvor mange rækker kort der er plads til i højden (altid mindst én)
        const rows = Math.max(1, Math.floor((area.value.clientHeight + gap) / (card.offsetHeight + gap)));

        pageSize.value = columns * rows;
    }

    // Mål igen, hver gang området skifter størrelse (fx når vinduet ændres)
    watch(area, (element, _old, onCleanup) => {
        if (!element) {
            return;
        }

        const observer = new ResizeObserver(() => {
            measure();
        });

        observer.observe(element);
        onCleanup(() => {
            observer.disconnect();
        });
    }, { immediate: true, flush: 'post' });

    // Mål igen, når der kommer flere eller færre ting i listen
    watch(() => items.value.length, () => {
        void nextTick(measure);
    });

    // Bliver der færre sider (fx større skærm), så hop til den sidste, der findes
    watch(pageCount, (count) => {
        if (page.value > count - 1) {
            page.value = count - 1;
        }
    });

    return { page, pageCount, pageItems, hasPrev, hasNext, prev, next };
}
