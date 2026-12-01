// Importerer de Firestore-funktioner vi skal bruge
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
// Importerer din database-forbindelse
import { db } from '@/config/firebase';
// Importerer dine typer (kun som typer)
import type { Achievement, Classroom, KosmoCustomization, User } from '@/types/databaseTypes';

// Kobler hvert collection-navn til sin type
interface CollectionTypes {
    achievements: Achievement;
    classrooms: Classroom;
    kosmoCustomization: KosmoCustomization;
    users: User;
}

// Kun de collection-navne der står i CollectionTypes er tilladt
type CollectionName = keyof CollectionTypes;

// Felterne der må ændres på en given collection (id kan ikke ændres, alle felter er valgfrie)
type UpdateFields<K extends CollectionName> = Partial<Omit<CollectionTypes[K], 'id'>>;

// Ændrer ét eller flere felter på ét dokument, returnerer ingenting
export async function updateDocument<K extends CollectionName>(
    // Navnet på collectionen, fx 'classrooms'
    collectionName: K,
    // Id'et på dokumentet
    docId: string,
    // Felterne der skal ændres, fx { isActive: true }
    data: UpdateFields<K>,
): Promise<void> {
    // Ændrer kun de felter der er angivet, resten af dokumentet røres ikke
    await updateDoc(doc(db, collectionName, docId), data);
}

// Ændrer felter på flere dokumenter i samme collection, returnerer ingenting
export async function updateDocuments<K extends CollectionName>(
    // Navnet på collectionen, fx 'classrooms'
    collectionName: K,
    // Liste af ændringer, hver med dokument-id og de felter der skal ændres
    updates: { id: string; data: UpdateFields<K> }[],
): Promise<void> {
    // Opretter en batch, så alle ændringer sendes samlet (max 500 pr. batch)
    const batch = writeBatch(db);

    // Løber igennem alle ændringerne
    for (const { id, data } of updates) {
        // Tilføjer ændringen til batchen (sendes først ved commit)
        batch.update(doc(db, collectionName, id), data);
    }
    // Sender alle ændringer på én gang, enten lykkes alle eller ingen
    await batch.commit();
}