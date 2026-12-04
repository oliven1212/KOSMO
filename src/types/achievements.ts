// The ids the code knows about. Keeps typos out of unlock()/addProgress() calls,
// while the actual definitions (title, goal, ...) come from Firestore
export type AchievementId =
    | 'firstLanding' | 'countryFinder' | 'phaseMaster' | 'waterGuesser'
    | 'patient' | 'collector' | 'stylist' | 'piggyBank';