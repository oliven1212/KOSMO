// Import the Vue helpers and the types we use in the returned object
import { computed, ref, watch, type ComputedRef, type Ref } from 'vue';
// Import the game rules and the map
import { useCountryGame } from '@/composables/useCountryGame';
import { useCountryMap } from '@/composables/useCountryMap';
// Import the facts shown after each answer
import { getCountryFact } from '@/data/countryFacts';
// Import the phases every minigame shares
import type { GamePhase } from '@/data/types/gamePhase';

// Everything FindCountryView's template uses
export interface UseFindCountry {
    // Current phase of the game (decides which modal is open)
    phase: Ref<GamePhase>;
    // Number of turns, how many were correct, and the rewards, for the summary
    totalTurns: ComputedRef<number>;
    correctCount: Ref<number>;
    lastAnswerCorrect: Ref<boolean>;
    coins: ComputedRef<number>;
    xp: ComputedRef<number>;
    // The header text, what is read aloud from the header, and the fact after an answer
    headerText: ComputedRef<string>;
    headerSpeech: ComputedRef<string>;
    resultFact: ComputedRef<string>;
    // Whether the description and summary modals are open, and whether the description reads itself aloud
    showDescription: Ref<boolean>;
    speakOnOpen: Ref<boolean>;
    showQuizResult: Ref<boolean>;
    // Opens the description: with voice after the loading screen, without from the ? button
    openDescription: (withVoice: boolean) => void;
    // The player's choices in the confirmation and result modals
    cancelSelection: () => void;
    confirmSelection: () => void;
    nextTurn: () => void;
}

// The whole "find the country" game for the view: the rules, the map, the texts and the modals.
// mapId is the id of the element Leaflet draws into. Must be called in a component's setup
export function useFindCountry(mapId: string): UseFindCountry {
    // The game rules (turns, answers, rewards)
    const game = useCountryGame();
    const { phase, target, turnNumber, totalTurns, correctCount, lastAnswerCorrect, coins, xp } = game;

    // The Leaflet map follows the game: it colours countries and moves to the right region
    useCountryMap(mapId, game);

    // Whether the task description modal is open (it opens when the loading screen is done)
    const showDescription = ref(false);
    // Read the description aloud on its own, only when the game starts (not from the ? button)
    const speakOnOpen = ref(false);
    // Whether the final summary modal is open
    const showQuizResult = ref(false);

    // Opens the description: with voice after the loading screen, without from the ? button
    function openDescription(withVoice: boolean): void {
        speakOnOpen.value = withVoice;
        showDescription.value = true;
    }

    // The text shown in the header
    const headerText = computed((): string => {
        // Read the country of this turn
        const goal = target.value;

        // Show a placeholder until the data has loaded
        if (!goal) {
            return 'Henter kortet...';
        }
        // The country to find and the turn counter
        return `Find: ${goal.name} (${turnNumber.value}/${totalTurns.value})`;
    });

    // The text that is read aloud: the same as the header, but without the turn counter
    const headerSpeech = computed((): string => {
        // Read the country of this turn
        const goal = target.value;

        // Empty until the data has loaded, so the header hides the speech button
        if (!goal) {
            return '';
        }
        // Only the task itself, "1/5" would sound strange when read aloud
        return `Find: ${goal.name}`;
    });

    // The text for the result modal: always about the CORRECT country, whatever the player clicked
    const resultFact = computed((): string => {
        // Read the country of this turn
        const goal = target.value;

        // Nothing to say if there is no target
        if (!goal) {
            return '';
        }
        // After a wrong answer, start with the name of the right country
        const intro = lastAnswerCorrect.value ? '' : `Det rigtige svar var ${goal.name}. `;

        // Then the fact about the correct country (the fallback is handled by getCountryFact)
        return intro + getCountryFact(goal.code);
    });

    // Open the summary when the last turn is done (the rewards were already paid out by the game)
    watch(phase, (current) => {
        // Only react to the end of the game
        if (current === 'finished') {
            // Show the summary
            showQuizResult.value = true;
        }
    });

    return {
        phase,
        totalTurns,
        correctCount,
        lastAnswerCorrect,
        coins,
        xp,
        headerText,
        headerSpeech,
        resultFact,
        showDescription,
        speakOnOpen,
        showQuizResult,
        openDescription,
        cancelSelection: game.cancelSelection,
        confirmSelection: game.confirmSelection,
        nextTurn: game.nextTurn,
    };
}
