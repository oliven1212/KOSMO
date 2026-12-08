// Teacher flows: looking at a student's game results, saving game settings, and not seeing other teachers' classrooms.
// Mette Kjær (mekj69255) teaches 3.A, where Emma Nielsen is a student. Søren Bak (soba54617) teaches 4.A and 4.B
describe('Teacher with the classroom', (): void => {
    beforeEach((): void => {
        cy.login('teacher', 'mekj69255');
    });

    it('lists the active classroom', (): void => {
        cy.contains('Vælg eller tilføj klasse').should('be.visible');
        cy.contains('a', '3.A (Søndermarkskolen)').should('be.visible');
    });

    it('opens a student and the answers of a played round', (): void => {
        cy.contains('a', '3.A (Søndermarkskolen)').click();
        cy.location('pathname').should('eq', '/teacher/menu/class_sondermark_3a');

        cy.contains('a', 'Se klasse- og elevdata').click();
        cy.location('pathname').should('eq', '/teacher/class-data/class_sondermark_3a');
        cy.contains('Korrekte svar').should('be.visible');

        cy.contains('.studentCard', 'Emma Nielsen').click();
        cy.location('pathname').should('eq', '/teacher/student-data/class_sondermark_3a/emni74871');
        cy.contains('.studentData__box', 'emni74871').should('be.visible');
        cy.contains('.studentData__box', '3.A').should('be.visible');

        // Every played round is a row with a button that opens its answers
        cy.get('.studentData__table tbody tr').should('have.length.greaterThan', 0);
        cy.get('.studentData__table tbody tr').first().find('[aria-label^="Se svar for"]').click();

        cy.get('dialog.studentGameResult').should('be.visible').within((): void => {
            cy.get('li').should('have.length.greaterThan', 0);
            cy.contains('Svar:').should('be.visible');
            cy.get('[aria-label="Luk"]').click();
        });
        cy.get('dialog.studentGameResult').should('not.be.visible');
    });

    it('saves the country game settings and goes back to the menu', (): void => {
        cy.visit('/teacher/menu/class_sondermark_3a');
        cy.contains('a', 'Rediger landespil').click();
        cy.location('pathname').should('eq', '/teacher/games/editCountryView/class_sondermark_3a');

        cy.contains('h2', 'Regioner').should('be.visible');
        cy.get('[aria-label="Gem indstillinger"]').should('not.be.disabled').click();
        cy.contains('Indstillingerne er gemt.').should('be.visible');

        cy.get('.infoModal__close').click();
        cy.location('pathname').should('eq', '/teacher/menu/class_sondermark_3a');
    });
});

describe('Teacher without the classroom', (): void => {
    beforeEach((): void => {
        cy.login('teacher', 'soba54617');
    });

    it('does not see other teachers\' classrooms', (): void => {
        cy.contains('Vælg eller tilføj klasse').should('be.visible');
        cy.contains('3.A (Søndermarkskolen)').should('not.exist');
    });

    it('gets no students when opening another teacher\'s classroom', (): void => {
        // Firestore denies the read, and the page does not handle that error yet
        cy.on('uncaught:exception', (error): boolean => {
            return !error.message.includes('permission');
        });

        cy.visit('/teacher/class-data/class_sondermark_3a');
        cy.contains('Vælg elev').should('be.visible');
        cy.contains('.studentCard', 'Emma Nielsen').should('not.exist');
    });
});
