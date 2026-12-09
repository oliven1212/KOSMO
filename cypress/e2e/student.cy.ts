// Student flow: the wardrobe, achievements, one round of the ice game, and no access to teacher pages.
// Emma Nielsen (emni74871) is a seeded student in 3.A
describe('Student', { scrollBehavior: false }, (): void => {
    beforeEach((): void => {
        cy.login('student', 'emni74871');
    });

    it('shows the profile with Kosmo and coins', (): void => {
        cy.contains('h1', 'Kosmo').should('be.visible');
        cy.get('.moneyBackground').should('contain.text', '300');
    });

    it('tries on, buys and saves clothes in the wardrobe', (): void => {
        cy.get('a[aria-label="Garderobe"]').click();
        cy.location('pathname').should('eq', '/wardrobe');
        cy.contains('Garderobe').should('be.visible');
        cy.contains('[role="tab"]', 'Tøj').should('have.attr', 'aria-selected', 'true');

        // The starting outfit is owned, the rest have a price
        cy.contains('.clothingCard', 'Gul hoodie').should('be.visible');
        cy.contains('.clothingCard', 'Blå outfit').click();
        cy.contains('.clothingCard', 'Blå outfit').should('have.class', 'clothingCard--selected');

        // Trying on something not owned: buy it before it can be saved
        cy.contains('Du prøver noget, du ikke ejer endnu.').should('be.visible');
        cy.get('.wardrobe__actions [aria-label="Gem"]').should('be.disabled');
        cy.contains('.buyBox__button', 'Køb').click();
        cy.get('.moneyBackground').should('contain.text', '200');

        cy.get('.wardrobe__actions [aria-label="Gem"]').should('not.be.disabled').click();
        cy.location('pathname').should('eq', '/homepage');
    });

    it('shows the body tab in the wardrobe', (): void => {
        cy.get('a[aria-label="Garderobe"]').click();
        cy.contains('[role="tab"]', 'Krop').click();
        cy.contains('Hudfarve').should('be.visible');
        cy.contains('Ansigt').should('be.visible');
    });

    it('shows the achievements', (): void => {
        cy.get('a[aria-label="achievement"]').click();
        cy.location('pathname').should('eq', '/achievement');
        cy.contains('Præstationer').should('be.visible');
        cy.contains(/Du har \d+ af \d+\./).should('be.visible');
        cy.get('.achievementCard').should('have.length.greaterThan', 0);
    });

    it('plays a round of the ice game', (): void => {
        // DragElement calls setPointerCapture, which needs a real pointer. Cypress' pointer events are synthetic
        cy.window().then((win): void => {
            win.Element.prototype.setPointerCapture = (): void => {
                // nothing to capture in a test
            };
        });

        cy.get('[aria-label="Is-opgave"]').click();
        cy.get('dialog.stageSelect').should('be.visible').within((): void => {
            cy.contains('Vandets tre faser').should('be.visible');
            cy.get('[aria-label="Start"]').click();
        });
        cy.location('pathname').should('eq', '/is');

        // The loading screen lasts 8 seconds, then the task description opens
        cy.get('[aria-label="Start"]', { timeout: 15000 }).should('be.visible').click();

        cy.dragTo('Is', '-10');
        cy.dragTo('Damp', '130');
        cy.dragTo('Vand', '45');

        cy.contains('Er du sikker på dit valg?').should('be.visible');
        cy.get('[aria-label="Bekræft"]').click();

        cy.contains('Rigtigt!').should('be.visible');
        cy.get('[aria-label="Næste"]').click();

        cy.contains('1 ud af 1 rigtige').should('be.visible');
    });

    it('cannot open teacher pages', (): void => {
        cy.visit('/teacher/home');
        cy.location('pathname').should('eq', '/teacher');
    });
});
