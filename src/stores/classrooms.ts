import { defineStore } from 'pinia';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useSchoolStore } from '@/stores/schools';
import type { Classroom } from '@/types/databaseTypes';

// Looks up classrooms in Firestore
export const useClassroomStore = defineStore('classrooms', () => {

    const schoolStore = useSchoolStore();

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

    return { getClassroom, getClassroomTitle };
});
