import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
import { doc, getDoc, collection, getDocs, query, where, documentId } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useSchoolStore } from '@/stores/schools';
import type { Classroom, PersonalData, User } from '@/types/databaseTypes';
import { updateDocument } from '@/utils/firestore';

export interface ClassroomWithSchool extends Classroom {
    schoolName: string;
}

export const useClassroomStore = defineStore('classrooms', () => {

    const schoolStore = useSchoolStore();

    const classrooms = ref<Classroom[]>([]);
    const isLoading = ref(false);

    // Classrooms med skolens navn lagt på (opdaterer sig selv når skolerne er hentet)
    const classroomsWithSchool = computed((): ClassroomWithSchool[] =>
        // Går igennem hver classroom
        classrooms.value.map((c) => ({
        // Beholder alle classroom-felterne
            ...c,
            // Slår skolens navn op via schoolId, tom streng hvis skolen ikke er hentet endnu
            schoolName: schoolStore.schools[c.schoolId]?.name ?? '',
        })),
    );

    // Aktive classrooms, nu baseret på listen med skolenavn
    const activeClassrooms = computed((): ClassroomWithSchool[] =>
        // Beholder dem hvor isActive er true
        classroomsWithSchool.value.filter((c) => c.isActive),
    );
    // Inaktive classrooms, nu baseret på listen med skolenavn
    const inactiveClassrooms = computed((): ClassroomWithSchool[] =>
        // Beholder dem hvor isActive er false
        classroomsWithSchool.value.filter((c) => !c.isActive),
    );



    // Gets one classroom by its document ID, or null if it does not exist
    async function getClassroom(classId: string): Promise<Classroom | null> {
        const classroom = await getDoc(doc(db, 'classrooms', classId));

        if (!classroom.exists()) {
            return null;
        }
        //Omit id cause its not part of the document but on classroom.id itself 
        return { id: classroom.id, ...classroom.data() as Omit<Classroom, 'id'> };
    }

    // Builds a title like "3.X Elmelundskolen" from the classroom and its school
    async function getClassroomTitle(classId: string): Promise<string | null> {
        const classroom = await getClassroom(classId);

        if (!classroom) {
            return null;
        }


        const school = await schoolStore.getSchool(classroom.schoolId);

        if (!school) {
            return classroom.name;
        }

        return `${classroom.name} ${school.name}`;
    }

    // Henter classrooms ud fra en liste af id'er og tilføjer skolenavne
    async function fetchClassrooms(ids: string[]): Promise<void> {

        // Hvis der ingen id'er er, tømmes listen (in-query må ikke være tom)
        if (ids.length === 0) {
            // Tømmer listen
            classrooms.value = [];
            // Stopper funktionen her
            return;
        }
        // Slår loading til
        isLoading.value = true;
        // try/finally sikrer at loading altid slås fra igen, også ved fejl
        try {
        // Her samles id'erne i grupper, fordi en in-query max må have 30 værdier
            const chunks: string[][] = [];

            // Løber igennem id'erne 30 ad gangen
            for (let i = 0; i < ids.length; i += 30) {
                // Tilføjer en gruppe på op til 30 id'er
                chunks.push(ids.slice(i, i + 30));
            }

            // Kører én query pr. gruppe parallelt
            const snapshots = await Promise.all(
                // Bygger og kører query'en for hver gruppe
                chunks.map((chunk) =>
                // Henter classrooms hvis dokument-id er i gruppen
                    getDocs(query(collection(db, 'classrooms'), where(documentId(), 'in', chunk))),
                ),
            );

            // Samler alle resultater i én liste og tilføjer dokument-id'et
            classrooms.value = snapshots.flatMap((snap) =>
                // Mapper hvert dokument til et classroom-objekt
                snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Classroom),
            );

            await schoolStore.fetchSchoolsByIds(classrooms.value.map((c) => c.schoolId));

        } finally {
            // Slår loading fra igen
            isLoading.value = false;
        }
    }

    // Ændrer isActive på en classroom, både i databasen og i state, returnerer ingenting
    async function setClassroomActive(classroomId: string, isActive: boolean): Promise<void> {
        // Skriver ændringen til Firestore via util-funktionen
        await updateDocument('classrooms', classroomId, { isActive });
        // Finder classroom i den lokale liste
        const classroom = classrooms.value.find((c) => c.id === classroomId);

        // Opdaterer den lokale kopi, så templaten opdaterer med det samme
        if (classroom) { classroom.isActive = isActive; }
    }

    // Gets the personalData of all students in a classroom, sorted by name.
    // personalData has no role, so the classroom's teachers are found in users first and left out.
    // The query only asks for the classroom's own users, since the security rules do not let a teacher read other classrooms' users
    async function getStudentsInClassroom(classroomId: string): Promise<PersonalData[]> {
        const usersSnapshot = await getDocs(query(collection(db, 'users'), where('classroomIds', 'array-contains', classroomId)));
        const teacherIds = usersSnapshot.docs
            .filter((d): boolean => {
                return (d.data() as Omit<User, 'id'>).role === 'teacher';
            })
            .map((d): string => {
                return d.id;
            });

        const peopleSnapshot = await getDocs(query(collection(db, 'personalData'), where('classroomIds', 'array-contains', classroomId)));

        return peopleSnapshot.docs
            .map((d): PersonalData => {
                return { id: d.id, ...d.data() } as PersonalData;
            })
            .filter((person: PersonalData): boolean => {
                return !teacherIds.includes(person.username);
            })
            .sort((a: PersonalData, b: PersonalData): number => {
                return a.name.localeCompare(b.name, 'da');
            });
    }

    return { classrooms, isLoading, classroomsWithSchool , activeClassrooms, inactiveClassrooms, fetchClassrooms, setClassroomActive, getClassroom, getClassroomTitle, getStudentsInClassroom };
});
