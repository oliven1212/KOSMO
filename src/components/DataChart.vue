<script setup lang="ts">
import { computed } from 'vue';
import { Pie } from 'vue-chartjs';
import { ArcElement, Chart, Tooltip } from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';

export interface DataChartItem {
    label: string;
    value: number;
}

const props = defineProps<{
    items: DataChartItem[];
}>();

// Only the parts of Chart.js a pie chart needs, so the rest is left out of the bundle
Chart.register(ArcElement, Tooltip);

// One color per slice, in the same order as the items. The dots in the list use the same colors
const sliceColors: string[] = ['#D9A400', '#D23A3D', '#3538C4', '#4E9F2A', '#8A2FC0'];

function colorFor(index: number): string {
    return sliceColors[index % sliceColors.length] ?? '';
}

const chartData = computed((): ChartData<'pie'> => {
    return {
        labels: props.items.map((item: DataChartItem): string => {
            return item.label;
        }),
        datasets: [{
            data: props.items.map((item: DataChartItem): number => {
                return item.value;
            }),
            backgroundColor: props.items.map((_, index: number): string => {
                return colorFor(index);
            }),
            borderWidth: 0,
        }],
    };
});

const chartOptions: ChartOptions<'pie'> = {
    responsive: true,
    maintainAspectRatio: true,
    // Room for a slice that grows on hover (hoverOffset), so its edge is not cut off
    layout: { padding: 4 },
    plugins: {
        // The legend is our own list next to the chart
        legend: { display: false },
        // The slice's share in percent inside each slice. The count is shown on hover and in the list
        datalabels: {
            color: '#FFFBF4',
            font: { family: '\'Baloo 2\', sans-serif', weight: 'bold', size: 14 },
            // Measured in from the outer edge towards the center. 0.3 = 30% of the radius from the edge
            // (the default is the middle of the slice, 50%)
            anchor: 'end',
            align: 'start',
            offset: (context): number => {
                const area = context.chart.chartArea;

                return Math.min(area.width, area.height) / 2 * 0.2;
            },
            formatter: (value: number, context): string => {
                const total = (context.dataset.data as number[]).reduce((sum: number, current: number): number => {
                    return sum + current;
                }, 0);

                return total === 0 ? '' : `${Math.round(value / total * 100)}%`;
            },
        },
    },
};
</script>

<template>
    <div class="flex flex--row flex--align-center flex--gap-4">
        <div class="dataChart__pie">
            <!-- datalabels is only added to this chart, not to every chart in the app -->
            <Pie :data="chartData" :options="chartOptions" :plugins="[ChartDataLabels]" />
        </div>

        <ul class="m--0 p--0 flex flex--column flex--gap-2 font--bold dataChart__list">
            <li
            v-for="(item, index) in items"
            :key="item.label"
            class="flex flex--row flex--align-center flex--gap-2"
            >
                <span class="dataChart__dot" :style="{ backgroundColor: colorFor(index) }"></span>
                <span>{{ item.value }} {{ item.label }}</span>
            </li>
        </ul>
    </div>
</template>

<style lang="scss" scoped>
.dataChart {
    &__pie {
        position: relative; // Chart.js needs a relatively positioned container to size the canvas correctly
        width: 175px;
        aspect-ratio: 1;
        flex-shrink: 0;
    }

    &__list {
        list-style: none;
    }

    &__dot {
        width: 0.8em; // 80% of the font size
        height: 0.8em;
        border-radius: 50%;
    }
}
</style>
